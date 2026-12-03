export const SEASONS = [
  "spring",
  "summer",
  "fall",
  "winter",
  "spring/summer",
  "fall/winter",
  "all",
];

export const CATEGORY_SUGGESTIONS = [
  "tops",
  "bottoms",
  "outerwear",
  "dresses",
  "shoes",
  "accessories",
  "bags",
  "jewelry",
];

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function titleCase(value: string): string {
  return value.replace(/\b\w/g, (c) => c.toUpperCase());
}