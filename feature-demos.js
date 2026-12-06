// Coded demos for the feature spotlights (no screenshots): player + transcript with AI Review,
// folder backgrounds (⌘J), and spoken Advanced Search. Each looks for its data-* box and skips if absent.
// Texts come from content.js through window.BF (set by main.js); they re-render when the language changes.
(() => {
  const S = window.SITE;
  const BF = window.BF;
  const $ = (sel, root) => root.querySelector(sel);
  const $$ = (sel, root) => [...root.querySelectorAll(sel)];
  // Reduced motion: the tours that run by themselves stay still (the demos still answer clicks)
  const STILL = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const thumbStyle = (f) => (f.thumb ? `background-image:url('${f.thumb}')` : `--h:${f.hue}`);
  const chrome = (title, extra = "") => `<div class="vd-chrome"><i></i><i></i><i></i><span class="vd-title">${title}</span>${extra}</div>`;
  // A click marks the demo touched (its tour stops); left alone for a while it runs again (BF.idle)
  const whenVisible = (el, on, off) => {
    if (!("IntersectionObserver" in window)) return (on(), () => {});
    let seen = false;
    new IntersectionObserver(([e]) => ((seen = e.isIntersecting) ? on() : off && off()), { threshold: 0.25 }).observe(el);
    // returned: starts the wait for controls outside the demo (the Compare examples under its window)
    return BF.idle(el, () => { if (el.dataset.touched !== "1") return; delete el.dataset.touched; if (seen) on(); });
  };
  const tc = (s) => {
    const f = Math.floor((s % 1) * 24);
    return `00:${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}:${String(f).padStart(2, "0")}`;
  };

  // ======================= Player + transcript + AI Review =======================
  function playerDemo(box) {
    let fixed = false;
    box.innerHTML = `${chrome("Sunset_Timelapse.mp4")}
      <div class="pd-body">
        <div class="pd-video">
          <video src="assets/demo/hd/sunset.mp4" muted loop playsinline preload="metadata"></video>
          <div class="pd-ctrl">
            <button class="pd-play" aria-label="Play / pause"><svg viewBox="0 0 24 24"><path class="i-pause" d="M7 5h3v14H7zM14 5h3v14h-3z"/><path class="i-play" d="M8 5l11 7-11 7z"/></svg></button>
            <button class="pd-step" data-step="-1" aria-label="Previous frame">‹</button>
            <span class="pd-tc">00:00:00:00</span>
            <button class="pd-step" data-step="1" aria-label="Next frame">›</button>
            <div class="pd-bar"><i></i></div>
            <span class="pd-speed">1×</span>
          </div>
        </div>
        <aside class="pd-tr">
          <header><b data-k="pl.transcript"></b><button class="pd-ai">✨ <span data-k="pl.ai"></span></button></header>
          <ol></ol>
        </aside>
      </div>`;
    const v = $("video", box), ol = $("ol", box), bar = $(".pd-bar", box);
    let active = -1;

    function render() {
      $$("[data-k]", box).forEach((el) => (el.textContent = BF.t(el.dataset.k)));
      const lines = S.transcript[BF.lang] || S.transcript.en;
      ol.innerHTML = lines.map((l, i) => {
        let text = l.text;
        if (l.fix) {
          const [bad, good] = l.fix;
          text = fixed ? text.replace(bad, `<mark class="ok">${good}</mark>`) : text.replace(bad, `<mark class="err">${bad}</mark>`);
        }
        const card = l.fix && !fixed ? `<div class="pd-sug"><span>✨ ${BF.t("pl.suggest")}: <s>${l.fix[0]}</s> → <b>${l.fix[1]}</b></span><button>${BF.t("pl.apply")}</button></div>` : "";
        return `<li data-i="${i}"><time>${tc(l.t).slice(3, 8)}</time><p>${text}</p>${card}</li>`;
      }).join("");
      $$("li", ol).forEach((li) => li.addEventListener("click", (e) => {
        if (e.target.closest(".pd-sug button")) { fixed = true; render(); return; }
        v.currentTime = lines[li.dataset.i].t + 0.05;
        v.play();
      }));
      active = -1;
    }

    function tick() {
      const lines = S.transcript[BF.lang] || S.transcript.en;
      const t = v.currentTime || 0;
      $(".pd-tc", box).textContent = tc(t);
      bar.style.setProperty("--p", v.duration ? t / v.duration : 0);
      let i = lines.length - 1;
      while (i > 0 && lines[i].t > t) i--;
      if (i !== active) {
        active = i;
        $$("li", ol).forEach((li) => li.classList.toggle("on", +li.dataset.i === i));
        const li = $(`li[data-i="${i}"]`, ol);
        if (li) ol.scrollTo({ top: li.offsetTop - ol.clientHeight / 3, behavior: "smooth" });
      }
      // start over with the typo when the clip loops, so the suggestion can be tried again
      if (t < 0.1 && fixed) { fixed = false; render(); }
      box.classList.toggle("paused", v.paused);
      requestAnimationFrame(tick);
    }

    $(".pd-play", box).addEventListener("click", () => (v.paused ? v.play() : v.pause()));
    $$(".pd-step", box).forEach((b) => b.addEventListener("click", () => { v.pause(); v.currentTime = Math.max(0, v.currentTime + b.dataset.step / 24); }));
    $(".pd-ai", box).addEventListener("click", () => box.classList.toggle("no-ai"));
    const seek = (e) => { const r = bar.getBoundingClientRect(); v.currentTime = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * (v.duration || 0); };
    bar.addEventListener("pointerdown", (e) => { seek(e); bar.setPointerCapture(e.pointerId); bar.onpointermove = seek; });
    bar.addEventListener("pointerup", () => (bar.onpointermove = null));
    document.addEventListener("langchange", render);
    render();
    requestAnimationFrame(tick);
    whenVisible(box, () => v.play().catch(() => {}), () => v.pause());
  }

  // ======================= Folder backgrounds (⌘J) =======================
  function bgDemo(box) {
    const MODES = ["gradient", "video", "lottie", "none"];
    const files = S.viewsDemo.slice(0, 8);
    box.innerHTML = `${chrome("Motion Library")}
      <div class="bd-body">
        <div class="bd-folder">
          <div class="bd-bg"><div class="bd-grad"></div><video src="assets/demo/hd/sunset.mp4" muted loop playsinline preload="none"></video><div class="bd-lottie"></div></div>
          <div class="bd-grid">${files.map((f) => `<div class="bd-tile"><div class="vd-th" style="${thumbStyle(f)}">${f.badge ? `<em>${f.badge}</em>` : ""}</div><span>${f.name}</span></div>`).join("")}</div>
        </div>
        <aside class="bd-panel">
          <p class="bd-h">⌘J · <span data-k="bg.title"></span></p>
          <div class="bd-seg">${MODES.map((m) => `<button data-mode="${m}" data-k="bg.${m}"></button>`).join("")}</div>
          <p class="bd-h" data-k="bg.layers"></p>
          <div class="bd-layer"><span class="bd-sw"></span><b></b><button class="bd-eye" aria-label="Show / hide layer">👁</button></div>
          <label class="bd-op">Opacity <input type="range" min="0" max="100" value="100"></label>
        </aside>
      </div>`;
    const bg = $(".bd-bg", box), video = $("video", box), lot = $(".bd-lottie", box);
    let mode = "gradient", anim = null, auto = null;

    function set(m) {
      mode = m;
      box.dataset.mode = m;
      $$("[data-mode]", box).forEach((b) => b.setAttribute("aria-pressed", b.dataset.mode === m));
      const label = { gradient: "Gradient · Linear", video: "Sunset_Timelapse.mp4", lottie: "Loader_Bounce.json", none: "--" }[m];
      $(".bd-layer b", box).textContent = m === "none" ? BF.t("bg.none") : label;
      if (m === "video") { video.preload = "auto"; video.play().catch(() => {}); } else video.pause();
      if (m === "lottie") {
        if (!anim && window.lottie) anim = window.lottie.loadAnimation({ container: lot, renderer: "svg", loop: true, autoplay: true, path: "assets/demo/loader.json", rendererSettings: { preserveAspectRatio: "xMidYMid slice" } });
        else if (!anim) loadLottie().then(() => set("lottie"));
        anim?.play();
      } else anim?.pause();
    }
    function loadLottie() {
      return new Promise((ok) => {
        const s = Object.assign(document.createElement("script"), { src: "https://cdnjs.cloudflare.com/ajax/libs/lottie-web/5.12.2/lottie_light.min.js", onload: ok });
        document.head.appendChild(s);
      });
    }
    const stop = () => { clearInterval(auto); auto = null; };
    $$("[data-mode]", box).forEach((b) => b.addEventListener("click", () => { stop(); set(b.dataset.mode); }));
    $(".bd-eye", box).addEventListener("click", (e) => { stop(); bg.classList.toggle("off"); e.currentTarget.classList.toggle("off"); });
    $(".bd-op input", box).addEventListener("input", (e) => { stop(); bg.style.opacity = e.target.value / 100; });
    const render = () => { $$("[data-k]", box).forEach((el) => (el.textContent = BF.t(el.dataset.k))); set(mode); };
    document.addEventListener("langchange", render);
    render();
    whenVisible(box, () => {
      if (mode === "video") video.play().catch(() => {});
      if (!auto && !STILL && box.dataset.touched !== "1") auto = setInterval(() => set(MODES[(MODES.indexOf(mode) + 1) % 3]), 3200);
    }, () => { stop(); video.pause(); });
    box.addEventListener("pointerdown", () => { box.dataset.touched = "1"; stop(); });
  }

  // ======================= Spoken Advanced Search =======================
  function searchDemo(box) {
    const files = S.search.files;
    box.innerHTML = `${chrome("", "")}
      <div class="sd-body">
        <div class="sd-field"><span class="sd-mic">🎙</span><span class="sd-q"></span><i class="sd-caret"></i><button class="sd-go" data-k="sr.ai"></button></div>
        <div class="sd-chips"></div>
        <div class="sd-count"></div>
        <ul class="sd-list">${files.map((f) => `<li><span class="vd-th" style="${thumbStyle(f)}"></span><b>${f.name}</b><span>${f.dur || "--"}</span><span>${f.date}</span></li>`).join("")}</ul>
      </div>`;
    const q = $(".sd-q", box), chips = $(".sd-chips", box), rows = $$(".sd-list li", box), count = $(".sd-count", box);
    let timers = [], running = false;
    const later = (ms, fn) => timers.push(setTimeout(fn, ms));
    const clear = () => { timers.forEach(clearTimeout); timers = []; };
    const setCount = (n) => (count.textContent = BF.t("sr.found").replace("{n}", n).replace("{m}", files.length));

    function run() {
      clear();
      running = true;
      $(".vd-title", box).textContent = BF.t("sr.title");
      $$("[data-k]", box).forEach((el) => (el.textContent = BF.t(el.dataset.k)));
      const text = S.search.query[BF.lang] || S.search.query.en;
      const cs = S.search.chips[BF.lang] || S.search.chips.en;
      box.classList.add("listening");
      box.classList.remove("done");
      q.textContent = "";
      q.dataset.ph = BF.t("sr.listening");
      chips.innerHTML = "";
      rows.forEach((r) => r.classList.remove("out"));
      setCount(files.length);
      let i = 0;
      const type = () => { q.textContent = text.slice(0, ++i); if (i < text.length) later(45 + Math.random() * 50, type); else later(500, think); };
      later(900, type);
      function think() {
        box.classList.remove("listening");
        cs.forEach((c, k) => later(250 + k * 280, () => chips.insertAdjacentHTML("beforeend", `<span>${c}</span>`)));
        later(250 + cs.length * 280 + 200, () => {
          rows.forEach((r, k) => { if (!files[k].match) r.classList.add("out"); });
          setCount(files.filter((f) => f.match).length);
          box.classList.add("done");
          later(4200, run);
        });
      }
    }
    $(".sd-go", box).addEventListener("click", run);
    document.addEventListener("langchange", () => running && run());
    whenVisible(box, () => { if (!running) run(); }, () => { clear(); running = false; });
  }

  // ======================= Media player: play queue, trim, compress =======================
  function mediaDemo(box) {
    const Q = S.mediaQueue.map((q, id) => ({ ...q, id, a: 0, b: 1 }));
    const first = Q.map((q) => q.id);
    let busy = false, order = [...first], playing = 0, repeat = true, shuffle = false, saved = null, tour = null, step = 0;
    const RH = 52;
    const mb = (n) => (n < 1 ? Math.round(n * 1000) + " KB" : (n >= 100 ? Math.round(n) : n.toFixed(1)) + " MB");
    const dur = (q) => (q.b - q.a) * q.dur;
    const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
    const icon = (d) => `<svg viewBox="0 0 24 24">${d}</svg>`;
    box.innerHTML = `${chrome("")}
      <div class="md-body">
        <div class="md-left">
          <div class="md-video"><video muted playsinline preload="auto"></video><div class="md-toast"></div>
            <div class="md-sheet"><b data-k="mp.compress"></b><div class="md-presets"></div><div class="md-prog"><i></i></div>
              <div class="md-sbtn"><button class="md-btn ghost" data-act="close" data-k="mp.cancel"></button><button class="md-btn" data-act="go" data-k="mp.start"></button></div></div>
          </div>
          <div class="md-trim"><div class="md-strip"></div><div class="md-range"><span class="h" data-h="a"></span><span class="h" data-h="b"></span></div><i class="md-head"></i></div>
          <div class="md-ctrl">
            <button data-act="prev" aria-label="Previous">${icon('<path d="M7 6v12M18 6l-9 6 9 6z"/>')}</button>
            <button data-act="play" class="md-play" aria-label="Play / pause">${icon('<path class="i-pause" d="M7 5h3v14H7zM14 5h3v14h-3z"/><path class="i-play" d="M8 5l11 7-11 7z"/>')}</button>
            <button data-act="next" aria-label="Next">${icon('<path d="M17 6v12M6 6l9 6-9 6z"/>')}</button>
            <span class="md-tc"></span><div class="md-bar"><i></i></div>
            <span class="md-tools">
              <button data-act="trim" class="md-lbl">✂︎ <span data-k="mp.trim"></span></button>
              <button data-act="compress" class="md-lbl">⇣ <span data-k="mp.compress"></span></button>
              <button data-act="repeat" aria-label="Repeat">${icon('<path d="M5 9h11l-3-3M19 15H8l3 3"/>')}</button>
              <button data-act="shuffle" aria-label="Shuffle">${icon('<path d="M4 7h4l8 10h4M4 17h4l8-10h4M18 5l2 2-2 2M18 15l2 2-2 2"/>')}</button>
            </span>
            <span class="md-trimbtns"><button class="md-btn ghost" data-act="trim-cancel" data-k="mp.cancel"></button><button class="md-btn yellow" data-act="trim-ok" data-k="mp.trim"></button></span>
          </div>
        </div>
        <aside class="md-queue"><header><b data-k="mp.queue"></b><span class="md-count"></span></header><div class="md-list">${Q.map((q) => `
          <div class="md-row" data-id="${q.id}"><span class="md-grip" title="Drag to reorder">≡</span><span class="vd-th" style="background-image:url('${q.thumb}')"></span>
            <span class="md-txt"><b>${q.name}</b><small></small></span><span class="md-eq"><i></i><i></i><i></i></span></div>`).join("")}</div>
          <footer class="md-foot"><span class="md-total"></span><button class="md-btn ghost" data-act="save" data-k="mp.save"></button></footer></aside>
      </div>`;
    const v = $("video", box), list = $(".md-list", box), rows = $$(".md-row", box);
    const rowOf = (id) => rows.find((r) => +r.dataset.id === id);
    const q = () => Q[playing];

    function paintQueue(dragId = -1) {
      list.style.height = order.length * RH + "px";
      order.forEach((id, i) => { const r = rowOf(id); if (id !== dragId) r.style.transform = `translateY(${i * RH}px)`; });
      rows.forEach((r) => {
        const it = Q[+r.dataset.id], i = order.indexOf(it.id), pi = order.indexOf(playing);
        r.classList.toggle("on", it.id === playing);
        $("small", r).textContent = it.id === playing ? mmss(dur(it)) + (it.b - it.a < 1 ? " ✂︎" : "")
          : (i === (pi + 1) % order.length ? `${BF.t("mp.next")} · ` : "") + mmss(dur(it)) + (it.b - it.a < 1 ? " ✂︎" : "");
      });
      $(".md-count", box).textContent = order.length;
      $(".md-total", box).textContent = `${BF.t("mp.total")} ${mmss(Q.reduce((s, it) => s + dur(it), 0))}`;
      $(".vd-title", box).textContent = q().name;
      $$('[data-act="repeat"]', box)[0].setAttribute("aria-pressed", repeat);
      $$('[data-act="shuffle"]', box)[0].setAttribute("aria-pressed", shuffle);
    }
    function load(id) {
      playing = id;
      const it = q();
      if (!v.src.endsWith(it.src)) v.src = it.src;
      // busy until the seek lands, so the old clip's time can't trigger another 'next'
      busy = true;
      const go = () => { v.addEventListener("seeked", () => (busy = false), { once: true }); v.currentTime = (it.start || 0) + it.a * it.dur; v.play().catch(() => {}); };
      v.readyState >= 1 ? go() : v.addEventListener("loadedmetadata", go, { once: true });
      $(".md-strip", box).style.backgroundImage = `url('${it.strip}')`;
      paintTrim();
      paintQueue();
    }
    function step1(dir) {
      let i = order.indexOf(playing);
      if (shuffle && dir > 0) { const others = order.filter((id) => id !== playing); return load(others[Math.floor(Math.random() * others.length)]); }
      i += dir;
      if (i >= order.length) { if (!repeat) return v.pause(); i = 0; }
      if (i < 0) i = order.length - 1;
      load(order[i]);
    }
    function frac() { const it = q(); return (v.currentTime - (it.start || 0)) / it.dur; }
    function tick() {
      const it = q(), f = frac();
      if (!busy && f >= it.b - 0.005 && !v.paused) { box.classList.contains("trimming") ? (v.currentTime = (it.start || 0) + it.a * it.dur) : step1(1); }
      const local = Math.max(0, f - it.a) * it.dur;
      $(".md-tc", box).textContent = `${mmss(local)} / ${mmss(dur(it))}`;
      $(".md-bar", box).style.setProperty("--p", Math.min(1, Math.max(0, (f - it.a) / (it.b - it.a))));
      $(".md-head", box).style.left = `${Math.min(1, Math.max(0, f)) * 100}%`;
      box.classList.toggle("paused", v.paused);
      requestAnimationFrame(tick);
    }
    v.addEventListener("ended", () => { if (!busy) step1(1); });

    // ----- trim -----
    function paintTrim() {
      const it = q(), r = $(".md-range", box);
      r.style.left = it.a * 100 + "%";
      r.style.right = (1 - it.b) * 100 + "%";
    }
    function trimOpen() { saved = [q().a, q().b]; box.classList.add("trimming"); closeSheet(); }
    function trimClose(keep) {
      box.classList.remove("trimming");
      if (!keep && saved) { [q().a, q().b] = saved; paintTrim(); }
      else if (keep) {
        const n = q().name.replace(/(\.[^.]+)$/, " (trimmed)$1");
        toast(BF.t("mp.trimmed").replace("{name}", n).replace("{dur}", mmss(dur(q()))));
      }
      saved = null;
      paintQueue();
    }
    $$(".md-range .h", box).forEach((h) => {
      h.addEventListener("pointerdown", (e) => {
        e.preventDefault(); h.setPointerCapture(e.pointerId);
        const strip = $(".md-trim", box).getBoundingClientRect();
        h.onpointermove = (ev) => {
          const x = Math.min(1, Math.max(0, (ev.clientX - strip.left) / strip.width)), it = q();
          if (h.dataset.h === "a") it.a = Math.min(x, it.b - 0.1); else it.b = Math.max(x, it.a + 0.1);
          paintTrim();
          v.currentTime = (it.start || 0) + (h.dataset.h === "a" ? it.a : it.b - 0.02) * it.dur;
        };
      });
      h.addEventListener("pointerup", () => (h.onpointermove = null));
    });

    // ----- compress -----
    const PRESETS = [["orig", 0.32], ["720", 0.17], ["gif", 0.11]];
    let preset = "720";
    function sheetOpen() {
      if (box.classList.contains("trimming")) trimClose(false);
      $(".md-presets", box).innerHTML = PRESETS.map(([k, r]) => `<button data-p="${k}" aria-pressed="${k === preset}"><span>${BF.t("mp.p." + k)}</span><em>${mb(q().size)} → ${mb(q().size * r * (q().b - q().a))}</em></button>`).join("");
      $$("[data-p]", box).forEach((b) => b.addEventListener("click", () => { preset = b.dataset.p; sheetOpen(); }));
      box.classList.add("sheet");
      box.classList.remove("working");
    }
    function closeSheet() { box.classList.remove("sheet", "working"); }
    function compress() {
      box.classList.add("working");
      const it = q(), r = PRESETS.find((p) => p[0] === preset)[1], out = it.size * r * (it.b - it.a);
      later(1700, () => {
        closeSheet();
        toast(BF.t("mp.done").replace("{a}", mb(it.size)).replace("{b}", mb(out)).replace("{p}", `−${Math.round((1 - out / it.size) * 100)}%`));
      });
    }
    let tt = 0;
    function toast(text) { const t = $(".md-toast", box); t.textContent = text; t.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("show"), 2600); }
    const timers = [];
    const later = (ms, fn) => timers.push(setTimeout(fn, ms));

    // ----- queue drag (≡) -----
    rows.forEach((r) => {
      const grip = $(".md-grip", r), id = +r.dataset.id;
      grip.addEventListener("pointerdown", (e) => {
        e.preventDefault(); grip.setPointerCapture(e.pointerId);
        const top = list.getBoundingClientRect().top, off = e.clientY - top - order.indexOf(id) * RH;
        r.classList.add("drag");
        grip.onpointermove = (ev) => {
          const y = Math.min((order.length - 1) * RH, Math.max(0, ev.clientY - top - off));
          r.style.transform = `translateY(${y}px)`;
          const to = Math.round(y / RH), from = order.indexOf(id);
          if (to !== from) { order.splice(from, 1); order.splice(to, 0, id); paintQueue(id); }
        };
      });
      grip.addEventListener("pointerup", () => { grip.onpointermove = null; r.classList.remove("drag"); paintQueue(); });
      r.addEventListener("click", (e) => { if (!e.target.closest(".md-grip")) load(id); });
    });

    // ----- buttons -----
    box.addEventListener("click", (e) => {
      const a = e.target.closest("[data-act]")?.dataset.act;
      if (!a) return;
      ({ play: () => (v.paused ? v.play() : v.pause()), prev: () => step1(-1), next: () => step1(1), trim: trimOpen,
         "trim-cancel": () => trimClose(false), "trim-ok": () => trimClose(true), compress: sheetOpen, close: closeSheet, go: compress,
         repeat: () => { repeat = !repeat; paintQueue(); }, save: () => toast(BF.t("mp.saved")), shuffle: () => { shuffle = !shuffle; paintQueue(); } })[a]?.();
    });
    $(".md-bar", box).addEventListener("pointerdown", (e) => {
      const r = e.currentTarget.getBoundingClientRect(), it = q();
      v.currentTime = (it.start || 0) + (it.a + ((e.clientX - r.left) / r.width) * (it.b - it.a)) * it.dur;
    });

    // ----- a short tour until the visitor takes over -----
    const animTrim = (a, b) => { const it = q(); box.classList.add("glide"); it.a = a; it.b = b; paintTrim(); later(700, () => box.classList.remove("glide")); };
    const TOUR = [
      () => trimOpen(),
      () => animTrim(0.2, 0.75),
      () => trimClose(true),
      () => { const last = order[order.length - 1]; order.splice(order.length - 1, 1); order.splice(order.indexOf(playing) + 1, 0, last); paintQueue(); },
      () => step1(1),
      () => { preset = "720"; sheetOpen(); },
      () => compress(),
      () => {},
      () => { Q.forEach((it) => { it.a = 0; it.b = 1; }); order = [...first]; load(first[0]); },
    ];
    const stopTour = () => { clearInterval(tour); tour = null; };
    box.addEventListener("pointerdown", () => { box.dataset.touched = "1"; stopTour(); });

    const render = () => { $$("[data-k]", box).forEach((el) => (el.textContent = BF.t(el.dataset.k))); paintQueue(); if (box.classList.contains("sheet")) sheetOpen(); };
    document.addEventListener("langchange", render);
    render();
    load(first[0]);
    requestAnimationFrame(tick);
    whenVisible(box, () => {
      v.play().catch(() => {});
      if (!tour && !STILL && box.dataset.touched !== "1") tour = setInterval(() => TOUR[step++ % TOUR.length](), 2300);
    }, () => { v.pause(); stopTour(); });
  }

  // ======================= Sort by media columns (FPS, resolution, codec, ratio…) + Group By =======================
  // Nearest common aspect ratio for a "W×H" size (within 1.5 %), else W:H as a decimal.
  const RATIOS = [[1, "1:1"], [16 / 9, "16:9"], [9 / 16, "9:16"], [4 / 5, "4:5"], [5 / 4, "5:4"], [4 / 3, "4:3"], [3 / 4, "3:4"],
    [3 / 2, "3:2"], [2 / 3, "2:3"], [16 / 10, "16:10"], [1.85, "1.85:1"], [2.39, "2.39:1"], [21 / 9, "21:9"], [2, "2:1"]];
  const ratioOf = (res) => {
    const [w, h] = res.split("×").map(Number), r = w / h;
    const best = RATIOS.reduce((a, b) => (Math.abs(b[0] - r) < Math.abs(a[0] - r) ? b : a));
    return { r, label: Math.abs(best[0] - r) / r < 0.015 ? best[1] : r.toFixed(2) + ":1" };
  };
  function sortDemo(box) {
    const files = S.sortDemo.map((f) => ({ ...f, ar: ratioOf(f.res) }));
    const still = (f) => !f.fps;
    const arIcon = (f) => { const k = 14 / Math.max(f.ar.r, 1 / f.ar.r); return `<span class="sd2-ar"><i style="width:${(k * Math.max(f.ar.r, 1)).toFixed(1)}px;height:${(k * Math.max(1 / f.ar.r, 1)).toFixed(1)}px"></i></span>`; };
    // "Made with AI?" (Pro): the column sorts by the answer (Yes, Partly, Maybe, then no sign), like the app.
    const AIRANK = { yes: 0, partly: 1, maybe: 2, "": 3 };
    const aiWord = { yes: "Yes", partly: "Partly", maybe: "Maybe" };
    const aiPill = (f) => (f.ai ? `<em class="ai-pill t-${f.ai}" title="${(f.why[BF.lang] || f.why.en).replace(/"/g, "&quot;")}">${f.tool || aiWord[f.ai]}</em>` : "");
    const pro = `<span class="pro-badge" title="${BF.t("pro.tip")}">PRO</span>`;
    const COLS = [
      { k: "name", label: "Name", get: (f) => f.name.toLowerCase(), show: (f) => f.name },
      { k: "ai", label: "AI", pro: true, get: (f) => AIRANK[f.ai || ""] + (f.tool || "~").toLowerCase(), show: aiPill },
      { k: "dur", label: "Duration", get: (f) => f.dur, show: (f) => (still(f) ? "–" : `${Math.floor(f.dur / 60)}:${String(f.dur % 60).padStart(2, "0")}`), num: true },
      { k: "fps", label: "FPS", get: (f) => f.fps, show: (f) => (still(f) ? "–" : f.fps), num: true },
      { k: "res", label: "Resolution", get: (f) => f.res.split("×").reduce((a, b) => a * b, 1), show: (f) => f.res, num: true },
      { k: "ratio", label: "Ratio", get: (f) => f.ar.r, show: (f) => `${arIcon(f)}${f.ar.label}` },
      { k: "codec", label: "Codec", get: (f) => f.codec, show: (f) => f.codec },
      { k: "size", label: "Size", get: (f) => f.size, show: (f) => (f.size >= 1000 ? (f.size / 1000).toFixed(1) + " GB" : f.size + " MB"), num: true },
    ];
    // Group By: groups in a fixed order (ratio: tallest first, so the 9:16 / 4:5 / 1:1 social cuts lead; codec: A to Z).
    const GROUPS = [
      { k: "none" },
      { k: "ratio", label: "Ratio", of: (f) => f.ar.label, order: (f) => f.ar.r },
      { k: "codec", label: "Codec", of: (f) => f.codec, order: (f) => f.codec },
    ];
    const RH = 30, GH = 26;
    box.innerHTML = `${chrome("Footage")}
      <div class="sd2-body">
        <div class="sd2-head">${COLS.map((col) => `<button data-col="${col.k}" class="c-${col.k}${col.num ? " num" : ""}">${col.label}${col.pro ? pro : ""}<i></i></button>`).join("")}</div>
        <div class="sd2-scroll" style="height:${files.length * RH + 8}px"><div class="sd2-rows">${files.map((f, i) => `
          <div class="sd2-row" data-i="${i}">${COLS.map((col) => `<span class="c-${col.k}${col.num ? " num" : ""}">${col.k === "name" ? `<span class="vd-th" style="background-image:url('${f.thumb}')"></span>` : ""}${col.show(f)}</span>`).join("")}</div>`).join("")}</div></div>
        <div class="sd2-set" aria-hidden="true" inert></div>
        <div class="sd2-status"></div>
      </div>`;
    const rowsBox = $(".sd2-rows", box), rows = $$(".sd2-row", box);
    const title = $(".vd-title", box), setBox = $(".sd2-set", box);
    // Other kinds of work flip past first (S.sortSets: photos, sound, print, broadcast), each with its own columns, laid over the
    // table; then the Footage table comes back and the tour ends on AI. No workspace buttons: the columns are the hint.
    function showSet(n) {
      const set = S.sortSets[n];
      const W = box.clientWidth, fit = W > 860 ? 7 : W > 680 ? 5 : W > 480 ? 4 : 3;
      // narrow windows keep Name, the sorted column and the first few others
      const all = set.cols.map((c, i) => ({ label: c[0], w: c[1], num: !!c[2], i }));
      const cols = [all[0], all[set.sort], ...all.filter((c) => c.i && c.i !== set.sort)].slice(0, fit).sort((a, b) => a.i - b.i);
      const grid = `grid-template-columns:minmax(0,${cols[0].w}fr) ${cols.slice(1).map((c) => c.w + "fr").join(" ")}`;
      const cls = (c) => `${c.num ? "num" : ""}${c.i === set.sort ? " hot" : ""}`;
      // phones drop the time from dates ("4 Dec 2026, 06:12" → "4 Dec 2026"), so the column is not cut off
      const val = (v) => (fit <= 3 ? String(v).replace(/^(\d{1,2} \w{3} \d{4}), \d\d:\d\d$/, "$1") : v);
      setBox.innerHTML = `<div class="sd2-head" style="${grid}">${cols.map((c) => `<button tabindex="-1" class="${cls(c)}${c.i === set.sort ? " on" : ""}">${c.label}<i>${c.i === set.sort ? (set.dir > 0 ? "▲" : "▼") : ""}</i></button>`).join("")}</div>
        <div class="sd2-setrows">${set.rows.map((r, y) => `<div class="sd2-row${y % 2 ? " odd" : ""}" style="${grid};--d:${y * 35}ms">${cols.map((c) => c.i === 0
          ? `<span class="c-name">${r[1] ? `<span class="vd-th" style="background-image:url('${r[1]}')"></span>` : `<span class="vd-th sd2-wave"></span>`}${r[0]}</span>`
          : `<span class="${cls(c)}">${val(r[c.i + 1])}</span>`).join("")}</div>`).join("")}</div>`;
      setBox.style.top = $(".sd2-head", box).offsetTop + "px";
      setBox.style.bottom = $(".sd2-status", box).offsetHeight + "px";
      box.classList.add("in-set");
      title.textContent = set.title;
      $(".sd2-status", box).textContent = BF.t("srt.items").replace("{n}", set.rows.length).replace("{col}", set.cols[set.sort][0]);
    }
    function hideSet() {
      if (!box.classList.contains("in-set")) return;
      box.classList.remove("in-set");
      title.textContent = "Footage";
    }
    // No AI chip or Group By bar here: the columns carry the demo (owner, 6 Dec); the tour still groups by Ratio.
    let key = "name", dir = 1, group = "none", tour = null, step = 0;
    function sort(k, d) {
      key = k; dir = d;
      const col = COLS.find((x) => x.k === k), g = GROUPS.find((x) => x.k === group);
      const byCol = (a, b) => {
        if (k === "ai" && !files[a].ai !== !files[b].ai) return files[a].ai ? -1 : 1;   // no sign of AI stays last
        const x = col.get(files[a]), y = col.get(files[b]);
        return (x < y ? -1 : x > y ? 1 : files[a].name < files[b].name ? -1 : 1) * d;
      };
      const order = files.map((f, i) => i).sort((a, b) => {
        if (g.of) { const x = g.order(files[a]), y = g.order(files[b]); if (x !== y) return x < y ? -1 : 1; }
        return byCol(a, b);
      });
      // Rows move to their new place; with Group By on, a header line opens above each group.
      $$(".sd2-ghead", rowsBox).forEach((el) => el.remove());
      let y = 0, last = null, groups = 0;
      order.forEach((i, pos) => {
        if (g.of && g.of(files[i]) !== last) {
          last = g.of(files[i]); groups++;
          const n = files.filter((f) => g.of(f) === last).length;
          rowsBox.insertAdjacentHTML("beforeend", `<div class="sd2-ghead" style="transform:translateY(${y}px)">${g.k === "ratio" ? arIcon(files[i]) : ""}<b>${last}</b><span>${n}</span></div>`);
          y += GH;
        }
        rows[i].style.transform = `translateY(${y}px)`;
        rows[i].classList.toggle("odd", pos % 2 === 1);
        y += RH;
      });
      rowsBox.style.height = y + "px";
      $$("[data-col]", box).forEach((b) => { b.classList.toggle("on", b.dataset.col === k); b.querySelector("i").textContent = b.dataset.col === k ? (d > 0 ? "▲" : "▼") : ""; });
      box.dataset.sorted = k;
      box.dataset.grouped = group;
      $(".sd2-status", box).textContent = (g.of ? BF.t("srt.grouped").replace("{g}", groups).replace("{by}", g.label) : BF.t("srt.items")).replace("{n}", files.length).replace("{col}", col.label);
    }
    const stopTour = (e) => { if (e.isTrusted) { clearTimeout(tour); tour = null; hideSet(); box.dataset.touched = "1"; } };
    $$("[data-col]", box).forEach((b) => b.addEventListener("click", (e) => {
      stopTour(e);
      const k = b.dataset.col;
      sort(k, k === key ? -dir : COLS.find((x) => x.k === k).num ? -1 : 1);
    }));
    // The list keeps the window's height (no page jump); groups that don't fit scroll inside it, like in the app.
    const setGroup = (g) => { if (g !== group) $(".sd2-scroll", box).scrollTop = 0; group = g; };
    // [set] flips quickly through another kind of work; [col, dir, group, ms] is a step on the Footage table.
    // The cycle opens fast on the other sets, slows down on video columns and ends sorted by AI, held a moment before it
    // starts again (owner, 6 Dec: no Name step after AI).
    const TOUR = [[0], [1], [2], [3], ["fps", -1, "none", 1900], ["ratio", -1, "ratio", 2300], ["ai", 1, "none", 4200]];
    const SET_MS = 1400;
    function tick() {
      const [k, d, g, ms] = TOUR[step++ % TOUR.length];
      if (typeof k === "number") showSet(k);
      else { hideSet(); setGroup(g || "none"); sort(k, d); }
      tour = setTimeout(tick, typeof k === "number" ? SET_MS : ms);
    }
    document.addEventListener("langchange", () => {
      $$("[data-k]", box).forEach((el) => (el.textContent = BF.t(el.dataset.k)));
      if (box.classList.contains("in-set")) showSet((step - 1) % TOUR.length);
      else sort(key, dir);
    });
    $$("[data-k]", box).forEach((el) => (el.textContent = BF.t(el.dataset.k)));
    sort("name", 1);
    whenVisible(box, () => { if (!tour && !STILL && box.dataset.touched !== "1") tour = setTimeout(tick, 1200); },
      () => { clearTimeout(tour); tour = null; });
  }

  // ======================= Filter chips + colour tags =======================
  function filterDemo(box) {
    const F = S.filters;
    const files = F.files.map((f) => ({ ...S.viewsDemo[f.i], type: f.type, tags: f.tags }));
    const tagOf = (id) => F.tags.find((t) => t.id === id);
    const nm = (o) => o[BF.lang] || o.en;
    box.innerHTML = `${chrome("Motion Library")}
      <div class="fl-body">
        <aside class="fl-side"><p data-k="flt.tags"></p>${F.tags.map((t) => `<button data-tag="${t.id}"><i style="background:${t.color}"></i><span></span><em>${files.filter((f) => f.tags.includes(t.id)).length}</em></button>`).join("")}</aside>
        <div class="fl-main">
          <div class="fl-chips"><button data-chip="all"></button>${F.chips.map((ch) => `<button data-chip="${ch.id}" style="--c:${ch.color}"></button>`).join("")}<span class="fl-hint" data-k="flt.hint"></span></div>
          <div class="fl-stage">${files.map((f, i) => `
            <div class="fl-tile" data-i="${i}"><div class="vd-th" style="${thumbStyle(f)}">${f.badge ? `<em>${f.badge}</em>` : ""}</div>
              <span class="fl-name">${f.tags.map((t) => `<i style="background:${tagOf(t).color}"></i>`).join("")}<b>${f.name}</b></span></div>`).join("")}</div>
          <div class="fl-status"></div>
        </div>
      </div>`;
    const stage = $(".fl-stage", box), tiles = $$(".fl-tile", box);
    const chips = new Set();
    let tag = null, auto = null, step = 0;

    function layout() {
      const W = stage.clientWidth, cols = W > 520 ? 4 : 3, gap = 12;
      const w = (W - gap * (cols - 1)) / cols, h = w * 9 / 16 + 26;
      stage.style.height = Math.ceil(files.length / cols) * (h + gap) - gap + "px";
      let k = 0;
      tiles.forEach((el, i) => {
        const f = files[i];
        const show = (!chips.size || chips.has(f.type)) && (!tag || f.tags.includes(tag));
        // hidden tiles shrink away where they were; shown tiles move to their new place
        if (show) { el.dataset.pos = `translate(${(k % cols) * (w + gap)}px, ${Math.floor(k / cols) * (h + gap)}px)`; k++; }
        else if (!el.dataset.pos) el.dataset.pos = `translate(${(i % cols) * (w + gap)}px, ${Math.floor(i / cols) * (h + gap)}px)`;
        el.style.transform = el.dataset.pos + (show ? "" : " scale(.85)");
        el.style.width = w + "px";
        el.style.height = h + "px";
        el.classList.toggle("off", !show);
      });
      $(".fl-status", box).textContent = BF.t("flt.items").replace("{n}", k) + (tag ? ` · ${nm(tagOf(tag))}` : "");
      $$("[data-chip]", box).forEach((b) => b.setAttribute("aria-pressed", b.dataset.chip === "all" ? !chips.size : chips.has(b.dataset.chip)));
      $$("[data-tag]", box).forEach((b) => b.setAttribute("aria-pressed", b.dataset.tag === tag));
    }
    function chip(id, multi) {
      if (id === "all") chips.clear();
      else if (multi) chips.has(id) ? chips.delete(id) : chips.add(id);
      else if (chips.size === 1 && chips.has(id)) chips.clear();
      else { chips.clear(); chips.add(id); }
      layout();
    }
    function render() {
      $$("[data-k]", box).forEach((el) => (el.textContent = BF.t(el.dataset.k)));
      $('[data-chip="all"]', box).textContent = BF.t("flt.all");
      F.chips.forEach((ch) => ($(`[data-chip="${ch.id}"]`, box).textContent = nm(ch)));
      F.tags.forEach((t) => ($(`[data-tag="${t.id}"] span`, box).textContent = nm(t)));
      layout();
    }
    const stop = () => { clearInterval(auto); auto = null; };
    $$("[data-chip]", box).forEach((b) => b.addEventListener("click", (e) => { if (e.isTrusted) stop(); chip(b.dataset.chip, e.metaKey || e.ctrlKey); }));
    $$("[data-tag]", box).forEach((b) => b.addEventListener("click", (e) => { if (e.isTrusted) stop(); tag = tag === b.dataset.tag ? null : b.dataset.tag; layout(); }));
    // A short tour: one type, then two types (⌘-click), then tags, then everything again.
    const TOUR = [() => chip("video"), () => { box.classList.add("multi"); chip("motion", true); }, () => { box.classList.remove("multi"); chip("all"); tag = "client"; layout(); },
      () => { tag = "final"; layout(); }, () => { tag = null; chip("3d"); }, () => chip("all")];
    new ResizeObserver(() => layout()).observe(stage);
    document.addEventListener("langchange", render);
    render();
    whenVisible(box, () => { if (!auto && !STILL && box.dataset.touched !== "1") auto = setInterval(() => TOUR[step++ % TOUR.length](), 2000); }, stop);
    box.addEventListener("pointerdown", () => { box.dataset.touched = "1"; stop(); box.classList.remove("multi"); });
  }

  // ======================= Compare (Pro): 2 to 9 versions in a grid on one timeline =======================
  // Like the app's Compare window: click a tile = reference (specs that differ turn orange; on the reference itself, specs
  // that differ from any shown tile), double-click = one tile big, sound per tile, Wipe only with 2 files.
  // Every tile draws the same scene at the same moment (one clock), so the tiles really play together.
  const DUR = 12;   // seconds in one loop of the "clip"
  // The clips (owner, 6 Dec: real footage, not drawings). Each file names its clip: a real video from Pexels
  // (assets/demo/real, README credits) that every tile showing it draws from the same <video>, so the tiles play
  // together, or the ad: a real product photo with the headline and logo placed by the file's `ad`. Each tile's grade is
  // a CSS filter on its canvas (compareDemo look), so versions differ the way graded exports do.
  const PICS = {};
  const pic = (path) => PICS[path] || (PICS[path] = Object.assign(new Image(), { src: path }));
  const VIDEOS = {};
  // made only when a tile first shows that clip, so a clip nobody opens is never downloaded
  const video = (clip) => VIDEOS[clip] || (VIDEOS[clip] = Object.assign(document.createElement("video"),
    { src: `assets/demo/real/${clip}.mp4`, muted: true, loop: true, playsInline: true, preload: "auto" }));
  const AD = "assets/demo/real/product.webp";
  const FONT = '-apple-system, "SF Pro Display", "Helvetica Neue", Arial, sans-serif';
  function drawScene(g, w, h, t, f) {
    const clip = f.clip, ad = clip === "ad" ? f.ad : null;
    const src = ad ? pic(AD) : video(clip);
    const NW = src.naturalWidth || src.videoWidth, NH = src.naturalHeight || src.videoHeight;
    if (!NW || (src.readyState !== undefined && src.readyState < 2)) { g.fillStyle = "#2a3248"; g.fillRect(0, 0, w, h); return; }
    // the part of the picture that covers the tile (tall tiles in a grid of two take a narrower slice); an ad version
    // frames the product closer (h) and further left or right (x)
    const z = ad ? 1 + (ad.h - 0.74) * 2.2 : 1;
    const iw = w / h > NW / NH ? NW / z : (NH / z) * (w / h), ih = iw * h / w;
    const sx = (NW - iw) * (ad ? 1 - ad.x : 0.5), sy = (NH - ih) * 0.5;
    // the green version: the same shoot, the backdrop recoloured
    if (ad && ad.model === "green") g.filter = "hue-rotate(95deg) saturate(.9)";
    g.drawImage(src, sx, sy, iw, ih, 0, 0, w, h);
    g.filter = "none";
    if (!ad) return;
    // an ad's versions differ in framing, colour, the headline's place, size and colour and the logo's place (owner, 6 Dec)
    const k = w / iw, X = (fx) => (fx * NW - sx) * k, Y = (fy) => (fy * NH - sy) * k;
    const fs = ad.size * NH * k;
    g.fillStyle = ad.color; g.textAlign = "left"; g.textBaseline = "alphabetic";
    g.font = `800 ${fs}px ${FONT}`; g.fillText("SUMMER '27", X(ad.tx), Y(ad.ty));
    g.font = `500 ${fs * 0.3}px ${FONT}`; g.fillText("The new collection", X(ad.tx) + fs * 0.04, Y(ad.ty) + fs * 0.5);
    const ls = 0.024 * NH * k, lx = X(ad.lx), ly = Y(ad.ly);
    g.font = `700 ${ls}px ${FONT}`; const lw = g.measureText("ATELIER 27").width;
    g.fillStyle = "#1d1a1a"; g.fillText("ATELIER 27", lx, ly);
    g.strokeStyle = "#1d1a1a"; g.lineWidth = Math.max(1, ls * 0.08); g.strokeRect(lx - ls * 0.5, ly - ls * 1.15, lw + ls, ls * 1.6);
  }

  function compareDemo(box) {
    // T = the files in the 9 tiles' order: the File count buttons show the first n of the lake's nine versions, an example
    // puts its own files first
    const ALL = S.compareDemo, EX = S.compareSets, COUNTS = [2, 4, 6, 9], KEYS = ["codec", "res", "fps", "size"];
    const NINE = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    let T = NINE.map((j) => ALL[j]), exAt = -1, cycle = 0;
    const COLS = { 2: 2, 4: 2, 6: 3, 9: 3 };
    const still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    let n = 2, ref = 0, big = -1, mode = "wipe", sound = 0, wipe = 0.5, playing = !still, t = 4, last = 0, raf = 0, dirty = true;
    let story = null, storyDone = false, timers = [];
    box.classList.add("cw");
    box.innerHTML = `${chrome("", `<div class="cw-tools"><span data-k="cmpf.files"></span>
        <div class="cw-seg" data-counts>${COUNTS.map((k) => `<button data-n="${k}">${k}</button>`).join("")}</div>
        <div class="cw-seg" data-modes><button data-mode="grid" data-k="cmpf.grid"></button><button data-mode="wipe" data-k="cmpf.wipe"></button></div></div>`)}
      <div class="cw-stage">${T.map((f, i) => `
        <div class="cw-tile" data-i="${i}"><canvas style="filter:${f.look}"></canvas>
          <div class="cw-cap top"><b>${f.name}</b><i data-k="cmpf.ref"></i><u><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6h3l4-3v10l-4-3H2z"/><path d="M11 5.5a3.5 3.5 0 0 1 0 5M12.8 3.5a6 6 0 0 1 0 9" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></u></div><span class="cw-key">${i + 1}</span><div class="cw-cap bot"></div></div>`).join("")}
        <span class="cw-wline"><b class="cw-knob"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4L2 8l4 4M10 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><span data-k="cmpf.knob"></span></b></span></div>
      <div class="cw-bar">
        <button class="cw-play" aria-label="Play / pause"><svg viewBox="0 0 24 24"><path class="i-pause" d="M7 5h3v14H7zM14 5h3v14h-3z"/><path class="i-play" d="M8 5l11 7-11 7z"/></svg></button>
        <span class="cw-tc">00:00:00:00</span><div class="cw-scrub"><i></i></div>
        <div class="cw-sound"><span data-k="cmpf.sound"></span>${T.map((f, i) => `<button data-s="${i}">${String.fromCharCode(65 + i)}</button>`).join("")}<button data-s="-1" data-k="cmpf.off"></button></div>
        <button class="cw-replay" data-replay aria-label="Replay">↻</button>
      </div>
      <div class="cw-hint"></div>
      <svg class="cw-cursor" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3l14 8-6 1.6L10 19z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
    const stage = $(".cw-stage", box), tiles = $$(".cw-tile", box), cans = tiles.map((tl) => $("canvas", tl)), cursor = $(".cw-cursor", box);
    const spec = (f, k) => (k === "fps" ? (f.fps ? `${f.fps} fps` : "—") : f[k]);

    function layout() {
      if (n !== 2) mode = "grid";
      if (big >= n) big = -1;
      if (ref >= n) ref = 0;
      if (sound >= n) sound = 0;
      box.dataset.n = n;
      box.dataset.mode = mode;
      $(".vd-title", box).textContent = BF.t("cmpf.win").replace("{n}", n);
      stage.style.gridTemplateColumns = `repeat(${COLS[n]}, minmax(0, 1fr))`;
      stage.style.gridTemplateRows = `repeat(${Math.ceil(n / COLS[n])}, minmax(0, 1fr))`;
      stage.classList.toggle("wipe", mode === "wipe");
      stage.classList.toggle("focus", big >= 0 && mode === "grid");
      stage.style.setProperty("--wx", wipe * 100 + "%");
      stage.style.setProperty("--wf", wipe);
      tiles.forEach((tl, i) => {
        const f = T[i];
        tl.hidden = i >= n;
        tl.classList.toggle("ref", n > 2 && i === ref && mode === "grid");
        tl.classList.toggle("big", i === big);
        $(".cw-cap.top i", tl).hidden = !(n > 2 && i === ref);
        $(".cw-cap.top u", tl).hidden = i !== sound;
        // Orange: differs from the reference; on the reference, differs from any shown tile.
        $(".cw-cap.bot", tl).innerHTML = KEYS.map((k) => {
          const d = i === ref ? T.slice(0, n).some((o) => o[k] !== f[k]) : f[k] !== T[ref][k];
          return `<span class="${d ? "d" : "s"}">${spec(f, k)}</span>`;
        }).join("");
      });
      $$("[data-n]", box).forEach((b) => b.setAttribute("aria-pressed", +b.dataset.n === n));
      $$("[data-mode]", box).forEach((b) => b.setAttribute("aria-pressed", b.dataset.mode === mode));
      $("[data-modes]", box).hidden = n !== 2;
      $$("[data-s]", box).forEach((b) => { const s = +b.dataset.s; b.hidden = s >= n; b.setAttribute("aria-pressed", s === sound); });
      box.classList.toggle("paused", !playing);
      $(".cw-hint", box).textContent = BF.t(mode === "wipe" ? "cmpf.drag" : "cmpf.hint");
      sizeCanvases();
      dirty = true;
    }
    function sizeCanvases() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cans.forEach((cv, i) => {
        if (i >= n) return;
        // a proxy is drawn small and scaled up, so it looks as soft as a 720p copy next to 4K
        const q = T[i].scale || 1, w = Math.round(cv.clientWidth * dpr * q), h = Math.round(cv.clientHeight * dpr * q);
        if (w && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; dirty = true; }
      });
    }
    // One clock for every tile: the scene at time t, drawn into each shown tile.
    function draw() {
      cans.forEach((cv, i) => {
        if (i >= n || !cv.width || (mode === "grid" && big >= 0 && i !== big)) return;
        drawScene(cv.getContext("2d"), cv.width, cv.height, t, T[i]);
      });
    }
    function paintClock() {
      $(".cw-tc", box).textContent = tc(t);
      $(".cw-scrub i", box).style.width = (t / DUR) * 100 + "%";
    }
    function tick(now) {
      raf = requestAnimationFrame(tick);
      if (playing) { t = (t + Math.min(0.1, (now - (last || now)) / 1000)) % DUR; dirty = true; }
      last = now;
      syncVideo();
      if (dirty) { draw(); paintClock(); dirty = false; }
    }
    const setPlaying = (p) => { playing = p; last = 0; layout(); };
    const seek = (frac) => { t = Math.min(DUR - 0.01, Math.max(0, frac * DUR)); dirty = true; };

    // ---- The short story when the section first shows: the first example already in Wipe (owner, 6 Dec), a pointer drags the line.
    const at = (ms, fn) => timers.push(setTimeout(fn, ms));
    const pointTo = (el, dx = 0.5, dy = 0.5) => {
      const b = box.getBoundingClientRect(), r = el.getBoundingClientRect();
      cursor.style.transform = `translate(${r.left - b.left + r.width * dx - 4}px, ${r.top - b.top + r.height * dy - 3}px)`;
    };
    const lineEl = () => $(".cw-wline", box);
    function animateWipe(stops, ms, done) {
      cursor.classList.add("drag");
      const t0 = performance.now(), ease = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
      const step = (now) => {
        if (!story) return;
        const k = Math.min(1, (now - t0) / ms), seg = Math.min(stops.length - 2, Math.floor(k * (stops.length - 1)));
        const local = ease(k * (stops.length - 1) - seg);
        wipe = stops[seg] + (stops[seg + 1] - stops[seg]) * local;
        stage.style.setProperty("--wx", wipe * 100 + "%"); stage.style.setProperty("--wf", wipe);
        pointTo(lineEl(), 0.5, 0.5);
        if (k < 1) requestAnimationFrame(step); else done();
      };
      requestAnimationFrame(step);
    }
    function endStory(handOver) {
      timers.forEach(clearTimeout); timers = [];
      story = null; storyDone = true;
      cursor.classList.remove("on", "press", "drag");
      $$(".press", box).forEach((b) => b.classList.remove("press"));
      if (handOver) box.dataset.touched = "1";
    }
    function playStory() {
      endStory(false);
      storyDone = false;
      stopCycle(); files(EX[0].files); pick(0);
      n = 2; mode = "wipe"; big = -1; ref = 0; wipe = 0.5; t = 0; playing = true; last = 0;
      layout();
      if (still) { playing = false; t = 4; layout(); storyDone = true; return; }
      story = {};
      cursor.classList.add("on");
      pointTo(stage, 0.5, 0.8);
      at(700, () => pointTo(lineEl()));
      at(1400, () => { cursor.classList.add("press");
        animateWipe([0.5, 0.25, 0.75, 0.5], 3000, () => at(250, () => { cursor.classList.remove("press", "drag", "on"); at(400, () => { endStory(false); startCycle(); }); }));
      });
    }
    // Any real interaction takes over from the story.
    box.addEventListener("pointerdown", (e) => { if (e.isTrusted && story && !e.target.closest("[data-replay]")) endStory(true); }, true);

    $$("[data-n]", box).forEach((b) => b.addEventListener("click", () => { files([]); pick(-1); n = +b.dataset.n; big = -1; mode = n === 2 ? "wipe" : "grid"; layout(); }));

    // ---- Examples under the window (owner, 6 Dec): what people compare, one click each. They take turns by themselves
    // after the opening story until the visitor touches the demo.
    function files(first) {
      T = first.concat(NINE.filter((j) => !first.includes(j))).slice(0, 9).map((j) => ALL[j]);
      tiles.forEach((tl, i) => { $(".cw-cap.top b", tl).textContent = T[i].name; cans[i].style.filter = T[i].look; });
    }
    const row = document.createElement("div");
    row.className = "fd-tries cw-tries";
    row.innerHTML = `<span data-k="find.try"></span>${EX.map((ex, k) => `<button type="button" data-ex="${k}" data-k="cmpf.ex.${ex.k}"></button>`).join("")}`;
    box.after(row);
    const pick = (k) => { exAt = k; $$("[data-ex]", row).forEach((b) => b.setAttribute("aria-pressed", +b.dataset.ex === k)); };
    function useSet(k) {
      const ex = EX[k];
      files(ex.files); pick(k);
      n = ex.files.length; mode = ex.mode; big = -1; ref = 0; sound = 0; wipe = 0.5;
      layout();
      stage.animate([{ opacity: 0.6 }, { opacity: 1 }], { duration: 300, easing: "ease-out" });
    }
    let rest = () => {};   // whenVisible's wait, started by the examples row too
    const stopCycle = () => { clearInterval(cycle); cycle = 0; };
    const startCycle = () => { if (!cycle && !still && box.dataset.touched !== "1") cycle = setInterval(() => useSet((exAt + 1) % EX.length), 5000); };
    row.addEventListener("click", (e) => {
      const b = e.target.closest("[data-ex]");
      if (!b) return;
      if (story) endStory(true);
      box.dataset.touched = "1"; stopCycle(); rest();
      useSet(+b.dataset.ex);
    });
    box.addEventListener("pointerdown", (e) => { if (e.isTrusted && !e.target.closest("[data-replay]")) { box.dataset.touched = "1"; stopCycle(); } });
    $$("[data-mode]", box).forEach((b) => b.addEventListener("click", () => { mode = b.dataset.mode; big = -1; layout(); }));
    $$("[data-s]", box).forEach((b) => b.addEventListener("click", () => { sound = +b.dataset.s; layout(); }));
    $(".cw-play", box).addEventListener("click", () => setPlaying(!playing));
    $("[data-replay]", box).addEventListener("click", () => playStory());
    $(".cw-scrub", box).addEventListener("pointerdown", (e) => { const r = e.currentTarget.getBoundingClientRect(); seek((e.clientX - r.left) / r.width); });
    tiles.forEach((tl, i) => {
      tl.addEventListener("click", () => { if (mode === "wipe") return; ref = i; layout(); });
      tl.addEventListener("dblclick", () => { if (mode === "wipe") return; big = big === i ? -1 : i; layout(); });
    });
    // Wipe: click or drag anywhere to move the line (mouse and touch).
    const wipeAt = (e) => { const r = stage.getBoundingClientRect(); wipe = Math.min(0.98, Math.max(0.02, (e.clientX - r.left - 6) / (r.width - 12))); layout(); };
    stage.addEventListener("pointerdown", (e) => {
      if (mode !== "wipe") return;
      wipeAt(e);
      const move = (ev) => wipeAt(ev), up = () => { removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); };
      addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up);
    });
    new ResizeObserver(() => sizeCanvases()).observe(stage);
    pic(AD).decode().then(() => { dirty = true; if (!raf) draw(); }, () => {});
    // each clip shown plays while the demo does, on the demo's clock (scrubbing moves it too); the others wait
    const syncVideo = () => {
      const shown = new Set(T.slice(0, n).map((f) => f.clip));
      for (const [clip, v] of Object.entries(VIDEOS)) {
        const on = raf && playing && shown.has(clip);
        if (on && v.paused) v.play().catch(() => {}); else if (!on && !v.paused) v.pause();
        if (v.duration && Math.abs(v.currentTime - (t % v.duration)) > 0.4) v.currentTime = t % v.duration;
      }
    };

    function render() {
      [...$$("[data-k]", box), ...$$("[data-k]", row)].forEach((el) => (el.textContent = BF.t(el.dataset.k)));
      layout();
    }
    document.addEventListener("langchange", render);
    files(EX[0].files); pick(0);   // already the first example in Wipe before the section shows
    render();
    if (still) { playing = false; layout(); }
    // Runs only while the section is on screen; the story plays once per page view.
    rest = whenVisible(box, () => {
      last = 0;
      if (!raf) raf = requestAnimationFrame(tick);
      if (!storyDone && !story && box.dataset.touched !== "1") playStory();
      else if (storyDone) startCycle();
    }, () => { cancelAnimationFrame(raf); raf = 0; stopCycle(); syncVideo(); });
  }


  // ======================= Inside an archive: Space on a ZIP (Mac 0.403-0.454) =======================
  // The list of what's inside on the left, the picked file previewed on the right, read straight from the
  // archive. Cycles on its own until touched; a click picks a file.
  function zipDemo(box) {
    // mb = the file's size inside the archive (1.2 GB in all; the other files are the grey parts of the strip)
    const FILES = [
      { dir: "Renders", name: "Flycam_PhuQuoc.mp4", meta: "MP4 · 1920×1080 · 0:08", mb: 96, kind: "video", src: "assets/demo/real/drone.mp4" },
      { dir: "Stills", name: "Beach_still.jpg", meta: "JPEG · 5120×2880", mb: 4.1, kind: "image", src: "assets/demo/real/beach.webp" },
      { dir: "Stills", name: "Poster_dunes.png", meta: "PNG · 3840×2160", mb: 7.8, kind: "image", src: "assets/demo/real/dunes.webp" },
      { dir: "Audio", name: "VO_take3.wav", meta: "WAV · 24-bit · 48 kHz · 0:41", mb: 11.8, kind: "audio" },
      { dir: "Docs", name: "Brief_v2.pdf", meta: "PDF · 6 pages", mb: 2.3, kind: "pdf" },
    ];
    const TOTAL = 1200;
    // The archive as a strip of bytes: these five files between other files, each at its share of 1.2 GB
    const MAP = [[null, 210], [0], [null, 160], [1], [2], [null, 330], [3], [null, 250], [4], [null, 128]];
    const mapHTML = MAP.map(([i, size]) => {
      const w = Math.max(1.4, (i == null ? size : FILES[i].mb) / TOTAL * 100);
      return i == null ? `<i class="zd-seg" style="flex:${w} 0 0"></i>`
        : `<i class="zd-seg zd-seg--f zd-seg--${FILES[i].kind}" data-i="${i}" style="flex:${w} 0 0"></i>`;
    }).join("");
    const bars = Array.from({ length: 64 }, (_, i) => Math.round(18 + 70 * Math.abs(Math.sin(i * 0.55) * Math.cos(i * 0.17))));
    // The left side is the List view with the archive unfolded like a folder: Delivery_Final.zip > its folders > files
    const dirs = [...new Set(FILES.map((f) => f.dir))];
    const size = (v) => (v >= 1000 ? (v / 1000).toFixed(1) + " GB" : (Number.isInteger(v) ? v : v.toFixed(1)) + " MB");
    const tw = (open) => `<i class="zd-tw${open ? " open" : ""}" aria-hidden="true"></i>`;
    const list = `<div class="zd-th"><span>Name</span><span>Size</span></div>
      <div class="zd-row zd-root" data-fold>${tw()}<span class="zd-ic zd-ic--zip"></span><b>Delivery_Final.zip</b><span class="zd-sz">1.2 GB</span></div>
      <div class="zd-kids" data-kids><div>${dirs.map((d) => {
        const files = FILES.map((f, i) => [f, i]).filter(([f]) => f.dir === d);
        const sum = files.reduce((n, [f]) => n + f.mb, 0);
        return `<div class="zd-row zd-folder" data-fold>${tw()}<span class="zd-ic zd-ic--folder"></span>${d}<span class="zd-sz">${size(sum)}</span></div>
          <div class="zd-kids" data-kids><div>${files.map(([f, i]) =>
            `<button class="zd-file" data-i="${i}"><span class="zd-ic zd-ic--${f.kind}"></span><span class="zd-fn">${f.name}</span><span class="zd-sz">${size(f.mb)}</span></button>`).join("")}</div></div>`;
      }).join("")}</div></div>`;
    box.innerHTML = `${chrome("Delivery_Final.zip", '<span class="zd-size">ZIP · 1.2 GB</span>')}
      <div class="zd-strip">
        <span class="zd-box" aria-hidden="true"><i></i></span>
        <div class="zd-mapwrap"><div class="zd-maphead"><b>Delivery_Final.zip</b><span>1.2 GB</span><span class="zd-readof"></span></div>
          <div class="zd-map">${mapHTML}</div></div>
        <span class="zd-zero"><b>0</b><span data-k="zip.extracted"></span></span>
      </div>
      <div class="zd-body">
        <nav class="zd-list">${list}</nav>
        <div class="zd-view">
          <div class="zd-pane" data-kind="video"><video muted loop playsinline preload="none" src="${FILES[0].src}"></video></div>
          <div class="zd-pane" data-kind="image"><img alt="" loading="lazy"></div>
          <div class="zd-pane" data-kind="audio"><div class="zd-wave">${bars.map((h) => `<i style="height:${h}%"></i>`).join("")}</div></div>
          <div class="zd-pane" data-kind="pdf"><div class="zd-page"><b>Brief</b><i></i><i></i><i style="width:62%"></i><span class="zd-img"></span><i></i><i style="width:48%"></i></div></div>
          <div class="zd-foot"><b class="zd-name"></b><span class="zd-meta"></span><span class="zd-read" data-k="zip.read"></span></div>
        </div>
      </div>`;
    const video = $("video", box), img = $(".zd-pane[data-kind=image] img", box);
    const dec = (v) => (BF.lang === "en" ? v : v.replace(".", ","));
    const mb = (v) => dec(Number.isInteger(v) ? String(v) : v.toFixed(1)) + " MB";
    let at = 0, auto = null;
    function pick(i) {
      at = i;
      const f = FILES[i];
      $$(".zd-file", box).forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.i === i)));
      $$(".zd-pane", box).forEach((p) => p.classList.toggle("on", p.dataset.kind === f.kind));
      // only this file's bytes light up on the strip, and a scan runs across that part and nowhere else
      $$(".zd-seg--f", box).forEach((g) => {
        const on = +g.dataset.i === i;
        g.classList.toggle("on", on);
        if (on) { g.classList.remove("scan"); void g.offsetWidth; g.classList.add("scan"); }
      });
      const secs = dec(Math.max(0.01, f.mb / 1000).toFixed(2)) + " s";   // about 0.1 s for 100 MB (Mac 0.403)
      $(".zd-readof", box).textContent = BF.t("zip.readof").replace("{a}", mb(f.mb)).replace("{t}", secs);
      if (f.kind === "image") img.src = f.src;
      if (f.kind === "video") { video.preload = "auto"; video.play().catch(() => {}); } else video.pause();
      $(".zd-name", box).textContent = f.name;
      $(".zd-meta", box).textContent = `${f.meta} · ${mb(f.mb)}`;
    }
    const rows = $$("[data-fold]", box);
    const setOpen = (row, open) => { row.querySelector(".zd-tw").classList.toggle("open", open); row.nextElementSibling.classList.toggle("open", open); };
    rows.forEach((row) => row.addEventListener("click", () => setOpen(row, !row.nextElementSibling.classList.contains("open"))));
    let unfolded = false;
    const unfold = () => {
      if (unfolded) return;
      unfolded = true;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return rows.forEach((r) => setOpen(r, true));
      rows.forEach((r, k) => setTimeout(() => setOpen(r, true), 350 + k * 260));   // the zip first, then each folder
    };
    const stop = () => { clearInterval(auto); auto = null; };
    const take = (i) => { box.dataset.touched = "1"; stop(); pick(i); };
    $$(".zd-file", box).forEach((b) => b.addEventListener("click", () => take(+b.dataset.i)));
    $$(".zd-seg--f", box).forEach((g) => g.addEventListener("click", () => take(+g.dataset.i)));
    const render = () => { $$("[data-k]", box).forEach((el) => (el.textContent = BF.t(el.dataset.k))); pick(at); };
    document.addEventListener("langchange", render);
    render();
    whenVisible(box, () => {
      unfold();
      if (FILES[at].kind === "video") video.play().catch(() => {});
      if (!auto && !STILL && box.dataset.touched !== "1") auto = setInterval(() => pick((at + 1) % FILES.length), 2800);
    }, () => { stop(); video.pause(); });
  }

  document.querySelectorAll("[data-zip-demo]").forEach(zipDemo);
  document.querySelectorAll("[data-player-demo]").forEach(playerDemo);
  document.querySelectorAll("[data-compare-demo]").forEach(compareDemo);
  document.querySelectorAll("[data-filter-demo]").forEach(filterDemo);
  document.querySelectorAll("[data-sort-demo]").forEach(sortDemo);
  document.querySelectorAll("[data-media-demo]").forEach(mediaDemo);
  document.querySelectorAll("[data-bg-demo]").forEach(bgDemo);
  document.querySelectorAll("[data-search-demo]").forEach(searchDemo);
})();
