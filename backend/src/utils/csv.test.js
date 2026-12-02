import test from 'node:test';
import assert from 'node:assert/strict';
import { csvDocument, parseCsv, parseCsvWithHeaders } from './csv.js';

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

test('parseCsvWithHeaders validates empty, header-only, missing headers, and normalization', () => {
  assert.throws(() => parseCsvWithHeaders('   \n  ', ['sku', 'name']), (err) => err.status === 400 && /empty/i.test(err.message));
  assert.throws(() => parseCsvWithHeaders('sku,name\n', ['sku', 'name']), (err) => err.status === 400 && /no data rows/i.test(err.message));
  assert.throws(
    () => parseCsvWithHeaders('sku,title\nA-1,Widget', ['sku', 'name', 'unit']),
    (err) => err.status === 400 && Array.isArray(err.missingHeaders) && err.missingHeaders.includes('name') && err.missingHeaders.includes('unit'),
  );
  const parsed = parseCsvWithHeaders('SKU, Location_Code , Quantity\nA-1,MAIN,5', ['sku', 'locationcode', 'quantity']);
  assert.deepEqual(parsed, [{ sku: 'A-1', locationcode: 'MAIN', quantity: '5' }]);
});
