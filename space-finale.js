// The closing scene (owner, 21 Nov): no buttons, only Space. The Better Explora icon keeps pressing the Space key in the
// title, and every press throws a viewer out of the key: a video playing, a RAW photo, a Photoshop file with its layers,
// a sound wave, a 3D model, code, a PDF. They fan out above the title; after the seventh they fall back into the key.
// The visitor can join in: click / tap the key, or press Space while this part is on screen.
(() => {
  const box = document.querySelector("[data-space-show]");
  if (!box) return;
  const stage = box.querySelector(".es-stage");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const bars = (n) => Array.from({ length: n }, (_, i) => `<i style="--d:${(i * 0.137) % 1}s;--h:${30 + Math.round(60 * Math.abs(Math.sin(i * 1.7)))}%"></i>`).join("");
  const FILES = [
    { k: "video", name: "Leader_v2.mp4", body: `<video src="assets/demo/hd/countdown.mp4" muted loop playsinline preload="none"></video><span class="es-tc">00:00:04:12</span>` },
    { k: "raw", name: "Coast_0412.ARW", body: `<img src="assets/demo/photo/mountains.jpg" alt=""><span class="es-histo"></span>` },
    { k: "psd", name: "Poster.psd", body: `<img src="assets/demo/photo/dunes.jpg" alt=""><span class="es-layers"><b></b><b></b><b></b><b></b></span>` },
    { k: "wav", name: "VO_take3.wav", body: `<span class="es-wave">${bars(34)}</span>` },
    { k: "3d", name: "Robot.glb", body: `<span class="es-cube"><i></i><i></i><i></i><i></i><i></i><i></i></span>` },
    { k: "code", name: "App.swift", body: `<span class="es-code"><b style="--w:46%"></b><b style="--w:70%;--c:#c678dd"></b><b style="--w:58%;--i:1"></b><b style="--w:80%;--i:1;--c:#98c379"></b><b style="--w:40%;--i:2"></b><b style="--w:64%;--i:1;--c:#e5c07b"></b><b style="--w:30%"></b></span>` },
    { k: "pdf", name: "Brief_v2.pdf", body: `<span class="es-page"><b></b><i></i><i></i><i></i><i style="width:60%"></i><i></i><i style="width:75%"></i></span>` },
  ];
  const N = FILES.length;
  const card = (f) => {
    const el = document.createElement("div");
    el.className = `es-card es-card--${f.k}`;
    el.innerHTML = `<div class="es-bar"><i></i><i></i><i></i><span>${f.name}</span></div><div class="es-body">${f.body}</div>`;
    return el;
  };
  // Slot i of the fan: spread left to right, tilted, the outer ones a little lower
  const slot = (i) => {
    const c = i - (N - 1) / 2, w = stage.clientWidth;
    const cw = shown[0]?.offsetWidth || 240;
    const step = Math.min(cw * 0.62, (w - cw * 1.45) / (N - 1));
    return `translate(calc(-50% + ${Math.round(c * step)}px), ${Math.round(c * c * 6)}px) rotate(${c * 5}deg)`;
  };
  // Where the key is, as a point in the stage (cards fly out of it and fall back into it)
  const fromKey = () => {
    const k = box.querySelector(".spk-key"), s = stage.getBoundingClientRect();
    if (!k) return "translate(-50%, 120px) scale(.2)";
    const r = k.getBoundingClientRect();
    return `translate(calc(-50% + ${Math.round(r.left + r.width / 2 - (s.left + s.width / 2))}px), ${Math.round(r.top - s.bottom + 20)}px) scale(.15) rotate(0deg)`;
  };

  // The fan fills fast when the scene comes on screen, so it never sits half empty. After that every press "opens"
  // the next file: its card lifts out of the fan and grows. After a full round the cards fall back into the key and
  // burst out again.
  let shown = [], busy = false, active = -1;
  const place = (el, i, on) => {
    // the open file comes to the front, in the middle, bigger (like the viewer window opening)
    el.style.transform = on ? "translate(-50%, 22px) scale(1.22)" : slot(i);
    el.style.zIndex = on ? 50 : i + 1;
    el.classList.toggle("on", on);
  };
  function spawn() {
    const i = shown.length, el = card(FILES[i]);
    el.style.zIndex = i + 1;
    stage.appendChild(el);
    shown.push(el);
    el.querySelector("video")?.play().catch(() => {});
    el.style.opacity = 1;
    if (reduce) return place(el, i, false);
    const a = el.animate([{ transform: fromKey(), opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: slot(i), opacity: 1 }],
      { duration: 460, easing: "cubic-bezier(.2, 1.3, .4, 1)" });
    place(el, i, false);
    return a;
  }
  function fill() {
    busy = true;
    shown.forEach((el, i) => place(el, i, false));
    for (let k = 0; k < N; k++) setTimeout(() => { hit(); spawn(); if (k === N - 1) busy = false; }, reduce ? 0 : k * 120);
  }
  function collapse() {
    busy = true; active = -1;
    const to = fromKey(), old = shown;
    shown = [];
    old.slice().reverse().forEach((el, k) => {
      el.animate([{ transform: el.style.transform, opacity: 1 }, { transform: to, opacity: 0 }],
        { duration: 300, delay: k * 35, easing: "cubic-bezier(.5, 0, .8, .4)", fill: "forwards" }).onfinish = () => el.remove();
    });
    setTimeout(fill, 300 + N * 35);
  }
  const hit = () => { const s = box.querySelector(".spk"); if (s) { s.classList.remove("hit"); void s.offsetWidth; s.classList.add("hit"); } };

  // One press of the key: the icon comes down, the key sinks, and the next file opens
  function press() {
    if (busy) return;
    if (!shown.length) return fill();
    hit();
    setTimeout(() => {
      if (busy) return;   // a second quick press after the last file already started the collapse
      if (active >= 0 && shown[active]) place(shown[active], active, false);
      if (active === N - 1) return collapse();
      active++;
      place(shown[active], active, true);
    }, reduce ? 0 : 180);
  }

  // Auto-play while on screen; a visitor's own press holds it for a few seconds
  let timer = 0, visible = false, holdUntil = 0;
  const loop = () => { if (Date.now() >= holdUntil) press(); };
  const run = (on) => {
    clearInterval(timer); timer = 0;
    if (on && !reduce) { timer = setInterval(loop, 950); if (!shown.length) setTimeout(press, 200); }
  };
  const mine = () => { holdUntil = Date.now() + 3000; press(); };

  // The key is a button (re-made each time the language changes)
  const wire = () => {
    const s = box.querySelector(".spk");
    if (!s || s.dataset.wired) return;
    s.dataset.wired = "1";
    s.setAttribute("role", "button");
    s.setAttribute("tabindex", "0");
    s.setAttribute("aria-label", "Space");
    s.addEventListener("click", mine);
    s.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); mine(); } });
  };
  wire();
  document.addEventListener("langchange", () => requestAnimationFrame(wire));
  // Space anywhere while this part is on screen (not when typing or on another control)
  document.addEventListener("keydown", (e) => {
    if (e.code !== "Space" || !visible || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target;
    if (t.closest?.("input, textarea, select, button, a, summary, [contenteditable]") && !t.closest(".spk")) return;
    e.preventDefault();
    mine();
  });

  if (!("IntersectionObserver" in window)) { visible = true; return run(true); }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(visible); }, { threshold: 0.45 }).observe(box);
  if (reduce) for (let i = 0; i < N; i++) spawn();   // reduced motion: the whole fan, still
  addEventListener("resize", () => shown.forEach((el, i) => { place(el, i, i === active); }));
})();
