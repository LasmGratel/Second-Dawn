import { layoutConfigs } from '../config/layouts.mjs';
import { findSharedQuestConflicts, projectChapterQuests } from './chapter-sharing.mjs';

const algorithms = new Map();

/** Register an algorithm returning Map<questKey, {x, y}> from chapter inputs. */
export function registerLayout(name, algorithm) {
  if (typeof name !== 'string' || !name || typeof algorithm !== 'function') {
    throw new TypeError('A layout registration needs a nonempty name and a function.');
  }
  if (algorithms.has(name)) throw new Error(`Layout algorithm already registered: ${name}.`);
  algorithms.set(name, algorithm);
}

function positive(config, field) {
  const value = config[field];
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new Error(`Layout ${field} must be a finite positive number.`);
  }
  return value;
}

function topological(questKeys, edges) {
  const index = new Map(questKeys.map((key, i) => [key, i]));
  if (index.size !== questKeys.length) throw new Error('A layout chapter contains duplicate quest keys.');
  const outgoing = new Map(questKeys.map(key => [key, []]));
  const indegree = new Map(questKeys.map(key => [key, 0]));
  for (const { from, to } of edges) {
    if (!index.has(from) || !index.has(to)) throw new Error('Layout edge has an unknown chapter quest.');
    outgoing.get(from).push(to);
    indegree.set(to, indegree.get(to) + 1);
  }
  const ready = questKeys.filter(key => indegree.get(key) === 0);
  const order = [];
  while (ready.length) {
    ready.sort((a, b) => index.get(a) - index.get(b));
    const key = ready.shift();
    order.push(key);
    for (const to of outgoing.get(key)) {
      indegree.set(to, indegree.get(to) - 1);
      if (indegree.get(to) === 0) ready.push(to);
    }
  }
  if (order.length !== questKeys.length) throw new Error('Cannot lay out a cyclic chapter graph.');
  return { order, outgoing };
}

function crossingCount(layers, segments) {
  const positions = new Map();
  layers.forEach(layer => layer.forEach((key, i) => positions.set(key, i)));
  let count = 0;
  for (const edges of segments) {
    for (let i = 0; i < edges.length; i++) {
      for (let j = i + 1; j < edges.length; j++) {
        const a = edges[i], b = edges[j];
        if ((positions.get(a.from) - positions.get(b.from))
          * (positions.get(a.to) - positions.get(b.to)) < 0) count++;
      }
    }
  }
  return count;
}

/** Sugiyama: rank assignment, long-edge subdivision, crossing reduction, coordinates. */
export function sugiyamaLayout({ questKeys, edges }, config) {
  const rankSpacing = positive(config, 'rankSpacing');
  const nodeSpacing = positive(config, 'nodeSpacing');
  if (!Number.isInteger(config.sweeps) || config.sweeps < 0 || config.sweeps > 1000) {
    throw new Error('Layout sweeps must be an integer from 0 to 1000.');
  }
  if (!questKeys.length) return new Map();
  const { order, outgoing } = topological(questKeys, edges);
  const ranks = new Map(questKeys.map(key => [key, 0]));
  for (const key of order) {
    for (const to of outgoing.get(key)) ranks.set(to, Math.max(ranks.get(to), ranks.get(key) + 1));
  }
  const maxRank = Math.max(...ranks.values());
  let layers = Array.from({ length: maxRank + 1 }, () => []);
  for (const key of order) layers[ranks.get(key)].push(key);
  const segments = Array.from({ length: maxRank }, () => []);
  const incoming = new Map(), expandedOutgoing = new Map();
  const connect = (from, to, rank) => {
    segments[rank].push({ from, to });
    if (!incoming.has(to)) incoming.set(to, []);
    if (!expandedOutgoing.has(from)) expandedOutgoing.set(from, []);
    incoming.get(to).push(from);
    expandedOutgoing.get(from).push(to);
  };
  edges.forEach(({ from, to }, edgeIndex) => {
    let previous = from;
    for (let rank = ranks.get(from) + 1; rank < ranks.get(to); rank++) {
      // Symbols keep virtual nodes separate from all user working identifiers.
      const dummy = Symbol(`edge-${edgeIndex}-rank-${rank}`);
      layers[rank].push(dummy);
      connect(previous, dummy, rank - 1);
      previous = dummy;
    }
    connect(previous, to, ranks.get(to) - 1);
  });

  let best = layers.map(layer => [...layer]);
  let bestCrossings = crossingCount(layers, segments);
  const reorder = (rank, adjacentRank, neighbors) => {
    const adjacent = new Map(layers[adjacentRank].map((key, i) => [key, i]));
    const previous = new Map(layers[rank].map((key, i) => [key, i]));
    const barycenter = key => {
      const points = (neighbors.get(key) ?? []).map(neighbor => adjacent.get(neighbor)).filter(value => value !== undefined);
      return points.length ? points.reduce((a, b) => a + b, 0) / points.length : previous.get(key);
    };
    const centers = new Map(layers[rank].map(key => [key, barycenter(key)]));
    layers[rank].sort((a, b) => centers.get(a) - centers.get(b) || previous.get(a) - previous.get(b));
  };
  for (let sweep = 0; sweep < config.sweeps; sweep++) {
    for (let rank = 1; rank <= maxRank; rank++) reorder(rank, rank - 1, incoming);
    const downward = crossingCount(layers, segments);
    if (downward < bestCrossings) { bestCrossings = downward; best = layers.map(layer => [...layer]); }
    for (let rank = maxRank - 1; rank >= 0; rank--) reorder(rank, rank + 1, expandedOutgoing);
    const upward = crossingCount(layers, segments);
    if (upward < bestCrossings) { bestCrossings = upward; best = layers.map(layer => [...layer]); }
  }
  layers = best;
  const positions = new Map();
  layers.forEach((layer, rank) => {
    layer.forEach((key, i) => {
      if (typeof key === 'string') positions.set(key, {
        x: rank * rankSpacing,
        y: (i - (layer.length - 1) / 2) * nodeSpacing,
      });
    });
  });
  return positions;
}

