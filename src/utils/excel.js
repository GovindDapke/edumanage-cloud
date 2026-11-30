import * as XLSX from 'xlsx';

/**
 * Normalize a column header for flexible Excel/CSV matching
 * e.g. "Admission No." -> "admission_no", "Full Name *" -> "full_name"
 */
export function normalizeHeader(header) {
  return String(header || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/**
 * Export an array of objects to an .xlsx workbook with auto column widths.
 */
export function exportToExcel({ filename, sheetName = 'Sheet1', columns, rows }) {
  const sheetRows = rows.map((row) => {
    const out = {};
    columns.forEach((col) => {
      const val = typeof col.get === 'function' ? col.get(row) : row[col.key];
      out[col.header] = val === undefined || val === null ? '' : val;
    });
    return out;
  });

  const worksheet = XLSX.utils.json_to_sheet(
    sheetRows.length > 0 ? sheetRows : [Object.fromEntries(columns.map((c) => [c.header, '']))]
  );

  worksheet['!cols'] = columns.map((col) => {
    const maxLen = Math.max(
      col.header.length,
      ...sheetRows.map((r) => String(r[col.header] ?? '').length)
    );
    return { wch: Math.min(Math.max(maxLen + 3, 12), 42) };
  });

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
  const safeName = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  XLSX.writeFile(workbook, safeName);
}

/**
 * Download an .xlsx template pre-filled with sample rows.
 */
export function downloadExcelTemplate({ filename, sheetName = 'Template', columns, sampleRows }) {
  exportToExcel({
    filename,
    sheetName,
    columns,
    rows: sampleRows,
  });
}

/**
 * Read an uploaded .xlsx, .xls, or .csv file into normalized row objects.
 */
export function parseExcelFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target.result);
        const workbook = XLSX.read(data, { type: 'array', cellDates: false });
        const firstSheet = workbook.SheetNames[0];
        if (!firstSheet) {
          reject(new Error('No worksheet found inside uploaded file.'));
          return;
        }
        const sheet = workbook.Sheets[firstSheet];
        const rawRows = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: false });
        const normalizedRows = rawRows.map((row, idx) => {
          const norm = { __rowNum: idx + 2 };
          Object.entries(row).forEach(([key, value]) => {
            norm[normalizeHeader(key)] = typeof value === 'string' ? value.trim() : String(value ?? '').trim();
          });
          return norm;
        });
        resolve({ sheetName: firstSheet, rows: normalizedRows });
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file from disk.'));
    reader.readAsArrayBuffer(file);
  });
}
