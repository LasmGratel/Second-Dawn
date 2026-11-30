import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFile, readdir, mkdir, writeFile, rename, lstat } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { loadBook } from './authoring.mjs';
import { layoutBook } from './layout.mjs';
import { stringifySnbt, double, long } from './serialize.mjs';
import { parseSnbt } from './snbt.mjs';
import { validateDocument } from './validator.mjs';

const runFile = promisify(execFile);
const utility = fileURLToPath(new URL('./ftbq.mjs', import.meta.url));
const hexId = /^[0-9A-F]{16}$/;
// 1.21.1 reads hexadecimal references via Java Long.parseLong(..., 16).
// IDs 0 and 1 are reserved. Random bytes from ftbq.mjs need this extra filter.
const compatibleId = id => typeof id === 'string' && hexId.test(id) && id[0] < '8' && BigInt(`0x${id}`) > 1n;
const lines = value => value === undefined ? [] : (Array.isArray(value) ? value : [value]).flatMap(line => line.split(/\r?\n/));

async function loadIds(filename) {
  let source;
  try { source = await readFile(filename, 'utf8'); }
  catch (error) {
    if (error.code === 'ENOENT') return { formatVersion: 1, minecraftVersion: '1.21.1', ids: {} };
    throw error;
  }
  const state = JSON.parse(source);
  if (state.formatVersion !== 1 || state.minecraftVersion !== '1.21.1' || !state.ids || typeof state.ids !== 'object' || Array.isArray(state.ids)) {
    throw new Error(`Invalid ID map: ${filename}`);
  }
  const used = new Set();
  for (const [key, id] of Object.entries(state.ids)) {
    if (!compatibleId(id) || used.has(id)) throw new Error(`Invalid, reserved, out-of-range, or duplicate ID for ${key} in ${filename}`);
    used.add(id);
  }
  return state;
}

/** Allocate all object IDs through the existing ftbq.mjs ids command. */
export async function allocateIds(keys, state) {
  const ids = { ...state.ids };
  const used = new Set(Object.values(ids));
  const missing = [...new Set(keys)].filter(key => !Object.hasOwn(ids, key));
  let index = 0;
  for (let attempt = 0; index < missing.length && attempt < 8; attempt++) {
    // Roughly half of random unsigned 64-bit values fit Java's signed range.
    const count = (missing.length - index) * 2 + 16;
    const { stdout } = await runFile(process.execPath, [utility, 'ids', String(count)], { maxBuffer: Math.max(1024 * 1024, count * 20) });
    const generated = stdout.trim().split(/\r?\n/);
    if (generated.length !== count || generated.some(id => !hexId.test(id))) throw new Error('ftbq.mjs ids returned malformed output.');
    for (const id of generated) {
      if (index === missing.length) break;
      if (!compatibleId(id) || used.has(id)) continue;
      used.add(id);
      ids[missing[index++]] = id;
    }
  }
  if (index !== missing.length) throw new Error('Unable to allocate unique nonzero FTB IDs.');
  return { ...state, ids };
}

function objectiveToTask(objective, id) {
  const task = { id, type: objective.type };
  switch (objective.type) {
    case 'item': return { ...task, item: { id: objective.item, count: 1 }, count: long(objective.count), consume_items: objective.consume ?? false };
    case 'checkmark': return task;
    case 'advancement': return { ...task, advancement: objective.advancement };
    case 'kill': return { ...task, entity: objective.entity, value: long(objective.count) };
    case 'dimension': return { ...task, dimension: objective.dimension };
    default: throw new Error(`Unsupported objective ${objective.type}`);
  }
}

function rewardToNative(reward, id) {
  const native = { id, type: reward.type };
  switch (reward.type) {
    case 'item': return { ...native, item: { id: reward.item, count: 1 }, count: reward.count };
    case 'xp': return { ...native, xp: reward.amount };
    case 'xp_levels': return { ...native, xp_levels: reward.amount };
    case 'command': return { ...native, command: reward.command, permission_level: reward.permissionLevel ?? 2 };
    default: throw new Error(`Unsupported reward ${reward.type}`);
  }
}

function idKeys(graph, layouts) {
  const keys = ['group:book'];
  for (const chapter of graph.chapters) {
    keys.push(`chapter:${chapter.key}`);
    for (const quest of chapter.quests) {
      const full = `${chapter.key}/${quest.key}`;
      keys.push(`quest:${full}`);
      quest.objectives.forEach((_, index) => keys.push(`task:${full}:${index}`));
      (quest.rewards ?? []).forEach((_, index) => keys.push(`reward:${full}:${index}`));
    }
    for (const link of layouts.get(chapter.key).links) keys.push(`link:${chapter.key}:${link.target}`);
  }
  return keys;
}

