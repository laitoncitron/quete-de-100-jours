// The import must reject values that JSON.parse would silently overwrite or round.
export function parseVoyageImportJson(source) {
  const parsed = JSON.parse(source);
  const tokens = /"(?:[^"\\]|\\.)*"|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null|[{}\[\]:,]/gs;
  const stack = [];
  let token;
  while ((token = tokens.exec(source)) !== null) {
    const [value] = token;
    const current = stack.at(-1);
    if (current?.keys && current.expectsKey && value.startsWith('"')) {
      const key = JSON.parse(value);
      if (current.keys.has(key)) throw new SyntaxError('Duplicate JSON property');
      current.keys.add(key);
      current.expectsKey = false;
    } else if (value === '{') {
      stack.push({ keys: new Set(), expectsKey: true });
    } else if (value === '[') {
      stack.push({});
    } else if (value === '}' || value === ']') {
      stack.pop();
    } else if (value === ',' && current?.keys) {
      current.expectsKey = true;
    } else if (/^-?\d/.test(value)) {
      const number = Number(value);
      if (!Number.isFinite(number) || Object.is(number, -0) ||
          (Number.isInteger(number) && !Number.isSafeInteger(number)) ||
          decimal(value) !== decimal(JSON.stringify(number))) {
        throw new SyntaxError('JSON number cannot be preserved');
      }
    }
  }
  return parsed;
}

function decimal(source) {
  const [mantissa, exponent = '0'] = source.toLowerCase().split('e');
  const sign = mantissa.startsWith('-') ? '-' : '';
  const [integer, fraction = ''] = mantissa.slice(sign.length).split('.');
  const digits = (integer + fraction).replace(/^0+/, '');
  if (!digits) return '0';
  const significant = digits.replace(/0+$/, '');
  const scale = BigInt(exponent) - BigInt(fraction.length) + BigInt(digits.length - significant.length);
  return sign + significant + 'e' + scale;
}
