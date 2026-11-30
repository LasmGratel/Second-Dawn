import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { validateDirectory, validateDocument, classifyFile } from '../lib/validator.mjs';
import { parseSnbt } from '../lib/snbt.mjs';

const cli = fileURLToPath(new URL('../validate.mjs', import.meta.url));
const chapter = `{
  id: "0000000000000001"
  filename: "intro"
  quests: [{
    id: "0000000000000002"
    x: 0.0d
    y: -1.5d
    tasks: [{ id: "0000000000000003", type: "item", item: { id: "minecraft:stone", count: 1 }, count: 8L }]
    rewards: [{ id: "0000000000000004", type: "xp", xp: 500 }]
  }]
}`;

async function fixture(t, entries) {
  const root = await mkdtemp(path.join(tmpdir(), 'ftbquests-validator-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const [relative, text] of Object.entries(entries)) {
    const file = path.join(root, relative);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, text, 'utf8');
  }
  return root;
}

async function snapshot(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const result = {};
  for (const entry of entries) {
    result[entry.name] = entry.isDirectory()
      ? await snapshot(path.join(directory, entry.name))
      : (await readFile(path.join(directory, entry.name))).toString('base64');
  }
  return result;
}

test('validates every supported document kind and language fragments without modifying input', async t => {
  const root = await fixture(t, {
    'data.snbt': '{ version: 13, progression_mode: "flexible", default_consume_items: false }',
    'chapter_groups.snbt': '{ chapter_groups: [{ id: "0000000000000005" }] }',
    'chapters/intro.snbt': chapter,
    'reward_tables/example.snbt': '{ id: "0000000000000006", rewards: [{ id: "0000000000000007", item: { id: "minecraft:stone" }, weight: 0.8f }] }',
    'lang/zh_cn.snbt': '{ quest.0000000000000002.title: "开始", quest.0000000000000002.quest_desc: ["第一行", "第二行"] }',
    'lang/en_us/chapters/intro.snbt_merged': '{ quest.0000000000000002.title: "Start" }',
    'README.md': 'Ignored non-SNBT documentation.',
  });
  const before = await snapshot(root);
  const report = await validateDirectory(root, { version: '1.21.1' });
  assert.equal(report.valid, true, JSON.stringify(report.files.filter(file => !file.valid)));
  assert.equal(report.total, 6);
  assert.deepEqual(report.extensions, { snbt: 5, snbtMerged: 1 });
  assert.deepEqual(report.objects, { quests: 1, tasks: 1, rewards: 1, rewardTableEntries: 1 });
  assert.deepEqual(report.ignored, ['README.md']);
  assert.deepEqual(await snapshot(root), before);
});

test('reports nested schema paths for invalid coordinates and task payloads', async () => {
  const document = parseSnbt(chapter);
  document.quests[0].x = 'not a coordinate';
  document.quests[0].tasks[0].item = false;
  const errors = await validateDocument(document, 'chapter');
  assert.ok(errors.some(error => error.path === '/quests/0/x'));
  assert.ok(errors.some(error => error.path === '/quests/0/tasks/0/item'));
});

test('rejects invalid object IDs, string counts, booleans, and enum values', async () => {
  const document = parseSnbt(chapter);
  document.quests[0].id = 'NOT_A_HEX_ID';
  document.quests[0].tasks[0].count = '8';
  const errors = await validateDocument(document, 'chapter');
  assert.ok(errors.some(error => error.path === '/quests/0/id'));
  assert.ok(errors.some(error => error.path === '/quests/0/tasks/0/count'));
  assert.ok((await validateDocument({ default_consume_items: 'false' }, 'data')).length);
  assert.ok((await validateDocument({ progression_mode: 'impossible' }, 'data')).length);
});

test('validates exact long table references without rounding or accepting arbitrary strings', async () => {
  const document = parseSnbt(chapter);
  document.quests[0].rewards = [parseSnbt('{ id: "0000000000000008", type: "random", table_id: -9223372036854775808L }')];
  assert.deepEqual(await validateDocument(document, 'chapter'), []);
  document.quests[0].rewards[0].table_id = 'not a table reference';
  assert.ok((await validateDocument(document, 'chapter')).length);
});

