export const HOMEPAGE_ENTRANCE_KEY = "yb_home_entrance_v1";
export const ENTRANCE_DURATION_MS = 1200;

export interface MinimalStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

/**
 * Determines whether the first-visit homepage entrance sequence should play.
 * Strictly plays once per browser session, only on `/`, and never under reduced motion.
 */
export function shouldPlayHomepageEntrance(params: {
  pathname: string;
  reducedMotion: boolean;
  storage: MinimalStorage | null;
}): boolean {
  if (params.pathname !== "/") return false;
  if (params.reducedMotion) return false;
  if (!params.storage) return false;
  try {
    return params.storage.getItem(HOMEPAGE_ENTRANCE_KEY) !== "1";
  } catch {
    return false;
  }
}

export function markHomepageEntranceSeen(storage: MinimalStorage | null): void {
  if (!storage) return;
  try {
    storage.setItem(HOMEPAGE_ENTRANCE_KEY, "1");
  } catch {
    // Ignore storage quota/private mode errors cleanly
  }
}

/**
 * Tiny synchronous pre-paint check run in `<head>` so first-visit `/` renders
 * without FOUC, never triggers on internal routes, and falls back immediately
 * under `prefers-reduced-motion` or repeat session visits.
 */
export const ENTRANCE_INLINE_SCRIPT = `(function(){try{if(window.location.pathname==="/"&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches&&!window.sessionStorage.getItem("${HOMEPAGE_ENTRANCE_KEY}")){document.documentElement.dataset.ybEntrance="active";window.sessionStorage.setItem("${HOMEPAGE_ENTRANCE_KEY}","1");window.setTimeout(function(){document.documentElement.dataset.ybEntrance="done";},${ENTRANCE_DURATION_MS});}else if(window.location.pathname!=="/"){window.sessionStorage.setItem("${HOMEPAGE_ENTRANCE_KEY}","1");}}catch(e){}})();`;
