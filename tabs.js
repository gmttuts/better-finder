// Tab sets on the home page ([data-tabs]): several demos share one place, so the page is shorter (owner, 6 Dec).
// Only the open panel is displayed; the demos inside watch their own visibility, so hidden ones stop by themselves.
// While the set is on screen the tabs move on by themselves (a bar fills under the open tab) until the visitor
// picks a tab. Pointer over a panel or focus inside it holds the bar. A #hash that names a panel opens it.
(() => {
  const REDUCE = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  // Phones: panels differ a lot in height there (six tiles stacked vs one window), so no auto turns
  const STILL = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce), (max-width: 760px)").matches);
  document.querySelectorAll("[data-tabs]").forEach((set, n) => {
    // own tabs only: the search demo inside has a tab row of its own
    const tabs = [...set.querySelectorAll(':scope > .tab-bar > [role="tab"]')];
    const panels = [...set.querySelectorAll(':scope > [role="tabpanel"]')];
    // several tabs may open one panel (data-panel = its index) and tell the demo in it which mode to show (data-mode):
    // the search demo's Visual / Search / Advanced are tabs of the section (owner, 6 Dec)
    const pof = tabs.map((tab, i) => (tab.dataset.panel != null ? +tab.dataset.panel : i));
    let at = 0, picked = STILL;
    tabs.forEach((tab, i) => {
      const id = panels[pof[i]].id || (panels[pof[i]].id = `tabs${n}-${pof[i]}`);
      tab.id = tab.dataset.mode ? `${id}-${tab.dataset.mode}` : `${id}-tab`;
      tab.setAttribute("aria-controls", id);
      if (pof.indexOf(pof[i]) === i) panels[pof[i]].setAttribute("aria-labelledby", tab.id);
      tab.addEventListener("click", () => { picked = true; set.classList.remove("auto"); open(i); });
      // the fill bar ends: next tab
      tab.addEventListener("animationend", (e) => { if (e.animationName === "tab-fill" && !picked && i === at) open((at + 1) % tabs.length); });
    });
    const bar = set.querySelector(":scope > .tab-bar");
    const stop = () => { picked = true; set.classList.remove("auto"); };
    // a keyboard or screen-reader visitor on the tabs: they stop turning by themselves (WCAG 2.2.2, UI review 6 Dec)
    bar.addEventListener("focusin", stop);
    bar.addEventListener("keydown", (e) => {
      const n = tabs.length;
      const to = { ArrowRight: (at + 1) % n, ArrowLeft: (at - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      stop(); open(to); tabs[at].focus();
    });
    function open(i) {
      const was = pof[at], p = pof[i];
      const from = panels[was].hidden ? 0 : panels[was].offsetHeight;
      at = i;
      tabs.forEach((tab, k) => {
        tab.setAttribute("aria-selected", k === i);
        tab.tabIndex = k === i ? 0 : -1;
        tab.classList.remove("run");
      });
      panels.forEach((panel, k) => (panel.hidden = k !== p));
      panels[p].setAttribute("aria-labelledby", tabs[i].id);
      panels[p].dispatchEvent(new CustomEvent("tabopen", { detail: { mode: tabs[i].dataset.mode } }));
      // restart the fill bar on the new tab
      tabs[i].style.setProperty("--dur", (tabs[i].dataset.dur || panels[p].dataset.dur || 11000) + "ms");
      void tabs[i].offsetWidth; tabs[i].classList.add("run");
      // the box always fits the open panel, so the gap to the next section stays the same (owner, 6 Dec: with the
      // tallest panel's height the shorter ones left empty space); the height glides instead of jumping
      const to = panels[p].offsetHeight;
      if (p !== was && from && from !== to && !REDUCE) {
        panels[p].style.overflow = "hidden";
        panels[p].animate([{ height: from + "px" }, { height: to + "px" }], { duration: 350, easing: "cubic-bezier(.2,.8,.2,1)" })
          .finished.finally(() => (panels[p].style.overflow = ""));
      }
    }
    // the demo's own tab row was used: the section's tab follows
    set.addEventListener("tabpick", (e) => {
      const i = tabs.findIndex((tab) => tab.dataset.mode === e.detail);
      if (i >= 0 && i !== at) { stop(); open(i); }
    });
    const hold = () => set.classList.add("hold"), go = () => set.classList.remove("hold");
    panels.forEach((p) => {
      p.addEventListener("pointerenter", hold); p.addEventListener("pointerleave", go);
      p.addEventListener("focusin", hold); p.addEventListener("focusout", go);
    });
    if (!picked) set.classList.add("auto");
    // the bar runs only while the set is on screen
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => set.classList.toggle("off", !e.isIntersecting), { threshold: 0.4 }).observe(set);
    }
    const hashed = pof.findIndex((p) => location.hash === "#" + panels[p].id);
    // data-default: the tab open first when it is not the first one
    open(hashed >= 0 ? hashed : Math.max(0, tabs.findIndex((tab) => tab.hasAttribute("data-default"))));
    if (hashed >= 0) { picked = true; set.classList.remove("auto"); }
  });
})();
