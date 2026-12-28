export type ProjectInputResult =
  | { ok: true; data: { name: string; description: string } }
  | { ok: false; error: string };

export function parseProjectInput(value: unknown): ProjectInputResult;
export function isUuid(value: unknown): value is string;
