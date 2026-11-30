/** Find chapter pairs sharing more than one distinct quest identity. */
export function findSharedQuestConflicts(chapters) {
  const owners = new Map();
  const pairs = new Map();
  for (const { key, questKeys } of chapters) {
    for (const quest of new Set(questKeys)) {
      const previous = owners.get(quest) ?? [];
      for (const other of previous) {
        if (!pairs.has(other)) pairs.set(other, new Map());
        const right = pairs.get(other);
        if (!right.has(key)) right.set(key, []);
        right.get(key).push(quest);
      }
      previous.push(key);
      owners.set(quest, previous);
    }
  }
  const conflicts = [];
  for (const [left, rightChapters] of pairs) {
    for (const [right, questKeys] of rightChapters) {
      if (questKeys.length > 1) conflicts.push({ left, right, questKeys });
    }
  }
  return conflicts;
}

/** Own quests plus incoming quest-link targets, as displayed by the converter. */
export function projectChapterQuests(graph) {
  const visible = new Map([...graph.chapterGraphs].map(([key, chapter]) => [key, new Set(chapter.questKeys)]));
  for (const { from, to } of graph.edges) {
    const source = graph.quests.get(from), target = graph.quests.get(to);
    if (!source || !target) throw new Error('Cannot project an unknown quest dependency.');
    if (source.chapterKey !== target.chapterKey) visible.get(target.chapterKey).add(from);
  }
  return [...visible].map(([key, questKeys]) => ({ key, questKeys }));
}
