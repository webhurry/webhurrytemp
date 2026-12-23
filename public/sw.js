/* Webhurry Service Worker — Offline Shell & Mobile Share Target Handler */
const CACHE_NAME = "webhurry-app-v2";
const SHARE_DB_NAME = "webhurry-share-queue";
const SHARE_STORE_NAME = "incoming_files";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll([
        "/file-opener",
        "/logo/logo-icon-192.png",
        "/logo/logo-icon.png",
      ]).catch(() => undefined)
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => (key !== CACHE_NAME ? caches.delete(key) : Promise.resolve()))
      )
    )
  );
  self.clients.claim();
});

function stashSharedFiles(files) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(SHARE_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(SHARE_STORE_NAME)) {
        db.createObjectStore(SHARE_STORE_NAME, { autoIncrement: true });
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction(SHARE_STORE_NAME, "readwrite");
      const store = tx.objectStore(SHARE_STORE_NAME);
      files.forEach((f) => {
        store.add(f);
      });
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    };
    req.onerror = () => reject(req.error);
  });
}

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // Handle Android / OS Web Share Target POST -> Universal File Opener
  if (
    event.request.method === "POST" &&
    url.origin === self.location.origin &&
    url.pathname === "/file-opener"
  ) {
    event.respondWith(
      (async () => {
        try {
          const formData = await event.request.formData();
          const files = formData
            .getAll("shared_files")
            .filter((entry) => entry instanceof File && entry.size > 0);
          if (files.length > 0) {
            await stashSharedFiles(files);
          }
        } catch {
          // Ignore malformed share payloads gracefully
        }
        return Response.redirect("/file-opener?incoming=share", 303);
      })()
    );
    return;
  }

  // Only handle same-origin GET requests cleanly
  if (event.request.method !== "GET" || url.origin !== self.location.origin) {
    return;
  }

  // Keep Next.js API endpoints and native APK downloads strictly network-only
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/downloads/")) {
    return;
  }

  // Network-first for HTML page navigations (fresh content online, offline fallback)
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(event.request, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() =>
          caches.match(event.request).then((cached) => cached || caches.match("/file-opener"))
        )
    );
  }
});
