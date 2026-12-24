const root = document.documentElement;
const isDesktop = () => root.classList.contains("desktop");
const wins = [...document.querySelectorAll(".win")];
const tasks = [...document.querySelectorAll("[data-win]")];
const taskFor = (win) => tasks.find((task) => task.dataset.win === win.id);
const main = document.querySelector("main");
let stack = 10;

/* Opening, closing and stacking. A window that is animating away already counts as closed. */
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const leaving = new Map();
const isOpen = (win) => !win.hidden && !leaving.has(win);
const toTask = (win) => {
  const from = win.getBoundingClientRect();
  const to = taskFor(win).getBoundingClientRect();
  return { transformOrigin: "0 0", transform: `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width}, ${to.height / from.height})`, opacity: 0 };
};
function refresh() {
  const open = wins.filter(isOpen);
  const front = open.sort((a, b) => b.style.zIndex - a.style.zIndex)[0];
  for (const win of wins) {
    win.classList.toggle("front", win === front);
    taskFor(win).classList.toggle("open", isOpen(win));
    taskFor(win).classList.toggle("front", win === front);
  }
}
function raise(win) {
  leaving.get(win)?.();
  const back = win.hidden && win.classList.contains("minimized");
  win.hidden = false;
  win.classList.remove("minimized");
  if (back && isDesktop() && !calm.matches) win.animate([toTask(win), { transformOrigin: "0 0", transform: "none", opacity: 1 }], { duration: 220, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" });
  if (!win.classList.contains("front")) win.style.zIndex = ++stack;
  refresh();
}
function hide(win, end, after = () => {}) {
  if (!isOpen(win)) return;
  const motion = calm.matches ? null : win.animate([{ transformOrigin: end.transformOrigin }, end], { duration: 180, easing: "ease-in", fill: "forwards" });
  const done = () => {
    leaving.delete(win);
    win.hidden = true;
    motion?.cancel();
    after();
  };
  leaving.set(win, done);
  if (motion) motion.onfinish = done;
  else done();
  refresh();
  taskFor(win).focus({ preventScroll: true });
}
function minimize(win) {
  win.classList.add("minimized");
  hide(win, toTask(win));
}
function setMax(win, on, animate = false) {
  const a = win.getBoundingClientRect();
  win.classList.toggle("max", on);
  if (animate && !calm.matches) {
    const b = win.getBoundingClientRect();
    win.animate([
      { transformOrigin: "0 0", transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})` },
      { transformOrigin: "0 0", transform: "none" },
    ], { duration: 200, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" });
  }
  const name = win.querySelector("h2").textContent;
  win.querySelector('[data-act="max"]').setAttribute("aria-label", `${on ? "Restore" : "Maximize"} ${name}`);
}

function toggleMax(win) {
  const on = !win.classList.contains("max");
  setMax(win, on, true);
  if (on) launch(win); // a full screen is worth the real app, not a stretched video
}

for (const win of wins) {
  const bar = win.querySelector(".bar");
  win.addEventListener("pointerdown", () => isDesktop() && raise(win));
  win.addEventListener("focusin", () => isDesktop() && raise(win));
  win.querySelector('[data-act="min"]').addEventListener("click", () => minimize(win));
  win.querySelector('[data-act="max"]').addEventListener("click", () => toggleMax(win));
  win.querySelector('[data-act="close"]').addEventListener("click", () => {
    hide(win, { transformOrigin: "50% 50%", transform: "scale(0.95)", opacity: 0 }, () => {
      setMax(win, false);
      win.classList.remove("sized");
      for (const p of ["left", "top", "bottom", "width", "height"]) win.style[p] = "";
    });
  });
  bar.addEventListener("dblclick", (e) => {
    if (isDesktop() && !e.target.closest("button")) toggleMax(win);
  });

  bar.addEventListener("pointerdown", (e) => {
    if (!isDesktop() || e.button !== 0 || e.target.closest("button")) return;
    let dx = e.clientX - win.offsetLeft;
    const dy = e.clientY - win.offsetTop;
    let moved = false;
    track(bar, e, (m) => {
      if (!moved) {
        if (Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) < 5) return;
        moved = true;
        if (win.classList.contains("max")) { // pulling a maximized window down restores it under the pointer
          setMax(win, false);
          dx = (e.clientX / innerWidth) * win.offsetWidth;
        }
        win.style.bottom = "auto";
      }
      // keep part of the title bar on screen so a window can't get lost
      win.style.left = `${Math.min(Math.max(m.clientX - dx, 120 - win.offsetWidth), innerWidth - 120)}px`;
      win.style.top = `${Math.min(Math.max(m.clientY - dy, 0), innerHeight - 100)}px`;
    }, (up) => {
      if (moved && up.type === "pointerup" && up.clientY <= 2) toggleMax(win); // dropped on the top edge
    });
  });
}

/* Resizing from any edge or corner */
const MIN_W = 260;
const MIN_H = 190;
for (const win of wins) {
  for (const dir of ["n", "s", "w", "e", "nw", "ne", "sw", "se"]) {
    const grip = document.createElement("div");
    grip.className = `grip ${dir}`;
    win.append(grip);
    grip.addEventListener("pointerdown", (e) => {
      if (!isDesktop() || e.button !== 0) return;
      e.preventDefault();
      const { offsetLeft: left, offsetTop: top, offsetWidth: width, offsetHeight: height } = win;
      const right = left + width;
      const bottom = top + height;
      const clamp = (n, min, max) => Math.min(Math.max(n, min), Math.max(min, max));
      Object.assign(win.style, { left: `${left}px`, top: `${top}px`, bottom: "auto", width: `${width}px`, height: `${height}px` });
      win.classList.add("sized");
      track(grip, e, (m) => {
        const dx = m.clientX - e.clientX;
        const dy = m.clientY - e.clientY;
        if (dir.includes("e")) win.style.width = `${clamp(width + dx, MIN_W, innerWidth - left)}px`;
        if (dir.includes("s")) win.style.height = `${clamp(height + dy, MIN_H, main.clientHeight - top)}px`;
        if (dir.includes("w")) {
          const w = clamp(width - dx, MIN_W, right);
          Object.assign(win.style, { left: `${right - w}px`, width: `${w}px` });
        }
        if (dir.includes("n")) {
          const h = clamp(height - dy, MIN_H, bottom);
          Object.assign(win.style, { top: `${bottom - h}px`, height: `${h}px` });
        }
      });
    });
  }
}

function track(el, down, move, done = () => {}) {
  el.setPointerCapture(down.pointerId);
  root.classList.add("moving");
  const stop = new AbortController();
  const end = (e) => {
    stop.abort();
    root.classList.remove("moving");
    done(e);
  };
  el.addEventListener("pointermove", (e) => {
    if (e.buttons) move(e);
    else end(e); // the release happened somewhere we could not see
  }, { signal: stop.signal });
  el.addEventListener("pointerup", end, { signal: stop.signal });
  el.addEventListener("pointercancel", end, { signal: stop.signal });
}

/* Taskbar */
for (const task of tasks) {
  task.addEventListener("click", (e) => {
    if (!isDesktop()) return; // in the list these are ordinary links
    e.preventDefault();
    const win = document.getElementById(task.dataset.win);
    if (win.classList.contains("front")) minimize(win);
    else raise(win);
  });
}
const view = document.getElementById("view");
function setView(desktop) {
  root.className = desktop ? "desktop" : "list";
  view.textContent = desktop ? "View as list" : "View as desktop";
  for (const done of [...leaving.values()]) done();
  if (!desktop) wins.forEach((win) => { win.hidden = false; win.classList.remove("minimized"); setMax(win, false); });
  refresh();
}
view.addEventListener("click", () => {
  setView(!isDesktop());
  scrollTo(0, 0);
});
const big = matchMedia("(min-width: 1000px) and (min-height: 600px) and (hover: hover) and (pointer: fine)");
big.addEventListener("change", () => setView(big.matches));

const clock = document.getElementById("clock");
const tick = () => { clock.textContent = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); };
tick();
setInterval(tick, 5000);

/* Videos play while they're on screen, unless the visitor prefers less motion */
const videos = [...document.querySelectorAll("video")];
if (matchMedia("(prefers-reduced-motion: reduce)").matches) videos.forEach((video) => { video.controls = true; });
else {
  const watcher = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) target.play().catch((err) => {
        // only when the browser blocks autoplay; scrolling past also interrupts play()
        if (err.name === "NotAllowedError") target.controls = true;
      });
      else target.pause();
    }
  });
  videos.forEach((video) => watcher.observe(video));
}

/* Swap a video for the real app. In the list these stay ordinary links to the full page. */
function launch(win) {
  const link = win.querySelector("[data-live]");
  if (!link) return;
  const frame = document.createElement("iframe");
  frame.src = link.href;
  frame.title = link.dataset.title;
  win.querySelector(".live").replaceChildren(frame);
  link.remove();
  frame.focus({ preventScroll: true });
}
for (const link of document.querySelectorAll("[data-live]")) {
  link.addEventListener("click", (e) => {
    if (!isDesktop() || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const win = link.closest(".win");
    if (win.classList.contains("max")) launch(win);
    else toggleMax(win);
  });
}
// Clicks inside a running app don't reach this page, so raise its window when it takes focus
addEventListener("blur", () => setTimeout(() => {
  const win = document.activeElement?.closest("iframe")?.closest(".win");
  if (win && isDesktop() && isOpen(win)) raise(win);
}));

/* Drag across the wallpaper to take a snip */
const box = document.getElementById("snip-box");
const toast = document.getElementById("toast");
let toastTimer;
main.addEventListener("pointerdown", (e) => {
  if (!isDesktop() || e.target !== main || e.button !== 0) return;
  e.preventDefault();
  let w = 0;
  let h = 0;
  track(main, e, (m) => {
    const x = Math.max(0, Math.min(m.clientX, innerWidth));
    const y = Math.max(0, Math.min(m.clientY, innerHeight));
    w = Math.abs(x - e.clientX);
    h = Math.abs(y - e.clientY);
    Object.assign(box.style, { left: `${Math.min(x, e.clientX)}px`, top: `${Math.min(y, e.clientY)}px`, width: `${w}px`, height: `${h}px` });
    box.firstElementChild.textContent = `${Math.round(w)} × ${Math.round(h)}`;
    box.hidden = false;
  }, () => {
    box.hidden = true;
    if (w < 12 || h < 12) return;
    toast.textContent = `Nice ${Math.round(w)} × ${Math.round(h)} snip. This one's just for show, but Snip Pro saves the real thing.`;
    toast.hidden = false;
    raise(document.getElementById("snip"));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 6000);
  });
});

/* Starting order, back to front */
["calendar", "lamplight", "stack", "snip", "about"].forEach((id) => { document.getElementById(id).style.zIndex = ++stack; });
if (isDesktop() && innerHeight < 860) document.getElementById("stack").hidden = true; // no room beside About
setView(isDesktop());
