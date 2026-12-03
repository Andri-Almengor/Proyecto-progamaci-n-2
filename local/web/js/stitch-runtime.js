/* Integración de las páginas HTML originales exportadas de Stitch.
 * Las plantillas y sus clases se conservan; las cifras proceden de /arena-data.
 * Nunca se muestran equipos, resultados ni tarjetas ficticios como datos oficiales. */
(() => {
  "use strict";
  const base = window.ARENA_BASE || "";
  const page = document.body.dataset.arenaPage;
  const $ = (q, root = document) => root?.querySelector(q) || null;
  const $$ = (q, root = document) =>
    Array.from(root?.querySelectorAll(q) || []);
  const go = (view, more = "") => `${base}/app?view=${view}${more}`;
  const esc = (s) =>
    String(s == null ? "" : s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const number = (x) => Number(x || 0).toLocaleString("es-CR");
  const short = (name) =>
    String(name || "?")
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0] || "")
      .join("")
      .toUpperCase()
      .slice(0, 3);
  const selected = (s) => s || "Por definir";
  const ink = (s) =>
    `<span class="font-title-sm text-title-sm font-bold text-on-surface">${esc(s)}</span>`;
  const state = { data: null, filter: 3 };
  const section = (i) => $(`[data-original-section="${i}"]`);
  const note = (
    text,
    title = "LAS ESTADÍSTICAS ESTARÁN DISPONIBLES AL INICIAR EL TORNEO",
  ) =>
    `<div class="arena-empty-state"><div class="arena-empty-icon"><span class="material-symbols-outlined">analytics</span></div><strong>${esc(title)}</strong><p>${esc(text)}</p></div>`;
  /** Formatea fechas del servidor para la región de Costa Rica. */
  function requestDate(s) {
    if (!s) return "Fecha por definir";
    let [y, m, d] = s.split("-");
    return `${d}/${m}/${y}`;
  }
  /** Muestra un estado de error recuperable sin dejar una página vacía. */
  function bannerError(text) {
    const main = $("main");
    if (main)
      main.innerHTML = `<div class="mx-auto max-w-3xl p-10">${note(text, "NO SE PUDIERON CARGAR LOS DATOS DEL TORNEO")}<a href="${go("inicio")}" class="arena-action">Reintentar</a></div>`;
  }
  /** Retira los skeletons y muestra las secciones en cascada. */
  function reveal() {
    window.ArenaIcons?.refresh?.();
    document.body.classList.remove("arena-loading");
    document.body.classList.add("arena-ready");
    const all = page==="home"
      ? $$("#arena-home > section:not([hidden])")
      : $$("main > div > section, main section, main > div > div");
    try {
    const seen = new Set();
    let i = 0;
    for (const el of all) {
      if (seen.has(el) || (!el.matches("section") && i > 12)) continue;
      seen.add(el);
      el.classList.add("arena-stagger");
      el.style.animationDelay = `${Math.min(i, 11) * 65}ms`;
      i++;
    }
    } finally {
    $("#arena-home-main")?.setAttribute("aria-busy","false");
    $("#arena-skeleton")?.setAttribute("aria-busy", "false");
    const reduced=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    window.setTimeout(() => $("#arena-skeleton")?.remove(), reduced?0:650);
    }
  }
  /** Mantiene el skeleton hasta completar el CSS/fuentes; con límite si hay red lenta. */
  async function readyForTypography() {
    window.ArenaIcons?.refresh?.();
    if (!document.fonts?.ready) return;
    await Promise.race([
      document.fonts.ready.catch(() => {}),
      new Promise((resolve) => window.setTimeout(resolve, 2200)),
    ]);
    window.ArenaIcons?.refresh?.();
  }
  /** Actualiza enlaces y permisos visibles de la barra de navegación. */
  function decorateNav(d) {
    // El encabezado se genera en el servidor: nunca inventar roles en el DOM.
    const header = $(".arena-ui-header");
    if (!header) return;
    const ticker = $("#arena-ticker-text", header);
    if (ticker) {
      ticker.textContent = d.tournament
        ? `${d.tournament.name} · ${d.finalized}/15 partidos`
        : "Aún no hay torneo";
      header.dataset.liveStatus = d.live?.phase === "PLAYING" || d.live?.phase === "BREAK" ? "live" : "idle";
    }
    const status = $("#arena-ticker-status", header);
    if (status) {
      status.textContent = d.live?.phase === "PLAYING"
        ? "● EN VIVO" : d.live?.phase === "BREAK"
          ? "DESCANSO" : d.tournament?.status === "FINALIZADO"
            ? "TORNEO FINALIZADO" : d.tournament ? "TORNEO ACTIVO" : "SIN TORNEO";
    }
  }
  function initializeTheme(){
    let mode=document.documentElement.classList.contains("dark")?"dark":"light";
    try{const saved=localStorage.getItem("arena-theme");if(saved==="dark"||saved==="light")mode=saved;}catch(error){/* storage blocked */}
    $$("[data-arena-theme]").forEach(button=>{button.onclick=()=>setTheme(button.dataset.arenaTheme);});
    setTheme(mode,false);
  }
  /** Aplica el tema visual, sin depender de almacenamiento disponible. */
  function setTheme(mode, save = true) {
    document.documentElement.classList.toggle("dark", mode === "dark");
    document.documentElement.classList.toggle("light", mode !== "dark");
    $$("[data-arena-theme]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.arenaTheme===mode)));
    if (save) {try{localStorage.setItem("arena-theme", mode);}catch(error){/* storage blocked */}}
  }
  function locateText(root, needle) {
    return $$("span,p,small,strong,div", root).filter(
      (e) =>
        e.children.length === 0 &&
        e.textContent.toLowerCase().includes(needle.toLowerCase()),
    );
  }
  /** Rellena el encabezado con la edición activa, año y premio reales. */
  function headline(label, numberText, description = "") {
    return `<div class="arena-headline" aria-live="polite"><strong>${esc(label)}</strong><span>${esc(numberText)}</span><small>${esc(description)}</small></div>`;
  }
  /** Resume los goles y faltas de los reportes disponibles. */
  function totalStats(matches) {
    return matches.filter((m) => m.done && m.report);
  }
  /** Construye campos de inscripción con el token CSRF del servidor. */
  function teamForm(a, logo) {
    return `<div class="arena-team-symbol">${esc(short(a))}</div>${ink(a)}`;
  }
  function drawHome(d) { window.ArenaHome.render(d); }
  // ETAPA 2 (ampliación): cuadro móvil accesible, búsqueda global y en vivo.
  // El panorama de escritorio sigue independiente para no alterar su diseño.
  let mobileRoundChoice = null;
  let mobileFocusHandled = false;
  let desktopFocusHandled = false;
  let bracketScoresVisible = true;
  const roundNames = ["", "Octavos", "Cuartos", "Semifinales", "Final"];
  const searchable = (value) => String(value || "").normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es").trim();

  function focusBracketOnDesktop(d) {
    if (desktopFocusHandled || !d?.tournament ||
        window.matchMedia?.("(max-width: 1399px)").matches) return;
    const id = Number(new URLSearchParams(location.search).get("focusMatch"));
    if (!id || !d.matches.some((m) => m.id === id)) return;
    const card = $('[data-real-match-id="' + id + '"]', $("#bracket-stage"));
    if (!card) return;
    desktopFocusHandled = true;
    card.classList.add("arena-bracket-focus");
    window.requestAnimationFrame?.(() =>
      card.scrollIntoView?.({ behavior: "smooth", block: "center", inline: "center" }));
  }

  function renderMobileBracket(d) {
    const viewport = $("#bracket-viewport");
    if (!viewport || !d) return;
    let mobile = $("#arena-mobile-bracket");
    if (!mobile) {
      mobile = document.createElement("section");
      mobile.id = "arena-mobile-bracket";
      mobile.className = "arena-mobile-bracket";
      mobile.setAttribute("aria-label", "Cuadro del torneo por rondas");
      viewport.parentNode.insertBefore(mobile, viewport);

      const chooseRound = (round, focusTab = false) => {
        if (!Number.isInteger(round) || round < 1 || round > 4) return;
        mobileRoundChoice = round;
        renderMobileBracket(state.data);
        if (focusTab) mobile.querySelector?.('[data-mobile-round="' + round + '"]')
          ?.focus?.({ preventScroll: true });
      };
      mobile.addEventListener("click", (event) => {
        const tab = event.target.closest("[data-mobile-round]");
        if (tab) { chooseRound(Number(tab.dataset.mobileRound), true); return; }
        const prevNext = event.target.closest("[data-mobile-step]");
        if (prevNext) {
          chooseRound(mobileRoundChoice + Number(prevNext.dataset.mobileStep), true);
          return;
        }
        const goLive = event.target.closest("[data-mobile-live]");
        if (goLive) {
          const liveMatch = state.data?.matches.find((m) => m.live) ||
            state.data?.matches.find((m) => m.id === state.data?.live?.matchId);
          if (!liveMatch) return;
          const search = $("#bracket-search");
          if (search) search.value = "";
          $("#clear-search")?.classList.add("hidden");
          chooseRound(liveMatch.round);
          mobile.querySelector?.('[data-mobile-match="' + liveMatch.id + '"]')
            ?.scrollIntoView?.({ behavior: "smooth", block: "center" });
          return;
        }
        const button = event.target.closest("[data-mobile-match]");
        if (!button) return;
        const match = state.data?.matches.find(
          (m) => m.id === Number(button.dataset.mobileMatch));
        if (!match) return;
        const card = $('[data-real-match-id="' + match.id + '"]', $("#bracket-stage")) ||
          { dataset: { winner: match.done ? (match.winnerId === match.aId ?
            match.aName : match.bName) : "Por definir" } };
        openMatchDrawer(match, card);
      });
      mobile.addEventListener("keydown", (event) => {
        const tab = event.target.closest("[data-mobile-round]");
        if (!tab || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const current = Number(tab.dataset.mobileRound);
        const next = event.key === "Home" ? 1 : event.key === "End" ? 4 :
          Math.max(1, Math.min(4, current + (event.key === "ArrowRight" ? 1 : -1)));
        chooseRound(next, true);
      });
    }

    const matches = Array.isArray(d.matches) ? d.matches : [];
    if (!d.tournament) {
      const empty = '<div class="arena-mobile-empty">' +
        note("Todavía no se ha creado el cuadro del torneo. Cuando se registren los 16 equipos participantes, aparecerán las cuatro rondas.", "CUADRO POR DEFINIR") +
        '</div>';
      if (mobile.innerHTML !== empty) mobile.innerHTML = empty;
      return;
    }

    const focusId = Number(new URLSearchParams(location.search).get("focusMatch"));
    const focus = matches.find((m) => m.id === focusId);
    const live = matches.find((m) => m.live) ||
      matches.find((m) => m.id === d.live?.matchId &&
        d.live?.phase === "PLAYING");
    if (!mobileRoundChoice) mobileRoundChoice = focus?.round || live?.round ||
      matches.find((m) => m.ready && !m.done)?.round || 1;

    const query = searchable($("#bracket-search")?.value);
    const selected = matches.filter((m) => m.round === mobileRoundChoice);
    // La búsqueda no debe ignorar equipos que aparecen en otra ronda.
    const results = (query ? matches.filter((m) =>
      searchable(m.aName).includes(query) || searchable(m.bName).includes(query)
    ) : selected).sort((x, y) => x.round - y.round || x.position - y.position);
    const completed = matches.filter((m) => m.done).length;
    const gamesCount = matches.length || 15;
    const percent = Math.min(100, Math.round(completed / gamesCount * 100));
    const row = (m, side) => {
      const isHome = side === "A";
      const name = (isHome ? m.aName : m.bName) || "Por definir";
      const teamId = isHome ? m.aId : m.bId;
      const winner = !!m.done && teamId != null && m.winnerId === teamId;
      const score = isHome ? m.scoreA : m.scoreB;
      const visibleScore = bracketScoresVisible && (m.done || m.live);
      return '<div class="arena-mobile-team" data-winner="' + winner + '">' +
        '<span class="arena-mobile-crest">' + esc(short(name)) + '</span>' +
        '<span class="arena-mobile-team-name">' + esc(name) + '</span>' +
        '<span class="arena-mobile-result">' +
        esc(visibleScore ? (score ?? 0) : "—") + '</span></div>';
    };
    const card = (m) => {
      const playing = !!m.live || (d.live?.phase === "PLAYING" && d.live.matchId === m.id);
      const status = playing ? "● EN VIVO" : m.done ? "FINALIZADO" :
        m.ready ? "LISTO" : "PENDIENTE";
      const scoresText = bracketScoresVisible && (m.done || playing) ?
        " · " + (m.scoreA ?? 0) + " a " + (m.scoreB ?? 0) : "";
      return '<button type="button" class="arena-mobile-match" data-mobile-match="' +
        Number(m.id) + '" data-live="' + playing +
        '" data-focused="' + (focusId === m.id) +
        '" aria-label="' + esc(roundNames[m.round] + " " + m.position +
        ": " + (m.aName || "Por definir") + " contra " +
        (m.bName || "Por definir") + scoresText + ", " + status) + '">' +
        '<div class="arena-mobile-match-top"><span>' +
        (query ? esc(roundNames[m.round]) + " · " : "") +
        'Partido ' + m.position + '</span><span class="arena-mobile-status">' +
        status + (playing && Number.isFinite(d.live?.minute) ?
          " · " + d.live.minute + "'" : "") +
        '</span></div>' + row(m, "A") + row(m, "B") +
        '<div class="arena-mobile-match-bottom"><span>' +
        (m.done ? "Resultado definitivo" : playing ? "Marcador en directo" :
          "Por disputar") +
        '</span><span class="arena-mobile-detail">Ver detalle</span></div></button>';
    };
    const markup =
      '<div class="arena-mobile-progress" role="status">' +
      '<span>Progreso del torneo</span><strong>' + completed + ' de ' +
      gamesCount + ' partidos</strong><div class="arena-mobile-progress-track">' +
      '<div style="width:' + percent + '%"></div></div></div>' +
      (live ? '<button type="button" class="arena-mobile-live-jump" data-mobile-live="true">' +
        '<span>● EN VIVO · ' + esc(roundNames[live.round]) +
        ' · ' + esc(live.aName || "Por definir") + ' vs ' +
        esc(live.bName || "Por definir") +
        '</span><strong>Ir al partido</strong></button>' : "") +
      '<div class="arena-mobile-rounds" role="tablist" aria-label="Fase del torneo">' +
      roundNames.slice(1).map((name, index) => {
        const round = index + 1;
        const all = matches.filter((m) => m.round === round);
        const completedRound = all.filter((m) => m.done).length;
        return '<button type="button" role="tab" class="arena-mobile-round" ' +
          'data-mobile-round="' + round + '" aria-controls="arena-mobile-round-results" ' +
          'tabindex="' + (round === mobileRoundChoice ? "0" : "-1") + '" ' +
          'aria-selected="' + (round === mobileRoundChoice) + '">' +
          '<span>' + name + '</span><small>' + completedRound + '/' +
          (all.length || [0,8,4,2,1][round]) + '</small></button>';
      }).join("") + '</div>' +
      '<div class="arena-mobile-round-title"><span>' +
      (query ? "Resultados en todas las rondas" : roundNames[mobileRoundChoice]) +
      '</span><span>' + results.length + ' partido' +
      (results.length === 1 ? "" : "s") + '</span></div>' +
      '<div id="arena-mobile-round-results" class="arena-mobile-match-list" ' +
      'role="tabpanel" aria-label="Partidos del torneo">' +
      (results.length ? results.map(card).join("") :
        '<p class="arena-mobile-empty-results">' +
        (query ? "No hay equipos que coincidan con la búsqueda." :
          "No hay partidos disponibles en esta ronda.") + '</p>') +
      '</div>' +
      '<div class="arena-mobile-pager">' +
      '<button type="button" data-mobile-step="-1" ' +
      (mobileRoundChoice === 1 ? "disabled " : "") +
      'aria-label="Ronda anterior">Anterior</button>' +
      '<button type="button" data-mobile-step="1" ' +
      (mobileRoundChoice === 4 ? "disabled " : "") +
      'aria-label="Ronda siguiente">Siguiente</button></div>';

    if (mobile.innerHTML !== markup) {
      // Preservar el foco de teclado cuando el polling actualiza los marcadores.
      const active = document.activeElement;
      const hadFocus = !!(active && mobile.contains?.(active));
      const focusRound = hadFocus ? active.getAttribute?.("data-mobile-round") : null;
      const focusMatch = hadFocus ? active.getAttribute?.("data-mobile-match") : null;
      mobile.innerHTML = markup;
      const restoreSelector = focusRound ? '[data-mobile-round="' + focusRound + '"]' :
        focusMatch ? '[data-mobile-match="' + focusMatch + '"]' : null;
      if (restoreSelector) mobile.querySelector?.(restoreSelector)
        ?.focus?.({ preventScroll: true });
    }
    if (focus && !mobileFocusHandled &&
        window.matchMedia?.("(max-width: 1399px)").matches && !query) {
      const target = mobile.querySelector?.('[data-mobile-match="' + focus.id + '"]');
      if (target) {
        mobileFocusHandled = true;
        window.requestAnimationFrame?.(() =>
          target.scrollIntoView?.({ behavior: "smooth", block: "center" }));
      }
    }
  }

  /** Dibuja las 15 posiciones y resultados del cuadro eliminatorio. */
  /** Estadísticas reales del cuadro, sin valores de ejemplo. */
  function eventLabel(type) {
    return ({GOL:"Gol",CAMBIO:"Sustitución",AMARILLA:"Tarjeta amarilla",ROJA:"Tarjeta roja"})[type]||"Evento";
  }
  function eventSymbol(type) {
    if(type==="AMARILLA"||type==="ROJA")return '<i class="arena-discipline-card" data-card="'+type+'" aria-hidden="true"></i>';
    return '<span class="material-symbols-outlined text-secondary text-lg">'+(type==="GOL"?"sports_soccer":"sync")+'</span>';
  }
  function drawBracketSummary(d) {
    const summary = $("#arena-bracket-summary");
    if (!summary) return;
    const tournament = d?.tournament;
    summary.hidden = !tournament;
    const matches = Array.isArray(d?.matches) ? d.matches : [];
    const done = matches.filter(m => m.done);
    const live = matches.some(m => m.live);
    const total = done.reduce((sum,m) => sum + Number(m.scoreA || 0) + Number(m.scoreB || 0),0);
    const top = d?.scorers?.find(s => Number(s.goals) > 0);
    const nextRound = matches.find(m => !m.done)?.round;
    const phase = ["", "Octavos", "Cuartos", "Semifinales", "Gran final"][nextRound] || "Por comenzar";
    const finished = tournament?.status === "FINALIZADO";
    const values = {
      goals: tournament && (done.length || live) && bracketScoresVisible ? String(d.totalGoals ?? total) : "—",
      average: tournament && done.length && bracketScoresVisible ? "Promedio " + (total / done.length).toFixed(2) + " por partido" : "—",
      cards: tournament && bracketScoresVisible && d.discipline?.yellow!=null && d.discipline?.red!=null ? String(d.discipline.yellow+d.discipline.red) : "—",
      cardDetails: tournament && bracketScoresVisible && d.discipline?.yellow!=null && d.discipline?.red!=null
        ? d.discipline.yellow+" amarillas · "+d.discipline.red+" rojas"+(d.discipline.covered<d.discipline.expected?" (parcial)":"")
        : "Sin datos disciplinarios",
      scorer: tournament && top && bracketScoresVisible ? top.player + " (" + top.team + ")" : "—",
      scorerGoals: tournament && top && bracketScoresVisible ? top.goals + " goles marcados" : "—",
      status: tournament ? (finished ? "Finalizado" : "Activo") : "—",
      phase: tournament ? (finished ? (tournament.championName && bracketScoresVisible ? "Campeón: " + tournament.championName : "Torneo concluido") : phase) : "—"
    };
    for (const [key,value] of Object.entries(values)) {
      const field = summary.querySelector('[data-summary="' + key + '"]');
      if (field) field.textContent = value;
    }
  }
  function drawBracket(d) {
    drawBracketSummary(d);
    const main = $("main"),
      stage = $("#bracket-stage"),
      viewport = $("#bracket-viewport");
    const title = $$("h1,h2", main).find((e) =>
      /copa|gran|cuadro/i.test(e.textContent),
    );
    if (title)
      title.textContent = d.tournament
        ? `${d.tournament.name} — CUADRO ELIMINATORIO`
        : "CUADRO ELIMINATORIO — 2026";
    const bracketTitle = $("#arena-bracket-title");
    if (bracketTitle) bracketTitle.textContent = d.tournament?.name
      ? d.tournament.name + " · Cuadro eliminatorio" : "Cuadro eliminatorio";
    const bracketPrize = $("#arena-bracket-prize");
    if (bracketPrize) bracketPrize.textContent = d.tournament
      ? "Premio mayor: ₡ " + number(d.tournament.prize) : "Premio por confirmar";
    const trophyName = $("#arena-bracket-trophy-name");
    if (trophyName) trophyName.textContent = d.tournament?.name || "Torneo 2026";
    const coords = {
      "M-OCT-L1": [1, 1],
      "M-OCT-L2": [1, 2],
      "M-OCT-L3": [1, 3],
      "M-OCT-L4": [1, 4],
      "M-OCT-R1": [1, 5],
      "M-OCT-R2": [1, 6],
      "M-OCT-R3": [1, 7],
      "M-OCT-R4": [1, 8],
      "M-QF-L1": [2, 1],
      "M-QF-L2": [2, 2],
      "M-QF-R1": [2, 3],
      "M-QF-R2": [2, 4],
      "M-SF-A": [3, 1],
      "M-SF-B": [3, 2],
      "M-GRAND-FINAL": [4, 1],
    };
    if (!d.tournament) {
      if (stage) {
        stage.classList.add("hidden");
        const el = document.createElement("div");
        el.className = "arena-bracket-empty";
        el.innerHTML = note(
          "Cuando el administrador inicie un torneo de 16 equipos, el cuadro se completará automáticamente.",
        );
        stage.parentElement.insertBefore(el, stage);
      }
    } else {
      for (const card of $$("[data-match-id]", main)) {
        const spec = coords[card.dataset.matchId];
        if (!spec) continue;
        const m = d.matches.find(
          (x) => x.round === spec[0] && x.position === spec[1],
        );
        if (!m) continue;
        card.dataset.realMatchId = String(m.id);
        card.dataset.t1 = m.aName || "Por definir";
        card.dataset.t2 = m.bName || "Por definir";
        card.dataset.s1 = m.scoreA == null ? "—" : String(m.scoreA);
        card.dataset.s2 = m.scoreB == null ? "—" : String(m.scoreB);
        card.dataset.winner =
          m.winnerId === m.aId
            ? m.aName
            : m.winnerId === m.bId
              ? m.bName
              : "Por definir";
        card.dataset.date = "Fecha no programada";
        card.dataset.stadium = "Ubicación no registrada";
        card.classList.toggle("arena-match-pending", !m.done);
        card.classList.toggle("arena-match-in-play", !!m.live);
        const first = $$(".team-row", card);
        if (first.length >= 2) {
          [0, 1].forEach((side) => {
            const row = first[side],
              name = side ? m.bName : m.aName,
              teamId = side ? m.bId : m.aId,
              score = side ? m.scoreB : m.scoreA;
            row.dataset.team = name || "Por definir";
            const label = $$("span", row).find((x) =>
              x.classList.contains("truncate"),
            );
            if (label) label.textContent = name || "Por definir";
            const badge = $$("span", row).find((x) =>
              x.classList.contains("shrink-0"),
            );
            if (badge) badge.textContent = teamId ? short(name) : "·";
            const pill = $(".score-pill", row);
            if (pill) pill.textContent = m.done || m.live ? String(score) : "—";
            row.classList.toggle(
              "arena-bracket-winner",
              !!m.done && m.winnerId === teamId,
            );
            row.classList.toggle(
              "arena-bracket-loser",
              !!m.done && m.winnerId !== teamId,
            );
          });
        } else if (spec[0] === 4) {
          const firstFinalist = $('[data-arena-finalist="A"]');
          const secondFinalist = $('[data-arena-finalist="B"]');
          if (firstFinalist) firstFinalist.textContent = m.aName || "Por definir";
          if (secondFinalist) secondFinalist.textContent = m.bName || "Por definir";
          const nameSpans = $$("span.truncate", card);
          if (nameSpans[0]) nameSpans[0].textContent = m.aName || "Por definir";
          if (nameSpans[1]) nameSpans[1].textContent = m.bName || "Por definir";
          $$(".score-pill", card).forEach(
            (x, i) =>
              (x.textContent = m.done || m.live ? String(i ? m.scoreB : m.scoreA) : "—"),
          );
        }
        const header = $("div.flex.items-center.justify-between span", card);
        if (header)
          header.textContent = `${["", "OCTAVOS", "CUARTOS", "SEMIFINAL", "GRAN FINAL"][m.round]} ${m.position} • ${m.done ? "FINALIZADO" : m.ready ? "LISTO" : "PENDIENTE"}`;
        const finalBadge = $('[data-arena-final-status]', card);
        if (finalBadge) finalBadge.textContent =
          m.live ? "EN VIVO" : m.done ? "FINALIZADO" :
          m.ready ? "LISTO" : "PENDIENTE";
        const last = $("div.mt-1,div.mt-2", card);
        if (last && spec[0] === 3)
          last.innerHTML = `<span class="text-secondary">${m.done ? "Clasificado: " + esc(card.dataset.winner) : "Camino a la final"}</span><span>${m.done ? "90\u2032" : "Por jugar"}</span>`;
        card.setAttribute("tabindex", "0");
        card.setAttribute("role", "button");
        card.addEventListener("click", () => openMatchDrawer(
          state.data?.matches.find((x) => x.id === m.id) || m, card));
        card.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openMatchDrawer(state.data?.matches.find((x) => x.id === m.id) || m, card);
          }
        });
      }
      // Suprimimos fechas y sedes ficticias del ejemplo que no existen en MySQL.
      $$(".stage-col", main).forEach((col) => {
        const elements = locateText(col, "Mar")
          .concat(locateText(col, "Sáb"))
          .concat(locateText(col, "Miércoles"));
        elements.forEach((e) => {
          if (e.textContent.length < 60)
            e.textContent = "Pendiente de programación";
        });
      });
    }
    renderMobileBracket(d);
    focusBracketOnDesktop(d);
    let zoom = 1;
    const zoomLabel = $("#zoom-level");
    const doZoom = (n) => {
      zoom = Math.max(0.6, Math.min(1.4, n));
      if (stage) stage.style.transform = `scale(${zoom})`;
      if (zoomLabel) zoomLabel.textContent = `${Math.round(zoom * 100)}%`;
    };
    $("#zoom-in")?.addEventListener("click", () => doZoom(zoom + 0.1));
    $("#zoom-out")?.addEventListener("click", () => doZoom(zoom - 0.1));
    $("#zoom-reset")?.addEventListener("click", () => doZoom(1));
    let scores = true;
    $("#toggle-scores")?.addEventListener("click", () => {
      scores = !scores;
      bracketScoresVisible = scores;
      drawBracketSummary(state.data);
      $$(".score-pill", main).forEach((e) => {
        if (!scores) {
          e.dataset.original = e.textContent;
          e.textContent = "—";
        } else e.textContent = e.dataset.original || "—";
      });
      renderMobileBracket(state.data);
      const label = $("#scores-label");
      if (label)
        label.textContent = scores
          ? "Ocultar marcadores"
          : "Mostrar marcadores";
    });
    const input = $("#bracket-search");
    input?.addEventListener("input", () => {
      const q = input.value.toLowerCase().trim();
      $$("[data-match-id]", main).forEach((el) =>
        el.classList.toggle(
          "opacity-30",
          !!q &&
            !(el.dataset.t1 || "").toLowerCase().includes(q) &&
            !(el.dataset.t2 || "").toLowerCase().includes(q),
        ),
      );
      $("#clear-search")?.classList.toggle("hidden", !q);
      renderMobileBracket(state.data);
    });
    $("#clear-search")?.addEventListener("click", () => {
      input.value = "";
      input.dispatchEvent(new Event("input"));
    });
    $$(".filter-btn").forEach((btn) =>
      btn.addEventListener("click", () => {
        const stageFilter = btn.dataset.filter;
        $$(".filter-btn").forEach((b) =>
          b.classList.toggle("arena-filter-active", b === btn),
        );
        $$(".stage-col").forEach((el) => {
          const filtered =
            stageFilter !== "all" && el.dataset.stage !== stageFilter;
          el.style.opacity = filtered ? ".25" : "1";
          el.style.filter = filtered ? "grayscale(100%)" : "none";
        });
      }),
    );
    $("#btn-export-bracket")?.addEventListener("click", () => exportBracket(d));
    $("#close-drawer")?.addEventListener("click", closeDrawer);
    $("#drawer-backdrop")?.addEventListener("click", closeDrawer);
  }
  function closeDrawer() {
    $("#match-drawer")?.classList.add("translate-x-full");
    $("#drawer-backdrop")?.classList.add("hidden");
  }
  /** Muestra el detalle del partido seleccionado desde datos persistidos. */
  function openMatchDrawer(m, card) {
    const drawer = $("#match-drawer"),
      backdrop = $("#drawer-backdrop");
    if (!drawer) return;
    drawer.dataset.currentMatchId = String(m.id);
    const live = state.data?.live;
    const inProgress = !!m.live && live?.phase === "PLAYING";
    const fields = {
      "#drawer-match-code": `PARTIDO ${m.position}`,
      "#drawer-stage-badge": [
        "",
        "OCTAVOS DE FINAL",
        "CUARTOS DE FINAL",
        "SEMIFINAL",
        "GRAN FINAL",
      ][m.round],
      "#drawer-team-1": m.aName || "Por definir",
      "#drawer-team-2": m.bName || "Por definir",
      "#drawer-score-1": m.done || inProgress ? m.scoreA : "—",
      "#drawer-score-2": m.done || inProgress ? m.scoreB : "—",
      "#drawer-winner": inProgress
        ? "EN VIVO · MINUTO " + live.minute
        : m.done ? card.dataset.winner : "Por definir",
      "#drawer-stadium": "Sede no registrada",
    };
    Object.entries(fields).forEach(([q, value]) => {
      const e = $(q);
      if (e) e.textContent = String(value);
    });
    // El contenido de los eventos y comparativas del drawer proviene de los mismos datos persistidos.
    const timeline = $(".arena-drawer-timeline", drawer) || $$("span", drawer)
      .find((e) => e.textContent.includes("14' GOL"))
      ?.closest(".space-y-2");
    if (timeline) timeline.classList.add("arena-drawer-timeline");
    const matchEvents = m.report?.events || (inProgress
      ? (live.events || []).map((event) => ({
          ...event, team: event.side === "A" ? m.aName : m.bName
        }))
      : []);
    if (timeline) {
      timeline.innerHTML = matchEvents.length
        ? matchEvents
            .map(
              (e) =>
                `<div class="flex justify-between gap-2 border-b border-outline py-2 text-[11px]"><span class="text-secondary font-bold">${e.minute}' ${esc(eventLabel(e.type))}</span><span>${esc(e.player)} · ${esc(e.team)}</span></div>`,
            )
            .join("")
        : `<p class="p-3 text-sm">${inProgress ? "El partido está en juego. Los eventos aparecerán durante los próximos minutos." : m.done ? "No hay eventos disponibles" : "Este encuentro todavía no ha iniciado."}</p>`;
    }
    const numbers = $$("div.font-bold", drawer).filter(
      (e) =>
        e.textContent.includes("58%") ||
        e.textContent.includes("9 vs 3") ||
        e.textContent.includes("11 vs 14"),
    );
    const stats = m.report?.total || (inProgress ? {
      possessionA: live.first?.possessionA ?? 50,
      possessionB: live.first?.possessionB ?? 50,
      onA: (live.first?.onA || 0) + (live.second?.onA || 0),
      onB: (live.first?.onB || 0) + (live.second?.onB || 0),
      foulsA: (live.first?.foulsA || 0) + (live.second?.foulsA || 0),
      foulsB: (live.first?.foulsB || 0) + (live.second?.foulsB || 0)
    } : null);
    if (stats)
      numbers.forEach((el, i) => {
        const val =
          i === 0
            ? `${stats.possessionA}% vs ${stats.possessionB}%`
            : i === 1
              ? `${stats.onA} vs ${stats.onB}`
              : `${stats.foulsA} vs ${stats.foulsB}`;
        el.textContent = val;
      });
    const replay = $("#btn-replay-sim"),
      details = $("#btn-view-stats");
    if (replay) {
      replay.disabled = !m.done;
      replay.onclick = () =>
        (location.href = go("partido", `&id=${m.id}&play=1`));
    }
    if (details) {
      details.disabled = !m.done;
      details.innerHTML =
        '<span class="material-symbols-outlined text-[16px]">query_stats</span> Ver estadísticas completas';
      details.onclick = () => (location.href = go("partido", `&id=${m.id}`));
    }
    drawer.classList.remove("translate-x-full");
    backdrop?.classList.remove("hidden");
  }
  /** Exporta una representación del cuadro visible. */
  function exportBracket(d) {
    const matches = d.matches;
    if (!matches.length) return;
    const escSvg = (s) =>
      String(s || "").replace(
        /[&<>"']/g,
        (x) =>
          ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&apos;",
          })[x],
      );
    const roundW = 260,
      gap = 15;
    let blocks = "";
    for (let round = 1; round <= 4; round++)
      for (const m of matches.filter((x) => x.round === round)) {
        const x = 25 + (round - 1) * (roundW + gap),
          y =
            70 +
            (m.position - 1) * (88 * 2 ** (round - 1)) +
            44 * (2 ** (round - 1) - 1);
        blocks += `<g><rect x="${x}" y="${y}" width="260" height="73" fill="#fff" stroke="#111827"/><text x="${x + 9}" y="${y + 17}" font-size="11" fill="#d97706">RONDA ${round} · ${m.position}</text><text x="${x + 9}" y="${y + 37}" font-size="12" fill="#111827">${escSvg((m.aName || "Por definir").slice(0, 29))} ${m.scoreA ?? "—"}</text><text x="${x + 9}" y="${y + 55}" font-size="12" fill="#111827">${escSvg((m.bName || "Por definir").slice(0, 29))} ${m.scoreB ?? "—"}</text></g>`;
      }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1160" height="900" viewBox="0 0 1160 900"><rect width="1160" height="900" fill="#f9fafb"/><text x="25" y="37" font-size="25" font-family="sans-serif" font-weight="bold">${escSvg(d.tournament?.name || "Bracket Arena")} · 2026</text>${blocks}</svg>`;
    const url = URL.createObjectURL(
      new Blob([svg], { type: "image/svg+xml;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "bracket-arena-2026.svg";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  /** Presenta controles de administración según el rol de usuario. */
  function drawAdmin(d) {
    const sections = $$("main section").filter((element) => element.id !== "arena-live-panel");
    const panel = sections[0],
      batch = sections[1],
      management = sections[2],
      registry = sections[3];
    const active = d.tournament?.status === "ACTIVO";
    const runningLive = d.live?.mode === "LIVE" &&
      (d.live.phase === "PLAYING" || d.live.phase === "BREAK");
    const adminWalker = document.createTreeWalker(
        $("main"),
        NodeFilter.SHOW_TEXT,
      ),
      adminText = [];
    while (adminWalker.nextNode()) adminText.push(adminWalker.currentNode);
    adminText.forEach((n) => {
      n.textContent = n.textContent
        .replace(
          /COPA PREMIER 2026/g,
          d.tournament?.name || "Sin torneo activo",
        )
        .replace(/Hash: 88F4-CP25-LIVE/g, "DATOS PERSISTIDOS EN EL SERVIDOR")
        .replace(
          /Cuadro Bloqueado \(16\/16 Seeds\)/g,
          d.tournament ? "Cuadro generado (16 equipos)" : "Sin cuadro generado",
        );
    });
    const badges = panel ? $$(":scope > div", panel) : [];
    const summaries = [
      [
        "Inscripción Oficial",
        String(d.approved),
        "Clubes habilitados",
      ],
      [
        "Partidos Disputados",
        `${d.finalized} / 15`,
        `${Math.round((d.finalized / 15) * 100)}% del cuadro`,
      ],
      [
        "Partidos Pendientes",
        `${d.tournament ? 15 - d.finalized : 0}`,
        d.tournament ? "Encuentros restantes" : "Esperando primer torneo",
      ],
      [
        "Estado del Torneo",
        d.tournament?.status || "SIN TORNEO",
        d.tournament?.name || "Crea tu primer torneo",
      ],
    ];
    badges.slice(0, 4).forEach((card, i) => {
      card.innerHTML = `<div class="flex justify-between items-start"><span class="font-label-md text-label-md uppercase text-on-surface-variant">${summaries[i][0]}</span><span class="material-symbols-outlined text-secondary">${["verified", "scoreboard", "pending_actions", "bolt"][i]}</span></div><strong class="font-headline-lg text-headline-lg text-primary mt-3">${esc(summaries[i][1])}</strong><span class="font-body-sm text-body-sm text-on-surface-variant mt-2">${esc(summaries[i][2])}</span>`;
    });
    // Habilitamos «Nuevo torneo» solamente cuando no existe uno activo.
    const btn = $("#arena-new-tournament");
    if (btn) {
      btn.disabled = active;
      btn.classList.toggle("opacity-50", active);
      btn.classList.toggle("cursor-not-allowed", active);
      if (!active)
        btn.addEventListener("click", () => (location.href = go("crear")));
    }
    if (batch) {
      const b = $("#open-batch-sim-modal");
      if (b) b.disabled = !active || runningLive;
      // Alternativa a la simulación completa para un torneo ya creado.
      let liveControls = $("#arena-admin-live-controls");
      if (!liveControls) {
        liveControls = document.createElement("div");
        liveControls.id = "arena-admin-live-controls";
        liveControls.className = "arena-admin-live-options";
        batch.appendChild(liveControls);
      }
      liveControls.innerHTML = runningLive
        ? '<strong>● TRANSMISIÓN EN VIVO ACTIVA</strong><p>Cada partido dura 60 segundos y existe una pausa de 20 segundos. Inicio y Cuadro se sincronizan para todos los visitantes. Los resultados manuales están bloqueados durante la secuencia.</p>'
        : active && d.live?.mode !== "LIVE"
          ? '<strong>SIMULACIÓN PARTIDO POR PARTIDO</strong><p>Transmitir cada encuentro en vivo a todos los visitantes, con goles y estadísticas minuto a minuto.</p><button type="button" class="arena-action" id="arena-start-live">▶ Iniciar transmisión en vivo (60 s / partido)</button>'
          : '<p>Creá un torneo activo para iniciar la transmisión secuencial.</p>';
      $("#arena-start-live")?.addEventListener("click", () => {
        if (confirm("Se iniciarán los encuentros en vivo, uno cada 60 segundos con pausas de 20 segundos. ¿Continuar?")) {
          submit("tournament.simulateLive", {}, d.csrf);
        }
      });
      b?.addEventListener("click", () =>
        $("#batch-sim-modal")?.classList.remove("hidden"),
      );
      const modal = $("#batch-sim-modal");
      if (modal) {
        $("#close-batch-sim-modal")?.addEventListener("click", () =>
          modal.classList.add("hidden"),
        );
        modal.addEventListener("click", (ev) => {
          if (ev.target === modal) modal.classList.add("hidden");
        });
        const buttonConfirm = $("#confirm-batch-sim");
        if (buttonConfirm) {
          buttonConfirm.addEventListener("click", () => {
            if (
              !window.confirm(
                "¿Confirmás que querés simular definitivamente todos los encuentros pendientes?",
              )
            )
              return;
            submit("tournament.simulateAll", {}, d.csrf);
          });
        }
      }
    }
    if (management) {
      // La estructura y los encabezados exportados de Stitch se preservan;
      // solo reemplazamos el listado de partidas de ejemplo por formularios reales.
      const content = management.children[1];
      if (content) {
        if (!d.tournament) {
          content.innerHTML = note(
            "Seleccioná 16 equipos aprobados al crear un torneo para gestionar los encuentros.",
            "AÚN NO HAY TORNEO ACTIVO",
          );
        } else {
          content.innerHTML = [1, 2, 3, 4]
            .map((round) => {
              const matches = d.matches.filter((m) => m.round === round);
              const cards = matches
                .map((m) => {
                  const stage = [
                    "",
                    "OCTAVOS",
                    "CUARTOS",
                    "SEMIFINAL",
                    "GRAN FINAL",
                  ][round];
                  return `<div class="bg-surface rounded p-space-md shadow-sm flex flex-col justify-between gap-space-md arena-admin-match" data-admin-round="${round}">
            <div class="flex justify-between items-center"><span class="font-label-sm text-label-sm uppercase tracking-widest text-on-surface-variant">LLAVE ${stage}-${m.position}</span><span class="font-label-sm text-label-sm bg-surface-container-high px-2 py-1">${m.done ? "FINALIZADO" : m.ready ? "LISTO" : "PENDIENTE"}</span></div>
            <div class="arena-admin-score"><div>${esc(m.aName || "Por definir")}</div><strong>${m.scoreA ?? "—"} : ${m.scoreB ?? "—"}</strong><div>${esc(m.bName || "Por definir")}</div></div>
            ${
              m.done
                ? `<a class="arena-action-secondary" href="${go("partido", `&id=${m.id}`)}"><span class="material-symbols-outlined text-sm">receipt_long</span> Ver ficha técnica</a>`
                : m.ready && !runningLive
                  ? `<form method="post" action="${base}/app" class="arena-admin-result"><input type="hidden" name="csrf" value="${esc(d.csrf)}"><input type="hidden" name="action" value="match.result"><input type="hidden" name="matchId" value="${m.id}"><div><label>Goles local <input type="number" min="0" max="999" name="scoreA" value="0" required></label><label>Goles visitante <input type="number" min="0" max="999" name="scoreB" value="0" required></label></div><button type="submit" class="arena-action-secondary">✓ Confirmar resultado y avanzar</button></form>
              <form method="post" action="${base}/app" class="arena-admin-result" data-sim-form><input type="hidden" name="csrf" value="${esc(d.csrf)}"><input type="hidden" name="action" value="match.simulate"><input type="hidden" name="matchId" value="${m.id}"><button class="arena-action" type="submit">⚡ Simular este partido</button></form>`
                  : `<p class="text-on-surface-variant text-sm">${runningLive && m.ready ? "Partido gestionado por la transmisión en vivo." : "Esperando clasificados de la ronda anterior."}</p>`
            }
            </div>`;
                })
                .join("");
              return `<div class="arena-admin-group" data-round-group="${round}"><div class="arena-admin-group-title"><strong>${["", "Ronda 1: Octavos de final", "Ronda 2: Cuartos de final", "Ronda 3: Semifinales", "Ronda 4: Gran final"][round]}</strong><small>${matches.filter((m) => m.done).length}/${matches.length} disputados</small></div><div class="grid grid-cols-1 lg:grid-cols-2 gap-space-md">${cards}</div></div>`;
            })
            .join("");
          $$("[data-sim-form]", content).forEach((f) =>
            f.addEventListener("submit", (e) => {
              if (
                !confirm("Este resultado simulado será definitivo. ¿Continuar?")
              )
                e.preventDefault();
            }),
          );
          $$(".arena-admin-result", content)
            .filter((f) => !f.matches("[data-sim-form]"))
            .forEach((f) =>
              f.addEventListener("submit", (e) => {
                const a = Number(f.elements.scoreA.value),
                  b = Number(f.elements.scoreB.value);
                if (
                  !Number.isInteger(a) ||
                  !Number.isInteger(b) ||
                  a === b ||
                  a < 0 ||
                  b < 0 ||
                  a > 999 ||
                  b > 999
                ) {
                  alert("No se permiten empates ni marcadores inválidos.");
                  e.preventDefault();
                } else if (
                  !confirm(
                    "El marcador será definitivo y el ganador avanzará automáticamente. ¿Confirmás?",
                  )
                )
                  e.preventDefault();
              }),
            );
        }
      }
      $$(".stage-btn", management).forEach((b) =>
        b.addEventListener("click", () => {
          const text = b.textContent.toLowerCase();
          let r = text.includes("octavos")
            ? 1
            : text.includes("cuartos")
              ? 2
              : text.includes("semi")
                ? 3
                : text.includes("final")
                  ? 4
                  : 0;
          $$("[data-round-group]", management).forEach(
            (group) =>
              (group.hidden = !!r && Number(group.dataset.roundGroup) !== r),
          );
          $$(".stage-btn", management).forEach((x) =>
            x.classList.toggle("arena-filter-active", x === b),
          );
        }),
      );
    }
    if (registry) {
      const quickAdd = $("#arena-quick-add-team", registry);
      const quickForm = quickAdd ? $("form", quickAdd) : null;
      if (quickForm) {
        quickForm.querySelectorAll("input, button").forEach((element) => {
          if (element.type !== "hidden") element.disabled = active;
        });
        quickForm.setAttribute("aria-disabled", String(active));
      }
      if (typeof location !== "undefined" && location.hash === "#arena-quick-add-team" && quickAdd && !active) {
        quickAdd.open = true;
        window.requestAnimationFrame?.(() => quickAdd.scrollIntoView({
          behavior: "smooth", block: "start",
        }));
      }
      const table = $("#teams-registry-table");
      const tbody = $("tbody", table);
      const registrySearch = $("#arena-registry-search", registry);
      const registryStatus = $("#arena-registry-status", registry);
      const normalizeClub = (value) => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
      const filterRegistry = () => {
        if (!tbody) return;
        const query = normalizeClub(registrySearch?.value);
        const status = registryStatus?.value || "";
        $$("[data-team-row]", tbody).forEach((row) => {
          row.hidden = !!((status && row.dataset.teamRow !== status) ||
            (query && !normalizeClub(row.dataset.teamName).includes(query)));
        });
      };
      if (registrySearch) registrySearch.oninput = filterRegistry;
      if (registryStatus) registryStatus.onchange = filterRegistry;

      if (tbody) {
        tbody.innerHTML = d.teams.length
          ? d.teams
              .map(
                (
                  team,
                ) => `<tr class="hover:bg-surface-container-low transition-colors" data-team-row="${esc(team.status)}" data-team-name="${esc(team.name)}">
      <td class="p-space-md"><div class="flex items-center gap-space-sm"><div class="arena-mini-crest">${esc(short(team.name))}</div><div class="font-title-sm text-title-sm">${esc(team.name)}</div></div></td>
      <td class="p-space-md text-on-surface-variant" data-label="Responsable">${esc(team.owner)}</td>
      <td class="p-space-md" data-label="Teléfono">${esc(team.phone)}</td>
      <td class="p-space-md" data-label="Estado"><span class="status-badge font-label-sm text-label-sm uppercase bg-surface-container-high px-2 py-1">${esc(team.status)}</span></td>
      <td class="p-space-md text-right" data-label="Acciones">${active ? '<span class="text-on-surface-variant">Torneo en curso</span>' : `<form action="${base}/app" method="post" class="arena-status-actions"><input type="hidden" name="csrf" value="${esc(d.csrf)}"><input type="hidden" name="teamId" value="${team.id}">${team.status !== "APROBADO" ? '<button type="submit" name="action" value="team.approve">Aprobar</button>' : '<button type="submit" name="action" value="team.reject">Retirar aprobación</button>'}${team.status === "PENDIENTE" ? '<button type="submit" name="action" value="team.reject">Rechazar</button>' : ""}</form>`}</td></tr>`,
              )
              .join("")
          : `<tr><td colspan="5">${note("No hay equipos inscritos en esta edición.", "SIN EQUIPOS REGISTRADOS")}</td></tr>`;
        filterRegistry();
      }
    }
  }
  /** Envía operaciones al servlet usando POST y el token CSRF. */
  function submit(action, values, csrf) {
    const f = document.createElement("form");
    f.method = "POST";
    f.action = base + "/app";
    Object.entries({ action, csrf, ...values }).forEach(([name, value]) => {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = name;
      input.value = String(value);
      f.appendChild(input);
    });
    document.body.appendChild(f);
    f.submit();
  }
  /** Renderiza tiempos, eventos y estadísticas del partido. */
  function drawMatch(d) {
    const qs = new URLSearchParams(location.search),
      id = Number(qs.get("id"));
    const m = d.matches.find((x) => x.id === id);
    if (!m) {
      bannerError(
        "El encuentro solicitado no existe en el torneo más reciente.",
      );
      return;
    }
    const main = $("main");
    if (m.live && d.live?.phase === "PLAYING") {
      location.replace(go("cuadro", "&focusMatch=" + m.id));
      return;
    }
    if (!m.done || !m.report) {
      main.innerHTML = `<div class="max-w-4xl mx-auto py-20 px-margin">${note("El encuentro todavía no tiene marcador. Cuando se registre el resultado, podrás consultar el replay y sus estadísticas.", "PARTIDO TODAVÍA NO DISPUTADO")}<a href="${go("cuadro")}" class="arena-action">Volver al cuadro</a></div>`;
      return;
    }
    const a = m.aName,
      b = m.bName;
    // Conservar el DOM/posición de Stitch, reemplazando los equipos de muestra.
    const replacers = [
      [/COPA PREMIER 2026/gi, d.tournament?.name || "Torneo 2026"],
      [/DEPORTIVO SAPRISSA/gi, a],
      [/DEP\. SAPRISSA/gi, a],
      [/SAPRISSA/gi, a],
      [/L\.D\. ALAJUELENSE/gi, b],
      [/LD ALAJUELENSE/gi, b],
      [/ALAJUELENSE/gi, b],
      [/SEMIFINAL #2/gi, `RONDA ${m.round} · PARTIDO ${m.position}`],
      [/SEM 01/gi, "LOCAL"],
      [/SEM 02/gi, "VISITA"],
      [/ESTADIO NACIONAL CRC/gi, "SEDE NO REGISTRADA"],
    ];
    const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT),
      texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    texts.forEach((node) => {
      let text = node.textContent;
      for (const [pat, replacement] of replacers)
        text = text.replace(pat, () => replacement);
      node.textContent = text;
    });
    const scoreA = $("#score-home"),
      scoreB = $("#score-away");
    if (scoreA) scoreA.textContent = String(m.scoreA);
    if (scoreB) scoreB.textContent = String(m.scoreB);
    // Los autores de Stitch mostraban supuestos nombres de goleadores y un estadio;
    // reemplazamos estos datos por la cronología que está almacenada en MySQL.
    const header = section(0);
    if (header) {
      const badge = locateText(header, "REGISTRO OFICIAL ID");
      badge.forEach((el) => (el.textContent = `PARTIDO ID #${m.id}`));
      const eventSummary = $$("div", header).filter(
        (el) => el.children.length === 0 && el.textContent.includes("Goles"),
      );
      eventSummary.forEach((el) => {
        const goals = m.report.events.filter((e) => e.type === "GOL");
        el.textContent = goals.length
          ? goals.map((e) => `${e.player} ${e.minute}'`).join(" · ")
          : "Sin anotaciones";
      });
    }
    const tick = $("#ticker-feed");
    if (tick) {
      tick.innerHTML = "";
    }
    const eventRows = (m.report.events || []).map((e) =>
      '<div class="arena-live-event" data-event-minute="'+esc(e.minute)+'"><span class="arena-event-minute">'+esc(e.minute)+'′</span>'+eventSymbol(e.type)+'<div><strong>'+esc(eventLabel(e.type))+' · '+esc(e.team)+'</strong><small>'+(e.type==="CAMBIO"?"Sale "+esc(e.outgoing)+" · Entra "+esc(e.player):esc(e.player))+'</small></div></div>');
    if (tick)
      tick.innerHTML =
        eventRows.join("") ||
        note("Sin eventos para este partido.", "SIN EVENTOS");
    const moments = m.report.events.filter((e) => e.type === "GOL").slice(0, 4);
    const goalsInHeader = $$("div", section(0)).find(
      (el) =>
        el.classList?.contains("flex") && el.textContent.includes("Goles"),
    );
    if (goalsInHeader && goalsInHeader.textContent.length > 30) {
      $$("p", goalsInHeader).forEach(
        (el) =>
          (el.textContent =
            moments.map((e) => `${e.player} ${e.minute}'`).join(" · ") ||
            "Sin goles"),
      );
    }
    const stats = section(2);
    if (stats) {
      const p = $$("p", stats).find((e) =>
        e.textContent.includes("Métricas oficiales"),
      );
      if (p)
        p.textContent =
          "Estadísticas ilustrativas generadas por la simulación y guardadas en MySQL; no son mediciones reales del partido.";
      const labels = locateText(stats, "Deportivo Saprissa").concat(
        locateText(stats, "LD Alajuelense"),
      );
      labels.forEach((x, i) => (x.textContent = i % 2 === 0 ? a : b));
    }
    const tabButtons = $$("button", stats).filter((b) =>
      /primer tiempo|segundo tiempo|partido completo/i.test(b.textContent),
    );
    const statNames = [
      ["pos", "possessionA", "possessionB"],
      ["atk", "dangerousA", "dangerousB"],
      ["pass", "passesA", "passesB"],
      ["shots", "shotsA", "shotsB"],
      ["ontarget", "onA", "onB"],
      ["corners", "cornersA", "cornersB"],
      ["fouls", "foulsA", "foulsB"],
    ];
    const cardStats=document.createElement("div");
    cardStats.className="arena-discipline-match-stats";
    stats?.appendChild(cardStats);
    function chooseHalf(which) {
      const half =
        which === 1
          ? m.report.first
          : which === 2
            ? m.report.second
            : m.report.total;
      if (!half) return;
      cardStats.innerHTML=m.report.disciplineRecorded
        ? '<div>'+eventSymbol("AMARILLA")+'<span>Amarillas</span><strong>'+esc(half.yellowA)+' – '+esc(half.yellowB)+'</strong></div><div>'+eventSymbol("ROJA")+'<span>Rojas</span><strong>'+esc(half.redA)+' – '+esc(half.redB)+'</strong></div>'
        : '<p>Este informe histórico no registra tarjetas.</p>';
      for (const [id, ka, kb] of statNames) {
        const aVal = half[ka] ?? 0,
          bVal = half[kb] ?? 0,
          total = aVal + bVal,
          left = total ? Math.round((aVal / total) * 100) : 50;
        const home = $(`#stat-${id}-home`),
          away = $(`#stat-${id}-away`);
        if (home) home.textContent = `${aVal}${id === "pos" ? "%" : ""}`;
        if (away) away.textContent = `${bVal}${id === "pos" ? "%" : ""}`;
        const barA = $(`#bar-${id}-home`),
          barB = $(`#bar-${id}-away`);
        if (barA) barA.style.width = left + "%";
        if (barB) barB.style.width = 100 - left + "%";
      }
      // No guardamos efectividad de pases en el modelo actual: no inventar porcentajes.
      const passHome = $("#stat-pass-home-sub"),
        passAway = $("#stat-pass-away-sub");
      if (passHome) passHome.textContent = "(pases estimados)";
      if (passAway) passAway.textContent = "(pases estimados)";
      tabButtons.forEach((b, i) => {
        b.classList.toggle("arena-filter-active", i === which - 1);
        b.setAttribute("aria-pressed", String(i === which - 1));
      });
    }
    tabButtons.forEach((b, i) =>
      b.addEventListener("click", () => chooseHalf(i + 1)),
    );
    chooseHalf(3);
    // ETAPA 3: 22 jugadores y balón sincronizados con el replay existente.
    // El posicionamiento es ilustrativo; los goles sí vienen de /arena-data.
    const pitch = window.ArenaPitch?.create($("#arena-pitch"), {
      id: m.id, home: m.aName, away: m.bName, events: m.report.events
    });
    const markers = $("#arena-event-markers");
    if (markers) {
      markers.innerHTML =
        '<div class="absolute -top-3 w-0.5 h-3 bg-primary" style="left:50%" aria-hidden="true"></div>' +
        (m.report.events || []).map((event) => {
          const minute = Math.max(0, Math.min(90, Number(event.minute) || 0));
          const goal = event.type === "GOL";
          const label = minute + "' " + eventLabel(event.type) +
            " · " + (event.team || "");
          return '<button type="button" class="arena-replay-marker absolute -top-4 -ml-2 w-4 h-4 rounded-full flex items-center justify-center" ' +
            'style="left:' + (minute / 90 * 100).toFixed(2) + '%;background:' +
            (goal ? '#d97706' : event.type==='AMARILLA'?'#c79900':event.type==='ROJA'?'#b91c1c':'#374151') + ';color:#fff" data-minute="' + minute +
            '" aria-label="' + esc(label) + '" title="' + esc(label) + '">' +
            '<span class="material-symbols-outlined text-[11px]">' +
            (goal ? "sports_soccer" : event.type==="AMARILLA"||event.type==="ROJA"?"warning":"sync") + '</span></button>';
        }).join("");
      $$(".arena-replay-marker", markers).forEach((button) =>
        button.addEventListener("click", () => {
          pause();
          minute = Math.max(0, Math.min(90, Number(button.dataset.minute)));
          updateClock();
        })
      );
    }
    // La reproducción es únicamente visual. Cada minuto virtual = 450ms a 1x.
    // Interpolación por requestAnimationFrame entre minutos, sin modificar la BD.
    let minute = 90;
    let timer = null;
    let speed = 1;
    let frameHandle = null;
    let frameStart = null;
    const reducedMotion = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const clock = $("#clock-display");
    const period = $("#clock-period");
    const progress = $("#sim-progress-bar");
    const ball = $("#ball-actor");
    const scrubber = $("#progress-track");
    const speedButtons = $$(".speed-btn", section(1));

    function updateClock() {
      if (clock) clock.textContent = String(minute).padStart(2, "0") + ":00";
      if (period) period.textContent =
        minute < 45 ? "1T" : minute === 45 ? "DESCANSO" :
        minute < 90 ? "2T" : "FINALIZADO";
      if (progress) progress.style.width = minute / 90 * 100 + "%";
      if (scrubber) {
        scrubber.setAttribute("aria-valuenow", String(minute));
        scrubber.setAttribute("aria-valuetext", "Minuto " + minute + " de 90");
      }
      if (pitch) pitch.update(minute, speed);
      else if (ball) { ball.style.left = "50%"; ball.style.top = "50%"; }

      // Los goles mostrados provienen del reporte guardado, no del movimiento 2D.
      const events = m.report.events || [];
      if (scoreA) scoreA.textContent = String(minute === 90 ?
        m.scoreA : events.filter((e) =>
          e.type === "GOL" && e.side === "A" && e.minute <= minute).length);
      if (scoreB) scoreB.textContent = String(minute === 90 ?
        m.scoreB : events.filter((e) =>
          e.type === "GOL" && e.side === "B" && e.minute <= minute).length);
      $$("[data-event-minute]", tick).forEach((el) => {
        el.classList.toggle("arena-event-future",
          Number(el.dataset.eventMinute) > minute);
      });
    }
    function stopFrames() {
      if (frameHandle != null) window.cancelAnimationFrame?.(frameHandle);
      frameHandle = null;
      frameStart = null;
    }
    function animateFrames(timestamp) {
      if (!timer || document.visibilityState === "hidden") {
        stopFrames();
        return;
      }
      if (frameStart === null) frameStart = timestamp;
      const fraction = Math.min(.995,
        Math.max(0, (timestamp - frameStart) / (450 / speed)));
      pitch?.update(Math.min(90, minute + fraction), speed);
      frameHandle = window.requestAnimationFrame(animateFrames);
    }
    function beginFrames() {
      if (reducedMotion || !pitch || !window.requestAnimationFrame ||
          document.visibilityState === "hidden") return;
      stopFrames();
      frameHandle = window.requestAnimationFrame(animateFrames);
    }
    function pause() {
      if (timer != null) clearInterval(timer);
      timer = null;
      stopFrames();
      pitch?.update(minute, speed);
      const label = $("#btn-play-label");
      if (label) label.textContent = minute === 90 ? "Reproducir" : "Continuar";
    }
    function seekTo(targetMinute) {
      pause();
      minute = Math.max(0, Math.min(90, Math.round(targetMinute)));
      chooseHalf(minute <= 45 ? 1 : minute < 90 ? 2 : 3);
      updateClock();
    }
    function play(reset = false) {
      if (timer != null) return;
      if (reset || minute >= 90) minute = 0;
      const label = $("#btn-play-label");
      if (label) label.textContent = "Reproduciendo";
      updateClock();
      timer = setInterval(() => {
        minute = Math.min(90, minute + 1);
        frameStart = null;
        updateClock();
        if (minute >= 90) {
          pause();
          chooseHalf(3);
        } else if (minute === 46) chooseHalf(2);
      }, 450 / speed);
      beginFrames();
    }
    $("#btn-play")?.addEventListener("click", () => play());
    $("#btn-pause")?.addEventListener("click", pause);
    $("#btn-reset")?.addEventListener("click", () => seekTo(0));
    $("#btn-jump")?.addEventListener("click", () => {
      seekTo(90);
      stats?.scrollIntoView({ behavior: "smooth" });
    });
    speedButtons.forEach((button) => {
      button.setAttribute("aria-pressed", String(Number(button.dataset.speed) === speed));
      button.addEventListener("click", () => {
        const nextSpeed = Number(button.dataset.speed);
        if (nextSpeed !== 1 && nextSpeed !== 2) return;
        const running = timer != null;
        if (running) pause();
        speed = nextSpeed;
        speedButtons.forEach((b) => {
          const current = b === button;
          b.classList.toggle("arena-filter-active", current);
          b.setAttribute("aria-pressed", String(current));
        });
        if (running) play();
        else pitch?.update(minute, speed);
      });
    });
    if (scrubber) {
      scrubber.addEventListener("click", (e) => {
        const rect = scrubber.getBoundingClientRect();
        if (!rect.width) return;
        seekTo((e.clientX - rect.left) / rect.width * 90);
      });
      scrubber.addEventListener("keydown", (e) => {
        const delta = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 :
          e.key === "PageUp" ? 5 : e.key === "PageDown" ? -5 : 0;
        if (delta || e.key === "Home" || e.key === "End") {
          e.preventDefault();
          seekTo(e.key === "Home" ? 0 : e.key === "End" ? 90 : minute + delta);
        }
      });
    }
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        if (timer != null) pause();
      }
    });
    const heat = $("#toggle-heatmap");
    if (heat)
      heat.addEventListener("click", () => {
        const layer = $("#heatmap-overlay");
        if (layer) layer.classList.toggle("hidden");
        heat.textContent = layer?.classList.contains("hidden")
          ? "Zonas de Calor: OFF"
          : "Zonas de Calor: ON";
      });
    // Etiquetar datos ficticios permanentemente, incluso si el usuario omite la animación.
    const first = section(0);
    if (first) {
      const disclaimer = document.createElement("p");
      disclaimer.className = "arena-simulation-note";
      disclaimer.textContent =
        "Este partido utiliza estadísticas simuladas. Los números de jugador, minutos y cambios son ilustrativos; el marcador guardado es el resultado del torneo.";
      first.appendChild(disclaimer);
    }
    updateClock();
    if (
      new URLSearchParams(location.search).get("play") === "1" &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      play(true);
    }
    window.addEventListener("pagehide", pause);
  }
  /** Actualiza catálogo y estado de aprobación de los equipos. */
  function drawTeams(d) {
    const list = $("#arena-teams-list");
    if (list) {
      const teams = d.teams;
      list.innerHTML = teams.length
        ? teams
            .map(
              (t) =>
                `<div class="arena-team-card"><div class="arena-team-symbol">${esc(short(t.name))}</div><div><strong>${esc(t.name)}</strong><p>Responsable: ${esc(t.owner)}</p><small>${esc(t.status)} ${t.participant ? "· PARTICIPANTE DEL TORNEO" : ""}</small></div></div>`,
            )
            .join("")
        : note("Aún no se ha inscrito ningún equipo.");
    }
    const form = $("#arena-team-form");
    if (form) {
      if (!d.user) {
        form.outerHTML =
          note(
            "Iniciá sesión para inscribir un equipo.",
            "SE REQUIERE UNA CUENTA",
          ) +
          `<a class="arena-action" href="${go("login")}">Iniciar sesión</a>`;
      } else if (d.tournament?.status === "ACTIVO") {
        form.outerHTML = note(
          "Las inscripciones se mantienen cerradas mientras el torneo está activo.",
          "INSCRIPCIONES CERRADAS",
        );
      } else {
        form.action = base + "/app";
        form.elements.csrf.value = d.csrf;
      }
    }
  }
  /** Activa los formularios de acceso y registro. */
  function drawAuth(d) {
    const form = $("#arena-auth-form");
    if (form) {
      form.action = base + "/app";
      form.elements.csrf.value = d.csrf;
    }
    if (d.user) {
      const main = $("main");
      main.innerHTML =
        note("Ya tenés una sesión activa.", "SESIÓN INICIADA") +
        `<a class="arena-action" href="${go("inicio")}">Regresar al inicio</a>`;
    }
  }
  /** Construye la pantalla de creación de torneo. */
  function drawCreate(d) {
    const form = $("#arena-create-form"),
      selection = $("#arena-create-team-list");
    if (!form) return;
    if (!d.user?.admin) {
      form.outerHTML = note("Necesitás permisos de administrador.");
      return;
    }
    if (d.tournament?.status === "ACTIVO") {
      form.outerHTML = note(
        "Finalizá el torneo actual antes de iniciar otro.",
        "YA HAY UN TORNEO ACTIVO",
      );
      return;
    }
    form.action = base + "/app";
    form.elements.csrf.value = d.csrf;
    // Los aprobados son CANDIDATOS; los 16 participantes se eligen aquí.
    // Nunca preseleccionar automáticamente: el sorteo es una acción explícita.
    const approved = d.teams.filter((team) => team.status === "APROBADO")
      .sort((a, b) => a.name.localeCompare(b.name, "es"));
    const teamSection = $(".arena-create-team-section", form);
    const tools = document.createElement("div");
    tools.className = "arena-team-selector-toolbar";
    tools.innerHTML =
      '<div class="arena-selection-status" role="status" aria-live="polite">' +
        '<strong id="arena-selected-count">0 de 16 seleccionados</strong>' +
        '<span id="arena-selected-hint">Elegí los participantes de esta edición.</span></div>' +
      '<div class="arena-selection-actions">' +
        '<button type="button" id="arena-pick-random" class="arena-action-secondary"' +
        (approved.length < 16 ? ' disabled' : '') + '>Elegir 16 al azar</button>' +
        '<button type="button" id="arena-clear-teams" class="arena-action-secondary">Limpiar selección</button>' +
      '</div>' +
      '<label class="arena-team-search-label">Buscar equipo' +
        '<input type="search" id="arena-team-filter" placeholder="Nombre del club..."' +
        ' autocomplete="off" aria-label="Buscar equipos aprobados"></label>';
    teamSection?.insertBefore(tools, selection);
    if (selection) {
      selection.innerHTML = approved.length
        ? approved.map((team) =>
          '<label class="arena-team-option" data-selected="false" data-team-name="' +
          esc(team.name.toLocaleLowerCase("es")) + '">' +
          '<input type="checkbox" name="teamIds" value="' + team.id +
          '" aria-label="Incluir ' + esc(team.name) + '">' +
          '<span class="arena-mini-crest">' + esc(short(team.name)) + '</span>' +
          '<span>' + esc(team.name) + '</span></label>'
        ).join("")
        : note("Todavía no hay equipos aprobados. Habilitalos desde Administración.");
    }
    const boxes = $$('input[name="teamIds"]', form);
    const checked = () => boxes.filter((input) => input.checked);
    const updateSelection = () => {
      const count = checked().length;
      const indicator = $("#arena-selected-count", tools);
      const hint = $("#arena-selected-hint", tools);
      if (indicator) indicator.textContent = count + " de 16 seleccionados";
      if (hint) hint.textContent = count === 16
        ? "Listo. Podés quitar un equipo y agregar otro antes de generar el cuadro."
        : count > 16 ? "Solo pueden participar 16 equipos."
          : "Faltan " + (16 - count) + " equipos para completar el cuadro.";
      tools.dataset.complete = String(count === 16);
      for (const box of boxes) {
        const label = box.closest(".arena-team-option");
        if (label) label.dataset.selected = String(box.checked);
      }
    };
    selection?.addEventListener("change", (event) => {
      const input = event.target.closest('input[name="teamIds"]');
      if (!input) return;
      if (checked().length > 16) {
        input.checked = false;
        updateSelection();
        const hint = $("#arena-selected-hint", tools);
        if (hint) hint.textContent = "Quitá primero un equipo para agregar otro.";
        return;
      }
      updateSelection();
    });
    $("#arena-pick-random", tools)?.addEventListener("click", () => {
      if (boxes.length < 16) return;
      // Fisher-Yates: todos los equipos aprobados tienen oportunidad de participar.
      const shuffled = boxes.slice();
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      boxes.forEach((input) => input.checked = false);
      shuffled.slice(0, 16).forEach((input) => input.checked = true);
      updateSelection();
    });
    $("#arena-clear-teams", tools)?.addEventListener("click", () => {
      boxes.forEach((input) => input.checked = false);
      updateSelection();
    });
    $("#arena-team-filter", tools)?.addEventListener("input", (event) => {
      const query = String(event.target.value || "").normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es").trim();
      $$(".arena-team-option", selection).forEach((label) => {
        const name = label.dataset.teamName.normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "");
        label.hidden = !name.includes(query);
      });
    });
    updateSelection();
    form.addEventListener("submit", (e) => {
      if (checked().length !== 16) {
        e.preventDefault();
        alert("Seleccioná exactamente 16 participantes o utilizá el sorteo aleatorio.");
        return;
      }
      if (form.elements.end.value < form.elements.start.value) {
        e.preventDefault();
        alert("La fecha final no puede ser anterior a la inicial.");
        return;
      }
      const mode = form.elements.simulationMode?.value || "MANUAL";
      const msg = mode === "INSTANT"
        ? "Se simularán los 15 partidos inmediatamente. ¿Confirmás?"
        : mode === "LIVE"
          ? "Los encuentros empezarán automáticamente: 60 segundos por partido y 20 de descanso. Todos los visitantes verán el marcador en vivo. ¿Confirmás?"
          : "Se crearán las llaves y los marcadores quedarán pendientes. ¿Continuar?";
      if (!confirm(msg)) e.preventDefault();
    });
  }
  /**
   * Panel visible para todos los visitantes mientras la copa se disputa.
   * Usa únicamente goles/eventos hasta el minuto actual recibido del servidor.
   */
  function renderLivePanel(d) {
    if (page === "home") return; // Inicio tiene sus propios componentes semánticos.
    const main = $("main");
    if (!main) return;
    let panel = $("#arena-live-panel");
    const live = d.live || {};
    if (live.mode !== "LIVE" || live.phase === "FINISHED") {
      panel?.remove();
      return;
    }
    if (!panel) {
      panel = document.createElement("section");
      panel.id = "arena-live-panel";
      panel.className = "arena-live-panel";
      panel.setAttribute("aria-label", "Marcador del torneo en vivo");
      panel.setAttribute("aria-live", "polite");
      main.insertBefore(panel, main.firstChild);
    }
    if (live.phase === "BREAK") {
      const next = d.matches.find((m) => m.id === live.nextMatchId);
      const last = [...d.matches].filter((m) => m.done).pop();
      panel.innerHTML =
        '<div class="arena-live-heading"><strong class="arena-live-indicator">DESCANSO ENTRE ENCUENTROS</strong><span>Próximo partido en ' +
        esc(live.remainingSeconds) + ' segundos</span></div>' +
        '<p>Último resultado: <strong>' +
        esc(last ? (last.aName + " " + last.scoreA + " – " + last.scoreB + " " + last.bName) : "Por definir") +
        '</strong></p><p>Siguiente: <strong>' +
        esc(next ? (next.aName + " vs " + next.bName) : "Por definir") +
        '</strong></p>';
      return;
    }
    if (live.phase !== "PLAYING") return;
    const match = d.matches.find((m) => m.id === live.matchId);
    if (!match) return;
    const first = live.first || {}, second = live.second || {};
    const total = (key) => Number(first[key] || 0) + Number(second[key] || 0);
    const possession = (Number(first.possessionA || 50) * Math.min(live.minute,45) +
      Number(second.possessionA || 50) * Math.max(live.minute-45,0)) /
      Math.max(1,live.minute);
    const metric = (label, home, away) =>
      '<div class="arena-live-metric"><small>' + esc(label) + '</small><strong>' +
      esc(home) + ' – ' + esc(away) + '</strong></div>';
    const events = (live.events || []).slice(-6).reverse().map((event) =>
      '<span>' + esc(event.minute) + "' " + esc(eventLabel(event.type)) + " · " +
      esc(event.side === "A" ? match.aName : match.bName) + " · " +
      esc(event.player) + '</span>').join("<br>");
    panel.innerHTML =
      '<div class="arena-live-heading"><strong class="arena-live-indicator">● PARTIDO EN VIVO · ' +
      esc(["", "OCTAVOS", "CUARTOS", "SEMIFINAL", "GRAN FINAL"][match.round]) +
      ' ' + esc(match.position) + '</strong><span>Minuto ' + esc(live.minute) +
      "' / 90 · " + esc(live.remainingSeconds) + ' s restantes</span></div>' +
      '<div class="arena-live-score"><strong>' + esc(match.aName || "Por definir") +
      '</strong><span class="arena-score-numbers">' + esc(live.scoreA) + ' : ' +
      esc(live.scoreB) + '</span><strong>' + esc(match.bName || "Por definir") +
      '</strong></div><div class="arena-live-metrics">' +
      metric("Posesión (%)", Math.round(possession), 100 - Math.round(possession)) +
      metric("Pases", total("passesA"), total("passesB")) +
      metric("Tiros", total("shotsA"), total("shotsB")) +
      metric("Tiros al arco", total("onA"), total("onB")) +
      metric("Faltas", total("foulsA"), total("foulsB")) +
      (live.disciplineRecorded?metric("Amarillas",total("yellowA"),total("yellowB"))+metric("Rojas",total("redA"),total("redB")):"") +
      metric("Córners", total("cornersA"), total("cornersB")) +
      '</div><div class="arena-live-events">' +
      (events || 'Aún no hay eventos.') +
      '</div><p class="mt-2"><a href="' + go("cuadro", "&focusMatch=" + match.id) +
      '">Ver en el cuadro completo</a> · Datos simulados</p>';
  }

  /**
   * Actualiza nombres, goles y clasificados en la misma estructura de Stitch.
   * No reinstala listeners de zoom ni filtros al llegar cada minuto.
   */
  function updateLiveBracket(d) {
    drawBracketSummary(d);
    for (const card of $$("[data-real-match-id]", $("main"))) {
      const match = d.matches.find((m) => m.id === Number(card.dataset.realMatchId));
      if (!match) continue;
      card.dataset.t1 = match.aName || "Por definir";
      card.dataset.t2 = match.bName || "Por definir";
      card.dataset.s1 = match.scoreA == null ? "—" : String(match.scoreA);
      card.dataset.s2 = match.scoreB == null ? "—" : String(match.scoreB);
      card.dataset.winner = match.done
        ? (match.winnerId === match.aId ? match.aName : match.bName) : "Por definir";
      card.classList.toggle("arena-match-in-play", !!match.live);
      card.classList.toggle("arena-match-pending", !match.done);
      const rows = $$(".team-row", card);
      if (rows.length >= 2) {
        rows.slice(0, 2).forEach((row, side) => {
          const name = side ? match.bName : match.aName;
          const id = side ? match.bId : match.aId;
          const score = side ? match.scoreB : match.scoreA;
          const label = $("span.truncate", row);
          if (label) label.textContent = name || "Por definir";
          const pill = $(".score-pill", row);
          if (pill) pill.textContent = match.done || match.live ? String(score) : "—";
          row.classList.toggle("arena-bracket-winner", match.done && match.winnerId === id);
          row.classList.toggle("arena-bracket-loser", match.done && match.winnerId !== id);
        });
      } else {
        const names = $$("span.truncate", card);
        if (names[0]) names[0].textContent = match.aName || "Por definir";
        if (names[1]) names[1].textContent = match.bName || "Por definir";
        $$(".score-pill", card).forEach((e, side) => {
          e.textContent = match.done || match.live
            ? String(side ? match.scoreB : match.scoreA) : "—";
        });
      }
      const finalBadge = $('[data-arena-final-status]', card);
      if (finalBadge) finalBadge.textContent =
        match.live ? "EN VIVO" : match.done ? "FINALIZADO" :
        match.ready ? "LISTO" : "PENDIENTE";
      if (match.round === 4) {
        const firstFinalist = $('[data-arena-finalist="A"]');
        const secondFinalist = $('[data-arena-finalist="B"]');
        if (firstFinalist) firstFinalist.textContent = match.aName || "Por definir";
        if (secondFinalist) secondFinalist.textContent = match.bName || "Por definir";
      }
      const status = $("div.flex.items-center.justify-between span", card);
      if (status) {
        const label = ["", "OCTAVOS", "CUARTOS", "SEMIFINAL", "GRAN FINAL"][match.round];
        status.textContent = label + " " + match.position + " · " +
          (match.live ? "● EN VIVO" : match.done ? "FINALIZADO" :
            match.ready ? "LISTO" : "PENDIENTE");
      }
    }
    renderMobileBracket(d);
    focusBracketOnDesktop(d);
  }

  /** Consulta periódicamente y sincroniza a todos los espectadores sin recargar. */
  /** Bound the whole response (headers and JSON body), not only fetch headers. */
  async function fetchArenaData(controller, timeoutMs) {
    const timeout=window.setTimeout(()=>controller.abort(),timeoutMs);
    try {
      const response=await fetch(base+"/arena-data",{
        credentials:"same-origin",headers:{Accept:"application/json"},
        cache:"no-store",signal:controller.signal
      });
      let data;
      try{data=await response.json();}
      catch(error){if(controller.signal.aborted)throw error;throw new Error("La consulta del torneo devolvió una respuesta inválida.");}
      if(!response.ok||!data?.ok)throw new Error(data?.error||"No fue posible consultar el torneo.");
      if(controller.signal.aborted)throw new DOMException("Consulta cancelada","AbortError");
      return data;
    }finally{window.clearTimeout(timeout);}
  }

  let livePollStarted=false;
  function startLivePolling() {
    if(livePollStarted||!["home","bracket","admin","match"].includes(page))return;
    livePollStarted=true;
    let timer=null,controller=null,disposed=false,resumeRequested=false,failures=0;
    const available=()=>!disposed&&document.visibilityState!=="hidden"&&navigator.onLine!==false;
    const notice=message=>{if(page==="home")window.ArenaHome.connection(message);};
    function cancelTimer(){if(timer!==null){window.clearTimeout(timer);timer=null;}}
    function schedule(delay){
      cancelTimer();
      if(!available())return;
      timer=window.setTimeout(()=>{timer=null;void poll();},delay);
    }
    function requestImmediate(){
      if(!available())return;
      if(controller){resumeRequested=true;return;}
      schedule(0);
    }
    function pause(){
      cancelTimer();resumeRequested=false;
      if(controller)controller.abort();
    }
    async function poll(){
      if(controller||!available())return;
      controller=new AbortController();
      let interval=5500;
      try{
        const d=await fetchArenaData(controller,10000);
        if(controller.signal.aborted||!available())return;
        const old = state.data;
        if (page !== "home" && (old?.tournament?.id ?? null) !== (d.tournament?.id ?? null)) {
          location.reload();
          return;
        }
        decorateNav(d);
        if (page === "home") drawHome(d);
        state.data = d;
        if (page === "bracket") {
          updateLiveBracket(d);
          const drawer = $("#match-drawer");
          if (drawer && !drawer.classList.contains("translate-x-full")) {
            const current = d.matches.find(
              (m) => m.id === Number(drawer.dataset.currentMatchId));
            const card = current && $$("[data-real-match-id]", $("main")).find(
              (el) => Number(el.dataset.realMatchId) === current.id);
            if (current && card) openMatchDrawer(current, card);
          }
        }
        if (page === "match") {
          const matchId = Number(new URLSearchParams(location.search).get("id"));
          const previous = old?.matches?.find((m) => m.id === matchId);
          const current = d.matches.find((m) => m.id === matchId);
          if (previous?.live && current?.done) {
            location.reload();
            return;
          }
        }
        renderLivePanel(d);
        if (page === "admin" &&
            (d.finalized !== old?.finalized ||
             d.live?.mode !== old?.live?.mode ||
             (d.live?.phase === "FINISHED") !== (old?.live?.phase === "FINISHED"))) {
          // Actualizar controles al empezar o terminar la transmisión y
          // cuando avanza cada clasificado, sin borrar formularios cada segundo.
          drawAdmin(d);
        }

        failures=0;
        interval=d.live?.phase==="PLAYING"?1500:d.live?.phase==="BREAK"?1000:5500;
      }catch(error){
        if(available()){
          console.warn("Sincronización en vivo:",error);
          failures++;
          notice(state.data?"Conexión interrumpida. Se conservan los últimos datos; intentando reconectar.":"No se pudo consultar el torneo. Intentando reconectar.");
          interval=Math.min(15000,1500*Math.pow(2,Math.min(failures,4)));
        }
      }finally{
        controller=null;
        const now=resumeRequested;resumeRequested=false;
        schedule(now?0:interval);
      }
    }
    document.addEventListener("visibilitychange",()=>{
      if(document.visibilityState==="hidden")pause();else requestImmediate();
    });
    window.addEventListener("offline",()=>{pause();notice("Sin conexión. Los datos mostrados no se están actualizando.");});
    window.addEventListener("online",requestImmediate);
    window.addEventListener("pagehide",()=>{disposed=true;pause();});
    window.addEventListener("pageshow",event=>{if(event.persisted){disposed=false;requestImmediate();}});
    if(page==="home")window.ArenaHome.setRetry(requestImmediate);
    if(navigator.onLine===false)notice("Sin conexión. Esperando que se restablezca la red.");
    schedule(state.data?1500:0);
  }

  /** Consulta /arena-data y activa la página y sus animaciones. */
  async function initialize() {
    try {
      initializeTheme();
      const data = await fetchArenaData(new AbortController(),16000);
      state.data = data;
      decorateNav(data);
      if (data.live?.migrationRequired && data.user?.admin) {
        // Las instalaciones antiguas pueden consultar los datos, aunque
        // el administrador todavía no haya aplicado la migración del vivo.
        const main = $("main");
        if (main && !$("#arena-live-migration-warning")) {
          const notice = document.createElement("div");
          notice.id = "arena-live-migration-warning";
          notice.className = "arena-flash error";
          notice.setAttribute("role", "status");
          notice.textContent = "El torneo funciona, pero falta habilitar el modo en vivo. " +
            "Ejecutá database/migrations/upgrade_live_tournaments.sql en MySQL Workbench.";
          main.prepend(notice);
        }
      }
      if (page === "home") drawHome(data);
      else if (page === "bracket") drawBracket(data);
      else if (page === "admin") drawAdmin(data);
      else if (page === "match") drawMatch(data);
      else if (page === "teams") drawTeams(data);
      else if (page === "auth") drawAuth(data);
      else if (page === "create") drawCreate(data);
      renderLivePanel(data);
      startLivePolling();
    } catch (e) {
      console.error("Error cargando las estadísticas de torneo:", e);
      const message=e.name==="AbortError"?"La base de datos tardó demasiado en responder.":e.message;
      if(page==="home"&&window.ArenaHome){
        window.ArenaHome.unavailable(message);
        startLivePolling();
      }else bannerError(message);
    } finally {
      await readyForTypography();
      reveal();
    }
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  else initialize();
})();
