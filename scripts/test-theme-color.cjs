// Usage: node scripts/test-theme-color.cjs <Flutter repository root>
const path = require('node:path');
if (!process.argv[2])
  throw Error('Provide the original Flutter repository root');
const fs = require('fs'),
  ts = require('typescript'),
  assert = require('node:assert/strict');
const t = {};
new Function(
  'exports',
  ts.transpileModule(
    fs.readFileSync(path.join(__dirname, '../src/ui/themeColor.ts'), 'utf8'),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText,
)(t);
const source = fs.readFileSync(
  path.join(process.argv[2], 'lib/ui/theme/calm_theme.dart'),
  'utf8',
);
const parts = source.split(/case CalmSeed\.\w+:/).slice(1);
assert.equal(parts.length, 6);
for (const [i, part] of parts.entries()) {
  const triplets = Array.from(
    part.matchAll(
      /(bg|surface2|accent|accentFg): (?:Color\(0xFF([0-9A-F]{6})\)|Colors.white)/g,
    ),
  ).slice(0, 8);
  assert.equal(triplets.length, 8);
  const seed = Number('0xff' + t.seeds[i][2]);
  for (const [j, [, name, hex]] of triplets.entries())
    assert.equal(t.tokens(seed, j < 4, false)[name], '#' + (hex || 'FFFFFF'));
}
for (let n = 0xff000000; n <= 0xffffffff; n += 127) {
  const { h, s, v } = t.hsv(n);
  assert.equal(t.argb(h, s, v), n);
}
console.log('6 seeds, 48 tokens matched; RGB-HSV round trips passed');
