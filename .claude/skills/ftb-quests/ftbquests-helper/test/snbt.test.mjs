import assert from 'node:assert/strict';
import test from 'node:test';
import { parseSnbt, SnbtParseError } from '../lib/snbt.mjs';

test('FTB newline separators and ordinary SNBT commas produce the same data', () => {
  assert.deepEqual(parseSnbt('{a: 1\nb: ["x"\n"y"]\nc: {enabled: true}}'), {
    a: 1, b: ['x', 'y'], c: { enabled: true },
  });
  assert.deepEqual(parseSnbt('{a: 1, b: ["x", "y"], c: {enabled: true},}'), {
    a: 1, b: ['x', 'y'], c: { enabled: true },
  });
});

test('nested task data, comments, and bare string values are normalized', () => {
  assert.deepEqual(parseSnbt(`{ # pack comment
    quests: [{
      id: "0123456789ABCDEF" // quest comment
      tasks: [{type: item, item: {id: "minecraft:diamond"}, count: 8L}]
    }]
  }`), { quests: [{ id: '0123456789ABCDEF', tasks: [{ type: 'item', item: { id: 'minecraft:diamond' }, count: { $nbtLong: '8' } }] }] });
});

test('quoted punctuation, URLs, comment-like text, and escapes stay inside strings', () => {
  assert.deepEqual(parseSnbt(String.raw`{
    text: "https://example.com/a#b [{},] \"quoted\" \\ path"
    lines: "first\nsecond\tcolumn"
    single: 'don\'t # // [ ]'
  }`), {
    text: 'https://example.com/a#b [{},] "quoted" \\ path',
    lines: 'first\nsecond\tcolumn',
    single: "don't # // [ ]",
  });
});

test('signed 64-bit longs and long arrays retain exact values and types', () => {
  assert.deepEqual(parseSnbt('{min: -9223372036854775808L, max: 9223372036854775807l, safe: 8L, values: [L;1L,-9223372036854775808L]}'), {
    min: { $nbtLong: '-9223372036854775808' },
    max: { $nbtLong: '9223372036854775807' },
    safe: { $nbtLong: '8' },
    values: [{ $nbtLong: '1' }, { $nbtLong: '-9223372036854775808' }],
  });
  assert.deepEqual(parseSnbt('{quoted: "8", number: 8}'), { quoted: '8', number: 8 });
});

test('numeric tags, typed arrays, and special compound keys remain usable', () => {
  assert.deepEqual(parseSnbt('{x: 1d, y: -.5d, z: +2.5e1, b: 1b, arr: [I; 1, -2], "__proto__": {value: 3}}'), {
    x: 1, y: -0.5, z: 25, b: 1, arr: [1, -2], ['__proto__']: { value: 3 },
  });
});

test('errors reject trailing input, missing delimiters, and invalid long values', () => {
  for (const source of ['{} garbage', '{}\n{}', '{a:}', '{a 1}', '[1,}', '{a:1', '"unfinished', '{n:9223372036854775808L}', '{n:1.2L}', '[L;"1"]']) {
    assert.throws(() => parseSnbt(source), SnbtParseError, source);
  }
  assert.throws(() => parseSnbt('{\n a: }'), /line 2, column 5/);
});

test('FTB optional commas and equals signs are accepted on a single line', () => {
  assert.deepEqual(parseSnbt('{a: 1 b = 2 list: [{x:1}{x:2}]}'), {a:1,b:2,list:[{x:1},{x:2}]});
  assert.deepEqual(parseSnbt('[1 2 3]'), [1,2,3]);
  assert.deepEqual(parseSnbt('[,1,,2,]'), [1,2]);
});

test('list tags are homogeneous, with booleans sharing the NBT byte type', () => {
  assert.deepEqual(parseSnbt('[true 1b false]'), [true, 1, false]);
  for (const source of ['[1 "text"]', '[1 1L]', '[true 1]', '[{} []]']) {
    assert.throws(() => parseSnbt(source), /Cannot mix different NBT tag types/);
  }
});

test('typed arrays accept numeric tags, preserve exact long casts, and accept lowercase types', () => {
  assert.deepEqual(parseSnbt('[l; 1 2L -1.5d -1.5f]'), [
    {$nbtLong:'1'}, {$nbtLong:'2'}, {$nbtLong:'-2'}, {$nbtLong:'-1'},
  ]);
  assert.deepEqual(parseSnbt('[i; 2147483648L -1.5d 1b]'), [-2147483648, -2, 1]);
  assert.deepEqual(parseSnbt('[b; 257L -1.5d true]'), [1, -2, 1]);
});

test('numeric projection follows finite float32 precision and int-to-double promotion', () => {
  assert.equal(parseSnbt('2147483648'), 2147483648);
  assert.equal(parseSnbt('9223372036854775808'), Number('9223372036854775808'));
  assert.equal(parseSnbt('0.123456789f'), Math.fround(0.123456789));
  for (const source of ['1e39f', '1e999d', 'Infinity', '-Infinityf', 'NaN']) {
    assert.throws(() => parseSnbt(source), SnbtParseError);
  }
});

test('real string newlines and forged long projection compounds are rejected', () => {
  assert.throws(() => parseSnbt('{text:"first\nsecond"}'), /newline/i);
  assert.throws(() => parseSnbt('{count: {$nbtLong: "999999999999999999999"}}'), /reserved/);
});