test('allows addon task types and payloads while checking common object fields', async () => {
  const document = parseSnbt(chapter);
  document.quests[0].tasks[0] = { id: '0000000000000009', type: 'example:addon_task', value: 'custom payload', addon_data: { arbitrary: [1, 2] } };
  assert.deepEqual(await validateDocument(document, 'chapter'), []);
  document.quests[0].tasks[0].id = 123;
  assert.ok((await validateDocument(document, 'chapter')).length);
});

test('checks namespaced builtins, default table items, chapter groups, and locale values', async () => {
  const document = parseSnbt(chapter);
  document.quests[0].tasks[0].type = 'ftbquests:item';
  document.quests[0].tasks[0].item = false;
  assert.ok((await validateDocument(document, 'chapter')).length);
  assert.ok((await validateDocument({ id: '0000000000000006', rewards: [{ item: false }] }, 'rewardTable')).length);
  assert.ok((await validateDocument({ chapter_groups: [{ id: 'invalid' }] }, 'chapterGroups')).length);
  assert.ok((await validateDocument({ 'quest.0000000000000002.title': 123 }, 'lang')).length);
  document.quests[0].tasks[0] = { id: '0000000000000003', type: 'location', position: [1, 2] };
  assert.ok((await validateDocument(document, 'chapter')).length);
});

test('reports parse errors and unsupported locations without silently skipping SNBT', async t => {
  const root = await fixture(t, {
    'chapters/good.snbt': chapter,
    'chapters/bad.snbt': '{ quests: [',
    'unexpected.snbt': '{}',
  });
  const report = await validateDirectory(root);
  assert.equal(report.valid, false);
  assert.equal(report.total, 3);
  assert.equal(report.failed, 2);
  assert.equal(report.passed, 1);
  assert.equal(report.files.find(file => file.file.endsWith('bad.snbt')).issues[0].stage, 'parse');
  assert.equal(report.files.find(file => file.file === 'unexpected.snbt').valid, false);
});

test('unsupported versions, empty folders, and missing roots fail explicitly', async t => {
  const root = await fixture(t, {});
  await assert.rejects(validateDirectory(root, { version: '1.19.2' }), /Unsupported version/);
  await assert.rejects(validateDirectory(root), /No .snbt/);
  await assert.rejects(validateDirectory(path.join(root, 'missing')), /Cannot open quest directory/);
});

test('CLI returns machine-readable success, validation failure, and usage exit codes', async t => {
  const root = await fixture(t, { 'chapters/intro.snbt': chapter });
  const invoke = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
  const success = invoke(root, '--version', '1.21.1', '--json');
  assert.equal(success.status, 0, success.stdout + success.stderr);
  assert.equal(JSON.parse(success.stdout).passed, 1);
  await writeFile(path.join(root, 'chapters/intro.snbt'), chapter.replace('x: 0.0d', 'x: "bad"'));
  const failure = invoke(root, '--json');
  assert.equal(failure.status, 1, failure.stdout + failure.stderr);
  assert.equal(JSON.parse(failure.stdout).failed, 1);
  const version = invoke(root, '--version', '2.0.0', '--json');
  assert.equal(version.status, 2);
  assert.match(JSON.parse(version.stdout).error, /Unsupported version/);
  assert.equal(invoke('--not-an-option').status, 2);
  assert.equal(invoke('--help').status, 0);
});

test('classifies Windows paths and language fragments', () => {
  assert.equal(classifyFile('chapters\\intro.snbt'), 'chapter');
  assert.equal(classifyFile('lang/zh_cn/chapters/intro.snbt_merged'), 'lang');
  assert.equal(classifyFile('unrecognized.snbt'), null);
});

