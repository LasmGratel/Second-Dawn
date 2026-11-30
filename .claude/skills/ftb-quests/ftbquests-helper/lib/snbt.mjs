import { randomUUID } from 'node:crypto';
import {
  NbtBool, NbtNull, NbtNumber, NbtObject, NbtString,
  parseNbtString,
} from 'snbt-js';

/** A diagnostic whose position refers to the original SNBT, before normalization. */
export class SnbtParseError extends SyntaxError {
  constructor(message, source, offset, options) {
    const prefix = source.slice(0, offset);
    const line = (prefix.match(/\n/g) ?? []).length + 1;
    const column = offset - prefix.lastIndexOf('\n');
    super(`${message} (line ${line}, column ${column})`, options);
    this.name = 'SnbtParseError';
    this.offset = offset;
    this.line = line;
    this.column = column;
  }
}

const pointer = (part) => String(part).replace(/~/g, '~0').replace(/\//g, '~1');
const numberPattern = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?[bBsSlLfFdD]?$/;
const integerPattern = /^[+-]?\d+$/;
const punctuation = new Set(['{', '}', '[', ']', ':', '=', ',', ';']);
const simpleCharacter = /[\p{L}\p{N}._+\-∞]/u;
const minLong = -9223372036854775808n;
const maxLong = 9223372036854775807n;

// NumericTag's floating getAsInt() uses Mth.floor(), including Java int casts.
function javaFloorInt(value) {
  const truncated = Math.max(-2147483648, Math.min(2147483647, Math.trunc(value)));
  return value < truncated ? Number(BigInt.asIntN(32, BigInt(truncated) - 1n)) : truncated;
}

function longCast(value) {
  if (value >= Number(maxLong)) return maxLong;
  if (value <= Number(minLong)) return minLong;
  return BigInt(Math.trunc(value));
}

/**
 * Adapt FTB's optional separators to snbt-js, then project its parsed tags.
 * Explicit long tags become { $nbtLong: "<exact signed decimal>" }; all other
 * primitive tags become their ordinary JSON values. No source files are written.
 *
 * This is a delimiter/token adapter, not a replacement SNBT value parser:
 * snbt-js parses every resulting compound, string, typed array, and number.
 */
export function parseSnbt(source) {
  if (typeof source !== 'string') throw new TypeError('SNBT source must be a string');
  const fail = (message, offset) => { throw new SnbtParseError(message, source, offset); };
  const tokens = [];
  let index = source.charCodeAt(0) === 0xFEFF ? 1 : 0;
  let newline = false;

  while (index < source.length) {
    const char = source[index];
    if (/\s/.test(char)) {
      if (char === '\n' || char === '\r') newline = true;
      index++;
      continue;
    }
    if (char === '#' || source.startsWith('//', index)) {
      while (index < source.length && source[index] !== '\n' && source[index] !== '\r') index++;
      continue;
    }
    const start = index;
    if (char === '"' || char === "'") {
      index++;
      let closed = false;
      while (index < source.length) {
        if (source[index] === '\n' || source[index] === '\r') fail('Unescaped newline in quoted string', index);
        if (source[index] === '\\') {
          if (source[index + 1] === '\n' || source[index + 1] === '\r') fail('Newline in quoted string', index + 1);
          index += 2;
          continue;
        }
        if (source[index++] === char) { closed = true; break; }
      }
      if (!closed) fail('Unterminated string', start);
    } else if (punctuation.has(char)) {
      index++;
    } else {
      index++;
      while (index < source.length && simpleCharacter.test(source[index])) index++;
    }
    tokens.push({ raw: source.slice(start, index), offset: start, newline });
    newline = false;
  }

  const chunks = [];
  const mappings = [];
  let generatedLength = 0;
  const emit = (text, offset) => {
    chunks.push(text);
    mappings.push({ generated: generatedLength, source: offset });
    generatedLength += text.length;
  };
  const longValues = new Map();
  // snbt-js's compound storage uses a normal object; escape the special setter.
  const escapedProtoKey = `__snbt_proto_${randomUUID()}`;
  const stack = [{ kind: 'root', state: 'value', path: '' }];
  let tokenIndex = 0;

  const registerType = (context, type, offset) => {
    if (context.kind !== 'array' || context.elementType) return;
    if (context.valueType && context.valueType !== type) fail('Cannot mix different NBT tag types in a list', offset);
    context.valueType = type;
  };

  const decodeKey = (token) => {
    if (!token.raw.startsWith('"') && !token.raw.startsWith("'")) return token.raw;
    try { return parseNbtString(token.raw).value; }
    catch (error) { fail(error.message, token.offset); }
  };

  while (tokenIndex < tokens.length) {
    let token = tokens[tokenIndex];
    const context = stack.at(-1);
    const close = context.kind === 'object' ? '}' : ']';

    if (token.raw === '}' || token.raw === ']') {
      if (context.kind === 'root' || token.raw !== close) fail(`Unexpected closing ${token.raw}`, token.offset);
      if (context.kind === 'object' && (context.state === 'colon' || context.state === 'value')) {
        fail('Expected a key/value pair before closing compound', token.offset);
      }
      emit(token.raw, token.offset);
      stack.pop();
      tokenIndex++;
      continue;
    }

    if (context.state === 'separator') {
      if (token.raw === ',') {
        if (context.kind === 'root') fail('Unexpected comma after root value', token.offset);
        emit(',', token.offset);
        context.state = context.kind === 'object' ? 'key' : 'value';
        tokenIndex++;
        continue;
      }
      if (context.kind === 'root') fail('Unexpected content after root value', token.offset);
      // FTB SNBTParser accepts omitted commas even on the same line.
      emit(',', token.offset);
      context.state = context.kind === 'object' ? 'key' : 'value';
    }

    if (context.state === 'key') {
      if (token.raw === ',') { tokenIndex++; continue; }
      if (punctuation.has(token.raw)) fail('Expected compound key', token.offset);
      context.key = decodeKey(token);
      if (context.key === '$nbtLong') fail('The compound key $nbtLong is reserved for the validator long-tag projection', token.offset);
      emit(JSON.stringify(context.key === '__proto__' ? escapedProtoKey : context.key), token.offset);
      context.state = 'colon';
      tokenIndex++;
      continue;
    }

    if (context.state === 'colon') {
      if (token.raw !== ':' && token.raw !== '=') fail('Expected colon after compound key', token.offset);
      emit(':', token.offset);
      context.state = 'value';
      tokenIndex++;
      continue;
    }

    if (token.raw === ',' && context.kind === 'array') { tokenIndex++; continue; }
    if (token.raw === ',' || token.raw === ':' || token.raw === '=' || token.raw === ';') fail('Expected a value', token.offset);
    const valuePath = context.kind === 'object'
      ? `${context.path}/${pointer(context.key)}`
      : context.kind === 'array' ? `${context.path}/${context.nextIndex++}` : '';
    context.state = 'separator';

    if (token.raw === '{' || token.raw === '[') {
      if (context.elementType) fail('Typed arrays accept only numeric elements', token.offset);
      emit(token.raw, token.offset);
      tokenIndex++;
      const child = token.raw === '{'
        ? { kind: 'object', state: 'key', path: valuePath }
        : { kind: 'array', state: 'value', path: valuePath, nextIndex: 0 };
      if (child.kind === 'array' && /^[bBiIlL]$/.test(tokens[tokenIndex]?.raw ?? '') && tokens[tokenIndex + 1]?.raw === ';') {
        child.elementType = tokens[tokenIndex].raw.toUpperCase();
        // Normalize typed arrays to lists after applying their NumericTag casts.
        tokenIndex += 2;
      }
      registerType(context, child.kind === 'object' ? 'compound' : child.elementType ? `${child.elementType}-array` : 'list', token.offset);
      stack.push(child);
      continue;
    }

    const raw = token.raw;
    const quoted = raw.startsWith('"') || raw.startsWith("'");
    const numeric = !quoted && numberPattern.test(raw);
    const suffix = numeric && /[bBsSlLfFdD]$/.test(raw) ? raw.at(-1).toLowerCase() : '';
    const digits = suffix ? raw.slice(0, -1) : raw;
    let numberValue;
    let numberType;
    if (numeric && suffix === 'l') {
      if (!integerPattern.test(digits)) fail('Long tags require an integer', token.offset);
      const value = BigInt(digits);
      if (value < minLong || value > maxLong) {
        fail('Long tag is outside the signed 64-bit range', token.offset);
      }
      numberValue = value;
      numberType = 'l';
    } else if (numeric) {
      let value = Number(digits);
      if (!Number.isFinite(value)) fail('Numeric tag is not finite', token.offset);
      if (suffix === 'b' || suffix === 's') {
        const limit = suffix === 'b' ? 128 : 32768;
        if (!Number.isInteger(value) || value < -limit || value >= limit) {
          fail(`${suffix === 'b' ? 'Byte' : 'Short'} tag is outside its integer range`, token.offset);
        }
      }
      if (suffix === 'f') {
        value = Math.fround(value);
        if (!Number.isFinite(value)) fail('Float tag is outside the finite 32-bit range', token.offset);
      }
      // SNBTUtils promotes unsuffixed values outside int32 to double. Its
      // Double.parseDouble conversion intentionally has IEEE-754 precision.
      numberValue = value;
      numberType = suffix || (integerPattern.test(digits) && value >= -2147483648 && value <= 2147483647 ? '' : 'd');
    } else if (raw === 'true' || raw === 'false') {
      numberValue = raw === 'true' ? 1 : 0;
      numberType = 'b';
    }

    if (context.elementType && numberType === undefined) fail(`Invalid ${context.elementType} typed-array element: expected numeric tag`, token.offset);
    if (numberType !== undefined) {
      if (context.elementType === 'L') {
        numberValue = typeof numberValue === 'bigint' ? numberValue
          : longCast(numberType === 'd' ? Math.floor(numberValue) : numberValue);
        numberType = 'l';
      } else if (context.elementType === 'I' || context.elementType === 'B') {
        const asInt = typeof numberValue === 'bigint' ? Number(BigInt.asIntN(32, numberValue))
          : numberType === 'f' || numberType === 'd' ? javaFloorInt(numberValue) : numberValue;
        numberValue = context.elementType === 'B' ? Number(BigInt.asIntN(8, BigInt(asInt))) : asInt;
        numberType = context.elementType === 'B' ? 'b' : '';
      }
      registerType(context, { b: 'byte', s: 'short', l: 'long', f: 'float', d: 'double', '': 'int' }[numberType], token.offset);
      if (numberType === 'l') {
        longValues.set(valuePath, numberValue.toString());
        // Do not pass the original long to snbt-js: it stores longs as Number.
        emit('0l', token.offset);
      } else if (!context.elementType && (raw === 'true' || raw === 'false')) {
        emit(raw, token.offset);
      } else {
        emit(`${numberValue}${numberType}`, token.offset);
      }
    } else if (quoted || raw === 'null') {
      registerType(context, raw === 'null' ? 'end' : 'string', token.offset);
      emit(raw, token.offset);
    } else {
      if (/^(?:[+-]?(?:Infinity|∞)[df]?|NaN[df]?)$/.test(raw)) fail('Non-finite NBT numbers cannot be represented by JSON Schema', token.offset);
      registerType(context, 'string', token.offset);
      emit(JSON.stringify(raw), token.offset);
    }
    tokenIndex++;
  }

  if (stack.length !== 1) fail(`Unterminated ${stack.at(-1).kind}`, source.length);
  if (stack[0].state !== 'separator') fail('Expected an SNBT value', source.length);

  let parsed;
  try {
    parsed = parseNbtString(chunks.join(''));
  } catch (error) {
    const position = Number(/at position (\d+)/.exec(error.message)?.[1] ?? 0);
    let offset = 0;
    for (const mapping of mappings) {
      if (mapping.generated > position) break;
      offset = mapping.source;
    }
    throw new SnbtParseError(error.message.replace(/ at position [\s\S]*/, ''), source, offset, { cause: error });
  }

  function plain(tag, valuePath = '') {
    if (tag instanceof NbtObject) {
      return Object.fromEntries(Object.entries(tag.childs).map(([normalizedKey, value]) => {
        const key = normalizedKey === escapedProtoKey ? '__proto__' : normalizedKey;
        return [key, plain(value, `${valuePath}/${pointer(key)}`)];
      }));
    }
    if (Array.isArray(tag.childs)) return tag.childs.map((value, i) => plain(value, `${valuePath}/${i}`));
    if (tag instanceof NbtNumber) {
      if (tag.unit === 'l') return { $nbtLong: longValues.get(valuePath) };
      return Number(tag.value);
    }
    if (tag instanceof NbtString || tag instanceof NbtBool || tag instanceof NbtNull) return tag.value;
    throw new TypeError('Unsupported snbt-js tag');
  }
  return plain(parsed);
}
