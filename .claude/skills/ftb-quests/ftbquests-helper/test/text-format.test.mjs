import assert from 'node:assert/strict';
import { test } from 'node:test';
import { escapeAmpersands, ampersandIssues } from '../lib/text-format.mjs';
import { formattingIssues } from '../lib/validator.mjs';

test('escapes literal ampersands but keeps formatting codes and existing escapes', () => {
  assert.equal(escapeAmpersands('Rations & Fermentation'), 'Rations \\& Fermentation');
  assert.equal(escapeAmpersands('R&D and AT&T'), 'R\\&D and AT\\&T');
  assert.equal(escapeAmpersands('Use the &eSalvage Crowbar&r now'), 'Use the &eSalvage Crowbar&r now');
  assert.equal(escapeAmpersands('&#FF8800orange&r'), '&#FF8800orange&r');
  assert.equal(escapeAmpersands('already \\& escaped'), 'already \\& escaped');
  assert.equal(escapeAmpersands('trailing &'), 'trailing \\&');
  assert.equal(escapeAmpersands('&&'), '\\&\\&');
});

test('reports ampersands FTB Library would reject', () => {
  assert.deepEqual(ampersandIssues('&eok&r \\& fine'), []);
  assert.equal(ampersandIssues('Rations & Fermentation').length, 1);
  assert.equal(ampersandIssues('end &').length, 1);
  assert.equal(ampersandIssues('&x').length, 1);
});

test('the validator flags unescaped ampersands in lang values and inline chapter text', () => {
  const lang = { 'quest.0000000000000002.title': 'A & B', 'quest.0000000000000002.quest_desc': ['ok', 'C &! D'], 'chapter.0000000000000003.title': 'Fine \\& dandy' };
  const issues = formattingIssues(lang, 'lang');
  assert.deepEqual(issues.map(issue => issue.path), ['/quest.0000000000000002.title', '/quest.0000000000000002.quest_desc/1']);
  assert.ok(issues.every(issue => issue.code === 'unescaped_ampersand'));
  const chapter = { id: '0000000000000001', title: 'X & Y', quests: [{ id: '0000000000000002', title: '&aok', description: ['Z & W'] }] };
  assert.deepEqual(formattingIssues(chapter, 'chapter').map(issue => issue.path), ['/title', '/quests/0/description/0']);
});