const legacyChapter = `{
  id: "0000000000000001"
  filename: "legacy"
  title: "Legacy quest book"
  subtitle: ["Chapter overview", "Minecraft 1.20.1"]
  icon: "minecraft:iron_ingot"
  quests: [{
    id: "0000000000000002"
    title: "Collect iron"
    subtitle: "Eight ingots"
    description: ["Submit the material."]
    x: 0.0d
    y: 1.5d
    tasks: [{
      id: "0000000000000003"
      type: "item"
      item: { id: "minecraft:iron_ingot", Count: 1b, tag: {display: {Name: '"Iron"'}} }
      count: 8L
    }]
    rewards: [{ id: "0000000000000004", type: "item", item: "minecraft:diamond" }]
    quest_enhance_disable_scroll_paging: false
  }]
}`;

test('1.20.1 accepts legacy items and inline chapter subtitles through its own schema', async () => {
  const document = parseSnbt(legacyChapter);
  assert.deepEqual(await validateDocument(document, 'chapter', { version: '1.20.1' }), []);
  const modernErrors = await validateDocument(document, 'chapter', { version: '1.21.1' });
  assert.ok(modernErrors.some(error => error.path === '/subtitle'));
});

test('1.20.1 still rejects invalid IDs, item types, coordinates, and localized text', async () => {
  const document = parseSnbt(legacyChapter);
  document.quests[0].id = 'invalid';
  document.quests[0].x = 'left';
  document.quests[0].tasks[0].item = false;
  document.subtitle = [42];
  const errors = await validateDocument(document, 'chapter', { version: '1.20.1' });
  for (const pointer of ['/quests/0/id', '/quests/0/x', '/quests/0/tasks/0/item', '/subtitle/0']) {
    assert.ok(errors.some(error => error.path === pointer), pointer);
  }
});

test('1.20.1 schema handles settings, groups, reward tables, and localization', async () => {
  const version = { version: '1.20.1' };
  assert.deepEqual(await validateDocument({ version: 13, default_consume_items: false }, 'data', version), []);
  assert.deepEqual(await validateDocument({ chapter_groups: [{ id: '0000000000000005', title: 'Progression' }] }, 'chapterGroups', version), []);
  assert.deepEqual(await validateDocument({ id: '0000000000000006', rewards: [{ item: 'minecraft:stone', weight: 0.5 }] }, 'rewardTable', version), []);
  assert.deepEqual(await validateDocument({ greeting: 'Welcome' }, 'lang', version), []);
  assert.ok((await validateDocument({ default_consume_items: 'false' }, 'data', version)).length);
});

test('1.20.1 validates legacy NBT matching and fluid task payloads', async () => {
  const document = parseSnbt(legacyChapter);
  const task = document.quests[0].tasks[0];
  task.match_nbt = true;
  task.weak_nbt_match = false;
  assert.deepEqual(await validateDocument(document, 'chapter', { version: '1.20.1' }), []);
  task.match_nbt = 'strict';
  const matchingErrors = await validateDocument(document, 'chapter', { version: '1.20.1' });
  assert.ok(matchingErrors.some(error => error.path === '/quests/0/tasks/0/match_nbt'));
  document.quests[0].tasks[0] = parseSnbt('{id:"0000000000000003",type:"fluid",fluid:"minecraft:water",amount:1000L,nbt:{}}');
  assert.deepEqual(await validateDocument(document, 'chapter', { version: '1.20.1' }), []);
  document.quests[0].tasks[0].fluid = { id: 'minecraft:water' };
  assert.ok((await validateDocument(document, 'chapter', { version: '1.20.1' })).length);
});

test('1.20.1 catches item fields that belong to newer Minecraft formats', async () => {
  const document = parseSnbt(legacyChapter);
  const task = document.quests[0].tasks[0];
  task.item.count = 1;
  task.item.components = {};
  task.match_components = 'strict';
  const errors = await validateDocument(document, 'chapter', { version: '1.20.1' });
  for (const pointer of ['/quests/0/tasks/0/item/count', '/quests/0/tasks/0/item/components', '/quests/0/tasks/0/match_components']) {
    assert.ok(errors.some(error => error.path === pointer), pointer);
  }
});

