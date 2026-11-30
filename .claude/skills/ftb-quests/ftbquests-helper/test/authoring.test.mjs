import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, mkdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { analyzeBook, loadBook, AuthoringError } from '../lib/authoring.mjs';

const quest = (key, dependencies = [], extra = {}) => ({ key, title: key, dependencies, objectives: [{ type: 'checkmark' }], ...extra });
const chapter = (key, kind = 'progression', quests = [quest('start'), quest('finish', ['start'])]) => ({ key, name: key, kind, quests });
const manifest = chapters => ({ title: 'Example book', minecraftVersion: '1.21.1', locale: 'en_us', chapters: chapters.map(value => `${value.key}.json`) });
const analyze = chapters => analyzeBook(manifest(chapters), chapters);

test('normalizes dependencies, preserves source order, and bridges progression around grid chapters', () => {
  const chapters = [
    chapter('intro', 'progression', [quest('start'), quest('left', ['start']), quest('right', ['start']), quest('finish', ['left', 'right'])]),
    chapter('tips', 'tips', [quest('help'), quest('extra')]),
    chapter('collection', 'collection', [quest('begin'), quest('medal', ['begin'])]),
    chapter('finale'),
  ];
  const before = structuredClone(chapters);
  const book = manifest(chapters);
  const graph = analyzeBook(book, chapters);
  assert.equal(graph.book, book);
  assert.equal(graph.chapters, chapters);
  assert.deepEqual(chapters, before);
  assert.deepEqual(graph.quests.get('intro/finish').dependencies, ['intro/left', 'intro/right']);
  assert.deepEqual(graph.quests.get('finale/start').dependencies, ['intro/finish']);
  assert.deepEqual(graph.edges.filter(edge => edge.automatic), [{ from: 'intro/finish', to: 'finale/start', automatic: true }]);
  assert.deepEqual(graph.chapterGraphs.get('intro').order, ['intro/start', 'intro/left', 'intro/right', 'intro/finish']);
  assert.equal(graph.chapterGraphs.get('intro').depth, 2);
  assert.equal(graph.chapterGraphs.get('intro').entry, 'intro/start');
  assert.equal(graph.chapterGraphs.get('intro').exit, 'intro/finish');
  assert.equal(graph.chapterGraphs.get('tips').entry, null);
  assert.equal(graph.chapterGraphs.get('tips').depth, 0);
  assert.equal(graph.quests.get('intro/start').optional, false);
  assert.equal(graph.quests.get('tips/help').optional, true);
  assert.equal(graph.quests.get('collection/medal').optional, true);
  assert.ok(!graph.edges.some(edge => edge.from === 'finale/finish'));
  const positions = new Map(graph.order.map((key, index) => [key, index]));
  assert.ok(graph.edges.every(edge => positions.get(edge.from) < positions.get(edge.to)));
});

test('an explicit bridge is not duplicated by automatic chaining', () => {
  const graph = analyze([chapter('intro'), chapter('finale', 'progression', [quest('start', ['intro/finish']), quest('finish', ['start'])])]);
  assert.deepEqual(graph.quests.get('finale/start').dependencies, ['intro/finish']);
  assert.equal(graph.edges.filter(edge => edge.from === 'intro/finish' && edge.to === 'finale/start').length, 1);
});

test('a chapter pair can reuse one continuation quest for multiple dependencies', () => {
  const graph = analyze([
    chapter('intro'),
    chapter('finale', 'progression', [quest('start', ['intro/finish']), quest('finish', ['start', 'intro/finish'])]),
  ]);
  assert.equal(graph.edges.filter(edge => edge.from === 'intro/finish').length, 2);
});

test('rejects a second shared quest after automatic chapter bridges are added', () => {
  const chapters = [
    chapter('intro'),
    chapter('finale', 'progression', [quest('start', ['intro/start']), quest('finish', ['start'])]),
  ];
  const before = structuredClone(chapters);
  assert.throws(() => analyze(chapters), error => {
    assert.ok(error instanceof AuthoringError);
    assert.match(error.message, /Chapters intro and finale share 2 quests/);
    assert.match(error.message, /intro\/start/);
    assert.match(error.message, /intro\/finish/);
    assert.match(error.message, /at most one shared quest/);
    return true;
  });
  assert.deepEqual(chapters, before);
});

