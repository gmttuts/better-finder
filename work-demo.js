// "Made for your work" (#work): one small moving picture per kind of work, drawn here (SVG + CSS, sharp at any size).
// Still by default; a card plays while the pointer is on it (or while it is focused). On a phone (no hover) the card that
// is well in view plays. Reduced motion: always still. main.js renders the cards with an empty <div class="wt" data-wt>.
(function () {
  "use strict";
  const NS = 'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 180" preserveAspectRatio="xMidYMid slice"';
  const loop = 'repeatCount="indefinite"';

  // ---- Motion designer: a layer moving along an eased path, keyframes and a playhead on the timeline ----
  const motionPath = "M34 86 C 84 92, 112 22, 204 30";
  function motion() {
    const rows = [[122, "#5b8cff", [70, 150]], [140, "#b06cff", [70, 120, 200]], [158, "#3fc59a", [100, 200]]];
    return `<svg ${NS}><rect width="240" height="180" fill="#17171d"/>
      <rect x="12" y="10" width="216" height="98" rx="4" fill="#24242c"/>
      <path d="${motionPath}" fill="none" stroke="#ff9f1a" stroke-opacity=".55" stroke-width="1.2" stroke-dasharray="3 3"/>
      <circle cx="34" cy="86" r="2.6" fill="#ff9f1a"/><circle cx="204" cy="30" r="2.6" fill="#ff9f1a"/>
      <g><rect x="-11" y="-11" width="22" height="22" rx="6" fill="#ff9f1a"/>
        <animateMotion dur="2.4s" ${loop} path="${motionPath}" calcMode="spline" keyPoints="0;1;1" keyTimes="0;.75;1" keySplines=".7 0 .2 1;0 0 1 1"/></g>
      ${rows.map(([y, c, keys]) => `<rect x="14" y="${y - 5}" width="40" height="10" rx="2" fill="#33333d"/>
        <rect x="62" y="${y - 5}" width="166" height="10" rx="2" fill="${c}" fill-opacity=".35"/>
        ${keys.map((x) => `<rect x="${x - 3.5}" y="${y - 3.5}" width="7" height="7" fill="#e9e9ef" transform="rotate(45 ${x} ${y})"/>`).join("")}`).join("")}
      <g><line x1="62" y1="114" x2="62" y2="168" stroke="#ff4d4d" stroke-width="1.5"/><path d="M57 112h10l-5 6z" fill="#ff4d4d"/>
        <animateTransform attributeName="transform" type="translate" values="0 0;166 0;166 0" keyTimes="0;.75;1" dur="2.4s" ${loop}/></g>
    </svg>`;
  }

  // ---- Video editor: a timeline with cuts, the program monitor shows the clip under the playhead ----
  function editor() {
    const dur = "4.5s";
    const clips = [["assets/demo/thumbs/sunset.jpg", 0, 0.33], ["assets/demo/thumbs/countdown.jpg", 0.33, 0.62], ["assets/demo/thumbs/ball.jpg", 0.62, 1]];
    const show = (a, b) => {
      const v = a === 0 ? `1;1;0;0` : b === 1 ? `0;0;1;1` : `0;0;1;1;0;0`;
      const kt = a === 0 ? `0;${b};${b};1` : b === 1 ? `0;${a};${a};1` : `0;${a};${a};${b};${b};1`;
      return `<animate attributeName="opacity" values="${v}" keyTimes="${kt}" calcMode="discrete" dur="${dur}" ${loop}/>`;
    };
    const V = [[20, 88, "#5b6cff"], [90, 150, "#7a5bff"], [152, 230, "#5b6cff"]];
    const wave = (x0, x1, y) => { let d = ""; for (let x = x0 + 3; x < x1 - 2; x += 3) { const h = 2 + Math.abs(Math.sin(x * 0.37) * Math.cos(x * 0.11)) * 6; d += `M${x} ${y - h}V${y + h}`; } return d; };
    return `<svg ${NS}><rect width="240" height="180" fill="#141418"/>
      <rect x="47" y="8" width="146" height="84" rx="3" fill="#000"/>
      ${clips.map(([src, a, b], i) => `<image href="${src}" x="50" y="11" width="140" height="78" preserveAspectRatio="xMidYMid slice" opacity="${i === 0 ? 1 : 0}">${show(a, b)}</image>`).join("")}
      <rect x="20" y="104" width="210" height="14" rx="2" fill="#26262e"/>
      ${V.map(([a, b, c]) => `<rect x="${a}" y="104" width="${b - a - 2}" height="14" rx="2" fill="${c}"/><rect x="${a + 4}" y="109" width="${Math.min(30, b - a - 12)}" height="4" rx="1" fill="#fff" fill-opacity=".6"/>`).join("")}
      <rect x="20" y="124" width="210" height="18" rx="2" fill="#2f8f5f"/><path d="${wave(20, 230, 133)}" stroke="#9cf0c4" stroke-width="1.2"/>
      <rect x="20" y="146" width="130" height="18" rx="2" fill="#2f8f5f" fill-opacity=".7"/><path d="${wave(20, 150, 155)}" stroke="#9cf0c4" stroke-opacity=".8" stroke-width="1.2"/>
      <g><line x1="20" y1="98" x2="20" y2="170" stroke="#ff4d4d" stroke-width="1.5"/><path d="M15 96h10l-5 6z" fill="#ff4d4d"/>
        <animateTransform attributeName="transform" type="translate" values="0 0;210 0" dur="${dur}" ${loop}/></g>
    </svg>`;
  }

  // ---- Photographer: culling a shoot with the keys, stars, picks and rejects land one by one ----
  function photo() {
    const dur = 6, n = 6;
    const pics = ["photo/t-mountains", "photo/t-bokeh", "thumbs/countdown", "photo/t-ocean", "photo/t-dunes", "thumbs/sunset-a"];
    const marks = [["★★★★★", "#ffcc33"], ["✕", "#ff5a5a"], ["★★★", "#ffcc33"], ["P", "#3fd07a"], ["★★★★", "#ffcc33"], ["●", "#ff5a5a"]];
    const cell = (i) => [14 + (i % 3) * 73, 20 + Math.floor(i / 3) * 76];
    const at = (i) => ((i + 0.6) / n).toFixed(3);
    const appear = (i) => `<animate attributeName="opacity" values="0;0;1;1" keyTimes="0;${at(i)};${at(i)};1" calcMode="discrete" dur="${dur}s" ${loop}/>`;
    const sel = Array.from({ length: n }, (_, i) => cell(i).map((v) => v - 3).join(" ")).join(";");
    return `<svg ${NS}><rect width="240" height="180" fill="#1d1d22"/>
      ${pics.map((p, i) => { const [x, y] = cell(i); const [m, c] = marks[i];
        return `<g><image href="assets/demo/${p}.jpg" x="${x}" y="${y}" width="66" height="46" preserveAspectRatio="xMidYMid slice"/>
          ${i === 1 ? `<rect x="${x}" y="${y}" width="66" height="46" fill="#1d1d22" opacity="0">${appear(i).replace('0;0;1;1', '0;0;.6;.6')}</rect>` : ""}
          <text x="${x + (m === "P" || m === "●" || m === "✕" ? 33 : 33)}" y="${y + 60}" text-anchor="middle" font-size="${m.length > 1 ? 9 : 10}" font-weight="700" fill="${c}" font-family="-apple-system,system-ui,sans-serif" opacity="0">${m}${appear(i)}</text></g>`; }).join("")}
      <g><rect x="0" y="0" width="72" height="52" rx="3" fill="none" stroke="#ff9f1a" stroke-width="2.2"/>
        <animateTransform attributeName="transform" type="translate" values="${sel}" calcMode="discrete" dur="${dur}s" ${loop}/></g>
    </svg>`;
  }

  // ---- Colourist: log footage on one side, shown as Rec.709 on the other, the split moving across ----
  function colour() {
    const id = "wtlog" + Math.random().toString(36).slice(2, 7);
    return `<svg ${NS}><defs>
        <filter id="${id}f"><feColorMatrix type="saturate" values=".32"/><feComponentTransfer><feFuncR type="linear" slope=".55" intercept=".24"/><feFuncG type="linear" slope=".55" intercept=".24"/><feFuncB type="linear" slope=".55" intercept=".26"/></feComponentTransfer></filter>
        <clipPath id="${id}c"><rect x="0" y="0" width="150" height="180"><animate attributeName="width" values="150;70;190;150" keyTimes="0;.35;.75;1" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1;.45 0 .55 1" dur="5s" ${loop}/></rect></clipPath></defs>
      <image href="assets/demo/photo/mountains.jpg" x="0" y="0" width="240" height="180" preserveAspectRatio="xMidYMid slice"/>
      <g clip-path="url(#${id}c)"><image href="assets/demo/photo/mountains.jpg" x="0" y="0" width="240" height="180" preserveAspectRatio="xMidYMid slice" filter="url(#${id}f)"/></g>
      <g><line x1="150" y1="0" x2="150" y2="180" stroke="#fff" stroke-width="1.5"/><circle cx="150" cy="90" r="7" fill="#fff"/><path d="M147 87l-3 3 3 3M153 87l3 3-3 3" stroke="#333" stroke-width="1.3" fill="none"/>
        <animateTransform attributeName="transform" type="translate" values="0 0;-80 0;40 0;0 0" keyTimes="0;.35;.75;1" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1;.45 0 .55 1" dur="5s" ${loop}/></g>
      <rect x="8" y="8" width="44" height="15" rx="4" fill="#000" fill-opacity=".55"/><text x="30" y="19" text-anchor="middle" font-size="9" font-weight="600" fill="#fff" font-family="-apple-system,system-ui,sans-serif">S-Log3</text>
      <rect x="182" y="8" width="50" height="15" rx="4" fill="#000" fill-opacity=".55"/><text x="207" y="19" text-anchor="middle" font-size="9" font-weight="600" fill="#fff" font-family="-apple-system,system-ui,sans-serif">Rec.709</text>
    </svg>`;
  }

  // ---- Broadcast engineer: bars, the running timecode, reel and title ----
  function broadcast() {
    const bars = ["#c0c0c0", "#c0c000", "#00c0c0", "#00c000", "#c000c0", "#c00000", "#0000c0"];
    const rev = ["#0000c0", "#131313", "#c000c0", "#131313", "#00c0c0", "#131313", "#c0c0c0"];
    const w = 240 / 7;
    return `<svg ${NS}><rect width="240" height="180" fill="#0b0b0d"/>
      ${bars.map((c, i) => `<rect x="${i * w}" y="0" width="${w + 0.5}" height="92" fill="${c}"/>`).join("")}
      ${rev.map((c, i) => `<rect x="${i * w}" y="92" width="${w + 0.5}" height="10" fill="${c}"/>`).join("")}
      <text class="wt-tc" x="120" y="140" text-anchor="middle" font-size="27" font-weight="600" fill="#f4f4f6" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" letter-spacing="1">10:00:12:08</text>
      <text x="120" y="162" text-anchor="middle" font-size="9.5" fill="#9a9aa4" font-family="-apple-system,system-ui,sans-serif">REEL A012 · Evening_News · 25 fps</text>
    </svg>`;
  }

  // ---- 3D artist: a model with a UV checker turning on a grid floor (CSS 3D) ----
  function three() {
    const faces = ["front", "back", "right", "left", "top", "bottom"];
    return `<div class="wt-3d"><div class="wt-floor"></div><div class="wt-cube">${faces.map((f) => `<i class="wt-f wt-${f}"></i>`).join("")}</div>
      <span class="wt-tag">UV checker</span></div>`;
  }

  // ---- Graphic designer: a page with crop marks and bleed, a variable font sweeping its weight ----
  function design() {
    const m = (x, y, dx, dy) => `<path d="M${x + dx * 6} ${y}h${dx * 14}M${x} ${y + dy * 6}v${dy * 14}" stroke="#222" stroke-width=".8"/>`;
    return `<div class="wt-paper"><svg ${NS}><rect width="240" height="180" fill="#f4f1ea"/>
        <rect x="40" y="26" width="160" height="128" fill="#fff"/>
        <rect x="34" y="20" width="172" height="140" fill="none" stroke="#e5484d" stroke-width=".8" stroke-dasharray="3 2"/>
        ${m(40, 26, -1, -1)}${m(200, 26, 1, -1)}${m(40, 154, -1, 1)}${m(200, 154, 1, 1)}
        <text x="48" y="146" font-size="8" fill="#8a8a92" font-family="-apple-system,system-ui,sans-serif">CMYK · 300 dpi · bleed 3 mm</text></svg>
      <b class="wt-aa">Aa</b><span class="wt-axis"><i></i></span></div>`;
  }

  // ---- Sound engineer: a waveform played through, level meters moving ----
  function sound() {
    let d = "";
    for (let i = 0; i < 64; i++) {
      const x = 14 + i * 3.1, env = Math.sin(i / 63 * Math.PI) * 0.6 + 0.4;
      const h = (6 + Math.abs(Math.sin(i * 0.9) * Math.cos(i * 0.23)) * 34) * env;
      d += `M${x.toFixed(1)} ${(88 - h).toFixed(1)}V${(88 + h).toFixed(1)}`;
    }
    const id = "wtsnd" + Math.random().toString(36).slice(2, 7);
    const meter = (x, vals) => `<rect x="${x}" y="30" width="7" height="116" rx="2" fill="#26262e"/>
      <rect x="${x}" y="80" width="7" height="66" rx="2" fill="url(#${id}g)"><animate attributeName="y" values="${vals.map((v) => 146 - v).join(";")}" dur="1.6s" ${loop}/><animate attributeName="height" values="${vals.join(";")}" dur="1.6s" ${loop}/></rect>`;
    return `<svg ${NS}><defs><clipPath id="${id}c"><rect x="0" y="0" width="120" height="180"><animate attributeName="width" values="14;213" dur="4s" ${loop}/></rect></clipPath>
        <linearGradient id="${id}g" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#3fd07a"/><stop offset=".7" stop-color="#ffd23f"/><stop offset="1" stop-color="#ff5a3d"/></linearGradient></defs>
      <rect width="240" height="180" fill="#121216"/>
      <path d="${d}" stroke="#4a4f66" stroke-width="1.8" stroke-linecap="round"/>
      <path d="${d}" stroke="#5ec8ff" stroke-width="1.8" stroke-linecap="round" clip-path="url(#${id}c)"/>
      <g><line x1="120" y1="38" x2="120" y2="138" stroke="#fff" stroke-width="1.3"/><animateTransform attributeName="transform" type="translate" values="-106 0;93 0" dur="4s" ${loop}/></g>
      ${meter(216, [60, 92, 70, 104, 80, 96, 66, 60])}${meter(226, [52, 84, 96, 72, 100, 78, 90, 52])}
      <text x="14" y="160" font-size="9.5" fill="#9a9aa4" font-family="-apple-system,system-ui,sans-serif">48 kHz · 24-bit · 120 BPM · A minor</text>
    </svg>`;
  }

  // ---- Game designer: a grid of sharp pixel-art sprites (Aseprite, PNG), the picked one plays its frames ----
  function game() {
    const P = { g: "#5ce08a", G: "#2f9a5a", e: "#14202b", y: "#ffd23f", Y: "#c99400", r: "#ff5a5a", R: "#b83232", w: "#ffffff",
      b: "#8a5a2b", B: "#5e3a17", s: "#cfd6e4", S: "#7d8799", p: "#c58cff", P: "#7a4bd1", t: "#3fbf6a", T: "#22663b" };
    // each sprite: 8x8 frames (rows of palette letters, "." = clear)
    const SPR = [
      { name: "slime.aseprite", f: [["........","..gggg..",".gggggg.","ggeggegg","gggggggg","gggggggg",".GGGGGG.","........"],
                                    ["........","........","..gggg..",".gggggg.","ggeggegg","gggggggg","GGGGGGGG","........"]] },
      { name: "coin.png", f: [["..yyyy..",".yYYYYy.","yYyyyyYy","yYyYYyYy","yYyYYyYy","yYyyyyYy",".yYYYYy.","..yyyy.."],
                              ["...yy...","...yY...","...yY...","...yY...","...yY...","...yY...","...yY...","...yy..."]] },
      { name: "heart.png", f: [["........",".rr..rr.","rwrrrrrr","rrrrrrrr","rrrrrrrr",".rrrrrr.","..rrrr..","...RR..."],
                               [".rr..rr.","rwrrrrrr","rrrrrrrr","rrrrrrrr","rrrrrrrr",".rrrrrr.","..rrrr..","...RR..."]] },
      { name: "sword.aseprite", f: [["......ss",".....sSs","....sSs.","...sSs..","b.sSs...",".bBs....","..bB....",".b..b..."]] },
      { name: "chest.png", f: [["........",".bbbbbb.","bBBBBBBb","bbbyybbb","bBByYBBb","bBBBBBBb","bbbbbbbb","........"]] },
      { name: "tree.png", f: [["...tt...","..tttt..",".tttTtt.","tttTtttt",".tTtttT.","..tttt..","...bb...","...bb..."]] },
    ];
    const px = 5, frame = (rows, ox, oy) => rows.map((r, y) => [...r].map((c, x) => c === "." ? "" :
      `<rect x="${ox + x * px}" y="${oy + y * px}" width="${px}" height="${px}" fill="${P[c]}"/>`).join("")).join("");
    const cell = (i) => [14 + (i % 3) * 73, 14 + Math.floor(i / 3) * 80];
    const tiles = SPR.map((sp, i) => {
      const [x, y] = cell(i), ox = x + 13, oy = y + 6;
      let art;
      if (sp.f.length > 1) {
        // two frames swapped in steps (no tweening: pixel art)
        art = sp.f.map((rows, k) => `<g opacity="${k ? 0 : 1}"><animate attributeName="opacity" values="${k ? "0;1" : "1;0"}" dur=".5s" calcMode="discrete" ${loop}/>${frame(rows, ox, oy)}</g>`).join("");
      } else art = frame(sp.f[0], ox, oy);
      return `<rect x="${x}" y="${y}" width="66" height="52" rx="4" fill="#2a2a31"/>${art}
        <text x="${x + 33}" y="${y + 64}" text-anchor="middle" font-size="7.5" fill="#bdbdc6" font-family="-apple-system,system-ui,sans-serif" shape-rendering="auto">${sp.name}</text>`;
    }).join("");
    const sel = [0, 1, 2].map((i) => cell(i).map((v) => v - 2).join(" ")).join(";");
    return `<svg ${NS} shape-rendering="crispEdges"><rect width="240" height="180" fill="#1d1d22"/>${tiles}
      <g><rect x="0" y="0" width="70" height="56" rx="5" fill="none" stroke="#5b8cff" stroke-width="2"/>
        <animateTransform attributeName="transform" type="translate" values="${sel}" calcMode="discrete" dur="3s" ${loop}/></g>
    </svg>`;
  }

  // ---- App developer: code typing in, then the build succeeds for both chips ----
  function dev() {
    const dur = 5;
    const lines = [[0, [["#ff7ab2", 34], ["#dabaff", 52]]], [0, [["#ff7ab2", 22], ["#6bdfff", 40], ["#fff", 14]]], [12, [["#ff7ab2", 26], ["#fc6a5d", 70]]],
      [12, [["#6bdfff", 44], ["#fff", 30]]], [12, [["#ff7ab2", 30], ["#d0bf69", 18]]], [0, [["#fff", 8]]]];
    let out = "";
    lines.forEach(([ind, toks], i) => {
      const y = 42 + i * 14, t0 = (i * 0.1).toFixed(2), t1 = (i * 0.1 + 0.1).toFixed(2);
      out += `<text x="16" y="${y + 6}" font-size="7.5" fill="#6c6c78" font-family="ui-monospace,Menlo,monospace">${i + 1}</text>`;
      let x = 34 + ind;
      toks.forEach(([c, w]) => { out += `<rect x="${x}" y="${y}" width="${w}" height="7" rx="2" fill="${c}" fill-opacity=".9"/>`; x += w + 5; });
      out += `<rect x="${34 + ind}" y="${y - 1}" width="200" height="9" fill="#1f1f24"><animate attributeName="x" values="${34 + ind};${34 + ind};${x};${x}" keyTimes="0;${t0};${t1};1" dur="${dur}s" ${loop}/></rect>`;
    });
    const show = (a) => `<animate attributeName="opacity" values="0;0;1;1" keyTimes="0;${a};${a};1" calcMode="discrete" dur="${dur}s" ${loop}/>`;
    // The files of an Xcode project scroll by, then Space on the built app: its card (version, bundle id, both chips, signed)
    const F = "-apple-system,system-ui,sans-serif";
    return `<svg ${NS}><rect width="240" height="180" fill="#1f1f24"/><rect width="240" height="26" fill="#2a2a31"/>
      <circle cx="12" cy="13" r="3" fill="#ff5f57"/><circle cx="22" cy="13" r="3" fill="#febc2e"/><circle cx="32" cy="13" r="3" fill="#28c840"/>
      <text x="120" y="16.5" text-anchor="middle" font-size="7.5" fill="#bdbdc6" font-family="${F}">Info.plist</text>
      ${out}
      <g opacity="0">${show(0.7)}
        <rect x="46" y="58" width="148" height="92" rx="10" fill="#2b2b31" stroke="#44444c"/>
        <rect x="58" y="70" width="30" height="30" rx="8" fill="#5b8cff"/><rect x="66" y="78" width="14" height="14" rx="3.5" fill="#fff" fill-opacity=".9"/>
        <text x="96" y="81" font-size="9" font-weight="600" fill="#f2f2f4" font-family="${F}">MyApp.app</text>
        <text x="96" y="93" font-size="7" fill="#9a9aa4" font-family="${F}">Version 2.4.1 (418)</text>
        <text x="58" y="116" font-size="7" fill="#9a9aa4" font-family="${F}">com.studio.myapp</text>
        <rect x="58" y="124" width="42" height="13" rx="6.5" fill="#3a3a42"/><text x="79" y="133" text-anchor="middle" font-size="6.5" fill="#e6e6ea" font-family="${F}">arm64</text>
        <rect x="104" y="124" width="44" height="13" rx="6.5" fill="#3a3a42"/><text x="126" y="133" text-anchor="middle" font-size="6.5" fill="#e6e6ea" font-family="${F}">x86_64</text>
        <text x="182" y="133" text-anchor="end" font-size="7" font-weight="600" fill="#3fd07a" font-family="${F}">✓ Signed</text></g>
    </svg>`;
  }

  const SCENES = { motion, video: editor, photo, colour, broadcast, "3d": three, design, sound, game, dev };
  // The still frame shown before playing (seconds into each SVG's timeline): a moment that reads well on its own
  const STILL = { motion: 1.1, video: 1.9, photo: 5.95, colour: 0, broadcast: 0, sound: 2.2, game: 0, dev: 4.9 };

  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const noHover = matchMedia("(hover: none)");

  // Running timecode for the broadcast card (25 fps), only while it plays
  function startTC(box) {
    const el = box.querySelector(".wt-tc");
    if (!el || box.__tc) return;
    let f = 12 * 25 + 8;
    box.__tc = setInterval(() => {
      f++;
      const p = (n) => String(n).padStart(2, "0");
      el.textContent = `10:${p(Math.floor(f / 1500) % 60)}:${p(Math.floor(f / 25) % 60)}:${p(f % 25)}`;
    }, 40);
  }

  function play(box, on) {
    if (on && reduce.matches) return;
    if (!!box.__on === on) return;
    box.__on = on;
    box.classList.toggle("on", on);
    box.querySelectorAll("svg").forEach((s) => { try { on ? s.unpauseAnimations() : s.pauseAnimations(); } catch {} });
    if (on) startTC(box); else { clearInterval(box.__tc); box.__tc = null; }
  }

  let io = null;
  function fill() {
    if (io) io.disconnect();
    io = noHover.matches ? new IntersectionObserver((es) => es.forEach((e) => play(e.target, e.intersectionRatio > 0.75)), { threshold: [0, 0.75, 1] }) : null;
    document.querySelectorAll("[data-wt]").forEach((box) => {
      if (!box.firstChild) {
        const f = SCENES[box.dataset.wt];
        if (!f) return;
        box.innerHTML = f();
        box.querySelectorAll("svg").forEach((s) => { try { s.pauseAnimations(); s.setCurrentTime(STILL[box.dataset.wt] || 0); } catch {} });
        const card = box.closest(".work-card") || box;
        card.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") play(box, true); });
        card.addEventListener("pointerleave", () => play(box, false));
        card.addEventListener("focusin", () => play(box, true));
        card.addEventListener("focusout", () => play(box, false));
      }
      if (io) io.observe(box);
    });
  }
  document.addEventListener("langchange", fill);
  fill();
})();
