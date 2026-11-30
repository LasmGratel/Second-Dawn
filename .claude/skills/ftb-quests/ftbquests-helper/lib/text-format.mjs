// FTB Library's text parser (TextComponentParser, used for quest titles and descriptions) treats '&' as a
// formatting prefix. Valid codes are 0-9, a-f, k-o, r, z (rainbow) and #RRGGBB. Anything else after an
// unescaped '&', including whitespace or the end of the string, replaces the whole line with an error
// such as "Invalid formatting! You must escape whitespace after & with \&!". A literal ampersand is
// written "\&". The parser also drops every other unescaped backslash.

const CODE = /^(?:[0-9a-fk-orz]|#[0-9a-fA-F]{6})/;

const escapedAt = (text, index) => index > 0 && text[index - 1] === '\\';

/** Escape every '&' that does not start a formatting code, so it renders as a literal ampersand. */
export function escapeAmpersands(text) {
  let out = '';
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === '&' && !escapedAt(text, index) && !CODE.test(text.slice(index + 1))) out += '\\&';
    else out += char;
  }
  return out;
}

/** Describe each '&' that FTB Library would reject. Returns [] for well-formed text. */
export function ampersandIssues(text) {
  const issues = [];
  for (let index = 0; index < text.length; index++) {
    if (text[index] !== '&' || escapedAt(text, index)) continue;
    const rest = text.slice(index + 1);
    if (CODE.test(rest)) continue;
    const next = rest[0];
    issues.push({
      index,
      message: next === undefined
        ? 'Text ends with an unescaped "&"; write a literal ampersand as "\\&".'
        : `Unescaped "&" before ${JSON.stringify(next)} at index ${index} is not a formatting code; write a literal ampersand as "\\&".`,
    });
  }
  return issues;
}
