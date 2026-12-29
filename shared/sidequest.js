/*
 * SideQuest Labs shared strip and footer, served from the hub at
 * https://gadots.github.io/shared/sidequest.js
 *
 * Project pages add the script once and place two elements:
 *   <sidequest-strip><a href="https://gadots.github.io/">A SideQuest Labs project</a></sidequest-strip>
 *   <sidequest-footer project="Screensun"><a href="https://gadots.github.io/">More projects at SideQuest Labs</a></sidequest-footer>
 * The links inside are what shows without JavaScript. See the hub README for the details.
 *
 * Text is 16px or more (labels 13-14px) and every link is at least 48px tall, so the pieces meet the bar of pages
 * that set one, like Screensun's.
 * Both draw inside a shadow root, so the page's CSS doesn't reach them and theirs doesn't reach the page.
 * Text follows the page's <html lang> (English, or Spanish for "es"), also when the page changes it.
 * The footer lists the other projects from the hub's projects.json; if that doesn't load, it just leaves them out.
 */
(() => {
  if (customElements.get("sidequest-strip")) return;

  // The hub is the folder above this script, so a copy served elsewhere (or locally) points at its own hub.
  const SCRIPT = document.currentScript && document.currentScript.src;
  const HUB = new URL("../", SCRIPT || "https://gadots.github.io/shared/sidequest.js").href;

  const WORDS = {
    en: { project: "A <b>SideQuest Labs</b> project", short: "<b>SideQuest Labs</b>", by: "by gadots", all: "All projects", more: "More side quests",
      line: "Small tools built on the side, then used every day.", github: "GitHub", nav: "SideQuest Labs", soon: "Coming soon" },
    es: { project: "Un proyecto de <b>SideQuest Labs</b>", short: "<b>SideQuest Labs</b>", by: "por gadots", all: "Todos los proyectos", more: "Más proyectos",
      line: "Herramientas chicas, hechas de costado y usadas todos los días.", github: "GitHub", nav: "SideQuest Labs", soon: "Muy pronto" },
  };
  const langOf = el => {
    const l = ((el.closest("[lang]") || document.documentElement).getAttribute("lang") || "").toLowerCase();
    return l.startsWith("es") ? "es" : "en";
  };
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const text = (v, lang) => (v && typeof v === "object") ? (v[lang] || v.en) : v;
  const httpsUrl = u => (typeof u === "string" && /^https:\/\/[^"'()<>\s]+$/.test(u)) ? u : null;
  const asset = u => httpsUrl(u) || ((typeof u === "string" && /^assets\/[^"'()<>\s]+$/.test(u)) ? new URL(u, HUB).href : null);
  const color = p => /^#[0-9a-f]{6}$/i.test(p.color || "") ? p.color : "#3a3d42";

  // The brand name uses the hub's own Space Grotesk, under a name of its own so the page's fonts stay as they are.
  let fontAdded = false;
  const addFont = () => {
    if (fontAdded || !("FontFace" in window)) return;
    fontAdded = true;
    const f = new FontFace("SideQuest Grotesk", `url(${HUB}assets/fonts/space-grotesk-latin-wght-normal.woff2) format("woff2")`, { weight: "300 700", display: "swap" });
    document.fonts.add(f);
    f.load().catch(() => {});
  };

  const BASE = `
    :host { display: block; color-scheme: dark; --bg: #101113; --line: #2a2d31; --ink: #f1efe9; --dim: #a3a19b; --sun: #f5b04a;
      font: 16px/1.5 Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; -webkit-text-size-adjust: 100%; }
    * { box-sizing: border-box; min-width: 0; }
    a { color: inherit; text-decoration: none; }
    a:focus-visible { outline: 2px solid var(--sun); outline-offset: 2px; border-radius: 6px; }
    /* A page can line these up with its own column: --sq-max is the full width, --sq-pad the space at each side. */
    .in { max-width: var(--sq-max, 1120px); margin: 0 auto;
      padding: 0 max(var(--sq-pad, 20px), env(safe-area-inset-right)) 0 max(var(--sq-pad, 20px), env(safe-area-inset-left)); }
    .mark { flex: none; border-radius: 4px; background: conic-gradient(from 200deg, #f5b04a, #ff7a3d, #8a3ffc, #f5b04a); }
    b { color: var(--ink); font-weight: 650; }
  `;

  // Redraws when the page's language changes, as Screensun's ES/EN switch does.
  const langWatchers = new Set();
  new MutationObserver(() => langWatchers.forEach(el => el.render())).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  class Base extends HTMLElement {
    connectedCallback() { if (!this.shadowRoot) this.attachShadow({ mode: "open" }); langWatchers.add(this); this.render(); }
    disconnectedCallback() { langWatchers.delete(this); }
  }

  class Strip extends Base {
    render() {
      const w = WORDS[langOf(this)];
      this.shadowRoot.innerHTML = `<style>${BASE}
        :host { background: var(--bg); border-bottom: 1px solid var(--line); color: var(--dim); font-size: 15px; }
        .in { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 48px; }
        a { display: inline-flex; align-items: center; gap: 9px; min-height: 48px; white-space: nowrap; }
        .home { overflow: hidden; } .all { flex: none; }
        .home .s { display: none; }
        .mark { width: 14px; height: 14px; box-shadow: 0 0 12px rgba(245,176,74,.35); }
        small { font-size: 13px; opacity: .8; }
        .all { color: var(--sun); font-weight: 600; }
        .all:hover { color: #ffc56e; } .home:hover b { color: #fff; }
        @media (max-width: 520px) { small, .home .l { display: none; } .home .s { display: inline; } }
        @media (max-width: 360px) { .in { gap: 8px; } .all span { display: none; } }
      </style>
      <div class="in" part="bar">
        <a class="home" href="${HUB}"><span class="mark" aria-hidden="true"></span><span class="l">${w.project}</span><span class="s">${w.short}</span><small>${esc(w.by)}</small></a>
        <a class="all" href="${HUB}#quests">${esc(w.all)} <span aria-hidden="true">→</span></a>
      </div>`;
    }
  }

  // projects.json is fetched once per page, however many footers there are.
  let list;
  const projects = () => list || (list = fetch(HUB + "projects.json", { cache: "no-cache" })
    .then(r => r.ok ? r.json() : { projects: [] })
    .then(d => Array.isArray(d && d.projects) ? d.projects.filter(p => p && typeof p.name === "string") : [])
    .catch(() => []));

  class Footer extends Base {
    static get observedAttributes() { return ["project", "projects"]; }
    attributeChangedCallback() { if (this.shadowRoot) this.render(); }
    render() {
      addFont();
      const lang = langOf(this), w = WORDS[lang];
      const me = (this.getAttribute("project") || "").toLowerCase();
      const showList = this.getAttribute("projects") !== "none";
      this.shadowRoot.innerHTML = `<style>${BASE}
        :host { background: var(--bg); border-top: 1px solid var(--line); color: var(--dim); }
        .in { padding-top: 28px; padding-bottom: max(28px, env(safe-area-inset-bottom)); display: grid; gap: 22px; }
        .row { display: flex; align-items: center; justify-content: space-between; gap: 8px 24px; flex-wrap: wrap; }
        .brand { display: inline-flex; align-items: center; gap: 10px; min-height: 48px; }
        .brand .mark { width: 22px; height: 22px; border-radius: 6px; box-shadow: 0 0 18px rgba(245,176,74,.3); }
        .brand b { font: 700 18px/1 "SideQuest Grotesk", "Space Grotesk", Inter, ui-sans-serif, system-ui, sans-serif; letter-spacing: -.01em; }
        .brand small { font-size: 14px; }
        .line { margin: 2px 0 0; font-size: 16px; }
        nav { display: flex; gap: 4px 22px; flex-wrap: wrap; font-size: 16px; }
        nav a { display: inline-flex; align-items: center; min-height: 48px; color: var(--ink); }
        nav a:hover { color: var(--sun); }
        .more[hidden] { display: none; }
        .more h2 { margin: 0 0 10px; font-size: 14px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--dim); }
        .chips { display: flex; gap: 10px; flex-wrap: wrap; list-style: none; margin: 0; padding: 0; }
        .chips a { display: flex; align-items: center; gap: 10px; min-height: 56px; padding: 7px 16px 7px 7px; border: 1px solid var(--line); border-radius: 12px; background: #17191c; }
        .chips a:hover { border-color: #4a4e54; }
        .ico { width: 40px; height: 40px; border-radius: 10px; flex: none; display: grid; place-items: center; color: #fff; font: 700 19px/1 Georgia, serif; object-fit: cover; }
        .chips b { display: block; font-size: 16px; line-height: 1.25; }
        .chips small { display: block; font-size: 14px; line-height: 1.3; }
      </style>
      <div class="in">
        <div class="row">
          <div>
            <a class="brand" href="${HUB}"><span class="mark" aria-hidden="true"></span><b>SideQuest Labs</b><small>${esc(w.by)}</small></a>
            <p class="line">${esc(w.line)}</p>
          </div>
          <nav aria-label="${esc(w.nav)}"><a href="${HUB}#quests">${esc(w.all)}</a><a href="https://github.com/gadots">${esc(w.github)}</a></nav>
        </div>
        <div class="more" hidden><h2>${esc(w.more)}</h2><ul class="chips"></ul></div>
      </div>`;
      if (!showList) return;
      const more = this.shadowRoot.querySelector(".more"), chips = this.shadowRoot.querySelector(".chips");
      projects().then(items => {
        const others = items.filter(p => p.name.toLowerCase() !== me).slice(0, 4);
        if (!others.length || !chips.isConnected) return;
        chips.innerHTML = others.map(p => {
          const href = httpsUrl(p.url) || httpsUrl(p.repo) || HUB + "#quests";
          const icon = asset(p.icon);
          const pic = icon ? `<img class="ico" src="${esc(icon)}" alt="" width="40" height="40" loading="lazy">`
            : `<span class="ico" style="background:${color(p)}" aria-hidden="true">${esc(p.name.slice(0, 1))}</span>`;
          const sub = p.status === "coming-soon" ? w.soon : text(p.category, lang);
          return `<li><a href="${esc(href)}">${pic}<span><b>${esc(p.name)}</b><small>${esc(sub)}</small></span></a></li>`;
        }).join("");
        more.hidden = false;
      });
    }
  }

  customElements.define("sidequest-strip", Strip);
  customElements.define("sidequest-footer", Footer);
})();
