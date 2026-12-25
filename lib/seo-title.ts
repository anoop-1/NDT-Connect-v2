const BRAND = ' | NDT Connect';
const MAX_TITLE = 60;

/** Adds the brand only when the whole title still fits in a search result, so the useful words are never cut off. */
export function searchTitle(metaTitle: string): { absolute: string } {
  return { absolute: metaTitle.length + BRAND.length <= MAX_TITLE ? metaTitle + BRAND : metaTitle };
}
