// Static demo of Lamplight: answers the app's /api calls from files saved next to this page.
// The audio is the app's own Kokoro voice, recorded one clip per sentence. Nothing is sent anywhere.
const DEMO_BOOK = "4b0564d28631";
const DEMO_WIDTHS = [300, 600, 900, 1200, 1600];
const demoPage = (n, w) => `pages/${DEMO_WIDTHS.find((x) => x >= w) || 1600}/${n}.jpg`;

(() => {
  const realFetch = window.fetch.bind(window);
  let progress = {};   // kept in memory: a reload starts the book again
  const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });

  window.fetch = async (url, opts = {}) => {
    const path = String(url).split("?")[0];
    if (!path.startsWith("/api/")) return realFetch(url, opts);
    const method = opts.method || "GET";
    const book = `/api/book/${DEMO_BOOK}`;
    if (path === "/api/info") return json({ voices: { natural: {}, fast: { af_heart: "Heart (US)" } }, defaultVoice: "af_heart", engineOnline: false });
    if (path === "/api/books" && method === "GET") {
      return json([{ id: DEMO_BOOK, title: "Alice's Adventures in Wonderland", author: "Lewis Carroll", format: "pdf", progress, prepared: {}, sentences: 21 }]);
    }
    if (path === book) return realFetch("book.json", opts);
    if (path.startsWith(book + "/tts/")) return realFetch(`audio/${path.split("/").pop()}.mp3`, opts);
    if (path === `/api/progress/${DEMO_BOOK}`) {
      if (method === "PUT") { progress = JSON.parse(opts.body); return json({ ok: true }); }
      return json(progress);
    }
    return json({ detail: "Not part of the demo" }, 404);
  };

  // open straight into the book; "Back to your books" still shows the library
  if (!/book=/.test(location.hash)) history.replaceState(null, "", "#book=" + DEMO_BOOK);
})();