export function gridLayout({ questKeys, edges }, config) {
  const columnSpacing = positive(config, 'columnSpacing');
  const rowSpacing = positive(config, 'rowSpacing');
  const columns = config.columns === 'auto' ? Math.max(1, Math.ceil(Math.sqrt(questKeys.length))) : config.columns;
  if (!Number.isInteger(columns) || columns < 1) throw new Error('Grid columns must be a positive integer or "auto".');
  if (config.ranked !== undefined && typeof config.ranked !== 'boolean') throw new Error('Grid ranked must be a boolean.');
  const { order, outgoing } = topological(questKeys, edges);
  const ranks = new Map(order.map(key => [key, 0]));
  if (config.ranked) {
    for (const key of order) {
      for (const to of outgoing.get(key)) ranks.set(to, Math.max(ranks.get(to), ranks.get(key) + 1));
    }
  }
  const layers = [];
  for (const key of order) {
    const rank = ranks.get(key);
    if (!layers[rank]) layers[rank] = [];
    layers[rank].push(key);
  }
  const positions = new Map();
  let rowOffset = 0;
  for (const layer of layers) {
    for (const [i, key] of layer.entries()) {
      positions.set(key, {
        x: (i % columns) * columnSpacing,
        y: (rowOffset + Math.floor(i / columns)) * rowSpacing,
      });
    }
    rowOffset += Math.ceil(layer.length / columns);
  }
  return positions;
}

registerLayout('sugiyama', sugiyamaLayout);
registerLayout('grid', gridLayout);

function assertPositions(positions, questKeys, chapterKey) {
  if (!(positions instanceof Map) || positions.size !== questKeys.length) {
    throw new Error(`Layout for ${chapterKey} must return one position per quest.`);
  }
  const occupied = new Set();
  for (const key of questKeys) {
    const point = positions.get(key);
    if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) {
      throw new Error(`Layout for ${chapterKey} returned an invalid position for ${key}.`);
    }
    const location = `${point.x},${point.y}`;
    if (occupied.has(location)) throw new Error(`Layout for ${chapterKey} returned overlapping quest positions.`);
    occupied.add(location);
  }
}

function linkPositions(targets, x, spacing, direction) {
  const sorted = [...targets].map(([target, values]) => ({
    target, desired: values.reduce((a, b) => a + b, 0) / values.length,
  })).sort((a, b) => a.desired - b.desired || a.target.localeCompare(b.target));
  let last = -Infinity;
  const assigned = sorted.map(link => {
    const y = Math.max(link.desired, last + spacing);
    last = y;
    return { ...link, y };
  });
  const shift = assigned.length
    ? assigned.reduce((sum, link) => sum + link.desired - link.y, 0) / assigned.length : 0;
  return assigned.map(({ target, y }) => ({ target, x, y: y + shift, direction }));
}

/** Assign generated coordinates and chapter-local views of cross-chapter edges. */
export function layoutBook(graph, overrides = {}) {
  if (!overrides || typeof overrides !== 'object' || Array.isArray(overrides)) throw new TypeError('Layout overrides must be an object.');
  const conflicts = findSharedQuestConflicts(projectChapterQuests(graph));
  if (conflicts.length) {
    const { left, right, questKeys } = conflicts[0];
    throw new Error(`Chapters ${left} and ${right} share ${questKeys.length} quests; at most one shared quest is allowed for continuation.`);
  }
  const result = new Map();
  for (const chapter of graph.chapters) {
    const defaults = layoutConfigs[chapter.kind];
    if (!defaults) throw new Error(`Unknown chapter layout kind: ${chapter.kind}.`);
    const override = overrides[chapter.kind] === undefined ? {} : overrides[chapter.kind];
    if (!override || typeof override !== 'object' || Array.isArray(override)) throw new TypeError(`Layout override for ${chapter.kind} must be an object.`);
    const config = { ...defaults, ...override };
    const algorithm = algorithms.get(config.algorithm);
    if (!algorithm) throw new Error(`Unknown layout algorithm: ${config.algorithm}.`);
    const chapterGraph = graph.chapterGraphs.get(chapter.key);
    if (!chapterGraph) throw new Error(`Missing graph for chapter ${chapter.key}.`);
    const questKeys = [...chapterGraph.questKeys];
    const local = new Set(questKeys);
    const edges = graph.edges.filter(edge => local.has(edge.from) && local.has(edge.to));
    const positions = algorithm({ chapter, questKeys, edges }, config);
    assertPositions(positions, questKeys, chapter.key);
    const incoming = new Map();
    const append = (targets, target, y) => {
      if (!targets.has(target)) targets.set(target, []);
      targets.get(target).push(y);
    };
    for (const edge of graph.edges) {
      if (!local.has(edge.from) && local.has(edge.to)) append(incoming, edge.from, positions.get(edge.to).y);
    }
    const xs = [...positions.values()].map(point => point.x);
    const offset = positive(config, 'linkOffset');
    const spacing = positive(config, 'linkSpacing');
    const minX = xs.length ? Math.min(...xs) : 0;
    // Only the receiving chapter displays the shared predecessor. Showing both
    // edge endpoints in both chapters would make them share two quests.
    const links = linkPositions(incoming, minX - offset, spacing, 'incoming');
    result.set(chapter.key, { positions, links, algorithm: config.algorithm });
  }
  return result;
}
