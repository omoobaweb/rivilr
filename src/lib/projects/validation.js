const MAX_NAME_LENGTH = 80;
const MAX_DESCRIPTION_LENGTH = 500;

export function parseProjectInput(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ok: false, error: "Enter project details." };
  }
  const name = typeof value.name === "string" ? value.name.trim() : "";
  const description = typeof value.description === "string" ? value.description.trim() : "";
  if (name.length < 2) return { ok: false, error: "Project name must contain at least 2 characters." };
  if (name.length > MAX_NAME_LENGTH) return { ok: false, error: "Project name must be 80 characters or fewer." };
  if (description.length > MAX_DESCRIPTION_LENGTH) return { ok: false, error: "Description must be 500 characters or fewer." };
  return { ok: true, data: { name, description } };
}

export function isUuid(value) {
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
