/** Colours the whole page, and the phone's own bar above it, for one look. */
export function applyLook(look: number): void {
  const page = document.documentElement;
  page.dataset.look = String(look);
  const colour = getComputedStyle(page).getPropertyValue('--tile').trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colour);
}
