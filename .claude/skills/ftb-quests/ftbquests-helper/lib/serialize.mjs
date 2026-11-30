// Explicit numeric tags keep FTB coordinates and task totals correctly typed.
class DoubleTag {
  constructor(value) {
    if (!Number.isFinite(value)) throw new TypeError('SNBT doubles must be finite.');
    this.value = value;
  }
}

export const double = value => new DoubleTag(value);
export function long(value) {
  if (!Number.isSafeInteger(value)) throw new TypeError('SNBT task totals must be safe integers.');
  return { $nbtLong: String(value) };
}

function quote(value) {
  // FTB's quoted-string reader supports JSON's short escapes, but not \uXXXX.
  if (/[\u0000-\u0007\u000b\u000e-\u001f]/u.test(value)) {
    throw new TypeError('FTB SNBT does not support this control character.');
  }
  for (let index = 0; index < value.length; index++) {
    const unit = value.charCodeAt(index);
    if (unit >= 0xD800 && unit <= 0xDBFF) {
      const next = value.charCodeAt(++index);
      if (!(next >= 0xDC00 && next <= 0xDFFF)) throw new TypeError('FTB SNBT strings cannot contain lone surrogates.');
    } else if (unit >= 0xDC00 && unit <= 0xDFFF) {
      throw new TypeError('FTB SNBT strings cannot contain lone surrogates.');
    }
  }
  return JSON.stringify(value);
}

/** Serialize the generated subset, preserving exact longs rather than Number coercion. */
export function stringifySnbt(value) {
  const emit = (node, depth) => {
    if (node instanceof DoubleTag) {
      const number = String(Object.is(node.value, -0) ? 0 : node.value);
      return `${/[.eE]/.test(number) ? number : `${number}.0`}d`;
    }
    if (typeof node === 'string') return quote(node);
    if (typeof node === 'boolean') return String(node);
    if (typeof node === 'number') {
      if (!Number.isSafeInteger(node) || node < -2147483648 || node > 2147483647) {
        throw new TypeError('Use explicit long/double tags outside the signed int range.');
      }
      return String(node);
    }
    if (!node || typeof node !== 'object') throw new TypeError('Unsupported SNBT value.');
    const padding = '\t'.repeat(depth), childPadding = `${padding}\t`;
    if (Array.isArray(node)) {
      return node.length ? `[\n${node.map(child => childPadding + emit(child, depth + 1)).join('\n')}\n${padding}]` : '[]';
    }
    if (Object.hasOwn(node, '$nbtLong')) {
      if (Object.keys(node).length !== 1 || !/^-?(?:0|[1-9][0-9]*)$/.test(node.$nbtLong)) {
        throw new TypeError('Invalid SNBT long wrapper.');
      }
      const integer = BigInt(node.$nbtLong);
      if (integer < -9223372036854775808n || integer > 9223372036854775807n) {
        throw new TypeError('SNBT long outside signed 64-bit range.');
      }
      return `${integer}L`;
    }
    const entries = Object.entries(node);
    return entries.length ? `{\n${entries.map(([key, child]) => {
      const field = /^[a-zA-Z0-9_.+-]+$/.test(key) ? key : quote(key);
      return `${childPadding}${field}: ${emit(child, depth + 1)}`;
    }).join('\n')}\n${padding}}` : '{}';
  };
  return `${emit(value, 0)}\n`;
}
