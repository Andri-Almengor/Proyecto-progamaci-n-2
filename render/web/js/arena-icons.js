/* BracketArena: íconos SVG locales sin depender de Google Material Symbols.
 * Se reemplazan los ligatures antes de revelar el skeleton. También funciona offline.
 * Trazados de íconos básicos en un SVG 24x24 con stroke=currentColor. */
(() => {
  "use strict";
  const SVG_NS = "http://www.w3.org/2000/svg";
  const common = {
    check: '<path d="m5 12 4 4L19 6"/>',
    circle: '<circle cx="12" cy="12" r="9"/>',
    arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
    cloud: '<path d="M4 17h16"/>'
  };
  const art = {
    emoji_events: '<path d="M8 3h8v6a4 4 0 0 1-8 0V3ZM8 5H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4M12 13v5m-4 3h8m-9-3h10v3H7z"/>',
    military_tech: '<circle cx="12" cy="9" r="5"/><path d="m8 13-2 9 6-3 6 3-2-9M12 6v6m-3-3h6"/>',
    verified: '<path d="m12 2 3 2 4-.2.3 4L22 11l-2.7 3.2-.3 4-4-.2-3 2-3-2-4 .2-.3-4L2 11l2.7-3.2.3-4 4 .2Z"/><path d="m8.5 11 2.5 2.5 5-5"/>',
    task_alt: '<circle cx="12" cy="12" r="9"/><path d="m7 12 3 3 7-7"/>',
    check_circle: '<circle cx="12" cy="12" r="9"/><path d="m7 12 3 3 7-7"/>',
    shield: '<path d="M12 2 4 5v6c0 5 3.5 8.5 8 11 4.5-2.5 8-6 8-11V5Z"/>',
    verified_user: '<path d="M12 2 4 5v6c0 5 3.5 8.5 8 11 4.5-2.5 8-6 8-11V5Z"/><path d="m8 12 3 3 5-6"/>',
    account_tree: '<rect x="3" y="3" width="5" height="5" rx="1"/><rect x="16" y="3" width="5" height="5" rx="1"/><rect x="16" y="16" width="5" height="5" rx="1"/><path d="M8 5.5h6v13h2"/>',
    scoreboard: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M12 4v16M5 9h4m6 0h4M7 12v4m10-4v4"/>',
    sports_soccer: '<circle cx="12" cy="12" r="10"/><path d="m12 7 4 3-1.5 4.5h-5L8 10Zm-4 3-4-2m12 2 4-2m-10.5 6.5L7 19m7.5-4.5L17 19"/>',
    analytics: '<path d="M4 20V11m5 9V5m5 15v-7m5 7V9M2 21h20"/>',
    query_stats: '<path d="M3 20h18M5 16l5-5 4 2 5-7m-4 0h4v4"/>',
    timer: '<circle cx="12" cy="13" r="9"/><path d="M12 13V8m0 5 3 2M9 2h6"/>',
    alarm: '<circle cx="12" cy="13" r="8"/><path d="M12 8v5l3 2M4 4 2 6m18-2 2 2"/>',
    lock_clock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    play_circle: '<circle cx="12" cy="12" r="10"/><path d="m10 8 6 4-6 4Z"/>',
    play_arrow: '<path d="m8 5 12 7-12 7Z"/>',
    pause: '<path d="M8 5v14m8-14v14" stroke-width="4"/>',
    fast_forward: '<path d="m4 5 8 7-8 7Zm9 0 8 7-8 7Z"/>',
    arrow_forward: common.arrow,
    bolt: '<path d="M13 2 5 13h7l-1 9 8-11h-7Z"/>',
    group: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M17 5a3 3 0 0 1 0 6m1 4a5 5 0 0 1 3 5"/>',
    groups: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M17 5a3 3 0 0 1 0 6m1 4a5 5 0 0 1 3 5"/>',
    file_download: '<path d="M12 3v12m-4-4 4 4 4-4M4 17v4h16v-4"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
    close: '<path d="M5 5 19 19M19 5 5 19"/>',
    visibility: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    zoom_out: '<circle cx="10.5" cy="10.5" r="7"/><path d="M7 10.5h7m2 5 5 5"/>',
    zoom_in: '<circle cx="10.5" cy="10.5" r="7"/><path d="M7 10.5h7m-3.5-3.5v7m5 1.5 5 5"/>',
    center_focus_strong: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/><circle cx="12" cy="12" r="3"/>',
    replay: '<path d="M3 11a9 9 0 1 1 3 8M3 4v7h7"/>',
    restart_alt: '<path d="M3 11a9 9 0 1 1 3 8M3 4v7h7"/>',
    app_registration: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7 8h6m-6 4h5m-5 4h4m3-2 2 2 4-5"/>',
    add_circle: '<circle cx="12" cy="12" r="10"/><path d="M12 7v10m-5-5h10"/>',
    pending_actions: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 3"/>',
    error: '<circle cx="12" cy="12" r="10"/><path d="M12 7v6m0 4v.2"/>',
    warning: '<path d="m12 3 10 18H2Z"/><path d="M12 9v5m0 3v.2"/>',
    receipt_long: '<path d="M4 3h16v18l-3-2-3 2-3-2-3 2-4-2Z"/><path d="M8 8h8M8 12h8m-8 4h5"/>',
    light_mode: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2"/>',
    dark_mode: '<path d="M20 15.6A8 8 0 0 1 8.4 4 8.5 8.5 0 1 0 20 15.6Z"/>',
    badge: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M5 17c1-3 7-3 8 0m2-8h4m-4 4h4"/>',
    person: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    wifi_tethering: '<circle cx="12" cy="17" r="2"/><path d="M6 14a8 8 0 0 1 12 0M2 10a14 14 0 0 1 20 0"/>',
    stadium: '<path d="M3 8c0-7 18-7 18 0v10c-5 5-13 5-18 0Z"/><ellipse cx="12" cy="9" rx="7" ry="3"/><path d="M6 13v5m6-6v8m6-7v5"/>',
    stream: '<circle cx="12" cy="12" r="2"/><path d="M7 7a7 7 0 0 0 0 10m10-10a7 7 0 0 1 0 10M4 4a11 11 0 0 0 0 16m16-16a11 11 0 0 1 0 16"/>',
    sync: '<path d="M3 11a8 8 0 0 1 14-5l2 2m0-5v5h-5M21 13a8 8 0 0 1-14 5l-2-2m0 5v-5h5"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 11v6m0-10v.3"/>',
    login: '<path d="M13 4h7v16h-7M3 12h12m-4-4 4 4-4 4"/>',
    logout: '<path d="M11 4H4v16h7m1-8h10m-4-4 4 4-4 4"/>'
  };
  const generic = '<circle cx="12" cy="12" r="9"/><path d="M12 7v5m0 4v1"/>';
  function replace(node) {
    if (!node || node.nodeType !== 1 ||
        !node.classList?.contains("material-symbols-outlined") ||
        node.tagName.toLowerCase() === "svg") return;
    const name = node.textContent.trim();
    const svg = document.createElementNS(SVG_NS,"svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.8");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("class", node.className + " arena-svg-icon");
    svg.setAttribute("aria-hidden", "true");
    // Los iconos se anuncian mediante el texto del botón o su aria-label.
    svg.innerHTML = art[name] || generic;
    node.replaceWith(svg);
  }
  function process(node) {
    if (!node || node.nodeType !== 1) return;
    replace(node);
    node.querySelectorAll?.(".material-symbols-outlined:not(svg)").forEach(replace);
  }
  function ready() {
    process(document.body);
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const child of mutation.addedNodes) process(child);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    window.ArenaIcons = { refresh: () => process(document.body), symbols: Object.keys(art) };
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", ready, { once: true });
  } else ready();
})();
