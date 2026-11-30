import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, mkdir, readFile, writeFile, readdir, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { convertBook } from '../lib/converter.mjs';
import { parseSnbt } from '../lib/snbt.mjs';
import { validateDirectory } from '../lib/validator.mjs';
import { stringifySnbt, double } from '../lib/serialize.mjs';

const quest = (key, dependencies = [], extra = {}) => ({ key, title: key, dependencies, objectives: [{ type: 'checkmark' }], ...extra });
async function fixture(t) {
  const root = await mkdtemp(path.join(tmpdir(), 'ftbquests-converter-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const drafts = path.join(root, 'quests-work', 'json');
  await mkdir(drafts, { recursive: true });
  const chapters = [
    { key: 'intro', name: '介绍', description: ['第一行', '第二行'], kind: 'progression', quests: [
      quest('read', [], { title: '开始 "探险" & 学习', description: '第一行\n第二行' }),
      quest('ready', ['read'], { objectives: [
        { type: 'item', item: 'minecraft:stone', count: 9007199254740991 },
        { type: 'advancement', advancement: 'minecraft:story/mine_stone' },
        { type: 'kill', entity: 'minecraft:zombie', count: 4 },
        { type: 'dimension', dimension: 'minecraft:the_nether' },
      ], rewards: [
        { type: 'item', item: 'minecraft:bread', count: 2 },
        { type: 'xp', amount: 25 }, { type: 'xp_levels', amount: 1 },
        { type: 'command', command: 'say Ready', permissionLevel: 2 },
      ] }),
    ] },
    { key: 'tips', name: '小提示', kind: 'tips', quests: [quest('tip')] },
    { key: 'finale', name: '终章', kind: 'progression', quests: [quest('begin'), quest('win', ['begin'])] },
    { key: 'collection', name: '收藏', kind: 'collection', quests: [quest('a'), quest('b'), quest('all', ['a', 'b'])] },
  ];
  const names = chapters.map(chapter => `${chapter.key}.json`);
  for (const chapter of chapters) await writeFile(path.join(drafts, `${chapter.key}.json`), JSON.stringify(chapter));
  const book = path.join(drafts, 'book.json');
  await writeFile(book, JSON.stringify({ title: 'Test pack', minecraftVersion: '1.21.1', locale: 'zh_cn', chapters: names }));
  return { root, drafts, book };
}

async function snapshot(directory) {
  const result = {};
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    result[entry.name] = entry.isDirectory() ? await snapshot(path.join(directory, entry.name)) : await readFile(path.join(directory, entry.name), 'utf8');
  }
  return result;
}

test('converts every supported objective/reward, lossless totals, links, IDs and localization into valid native files', async t => {
  const { root, drafts, book } = await fixture(t);
  const source = await snapshot(drafts);
  const out = path.join(root, 'config', 'ftbquests');
  const result = await convertBook(book, { out, version: '1.21.1' });
  const validation = await validateDirectory(out, { version: '1.21.1' });
  assert.equal(validation.valid, true, JSON.stringify(validation.files));
  assert.equal(validation.total, 7);
  assert.equal(validation.objects.quests, 8);
  assert.equal(validation.objects.tasks, 11);
  assert.deepEqual(await snapshot(drafts), source);
  const documents = await Promise.all(result.files.map(async file => ({ file, data: parseSnbt(await readFile(path.join(out, file), 'utf8')) })));
  const native = key => documents.find(({ data }) => data.id === result.ids[`chapter:${key}`]).data;
  const intro = native('intro'), finale = native('finale');
  assert.equal(intro.filename, intro.id);
  assert.deepEqual(finale.quests[0].dependencies, [result.ids['quest:intro/ready']]);
  assert.deepEqual(intro.quest_links, []);
  assert.equal(finale.quest_links[0].linked_quest, result.ids['quest:intro/ready']);
  const visible = chapter => new Set([...chapter.quests.map(quest => quest.id), ...chapter.quest_links.map(link => link.linked_quest)]);
  const introQuests = visible(intro), finaleQuests = visible(finale);
  assert.deepEqual([...introQuests].filter(id => finaleQuests.has(id)), [result.ids['quest:intro/ready']]);
  assert.ok(!result.graph.edges.some(edge => edge.from === 'finale/win'));
  assert.equal(intro.quests[1].tasks[0].count.$nbtLong, '9007199254740991');
  assert.equal(intro.quests[1].tasks[0].consume_items, false);
  assert.equal(intro.quests[1].tasks[1].advancement, 'minecraft:story/mine_stone');
  assert.equal(intro.quests[1].tasks[2].value.$nbtLong, '4');
  assert.equal(intro.quests[1].tasks[3].dimension, 'minecraft:the_nether');
  assert.equal(intro.quests[1].rewards[0].count, 2);
  assert.equal(intro.quests[1].rewards[1].xp, 25);
  assert.equal(intro.quests[1].rewards[2].xp_levels, 1);
  assert.equal(intro.quests[1].rewards[3].permission_level, 2);
  assert.ok(native('collection').quests.every(q => q.optional));
  assert.ok(native('tips').quests.every(q => q.optional && q.dependencies.length === 0));
  const locale = documents.find(({ file }) => file.includes('/lang/')).data;
  // A literal '&' is escaped for FTB Library's formatter; the SNBT source holds "\\&".
  assert.equal(locale[`quest.${intro.quests[0].id}.title`], '开始 "探险" \\& 学习');
  assert.deepEqual(locale[`quest.${intro.quests[0].id}.quest_desc`], ['第一行', '第二行']);
  assert.deepEqual(locale[`chapter.${intro.id}.chapter_subtitle`], ['第一行', '第二行']);
  const allIds = [];
  for (const { file, data } of documents) {
    if (file.includes('/chapters/')) {
      allIds.push(data.id, ...data.quest_links.map(link => link.id));
      for (const q of data.quests) allIds.push(q.id, ...q.tasks.map(task => task.id), ...q.rewards.map(reward => reward.id));
    } else if (data.chapter_groups) allIds.push(...data.chapter_groups.map(group => group.id));
  }
  assert.equal(new Set(allIds).size, allIds.length);
  assert.ok(allIds.every(id => /^[0-7][0-9A-F]{15}$/.test(id) && BigInt(`0x${id}`) > 1n));
  const regenerated = await convertBook(book, { out: path.join(root, 'regenerated') });
  assert.deepEqual(regenerated.ids, result.ids);
  assert.deepEqual(await snapshot(regenerated.output), await snapshot(out));
});

test('rejects existing output and bad ID maps without changing source or destination', async t => {
  const { root, drafts, book } = await fixture(t);
  const out = path.join(root, 'ftbquests');
  await mkdir(out);
  await writeFile(path.join(out, 'keep.snbt'), 'user data');
  const before = await snapshot(root);
  await assert.rejects(convertBook(book, { out }), /new or empty/);
  assert.deepEqual(await snapshot(root), before);
  const ids = path.join(root, 'bad-map.json');
  await writeFile(ids, JSON.stringify({ formatVersion: 1, minecraftVersion: '1.21.1', ids: { a: '1111111111111111', b: '1111111111111111' } }));
  const invalidOut = path.join(root, 'invalid');
  await assert.rejects(convertBook(book, { out: invalidOut, ids }), /duplicate ID/);
  await assert.rejects(stat(invalidOut), { code: 'ENOENT' });
  for (const unsupported of ['0000000000000000', '0000000000000001', '8000000000000000', 'FFFFFFFFFFFFFFFF']) {
    await writeFile(ids, JSON.stringify({ formatVersion: 1, minecraftVersion: '1.21.1', ids: { a: unsupported } }));
    await assert.rejects(convertBook(book, { out: invalidOut, ids }), /reserved, out-of-range/);
    await assert.rejects(stat(invalidOut), { code: 'ENOENT' });
  }
  assert.deepEqual(await snapshot(drafts), before['quests-work'].json);
});

test('version mismatch and invalid content fail before IDs or output are written', async t => {
  const { root, drafts, book } = await fixture(t);
  const out = path.join(root, 'ftbquests');
  await assert.rejects(convertBook(book, { out, version: '1.20.1' }), /1.21.1 only/);
  const chapterFile = path.join(drafts, 'intro.json');
  const chapter = JSON.parse(await readFile(chapterFile, 'utf8'));
  chapter.quests[0].x = 2;
  await writeFile(chapterFile, JSON.stringify(chapter));
  await assert.rejects(convertBook(book, { out }), /additional properties/);
  await assert.rejects(stat(out), { code: 'ENOENT' });
  await assert.rejects(stat(path.join(root, 'quests-work', 'id-map.json')), { code: 'ENOENT' });
});

test('a second shared quest is rejected before writing IDs or native files', async t => {
  const { root, drafts, book } = await fixture(t);
  const chapterFile = path.join(drafts, 'finale.json');
  const chapter = JSON.parse(await readFile(chapterFile, 'utf8'));
  chapter.quests[0].dependencies = ['intro/read'];
  await writeFile(chapterFile, JSON.stringify(chapter));
  const before = await snapshot(drafts);
  const out = path.join(root, 'ftbquests');
  await assert.rejects(convertBook(book, { out }), /Chapters intro and finale share 2 quests/);
  await assert.rejects(stat(out), { code: 'ENOENT' });
  await assert.rejects(stat(path.join(root, 'quests-work', 'id-map.json')), { code: 'ENOENT' });
  assert.deepEqual(await snapshot(drafts), before);
});

test('serializer rejects unsupported values and preserves typed numbers through snbt-js', () => {
  const source = stringifySnbt({ x: double(0), y: double(-1.25), count: { $nbtLong: '9223372036854775807' }, text: '反斜线\\和"引号' });
  assert.match(source, /x: 0\.0d/);
  assert.match(source, /y: -1\.25d/);
  assert.equal(parseSnbt(source).count.$nbtLong, '9223372036854775807');
  assert.equal(parseSnbt(source).text, '反斜线\\和"引号');
  assert.throws(() => stringifySnbt({ value: null }), /Unsupported/);
  assert.throws(() => stringifySnbt({ value: 2147483648 }), /explicit long/);
  assert.throws(() => stringifySnbt({ value: { $nbtLong: '9223372036854775808' } }), /64-bit/);
  assert.throws(() => stringifySnbt({ value: '\u0000' }), /control character/);
  assert.throws(() => stringifySnbt({ value: '\uD800' }), /lone surrogates/);
  assert.throws(() => stringifySnbt({ value: '\uDC00' }), /lone surrogates/);
  assert.equal(parseSnbt(stringifySnbt({ value: '钻石 💎\t完成\n下一行' })).value, '钻石 💎\t完成\n下一行');
});

test('groups become native chapter groups; independent starts get no bridge and can take autofocus', async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'ftbquests-groups-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const drafts = path.join(root, 'quests-work', 'json');
  await mkdir(drafts, { recursive: true });
  const chapters = [
    { key: 'shelter', name: 'Shelter', kind: 'progression', quests: [quest('wake'), quest('sealed', ['wake'])] },
    { key: 'lifeline', name: 'Lifeline', kind: 'progression', entry: 'dark',
      quests: [quest('dark'), quest('soil', [], { start: true, title: 'Soil & Ash' }), quest('radaway', ['dark', 'soil'])] },
    { key: 'moon', name: 'Moon', kind: 'progression', quests: [quest('land', [], { start: true }), quest('base', ['land'])] },
  ];
  for (const chapter of chapters) await writeFile(path.join(drafts, `${chapter.key}.json`), JSON.stringify(chapter));
  const book = path.join(drafts, 'book.json');
  await writeFile(book, JSON.stringify({ title: 'Book', minecraftVersion: '1.21.1', locale: 'en_us', groups: [
    { key: 'act-1', title: 'Act I: Escape & Exodus', chapters: ['shelter.json', 'lifeline.json'] },
    { key: 'act-2', title: 'Act II', chapters: ['moon.json'] },
  ] }));
  const out = path.join(root, 'ftbquests');
  const result = await convertBook(book, { out });
  const validation = await validateDirectory(out, { version: '1.21.1' });
  assert.equal(validation.valid, true, JSON.stringify(validation.files));
  const read = async file => parseSnbt(await readFile(path.join(out, file), 'utf8'));
  const groups = (await read('quests/chapter_groups.snbt')).chapter_groups;
  assert.deepEqual(groups.map(group => group.id), [result.ids['group:act-1'], result.ids['group:act-2']]);
  const chapter = key => read(`quests/chapters/${result.ids[`chapter:${key}`]}.snbt`);
  const [shelter, lifeline, moon] = await Promise.all(['shelter', 'lifeline', 'moon'].map(chapter));
  assert.deepEqual([shelter.group, shelter.order_index, lifeline.order_index], [result.ids['group:act-1'], 0, 1]);
  assert.deepEqual([moon.group, moon.order_index], [result.ids['group:act-2'], 0]);
  const byId = (doc, key) => doc.quests.find(q => q.id === result.ids[`quest:${key}`]);
  assert.deepEqual(byId(lifeline, 'lifeline/dark').dependencies, [result.ids['quest:shelter/sealed']]);
  assert.deepEqual(byId(lifeline, 'lifeline/soil').dependencies, []);
  assert.deepEqual(byId(moon, 'moon/land').dependencies, []);
  assert.equal(moon.autofocus_id, result.ids['quest:moon/land']);
  const locale = await read('quests/lang/en_us.snbt');
  assert.equal(locale[`chapter_group.${result.ids['group:act-1']}.title`], 'Act I: Escape \\& Exodus');
  assert.equal(locale[`quest.${result.ids['quest:lifeline/soil']}.title`], 'Soil \\& Ash');
});
