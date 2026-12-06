// A mock Better Explora window drawn in HTML. The same file tiles fly between Grid, List, Columns and Gallery
// (Finder's order, ⌘1 to ⌘4). Buttons with data-view (anywhere on the page) switch it.
// It cycles by itself until the visitor clicks a view.
// Several windows can exist: data-views-still="grid" makes a quiet one (the MacBook in the hero) that starts in
// that view, never cycles and only answers its own buttons. Buttons outside any window drive the main one.
(() => {
  const instances = new Map();
  let main = null;
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-view]");
    if (!b) return;
    const inst = instances.get(b.closest("[data-views-demo]")) || main;
    inst?.pick(b.dataset.view, e.isTrusted);
  });
  // A MacBook screen drawn in HTML (no keyboard base, so its shadow sits on the page): the screen is laid out at 1440×900 and scaled to fit, like a real screenshot.
  document.querySelectorAll("[data-macbook]").forEach((mb) => {
    mb.innerHTML = `
      <div class="mbp-lid"><div class="mbp-display"><div class="mbp-canvas">
        <div class="mbp-menubar"><span class="mbp-apple"></span><b class="mbp-app"><span class="was">Finder</span><span class="now">Better Explora</span></b><span>File</span><span>Edit</span><span>View</span><span>Go</span><span>Window</span><span>Help</span>
          <span class="mbp-right"><span>⌕</span><span>◉</span><span>Tue 21 Oct&nbsp; 9:41</span></span></div>
        <div class="mbp-icons"><span class="hd"><i></i>Macintosh HD</span><span><i></i>Projects</span><span><i></i>Footage</span></div>
        <div class="mbp-win vd" data-views-demo data-views-still="grid" data-views-filters></div>
        <div class="mbp-dock"><i style="--c:#3b82f6"></i><i style="--c:#22c55e"></i><span class="mbp-slot"><span class="mbp-old" aria-hidden="true"><b></b></span><img class="mbp-bf" src="assets/icon-2026-128.png" alt=""></span><i style="--c:#f97316"></i><i style="--c:#a855f7"></i><i style="--c:#ef4444"></i></div>
      </div></div><span class="mbp-notch"></span></div>`;
    const display = mb.querySelector(".mbp-display"), canvas = mb.querySelector(".mbp-canvas");
    new ResizeObserver(() => canvas.style.setProperty("--k", display.clientWidth / 1440)).observe(display);
    macIntro(mb);
  });

  // The opening scene: an old, plain Finder; Better Explora drops into the Dock, kicks the old icon away,
  // and the window upgrades (thumbnails, tags, filter chips, mini player). Click the MacBook to replay.
  function macIntro(mb) {
    const bf = mb.querySelector(".mbp-bf"), old = mb.querySelector(".mbp-old");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let timers = [], played = false, visible = false, pending = false;
    const later = (ms, fn) => timers.push(setTimeout(fn, ms));
    const items = () => [...mb.querySelectorAll(".vd-item")];
    function finish() { mb.classList.remove("intro", "old"); items().forEach((el) => el.classList.remove("old")); }
    // The Better Explora icon hides behind the plain grey tiles of the old window and peeks out (3 times),
    // then leaps out, flips twice on the way down to the Dock and kicks the old icon away.
    let peekEl = null;
    const stage = () => mb.querySelector(".mbp-win .vd-stage");
    function peekIcon() {
      if (!peekEl) { peekEl = Object.assign(document.createElement("img"), { src: "assets/icon-2026-128.png", alt: "", className: "mbp-peek" }); stage().appendChild(peekEl); }
      return peekEl;
    }
    // a tile's thumbnail box in stage pixels
    function tile(i) {
      const st = stage(), s = st.getBoundingClientRect().width / st.clientWidth;
      const r = items()[i].querySelector(".vd-th").getBoundingClientRect(), o = st.getBoundingClientRect();
      return { x: (r.left - o.left) / s, y: (r.top - o.top) / s, w: r.width / s, h: r.height / s };
    }
    const P = 64; // icon size inside the window
    // full = true: the icon comes all the way out (in front of the tiles), looks around, then slips back behind
    function peek(i, side, hold, tilt, full) {
      const t = tile(i), el = peekIcon();
      const cx = t.x + t.w / 2 - P / 2, cy = t.y + t.h / 2 - P / 2;
      const half = side === "top" ? [cx, t.y - P * 0.72] : side === "corner" ? [t.x - P * 0.45, t.y - P * 0.4] : [cx, t.y + t.h - P * 0.15];
      const out = side === "top" ? [cx, t.y - P - 10] : side === "corner" ? [t.x - P * 0.75, t.y - P * 0.72] : [cx, t.y + t.h + 8];
      const at = ([x, y], r = 0, sx = 1, sy = 1) => `translate(${x}px, ${y}px) rotate(${r}deg) scale(${sx}, ${sy})`;
      const frames = full ? [
        { transform: at([cx, cy]), zIndex: 0 },
        { transform: at(half, 0, .92, 1.1), zIndex: 0, offset: .14 },
        { transform: at(out, 0, 1.12, .9), zIndex: 3, offset: .24 },
        { transform: at(out, tilt), zIndex: 3, offset: .42 },
        { transform: at(out, -tilt), zIndex: 3, offset: .58 },
        { transform: at(out, 0, .95, 1.06), zIndex: 3, offset: .7 },
        { transform: at(half), zIndex: 3, offset: .8 },
        { transform: at(half), zIndex: 0, offset: .81 },
        { transform: at([cx, cy]), zIndex: 0 },
      ] : [
        { transform: at([cx, cy]), zIndex: 0 },
        { transform: at(half), zIndex: 0, offset: .22 },
        { transform: at(half, tilt), zIndex: 0, offset: .45 },
        { transform: at(half, -tilt / 2), zIndex: 0, offset: .65 },
        { transform: at(half), zIndex: 0, offset: .8 },
        { transform: at([cx, cy]), zIndex: 0 },
      ];
      el.style.opacity = 1;
      el.animate(frames, { duration: hold, easing: "cubic-bezier(.45,0,.3,1)", fill: "forwards" });
    }
    // where a point of the window is, measured from the Dock slot, in canvas pixels
    const canvasK = () => mb.querySelector(".mbp-canvas").getBoundingClientRect().width / 1440;
    function fromSlot(r) {
      const s = bf.parentElement.getBoundingClientRect(), k = canvasK();
      return [(r.left + r.width / 2 - (s.left + s.width / 2)) / k, (r.top + r.height / 2 - (s.top + s.height / 2)) / k];
    }
    function leap() {
      // crouch below the last row, then the Dock icon takes over: flips up above the top row and drops into the Dock
      const t = tile(15), el = peekIcon();
      const x = t.x + t.w / 2 - P / 2, y0 = t.y + t.h / 2 - P / 2, y1 = t.y + t.h + 10;
      el.style.zIndex = 3;
      el.animate([
        { transform: `translate(${x}px, ${y0}px)` },
        { transform: `translate(${x}px, ${y1}px) scale(1, 1)`, offset: .4 },
        { transform: `translate(${x}px, ${y1 + 6}px) scale(1.3, .7)`, offset: .85 },
        { transform: `translate(${x}px, ${y1 - 10}px) scale(.85, 1.2)` },
      ], { duration: 650, easing: "ease-in-out", fill: "forwards" });
      later(650, () => {
        const [dx, dy] = fromSlot(el.getBoundingClientRect());
        const top = fromSlot(stage().getBoundingClientRect())[1] - stage().getBoundingClientRect().height / 2 / canvasK() - 70;
        el.getAnimations().forEach((a) => a.cancel()); el.style.opacity = 0; el.style.zIndex = "";
        bf.style.opacity = 1;
        bf.animate([
          { transform: `translate(${dx}px, ${dy}px) rotate(0deg) scale(.85, 1.2)`, easing: "cubic-bezier(.2,.7,.4,1)" },
          { transform: `translate(${dx * 0.55 - 30}px, ${top}px) rotate(-380deg) scale(1.15)`, offset: .45, easing: "cubic-bezier(.6,0,.9,.6)" },
          { transform: `translate(-78px, -10px) rotate(-715deg) scale(.95, 1.1)`, offset: .86 },
          { transform: "translate(-78px, 0) rotate(-720deg) scale(1.4, .6)", offset: .9 },
          { transform: "translate(-78px, -34px) rotate(-720deg) scale(.92, 1.1)", offset: .95 },
          { transform: "translate(-78px, 0) rotate(-720deg) scale(1, 1)" },
        ], { duration: 1700, fill: "forwards" });
        later(1530, impact);
      });
    }
    // the landing hits hard: the other Dock icons get knocked aside, the Dock and the screen shake
    function impact() {
      const slot = bf.parentElement, dock = slot.parentElement;
      const kids = [...dock.children], at = kids.indexOf(slot);
      kids.forEach((el, i) => {
        if (el === slot) return;
        const d = i - at, side = Math.sign(d), f = 1 / Math.abs(d);
        el.animate([
          { transform: "none" },
          { transform: `translate(${side * 26 * f}px, ${-38 * f}px) rotate(${side * 22 * f}deg)`, offset: .25 },
          { transform: `translate(${-side * 8 * f}px, 0) rotate(${-side * 8 * f}deg)`, offset: .55 },
          { transform: `translate(${side * 3 * f}px, ${-6 * f}px) rotate(${side * 3 * f}deg)`, offset: .78 },
          { transform: "none" },
        ], { duration: 700, easing: "ease-out" });
      });
      dock.animate([{ transform: "translateX(-50%)" }, { transform: "translateX(-50%) translateY(7px)", offset: .2 }, { transform: "translateX(-50%) translateY(-3px)", offset: .5 }, { transform: "translateX(-50%)" }], { duration: 450 });
      mb.querySelector(".mbp-display").animate([{ transform: "none" }, { transform: "translate(-3px, 3px)", offset: .2 }, { transform: "translate(3px, -2px)", offset: .45 }, { transform: "translate(-2px, 1px)", offset: .7 }, { transform: "none" }], { duration: 380 });
    }
    // The icon leaps straight in (no hide and seek), the window turns into Better Explora ~3 s in, then the filter chips
    // and Tidy Up. Each loop plays the whole scene again from the plain Finder (owner, 5 Dec 2026; the UI review of
    // 21 Nov had made it play once per page load, when the plain Finder was held ~7 s).
    let introDone = false;
    function play(intro = !introDone) {
      timers.forEach(clearTimeout); timers = [];
      if (reduce) return finish();
      pending = false;
      mb.querySelector(".mbp-win").__vd?.reset();
      let t0 = 300;
      if (intro) {
        // the Dock icons go back to the start only when the intro runs again (the loop keeps Better Explora in the Dock)
        bf.getAnimations().forEach((a) => a.cancel()); old.getAnimations().forEach((a) => a.cancel());
        if (peekEl) { peekEl.getAnimations().forEach((a) => a.cancel()); peekEl.style.opacity = 0; }
        introDone = true;
        mb.classList.add("intro", "old");
        items().forEach((el) => el.classList.add("old"));
        bf.style.opacity = 0;
        later(150, leap);
        // after the landing: wind up, dash into the slot and kick the old icon right off the screen
        later(2700, () => {
          bf.animate([
            { transform: "translate(-78px, 0) rotate(-720deg) scale(1, 1)" },
            { transform: "translate(-112px, 0) rotate(-735deg) scale(.82, 1.15)", offset: .45 },
            { transform: "translate(12px, 0) rotate(-712deg) scale(1.22, .85)", offset: .82 },
            { transform: "translate(0, 0) rotate(-720deg) scale(1, 1)" },
          ], { duration: 480, easing: "ease-in-out", fill: "forwards" });
        });
        later(3090, () => {
          old.animate([
            { transform: "translate(0, 0) rotate(0) scale(1)" },
            { transform: "translate(70px, -60px) rotate(120deg) scale(1.1)", offset: .12 },
            { transform: "translate(1400px, -1100px) rotate(1080deg) scale(.6)" },
          ], { duration: 900, easing: "cubic-bezier(.15,.7,.3,1)", fill: "forwards" });
        });
        later(3300, () => {
          mb.classList.remove("old");
          items().forEach((el, i) => later(i * 45, () => el.classList.remove("old")));
        });
        // (the last tile pops in at ~4.1 s and its pop ends ~4.55 s; the chips start right after, owner 5 Dec)
        later(4550, () => mb.classList.remove("intro"));
        t0 = 4550;
      }
      // quick pass through the filter chips, then Tidy Up, then again (without the intro)
      const vd = mb.querySelector(".mbp-win").__vd;
      // the full grid shows first and longest (UI review 21 Nov: a still of the hero often caught the 3-file GIF filter);
      // right after the intro the chips start soon (owner, 5 Dec: the wait after the logo landed felt too long)
      const lead = intro ? 100 : 2000;
      const chips = [...window.SITE.filters.chips.map((c) => c.id), "all"];
      // each filter holds long enough to settle and be read (owner, 6 Dec: tiles overlapped mid-change at 550 ms)
      const step = 800;
      chips.forEach((t, i) => later(t0 + lead + i * step, () => vd.filter(t)));
      const tidyAt = t0 + lead + chips.length * step + 450;
      later(tidyAt, () => vd.tidy());
      // every loop starts over from the plain Finder and the icon's leap (owner, 5 Dec)
      later(tidyAt + 4400, () => (visible ? play(true) : (pending = true)));
    }
    mb.addEventListener("click", () => { played = true; play(true); });
    if ("IntersectionObserver" in window) {
      // plays when the MacBook comes into view, and loops while it stays there
      new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible && (!played || pending)) { played = true; play(); }
      }, { threshold: 0.35 }).observe(mb);
    } else finish();
    // stay in the old state until the scene plays
    if (!reduce) { mb.classList.add("intro", "old"); queueMicrotask(() => items().forEach((el) => el.classList.add("old"))); }
  }
  document.querySelectorAll("[data-views-demo]").forEach(setup);

