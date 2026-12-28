export const MAX_UPLOAD_BYTES: number;
export const MAX_ROWS: number;
export const MAX_COLUMNS: number;
export const MAX_CELLS: number;
export function parseCsv(text: string, delimiter?: string): string[][];
export function parseDatasetFile(options: { buffer: Buffer; filename: string; delimiter?: string; encoding?: string; worksheet?: string; headerRow?: number }): Promise<{ headers: string[]; records: string[][]; rowCount: number; columnCount: number; worksheetNames: string[]; selectedWorksheet: string | null; headerRow: number }>;
export function profileRecords(headers: string[], records: string[][]): { rowCount: number; columnCount: number; missingCells: number; missingPercent: number; duplicateRows: number; columns: Array<Record<string, unknown> & { ordinal: number; name: string; inferredType: string; missingCount: number; missingPercent: number; uniqueCount: number; uniquePercent: number }> };
