<%-- Inicio semántico: los datos deportivos se dibujan únicamente desde /arena-data. --%>
<%@page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<!DOCTYPE html>

<html class="light" lang="es"><head><meta charset="utf-8"/><meta content="width=device-width, initial-scale=1.0" name="viewport"/><meta content="web_standard" name="shell-type"/><meta name="color-scheme" content="light dark"/><title>Inicio · BracketArena</title><script>try{if(localStorage.getItem("arena-theme")==="dark"){document.documentElement.classList.replace("light","dark");}}catch(e){}</script><link href="https://fonts.googleapis.com" rel="preconnect"/><link crossorigin="" href="https://fonts.gstatic.com" rel="preconnect"/><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&amp;family=Space+Grotesk:wght@600;700&amp;display=optional" rel="preload" as="style" onload="this.onload=null;this.rel='stylesheet'"/>
<style>@layer base{html,body{margin:0;padding:0;}body{overscroll-behavior:none;}main>:first-child{margin-top:0!important;}main>:last-child{margin-bottom:0!important;}}</style><link href="<%=request.getContextPath()%>/css/stitch.css?v=2026-12-03-responsive-r9" rel="stylesheet"/><link href="<%=request.getContextPath()%>/css/stitch-bridge.css?v=2026-12-03-responsive-r9" rel="stylesheet"/><link href="<%=request.getContextPath()%>/css/arena-home.css?v=2026-12-03-home-discipline-r18" rel="stylesheet"/></head><body class="bg-background font-body-md text-body-md text-on-surface antialiased arena-loading" data-arena-page="home"><div id="arena-skeleton" class="home-skeleton" aria-busy="true" role="status">
  <span class="home-sr-only">Cargando datos del torneo</span>
  <div aria-hidden="true" class="home-skeleton-visual">
    <div class="home-skeleton-nav"><div class="ske-block"></div><div class="ske-block"></div><div class="ske-block"></div></div>
    <div class="home-skeleton-content">
      <div class="home-skeleton-hero"><div><div class="ske-block"></div><div class="ske-block"></div><div class="ske-block"></div><div class="ske-block"></div><div class="ske-block"></div></div><div class="ske-block home-skeleton-art"></div></div>
      <div class="home-skeleton-metrics"><div class="ske-block"></div><div class="ske-block"></div><div class="ske-block"></div><div class="ske-block"></div></div>
      <div class="home-skeleton-panel"><div class="ske-block"></div><div class="home-skeleton-matches"><div class="ske-block"></div><div class="ske-block"></div></div></div>
    </div>
  </div>
</div><noscript><style>body[data-arena-page="home"].arena-loading #arena-skeleton{display:none!important}body[data-arena-page="home"].arena-loading>header,body[data-arena-page="home"].arena-loading>footer{display:block!important;opacity:1;visibility:visible}</style><p class="home-noscript">La interfaz necesita JavaScript para consultar los datos del torneo. Activá JavaScript para continuar.</p></noscript><a href="#arena-home-main" class="home-skip-link">Saltar al contenido principal</a><%@ include file="partials/header.jspf" %><main id="arena-home-main" tabindex="-1" aria-busy="true" class="w-full pt-28 bg-background min-h-screen" data-arena-main=""><% if (request.getAttribute("flash") != null) { %><div class="arena-flash <%= "error".equals(request.getAttribute("flashKind")) ? "error" : "" %>" role="status"><%=com.torneo.Web.esc(String.valueOf(request.getAttribute("flash")))%></div><% } %><div id="arena-home" class="home-dashboard">
  <section id="arena-home-hero" class="arena-home-hero home-hero" aria-labelledby="home-title"></section>
  <div id="arena-home-connection-status" class="home-connection" hidden><span id="arena-home-connection-message" role="status"></span><button type="button" id="arena-home-retry" class="home-button home-button-secondary">Reintentar</button></div>
  <section id="arena-home-overview" aria-label="Resumen del torneo" class="home-section" hidden></section>
  <section id="arena-home-live-match" aria-label="Partido en vivo" class="home-section" hidden></section>
  <section id="arena-home-break" aria-label="Descanso entre encuentros" class="home-section" hidden></section>
  <section id="arena-home-final" aria-label="Gran final" class="home-section home-editorial-lower" hidden></section>
  <section id="arena-home-upcoming" aria-label="Próximos encuentros" class="home-section home-editorial-lower" hidden></section>
  <section id="arena-home-registration" aria-label="Inscripciones" class="home-section home-editorial-lower" hidden></section>
  <section id="arena-home-directory" aria-label="Directorio de clubes" class="home-section home-editorial-lower" hidden></section>
  <section id="arena-home-results" aria-label="Resultados por ronda" class="home-section home-editorial-lower" hidden>
    <div class="home-heading"><div><p class="home-kicker">Eliminación directa · todas las rondas</p><h2>Enfrentamientos destacados</h2></div>
      <label class="home-filter">Filtrar ronda
        <select id="arena-home-round-filter"><option value="all">Todas las rondas</option><option value="1">Octavos de final</option><option value="2">Cuartos de final</option><option value="3">Semifinales</option><option value="4">Final</option></select>
      </label>
    </div>
    <div id="arena-home-result-list" class="home-match-grid"></div>
  </section>
  <section id="arena-home-leaders" aria-label="Goleadores" class="home-section home-editorial-lower" hidden></section>
  <section id="arena-home-report-summary" class="home-section home-editorial-lower home-report-summary" aria-label="Estadísticas consolidadas" hidden></section>
  <section id="arena-home-team-rankings" aria-label="Desempeño de participantes" class="home-section home-editorial-lower" hidden></section>
  <section id="arena-home-how-it-works" aria-label="Cómo participar" class="home-section home-editorial-lower" hidden></section>
</div></main><footer class="arena-simple-footer"><span>BracketArena</span><small>Proyecto académico · Simulación de torneos</small></footer><script>window.ARENA_BASE = '<%=request.getContextPath()%>';</script><script defer src="<%=request.getContextPath()%>/js/arena-icons.js?v=2026-12-03-responsive-r9"></script><script defer src="<%=request.getContextPath()%>/js/arena-home-state.js?v=2026-12-03-home-discipline-r18"></script><script defer src="<%=request.getContextPath()%>/js/arena-home.js?v=2026-12-03-home-discipline-r18"></script><script defer src="<%=request.getContextPath()%>/js/stitch-runtime.js?v=2026-12-03-home-discipline-r18"></script></body></html>