function setup(box) {
  const still = box.dataset.viewsStill;
  const withFilters = box.hasAttribute("data-views-filters");
  const files = window.SITE.viewsDemo;
  const F = window.SITE.filters;
  // type of each file for the filter chips, and its colour tags (from content.js filters.files)
  const typeOf = (f) => f.type || (/lottie|rive/i.test(f.kind) ? "motion" : /3d|blender/i.test(f.kind) ? "3d" : "video");
  const tagsOf = (i) => (F.files.find((x) => x.i === i) || { tags: [] }).tags;
  const tagColor = (id) => F.tags.find((t) => t.id === id).color;
  let filterType = "all";
  const VIEWS = ["grid", "list", "columns", "gallery"];
  const ICONS = {
    list: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
    columns: '<rect x="3.5" y="5" width="17" height="14" rx="1.5"/><path d="M9.5 5v14M15 5v14"/>',
    gallery: '<rect x="3.5" y="4" width="17" height="11" rx="1.5"/><path d="M4 19h3M9 19h3M14 19h3"/>',
  };
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  box.innerHTML = `
    <div class="vd-chrome"><i></i><i></i><i></i>
      <span class="vd-title">Motion Library</span>
      <div class="vd-seg">${VIEWS.map((v) => `<button data-view="${v}" title="${v[0].toUpperCase() + v.slice(1)} (⌘${VIEWS.indexOf(v) + 1})" aria-label="${v[0].toUpperCase() + v.slice(1)} (⌘${VIEWS.indexOf(v) + 1})"><svg viewBox="0 0 24 24">${ICONS[v]}</svg></button>`).join("")}</div>
    </div>
    ${withFilters ? `<div class="vd-filter"><button data-f="all">All<em>${files.length}</em></button>${F.chips.map((ch) => `<button data-f="${ch.id}" style="--c:${ch.color}">${ch.en}<em>${files.filter((f) => typeOf(f) === ch.id).length}</em></button>`).join("")}<span class="vd-fnote">⌘-click to pick several</span></div>` : ""}
    <div class="vd-body">
      <aside class="vd-side">
        <p>Favorites</p><span>🖥 Desktop</span><span class="on">🎬 Motion Library</span><span>📁 Projects</span><span>⬇️ Downloads</span>
        <p class="tag">Tags</p>${F.tags.map((t) => `<span class="tag"><b style="background:${t.color}"></b>${t.en}</span>`).join("")}
      </aside>
      <div class="vd-stage">
        <div class="vd-head"><span>Name</span><span class="vd-meta"><span>Kind</span><span>Duration</span><span>Size</span></span></div>
        <div class="vd-col1"><span>📁 2026 Brand</span><span class="on">📁 Motion Library</span><span>📁 Footage</span><span>📁 Renders</span><span>📁 Sound</span></div>
        <div class="vd-preview"><div class="vd-pth"></div><b></b><small></small></div>
        <div class="vd-gsel"><div class="vd-th"></div></div>
        ${files.map((f, i) => `
          <div class="vd-item" data-i="${i}">
            <div class="vd-th" style="${f.thumb ? `background-image:url('${f.thumb}')` : `--h:${f.hue}`}">${f.badge ? `<em>${f.badge}</em>` : ""}${f.dur ? `<u>${f.dur}</u>` : ""}</div>
            <span class="vd-name">${withFilters && tagsOf(i).length ? `<span class="vd-dots">${tagsOf(i).map((t) => `<i style="background:${tagColor(t)}"></i>`).join("")}</span>` : ""}${f.name}</span>
            <span class="vd-meta"><span>${f.kind}</span><span>${f.dur || "--"}</span><span>${f.size}</span></span>
          </div>`).join("")}
      </div>
    </div>
    ${withFilters ? `<div class="vd-status"><span class="vd-count"></span><span>Tags: ${F.tags.map((t) => t.en).join(" · ")}</span></div>` : ""}`;

  if (window.SITE.viewsEase === "elastic") box.classList.add("vd-elastic");
  const stage = box.querySelector(".vd-stage");
  const items = [...box.querySelectorAll(".vd-item")];
  const preview = box.querySelector(".vd-preview");
  const gsel = box.querySelector(".vd-gsel");   // Gallery: the selected file's place in the filmstrip, highlighted
  let selSlot = null;
  // The large preview uses the sharp still when there is one; the small thumb shows while it loads.
  const bigBg = (f) => (f.big ? `background-image:url('${f.big}'),url('${f.thumb}')` : f.thumb ? `background-image:url('${f.thumb}')` : `--h:${f.hue}`);
  const last = [];
  let view = "list", selected = 0;

  // ---------- Layouts: each returns {x, y, w, h, s, o, z} per item ----------
  function layout() {
    const W = stage.clientWidth, H = stage.clientHeight;
    const small = W < 520;
    const out = [];
    if (view === "list") {
      const top = 30, rh = small ? 34 : 32;
      items.forEach((_, i) => out.push({ x: 0, y: top + i * rh, w: W, h: rh }));
    } else if (view === "grid") {
      const cols = W > 760 ? 6 : W > 520 ? 4 : 3, pad = 16, gap = 14;
      const w = (W - pad * 2 - gap * (cols - 1)) / cols, h = w * 9 / 16 + 24;
      let k = 0;
      items.forEach((_, i) => {
        if (filterType !== "all" && typeOf(files[i]) !== filterType) {
          const p = last[i] || { x: pad + (i % cols) * (w + gap), y: pad + Math.floor(i / cols) * (h + gap) };
          return out.push({ x: p.x, y: p.y, w, h, o: 0, s: 0.85, hide: true });
        }
        out.push({ x: pad + (k % cols) * (w + gap), y: pad + Math.floor(k / cols) * (h + gap), w, h });
        k++;
      });
    } else if (view === "columns") {
      const c1 = small ? 0 : W * 0.22, c2 = small ? W * 0.5 : W * 0.36, rh = 30;
      items.forEach((_, i) => out.push({ x: c1, y: 6 + i * rh, w: c2, h: rh }));
    } else if (view === "gallery") {
      // Filmstrip fills the whole width (no empty space) and scrolls so the selected file stays in view.
      const pad = 16, gap = 8, n = items.length;
      const k = Math.max(3, Math.round((W - pad * 2) / (Math.max(48, H * 0.16) * 16 / 9 + gap)));
      const fw = (W - pad * 2 - gap * (k - 1)) / k, film = fw * 9 / 16;
      const bigH = H - pad * 2 - film - 30, bigW = Math.min(W - pad * 2, bigH * 16 / 9);
      const first = Math.max(0, Math.min(selected - Math.floor(k / 2), n - k));
      const start = pad - first * (fw + gap);
      selSlot = { x: start + selected * (fw + gap), y: H - pad - film, w: fw, h: film };
      items.forEach((_, i) => out.push(i === selected
        ? { x: (W - bigW) / 2, y: pad, w: bigW, h: bigH + 24, big: true }
        : { x: start + i * (fw + gap), y: H - pad - film, w: fw, h: film }));
    }
    return out;
  }

  // Filter change in the grid: tiles that leave or change slot fade out first, then reappear in their new slot,
  // so no tile ever slides across another (owner, 6 Dec: a still of the hero caught tiles piled up mid-move).
  let swapT = 0;
  const at = (p) => `translate(${p.x}px, ${p.y}px) scale(${p.s || 1})`;
  function refilter(t) {
    filterType = t;
    clearTimeout(swapT);
    if (reduce || view !== "grid") return apply(true);
    const L = layout();
    items.forEach((el, i) => {
      if (el.classList.contains("vd-hide") || (!L[i].hide && el._at === at(L[i]))) return;
      Object.assign(el.style, { transition: "opacity .12s", transitionDelay: "0ms", opacity: 0 });
    });
    swapT = setTimeout(() => apply(true, true), 130);
  }

  function apply(animate, swap) {
    selSlot = null;
    const L = layout();
    let k = 0;
    items.forEach((el, i) => {
      const p = L[i];
      el.style.transition = animate ? "" : "none";
      el.style.transitionDelay = animate && !reduce ? `${(i % 9) * 10}ms` : "0ms";
      if (swap && !p.hide && el._at !== at(p))
        Object.assign(el.style, { transition: "transform 0s, width 0s, height 0s, opacity .22s", transitionDelay: `${k++ * 25}ms` });
      el.style.width = p.w + "px";
      el.style.height = p.h + "px";
      el.style.transform = el._at = at(p);
      el.style.opacity = p.o ?? 1;
      el.style.zIndex = p.z ?? (p.big ? 5 : p.hide ? 0 : 1);
      el.classList.toggle("big", !!p.big);
      el.classList.toggle("vd-hide", !!p.hide);
      if (!p.hide) last[i] = { x: p.x, y: p.y };
      el.classList.toggle("sel", i === selected && (view === "columns" || view === "list"));
    });
    if (withFilters) {
      box.querySelectorAll("[data-f]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.f === filterType));
      const n = L.filter((p) => !p.hide).length;
      box.querySelector(".vd-count").textContent = `${n} of ${files.length} items`;
    }
    const f = files[selected];
    items.forEach((el, i) => {
      const th = el.querySelector(".vd-th"), want = i === selected && view === "gallery" ? bigBg(files[i]) : el.dataset.bg;
      if (!el.dataset.bg) el.dataset.bg = th.getAttribute("style");
      if (th.getAttribute("style") !== want) th.setAttribute("style", want || el.dataset.bg);
    });
    gsel.classList.toggle("on", !!selSlot);
    if (selSlot) {
      gsel.style.transition = animate ? "" : "none";
      Object.assign(gsel.style, { width: selSlot.w + "px", height: selSlot.h + "px", transform: `translate(${selSlot.x}px, ${selSlot.y}px)` });
      const th = gsel.querySelector(".vd-th");
      th.setAttribute("style", items[selected].dataset.bg);
      th.innerHTML = f.badge ? `<em>${f.badge}</em>` : "";
    }
    preview.querySelector(".vd-pth").style.cssText = bigBg(f);
    preview.querySelector("b").textContent = f.name;
    preview.querySelector("small").textContent = [f.kind, f.dur, f.size].filter(Boolean).join(" · ");
  }

  function set(v) {
    if (!VIEWS.includes(v)) return;
    view = v;
    box.dataset.mode = v;
    stage.className = "vd-stage mode-" + v;
    box.querySelectorAll("[data-view]").forEach((b) => b.setAttribute("aria-selected", b.dataset.view === v));
    if (!still) {
      document.querySelectorAll("[data-view]").forEach((b) => { if (!b.closest("[data-views-demo]")) b.setAttribute("aria-selected", b.dataset.view === v); });
    }
    apply(true);
  }

  // ---------- Interaction ----------
  let auto = null, shown = false;
  const stopAuto = () => { clearInterval(auto); auto = null; };
  // a click stops the cycle; left alone for a while, it cycles again (BF.idle)
  const later = window.BF?.idle ? BF.idle(box, () => { if (shown && !auto) startAuto(); }) : () => {};
  instances.set(box, { pick: (v, byUser) => { if (byUser) { stopAuto(); later(); } set(v); } });
  if (!still && !main) main = instances.get(box);
  items.forEach((el, i) => el.addEventListener("click", () => {
    stopAuto();
    later();
    selected = i;
    apply(true);
  }));
  new ResizeObserver(() => apply(false)).observe(stage);

  // Cycle through the views while the section is on screen, until the visitor takes over.
  const startAuto = () => {
    if (auto || reduce || still) return;
    auto = setInterval(() => set(VIEWS[(VIEWS.indexOf(view) + 1) % VIEWS.length]), 3200);
  };
  if ("IntersectionObserver" in window) {
    let started = false;
    new IntersectionObserver(([e]) => {
      shown = e.isIntersecting;
      if (e.isIntersecting && !started) { started = true; startAuto(); }
      else if (!e.isIntersecting && auto) { stopAuto(); started = false; }
    }, { threshold: 0.4 }).observe(box);
  }

  set(still || "list");
  // The hero window is driven by the MacBook timeline: step through the chips, then Tidy Up by Type
  // (one folder per type; every file flies into its folder), then reset for the next loop.
  if (withFilters) {
    const folders = F.chips.map((ch) => {
      const el = document.createElement("div");
      el.className = "vd-folder";
      el.innerHTML = `<i style="--c:${ch.color}"></i><span>${ch.en}</span><em></em>`;
      stage.appendChild(el);
      return { el, id: ch.id, n: 0 };
    });
    const menu = document.createElement("div");
    menu.className = "vd-menu";
    menu.innerHTML = "<span>View ▸</span><b>✨ Tidy Up by Type</b><kbd>⌃⌘K</kbd>";
    stage.appendChild(menu);
    // a magic wand flies in and taps the menu item
    const wand = document.createElement("div");
    wand.className = "vd-wand";
    // one piece: dark shaft, white tip band, star centred on the very tip (49,15 of 64)
    wand.innerHTML = '<svg viewBox="0 0 64 64"><line x1="9" y1="55" x2="46" y2="18" stroke="#2b2b2e" stroke-width="7" stroke-linecap="round"/><line x1="39" y1="25" x2="47" y2="17" stroke="#f5f5f7" stroke-width="7" stroke-linecap="round"/><path d="M49 3l3.2 8 8 3.2-8 3.2-3.2 8-3.2-8-8-3.2 8-3.2z" fill="#ffcc00" stroke="#e0a800" stroke-width="1"/></svg>';
    stage.appendChild(wand);
    function sparkle(x, y) {
      for (let s = 0; s < 10; s++) {
        const p = document.createElement("i");
        p.className = "vd-spark";
        stage.appendChild(p);
        const a = (s / 10) * Math.PI * 2, d = 40 + Math.random() * 40;
        p.animate([{ transform: `translate(${x}px, ${y}px) scale(1)`, opacity: 1 }, { transform: `translate(${x + Math.cos(a) * d}px, ${y + Math.sin(a) * d}px) scale(.2)`, opacity: 0 }],
          { duration: 650, easing: "cubic-bezier(.2,.7,.3,1)" }).onfinish = () => p.remove();
      }
    }
    let tidyTimers = [];
    box.__vd = {
      filter: refilter,
      tidy() {
        filterType = "all"; apply(true);
        menu.classList.add("on");
        // the wand swoops in from the right, taps the item (it flashes, sparks fly), and leaves
        tidyTimers.push(setTimeout(() => {
          const m = menu.querySelector("b"), sr = stage.getBoundingClientRect(), s = sr.width / stage.clientWidth, r = m.getBoundingClientRect();
          const tx = (r.left - sr.left) / s + r.width / s * 0.62, ty = (r.top - sr.top) / s + r.height / s * 0.55;
          // the wand pops up out of nowhere in the middle, flips once, winds up and strikes with its tip
          // (tip = the star, 78% / 19% of the wand box; rotations pivot on it so it lands exactly on the text)
          const TX = 84 * 49 / 64, TY = 84 * 15 / 64, at = (x, y, r, sc = 1) => `translate(${x - TX}px, ${y - TY}px) rotate(${r}deg) scale(${sc})`;
          const cx = stage.clientWidth / 2, cy = stage.clientHeight * 0.55;
          // pops up in the middle, flips once, swings round to the right, then whips in from the right and
          // hits the text with its tip, growing big on impact
          wand.animate([
            { transform: at(cx, cy, -120, 0), opacity: 0 },
            { transform: at(cx, cy, -20, 1.3), opacity: 1, offset: .12 },
            { transform: at(cx, cy - 10, 340, 1), opacity: 1, offset: .42, easing: "cubic-bezier(.5,0,.5,1)" },
            { transform: at(tx + 150, ty + 40, 330, 1.05), opacity: 1, offset: .6, easing: "cubic-bezier(.7,0,1,.5)" },
            { transform: at(tx, ty, 250, 1.55), opacity: 1, offset: .7 },
            { transform: at(tx + 14, ty + 6, 268, 1.25), opacity: 1, offset: .78 },
            { transform: at(tx + 8, ty + 3, 262, 1.2), opacity: 1, offset: .9 },
            { transform: at(tx + 40, ty + 30, 280, .7), opacity: 0 },
          ], { duration: 1500, easing: "ease-out" });
          sparkle(cx, cy);
          tidyTimers.push(setTimeout(() => { menu.classList.add("tap"); sparkle(tx, ty); }, 1050));
        }, 250));
        tidyTimers.push(setTimeout(() => {
          menu.classList.remove("on", "tap");
          const W = stage.clientWidth, cols = W > 760 ? 6 : W > 520 ? 4 : 3, pad = 16, gap = 14;
          const w = (W - pad * 2 - gap * (cols - 1)) / cols, h = w * 9 / 16 + 24;
          const mr = menu.getBoundingClientRect(), sr = stage.getBoundingClientRect(), s = sr.width / stage.clientWidth;
          const ox = (mr.left + mr.width / 2 - sr.left) / s - w / 2, oy = (mr.top + mr.height / 2 - sr.top) / s - h / 2;
          folders.forEach((f, k) => {
            f.x = pad + (k % cols) * (w + gap); f.y = pad + Math.floor(k / cols) * (h + gap); f.n = 0; f.landed = false;
            f.el.style.cssText = `width:${w}px;height:${h}px;transform:translate(${f.x}px,${f.y}px)`;
            f.el.querySelector("em").textContent = "";
            tidyTimers.push(setTimeout(() => {
              f.el.classList.add("on");
              f.el.animate([
                { transform: `translate(${ox}px, ${oy}px) scale(.15) rotate(-14deg)`, opacity: 0 },
                { transform: `translate(${(ox + f.x) / 2}px, ${Math.min(oy, f.y) - 30}px) scale(.8) rotate(6deg)`, opacity: 1, offset: .5 },
                { transform: `translate(${f.x}px, ${f.y}px) scale(1.18) rotate(-2deg)`, opacity: 1, offset: .78 },
                { transform: `translate(${f.x}px, ${f.y}px) scale(.96)`, opacity: 1, offset: .9 },
                { transform: `translate(${f.x}px, ${f.y}px) scale(1)`, opacity: 1 },
              ], { duration: 620, easing: "cubic-bezier(.3,.7,.4,1)" }).onfinish = () => (f.landed = true);
            }, k * 140));
          });
          items.forEach((el, i) => tidyTimers.push(setTimeout(() => {
            const f = folders.find((x) => x.id === typeOf(files[i]));
            el.style.transitionDelay = "0ms";
            el.style.transform = `translate(${f.x + w * 0.3}px, ${f.y + h * 0.1}px) scale(.3)`;
            el.style.opacity = 0;
            f.n++;
            f.el.querySelector("em").textContent = f.n;
            if (f.landed) f.el.animate([{ transform: `translate(${f.x}px,${f.y}px) scale(1)` }, { transform: `translate(${f.x}px,${f.y}px) scale(1.1)` }, { transform: `translate(${f.x}px,${f.y}px) scale(1)` }], { duration: 260 });
          }, 60 + i * 60)));
          tidyTimers.push(setTimeout(() => { box.querySelector(".vd-count").textContent = `${folders.length} folders · ${files.length} items tidied`; }, 120 + files.length * 60));
        }, 1700));
      },
      reset() {
        tidyTimers.forEach(clearTimeout); tidyTimers = [];
        menu.classList.remove("on", "tap");
        wand.getAnimations().forEach((a) => a.cancel());
        folders.forEach((f) => f.el.classList.remove("on"));
        clearTimeout(swapT);
        filterType = "all";
        apply(false);
      },
    };
  }
}
})();
