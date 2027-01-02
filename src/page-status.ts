/** The status for a stop or bus page. */
export const pageStatus = (page: { valid: boolean; loaded: boolean; found: boolean }): 200 | 404 | 503 => {
  if (!page.valid) return 404;
  if (!page.loaded) return 503;
  return page.found ? 200 : 404;
};