test('checks nonadjacent chapter pairs without confusing equal local names or titles', () => {
  const valid = analyze([chapter('intro'), chapter('middle'), chapter('finale')]);
  assert.equal(valid.chapters.length, 3);
  const invalid = structuredClone(valid.chapters);
  invalid[2].quests[1].dependencies.push('intro/start', 'intro/finish');
  assert.throws(() => analyze(invalid), /Chapters intro and finale share 2 quests/);
});

test('overlap counts include quests linked into both chapters', () => {
  assert.throws(() => analyze([
    chapter('intro'), chapter('middle'),
    chapter('finale', 'progression', [quest('start', ['intro/finish']), quest('finish', ['start'])]),
  ]), /Chapters middle and finale share 2 quests \(intro\/finish, middle\/finish\)/);
});

test('accepts supported objectives and rewards without exposing layout or FTB identifiers', () => {
  const chapters = [chapter('intro', 'progression', [
    quest('start', [], {
      description: ['Collect resources', 'Then explore.'],
      objectives: [
        { type: 'item', item: 'minecraft:oak_log', count: 16, consume: false },
        { type: 'advancement', advancement: 'minecraft:story/mine_stone' },
        { type: 'kill', entity: 'minecraft:zombie', count: 5 },
        { type: 'dimension', dimension: 'minecraft:the_nether' },
      ],
      rewards: [
        { type: 'item', item: 'minecraft:diamond', count: 2 },
        { type: 'xp', amount: 100 },
        { type: 'xp_levels', amount: 1 },
        { type: 'command', command: 'say Well done', permissionLevel: 2 },
      ],
    }), quest('finish', ['start']),
  ])];
  assert.equal(analyze(chapters).quests.size, 2);
  for (const extra of [{ x: 1 }, { y: 0 }, { id: '0000000000000001' }]) {
    const invalid = structuredClone(chapters);
    Object.assign(invalid[0].quests[0], extra);
    assert.throws(() => analyze(invalid), /must NOT have additional properties/);
  }
  const invalid = structuredClone(chapters);
  invalid[0].x = 1;
  assert.throws(() => analyze(invalid), /must NOT have additional properties/);
});

test('rejects invalid types, incomplete objectives, and malformed resource identifiers', () => {
  for (const objective of [{ type: 'item', item: 'minecraft:stone', count: '1' }, { type: 'item', item: 'stone', count: 1 }, { type: 'kill', entity: 'minecraft:zombie' }]) {
    assert.throws(() => analyze([chapter('intro', 'progression', [quest('start', [], { objectives: [objective] }), quest('finish', ['start'])])]), AuthoringError);
  }
  const chapters = [chapter('intro')];
  const book = manifest(chapters);
  book.minecraftVersion = '1.20.1';
  assert.throws(() => analyzeBook(book, chapters), /must be equal to constant/);
});

test('native rewards use signed int counts while objective totals preserve larger exact integers', () => {
  const large = 2147483648;
  const valid = [chapter('intro', 'progression', [quest('start', [], {
    objectives: [{ type: 'item', item: 'minecraft:stone', count: large }, { type: 'kill', entity: 'minecraft:zombie', count: large }],
    rewards: [{ type: 'item', item: 'minecraft:stone', count: 2147483647 }, { type: 'xp', amount: 2147483647 }, { type: 'xp_levels', amount: 2147483647 }],
  }), quest('finish', ['start'])])];
  assert.equal(analyze(valid).quests.size, 2);
  for (const reward of [{ type: 'item', item: 'minecraft:stone', count: large }, { type: 'xp', amount: large }, { type: 'xp_levels', amount: large }]) {
    const invalid = structuredClone(valid);
    invalid[0].quests[0].rewards = [reward];
    assert.throws(() => analyze(invalid), /must be <= 2147483647/);
  }
});

