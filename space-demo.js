// The "Press Space" section: one viewer window that runs through a multi-file selection the way the app does
// (Space on several files: each opens in its own viewer, "3 / 20", ← → move). A tab per kind of file jumps there.
// Every viewer is drawn in HTML / CSS; only the videos, the Lottie and the Rive file are real (small files the page
// already uses). Files and texts come from content.js (spaceDemo, space.*). The mock windows speak English, like the app.
(() => {
  const S = window.SITE, BF = window.BF, D = S.spaceDemo;
  const root = document.querySelector("[data-space-demo]");
  if (!root || !D) return;
  const $ = (sel, el = root) => el.querySelector(sel);
  const $$ = (sel, el = root) => [...el.querySelectorAll(sel)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const files = D.files, N = files.length;
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const tc = (s) => [s / 3600, (s / 60) % 60, s % 60, (s % 1) * 24].map((n) => String(Math.floor(n)).padStart(2, "0")).join(":");
  const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="i-pause" d="M7 5h3v14H7zM14 5h3v14h-3z"/><path class="i-play" d="M8 5l11 7-11 7z"/></svg>';

  // Viewers with a free view and a Pro view (FREE-PRO-TABLE.md, 4 Dec: "Render / preview in Space free, Timeline Pro").
  // They open on the free view and move to the Pro one after a few seconds; the PRO mark sits only on the Pro part
  // (website review, 6 Dec: the badge came and went with no clear rule). Project timelines (After Effects, Premiere,
  // Resolve, Final Cut) open on the Pro view straight away: wait = 0 (owner, 6 Dec: "the timeline should already be
  // running"). segHtml draws the switch, twoModes runs it.
  const pm = '<span class="pro-badge">PRO</span>';
  const segHtml = (free, pro, cls = "") => `<span class="ae-seg ${cls}"><i class="on" data-m="free">${free}</i><i data-m="pro">${pro}${pm}</i></span>`;
  function twoModes(el, wait = 3600) {
    const mode = (pro) => {
      el.classList.toggle("sv-free", !pro);
      $$(".ae-seg i", el).forEach((i) => i.classList.toggle("on", (i.dataset.m === "pro") === pro));
    };
    mode(reduce || !wait);
    const later = reduce || !wait ? 0 : setTimeout(() => mode(true), wait);
    $$(".ae-seg i", el).forEach((i) => (i.onclick = () => { clearTimeout(later); mode(i.dataset.m === "pro"); }));
    return () => clearTimeout(later);
  }

  // A playhead that runs from 0 to 1 every `secs` (still at `rest` with reduced motion). Returns stop().
  function playhead(secs, rest, onP) {
    if (reduce) { onP(rest); return () => {}; }
    let raf = 0;
    const t0 = performance.now() - rest * secs * 1000;
    const tick = (now) => { onP(((now - t0) / 1000 / secs) % 1); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }
  // Library scripts (lottie-web, Rive) load once through main.js; a viewer that was left before they arrived does nothing.
  const lib = (src, gone, fn) => BF.loadScript(src).then(() => { if (!gone()) fn(); }).catch(() => {});

  // ---------------------------------------------------------------- the viewers
  const R = {
    // A real player: play / pause, frame steps, timecode, position, speed.
    video: {
      html: (f) => `<div class="sv-stage"><video src="${f.src}"${f.poster ? ` poster="${f.poster}"` : ""} muted loop playsinline preload="auto"></video></div>
        <div class="sv-ctrl"><button class="sv-play" aria-label="Play / pause">${PLAY}</button>
          <button data-step="-1" aria-label="Previous frame">‹</button><span class="sv-tc">00:00:00:00</span><button data-step="1" aria-label="Next frame">›</button>
          <input type="range" min="0" max="1000" value="0" aria-label="Position"><button class="sv-speed" aria-label="Speed">1×</button></div>`,
      start(el) {
        const v = $("video", el), bar = $("input", el), sp = $(".sv-speed", el);
        let raf = 0, held = false;
        const tick = () => {
          $(".sv-tc", el).textContent = tc(v.currentTime || 0);
          if (!held && v.duration) bar.value = Math.round((v.currentTime / v.duration) * 1000);
          el.classList.toggle("paused", v.paused);
          raf = requestAnimationFrame(tick);
        };
        tick();
        const still = () => (v.currentTime = v.duration * 0.3);
        if (reduce) v.readyState >= 1 ? still() : v.addEventListener("loadedmetadata", still, { once: true });
        else v.play().catch(() => {});
        $(".sv-play", el).onclick = () => (v.paused ? v.play().catch(() => {}) : v.pause());
        $$("[data-step]", el).forEach((b) => (b.onclick = () => { v.pause(); v.currentTime = Math.max(0, v.currentTime + b.dataset.step / 24); }));
        bar.oninput = () => { held = true; if (v.duration) v.currentTime = (bar.value / 1000) * v.duration; };
        bar.onchange = () => (held = false);
        sp.onclick = () => { const r = { 1: 2, 2: 0.5, 0.5: 1 }[v.playbackRate] || 1; v.playbackRate = r; sp.textContent = r + "×"; };
        return () => { cancelAnimationFrame(raf); v.pause(); v.removeAttribute("src"); v.load(); };
      },
    },

    // Camera RAW / HEIC: the picture big, the camera and exposure beside it, a histogram.
    raw: {
      html: (f) => {
        const pts = (k, ph) => Array.from({ length: 33 }, (_, i) => `${i * 5},${(60 - 52 * Math.pow(Math.sin((i / 32) * Math.PI), 1.6) * (0.55 + 0.45 * Math.sin(i * k + ph))).toFixed(1)}`).join(" ");
        return `<div class="sv-photo"><img src="${f.img}" alt=""></div>
        <aside class="sv-info"><p class="sv-badge">${/RAW/.test(f.kind) ? "RAW" : "HEIC"}</p>
          <svg class="sv-histo" viewBox="0 0 160 60" preserveAspectRatio="none" aria-hidden="true">
            <polygon points="0,60 ${pts(0.45, 0)} 160,60" fill="#ff4d4d"/><polygon points="0,60 ${pts(0.38, 1.4)} 160,60" fill="#3ddc84"/><polygon points="0,60 ${pts(0.5, 2.6)} 160,60" fill="#4d8dff"/></svg>
          <dl>${f.info.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl></aside>`;
      },
    },

    // Photoshop: the picture from its layers, with an eye per layer. On its own it plays a short show (owner, 5 Dec):
    // the layers come apart in 3D one after another and close up again, then the eyes switch layers off and back on.
    psd: {
      html: (f) => {
        const L = [["title", "Title", "T"], ["date", "Date", "T"], ["glow", "Glow", "◐"], ["photo", "Photo", "▣"], ["bg", "Background", "▢"]];
        return `<div class="sv-art"><div class="sv-poster"><div class="sv-l-bg"></div><div class="sv-l-photo" style="background-image:url('${f.img}')"></div><div class="sv-l-glow"></div>
          <div class="sv-l-title">SUMMER<br>REEL 26</div><div class="sv-l-date">12 · 07 · ROOFTOP</div></div></div>
        <aside class="sv-layers"><p>Layers</p>${L.map(([id, n, ic]) => `<button aria-pressed="true" data-l="${id}" ><span class="sv-eye" aria-hidden="true"></span><i aria-hidden="true">${ic}</i>${n}</button>`).join("")}</aside>`;
      },
      start(el) {
        const poster = $(".sv-poster", el), show = [], at = (ms, fn) => show.push(setTimeout(fn, ms));
        const btn = (id) => $(`[data-l="${id}"]`, el);
        const set = (id, on) => { btn(id).setAttribute("aria-pressed", on); $(".sv-l-" + id, el).classList.toggle("off", !on); };
        const calm = () => { show.forEach(clearTimeout); poster.classList.remove("x3d"); $$("[data-l]", el).forEach((b) => b.classList.remove("lift")); };
        $$("[data-l]", el).forEach((b) => (b.onclick = () => { calm(); set(b.dataset.l, b.getAttribute("aria-pressed") !== "true"); }));
        if (reduce) return calm;
        at(500, () => poster.classList.add("x3d"));
        ["bg", "photo", "glow", "date", "title"].forEach((id, i) => at(800 + i * 260, () => btn(id).classList.add("lift")));
        at(3500, () => { poster.classList.remove("x3d"); $$("[data-l]", el).forEach((b) => b.classList.remove("lift")); });
        at(4700, () => set("glow", false));
        at(5400, () => set("photo", false));
        at(6100, () => set("title", false));
        at(7100, () => ["photo", "glow", "title"].forEach((id) => set(id, true)));
        return calm;
      },
    },

    // Figma: the file's frames on its canvas.
    figma: {
      html: () => {
        const frame = (n, body) => `<figure><figcaption>${n}</figcaption><div class="sv-phone">${body}</div></figure>`;
        return `<aside class="sv-fig-side"><p>Pages</p><span class="on">Mobile</span><span>Components</span><p>Frames</p><span>Home</span><span>Player</span><span>Settings</span></aside>
        <div class="sv-fig">${frame("Home", '<b class="h"></b><i class="hero"></i><i class="row"></i><i class="row"></i><i class="row s"></i>')}
          ${frame("Player", '<i class="cover"></i><b class="h c"></b><i class="scrub"></i><span class="btns"><i></i><i class="big"></i><i></i></span>')}
          ${frame("Settings", '<b class="h"></b><i class="sw"></i><i class="sw"></i><i class="sw off"></i><i class="row s"></i>')}${segHtml("Picture", "Pages", "sv-mode")}</div>`;
      },
      start: (el) => twoModes(el, 2600),
    },

    // Affinity: the picture plus what the document holds.
    affinity: {
      html: () => `<div class="sv-aff-art"><span class="sv-logo" aria-hidden="true"><i></i><i></i><i></i></span><b>NORTH</b></div>
        <aside class="sv-info"><p class="sv-badge">Affinity</p><dl>
          <dt>App</dt><dd>Affinity Designer 2.5</dd><dt>Author</dt><dd>Studio North</dd><dt>Colour</dt><dd>sRGB IEC61966-2.1</dd>
          <dt>Fonts</dt><dd>Inter, Recoleta</dd><dt>Layers</dt><dd>14</dd><dt>Linked</dt><dd>2 found · <em>1 missing</em></dd></dl></aside>`,
    },

    // PDF: pages down the side, one page big.
    pdf: {
      pages: ["Our story", "Colour", "Type", "Photography"],
      html(f) {
        return `<aside class="sv-pages">${this.pages.map((p, i) => `<button data-p="${i}" aria-label="Page ${i + 1}"><i></i><i></i><i></i><span>${i + 1}</span></button>`).join("")}</aside>
        <div class="sv-paper"><div class="sv-page"><small>BRAND BOOK</small><h4></h4><div class="sv-pimg" style="background-image:url('${f.img}')"></div><i></i><i></i><i class="s"></i><i></i></div></div>
        <span class="sv-pgno"></span>`;
      },
      start(el) {
        const show = (i) => {
          $$("[data-p]", el).forEach((b) => b.setAttribute("aria-current", +b.dataset.p === i));
          $("h4", el).textContent = R.pdf.pages[i];
          $(".sv-pimg", el).style.filter = `hue-rotate(${i * 70}deg)`;
          $(".sv-pgno", el).textContent = `Page ${i + 1} of 24`;
        };
        $$("[data-p]", el).forEach((b) => (b.onclick = () => show(+b.dataset.p)));
        show(1);
      },
    },

    // Lottie: the 0.320 player (play / pause, scrub with frame, speed, background).
    lottie: {
      html: () => `<div class="sv-stage sv-checker"><div class="sv-anim"></div></div>
        <div class="sv-ctrl"><button class="sv-play" aria-label="Play / pause">${PLAY}</button>
          <input type="range" min="0" max="100" value="0" aria-label="Frame"><span class="sv-tc">0 / 0</span>
          <button class="sv-speed" aria-label="Speed">1×</button><button class="sv-bgb" aria-label="Background">▦</button></div>`,
      start(el, f) {
        let anim = null, gone = false, held = false;
        const sync = () => el.classList.toggle("paused", !anim || anim.isPaused);
        const bar = $("input", el), stage = $(".sv-stage", el), BGS = ["sv-checker", "sv-darkbg", "sv-lightbg"];
        lib(BF.LOTTIE, () => gone, () => {
          anim = window.lottie.loadAnimation({ container: $(".sv-anim", el), renderer: "svg", loop: true, autoplay: !reduce, path: f.src });
          anim.addEventListener("DOMLoaded", () => { bar.max = Math.round(anim.totalFrames - 1); if (reduce) anim.goToAndStop(20, true); });
          anim.addEventListener("enterFrame", () => {
            sync();
            if (!held) bar.value = Math.round(anim.currentFrame);
            $(".sv-tc", el).textContent = `${Math.round(anim.currentFrame)} / ${Math.round(anim.totalFrames)}`;
          });
          sync();
          $(".sv-play", el).onclick = () => { anim.isPaused ? anim.play() : anim.pause(); sync(); };
          bar.oninput = () => { held = true; anim.goToAndStop(+bar.value, true); sync(); };
          bar.onchange = () => (held = false);
          const sp = $(".sv-speed", el);
          sp.onclick = () => { const r = { 1: 2, 2: 4, 4: 0.25, 0.25: 0.5, 0.5: 1 }[anim.playSpeed] || 1; anim.setSpeed(r); sp.textContent = r + "×"; };
        });
        $(".sv-bgb", el).onclick = () => { const i = BGS.findIndex((c) => stage.classList.contains(c)); stage.classList.replace(BGS[i], BGS[(i + 1) % 3]); };
        return () => { gone = true; anim?.destroy(); };
      },
    },

    // Rive: plays its state machine and answers the mouse.
    rive: {
      html: () => `<div class="sv-stage sv-rive"><canvas></canvas></div><div class="sv-ctrl sv-note"><span>State machine: <b class="sv-sm">…</b></span><span>Move and click on it</span></div>`,
      start(el, f) {
        let r = null, gone = false;
        const canvas = $("canvas", el), stage = $(".sv-stage", el);
        // the canvas takes the artboard's shape, so what the file draws outside its artboard (the sample's Lorem panel)
        // is cut off and the stage's own dark shows around it (owner, 6 Dec)
        let ar = 0;
        const fit = () => {
          const b = stage.getBoundingClientRect();
          const w = ar ? Math.min(b.width, b.height * ar) : b.width, h = ar ? w / ar : b.height;
          canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
          canvas.width = w * devicePixelRatio; canvas.height = h * devicePixelRatio; r?.resizeDrawingSurfaceToCanvas();
        };
        fit();
        const ro = new ResizeObserver(fit);
        ro.observe(stage);
        lib(BF.RIVE, () => gone, () => {
          const Rv = window.rive;
          r = new Rv.Rive({
            src: f.src, canvas, autoplay: false,
            layout: new Rv.Layout({ fit: Rv.Fit.Contain, alignment: Rv.Alignment.Center }),
            onLoad: () => {
              const sm = r.stateMachineNames || [];
              $(".sv-sm", el).textContent = sm[0] || "none";
              if (sm.length) r.play(sm[0]); else r.play();
              if (reduce) setTimeout(() => r?.pause(), 600);
              const a = r.bounds;
              if (a && a.maxX > a.minX && a.maxY > a.minY) ar = (a.maxX - a.minX) / (a.maxY - a.minY);
              fit();
            },
          });
        });
        return () => { gone = true; ro.disconnect(); r?.cleanup(); };
      },
    },

    // 3D: Product_Spin.glb, the bottle of its thumbnail, turned by dragging (owner, 6 Dec: the CSS box showed gaps at its
    // edges as it turned). A lathe mesh drawn on a canvas, far faces first, each face filled and stroked in its own colour
    // so no seam shows; light from the upper left with a shine on the glass and the gold.
    model: {
      html: () => `<div class="sv-3d" role="img" aria-label="3D model, drag to turn"><canvas></canvas></div>
        <div class="sv-ctrl sv-note"><span>Drag to turn</span><span>12,480 triangles · 3 materials · 1 animation</span></div>`,
      start(el) {
        const box = $(".sv-3d", el), cv = $("canvas", box), g = cv.getContext("2d");
        // the bottle's outline from the bottom up: [radius, height, material]; corners rounded with a few steps
        const prof = [], arc = (cx, cy, r, a0, a1, m, n = 6) => { for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n; prof.push([cx + r * Math.cos(t), cy + r * Math.sin(t), m]); } };
        prof.push([0, 0, 0]);
        arc(0.95, 0.25, 0.25, -Math.PI / 2, 0, 0);          // bottom edge
        arc(0.85, 2.0, 0.35, 0, Math.PI / 2, 0, 8);         // shoulder
        prof.push([0.66, 2.35, 0], [0.66, 2.35, 1], [0.66, 2.5, 1], [0.5, 2.5, 2]);   // collar
        arc(0.42, 3.12, 0.08, 0, Math.PI / 2, 2, 3);        // cap
        prof.push([0, 3.2, 2]);
        const MAT = [[60, 182, 192, 0.55, 60], [217, 168, 74, 0.7, 30], [196, 150, 62, 0.8, 40]];   // rgb, shine, sharpness
        const N = 72, faces = [];
        for (let i = 0; i < prof.length - 1; i++) {
          const [r0, y0, m0] = prof[i], [r1, y1, m1] = prof[i + 1];
          if (r0 === r1 && y0 === y1) continue;
          const dy = y1 - y0, dr = r1 - r0, len = Math.hypot(dr, dy) || 1;
          for (let j = 0; j < N; j++) {
            const a0 = (j / N) * Math.PI * 2, a1 = ((j + 1) / N) * Math.PI * 2, am = (a0 + a1) / 2;
            const P = (r, y, a) => [r * Math.cos(a), y, r * Math.sin(a)];
            faces.push({ v: [P(r0, y0, a0), P(r0, y0, a1), P(r1, y1, a1), P(r1, y1, a0)], n: [dy / len * Math.cos(am), -dr / len, dy / len * Math.sin(am)], m: Math.max(m0, m1) });
          }
        }
        const L = (() => { const v = [-0.5, 0.6, 0.65], k = Math.hypot(...v); return v.map((x) => x / k); })();
        let a = -30, t = -14, drag = null, raf = 0, W = 0, H = 0;
        const fit = () => { const d = Math.min(devicePixelRatio || 1, 2); W = cv.width = Math.round(box.clientWidth * d); H = cv.height = Math.round(box.clientHeight * d); };
        function draw() {
          const ya = a * Math.PI / 180, pa = t * Math.PI / 180, cy = Math.cos(ya), sy = Math.sin(ya), cp = Math.cos(pa), sp = Math.sin(pa);
          const rot = ([x, y, z]) => { const x1 = x * cy - z * sy, z1 = x * sy + z * cy; return [x1, y * cp - z1 * sp, y * sp + z1 * cp]; };
          const S = H * 0.17, D = 9, ox = W / 2, oy = H * 0.52;
          const proj = ([x, y, z]) => { const k = D / (D - z); return [ox + x * S * k, oy - (y - 1.6) * S * k]; };
          g.clearRect(0, 0, W, H);
          // shadow on the floor
          const fl = proj(rot([0, 0, 0]));
          const sh = g.createRadialGradient(fl[0], fl[1], 0, fl[0], fl[1], S * 1.6);
          sh.addColorStop(0, "rgba(0,0,0,.28)"); sh.addColorStop(1, "rgba(0,0,0,0)");
          g.save(); g.translate(fl[0], fl[1]); g.scale(1, 0.18); g.translate(-fl[0], -fl[1]); g.fillStyle = sh; g.fillRect(fl[0] - S * 2, fl[1] - S * 2, S * 4, S * 4); g.restore();
          const list = [];
          for (const f of faces) {
            const n = rot(f.n);
            if (n[2] <= 0) continue;   // facing away
            const v = f.v.map(rot);
            list.push([v.reduce((s, p) => s + p[2], 0) / 4, v, n, f.m]);
          }
          list.sort((p, q) => p[0] - q[0]);
          g.lineJoin = "round"; g.lineWidth = Math.max(1, H / 500);
          for (const [, v, n, m] of list) {
            const [r, gg, b, shine, sharp] = MAT[m];
            const dif = Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]);
            const hx = L[0], hy = L[1], hz = L[2] + 1, hk = Math.hypot(hx, hy, hz);
            const spec = shine * Math.pow(Math.max(0, (n[0] * hx + n[1] * hy + n[2] * hz) / hk), sharp);
            const rim = 0.25 * Math.pow(1 - n[2], 3);
            const k = 0.38 + 0.72 * dif;
            const c = (x) => Math.min(255, Math.round(x * k + 255 * (spec + rim)));
            const col = `rgb(${c(r)},${c(gg)},${c(b)})`;
            g.fillStyle = g.strokeStyle = col;
            g.beginPath();
            v.forEach((p, i) => { const [x, y] = proj(p); i ? g.lineTo(x, y) : g.moveTo(x, y); });
            g.closePath(); g.fill(); g.stroke();
          }
          // the axes, bottom right, turning with the model
          const ax = W - H * 0.12, ay = H * 0.86, al = H * 0.06;
          g.lineWidth = Math.max(2, H / 180); g.lineCap = "round";
          [[[1, 0, 0], "#e5484d"], [[0, 1, 0], "#30a46c"], [[0, 0, 1], "#3e63dd"]].forEach(([d, col]) => {
            const [x, y] = rot(d); g.strokeStyle = col; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax + x * al, ay - y * al); g.stroke();
          });
        }
        const spin = () => { if (!drag) a += 0.35; draw(); raf = requestAnimationFrame(spin); };
        const ro = new ResizeObserver(() => { fit(); draw(); });
        ro.observe(box); fit();
        if (reduce) draw(); else spin();
        box.onpointerdown = (e) => { drag = { x: e.clientX, y: e.clientY, a, t }; box.setPointerCapture(e.pointerId); };
        box.onpointermove = (e) => { if (!drag) return; a = drag.a - (e.clientX - drag.x) * 0.5; t = Math.max(-45, Math.min(45, drag.t + (e.clientY - drag.y) * 0.4)); draw(); };
        box.onpointerup = box.onpointercancel = () => (drag = null);
        return () => { cancelAnimationFrame(raf); ro.disconnect(); };
      },
    },

    // After Effects: drawn after the app's own viewer in Timeline mode (owner, 5 Dec: closer to the real thing), from a
    // capture of Golden_Hour_Opener.aep: compositions (Nesting) down the side, comp facts with Render / Timeline, the frame
    // sketch with its note and transport, then the layers with AE's columns (#, switches, name, mode, parent) and bars.
    aep: {
      // [label colour, icon, name, mode, sound, start %, end %, keyframes %] over the 12 s comp
      layers: [
        ["#b4383c", "▢", "Camera Rig", "Normal", 0, 0, 100, []],
        ["#a08a6c", "▣", "End Card", "Normal", 1, 79, 100, []],
        ["#b4383c", "T", "GOLDEN HOUR", "Normal", 0, 8.3, 83.3, [8.3, 16.7, 75, 83.3]],
        ["#a08a6c", "▣", "Lower Third", "Normal", 1, 25, 75, []],
        ["#b4383c", "■", "Light Leak 04", "Add", 0, 16.7, 66.7, [16.7, 33.3, 58.3]],
        ["#8fc4c0", "▶", "Sunset_Beach_4K.mov", "Screen", 1, 0, 41.7, []],
        ["#a08a6c", "▣", "Sky Plate", "Normal", 1, 0, 100, []],
      ],
      html() {
        const rows = this.layers.map(([c, ic, n, mode, snd, st, en, k], i) => `<div class="sv-row ae-row" style="--l:${c}"><span><x class="tw">▸</x><s></s><em>${i + 1}</em><q><span class="sv-eye"></span>${snd ? '<span class="ae-spk"></span>' : ""}</q><x>${ic}</x><small>${n}</small><small>${mode}</small><small>None</small></span>`
          + `<div><i style="left:${st}%;width:${en - st}%"></i>${k.map((x) => `<u style="left:${x}%"></u>`).join("")}</div></div>`).join("");
        return `<aside class="ae-side"><div class="ae-filter">Filter Compositions</div><div class="ae-tabs"><span class="on">Nesting</span><span>Folders</span></div>
          <div class="ae-comp main">Main Comp<em>Main</em></div><div class="ae-comp">End Card</div><div class="ae-comp">Lower Third</div><div class="ae-comp">Sky Plate</div></aside>
        <div class="ae-main"><div class="ae-top"><b>Main Comp</b><span><b>1920 × 1080</b> · 30 fps · 360 frames · 12.00 s · 7 layers</span>${segHtml("Render", "Timeline")}</div>
          <div class="sv-frame sv-ae-frame"><div class="ae-sk"><i class="plate"></i><i class="leak"></i><span class="title">GOLDEN HOUR</span><span class="lt">COASTLINE 00:12</span></div></div>
          <div class="ae-ctl"><p>Sketch from the project file: most effects and expressions aren't drawn. Render Preview shows the real frame.</p>
            <span class="ae-tr"><b class="play"></b><b><i class="ae-spk"></i></b><i class="vs"></i><b>Outlines</b><b>−</b><b>26%</b><b>+</b><b>Fit</b></span></div>
          <div class="sv-tl ae"><div class="ae-head"><span><b class="sv-tc">0:00:00:00</b><small>0 · 30 fps</small></span><div class="ae-ruler">${[0, 2, 4, 6, 8, 10].map((t) => `<b style="left:${t / 12 * 100}%">${t}s</b>`).join("")}</div></div>
            <div class="ae-cols"><span>#</span><span>Switches</span><span>Layer Name</span><span>Mode</span><span>Parent</span></div>${rows}<b class="sv-ph"></b></div></div>`;
      },
      start(el) {
        // opens on Timeline (Pro); Render (free) is a click away
        const later = twoModes(el, 0);
        const sk = $(".ae-sk", el), ph = $(".sv-ph", el), out = $(".sv-tc", el), fr = $(".ae-head small", el);
        const keys = $$(".ae-row u", el).map((u) => [u, parseFloat(u.style.left)]);
        const ramp = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a)));
        // 12 s of comp in 9 s, so the whole opener plays while the file is on screen
        const end = playhead(9, 0.25, (p) => {
          const t = p * 100, f = Math.floor(p * 360);
          ph.style.left = `calc(var(--name-w) + (100% - var(--name-w)) * ${p})`;
          out.textContent = `0:00:${String(Math.floor(f / 30)).padStart(2, "0")}:${String(f % 30).padStart(2, "0")}`;
          fr.textContent = `${f} · 30 fps`;
          sk.style.setProperty("--p", p);
          sk.style.setProperty("--t", ramp(t, 8.3, 16.7) * (1 - ramp(t, 75, 83.3)));
          sk.style.setProperty("--track", 5.5 - 3 * ramp(t, 8.3, 16.7));
          sk.style.setProperty("--leak", t < 16.7 || t > 66.7 ? 0 : 0.35 + 0.65 * Math.sin((t - 16.7) / 50 * Math.PI));
          sk.style.setProperty("--lt", ramp(t, 25, 31) * (1 - ramp(t, 70, 75)));
          keys.forEach(([u, x]) => u.classList.toggle("hit", t >= x && t < x + 3));
        });
        return () => { later(); end(); };
      },
    },

    // Premiere / Resolve / Final Cut: media, the frame at the playhead, the timeline.
    timeline: {
      // each project cuts its own three real clips (owner, 6 Dec: Premiere, Resolve and Final Cut showed the same
      // drawn sunset, so the arrows looked like they did nothing; then: "the clips should play"). media = [bin name,
      // still, clip]: the clip under the playhead plays in the frame; a still (no clip) pushes in slowly instead.
      apps: {
        premiere: { label: "Premiere Pro", tracks: ["V2", "V1", "A1", "A2"], media: ["dog", "lookbook", "sunset"] },
        resolve: { label: "DaVinci Resolve", tracks: ["V2", "V1", "A1", "A2"], media: ["sneaker", "drone", "waves"] },
        fcp: { label: "Final Cut Pro", tracks: ["Titles", "Storyline", "Music", "Sound"], media: ["lake", "peaks", "cliffs"] },
      },
      media: {
        lookbook: ["Red_Dress.mov", "frame-lookbook.webp", "lookbook.mp4"], dog: ["Dog_Beach.mov", "frame-dog.webp", "dog.mp4"],
        sunset: ["Sunset_Bay.mov", "sunset-poster.webp", "sunset.mp4"], sneaker: ["Sneaker_Walk.mov", "frame-sneaker.webp", "sneaker.mp4"],
        drone: ["Drone_Coast.mov", "frame-drone.webp", "drone.mp4"], waves: ["Open_Water.mov", "waves-poster.webp", "waves.webm"],
        lake: ["Lake_Dawn.mov", "frame-lake.webp", "lake.mp4"], peaks: ["Snow_Pass.mov", "frame-peaks.webp", "peaks.mp4"], cliffs: ["Cliffs_Sunset.mov", "frame-cliffs.webp", "cliffs.mp4"],
      },
      // [track, start %, width %, what]: a number is one of the project's three clips
      clips: [
        [1, 0, 34, 0], [1, 34, 30, 1], [1, 64, 36, 2],
        [0, 22, 20, "title"], [0, 70, 18, "title"], [2, 0, 100, "audio"], [3, 30, 26, "audio"], [3, 66, 16, "audio"],
      ],
      html(f) {
        const A = this.apps[f.app], th = (m) => `assets/demo/real/th-${m}.webp`, real = (x) => `assets/demo/real/${x}`;
        const clip = (m) => { const [, still, v] = this.media[m];
          return v ? `<video class="sv-clip" src="${real(v)}" poster="${real(still)}" muted loop playsinline preload="auto"></video>` : `<img class="sv-clip sv-kb" src="${real(still)}" alt="">`; };
        return `<aside class="sv-bin"><p>Media</p>${A.media.map((m) => `<span><i style="background-image:url('${th(m)}')"></i>${this.media[m][0]}</span>`).join("")}<span><i class="aud"></i>Music.wav</span></aside>
        <div class="sv-frame">${A.media.map(clip).join("")}<span class="sv-tag">${A.label}</span>${segHtml("Render", "Timeline", "sv-mode")}</div>
        <div class="sv-tl sv-nle">${A.tracks.map((tn, ti) => `<div class="sv-row"><span>${tn}</span><div>${this.clips.filter((c) => c[0] === ti).map(([, s, w, k]) =>
          typeof k === "number" ? `<i class="c-vid" style="left:${s}%;width:${w}%;background-image:url('${th(A.media[k])}')"></i>`
            : `<i class="c-${k}" style="left:${s}%;width:${w}%">${k === "title" ? "Title" : ""}</i>`).join("")}</div></div>`).join("")}
          <b class="sv-ph"></b><span class="sv-tc">00:00:00:00</span></div>`;
      },
      start(el, f) {
        const clips = $$(".sv-clip", el), ph = $(".sv-ph", el), out = $(".sv-tc", el);
        el.classList.add("sv-app-" + f.app);
        const later = twoModes(el, 0);
        let cur = -1;
        const end = playhead(12, 0.2, (p) => {
          ph.style.left = `calc(var(--name-w) + (100% - var(--name-w)) * ${p})`;
          const c = this.clips.find(([tr, s, w]) => tr === 1 && p * 100 >= s && p * 100 < s + w);
          const want = c ? c[3] : 0;
          if (want !== cur) {
            cur = want;
            clips.forEach((x, n) => {
              x.classList.toggle("on", n === want);
              if (x.tagName !== "VIDEO") return;
              if (n !== want) x.pause();
              else if (!reduce) { x.currentTime = 0; x.play().catch(() => {}); }
            });
          }
          out.textContent = tc(p * 24);
        });
        return () => { later(); end(); clips.forEach((x) => x.pause?.()); };
      },
    },

    // Motion Graphics Template: preview, Play / Open in After Effects Viewer, its editable fields.
    mogrt: {
      html: (f) => `<div class="sv-frame sv-tpl-prev"><img src="${f.img}" alt=""><div class="sv-lt"><i></i><b>Jane Doe</b><small>Director</small></div></div>
        <aside class="sv-card"><b>Title_Pack.mogrt</b><small>After Effects · 1920×1080 · 0:10</small>
          <div class="sv-btns"><button class="sv-tplay">▶ Play</button><button>Open in After Effects Viewer${pm}</button></div>
          <dl><dt>Name</dt><dd><span class="sv-field">Jane Doe</span></dd><dt>Title</dt><dd><span class="sv-field">Director</span></dd>
          <dt>Accent</dt><dd><span class="sv-sw"></span>#FF7A1A</dd><dt>Logo</dt><dd>☑ On</dd></dl></aside>`,
      start(el) {
        const lt = $(".sv-lt", el);
        const play = () => { lt.classList.remove("go"); void lt.offsetWidth; lt.classList.add("go"); };
        $(".sv-tplay", el).onclick = play;
        if (!reduce) play();
      },
    },

    // Resolve .drfx: the pack's templates, a still drawn from the Text+ layers, the Inspector controls.
    drfx: {
      items: [["Titles", "Glitch Title", "GLITCH"], ["Titles", "Neon Title", "NEON"], ["Effects", "RGB Split", "SPLIT"], ["Transitions", "Slide Glitch", "SLIDE"]],
      html() {
        let last = "";
        return `<aside class="sv-pack">${this.items.map(([g, n], i) => `${g !== last ? `<p>${(last = g)}</p>` : ""}<button data-t="${i}">${n}</button>`).join("")}</aside>
        <div class="sv-frame sv-still"><b></b><span class="sv-tag">Text+ still</span></div>
        <aside class="sv-insp"><p>Inspector</p><label>Text<span class="sv-field sv-tx"></span></label><label>Font<span class="sv-field">Montserrat Black</span></label>
          <label>Size<span class="sv-slider"><i style="width:62%"></i></span></label><label>Glitch<span class="sv-slider"><i style="width:35%"></i></span></label>
          <label>Colour<span class="sv-sw"></span></label></aside>`;
      },
      start(el) {
        const show = (i) => {
          const [, , word] = R.drfx.items[i];
          $$("[data-t]", el).forEach((b) => b.setAttribute("aria-current", +b.dataset.t === i));
          $(".sv-still b", el).textContent = word;
          $(".sv-still", el).dataset.look = i;
          $(".sv-tx", el).textContent = word;
        };
        $$("[data-t]", el).forEach((b) => (b.onclick = () => show(+b.dataset.t)));
        show(0);
      },
    },

    // Code: the code card, with its theme and background (Docs ▸ Code). Each file's text, language and look.
    code: {
      files: {
        "export_frames.py": { lang: "Python", look: "Theme: Auto · Background: Sunset", bg: "", src: `import subprocess
from pathlib import Path

FPS = 24

def export_frames(src: Path, every: int = 12) -> int:
    """Save one still every few frames, next to the clip."""
    out = src.with_suffix("")
    out.mkdir(exist_ok=True)
    # one picture every \`every\` frames
    cmd = ["ffmpeg", "-i", str(src),
           "-vf", f"fps={FPS / every}",
           str(out / "%04d.png")]
    subprocess.run(cmd, check=True)
    return len(list(out.glob("*.png")))

if __name__ == "__main__":
    print(export_frames(Path("Promo_v3.mov")), "stills")` },
        "Make_Lower_Thirds.jsx": { lang: "After Effects script", look: "Theme: Dracula · Background: Mesh", bg: "sv-bg-mesh", src: `// One lower third per line of names.csv: name, in point (s)
var comp = app.project.activeItem;
var file = File.openDialog("Pick names.csv");

if (comp && file && file.open("r")) {
    app.beginUndoGroup("Lower Thirds");
    var y = comp.height - 140;
    while (!file.eof) {
        var parts = file.readln().split(",");
        var layer = comp.layers.addText(parts[0]);
        layer.name = "LT " + parts[0];
        layer.property("Position").setValue([120, y]);
        layer.inPoint = parseFloat(parts[1]) || 0;
    }
    file.close();
    app.endUndoGroup();
}` },
      },
      // a light highlighter: comments, strings, numbers, keywords, function names
      hl(line) {
        const KW = /^(import|from|def|return|if|for|in|not|True|None|var|while|function|new|null)$/;
        return esc(line).replace(/("""[^"]*"""|f?"[^"]*"|#.*$|\/\/.*$|\b\d+\b|\b[A-Za-z_]\w*\b(?=\()|\b(?:import|from|def|return|if|for|in|not|True|None|var|while|function|new|null)\b)/g, (m) =>
          `<span class="${/^(#|\/\/)/.test(m) ? "cm" : /^f?"/.test(m) ? "st" : /^\d/.test(m) ? "nu" : KW.test(m) ? "kw" : "fn"}">${m}</span>`);
      },
      html(f) {
        const c = this.files[f.name];
        return `<div class="sv-codebg ${c.bg}"><div class="sv-codecard"><div class="sv-cchrome"><i></i><i></i><i></i><span>${f.name}</span><em>${c.lang}</em></div>
          <ol>${c.src.split("\n").map((l) => `<li>${this.hl(l) || " "}</li>`).join("")}</ol></div></div>
          <div class="sv-ctrl sv-note"><span>${c.look}</span><span class="sv-btns"><button class="sv-copy">Copy</button><button>Copy Image${pm}</button></span></div>`;
      },
      start(el, f) {
        const b = $(".sv-copy", el);
        b.onclick = () => navigator.clipboard?.writeText(this.files[f.name].src).then(() => { b.textContent = "Copied"; setTimeout(() => (b.textContent = "Copy"), 1400); }, () => {});
      },
    },

    // A Lottie .json: the animation and its data on the code card, side by side (owner, 6 Dec: "show them side by side";
    // in the app View JSON shows the same card, one at a time, Docs ▸ 3D, Lottie and Rive). The JSON lines are read
    // from the file itself, formatted like the code card does it, nested blocks folded.
    lottiejson: {
      html: (f) => `<div class="sv-lj"><div class="sv-stage sv-checker"><div class="sv-anim"></div></div>
        <div class="sv-codebg sv-bg-mint"><div class="sv-codecard"><div class="sv-cchrome"><i></i><i></i><i></i><span>${f.name}</span><em>JSON</em></div><ol></ol></div></div></div>
        <div class="sv-ctrl sv-note"><span><b>Animation</b> · View JSON</span><span>640 × 360 · 30 fps · 90 frames · Lottie 5.7.4</span></div>`,
      start(el, f) {
        let anim = null, gone = false;
        lib(BF.LOTTIE, () => gone, () => {
          anim = window.lottie.loadAnimation({ container: $(".sv-anim", el), renderer: "svg", loop: true, autoplay: !reduce, path: f.src });
        });
        const k = (s) => `<span class="fn">"${s}"</span>`, v = (x) => typeof x === "string" ? `<span class="st">"${esc(x)}"</span>` : `<span class="nu">${x}</span>`;
        const fold = (o) => `<span class="cm">${Array.isArray(o) ? `[ ${o.length} ]` : `{ ${Object.keys(o).length} }`}</span>`;
        fetch(f.src).then((r) => r.json()).then((d) => {
          if (gone) return;
          const lines = ["{"];
          for (const [key, x] of Object.entries(d)) {
            if (key !== "layers") { lines.push(`  ${k(key)}: ${x && typeof x === "object" ? (x.length ? fold(x) : "[]") : v(x)},`); continue; }
            lines.push(`  ${k("layers")}: [`);
            d.layers.forEach((l, i) => lines.push(`    <span class="cm">▸</span> { ${k("nm")}: ${v(l.nm)}, ${k("ks")}: ${fold(l.ks)}, ${k("shapes")}: ${fold(l.shapes)} }${i < d.layers.length - 1 ? "," : ""}`));
            lines.push("  ]");
          }
          lines.push("}");
          $(".sv-codecard ol", el).innerHTML = lines.map((l) => `<li>${l}</li>`).join("");
        }).catch(() => {});
        return () => { gone = true; anim?.destroy(); };
      },
    },
  };

  // ---------------------------------------------------------------- the window and the run through the files
  const dark = root.hasAttribute("data-dark");
  root.innerHTML = `
    <div class="sp-tabs" role="tablist">${D.groups.map((g) => `<button role="tab" id="sp-tab-${g.id}" data-g="${g.id}" aria-controls="sp-win"><span aria-hidden="true">${g.icon}</span><b data-k="space.${g.id}"></b></button>`).join("")}</div>
    <p class="sp-sr" id="sp-how" data-k="space.window"></p>
    <div class="vd sv${dark ? " vd-dark" : ""}" id="sp-win" role="tabpanel" tabindex="0" aria-describedby="sp-how">
      <div class="vd-chrome"><i></i><i></i><i></i><span class="vd-title sv-name"></span><span class="sv-kind"></span></div>
      <div class="sv-view"></div>
      <div class="sv-run"><button class="sv-key" type="button"><kbd aria-hidden="true">Space</kbd><span data-k="space.key"></span></button>
        <span class="sv-nav"><button class="sv-prev" data-k-label="space.prev">‹</button><span class="sv-count" aria-live="off"></span><button class="sv-next" data-k-label="space.next">›</button></span>
        <span class="sv-dots" aria-hidden="true">${files.map((f, i) => `<i data-i="${i}" title="${f.name}"></i>`).join("")}</span><span class="sv-hint" data-k="space.try"></span></div>
    </div>
    <div class="sp-cap"><p class="sp-desc"></p></div>`;

  const win = $("#sp-win"), view = $(".sv-view"), count = $(".sv-count");
  // the Space key in the window's bottom bar: it goes down each time the window moves to the next file
  const key = $(".sv-key");
  let at = 0, stop = null, auto = null, user = false, onScreen = false;

  function texts() {
    $$("[data-k]").forEach((el) => (el.textContent = BF.t(el.dataset.k)));
    $$("[data-k-label]").forEach((el) => el.setAttribute("aria-label", BF.t(el.dataset.kLabel)));
    $(".sp-tabs").setAttribute("aria-label", BF.t("space.kinds"));
    const g = files[at].g;
    // only the kind's one line under the window: the format list and the Pro note read as clutter (owner, 6 Dec);
    // what is Pro shows on the Pro switch or button inside the window
    $(".sp-desc").textContent = BF.t(`space.${g}.d`);
  }

  // Draw the current file's viewer afresh (started only while on screen).
  function render() {
    stop?.();
    stop = null;
    const f = files[at];
    view.className = `sv-view sv-${f.view}`;
    view.innerHTML = R[f.view].html(f);
    if (onScreen) stop = R[f.view].start?.call(R[f.view], view, f) || null;
  }

  function go(i) {
    // keep keyboard focus in the window when the control that had it is about to be replaced
    const inside = view.contains(document.activeElement);
    at = (i + N) % N;
    const f = files[at];
    $(".sv-name").textContent = f.name;
    $(".sv-kind").textContent = f.kind;
    count.textContent = `${at + 1} / ${N}`;
    render();
    if (inside) win.focus({ preventScroll: true });
    $$("[role=tab]").forEach((b) => {
      const on = b.dataset.g === f.g;
      b.setAttribute("aria-selected", on);
      b.tabIndex = on ? 0 : -1;
    });
    win.setAttribute("aria-labelledby", `sp-tab-${f.g}`);
    $$(".sv-dots i").forEach((d, k) => d.classList.toggle("on", k === at));
    texts();
  }

  // Anything the visitor does stops the automatic run and lets the count speak to screen readers.
  function took() {
    if (user) return;
    user = true;
    clearTimeout(auto);
    auto = null;
    count.setAttribute("aria-live", "polite");
  }
  function press() {
    if (reduce) return;
    key.classList.remove("down");
    void key.offsetWidth;
    key.classList.add("down");
  }
  const step = (d) => { press(); go(at + d); };

  root.addEventListener("pointerdown", took);
  root.addEventListener("keydown", took);
  root.addEventListener("focusin", took);
  // left alone for a while, it runs by itself again
  BF.idle(root, () => { user = false; count.setAttribute("aria-live", "off"); startAuto(); });
  $(".sv-prev").onclick = () => step(-1);
  $(".sv-next").onclick = () => step(1);
  $$(".sv-dots i").forEach((d) => (d.onclick = () => go(+d.dataset.i)));
  key.onclick = () => step(1);
  // Touch: swipe across the viewer for the next / previous file
  let sx = null, sy = 0;
  view.addEventListener("pointerdown", (e) => { if (e.pointerType === "touch") { sx = e.clientX; sy = e.clientY; } });
  view.addEventListener("pointerup", (e) => {
    if (sx == null) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    sx = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
  });
  view.addEventListener("pointercancel", () => { sx = null; });

  // Tabs: click, or arrows / Home / End when a tab has focus (it opens that kind's first file).
  const tabs = $$("[role=tab]");
  const first = (g) => files.findIndex((f) => f.g === g);
  tabs.forEach((b, i) => {
    b.onclick = () => { if (files[at].g !== b.dataset.g) go(first(b.dataset.g)); };
    b.onkeydown = (e) => {
      const j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (j == null) return;
      e.preventDefault();
      const t = tabs[(j + tabs.length) % tabs.length];
      go(first(t.dataset.g));
      t.focus();
    };
  });

  // In the window (not on one of its own buttons or sliders): Space / → / Page Down next, ← / Page Up previous.
  win.addEventListener("keydown", (e) => {
    const own = e.target !== win && !e.target.closest(".sv-run") && e.target.closest("button, input, summary, canvas");
    const d = { " ": 1, ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key];
    if (!d || e.metaKey || e.ctrlKey || e.altKey || (own && (e.target.matches("input") || !/Page/.test(e.key)))) return;
    if (e.key === " " && e.target.closest(".sv-run button")) return;   // Space presses the focused ‹ › button
    e.preventDefault();
    step(d);
  });

  // Run through the files by itself while on screen, until the visitor takes over. Off screen, viewers stop.
  const wake = () => { if (!stop && onScreen) stop = R[files[at].view].start?.call(R[files[at].view], view, files[at]) || null; };
  const startAuto = () => {
    if (!user && !reduce && !auto && onScreen && !document.hidden) auto = setTimeout(() => { auto = null; step(1); startAuto(); }, files[at].dwell || 5200);
  };
  const stopAuto = () => { clearTimeout(auto); auto = null; };
  document.addEventListener("visibilitychange", () => (document.hidden ? stopAuto() : startAuto()));
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      if (onScreen) {
        wake();
        startAuto();
      } else {
        stopAuto();
        render();   // fresh viewer, started again when it comes back
      }
    }, { threshold: 0.3 }).observe(win);
  } else onScreen = true;

  document.addEventListener("langchange", texts);
  go(0);
})();