async function makeDocuments(graph, layouts, ids) {
  const files = new Map();
  const locale = {};
  const group = ids['group:book'];
  locale[`chapter_group.${group}.title`] = graph.book.title;
  files.set('quests/data.snbt', { kind: 'data', document: {
    version: 13, fallback_locale: graph.book.locale, default_quest_shape: 'circle',
    default_consume_items: false, default_autoclaim_rewards: 'disabled',
    default_reward_team: false, progression_mode: 'linear',
  } });
  files.set('quests/chapter_groups.snbt', { kind: 'chapterGroups', document: { chapter_groups: [{ id: group, order_index: 0 }] } });
  for (const [index, chapter] of graph.chapters.entries()) {
    const id = ids[`chapter:${chapter.key}`];
    const layout = layouts.get(chapter.key);
    locale[`chapter.${id}.title`] = chapter.name;
    if (lines(chapter.description).length) locale[`chapter.${id}.chapter_subtitle`] = lines(chapter.description);
    const native = {
      id, filename: id, group, order_index: index,
      default_quest_shape: chapter.kind === 'tips' ? 'square' : 'circle',
      quests: chapter.quests.map(raw => {
        const full = `${chapter.key}/${raw.key}`;
        const quest = graph.quests.get(full);
        const questId = ids[`quest:${full}`];
        const { x, y } = layout.positions.get(full);
        locale[`quest.${questId}.title`] = quest.title;
        if (lines(quest.description).length) locale[`quest.${questId}.quest_desc`] = lines(quest.description);
        return {
          id: questId, x: double(x), y: double(y), optional: quest.optional,
          dependencies: quest.dependencies.map(key => ids[`quest:${key}`]),
          dependency_requirement: 'all_completed',
          tasks: quest.objectives.map((objective, number) => objectiveToTask(objective, ids[`task:${full}:${number}`])),
          rewards: (quest.rewards ?? []).map((reward, number) => rewardToNative(reward, ids[`reward:${full}:${number}`])),
        };
      }),
      quest_links: layout.links.map(link => ({
        id: ids[`link:${chapter.key}:${link.target}`], linked_quest: ids[`quest:${link.target}`],
        x: double(link.x), y: double(link.y),
      })),
    };
    const entry = graph.chapterGraphs.get(chapter.key).entry;
    if (entry) native.autofocus_id = ids[`quest:${entry}`];
    files.set(`quests/chapters/${id}.snbt`, { kind: 'chapter', document: native });
  }
  files.set(`quests/lang/${graph.book.locale}.snbt`, { kind: 'lang', document: locale });
  // Round-trip every generated document through snbt-js and the version schema
  // before creating any output directory.
  const serialized = new Map();
  for (const [filename, { kind, document }] of files) {
    const source = stringifySnbt(document);
    const errors = await validateDocument(parseSnbt(source), kind, { version: graph.book.minecraftVersion });
    if (errors.length) throw new Error(`Generated ${filename} failed validation: ${JSON.stringify(errors)}`);
    serialized.set(filename, source);
  }
  return serialized;
}

async function assertEmptyDestination(directory) {
  try {
    const info = await lstat(directory);
    if (!info.isDirectory() || info.isSymbolicLink() || (await readdir(directory)).length) {
      throw new Error(`Output must be a new or empty directory: ${directory}`);
    }
  } catch (error) { if (error.code !== 'ENOENT') throw error; }
}

/** Validate content, allocate IDs, lay out the DAG, then emit native 1.21.1 files. */
export async function convertBook(manifestPath, { out, version, ids: idsPath, layoutConfig = {} } = {}) {
  if (!out) throw new Error('An explicit output directory is required.');
  const manifest = path.resolve(manifestPath);
  const output = path.resolve(out);
  const statePath = path.resolve(idsPath ?? path.join(path.dirname(manifest), '..', 'id-map.json'));
  const graph = await loadBook(manifest);
  if (graph.book.minecraftVersion !== '1.21.1' || (version && version !== graph.book.minecraftVersion)) {
    throw new Error('The converter supports Minecraft 1.21.1 only; --version must match book.json.');
  }
  // Keep mapping/drafts outside the directory that will be copied into Minecraft.
  const stateRelative = path.relative(output, statePath);
  if (!stateRelative || (!stateRelative.startsWith(`..${path.sep}`) && stateRelative !== '..' && !path.isAbsolute(stateRelative))) {
    throw new Error('The ID map must be outside the native output directory.');
  }
  await assertEmptyDestination(output);
  const layouts = layoutBook(graph, layoutConfig);
  const state = await allocateIds(idKeys(graph, layouts), await loadIds(statePath));
  const files = await makeDocuments(graph, layouts, state.ids);
  // Recheck after asynchronous preparation; never overwrite an existing quest book.
  await assertEmptyDestination(output);
  await mkdir(path.dirname(statePath), { recursive: true });
  const temporaryMap = `${statePath}.${randomUUID()}.tmp`;
  await writeFile(temporaryMap, `${JSON.stringify(state, null, 2)}\n`, { flag: 'wx' });
  await rename(temporaryMap, statePath);
  for (const [filename, source] of files) {
    const target = path.join(output, filename);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, source, { flag: 'wx' });
  }
  return { graph, layouts, ids: state.ids, idsPath: statePath, output, files: [...files.keys()], chapters: graph.chapters.length, quests: graph.quests.size };
}