test('rejects mismatched counts and duplicate chapter or quest keys', () => {
  assert.throws(() => analyzeBook(manifest([chapter('intro')]), []), /chapter count/);
  assert.throws(() => analyzeBook({ ...manifest([chapter('intro')]), chapters: ['first.json', 'second.json'] }, [chapter('intro'), chapter('intro')]), /Duplicate chapter key/);
  assert.throws(() => analyze([chapter('intro', 'progression', [quest('start'), quest('start')])]), /Duplicate quest key/);
});

test('unknown, self, and duplicate normalized dependencies report authored keys', () => {
  assert.throws(() => analyze([chapter('intro', 'progression', [quest('start'), quest('finish', ['missing'])])]), /intro\/finish: unknown dependency missing/);
  assert.throws(() => analyze([chapter('intro', 'progression', [quest('start'), quest('finish', ['finish'])])]), /intro\/finish: cannot depend on itself/);
  assert.throws(() => analyze([chapter('intro', 'progression', [quest('start'), quest('finish', ['start', 'intro/start'])])]), /duplicate normalized dependency intro\/start/);
});

test('rejects local cycles and cycles created by backward cross-chapter dependencies', () => {
  assert.throws(() => analyze([chapter('intro', 'progression', [quest('start', ['finish']), quest('finish', ['start'])])]), /dependency cycle/);
  assert.throws(() => analyze([
    chapter('intro', 'progression', [quest('start', ['finale/finish']), quest('finish', ['start'])]),
    chapter('finale'),
  ]), /Book: dependency cycle/);
});

test('progression must have one entry and one required exit', () => {
  assert.throws(() => analyze([chapter('intro', 'progression', [quest('alone')])]), /at least two quests/);
  assert.throws(() => analyze([chapter('intro', 'progression', [quest('start'), quest('finish', ['start']), quest('island')])]), /unmarked roots/);
  assert.throws(() => analyze([chapter('intro', 'progression', [quest('start'), quest('left', ['start']), quest('right', ['start'])])]), /one required exit/);
  assert.throws(() => analyze([chapter('intro', 'progression', [quest('left'), quest('right'), quest('finish', ['left', 'right'])])]), /unmarked roots/);
});

test('independent starts are extra roots that receive no bridge from the previous chapter', () => {
  const second = {
    ...chapter('second', 'progression', [
      quest('continue'),
      quest('scavenge', [], { start: true }),
      quest('farm', [], { start: true }),
      quest('finish', ['continue', 'scavenge', 'farm']),
    ]),
    entry: 'continue',
  };
  const graph = analyze([chapter('first'), second, chapter('third')]);
  const g = graph.chapterGraphs.get('second');
  assert.equal(g.entry, 'second/continue');
  assert.deepEqual(g.starts, ['second/scavenge', 'second/farm']);
  assert.deepEqual(graph.quests.get('second/continue').dependencies, ['first/finish']);
  assert.deepEqual(graph.quests.get('second/scavenge').dependencies, []);
  assert.deepEqual(graph.quests.get('second/farm').dependencies, []);
  assert.deepEqual(graph.quests.get('third/start').dependencies, ['second/finish']);
  // One unmarked root plus marked starts needs no explicit entry.
  const implicit = analyze([chapter('first'), { ...second, entry: undefined }]);
  assert.equal(implicit.chapterGraphs.get('second').entry, 'second/continue');
});

test('a chapter of only independent starts has no entry and no incoming bridge', () => {
  const graph = analyze([
    chapter('first'),
    chapter('open', 'progression', [quest('a', [], { start: true }), quest('b', [], { start: true }), quest('done', ['a', 'b'])]),
    chapter('last'),
  ]);
  assert.equal(graph.chapterGraphs.get('open').entry, null);
  assert.ok(!graph.edges.some(edge => edge.automatic && edge.to.startsWith('open/')));
  assert.deepEqual(graph.quests.get('last/start').dependencies, ['open/done']);
});

