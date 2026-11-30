import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { layoutConfigs } from '../config/layouts.mjs';
import { gridLayout, layoutBook, registerLayout, sugiyamaLayout } from '../lib/layout.mjs';
import { renderBookSvg } from '../lib/preview.mjs';
import { loadBook } from '../lib/authoring.mjs';

function makeGraph(definitions, edges = []) {
  const chapters = definitions.map(([key, kind, names]) => ({
    key, kind, name: key,
    quests: names.map(name => ({ key: name, title: name })),
  }));
  const quests = new Map();
  const chapterGraphs = new Map();
  for (const chapter of chapters) {
    const questKeys = chapter.quests.map(quest => `${chapter.key}/${quest.key}`);
    chapterGraphs.set(chapter.key, { chapter, questKeys });
    chapter.quests.forEach((quest, i) => quests.set(questKeys[i], {
      ...quest, fullKey: questKeys[i], chapterKey: chapter.key,
    }));
  }
  return { chapters, quests, chapterGraphs, edges };
}

function assertUniquePositions(positions) {
  const seen = new Set();
  for (const point of positions.values()) {
    assert.ok(Number.isFinite(point.x));
    assert.ok(Number.isFinite(point.y));
    const serialized = `${point.x},${point.y}`;
    assert.ok(!seen.has(serialized), `Overlapping position ${serialized}`);
    seen.add(serialized);
  }
}

test('progression is left-to-right through branches, merges, and long edges', () => {
  const edges = [
    { from: 'story/start', to: 'story/a' },
    { from: 'story/start', to: 'story/b' },
    { from: 'story/a', to: 'story/c' },
    { from: 'story/b', to: 'story/c' },
    { from: 'story/c', to: 'story/end' },
    { from: 'story/start', to: 'story/end' },
  ];
  const graph = makeGraph([['story', 'progression', ['start', 'a', 'b', 'c', 'end']]], edges);
  const result = layoutBook(graph).get('story');
  assert.equal(result.algorithm, 'sugiyama');
  assert.equal(result.positions.size, 5);
  assertUniquePositions(result.positions);
  for (const { from, to } of edges) assert.ok(result.positions.get(from).x < result.positions.get(to).x);
  assert.deepEqual(layoutBook(graph), layoutBook(graph));
});

test('barycentric sweeps remove an avoidable adjacent-layer crossing', () => {
  const questKeys = ['start', 'a', 'b', 'c', 'd', 'end'];
  const edges = [
    { from: 'start', to: 'a' }, { from: 'start', to: 'b' },
    { from: 'a', to: 'd' }, { from: 'b', to: 'c' },
    { from: 'c', to: 'end' }, { from: 'd', to: 'end' },
  ];
  const before = sugiyamaLayout({ questKeys, edges }, { ...layoutConfigs.progression, sweeps: 0 });
  const after = sugiyamaLayout({ questKeys, edges }, layoutConfigs.progression);
  const crossing = positions => (positions.get('a').y - positions.get('b').y)
    * (positions.get('d').y - positions.get('c').y) < 0;
  assert.equal(crossing(before), true);
  assert.equal(crossing(after), false);
});

test('collection and tips use distinct grids and configurable spacing', () => {
  const graph = makeGraph([
    ['collect', 'collection', ['a', 'b', 'c', 'd', 'e']],
    ['help', 'tips', ['a', 'b', 'c', 'd']],
  ]);
  const defaults = layoutBook(graph);
  assert.deepEqual(defaults.get('collect').positions.get('collect/e'), { x: 0, y: 2.5 });
  assert.deepEqual(defaults.get('help').positions.get('help/d'), { x: 0, y: 2.5 });
  const custom = layoutBook(graph, { collection: { columns: 2, columnSpacing: 4, rowSpacing: 3 } });
  assert.deepEqual(custom.get('collect').positions.get('collect/d'), { x: 4, y: 3 });
  assert.deepEqual(custom.get('help'), defaults.get('help'));
  const automatic = gridLayout({ questKeys: ['a', 'b', 'c', 'd', 'e'], edges: [] }, {
    ...layoutConfigs.collection, columns: 'auto',
  });
  assert.deepEqual(automatic.get('d'), { x: 0, y: 2.5 });
});