test('a direct chapters directory validates all chapters and preserves their contents', async t => {
  const root = await fixture(t, {
    'chapters/legacy.snbt': legacyChapter,
    'chapters/second.snbt': legacyChapter.replaceAll('0000000000000001', '0000000000000011'),
    'data.snbt': '{version:13}',
  });
  const before = await snapshot(root);
  const chapterRoot = path.join(root, 'chapters');
  const report = await validateDirectory(chapterRoot, { version: '1.20.1' });
  assert.equal(report.valid, true, JSON.stringify(report.files.filter(file => !file.valid)));
  assert.equal(report.directoryKind, 'chapters');
  assert.equal(report.total, 2);
  assert.equal(report.counts.chapter, 2);
  assert.equal(report.counts.data, 0);
  assert.ok(report.files.every(file => file.kind === 'chapter'));
  assert.deepEqual(await snapshot(root), before);
  const cliReport = spawnSync(process.execPath, [cli, chapterRoot, '--version', '1.20.1', '--json'], { encoding: 'utf8' });
  assert.equal(cliReport.status, 0, cliReport.stdout + cliReport.stderr);
  assert.equal(JSON.parse(cliReport.stdout).passed, 2);
});

test('direct reward-table and language directories preserve their document kinds', async t => {
  const root = await fixture(t, {
    'reward_tables/loot.snbt': '{id:"0000000000000006",rewards:[{item:"minecraft:stone"}]}',
    'lang/zh_cn.snbt': '{greeting:"你好"}',
  });
  const tables = await validateDirectory(path.join(root, 'reward_tables'), { version: '1.20.1' });
  assert.equal(tables.valid, true);
  assert.equal(tables.counts.rewardTable, 1);
  const lang = await validateDirectory(path.join(root, 'lang'), { version: '1.20.1' });
  assert.equal(lang.valid, true);
  assert.equal(lang.counts.lang, 1);
});

test('unknown files inside a direct chapters directory fail without being skipped', async t => {
  const root = await fixture(t, {
    'chapters/legacy.snbt': legacyChapter,
    'chapters/nested/unrecognized.snbt': '{}',
  });
  const report = await validateDirectory(path.join(root, 'chapters'), { version: '1.20.1' });
  assert.equal(report.total, 2);
  assert.equal(report.failed, 1);
  assert.equal(report.counts.unknown, 1);
});

test('an ftbquests root validates the complete nested quest book without modifying files', async t => {
  const root = await fixture(t, {
    'ftbquests/quests/data.snbt': '{version:13,default_consume_items:false}',
    'ftbquests/quests/chapter_groups.snbt': '{chapter_groups:[{id:"0000000000000005"}]}',
    'ftbquests/quests/chapters/legacy.snbt': legacyChapter,
    'ftbquests/quests/reward_tables/loot.snbt': '{id:"0000000000000006",rewards:[{item:"minecraft:stone"}]}',
    'ftbquests/quests/lang/zh_cn.snbt': '{greeting:"你好"}',
  });
  const input = path.join(root, 'ftbquests');
  const before = await snapshot(root);
  const report = await validateDirectory(input, { version: '1.20.1' });
  assert.equal(report.valid, true, JSON.stringify(report.files.filter(file => !file.valid)));
  assert.equal(report.directoryKind, 'ftbquests');
  assert.equal(report.total, 5);
  assert.deepEqual(report.counts, { data: 1, chapterGroups: 1, chapter: 1, rewardTable: 1, lang: 1, unknown: 0 });
  assert.ok(report.files.every(file => file.file.startsWith('quests/')));
  assert.deepEqual(await snapshot(root), before);
  const cliReport = spawnSync(process.execPath, [cli, input, '--version', '1.20.1', '--json'], { encoding: 'utf8' });
  assert.equal(cliReport.status, 0, cliReport.stdout + cliReport.stderr);
  assert.equal(JSON.parse(cliReport.stdout).total, 5);
});

