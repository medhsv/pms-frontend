"use client";

import { useEffect } from "react";

// Registers the minimal pass-through service worker (public/sw.js) so the
// app meets PWA installability criteria — see that file's comment for why
// it deliberately caches nothing (Phase 5 resolved open question 6).
export function ServiceWorkerRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Installability is a nice-to-have, not a hard requirement — ignore.
      });
    }
  }, []);

  return null;
}
