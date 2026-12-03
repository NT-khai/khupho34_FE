import {
  pageNavigationCommitted,
  startPageNavigation,
} from "./app/components/page-navigation-state";

window.addEventListener("pageshow", (event) => {
  if (event.persisted) pageNavigationCommitted();
});

export function onRouterTransitionStart(url: string) {
  startPageNavigation(url);
}
