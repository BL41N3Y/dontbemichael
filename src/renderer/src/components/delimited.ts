/** CSV and TSV for the file tab's table (docs/designs/open-file-tab.md, E3). */

/** Rows a CSV table shows (E3); the rest is counted in a note. */
export const CSV_ROW_LIMIT = 1000;

/** CSV or TSV into rows, quotes and doubled quotes honored. Null when the
 *  quoting never closes: the view then shows the text as it is. */
export function parseDelimited(text: string, sep: string): string[][] | null {
  // Excel's "CSV UTF-8" starts the file with a byte order mark; left in, the
  // first cell is not empty when its opening quote arrives.
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  let recordStarted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    recordStarted = true;
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && cell === '') quoted = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
      recordStarted = false;
    } else cell += c;
  }
  if (quoted) return null;
  // A quoted empty field still starts a record, even though its cell is empty.
  if (recordStarted) { row.push(cell); rows.push(row); }
  return rows;
}

/** A workbook as the document reader gives it (docText.ts readSheets): each
 *  sheet a "Sheet: <name>" line and its rows as tab-separated cells, sheets
 *  apart by a blank line, a line break inside a cell written as U+2028. Each row is padded to the sheet's widest, so the
 *  columns line up. Null when the text is not in that shape: the view then
 *  shows it as it is. */
export function parseSheets(text: string): Array<{ name: string; rows: string[][] }> | null {
  const sheets: Array<{ name: string; rows: string[][] }> = [];
  let current: { name: string; rows: string[][] } | null = null;
  let blank = true;
  for (const line of text.split('\n')) {
    const head = blank ? /^Sheet: (.*)$/.exec(line) : null;
    blank = line === '';
    if (head) { current = { name: head[1], rows: [] }; sheets.push(current); continue; }
    if (!current) return null;
    // U+2028 is a line break inside a cell (docText.ts cellText).
    if (line !== '') current.rows.push(line.split('\t').map((c) => c.replace(/\u2028/g, '\n')));
  }
  if (!sheets.length) return null;
  for (const s of sheets) {
    const width = Math.max(0, ...s.rows.map((r) => r.length));
    for (const r of s.rows) while (r.length < width) r.push('');
  }
  return sheets;
}
