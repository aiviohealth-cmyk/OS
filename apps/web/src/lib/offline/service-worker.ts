// @ts-nocheck
/**
 * Service Worker registration and lifecycle management.
 * Handles offline cache, background sync, and periodic sync.
 */

export async function registerServiceWorker(): Promise<ServiceWorkerContainer | null> {
  if (!("serviceWorker" in navigator)) {
    console.warn("Service Workers not supported");
    return null;
  }

  try {
    const registration = await navigator.serviceWorker.register(
      "/sw/index.js",
      {
        scope: "/",
        updateViaCache: "none",
      },
    );

    registration.addEventListener("updatefound", () => {
      const newWorker = registration.installing;
      if (!newWorker) return;

      newWorker.addEventListener("statechange", () => {
        if (newWorker.state === "activated") {
          // New SW activated, signal UI for refresh
          document.dispatchEvent(new CustomEvent("sw-updated"));
        }
      });
    });

    // Register for periodic background sync
    if ("periodicSync" in registration) {
      try {
        await registration.periodicSync.register("sync-doku-entries", {
          minInterval: 24 * 60 * 60 * 1000, // 24 hours
        });
      } catch (e) {
        console.debug("Periodic sync registration failed:", e);
      }
    }

    console.log("Service Worker registered", registration);
    return navigator.serviceWorker;
  } catch (error) {
    console.error("Service Worker registration failed:", error);
    return null;
  }
}

export async function unregisterServiceWorker(): Promise<void> {
  if (!("serviceWorker" in navigator)) return;

  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    for (const registration of registrations) {
      await registration.unregister();
    }
  } catch (error) {
    console.error("Service Worker unregistration failed:", error);
  }
}

export function isOnline(): boolean {
  return navigator.onLine;
}

export function watchOnlineStatus(
  callback: (online: boolean) => void,
): () => void {
  window.addEventListener("online", () => callback(true));
  window.addEventListener("offline", () => callback(false));

  return () => {
    window.removeEventListener("online", () => callback(true));
    window.removeEventListener("offline", () => callback(false));
  };
}
