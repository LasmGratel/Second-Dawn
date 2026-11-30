import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';
import { parseSnbt } from './snbt.mjs';
import { findSharedQuestConflicts } from './chapter-sharing.mjs';
import { ampersandIssues } from './text-format.mjs';

// These are Minecraft/format targets, not the integer data.snbt migration version.
// Add a distinct schema for each new supported target; never silently reuse one.
const schemaFiles = new Map([
  ['1.20.1', new URL('../schemas/1.20.1/ftbquests.schema.json', import.meta.url)],
  ['1.21.1', new URL('../schemas/1.21.1/ftbquests.schema.json', import.meta.url)],
]);
export const supportedVersions = Object.freeze([...schemaFiles.keys()]);
const schemaCache = new Map();
const kinds = ['data', 'chapterGroups', 'chapter', 'rewardTable', 'lang'];
const subdirectories = new Set(['chapters', 'reward_tables', 'lang']);

export class ConfigurationError extends Error {}

async function validatorsFor(version) {
  if (!schemaFiles.has(version)) {
    throw new ConfigurationError(`Unsupported version ${JSON.stringify(version)}. Supported: ${supportedVersions.join(', ')}.`);
  }
  if (!schemaCache.has(version)) {
    const pending = (async () => {
      const schema = JSON.parse(await readFile(schemaFiles.get(version), 'utf8'));
      const ajv = new Ajv2020({ allErrors: true, strict: true, allowUnionTypes: true });
      // Validation must never coerce input types, apply defaults, or remove fields.
      ajv.addSchema(schema);
      return Object.fromEntries(kinds.map(kind => [kind, ajv.compile({ $ref: `${schema.$id}#/$defs/${kind}` })]));
    })();
    schemaCache.set(version, pending);
    pending.catch(() => schemaCache.delete(version));
  }
  return schemaCache.get(version);
}

export function classifyFile(relativePath) {
  const parts = relativePath.replaceAll('\\', '/').split('/');
  if (parts.length === 1 && parts[0] === 'data.snbt') return 'data';
  if (parts.length === 1 && parts[0] === 'chapter_groups.snbt') return 'chapterGroups';
  if (parts[0] === 'chapters' && parts.length === 2 && parts[1].endsWith('.snbt')) return 'chapter';
  if (parts[0] === 'reward_tables' && parts.length === 2 && parts[1].endsWith('.snbt')) return 'rewardTable';
  if (parts[0] === 'lang' && parts.length >= 2) return 'lang';
  return null;
}

function schemaIssues(validate) {
  return (validate.errors ?? []).map(error => ({
    stage: 'schema',
    path: error.instancePath || '/',
    message: error.message,
    keyword: error.keyword,
    params: error.params,
    schemaPath: error.schemaPath,
  }));
}

function questReferenceId(reference) {
  if (typeof reference === 'string') {
    const hex = reference.startsWith('#') ? reference.slice(1) : reference;
    return /^[0-9a-f]{1,16}$/i.test(hex) ? hex.toUpperCase().padStart(16, '0') : null;
  }
  let integer;
  if (typeof reference === 'number' && Number.isSafeInteger(reference)) {
    integer = BigInt(reference);
  } else if (reference && typeof reference === 'object' && typeof reference.$nbtLong === 'string') {
    integer = BigInt(reference.$nbtLong);
  } else {
    // Opaque #tag references and rounded numeric values have no reliable ID
    // identity here. Registry/tag resolution remains outside this validator.
    return null;
  }
  return BigInt.asUintN(64, integer).toString(16).toUpperCase().padStart(16, '0');
}

function visibleQuestIds(chapter) {
  return [
    ...(chapter.quests ?? []).map(quest => quest.id),
    ...(chapter.quest_links ?? []).map(link => link.linked_quest),
  ].map(questReferenceId).filter(id => id !== null);
}

// Player-facing text fields: every value in a lang file, and inline text in 1.20.1 chapters.
const textFields = new Set(['title', 'subtitle', 'description', 'quest_subtitle', 'quest_desc', 'chapter_subtitle']);

/** Find '&' sequences that FTB Library's formatter rejects (it replaces the whole line with an error). */
export function formattingIssues(document, kind) {
  const issues = [];
  const check = (value, pointer) => {
    if (typeof value === 'string') {
      for (const issue of ampersandIssues(value)) {
        issues.push({ stage: 'semantic', path: pointer, code: 'unescaped_ampersand', message: issue.message });
      }
    } else if (Array.isArray(value)) {
      value.forEach((item, index) => check(item, `${pointer}/${index}`));
    }
  };
  const escape = key => String(key).replaceAll('~', '~0').replaceAll('/', '~1');
  if (kind === 'lang' && document && typeof document === 'object') {
    for (const [key, value] of Object.entries(document)) check(value, `/${escape(key)}`);
  } else if (kind === 'chapter') {
    const walk = (node, pointer) => {
      if (Array.isArray(node)) node.forEach((item, index) => walk(item, `${pointer}/${index}`));
      else if (node && typeof node === 'object') {
        for (const [key, value] of Object.entries(node)) {
          if (textFields.has(key)) check(value, `${pointer}/${escape(key)}`);
          else walk(value, `${pointer}/${escape(key)}`);
        }
      }
    };
    walk(document, '');
  }
  return issues;
}

export async function validateDocument(document, kind, { version = '1.21.1' } = {}) {
  const validators = await validatorsFor(version);
  const validate = validators[kind];
  if (!validate) throw new ConfigurationError(`Unknown document kind ${JSON.stringify(kind)}.`);
  return validate(document) ? [] : schemaIssues(validate);
}

