const WORK_IMAGES = new Set([
  "hero",
  "namecard",
  "flyer",
  "booklet",
  "package",
  "sticker",
  "custom",
  "design",
]);

export function workImg(name) {
  const key = String(name ?? "").trim().toLowerCase();
  return WORK_IMAGES.has(key) ? `/works/${key}.jpg` : undefined;
}
