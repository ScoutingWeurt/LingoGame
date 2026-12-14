import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
test('declares Dutch as the document language', () => {
  expect(readFileSync('src/index.html','utf8')).toContain('lang="nl"');
});