test('collection ranks occupy separate grid row bands, including the shipped example', async () => {
  const questKeys = ['a', 'b', 'c', 'd', 'e', 'finish'];
  const edges = questKeys.slice(0, -1).map(from => ({ from, to: 'finish' }));
  const positions = gridLayout({ questKeys, edges }, layoutConfigs.collection);
  assert.deepEqual(positions.get('e'), { x: 0, y: 2.5 });
  assert.deepEqual(positions.get('finish'), { x: 0, y: 5 });
  for (const edge of edges) assert.ok(positions.get(edge.from).y < positions.get(edge.to).y);
  const graph = await loadBook(fileURLToPath(new URL('../examples/simple-1.21.1/quests-work/json/book.json', import.meta.url)));
  const collection = layoutBook(graph).get('souvenirs').positions;
  assert.deepEqual(collection.get('souvenirs/complete-set'), { x: 0, y: 2.5 });
  for (const edge of graph.edges.filter(edge => edge.to === 'souvenirs/complete-set')) {
    assert.ok(collection.get(edge.from).y < collection.get(edge.to).y);
  }
});

test('cross-chapter edges share only one deduplicated incoming quest per chapter pair', () => {
  const graph = makeGraph([
    ['first', 'progression', ['start', 'end']],
    ['second', 'progression', ['start', 'side', 'end']],
  ], [
    { from: 'first/start', to: 'first/end' },
    { from: 'first/end', to: 'second/start', automatic: true },
    { from: 'first/end', to: 'second/side' },
    { from: 'second/start', to: 'second/end' },
    { from: 'second/side', to: 'second/end' },
  ]);
  const layouts = layoutBook(graph);
  const first = layouts.get('first'), second = layouts.get('second');
  assert.equal(first.links.length, 0);
  assert.equal(second.links.length, 1);
  assert.equal(second.links[0].target, 'first/end');
  assert.ok(second.links[0].x < Math.min(...[...second.positions.values()].map(point => point.x)));
  assert.equal(second.links[0].direction, 'incoming');
  const visible = layout => new Set([...layout.positions.keys(), ...layout.links.map(link => link.target)]);
  const a = visible(first), b = visible(second);
  assert.deepEqual([...a].filter(key => b.has(key)), ['first/end']);
  for (const layout of layouts.values()) {
    assertUniquePositions(new Map([
      ...layout.positions,
      ...layout.links.map((link, i) => [`link-${i}`, link]),
    ]));
  }
});

test('layout rejects two shared predecessors even when authoring analysis is bypassed', () => {
  const graph = makeGraph([
    ['first', 'progression', ['start', 'end']],
    ['second', 'progression', ['start', 'end']],
  ], [
    { from: 'first/start', to: 'first/end' },
    { from: 'first/start', to: 'second/start' },
    { from: 'first/end', to: 'second/start' },
    { from: 'second/start', to: 'second/end' },
  ]);
  assert.throws(() => layoutBook(graph), /Chapters first and second share 2 quests/);
});

test('layout does not mutate graph objects or override configuration', () => {
  const graph = makeGraph([['story', 'progression', ['a', 'b']]], [{ from: 'story/a', to: 'story/b' }]);
  const overrides = { progression: { rankSpacing: 7, sweeps: 2 } };
  const beforeGraph = structuredClone(graph), beforeOverrides = structuredClone(overrides);
  const layout = layoutBook(graph, overrides).get('story');
  assert.equal(layout.positions.get('story/b').x, 7);
  assert.deepEqual(graph, beforeGraph);
  assert.deepEqual(overrides, beforeOverrides);
});

