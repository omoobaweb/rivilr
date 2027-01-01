export type LogLevel = "info" | "warn" | "error";
export type LogFields = {
  requestId?: string; method?: string; route?: string; status?: number;
  durationMs?: number; code?: string; dependency?: string; outcome?: string;
};
export function sanitizeRoute(route: string): string;
export function buildLogRecord(level: LogLevel, event: string, fields?: LogFields, now?: Date): Record<string, string | number>;
export function logEvent(level: LogLevel, event: string, fields?: LogFields): Record<string, string | number>;