test('an ftbquests root reports SNBT outside its supported quest-book layout', async t => {
  const root = await fixture(t, {
    'ftbquests/quests/chapters/legacy.snbt': legacyChapter,
    'ftbquests/elsewhere.snbt': '{}',
    'ftbquests/quests/unrecognized.snbt': '{}',
  });
  const report = await validateDirectory(path.join(root, 'ftbquests'), { version: '1.20.1' });
  assert.equal(report.total, 3);
  assert.equal(report.passed, 1);
  assert.equal(report.failed, 2);
  assert.equal(report.counts.unknown, 2);
});

test('1.20.1 empty locale placeholders pass with explicit notes and unchanged input', async t => {
  const root = await fixture(t, {
    'ftbquests/quests/data.snbt': '{version:13}',
    'ftbquests/quests/lang/en_us.snbt': '',
    'ftbquests/quests/lang/zh_cn.snbt': '\uFEFF \t\r\n',
  });
  const input = path.join(root, 'ftbquests');
  const before = await snapshot(root);
  const report = await validateDirectory(input, { version: '1.20.1' });
  assert.equal(report.valid, true);
  assert.equal(report.passed, 3);
  assert.deepEqual(report.emptyLanguageFiles, ['quests/lang/en_us.snbt', 'quests/lang/zh_cn.snbt']);
  for (const file of report.files.filter(file => file.kind === 'lang')) {
    assert.equal(file.notes[0].code, 'empty_optional_locale');
    assert.deepEqual(file.issues, []);
  }
  assert.deepEqual(await snapshot(root), before);
  const cliReport = spawnSync(process.execPath, [cli, input, '--version', '1.20.1', '--json'], { encoding: 'utf8' });
  assert.equal(cliReport.status, 0, cliReport.stdout + cliReport.stderr);
  assert.equal(JSON.parse(cliReport.stdout).emptyLanguageFiles.length, 2);
  const modern = await validateDirectory(input, { version: '1.21.1' });
  assert.equal(modern.failed, 2);
  assert.deepEqual(modern.emptyLanguageFiles, []);
});

test('empty chapters, reward tables, settings, and malformed locales still fail', async t => {
  const root = await fixture(t, {
    'ftbquests/quests/data.snbt': '',
    'ftbquests/quests/chapter_groups.snbt': '',
    'ftbquests/quests/chapters/empty.snbt': '',
    'ftbquests/quests/reward_tables/empty.snbt': '',
    'ftbquests/quests/lang/malformed.snbt': '{greeting:',
    'ftbquests/quests/lang/invalid.snbt': '{greeting:42}',
    'ftbquests/elsewhere.snbt': '',
  });
  const report = await validateDirectory(path.join(root, 'ftbquests'), { version: '1.20.1' });
  assert.equal(report.total, 7);
  assert.equal(report.failed, 7);
  assert.deepEqual(report.emptyLanguageFiles, []);
  assert.ok(report.files.every(file => file.notes.length === 0));
});

const visibleChapter = (id, questIds, targets = [], title = 'Same title') => JSON.stringify({
  id,
  quests: questIds.map(questId => ({ id: questId, title })),
  quest_links: targets.map((target, index) => ({ id: `70000000000000${String(index).padStart(2, '0')}`, linked_quest: target })),
});

test('chapter overlap allows one shared quest, deduplicates links, and compares IDs rather than titles', async t => {
  const root = await fixture(t, {
    'chapters/first.snbt': visibleChapter('1000000000000001', ['000000000000000A', '000000000000000B']),
    'chapters/second.snbt': visibleChapter('1000000000000002', ['000000000000000C'], ['000000000000000a', '#000000000000000A']),
    'chapters/third.snbt': visibleChapter('1000000000000003', ['000000000000000D'], ['000000000000000A']),
  });
  const before = await snapshot(root);
  const report = await validateDirectory(root);
  assert.equal(report.valid, true, JSON.stringify(report.files));
  assert.equal(report.passed, 3);
  assert.deepEqual(await snapshot(root), before);
});