async function discoverFiles(root) {
  const files = [];
  const ignored = [];
  async function walk(directory, relative = '') {
    const entries = await readdir(directory, { withFileTypes: true });
    entries.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
    for (const entry of entries) {
      const rel = relative ? `${relative}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        await walk(path.join(directory, entry.name), rel);
      } else if (entry.isFile() && /\.snbt(?:_merged)?$/i.test(entry.name)) {
        files.push(rel);
      } else {
        // Do not follow symlinks out of the requested input directory.
        ignored.push(rel);
      }
    }
  }
  await walk(root);
  return { files, ignored };
}

/** Read-only: this function only lists and reads the input directory. */
export async function validateDirectory(input, { version = '1.21.1' } = {}) {
  const validators = await validatorsFor(version);
  const root = path.resolve(input);
  let rootStat;
  try { rootStat = await stat(root); }
  catch (error) { throw new ConfigurationError(`Cannot open quest directory: ${root} (${error.code}).`); }
  if (!rootStat.isDirectory()) throw new ConfigurationError(`Expected a quest directory: ${root}.`);

  // A supplied standard subdirectory retains the same classification as it has
  // inside a quest book. Do not infer document kinds from their contents.
  const basename = path.basename(root);
  const directoryKind = basename === 'ftbquests' ? 'ftbquests'
    : subdirectories.has(basename) ? basename : 'questBook';

  let discovered;
  try { discovered = await discoverFiles(root); }
  catch (error) { throw new ConfigurationError(`Cannot enumerate quest directory: ${error.message}`); }
  if (!discovered.files.length) throw new ConfigurationError(`No .snbt or .snbt_merged files found in ${root}.`);

  const results = [];
  const counts = { data: 0, chapterGroups: 0, chapter: 0, rewardTable: 0, lang: 0, unknown: 0 };
  const objects = { quests: 0, tasks: 0, rewards: 0, rewardTableEntries: 0 };
  const emptyLanguageFiles = [];
  const chapters = [];
  for (const file of discovered.files) {
    let questPath = file;
    if (directoryKind === 'ftbquests') {
      questPath = file.startsWith('quests/') ? file.slice('quests/'.length) : null;
    } else if (directoryKind !== 'questBook') {
      questPath = `${directoryKind}/${file}`;
    }
    const kind = questPath === null ? null : classifyFile(questPath);
    counts[kind ?? 'unknown']++;
    const issues = [];
    const notes = [];
    let document;
    let parsed = false;
    try {
      const source = await readFile(path.join(root, ...file.split('/')), 'utf8');
      try {
        // FTB Quests 1.20.1 stores text inline and does not load lang/*.snbt.
        // Accept blank optional locale placeholders as no overrides, without
        // claiming that an empty source is valid SNBT or relaxing other files.
        if (version === '1.20.1' && kind === 'lang' && source.trim() === '') {
          document = {};
          emptyLanguageFiles.push(file);
          notes.push({
            code: 'empty_optional_locale',
            message: 'Empty optional 1.20.1 locale placeholder accepted as an empty translation dictionary; no SNBT value was parsed.',
          });
        } else {
          document = parseSnbt(source);
        }
        parsed = true;
      }
      catch (error) { issues.push({ stage: 'parse', path: '/', message: error.message }); }
    } catch (error) {
      issues.push({ stage: 'read', path: '/', message: `${error.code}: ${error.message}` });
    }
    if (!kind) {
      issues.push({ stage: 'schema', path: '/', message: 'Unrecognized quest file location; no schema was selected.' });
    } else if (parsed) {
      const validate = validators[kind];
      if (!validate(document)) issues.push(...schemaIssues(validate));
      issues.push(...formattingIssues(document, kind));
      if (kind === 'chapter' && Array.isArray(document?.quests)) {
        objects.quests += document.quests.length;
        for (const quest of document.quests) {
          if (Array.isArray(quest?.tasks)) objects.tasks += quest.tasks.length;
          if (Array.isArray(quest?.rewards)) objects.rewards += quest.rewards.length;
        }
      } else if (kind === 'rewardTable' && Array.isArray(document?.rewards)) {
        objects.rewardTableEntries += document.rewards.length;
      }
    }
    const result = { file, kind, valid: issues.length === 0, issues, notes };
    results.push(result);
    if (kind === 'chapter' && result.valid) {
      chapters.push({ key: file, questKeys: visibleQuestIds(document), result });
    }
  }
  const chapterResults = new Map(chapters.map(chapter => [chapter.key, chapter.result]));
  for (const conflict of findSharedQuestConflicts(chapters)) {
    const chapterFiles = [conflict.left, conflict.right];
    for (const filename of chapterFiles) {
      const result = chapterResults.get(filename);
      result.valid = false;
      result.issues.push({
        stage: 'semantic',
        path: '/',
        code: 'shared_quest_limit',
        message: `Chapters ${JSON.stringify(conflict.left)} and ${JSON.stringify(conflict.right)} share ${conflict.questKeys.length} quests (${conflict.questKeys.join(', ')}); at most one shared quest is allowed for continuation.`,
        params: { chapters: chapterFiles, sharedQuestIds: conflict.questKeys, maxSharedQuests: 1 },
      });
    }
  }
  const failed = results.filter(file => !file.valid).length;
  return {
    version, root, directoryKind, valid: failed === 0,
    total: results.length, passed: results.length - failed, failed,
    counts, objects, emptyLanguageFiles,
    extensions: {
      snbt: discovered.files.filter(file => /\.snbt$/i.test(file)).length,
      snbtMerged: discovered.files.filter(file => /\.snbt_merged$/i.test(file)).length,
    },
    ignored: discovered.ignored,
    files: results,
  };
}
