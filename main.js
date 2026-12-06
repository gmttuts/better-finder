// Shared by every page. Fills the page from content.js and data/changelog.js. One design: the light one, with a dark
// mode from the footer's colour switch (owner, 6 Dec: the dark A design and the A / B switcher are gone).
// A page only needs the data-* hooks it uses; missing sections are skipped.
(() => {
  const S = window.SITE;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const each = (sel, fn) => $$(sel).forEach(fn);

  // ---------- Language: English unless the browser's main language is Vietnamese or the visitor is in Vietnam (time zone) ----------
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  };
  // en and vi live in content.js; the others are loaded on demand from assets/lang/<code>.js, which add <code> to every
  // { en, vi } pair (anything missing falls back to English).
  const LANGS = [["en", "English"], ["vi", "Tiếng Việt"], ["zh", "简体中文"], ["ja", "日本語"], ["ko", "한국어"],
    ["es", "Español"], ["fr", "Français"], ["de", "Deutsch"], ["pt", "Português"]];
  const CODES = LANGS.map((l) => l[0]);
  // First visit (owner, 6 Dec): Vietnamese in GMT+7, English everywhere else, whatever the browser's language.
  // Only a language picked in the menu is remembered ("bf.lang.pick"; the old "bf.lang" also kept automatic picks).
  function detectLang() {
    return new Date().getTimezoneOffset() === -420 ? "vi" : "en";
  }
  // ---------- Colour mode (owner, 21 Nov): Light by default; the footer switch picks Light, Dark or Auto (the system's).
  // The <head> sets data-theme before the page draws; the Docs page keeps following the system until docs.css learns it.
  const root = document.documentElement;
  // Draft pages (speed.html, try.html) are linked only when the site runs on this Mac
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) root.classList.add("is-local");
  const THEMES = ["light", "dark", "auto"];
  const docsPage = !!document.querySelector(".docs-page");
  let theme = store.get("bf.theme");
  if (!THEMES.includes(theme)) theme = docsPage ? "auto" : "light";
  root.dataset.theme = theme;
  // ---------- Footer (owner, 6 Dec, after tryburrow.app): the name and one line on the left, link columns on the right,
  // then the year and the colour switch under a line. Built here once for every page with <footer data-site-foot>.
  const home = /(^|\/)(index\.html)?$/.test(location.pathname) ? "" : "index.html";
  const hasNotes = !!document.querySelector("[data-releases-modal]");
  each("[data-site-foot]", (f) => {
    const a = (href, key, extra = "") => `<a href="${href}" data-i18n="${key}"${extra}></a>`;
    const work = (S.work || []).slice(0, 5).map((w) => `<a href="${home}#work-${w.id}" data-work-name="${w.id}"></a>`).join("");
    f.innerHTML = `<div class="foot-main">
        <div class="foot-brand"><a class="brand" href="${home || "#top"}"><img src="assets/icon-2026-64.png" alt="" width="26" height="26">Better Explora</a><p data-i18n="footer.made"></p></div>
        <nav class="foot-cols">
          <div><p data-i18n="foot.product"></p>${a(home + "#see", "nav.features")}${a("install.html", "nav.download")}${hasNotes ? a("#", "nav.new", " data-releases-open") : ""}${a("docs.html", "nav.docs")}</div>
          <div><p data-i18n="nav.work"></p>${work}${a(home + "#work", "foot.allwork")}</div>
          <div><p data-i18n="nav.compare"></p>${a(home + "#compare", "nav.vs")}${a("pricing.html", "foot.freepro")}${a("try.html", "nav.try", ' class="nav-draft"')}${a("speed.html", "nav.speed", ' class="nav-draft"')}</div>
          <div><p data-i18n="foot.community"></p>${a("https://discord.gg/WwqzCSWnWw", "nav.discord")}${a("feedback.html", "nav.feedback")}${a("https://github.com/gmttuts/better-finder/issues", "nav.issues")}</div>
          <div><p data-i18n="foot.buying"></p>${a(home + "#pricing", "nav.pricing")}${a("refunds.html", "foot.refunds")}${a("terms.html", "foot.terms")}${a("privacy.html", "foot.privacy")}${a("mailto:hello@dezi.gallery", "foot.contact")}</div>
        </nav>
      </div>
      <div class="foot-bottom"><span class="fine">© <span data-year></span> Better&nbsp;Explora</span></div>`;
  });
  if (!docsPage) each(".footer", (f) => {
    (f.querySelector(".foot-bottom") || f).insertAdjacentHTML("beforeend", `<div class="theme-pick" role="group" data-i18n-label="theme.label">${THEMES.map((k) =>
      `<button type="button" data-theme-set="${k}" aria-pressed="${k === theme}" data-i18n-label="theme.${k}"><i class="tp-ic tp-ic--${k}" aria-hidden="true"></i></button>`).join("")}</div>`);
    f.querySelectorAll("[data-theme-set]").forEach((b) => b.addEventListener("click", () => {
      theme = b.dataset.themeSet;
      root.dataset.theme = theme;
      store.set("bf.theme", theme);
      $$("[data-theme-set]").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.themeSet === theme)));
    }));
  });

  const urlLang = new URLSearchParams(location.search).get("lang");
  let lang = urlLang || store.get("bf.lang.pick") || detectLang();
  if (!CODES.includes(lang)) lang = "en";
  const wanted = lang;
  const loaded = new Set(["en", "vi"]);
  if (!loaded.has(lang)) lang = "en";   // English until the language file arrives
  // Puts one language file's strings into SITE (paths joined by U+241F, as scripts/i18n writes them)
  function mergeLang(code) {
    const pack = (window.SITE_LANG || {})[code];
    if (!pack) return;
    for (const [path, value] of Object.entries(pack)) {
      let o = S;
      for (const k of path.split("\u241F")) { if (o == null) break; o = o[k]; }
      if (o && typeof o === "object" && "en" in o) o[code] = value;
    }
    loaded.add(code);
  }
  function useLang(code, picked) {
    if (picked) store.set("bf.lang.pick", code);
    if (loaded.has(code)) { lang = code; applyLang(); return; }
    const sc = Object.assign(document.createElement("script"), { src: `assets/lang/${code}.js` });
    sc.onload = () => { mergeLang(code); lang = code; applyLang(); };
    document.head.appendChild(sc);
  }
  // On touch screens (no hover) a text may have a ".touch" version ("Drag across to scrub" instead of "Hover to scrub")
  const TOUCH = matchMedia("(hover: none)").matches;
  const t = (key) => { if (TOUCH && S.text[key + ".touch"]) key += ".touch"; return (S.text[key] || {})[lang] ?? (S.text[key] || {}).en ?? key; };
  const tv = (v) => (v && typeof v === "object" ? v[lang] ?? v.en : v);

  function applyLang() {
    document.documentElement.lang = lang;
    each("[data-i18n]", (el) => { el.innerHTML = t(el.dataset.i18n); });
    each("[data-i18n-label]", (el) => { el.setAttribute("aria-label", t(el.dataset.i18nLabel)); if (el.matches("button")) el.title = t(el.dataset.i18nLabel); });
    // "Press Space on your own files": the word Space becomes a key the app icon keeps pressing (every language keeps "Space")
    each("[data-space-key]", (el) => { el.innerHTML = el.innerHTML.replace("Space",
      '<span class="spk"><img class="spk-icon" src="assets/icon-2026-64.png" alt="" width="64" height="64"><kbd class="spk-key">Space</kbd></span>'); });
    each("[data-lang]", (b) => b.setAttribute("aria-pressed", b.dataset.lang === lang));
    // Phone / tablet menu (≤ 900 px): the nav links open in a sheet under the bar; a link or Esc closes it
  each("[data-nav-toggle]", (b) => {
    const nav = b.closest(".nav");
    const set = (on) => { nav.classList.toggle("open", on); b.setAttribute("aria-expanded", String(on)); };
    b.addEventListener("click", () => set(!nav.classList.contains("open")));
    nav.querySelectorAll(".links a").forEach((a) => a.addEventListener("click", () => set(false)));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") set(false); });
  });
  each("[data-lang-select]", (sel) => { sel.value = lang; });
    each("[data-requires]", (el) => { el.textContent = `${tv(S.download.requires)} · ${S.download.size}`; });
    each("[data-desk-requires]", (el) => { el.textContent = tv((S.desktop || {}).requires); });
    renderHeroDownload();
    each(".shot-missing span", (el) => { el.textContent = t("shot.missing"); });
    renderFeatures();
    renderWork();
    renderDesktopNext();
    renderCompare();
    renderPricing();
    renderSoon();
    renderReleases();
    renderQuotes();
    renderDemoHints();
    // "Kicker. Title" headings: the ". " between the two spans reads oddly in Chinese, Japanese and Korean
    const cjk = ["zh", "ja", "ko"].includes(lang);
    each("h2", (h) => h.childNodes.forEach((n) => {
      if (n.nodeType !== 3) return;
      if (n.__dot === undefined && /^\.\s$/.test(n.nodeValue)) n.__dot = n.nodeValue;
      if (n.__dot !== undefined) n.nodeValue = cjk ? "\u3000" : n.__dot;
    }));
    window.BF.lang = lang;
    document.dispatchEvent(new CustomEvent("langchange", { detail: lang }));
  }
  each("[data-lang]", (b) => b.addEventListener("click", () => useLang(b.dataset.lang, true)));
  each("[data-lang-select]", (sel) => {
    sel.innerHTML = LANGS.map(([c, n]) => `<option value="${c}">${n}</option>`).join("");
    sel.value = lang;
    sel.addEventListener("change", () => useLang(sel.value, true));
  });
  // No word alone on the last line: where "text-wrap: pretty" can't help (long words, narrow cards), the last two words of
  // a block are joined with a no-break space, but only when they are short together (so nothing overflows on a phone).
  const GLUE = "main p, main li, main dd, main summary, main figcaption, footer p, footer span, [data-docs-body] p, [data-docs-body] li";
  const measure = document.createElement("canvas").getContext("2d");
  function glue(root = document) {
    root.querySelectorAll(GLUE).forEach((el) => {
      if (el.closest(".vd, .fd, .sv, .mbp, nav, pre")) return;
      const nodes = [];
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n; (n = w.nextNode()); ) nodes.push(n);
      let tail = 0;
      for (let i = nodes.length - 1; i >= 0; i--) {
        const n = nodes[i], data = i === nodes.length - 1 ? n.data.replace(/\s+$/, "") : n.data;
        const at = n.parentElement.closest("code, kbd, a, b") && n.parentElement !== el ? -1 : data.lastIndexOf(" ");
        if (at < 0) { tail += data.length; if (tail > 22) return; continue; }
        if (tail + data.length - at > 22 || !data.slice(0, at).trim() && i === 0) return;
        if (data.slice(at).includes("\u00a0")) return;   // already joined
        // the joined words must fit inside the block, measured with its font (narrow table cells on a phone would grow otherwise)
        const cs = getComputedStyle(el), box = el.clientWidth ? el : el.parentElement, bs = getComputedStyle(box);
        measure.font = cs.font;
        const room = box.clientWidth - parseFloat(bs.paddingLeft) - parseFloat(bs.paddingRight);
        const joined = measure.measureText(el.textContent.trimEnd().slice(-(tail + data.length - at))).width;
        if (joined > room * 0.9) return;
        n.data = n.data.slice(0, at) + "\u00a0" + n.data.slice(at + 1);
        return;
      }
    });
  }
  document.addEventListener("langchange", () => requestAnimationFrame(() => glue()));

  // A demo stops its automatic run when the visitor takes over, and starts it again once they have left it alone for a
  // few seconds (owner, 6 Dec: after a click on an arrow the examples stood still for good). Moving the pointer in the
  // demo resets the wait; a text field with focus in it keeps it waiting. A focused button does not (owner, 6 Dec: after
  // the arrow keys the › kept its focus ring and the run never came back). Returns the function that starts the wait,
  // for controls outside the demo.
  function idle(el, resume, ms = 7000) {
    let quiet = 0;
    const later = () => {
      clearTimeout(quiet);
      quiet = setTimeout(() => (el.querySelector("input:focus, textarea:focus, [contenteditable]:focus") ? later() : ((quiet = 0), resume())), ms);
    };
    el.addEventListener("pointerdown", later);
    el.addEventListener("keydown", later);
    el.addEventListener("pointermove", () => quiet && later());
    el.addEventListener("wheel", () => quiet && later(), { passive: true });
    return later;
  }

  // For views-demo.js / feature-demos.js / space-demo.js (loaded after this file).
  window.BF = { t, lang, glue, idle };

  // ---------- Download + version + stats ----------
  each("[data-download]", (a) => { a.href = S.download.file; a.setAttribute("download", ""); });
  each("[data-version]", (el) => { el.textContent = "v" + S.download.version; });
  each("[data-year]", (el) => { el.textContent = new Date().getFullYear(); });

  // ---------- Windows / Linux (shown once a version is released: content.js desktop.version) ----------
  const D = S.desktop || {};
  const os = (() => {
    const p = ((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || navigator.userAgent || "").toLowerCase();
    if (/android|iphone|ipad|ipod/i.test(navigator.userAgent)) return "mac";   // a phone gets the Mac wording (it sends the link on)
    return p.includes("win") ? "windows" : p.includes("linux") && !p.includes("android") ? "linux" : "mac";
  })();
  if (D.version) {
    const card = document.querySelector("#install .download-card");
    if (card) {
      const c = document.createElement("div");
      c.className = "download-card";
      c.id = "download";
      const btn = (href, key, soft) => `<a class="btn${soft ? " btn-soft" : ""}" href="${href}" download><span data-i18n="${key}"></span></a>`;
      c.innerHTML = `<img src="assets/icon-2026-128.png" alt="" width="56" height="56">
        <div><strong>Better Explora <span data-i18n="desk.title"></span> v${D.version}</strong>
        <span class="fine" data-desk-requires></span>
        <span class="fine"><span data-i18n="desk.other"></span> <a href="${D.linux.deb}">Ubuntu / Debian .deb</a></span>
        <span class="fine" data-i18n="desk.help"></span></div>
        <span class="desk-buttons" style="display:flex;gap:8px;flex-wrap:wrap;margin-left:auto">
          ${btn(D.windows.exe, "desk.win", os === "linux")}${btn(D.linux.appimage, "desk.linux", os !== "linux")}</span>`;
      card.after(c);
      if (os !== "mac") card.before(c);       // this visitor's system first
    }
    // The download buttons at the top fetch this visitor's version (the Mac card keeps its DMG).
    if (os !== "mac") each("[data-download]", (a) => {
      if (a.closest("#install .download-card")) return;
      a.href = os === "windows" ? D.windows.exe : D.linux.appimage;
      const label = a.querySelector("[data-i18n]");
      if (label) label.dataset.i18n = os === "windows" ? "desk.win" : "desk.linux";
      a.querySelector("svg.apple")?.remove();
    });
    // The hero's second button offers the other systems (the #install cards have every download).
    each("[data-other-os]", (a) => { a.hidden = false; });
    // Under the Mac download buttons: say Windows and Linux are here too (the #install card has its own Windows / Linux card).
    each(".soon", (el) => {
      if (el.closest("#install") || !S.windowsSection) {
        el.hidden = true;
        if (el.parentElement.children.length === 1) el.parentElement.hidden = true;   // no empty line left behind
        return;
      }
      const label = el.querySelector("[data-i18n]");
      if (label) label.dataset.i18n = "req.out";
    });
    // Texts that said "Windows and Linux soon" say they're here.
    for (const k of ["hero.sub", "footer.made", "faq.6.a"]) if (S.text[k + ".out"]) S.text[k] = S.text[k + ".out"];
  }

  // Hero: the line under the buttons describes what the main button downloads for this visitor, with a link to Free and Pro;
  // the second button names the other systems (hidden until a Windows / Linux version is out).
  function renderHeroDownload() {
    const mac = os === "mac" || !D.version;
    const plans = ` · <a href="${document.getElementById("pricing") ? "#pricing" : "pricing.html"}">${t("hero.plans")}</a>`;
    each("[data-hero-requires]", (el) => {
      el.innerHTML = mac ? `${tv(S.download.requires)} · ${S.download.size}${plans}`
        : os === "windows" ? `${t("hero.req.windows")} v${D.version} · ${D.windows.size}${plans}`
        : `${t("hero.req.linux")} v${D.version} · ${D.linux.size} · <a href="${D.linux.deb}" download>${t("hero.req.deb")}</a>${plans}`;
    });
    each("[data-other-os]", (a) => { a.textContent = t("hero.other." + (mac ? "mac" : os)); });
  }
  each("[data-other-os]", (a) => { if (!D.version) a.hidden = true; });
  window.BF.os = os;   // search-demo.js shows ⌘ K or Ctrl K

  // ---------- After a Download click (website review, 5 Dec) ----------
  // On a Mac: the DMG downloads and a sheet says how to open it the first time (the app isn't notarized). On a phone or
  // tablet nothing downloads: the sheet sends the link to the visitor's computer (share sheet with AirDrop, a mail to
  // themselves, or Copy). Nothing is collected: the mail opens in the visitor's own mail app with no address filled in.
  const PHONE = /iphone|ipad|ipod|android/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const getUrl = (S.siteUrl || location.origin) + "/install.html";
  let getSheet;
  function openGetSheet(kind) {
    if (!getSheet) {
      getSheet = Object.assign(document.createElement("dialog"), { className: "rel-modal get-sheet" });
      document.body.appendChild(getSheet);
      getSheet.addEventListener("click", async (e) => {
        if (e.target === getSheet || e.target.closest("[data-close]")) return getSheet.close();
        if (e.target.closest("[data-get-share]")) {
          try { await navigator.share({ title: "Better Explora", text: t("get.mail.body"), url: getUrl }); } catch {}
        } else if (e.target.closest("[data-get-copy]")) {
          const b = e.target.closest("[data-get-copy]");
          try { await navigator.clipboard.writeText(getUrl); } catch { return; }
          b.textContent = t("install.copied");
          setTimeout(() => { b.textContent = t("get.copy"); }, 1400);
        }
      });
    }
    const x = `<button class="x" type="button" data-close aria-label="${t("launch.close")}">×</button>`;
    if (kind === "phone") {
      const mail = `mailto:?subject=${encodeURIComponent(t("get.mail.subject"))}&body=${encodeURIComponent(t("get.mail.body") + "\n" + getUrl)}`;
      getSheet.innerHTML = `<header><div><h3>${t("get.phone.t")}</h3><p class="fine">${t("get.phone.d")}</p></div>${x}</header>
        <div class="get-body"><div class="get-actions">
          ${navigator.share ? `<button type="button" class="btn" data-get-share>${t("get.share")}</button>` : ""}
          <a class="btn${navigator.share ? " btn-soft" : ""}" href="${mail}">${t("get.mail")}</a>
          <button type="button" class="btn btn-soft" data-get-copy>${t("get.copy")}</button></div>
          <p class="fine">${t("get.phone.fine").replace("{size}", S.download.size)}</p></div>`;
    } else {
      getSheet.innerHTML = `<header><div><h3>${t("get.mac.t")}</h3><p class="fine">${t("get.mac.d")}</p></div>${x}</header>
        <div class="get-body"><ol class="get-steps"><li>${t("get.mac.1")}</li><li>${t("get.mac.2")}</li><li>${t("get.mac.3")}</li></ol>
          <p class="fine"><a href="install.html#steps">${t("get.mac.more")}</a> · <a href="install.html#damaged">${t("get.mac.damaged")}</a></p></div>`;
    }
    getSheet.showModal ? getSheet.showModal() : getSheet.setAttribute("open", "");
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-download]");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (PHONE) { e.preventDefault(); openGetSheet("phone"); return; }
    // The DMG still downloads (the default action); the steps follow, except on the Install page, which shows them already.
    if (/\.dmg$/i.test(a.getAttribute("href") || "") && !$("#steps")) setTimeout(() => openGetSheet("mac"), 400);
  });

  // ---------- What people say (content.js quotes) ----------
  function renderQuotes() {
    const box = $("[data-quotes]"), list = S.quotes || [];
    if (!box || !list.length) return;
    box.hidden = false;
    box.innerHTML = list.map((q) => `<figure><blockquote>${tv(q.text)}</blockquote><figcaption>${tv(q.who)}</figcaption></figure>`).join("");
  }

  // ---------- Screenshots / screen recordings (placeholder when the file isn't there yet) ----------
  function placeholder(name) {
    const file = (S.screenshots[name] || name).split("/").pop();
    const tiles = Array.from({ length: 12 }, (_, i) => `<i style="--h:${(i * 37) % 360}"></i>`).join("");
    return `<div class="shot-missing"><div class="fake-side"><b></b><b></b><b></b><b></b><b></b></div>
      <div class="fake-grid">${tiles}</div><p><span>${t("shot.missing")}</span> · <code>${file}</code></p></div>`;
  }
  function setShot(fig, name) {
    fig.dataset.shot = name;
    fig.innerHTML = fig.hasAttribute("data-bare") ? "" : `<div class="chrome"><i></i><i></i><i></i></div>`;
    const src = S.screenshots[name];
    const missing = () => fig.insertAdjacentHTML("beforeend", placeholder(name));
    if (!src) return missing();
    if (/\.(mp4|webm|mov)$/i.test(src)) {
      const v = Object.assign(document.createElement("video"), { src, muted: true, loop: true, autoplay: true, playsInline: true });
      v.onloadeddata = () => fig.appendChild(v);
      v.onerror = missing;
      return;
    }
    const img = new Image();
    img.alt = name;
    img.onload = () => fig.appendChild(img);
    img.onerror = missing;
    img.src = src;
  }
  each("[data-shot]", (fig) => setShot(fig, fig.dataset.shot));

  // ---------- Features ----------
  // ---------- Windows / Linux: what the next desktop version brings ----------
  function renderDesktopNext() {
    each("#windows", (el) => { el.hidden = !S.windowsSection; });   // content.js windowsSection switches it on again
    const N = S.desktopNext, box = $("[data-win-groups]");
    if (!N || !box) return;
    const out = (S.desktop || {}).version && cmp(S.desktop.version, N.version) >= 0;   // already released?
    const fill = (k) => t(k).replace("{next}", N.version);
    each("[data-win-sub]", (el) => { el.textContent = fill(out ? "win.sub.out" : "win.sub"); });
    box.innerHTML = N.groups.map((g) => {
      const [title, body] = g[lang] || g.en;
      return `<article class="win-card"><span class="ficon">${g.icon}</span><span class="win-badge${out ? " new" : ""}">${fill(out ? "win.new" : "win.coming")}</span><h3>${title}</h3><p>${body}</p></article>`;
    }).join("");
    each("[data-win-get]", (a) => { a.hidden = !(S.desktop || {}).version; });
  }

  // ---------- Pro features not released yet (content.js aiDetect, compare): "Coming in the next Mac version" / "New on Mac" ----------
  function renderSoon() {
    const O = window.BF.out || {};
    each("[data-soon]", (el) => { const o = O[el.dataset.soon] || {}; el.textContent = t(o.mac ? "soon.new" : "soon.mac"); el.classList.toggle("new", !!o.mac); });
    each("[data-soon-desk]", (el) => { el.textContent = t((O[el.dataset.soonDesk] || {}).desktop ? "soon.desk.out" : "soon.desk"); });
    each(".pro-badge", (el) => { el.title = t("pro.tip"); });
  }

  function renderFeatures() {
    each("[data-features]", (box) => {
      box.innerHTML = S.features.map((f) => {
        const [title, body] = f[lang] || f.en;
        // mac = the Mac version that brought it: "Coming in the next Mac version" until download.version reaches it
        const soon = f.mac ? `<span class="soon-badge feat-soon${cmp(S.download.version, f.mac) >= 0 ? " new" : ""}">${t(cmp(S.download.version, f.mac) >= 0 ? "soon.new" : "soon.mac")}</span>` : "";
        return `<article class="feature"><span class="ficon">${f.icon}</span>${soon}<h3>${title}</h3><p>${body}</p></article>`;
      }).join("");
    });
  }

  // ---------- Made for your work (#work): one card per kind of work (content.js work) ----------
  function renderWork() {
    each("[data-work]", (box) => {
      box.innerHTML = (S.work || []).map((w) => {
        const [title, items] = w[lang] || w.en;
        // A moving picture (work-demo.js fills [data-wt]), the name, the first line
        return `<article class="work-card" id="work-${w.id}"><div class="wt" data-wt="${w.id}" aria-hidden="true"></div><div class="work-body"><h3>${title}</h3><p>${items[w.lead || 0]}</p></div></article>`;
      }).join("");
    });
    // One badge for the section: "Coming in the next Mac version" until download.version has every card's mac version
    const newest = (S.work || []).reduce((m, w) => (w.mac && cmp(w.mac, m) > 0 ? w.mac : m), "0");
    const done = cmp(S.download.version, newest) >= 0;
    each("[data-work-name]", (el) => { const w = (S.work || []).find((x) => x.id === el.dataset.workName); if (w) el.textContent = (w[lang] || w.en)[0]; });
    each("[data-work-soon]", (el) => { el.textContent = t(done ? "soon.new" : "soon.mac"); el.classList.toggle("new", done); });
  }

  // ---------- Pricing table: Free and Pro row by row (content.js pricing) ----------
  function renderPricing() {
    each("[data-price-table]", (tb) => {
      const cellOf = (v, pro) => v === true ? `<span class="pt-yes" aria-label="yes">✓</span>`
        : v === false ? `<span class="pt-no" aria-label="no">✕</span>` : `<span class="${pro ? "pt-txt pt-txt--pro" : "pt-txt"}">${tv(v)}</span>`;
      tb.innerHTML = (S.pricing || []).map((r) => `<tr><th scope="row">${tv(r.row)}</th><td>${cellOf(r.free)}</td><td class="pt-pro">${cellOf(r.pro, true)}</td></tr>`).join("");
    });
    // pricing.html: every feature by group (content.js pricingFull)
    each("[data-price-full]", (tbl) => {
      const cellOf = (v, pro) => v === true ? `<span class="pt-yes" aria-label="yes">✓</span>`
        : v === false ? `<span class="pt-no" aria-label="no">–</span>` : `<span class="${pro ? "pt-txt pt-txt--pro" : "pt-txt"}">${tv(v)}</span>`;
      tbl.querySelectorAll("tbody").forEach((b) => b.remove());
      // Rows that are the same in Free and Pro fold away until "Show all features" (website review, 5 Dec)
      const same = (r) => r.free === true && r.pro === true;
      tbl.insertAdjacentHTML("beforeend", (S.pricingFull || []).map((g) => `<tbody${g.rows.every(same) ? ' class="pf-allsame"' : ""}><tr class="pf-group"><th colspan="3" scope="colgroup">${tv(g.group)}</th></tr>${
        g.rows.map((r) => `<tr${same(r) ? ' class="pf-same"' : ""}><th scope="row">${tv(r.row)}</th><td>${cellOf(r.free)}</td><td class="pt-pro">${cellOf(r.pro, true)}</td></tr>`).join("")}</tbody>`).join(""));
      let btn = tbl.nextElementSibling;
      if (!btn || !btn.matches("[data-pf-all]")) {
        tbl.classList.add("pf-diff");
        btn = Object.assign(document.createElement("button"), { type: "button", className: "btn btn-soft btn-small pf-all" });
        btn.dataset.pfAll = "";
        btn.addEventListener("click", () => { tbl.classList.toggle("pf-diff"); btn.textContent = t(tbl.classList.contains("pf-diff") ? "pp.all" : "pp.diff").replace("{n}", n); });
        tbl.after(btn);
      }
      const n = (S.pricingFull || []).reduce((k, g) => k + g.rows.filter(same).length, 0);
      btn.textContent = t(tbl.classList.contains("pf-diff") ? "pp.all" : "pp.diff").replace("{n}", n);
    });
  }

  // ---------- Better Explora vs Finder ----------
  function cell(v) {
    if (v === true) return `<span class="yes" aria-label="yes">✓</span>`;
    if (v === false) return `<span class="no" aria-label="no">✕</span>`;
    return `<span class="txt">${tv(v)}</span>`;
  }
  function renderCompare() {
    each("[data-compare]", (tb) => {
      tb.innerHTML = S.compare.map((r) => `<tr><th scope="row">${t(r.row)}${r.pro ? ' <span class="pro-badge">PRO</span>' : ""}</th><td class="bf">${cell(r.bf)}</td><td>${cell(r.finder)}</td></tr>`).join("");
    });
  }

  // ---------- What's new (only versions you can actually download) ----------
  const vkey = (v) => v.split(".").map(Number);
  const cmp = (a, b) => { const x = vkey(a), y = vkey(b); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };
  const releases = (window.CHANGELOG || []).filter((r) => cmp(r.version, S.download.version) <= 0);
  // App notes may use long dashes; the site avoids them.
  const tidy = (s) => s.replace(/\s+—\s+/g, "; ").replace(/—/g, ", ");
  // Versions made since the download, kept apart and folded: "In the next Mac version" until download.version reaches them.
  const upcoming = (window.CHANGELOG || []).filter((r) => cmp(r.version, S.download.version) > 0);
  const relItem = (r) => `
      <li><div class="rel-head"><span class="rel-v">${r.version}</span><h3>${tidy(r.title)}</h3><time>${r.date}</time></div>
      <ul>${r.notes.map((n) => `<li>${tidy(n)}</li>`).join("")}</ul></li>`;
  function renderReleases() {
    const box = $("[data-releases]");
    if (!box) return;
    const next = upcoming.length ? `<li class="rel-next"><details><summary><span class="soon-badge">${t("soon.mac")}</span>
      <span>${t("new.next").replace("{n}", upcoming.length).replace("{v}", S.download.version)}</span></summary>
      <ol class="releases">${upcoming.map(relItem).join("")}</ol></details></li>` : "";
    box.innerHTML = next + releases.map(relItem).join("");
  }
  // The release notes open in a pop-up from the footer (and the nav link).
  const relModal = $("[data-releases-modal]");
  each("[data-releases-open]", (a) => a.addEventListener("click", (e) => {
    e.preventDefault();
    if (!relModal) return;
    relModal.showModal ? relModal.showModal() : relModal.setAttribute("open", "");
    $("[data-releases]", relModal).scrollTop = 0;
  }));
  relModal?.addEventListener("click", (e) => { if (e.target === relModal || e.target.closest("[data-close]")) relModal.close(); });

  // ---------- Copy buttons ----------
  each("[data-copy]", (b) => b.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(b.previousElementSibling.textContent); } catch { return; }
    b.textContent = t("install.copied");
    setTimeout(() => { b.textContent = t("install.copy"); }, 1400);
  }));

  // ---------- Support the author (QR modal) ----------
  const modal = $("[data-support-modal]");
  // which = "bmc", "momo" or "both" (both QR codes side by side).
  function openSupport(which) {
    if (!modal) return;
    const keys = which === "both" ? Object.keys(S.support) : [which];
    $("[data-support-title]", modal).textContent = which === "both" ? t("support.title.both") : t("support." + which);
    modal.classList.toggle("both", keys.length > 1);
    $("[data-support-qr]", modal).innerHTML = keys.map((k) => {
      const cfg = S.support[k];
      return `<div class="qr-card">${keys.length > 1 ? `<b>${t("support." + k)}</b>` : ""}
        <div class="qr"><img src="${cfg.qr}" alt="${t("support." + k)} QR" onerror="this.outerHTML='<div class=qr-missing>${t("support.noqr")}</div>'"></div>
        ${cfg.url ? `<a class="btn btn-small" href="${cfg.url}" target="_blank" rel="noopener">${t("support.open")}</a>` : ""}</div>`;
    }).join("");
    modal.showModal ? modal.showModal() : modal.setAttribute("open", "");
  }
  each("[data-support]", (b) => b.addEventListener("click", () => openSupport(b.dataset.support)));
  // Support pages always open in a new tab/window.
  modal?.addEventListener("click", (e) => {
    const a = e.target.closest("a[href^='http']");
    if (!a) return;
    e.preventDefault();
    window.open(a.href, "_blank", "noopener");
  });
  modal?.addEventListener("click", (e) => { if (e.target === modal || e.target.closest("[data-close]")) modal.close(); });

  // ---------- Hover demo with real files ----------
  // Each library loads once, however many demos ask for it (space-demo.js uses these too).
  const scripts = {};
  const loadScript = (src) => (scripts[src] ||= new Promise((ok, fail) => {
    const s = Object.assign(document.createElement("script"), { src, onload: ok, onerror: () => { delete scripts[src]; fail(); } });
    document.head.appendChild(s);
  }));
  const LOTTIE = "https://cdnjs.cloudflare.com/ajax/libs/lottie-web/5.12.2/lottie_light.min.js";
  const RIVE = "https://cdn.jsdelivr.net/npm/@rive-app/canvas@2.40.0/rive.js";
  Object.assign(window.BF, { loadScript, LOTTIE, RIVE });
  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}:${String(Math.floor((s % 1) * 24)).padStart(2, "0")}`;

  function renderDemoHints() {
    each(".demo-tile", (tile) => { $(".hint", tile).textContent = t(tile.dataset.hint); });
  }

  function buildDemo(box) {
    box.innerHTML = S.demo.map((d, i) => `
      <figure class="demo-tile kind-${d.kind}" data-i="${i}" data-hint="${d.hint || "demo.hint." + d.kind}">
        <div class="stage"><span class="ext">${d.ext}</span><span class="bar"><i></i></span><span class="tc"></span></div>
        <figcaption><span class="name">${d.name}</span><span class="hint"></span></figcaption>
      </figure>`).join("");
    renderDemoHints();
    $$(".demo-tile", box).forEach((tile) => {
      const d = S.demo[tile.dataset.i];
      const stage = $(".stage", tile);
      ({ video: setupVideo, lottie: setupLottie, rive: setupRive, gif: setupGif })[d.kind](d, stage, tile);
    });
  }

  function progress(stage, p, label) {
    stage.style.setProperty("--p", Math.min(1, Math.max(0, p)));
    if (label != null) $(".tc", stage).textContent = label;
  }
  const xOf = (e, el) => { const r = el.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); };

  function setupVideo(d, stage) {
    const v = Object.assign(document.createElement("video"), { src: d.src, muted: true, playsInline: true, preload: "auto" });
    stage.prepend(v);
    // Seek to the newest pointer position, one seek at a time; never get stuck if a "seeked" event is missed.
    let want = null, seeking = false, guard = 0;
    const seek = () => {
      if (want == null || seeking || !v.duration) return;
      seeking = true;
      v.currentTime = Math.min(v.duration - 0.05, want * v.duration);
      want = null;
      clearTimeout(guard);
      guard = setTimeout(() => { seeking = false; seek(); }, 250);
    };
    v.addEventListener("seeked", () => { clearTimeout(guard); seeking = false; seek(); });
    v.addEventListener("loadedmetadata", () => { v.currentTime = v.duration * 0.25; progress(stage, 0.25, fmt(v.duration * 0.25)); });
    const scrub = (e) => { const p = xOf(e, stage); want = p; progress(stage, p, v.duration ? fmt(p * v.duration) : ""); seek(); };
    stage.addEventListener("pointermove", scrub);
    // Touch: a horizontal drag scrubs (the page still scrolls up and down: touch-action pan-y)
    stage.style.touchAction = "pan-y";
    stage.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") { stage.setPointerCapture(e.pointerId); scrub(e); } });
  }

  function setupLottie(d, stage) {
    const host = document.createElement("div");
    host.className = "anim";
    stage.prepend(host);
    loadScript(LOTTIE).then(() => {
      const anim = window.lottie.loadAnimation({ container: host, renderer: "svg", loop: true, autoplay: false, path: d.src });
      anim.addEventListener("DOMLoaded", () => anim.goToAndStop(20, true));
      anim.addEventListener("enterFrame", (e) => progress(stage, e.currentTime / anim.totalFrames, `${Math.floor(e.currentTime)} / ${anim.totalFrames}f`));
      stage.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") anim.play(); });
      stage.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") anim.pause(); });
      if (TOUCH) stage.addEventListener("click", () => (anim.isPaused ? anim.play() : anim.pause()));   // tap to play / pause
    }).catch(() => { host.textContent = "Lottie"; });
  }

  function setupRive(d, stage) {
    const canvas = document.createElement("canvas");
    stage.prepend(canvas);
    const fit = () => { const r = stage.getBoundingClientRect(); canvas.width = r.width * devicePixelRatio; canvas.height = r.height * devicePixelRatio; };
    fit();
    loadScript(RIVE).then(() => {
      const R = window.rive;
      const r = new R.Rive({
        src: d.src, canvas, autoplay: false, autoBind: true,
        layout: new R.Layout({ fit: R.Fit.Cover, alignment: R.Alignment.Center }),
        onLoad: () => {
          const sm = r.stateMachineNames;
          if (sm && sm.length) r.play(sm[0]); else r.play();
          r.resizeDrawingSurfaceToCanvas();
          // Many .riv files start with an intro: let it play so the still frame isn't empty.
          setTimeout(() => { if (!stage.matches(":hover") && !stage.classList.contains("live")) r.pause(); }, 3000);
        },
      });
      const on = () => { stage.classList.add("live"); r.play(r.stateMachineNames?.[0]); };
      const off = () => { stage.classList.remove("live"); r.pause(); };
      stage.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") on(); });
      stage.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") off(); });
      if (TOUCH) stage.addEventListener("click", () => { if (!stage.classList.contains("live")) on(); });   // first tap plays; later taps reach the Rive file
      new ResizeObserver(() => { fit(); r.resizeDrawingSurfaceToCanvas(); }).observe(stage);
    }).catch(() => { stage.insertAdjacentHTML("afterbegin", `<div class="anim">Rive</div>`); });
  }

  function setupGif(d, stage) {
    const img = Object.assign(new Image(), { src: d.poster, alt: d.name });
    stage.prepend(img);
    let playing = false;
    const play = () => { playing = true; img.src = d.src + "?" + Date.now(); progress(stage, 1); };
    const stop = () => { playing = false; img.src = d.poster; progress(stage, 0); };
    stage.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") play(); });
    stage.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") stop(); });
    if (TOUCH) stage.addEventListener("click", () => (playing ? stop() : play()));   // tap to play / stop
  }

  // Build the demo only when it scrolls near (keeps the first load light).
  each("[data-demo]", (box) => {
    if (!("IntersectionObserver" in window)) return buildDemo(box);
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); buildDemo(box); } }, { rootMargin: "600px" });
    io.observe(box);
  });

  // ---------- Reveal on scroll ----------
  const io = "IntersectionObserver" in window ? new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { threshold: 0.12 }) : null;
  each(".reveal", (el) => (io ? io.observe(el) : el.classList.add("in")));

  // ---------- Aspect ratio (sort demo): "Coming soon" until both the Mac and Windows / Linux builds have it ----------

  // ---------- Pro features: released on Mac / on Windows and Linux? ----------
  const released = (v) => ({ mac: !!(v && v.mac && cmp(S.download.version, v.mac) >= 0), desktop: !!(v && v.desktop && D.version && cmp(D.version, v.desktop) >= 0) });
  window.BF.out = { ai: released(S.aiDetect), compare: released(S.compareFiles), ratio: released(S.aspectRatio), space: released(S.spaceSection), search: released(S.searchPalette) };

  // ---------- Pricing: Buy Pro goes to the store once content.js pro.checkout is set; until then it says the store isn't open ----------
  // Buy Team (pro.team) is hidden until its link is set. Once the store is open, a line says Polar sells it, with the
  // privacy policy link when content.js legal.privacy is set.
  const checkout = (S.pro || {}).checkout, teamCheckout = (S.pro || {}).team, privacy = (S.legal || {}).privacy;
  each("[data-buy-pro]", (a) => {
    if (checkout) { a.href = checkout; a.rel = "noopener"; }
    else { a.removeAttribute("href"); a.setAttribute("aria-disabled", "true"); a.setAttribute("tabindex", "0"); a.classList.add("is-off"); }
  });
  each("[data-buy-team]", (a) => {
    if (checkout && teamCheckout) { a.href = teamCheckout; a.rel = "noopener"; } else a.hidden = true;
  });
  each("[data-buy-soon]", (p) => { p.hidden = !!checkout; });
  each("[data-buy-legal]", (p) => { p.hidden = !checkout; });
  each("[data-privacy-link]", (a) => { if (privacy) a.href = privacy; else a.hidden = true; });

  // ---------- Launch offer (content.js launch): OFF unless enabled; a slim bar on top and the Pro price struck through.
  // It shows only between start and end (the visitor's local dates) and hides by itself after end. No countdown.
  const LA = S.launch || {};
  const day = (s, end) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); return m ? new Date(+m[1], m[2] - 1, +m[3] + (end ? 1 : 0)) : null; };
  const preview = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get("launch") === "on";
  const now = new Date(), from = day(LA.start), to = day(LA.end, true);
  const launchOn = (LA.enabled && (!from || now >= from) && (!to || now < to)) || preview;
  if (launchOn) {
    const pct = +LA.percent || 30, base = +LA.price || 15;
    const money = (v) => "$" + (Number.isInteger(v) ? v : v.toFixed(2));
    const oldP = money(base), newP = money(Math.round(base * (100 - pct)) / 100);
    const teamBase = +LA.teamPrice || 60, oldT = money(teamBase), newT = money(Math.round(teamBase * (100 - pct)) / 100);
    // the end date as the visitor reads dates; a preview without an end date shows a sample 45 days on
    const endDay = to ? new Date(to - 1) : (preview ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + 44) : null);
    const fill = (k) => t(k).replace("{p}", pct).replace("{old}", oldP).replace("{new}", newP).replace("{code}", LA.code || "")
      .replace("{told}", oldT).replace("{tnew}", newT)
      .replace("{date}", endDay ? endDay.toLocaleDateString(lang, { day: "numeric", month: "long", year: "numeric" }) : "");
    const closed = (() => { try { return sessionStorage.getItem("bf.launch.closed") === "1"; } catch { return false; } })();
    if (!closed) {
      document.body.insertAdjacentHTML("afterbegin", `<div class="launch-bar" role="region" data-launch-bar><p></p>
        <button type="button" class="launch-x" data-launch-close>×</button></div>`);
      $("[data-launch-close]").addEventListener("click", () => {
        $("[data-launch-bar]").remove();
        try { sessionStorage.setItem("bf.launch.closed", "1"); } catch {}
      });
    }
    // "See pricing": the price cards on this page, or the pricing page; none on the pricing page itself
    const pricing = $("#pricing") ? "#pricing" : $(".price-grid") ? "" : "pricing.html";
    const paint = () => {
      const bar = $("[data-launch-bar]");
      if (bar) {
        bar.setAttribute("aria-label", fill("launch.badge"));
        $("p", bar).innerHTML = `${fill("launch.bar")}${endDay ? " " + fill("launch.until") : ""}${LA.code ? " " + fill("launch.code") : ""}${pricing ? ` <a href="${pricing}">${t("launch.see")}</a>` : ""}`;
        $("[data-launch-close]", bar).setAttribute("aria-label", t("launch.close"));
      }
      each('[data-i18n="price.pro.price"]', (el) => {
        el.innerHTML = `<s class="launch-old">${oldP}</s> ${newP}`;
        if (el.closest(".btn")) el.textContent = newP;
      });
      // bought now = lifetime updates (pro.lifetime): the Pro card and the FAQ say so
      each('[data-i18n="price.pro.note"]', (el) => { el.textContent = fill("launch.note"); });
      each('[data-i18n="pp.q3.a"]', (el) => { el.textContent = fill("launch.q3"); });
      each('[data-i18n="price.team"], [data-i18n="pp.q4.a"]', (el) => { el.textContent = fill("launch.team"); });
      each(".price-card--pro .price-amount", (p) => {
        let b = p.parentNode.querySelector(".launch-badge");
        if (!b) { b = document.createElement("p"); b.className = "launch-badge"; p.insertAdjacentElement("afterend", b); }
        b.textContent = fill("launch.badge") + (endDay ? " · " + fill("launch.until").replace(/[.。]$/, "") : "");
      });
    };
    document.addEventListener("langchange", paint);
    // The launch product (Pro with lifetime updates) with the code already applied at checkout: $10.50 there, as here.
    const launchCheckout = (S.pro || {}).lifetime || checkout;
    const withCode = (u) => LA.code ? u + (u.includes("?") ? "&" : "?") + "discount_code=" + encodeURIComponent(LA.code) : u;
    if (checkout) each("[data-buy-pro]", (a) => { a.href = withCode(launchCheckout); });
    // Team the same way: Team with lifetime updates, $42 at checkout.
    const teamLaunch = (S.pro || {}).teamLifetime || teamCheckout;
    if (checkout && teamCheckout) each("[data-buy-team]", (a) => { a.href = withCode(teamLaunch); });
  }

  applyLang();
  if (wanted !== lang) useLang(wanted);
})();
