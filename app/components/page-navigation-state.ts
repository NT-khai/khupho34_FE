import { PAGE_TIMEOUT_MS } from "../../request-policy.mjs";

let committedPage: string | undefined;
let showTimer: number | undefined;
let resetTimer: number | undefined;

function pageKey(url: URL) {
  return url.pathname + url.search;
}

function hideProgress() {
  window.clearTimeout(showTimer);
  window.clearTimeout(resetTimer);
  delete document.documentElement.dataset.pageNavigating;
}

export function pageNavigationCommitted() {
  committedPage = pageKey(new URL(window.location.href));
  hideProgress();
}

export function startPageNavigation(href: string) {
  const current = new URL(window.location.href);
  const target = new URL(href, current);
  if (target.origin !== current.origin) return;

  if (pageKey(target) === (committedPage ?? pageKey(current))) {
    hideProgress();
    return;
  }

  window.clearTimeout(showTimer);
  window.clearTimeout(resetTimer);
  showTimer = window.setTimeout(() => {
    document.documentElement.dataset.pageNavigating = "";
  }, 100);
  resetTimer = window.setTimeout(hideProgress, PAGE_TIMEOUT_MS);
}
