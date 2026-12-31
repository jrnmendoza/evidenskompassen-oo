const requested = new Set<string>();

// Fetch the next scene while the player reads this one. Look one scene ahead, never further.
export function preload(urls: string[]) {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (connection?.saveData) return () => {};
  const load = () => {
    for (const url of urls) {
      if (requested.has(url)) continue;
      requested.add(url);
      const image = new Image();
      image.onerror = () => requested.delete(url);
      image.src = url;
    }
  };
  // Safari lacks requestIdleCallback.
  if (!window.requestIdleCallback) {
    const timer = setTimeout(load, 400);
    return () => clearTimeout(timer);
  }
  const idle = requestIdleCallback(load, { timeout: 1500 });
  return () => cancelIdleCallback(idle);
}
