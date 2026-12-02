export function normalizeCsvHeader(header) {
  return String(header || '').trim().toLowerCase().replace(/[\s_-]+/g, '');
}

function parseRawCsv(source) {
  const input = String(source || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    if (quoted) {
      if (char === '"' && input[index + 1] === '"') { cell += '"'; index += 1; }
      else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"' && cell === '') quoted = true;
    else if (char === ',') { row.push(cell); cell = ''; }
    else if (char === '\n' || char === '\r') {
      if (char === '\r' && input[index + 1] === '\n') index += 1;
      row.push(cell); cell = '';
      if (row.some((value) => value.trim() !== '')) rows.push(row);
      row = [];
    } else cell += char;
  }
  if (quoted) throw Object.assign(new Error('Malformed CSV: unclosed quoted field'), { status: 400 });
  row.push(cell);
  if (row.some((value) => value.trim() !== '')) rows.push(row);
  if (!rows.length) return { headers: [], dataRows: [] };
  const headers = rows.shift().map(normalizeCsvHeader);
  return { headers, dataRows: rows };
}

export function parseCsv(source) {
  const { headers, dataRows } = parseRawCsv(source);
  if (!headers.length) return [];
  return dataRows.map((values) => Object.fromEntries(headers.map((header, index) => [header, (values[index] || '').trim()])));
}

export function parseCsvWithHeaders(source, requiredHeaders = []) {
  const { headers, dataRows } = parseRawCsv(source);
  if (!headers.length) {
    throw Object.assign(new Error('CSV file is empty'), { status: 400 });
  }
  const missingHeaders = requiredHeaders.filter((required) => !headers.includes(normalizeCsvHeader(required)));
  if (missingHeaders.length) {
    throw Object.assign(new Error(`Missing required CSV headers: ${missingHeaders.join(', ')}`), {
      status: 400,
      missingHeaders,
    });
  }
  if (!dataRows.length) {
    throw Object.assign(new Error('CSV file contains headers but no data rows'), { status: 400 });
  }
  return dataRows.map((values) => Object.fromEntries(headers.map((header, index) => [header, (values[index] || '').trim()])));
}

export function csvCell(value) {
  const raw = value === null || value === undefined ? '' : String(value);
  const text = /^[\t\r\n ]*[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function csvDocument(headers, rows) {
  return [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
}
