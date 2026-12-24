// Static demo of FujiLit. Everything is simulated in the page: the camera, its slots, the library and the loads.
// The only requests ever made are for files in this folder; anything else is refused here before it leaves.
(() => {
  const here = new URL(".", location.href).href;
  const realFetch = window.fetch.bind(window);
  window.fetch = (url, opts) => {
    const u = new URL(typeof url === "string" ? url : url.url || String(url), location.href).href;
    return u.startsWith(here) ? realFetch(u, opts) : Promise.reject(new TypeError("Not part of the demo"));
  };
  // The simulated camera starts fresh on every visit, so forget which pictures its slots had.
  try {
    for (const k of Object.keys(localStorage)) if (/^fujilit\.(slotSims|slotFaces)\./.test(k)) localStorage.removeItem(k);
  } catch (_) { /* storage off */ }
})();
