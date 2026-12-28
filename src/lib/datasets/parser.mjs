import ExcelJS from "exceljs";

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
export const MAX_ROWS = 25000;
export const MAX_COLUMNS = 100;
export const MAX_CELLS = 500000;

export function parseCsv(text, delimiter = ",") {
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { cell += '"'; i += 1; }
      else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"' && cell.length === 0) quoted = true;
    else if (char === delimiter) { row.push(cell); cell = ""; }
    else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i += 1;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += char;
    if (rows.length > MAX_ROWS + 1) throw new Error("This file exceeds the " + MAX_ROWS.toLocaleString() + " row import limit.");
  }
  if (quoted) throw new Error("The CSV contains an unclosed quoted field.");
  if (cell.length || row.length) { row.push(cell); rows.push(row); }
  while (rows.length && rows[rows.length - 1].every((value) => value.trim() === "")) rows.pop();
  return rows;
}

function cellText(value) {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "object") {
    if ("text" in value && typeof value.text === "string") return value.text;
    if ("result" in value) return cellText(value.result);
    if ("richText" in value && Array.isArray(value.richText)) return value.richText.map((part) => part.text ?? "").join("");
    if ("hyperlink" in value && "text" in value) return String(value.text ?? value.hyperlink);
    return JSON.stringify(value);
  }
  return String(value);
}

function cleanHeaders(values) {
  const used = new Map();
  return values.map((raw, index) => {
    const base = String(raw ?? "").replace(/^\uFEFF/, "").trim() || ("Column " + (index + 1));
    const count = (used.get(base.toLowerCase()) ?? 0) + 1;
    used.set(base.toLowerCase(), count);
    return count === 1 ? base : base + " (" + count + ")";
  });
}

export async function parseDatasetFile({ buffer, filename, delimiter = ",", encoding = "utf-8", worksheet = "", headerRow = 1 }) {
  const extension = filename.toLowerCase().split(".").pop();
  let matrix;
  let worksheetNames = [];
  if (extension === "csv") {
    let text;
    try { text = new TextDecoder(encoding === "latin1" ? "windows-1252" : "utf-8", { fatal: true }).decode(buffer); }
    catch { throw new Error("The selected text encoding could not decode this CSV. Try Windows-1252 or UTF-8."); }
    if (text.includes("\u0000")) throw new Error("The CSV contains binary data and cannot be imported as text.");
    matrix = parseCsv(text.replace(/^\uFEFF/, ""), delimiter);
  } else if (extension === "xlsx") {
    if (buffer[0] !== 0x50 || buffer[1] !== 0x4b) throw new Error("The XLSX file signature is invalid.");
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    worksheetNames = workbook.worksheets.map((sheet) => sheet.name);
    const sheet = worksheet ? workbook.getWorksheet(worksheet) : workbook.worksheets[0];
    if (!sheet) throw new Error("Choose a valid worksheet from this workbook.");
    matrix = [];
    sheet.eachRow({ includeEmpty: true }, (row) => {
      const values = [];
      for (let i = 1; i <= sheet.columnCount; i += 1) values.push(cellText(row.getCell(i).value));
      matrix.push(values);
    });
  } else throw new Error("Only CSV and XLSX files are supported.");
  if (!matrix.length) throw new Error("The selected file is empty.");
  if (!Number.isInteger(headerRow) || headerRow < 1 || headerRow > 100) throw new Error("Header row must be between 1 and 100.");
  if (headerRow > matrix.length) throw new Error("The selected header row does not exist.");
  const headerValues = matrix[headerRow - 1] ?? [];
  const width = Math.max(...matrix.slice(headerRow - 1).map((row) => row.length), 0);
  if (!width) throw new Error("No columns were found in the selected header row.");
  if (width > MAX_COLUMNS) throw new Error("This file has " + width + " columns. The limit is " + MAX_COLUMNS + ".");
  const headers = cleanHeaders(Array.from({ length: width }, (_, i) => headerValues[i]));
  const records = matrix.slice(headerRow).filter((row) => row.some((value) => String(value ?? "").trim() !== "")).map((row) =>
    headers.map((_, i) => cellText(row[i]).trim())
  );
  if (records.length > MAX_ROWS) throw new Error("This file exceeds the " + MAX_ROWS.toLocaleString() + " row import limit.");
  if (records.length * width > MAX_CELLS) throw new Error("This file exceeds the " + MAX_CELLS.toLocaleString() + " cell import limit.");
  return { headers, records, rowCount: records.length, columnCount: width, worksheetNames, selectedWorksheet: worksheet || worksheetNames[0] || null, headerRow };
}

function inferType(values) {
  const present = values.filter((value) => value !== "");
  if (!present.length) return "text";
  if (present.every((value) => /^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(value.replace(/,/g, "")))) return "number";
  if (present.every((value) => !Number.isNaN(Date.parse(value)) && /[-/:T]/.test(value))) return "date";
  if (present.every((value) => /^(true|false|yes|no)$/i.test(value))) return "boolean";
  return "text";
}
function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}
export function profileRecords(headers, records) {
  const columns = headers.map((name, index) => {
    const values = records.map((row) => row[index] ?? "");
    const present = values.filter((value) => value !== "");
    const type = inferType(values);
    const unique = new Set(present);
    const counts = new Map();
    for (const value of present) counts.set(value, (counts.get(value) ?? 0) + 1);
    const result = { ordinal: index, name, inferredType: type, missingCount: values.length - present.length,
      missingPercent: values.length ? Number(((values.length - present.length) / values.length * 100).toFixed(1)) : 0,
      uniqueCount: unique.size, uniquePercent: present.length ? Number((unique.size / present.length * 100).toFixed(1)) : 0,
      sampleValues: [...unique].slice(0, 5) };
    if (type === "number" && present.length) {
      const numbers = present.map((value) => Number(value.replace(/,/g, ""))).filter(Number.isFinite);
      const sum = numbers.reduce((total, value) => total + value, 0);
      Object.assign(result, { min: Math.min(...numbers), max: Math.max(...numbers), mean: Number((sum / numbers.length).toFixed(4)), median: median(numbers) });
    } else result.topValues = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([value, count]) => ({ value, count }));
    return result;
  });
  const missingCells = columns.reduce((sum, column) => sum + column.missingCount, 0);
  const duplicateRows = new Set(records.map((row) => JSON.stringify(row))).size;
  return { rowCount: records.length, columnCount: headers.length, missingCells,
    missingPercent: records.length && headers.length ? Number((missingCells / (records.length * headers.length) * 100).toFixed(1)) : 0,
    duplicateRows: records.length - duplicateRows, columns };
}
