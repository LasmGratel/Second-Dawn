import { readFileSync } from 'node:fs';
import { readFile, realpath } from 'node:fs/promises';
import path from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';
import { findSharedQuestConflicts, projectChapterQuests } from './chapter-sharing.mjs';

const ajv = new Ajv2020({ strict: true, allErrors: true });
const schema = name => JSON.parse(readFileSync(new URL(`../schemas/authoring/${name}.schema.json`, import.meta.url), 'utf8'));
const validateBook = ajv.compile(schema('book'));
const validateChapter = ajv.compile(schema('chapter'));

export class AuthoringError extends Error {
  constructor(message) {
    super(message);
    this.name = 'AuthoringError';
  }
}

function validate(value, validator, label) {
  if (validator(value)) return;
  const details = validator.errors.map(error => {
    const property = error.params.additionalProperty;
    return `${error.instancePath || '/'}${property ? ` (${property})` : ''} ${error.message}`;
  }).join('; ');
  throw new AuthoringError(`${label}: ${details}`);
}

function fail(message) {
  throw new AuthoringError(message);
}

/** Stable topological order and longest path measured in edges. */
function topology(keys, edges, label) {
  const ordinal = new Map(keys.map((key, index) => [key, index]));
  const outgoing = new Map(keys.map(key => [key, []]));
  const incoming = new Map(keys.map(key => [key, 0]));
  for (const { from, to } of edges) {
    outgoing.get(from).push(to);
    incoming.set(to, incoming.get(to) + 1);
  }
  const ready = keys.filter(key => incoming.get(key) === 0);
  const lengths = new Map(keys.map(key => [key, 0]));
  const order = [];
  while (ready.length) {
    const key = ready.shift();
    order.push(key);
    for (const next of outgoing.get(key)) {
      lengths.set(next, Math.max(lengths.get(next), lengths.get(key) + 1));
      incoming.set(next, incoming.get(next) - 1);
      if (incoming.get(next) === 0) {
        const insertion = ready.findIndex(other => ordinal.get(other) > ordinal.get(next));
        if (insertion === -1) ready.push(next);
        else ready.splice(insertion, 0, next);
      }
    }
  }
  if (order.length !== keys.length) {
    fail(`${label}: dependency cycle involving ${keys.filter(key => incoming.get(key) > 0).join(', ')}`);
  }
  return { order, depth: Math.max(0, ...lengths.values()), outgoing };
}

function reachable(start, adjacent) {
  const seen = new Set();
  const pending = [start];
  while (pending.length) {
    const key = pending.pop();
    if (seen.has(key)) continue;
    seen.add(key);
    pending.push(...adjacent.get(key));
  }
  return seen;
}

/** Chapter file references in manifest order, flattened across groups. */
export function chapterFiles(book) {
  return book.groups ? book.groups.flatMap(group => group.chapters) : book.chapters;
}

/**
 * Normalize chapter groups. A flat manifest gets one implicit group keyed "book" and titled with the
 * book title, which keeps the `group:book` ID of books written before groups existed.
 */
function normalizeGroups(book, chapters) {
  if (!book.groups) return [{ key: 'book', title: book.title, description: undefined, chapterKeys: chapters.map(chapter => chapter.key), implicit: true }];
  const seen = new Set();
  let offset = 0;
  return book.groups.map(group => {
    if (seen.has(group.key)) fail(`Duplicate group key: ${group.key}`);
    seen.add(group.key);
    const chapterKeys = chapters.slice(offset, offset + group.chapters.length).map(chapter => chapter.key);
    offset += group.chapters.length;
    return { key: group.key, title: group.title, description: group.description, chapterKeys, implicit: false };
  });
}

