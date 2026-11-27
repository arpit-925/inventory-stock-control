import test from 'node:test';
import assert from 'node:assert/strict';
import { csvDocument, parseCsv } from './csv.js';

test('CSV parser handles quoted commas, escaped quotes, and CRLF rows', () => {
  assert.deepEqual(parseCsv('sku,name\r\nA-1,"Valve, steel"\r\nA-2,"Say ""hello"""'), [
    { sku: 'A-1', name: 'Valve, steel' },
    { sku: 'A-2', name: 'Say "hello"' },
  ]);
});

test('CSV output quotes separators and line breaks', () => {
  assert.equal(csvDocument(['sku', 'name'], [['A-1', 'Valve, steel']]), 'sku,name\r\nA-1,"Valve, steel"');
});

test('CSV parser rejects an unclosed quoted field', () => {
  assert.throws(() => parseCsv('sku,name\nA-1,"unfinished'), /unclosed quoted field/);
});

test('CSV output neutralizes spreadsheet formula prefixes', () => {
  assert.equal(csvDocument(['name'], [['=HYPERLINK("https://example.invalid")']]), "name\r\n\"'=HYPERLINK(\"\"https://example.invalid\"\")\"");
});
