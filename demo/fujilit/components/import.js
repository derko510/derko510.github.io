/* FujiLit demo · Import. Reading a screenshot needs the Windows app, so every way in (the button, Ctrl+O, paste, drop) says so. */
(function () {
  "use strict";
  const FL = window.FujiLit;
  if (!FL || !FL.components) return;
  const { h, icon } = FL;
  function open() {
    const layer = document.getElementById("sheet-layer");
    if (layer && !layer.hidden) return;
    FL.openSheet(() => [
      h("div", { class: "sheet-head" },
        h("h2", { class: "sheet-title", id: "sheet-title", text: "Import is in the Windows app" }),
        h("p", { class: "sheet-sub", text: "In FujiLit for Windows you can drop in a screenshot of someone's settings, and it reads them into a sim you can check, save and load. The picture is read on your own computer, which a web page can't do, so it's left out of this demo." })),
      h("div", { class: "sheet-foot" }, h("span", { class: "grow" }), h("button", { class: "btn btn-lg", type: "button", autofocus: true, onclick: () => FL.closeSheet() }, "Got it")),
    ]);
  }
  function shotIcon() {
    const t = document.createElement("template");
    t.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M13 5H6.5A1.5 1.5 0 0 0 5 6.5v11A1.5 1.5 0 0 0 6.5 19h11a1.5 1.5 0 0 0 1.5-1.5V12"/><path d="m5.5 16.5 4-4 3 3 2-2 4 4"/><path d="M17 3.5V9M14.5 6 17 3.5 19.5 6"/></svg>';
    return t.content.firstChild;
  }
  function button() {
    return h("button", { class: "icon-btn fl-imp-btn", type: "button", "data-import-button": true, "aria-label": "Import screenshot", title: "Import screenshot (in the Windows app)", onclick: () => open() },
      shotIcon(), h("span", { class: "fl-imp-btn-label", text: "Import" }));
  }
  const end = document.querySelector(".titlebar-end"), bag = document.getElementById("bag-btn");
  if (end && !document.querySelector("[data-import-button]")) end.insertBefore(button(), bag && bag.parentNode === end ? bag : end.firstChild);

  const hasFiles = (e) => !!(e.dataTransfer && [...(e.dataTransfer.types || [])].includes("Files"));
  window.addEventListener("dragover", (e) => { if (hasFiles(e)) e.preventDefault(); });
  window.addEventListener("drop", (e) => { if (hasFiles(e)) { e.preventDefault(); open(); } });
  document.addEventListener("paste", (e) => { if (e.clipboardData && e.clipboardData.files.length) { e.preventDefault(); open(); } });
  document.addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "o") { e.preventDefault(); open(); } });
  FL.components.import = { open, importFiles: open, button, close: () => FL.closeSheet() };
})();