test('chapter overlap rejects two shared quests and reports both files and identities', async t => {
  const root = await fixture(t, {
    'ftbquests/quests/chapters/first.snbt': visibleChapter('1000000000000001', ['000000000000000A', '000000000000000B']),
    'ftbquests/quests/chapters/second.snbt': visibleChapter('1000000000000002', ['000000000000000C'], ['000000000000000a', '000000000000000b']),
    'ftbquests/quests/chapters/unrelated.snbt': visibleChapter('1000000000000003', ['000000000000000D']),
  });
  const input = path.join(root, 'ftbquests');
  const before = await snapshot(root);
  const report = await validateDirectory(input);
  assert.equal(report.valid, false);
  assert.equal(report.total, 3);
  assert.equal(report.passed, 1);
  assert.equal(report.failed, 2);
  for (const file of report.files.filter(file => !file.valid)) {
    assert.equal(file.issues.length, 1);
    const issue = file.issues[0];
    assert.equal(issue.stage, 'semantic');
    assert.equal(issue.code, 'shared_quest_limit');
    assert.deepEqual(issue.params, {
      chapters: ['quests/chapters/first.snbt', 'quests/chapters/second.snbt'],
      sharedQuestIds: ['000000000000000A', '000000000000000B'],
      maxSharedQuests: 1,
    });
    assert.match(issue.message, /first\.snbt.*second\.snbt.*at most one/);
  }
  assert.deepEqual(await snapshot(root), before);
  const cliReport = spawnSync(process.execPath, [cli, input, '--json'], { encoding: 'utf8' });
  assert.equal(cliReport.status, 1, cliReport.stdout + cliReport.stderr);
  assert.equal(JSON.parse(cliReport.stdout).failed, 2);
});

test('chapter overlap also detects duplicate owned IDs and intersections between two sets of links', async t => {
  const root = await fixture(t, {
    'chapters/first.snbt': visibleChapter('1000000000000001', ['000000000000000A', '000000000000000B']),
    'chapters/second.snbt': visibleChapter('1000000000000002', ['000000000000000a', '000000000000000b']),
    'chapters/third.snbt': visibleChapter('1000000000000003', ['000000000000000C'], ['000000000000000A', '000000000000000B']),
    'chapters/fourth.snbt': visibleChapter('1000000000000004', ['000000000000000D'], ['000000000000000A', '000000000000000B']),
  });
  const report = await validateDirectory(path.join(root, 'chapters'));
  assert.equal(report.failed, 4);
  assert.ok(report.files.every(file => file.issues.length === 3 && file.issues.every(issue => issue.stage === 'semantic')));
});

test('chapter overlap normalizes exact legacy long and safe numeric targets in either schema version', async t => {
  const root = await fixture(t, {
    'chapters/first.snbt': visibleChapter('1000000000000001', ['7FFFFFFFFFFFFFFE', '000000000000000A']),
    'chapters/second.snbt': '{ id:"1000000000000002",quests:[{id:"000000000000000C"}],quest_links:[{id:"7000000000000001",linked_quest:9223372036854775806L},{id:"7000000000000002",linked_quest:10}] }',
  });
  for (const version of ['1.20.1', '1.21.1']) {
    const report = await validateDirectory(path.join(root, 'chapters'), { version });
    assert.equal(report.failed, 2, version);
    assert.deepEqual(new Set(report.files[0].issues[0].params.sharedQuestIds), new Set(['7FFFFFFFFFFFFFFE', '000000000000000A']));
  }
});

test('chapter overlap skips malformed/schema-invalid chapters without adding secondary semantic errors', async t => {
  const root = await fixture(t, {
    'chapters/first.snbt': visibleChapter('1000000000000001', ['000000000000000A', '000000000000000B']),
    'chapters/invalid.snbt': visibleChapter('NOT_AN_ID', ['000000000000000A', '000000000000000B']),
    'chapters/malformed.snbt': '{quests:[',
  });
  const report = await validateDirectory(root);
  assert.equal(report.failed, 2);
  assert.equal(report.files.find(file => file.file.endsWith('first.snbt')).valid, true);
  assert.ok(report.files.every(file => file.issues.every(issue => issue.stage !== 'semantic')));
});
