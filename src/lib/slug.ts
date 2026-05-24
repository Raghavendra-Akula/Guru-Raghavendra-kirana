export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function uniqueSlug(base: string) {
  const slug = slugify(base);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${slug || "item"}-${suffix}`;
}