test('rejects misplaced entries and starts', () => {
  const base = [quest('start'), quest('finish', ['start'])];
  assert.throws(() => analyze([{ ...chapter('c', 'progression', base), entry: 'missing' }]), /unknown entry/);
  assert.throws(() => analyze([{ ...chapter('c', 'progression', base), entry: 'finish' }]), /cannot depend on quests in its own chapter/);
  assert.throws(() => analyze([chapter('c', 'progression', [quest('start'), quest('finish', ['start'], { start: true })])]), /independent start cannot depend/);
  assert.throws(() => analyze([chapter('c', 'progression', [quest('start', [], { start: true }), quest('finish', ['start'])]), { ...chapter('d', 'progression', [quest('s', [], { start: true }), quest('f', ['s'])]), entry: 's' }]), /cannot also be an independent start/);
  assert.throws(() => analyze([chapter('t', 'tips', [quest('a', [], { start: true })])]), /only progression chapters have independent starts/);
  assert.throws(() => analyze([{ ...chapter('t', 'tips', [quest('a')]), entry: 'a' }]), /only progression chapters have an entry/);
});

test('groups become chapter groups in manifest order; a flat manifest keeps the implicit book group', () => {
  const chapters = [chapter('one'), chapter('two'), chapter('three')];
  const book = {
    title: 'Book', minecraftVersion: '1.21.1', locale: 'en_us',
    groups: [
      { key: 'act-1', title: 'Act I', chapters: ['one.json', 'two.json'] },
      { key: 'act-2', title: 'Act II', chapters: ['three.json'] },
    ],
  };
  const graph = analyzeBook(book, chapters);
  assert.deepEqual(graph.groups.map(group => [group.key, group.chapterKeys]), [['act-1', ['one', 'two']], ['act-2', ['three']]]);
  // Progression continues across acts.
  assert.deepEqual(graph.quests.get('three/start').dependencies, ['two/finish']);
  assert.deepEqual(analyze(chapters).groups.map(group => group.key), ['book']);
  assert.throws(() => analyzeBook({ ...book, chapters: ['one.json'] }, chapters), /Book/);
  assert.throws(() => analyzeBook({ ...book, groups: [book.groups[0], { ...book.groups[1], key: 'act-1' }] }, chapters), /Duplicate group key/);
  assert.throws(() => analyzeBook({ ...book, groups: [book.groups[0], { ...book.groups[1], chapters: ['one.json'] }] }, chapters), /listed more than once/);
});

test('reachable optional side quests do not gate the required exit or next chapter', () => {
  const graph = analyze([
    chapter('intro', 'progression', [quest('start'), quest('bonus', ['start'], { optional: true }), quest('finish', ['start']), quest('extra', ['finish'], { optional: true })]),
    chapter('finale'),
  ]);
  assert.equal(graph.chapterGraphs.get('intro').entry, 'intro/start');
  assert.equal(graph.chapterGraphs.get('intro').exit, 'intro/finish');
  assert.deepEqual(graph.quests.get('finale/start').dependencies, ['intro/finish']);
  assert.equal(graph.quests.get('intro/start').optional, false);
  assert.equal(graph.quests.get('intro/bonus').optional, true);
});

test('collection graphs allow one or two edges of depth and multiple nonisolated components', () => {
  const graph = analyze([chapter('collect', 'collection', [
    quest('a'), quest('b', ['a']), quest('c', ['b']), quest('d'), quest('e', ['d']),
  ])]);
  assert.equal(graph.chapterGraphs.get('collect').depth, 2);
  assert.throws(() => analyze([chapter('collect', 'collection', [quest('island')])]), /isolated collection quests/);
  assert.throws(() => analyze([chapter('collect', 'collection', [quest('a'), quest('b', ['a']), quest('c', ['b']), quest('d', ['c'])])]), /collection depth must be 1 or 2/);
});

test('tips are isolated and collection dependencies remain within their chapter', () => {
  assert.throws(() => analyze([chapter('help', 'tips', [quest('a'), quest('b', ['a'])])]), /tips must be isolated/);
  assert.throws(() => analyze([chapter('help', 'tips', [quest('a')]), chapter('intro', 'progression', [quest('start', ['help/a']), quest('finish', ['start'])])]), /tips must be isolated/);
  assert.throws(() => analyze([chapter('intro'), chapter('collect', 'collection', [quest('a', ['intro/finish']), quest('b', ['a'])])]), /cross-chapter dependencies/);
  assert.throws(() => analyze([chapter('collect', 'collection', [quest('a'), quest('b', ['a'])]), chapter('intro', 'progression', [quest('start', ['collect/b']), quest('finish', ['start'])])]), /cross-chapter dependencies/);
});

