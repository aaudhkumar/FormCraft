export function slugify(value: string): string {
  const slug = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");

  return slug || "form";
}

export function appendSlugSuffix(baseSlug: string, suffix: number): string {
  const maxBaseLength = 160 - String(suffix).length - 1;
  return `${baseSlug.slice(0, maxBaseLength).replace(/-+$/g, "")}-${suffix}`;
}

export function makeFieldKey(label: string): string {
  const key = label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/_{2,}/g, "_");

  if (!key) return "field";
  if (/^[a-z]/.test(key)) return key.slice(0, 120);
  return `field_${key}`.slice(0, 120);
}
