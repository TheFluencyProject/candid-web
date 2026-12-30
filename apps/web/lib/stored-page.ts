import { cache } from "react";

// The stored pages (app/stored-pages): crawlers' copies, built once and kept an hour. A page is only kept as long as
// its shortest-lived fetch, and tutor data normally lives 5 minutes, so those routes ask for the longer life here, for
// their own render only (React.cache is per request, the way next-intl's setRequestLocale works).
// Next reads `revalidate` as a literal, so the layouts under app/stored-pages repeat this number.
export const STORED_PAGE_SECONDS = 3600;

const render = cache(() => ({ stored: false }));

export function markStoredPage(): void {
  render().stored = true;
}

export function dataLifetime(seconds: number): number {
  return render().stored ? Math.max(seconds, STORED_PAGE_SECONDS) : seconds;
}