test('required progression cannot depend on optional quests locally or across chapters', () => {
  assert.throws(() => analyze([chapter('intro', 'progression', [quest('start', [], { optional: true }), quest('finish', ['start'])])]), /entry intro\/start must be required/);
  assert.throws(() => analyze([
    chapter('intro', 'progression', [quest('start'), quest('bonus', ['start'], { optional: true }), quest('finish', ['start', 'bonus'])]),
  ]), /intro\/finish: required progression quest cannot depend on optional quest intro\/bonus/);
  assert.throws(() => analyze([
    chapter('intro', 'progression', [quest('start'), quest('finish', ['start']), quest('bonus', ['start'], { optional: true })]),
    chapter('finale', 'progression', [quest('start', ['intro/bonus']), quest('finish', ['start'])]),
  ]), /finale\/start: required progression quest cannot depend on optional quest intro\/bonus/);
});

async function fixture(t) {
  const root = await mkdtemp(path.join(tmpdir(), 'ftbquests-authoring-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const bookRoot = path.join(root, 'book');
  await mkdir(bookRoot);
  return { root, bookRoot, manifestPath: path.join(bookRoot, 'book.json') };
}

test('loads chapter JSON relative to the manifest without changing source files', async t => {
  const { bookRoot, manifestPath } = await fixture(t);
  const chapters = [chapter('intro')];
  const book = { ...manifest(chapters), chapters: ['chapters/intro.json'] };
  await mkdir(path.join(bookRoot, 'chapters'));
  const chapterPath = path.join(bookRoot, book.chapters[0]);
  const text = JSON.stringify(chapters[0], null, 2);
  await writeFile(chapterPath, text);
  await writeFile(manifestPath, '\uFEFF' + JSON.stringify(book));
  assert.equal((await loadBook(manifestPath)).quests.size, 2);
  assert.equal(await readFile(chapterPath, 'utf8'), text);
  assert.equal(await readFile(manifestPath, 'utf8'), '\uFEFF' + JSON.stringify(book));
});

test('rejects absolute chapter paths and traversal outside the manifest directory', async t => {
  const { root, manifestPath } = await fixture(t);
  const outside = path.join(root, 'outside.json');
  await writeFile(outside, JSON.stringify(chapter('intro')));
  for (const reference of [outside, '../outside.json', 'C:\\elsewhere\\chapter.json']) {
    await writeFile(manifestPath, JSON.stringify({ ...manifest([chapter('intro')]), chapters: [reference] }));
    await assert.rejects(loadBook(manifestPath), /must be relative|escapes the manifest directory/);
  }
});

test('rejects directory symlinks that escape the manifest directory', async t => {
  const { root, bookRoot, manifestPath } = await fixture(t);
  const outside = path.join(root, 'outside');
  await mkdir(outside);
  await writeFile(path.join(outside, 'intro.json'), JSON.stringify(chapter('intro')));
  try {
    await symlink(outside, path.join(bookRoot, 'linked'), process.platform === 'win32' ? 'junction' : 'dir');
  } catch (error) {
    if (error.code === 'EPERM' || error.code === 'EACCES') return t.skip('Symlink creation unavailable');
    throw error;
  }
  await writeFile(manifestPath, JSON.stringify({ ...manifest([chapter('intro')]), chapters: ['linked/intro.json'] }));
  await assert.rejects(loadBook(manifestPath), /symlink escapes the manifest directory/);
});

test('reports missing and malformed JSON with filenames', async t => {
  const { bookRoot, manifestPath } = await fixture(t);
  await assert.rejects(loadBook(manifestPath), /Cannot read JSON.*book\.json/);
  await writeFile(manifestPath, '{broken');
  await assert.rejects(loadBook(manifestPath), /Invalid JSON.*book\.json/);
  await writeFile(manifestPath, JSON.stringify(manifest([chapter('intro')])));
  await assert.rejects(loadBook(manifestPath), /Cannot resolve chapter intro\.json/);
  await writeFile(path.join(bookRoot, 'intro.json'), '{broken');
  await assert.rejects(loadBook(manifestPath), /Invalid JSON.*intro\.json/);
});