/** Validate authored content and return a normalized DAG without changing input. */
export function analyzeBook(book, chapters) {
  validate(book, validateBook, 'Book');
  const files = chapterFiles(book);
  if (new Set(files).size !== files.length) fail('Book: a chapter file is listed more than once');
  if (!Array.isArray(chapters) || chapters.length !== files.length) {
    fail('Book: chapter count does not match the manifest');
  }
  const chapterByKey = new Map();
  const quests = new Map();
  const chapterGraphs = new Map();
  for (const [index, chapter] of chapters.entries()) {
    validate(chapter, validateChapter, `Chapter ${files[index]}`);
    if (chapterByKey.has(chapter.key)) fail(`Duplicate chapter key: ${chapter.key}`);
    chapterByKey.set(chapter.key, chapter);
    const questKeys = [];
    for (const quest of chapter.quests) {
      const fullKey = `${chapter.key}/${quest.key}`;
      if (quests.has(fullKey)) fail(`Duplicate quest key: ${fullKey}`);
      quests.set(fullKey, {
        ...quest,
        chapterKey: chapter.key,
        fullKey,
        dependencies: [],
        optional: quest.optional ?? chapter.kind !== 'progression',
      });
      questKeys.push(fullKey);
    }
    chapterGraphs.set(chapter.key, { chapter, questKeys });
  }

  const edges = [];
  for (const chapter of chapters) {
    for (const quest of chapter.quests) {
      const fullKey = `${chapter.key}/${quest.key}`;
      const normalized = quests.get(fullKey);
      const seen = new Set();
      for (const reference of quest.dependencies ?? []) {
        const from = reference.includes('/') ? reference : `${chapter.key}/${reference}`;
        if (!quests.has(from)) fail(`${fullKey}: unknown dependency ${reference}`);
        if (from === fullKey) fail(`${fullKey}: cannot depend on itself`);
        if (seen.has(from)) fail(`${fullKey}: duplicate normalized dependency ${from}`);
        seen.add(from);
        const source = quests.get(from);
        const sourceChapter = chapterByKey.get(source.chapterKey);
        if (chapter.kind === 'tips' || sourceChapter.kind === 'tips') {
          fail(`${fullKey}: tips must be isolated; dependency ${from} is not allowed`);
        }
        if (chapter.key !== source.chapterKey && (chapter.kind !== 'progression' || sourceChapter.kind !== 'progression')) {
          fail(`${fullKey}: cross-chapter dependencies are only allowed between progression chapters (${from})`);
        }
        normalized.dependencies.push(from);
        edges.push({ from, to: fullKey, automatic: false });
      }
    }
  }

  for (const graph of chapterGraphs.values()) {
    const { chapter, questKeys } = graph;
    const local = edges.filter(edge => quests.get(edge.from).chapterKey === chapter.key && quests.get(edge.to).chapterKey === chapter.key);
    const { order, depth, outgoing } = topology(questKeys, local, `Chapter ${chapter.key}`);
    const incoming = new Map(questKeys.map(key => [key, []]));
    for (const edge of local) incoming.get(edge.to).push(edge.from);
    const roots = questKeys.filter(key => incoming.get(key).length === 0);
    const starts = questKeys.filter(key => quests.get(key).start);
    let entry = null;
    let exit = null;
    if (chapter.kind !== 'progression') {
      if (chapter.entry !== undefined) fail(`Chapter ${chapter.key}: only progression chapters have an entry`);
      if (starts.length) fail(`Chapter ${chapter.key}: only progression chapters have independent starts (${starts.join(', ')})`);
    }
    if (chapter.kind === 'progression') {
      if (questKeys.length < 2) fail(`Chapter ${chapter.key}: progression needs at least two quests; isolated nodes belong in tips`);
      for (const start of starts) {
        if (incoming.get(start).length) fail(`${start}: an independent start cannot depend on quests in its own chapter`);
      }
      // The entry continues from the previous progression chapter. Other roots must be marked as
      // independent starts: meaningful beginnings inside this chapter that need nothing earlier.
      const unmarked = roots.filter(key => !quests.get(key).start);
      if (chapter.entry !== undefined) {
        entry = `${chapter.key}/${chapter.entry}`;
        if (!quests.has(entry) || quests.get(entry).chapterKey !== chapter.key) fail(`Chapter ${chapter.key}: unknown entry ${chapter.entry}`);
        if (quests.get(entry).start) fail(`Chapter ${chapter.key}: entry ${chapter.entry} cannot also be an independent start`);
        if (incoming.get(entry).length) fail(`Chapter ${chapter.key}: entry ${chapter.entry} cannot depend on quests in its own chapter`);
        const others = unmarked.filter(key => key !== entry);
        if (others.length) {
          fail(`Chapter ${chapter.key}: roots ${others.join(', ')} have no local dependencies; add dependencies or mark them "start": true`);
        }
      } else if (unmarked.length === 1) {
        [entry] = unmarked;
      } else if (unmarked.length > 1) {
        fail(`Chapter ${chapter.key}: progression has ${unmarked.length} unmarked roots (${unmarked.join(', ')}); `
          + 'name the one that continues from the previous chapter in the chapter\'s "entry" and mark the others "start": true');
      }
      if (entry && quests.get(entry).optional) fail(`Chapter ${chapter.key}: progression entry ${entry} must be required`);
      if (!entry && !starts.length) fail(`Chapter ${chapter.key}: progression needs an entry or at least one independent start`);
      const seen = new Set();
      for (const root of [entry, ...starts].filter(Boolean)) reachable(root, outgoing).forEach(key => seen.add(key));
      if (seen.size !== questKeys.length) {
        fail(`Chapter ${chapter.key}: every progression quest must be reachable from the entry or an independent start`);
      }
      const requiredKeys = questKeys.filter(key => !quests.get(key).optional);
      const requiredEdges = local.filter(edge => !quests.get(edge.from).optional && !quests.get(edge.to).optional);
      const requiredOutgoing = new Map(requiredKeys.map(key => [key, []]));
      const requiredIncoming = new Map(requiredKeys.map(key => [key, []]));
      for (const edge of requiredEdges) {
        requiredOutgoing.get(edge.from).push(edge.to);
        requiredIncoming.get(edge.to).push(edge.from);
      }
      const sinks = requiredKeys.filter(key => requiredOutgoing.get(key).length === 0);
      if (sinks.length !== 1) {
        fail(`Chapter ${chapter.key}: progression needs one required exit (found ${sinks.length} required exits)`);
      }
      [exit] = sinks;
      if (reachable(exit, requiredIncoming).size !== requiredKeys.length) {
        fail(`Chapter ${chapter.key}: every required progression quest must lead to the required exit`);
      }
    } else if (chapter.kind === 'collection') {
      const isolated = questKeys.filter(key => incoming.get(key).length === 0 && outgoing.get(key).length === 0);
      if (isolated.length) fail(`Chapter ${chapter.key}: isolated collection quests belong in tips: ${isolated.join(', ')}`);
      if (depth < 1 || depth > 2) fail(`Chapter ${chapter.key}: collection depth must be 1 or 2 edges (found ${depth})`);
    }
    Object.assign(graph, { entry, starts, exit, order, depth });
  }

  let previous = null;
  for (const graph of chapterGraphs.values()) {
    if (graph.chapter.kind !== 'progression') continue;
    // A chapter made only of independent starts has no entry and receives no bridge;
    // the next chapter still continues from its exit.
    if (previous && graph.entry) {
      const next = quests.get(graph.entry);
      if (!next.dependencies.includes(previous.exit)) {
        next.dependencies.push(previous.exit);
        edges.push({ from: previous.exit, to: graph.entry, automatic: true });
      }
    }
    previous = graph;
  }

  const { order } = topology([...quests.keys()], edges, 'Book');
  for (const quest of quests.values()) {
    if (chapterByKey.get(quest.chapterKey).kind !== 'progression' || quest.optional) continue;
    const optional = quest.dependencies.find(dependency => quests.get(dependency).optional);
    if (optional) fail(`${quest.fullKey}: required progression quest cannot depend on optional quest ${optional}`);
  }
  const groups = normalizeGroups(book, chapters);
  const graph = { book, chapters, groups, quests, chapterGraphs, edges, order };
  const conflicts = findSharedQuestConflicts(projectChapterQuests(graph));
  if (conflicts.length) {
    fail(conflicts.map(({ left, right, questKeys }) => `Chapters ${left} and ${right} share ${questKeys.length} quests (${questKeys.join(', ')}); at most one shared quest is allowed for continuation`).join('; '));
  }
  return graph;
}