test('registered algorithms are extensible and their output is checked', () => {
  registerLayout('test-diagonal', ({ questKeys }) => new Map(questKeys.map((key, i) => [key, { x: i, y: i }])));
  const graph = makeGraph([['help', 'tips', ['a', 'b']]]);
  const result = layoutBook(graph, { tips: { algorithm: 'test-diagonal' } }).get('help');
  assert.deepEqual(result.positions.get('help/b'), { x: 1, y: 1 });
  assert.equal(result.algorithm, 'test-diagonal');
  assert.throws(() => registerLayout('test-diagonal', () => new Map()), /already registered/);
  assert.throws(() => registerLayout('', () => new Map()), /nonempty/);
  registerLayout('test-overlap', ({ questKeys }) => new Map(questKeys.map(key => [key, { x: 0, y: 0 }])));
  assert.throws(() => layoutBook(graph, { tips: { algorithm: 'test-overlap' } }), /overlapping/);
  registerLayout('test-invalid', () => new Map());
  assert.throws(() => layoutBook(graph, { tips: { algorithm: 'test-invalid' } }), /one position per quest/);
});

test('invalid configuration and cyclic or malformed input fail clearly', () => {
  const graph = makeGraph([['story', 'progression', ['a', 'b']]]);
  assert.throws(() => layoutBook(graph, { progression: { algorithm: 'unknown' } }), /Unknown layout algorithm/);
  assert.throws(() => layoutBook(graph, { progression: { rankSpacing: 0 } }), /rankSpacing/);
  assert.throws(() => layoutBook(graph, { progression: { sweeps: -1 } }), /sweeps/);
  assert.throws(() => layoutBook(graph, { progression: null }), /must be an object/);
  assert.throws(() => layoutBook(graph, []), /must be an object/);
  const cycle = { questKeys: ['a', 'b'], edges: [{ from: 'a', to: 'b' }, { from: 'b', to: 'a' }] };
  assert.throws(() => sugiyamaLayout(cycle, layoutConfigs.progression), /cyclic/);
  assert.throws(() => gridLayout(cycle, layoutConfigs.collection), /cyclic/);
  assert.throws(() => gridLayout({ questKeys: ['a'], edges: [] }, { ...layoutConfigs.collection, columns: 0 }), /columns/);
  assert.throws(() => gridLayout({ questKeys: ['a'], edges: [] }, { ...layoutConfigs.collection, ranked: 'yes' }), /ranked/);
  assert.throws(() => gridLayout({ questKeys: ['a', 'a'], edges: [] }, layoutConfigs.collection), /duplicate/);
  assert.throws(() => gridLayout({ questKeys: ['a'], edges: [{ from: 'a', to: 'b' }] }, layoutConfigs.collection), /unknown/);
});

test('SVG preview includes generated links and safely escaped multilingual labels', () => {
  const graph = makeGraph([
    ['first', 'progression', ['a']], ['second', 'progression', ['a']],
  ], [{ from: 'first/a', to: 'second/a', automatic: true }]);
  graph.chapters[0].name = '介绍 <Introduction>';
  graph.quests.get('first/a').title = '开局 & "准备"';
  graph.quests.get('first/a').optional = true;
  graph.quests.get('second/a').title = '<script>不要执行</script>';
  const svg = renderBookSvg(graph, layoutBook(graph), { title: '测试 & 任务书' });
  assert.match(svg, /^<svg xmlns=/);
  assert.match(svg, /介绍 &lt;Introduction&gt;/);
  assert.match(svg, /开局 &amp; &quot;准备&quot;/);
  assert.match(svg, /&lt;script&gt;不要执行&lt;\/script&gt;/);
  assert.doesNotMatch(svg, /<script>/);
  assert.doesNotMatch(svg, /Next chapter/);
  assert.match(svg, /Previous chapter/);
  assert.match(svg, /marker-end="url\(#arrow\)"/);
  assert.throws(() => renderBookSvg(graph, new Map()), /Missing preview layout/);
  assert.throws(() => renderBookSvg(graph, layoutBook(graph), { scaleX: 0 }), /positive/);
});
