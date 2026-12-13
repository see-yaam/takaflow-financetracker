/** Normalizes a category label so case differences never split one category into multiples. */
export function normalizeCategory(category: string): string {
  return category.trim().toUpperCase();
}