function contained(root, file) {
  const relative = path.relative(root, file);
  return relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}

async function readJson(file) {
  let text;
  try {
    text = await readFile(file, 'utf8');
  } catch (error) {
    throw new AuthoringError(`Cannot read JSON ${file}: ${error.message}`);
  }
  try {
    return JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch (error) {
    throw new AuthoringError(`Invalid JSON ${file}: ${error.message}`);
  }
}

/** Read a manifest and chapter JSON confined to the manifest directory. */
export async function loadBook(manifestPath) {
  const manifest = path.resolve(manifestPath);
  const book = await readJson(manifest);
  validate(book, validateBook, `Book ${manifest}`);
  const root = await realpath(path.dirname(manifest));
  const chapters = [];
  for (const reference of chapterFiles(book)) {
    if (path.isAbsolute(reference) || path.win32.isAbsolute(reference)) {
      fail(`Chapter path must be relative to the manifest directory: ${reference}`);
    }
    const candidate = path.resolve(root, reference);
    if (!contained(root, candidate)) fail(`Chapter path escapes the manifest directory: ${reference}`);
    let actual;
    try {
      actual = await realpath(candidate);
    } catch (error) {
      throw new AuthoringError(`Cannot resolve chapter ${reference}: ${error.message}`);
    }
    if (!contained(root, actual)) fail(`Chapter symlink escapes the manifest directory: ${reference}`);
    chapters.push(await readJson(actual));
  }
  return analyzeBook(book, chapters);
}
