<%-- Inicio semántico: los datos deportivos se dibujan únicamente desde /arena-data. --%>
<%@page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<!DOCTYPE html>

<html class="light" lang="es"><head><meta charset="utf-8"/><meta content="width=device-width, initial-scale=1.0" name="viewport"/><meta content="web_standard" name="shell-type"/><link href="https://fonts.googleapis.com" rel="preconnect"/><link crossorigin="" href="https://fonts.gstatic.com" rel="preconnect"/><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&amp;family=Space+Grotesk:wght@600;700&amp;display=optional" rel="preload" as="style" onload="this.onload=null;this.rel='stylesheet'"/>
<style>@layer base{html,body{margin:0;padding:0;}body{overscroll-behavior:none;}main>:first-child{margin-top:0!important;}main>:last-child{margin-bottom:0!important;}}</style><link href="<%=request.getContextPath()%>/css/stitch.css?v=2026-12-03-responsive-r9" rel="stylesheet"/><link href="<%=request.getContextPath()%>/css/stitch-bridge.css?v=2026-12-03-responsive-r9" rel="stylesheet"/><link href="<%=request.getContextPath()%>/css/arena-home.css?v=2026-12-03-home-r12" rel="stylesheet"/></head><body class="bg-background font-body-md text-body-md text-on-surface antialiased arena-loading" data-arena-page="home"><div aria-busy="true" aria-label="Cargando datos del torneo" id="arena-skeleton">
<div class="ske-nav"><div class="ske-block" style="width:160px;height:28px"></div><div class="ske-block" style="width:300px;height:16px"></div><div class="ske-block" style="width:120px;height:25px"></div></div>
<div class="ske-hero"><div><div class="ske-block" style="width:110px;height:14px"></div><div class="ske-block" style="width:80%;height:52px"></div><div class="ske-block" style="width:66%;height:18px"></div><div class="ske-block" style="width:73%;height:18px"></div><div class="ske-block" style="width:45%;height:35px"></div></div><div class="ske-block ske-cover"></div></div>
<div class="ske-cards"><div class="ske-block"></div><div class="ske-block"></div><div class="ske-block"></div><div class="ske-block"></div></div>
<div class="ske-panel"><div class="ske-block" style="width:35%;height:25px"></div><div class="ske-block" style="height:120px"></div><div class="ske-block" style="height:24px;width:70%"></div></div>
<div class="ske-panel"><div class="ske-block" style="width:42%;height:25px"></div><div class="ske-cards"><div class="ske-block"></div><div class="ske-block"></div></div></div>
</div><noscript><p style="padding:2rem;background:#fef3c7;color:#111">La interfaz necesita JavaScript para consultar los datos del torneo. Activá JavaScript para continuar.</p></noscript><%@ include file="partials/header.jspf" %><main class="w-full pt-28 bg-background min-h-screen" data-arena-main=""><% if (request.getAttribute("flash") != null) { %><div class="arena-flash <%= "error".equals(request.getAttribute("flashKind")) ? "error" : "" %>" role="status"><%=com.torneo.Web.esc(String.valueOf(request.getAttribute("flash")))%></div><% } %><div id="arena-home" class="home-dashboard">
  <section id="arena-home-hero" class="arena-home-hero home-hero" aria-labelledby="home-title"></section>
  <div id="arena-home-connection-status" class="home-connection" hidden><span id="arena-home-connection-message" role="status"></span><button type="button" id="arena-home-retry" class="home-button home-button-secondary">Reintentar</button></div>
  <section id="arena-home-live-match" class="home-section" hidden></section>
  <section id="arena-home-break" class="home-section" hidden></section>
  <section id="arena-home-final" class="home-section" hidden></section>
  <section id="arena-home-overview" class="home-section" hidden></section>
  <section id="arena-home-upcoming" class="home-section" hidden></section>
  <section id="arena-home-registration" class="home-section" hidden></section>
  <section id="arena-home-directory" class="home-section" hidden></section>
  <section id="arena-home-results" class="home-section" hidden>
    <div class="home-heading"><div><p class="home-kicker">Eliminación directa</p><h2>Encuentros por ronda</h2></div>
      <label class="home-filter">Filtrar ronda
        <select id="arena-home-round-filter"><option value="all">Todas las rondas</option><option value="1">Octavos de final</option><option value="2">Cuartos de final</option><option value="3">Semifinales</option><option value="4">Final</option></select>
      </label>
    </div>
    <div id="arena-home-result-list" class="home-match-grid"></div>
  </section>
  <section id="arena-home-leaders" class="home-section" hidden></section>
  <section id="arena-home-team-rankings" class="home-section" hidden></section>
  <section id="arena-home-how-it-works" class="home-section" hidden></section>
</div></main><footer class="arena-simple-footer"><span>BracketArena</span><small>Proyecto académico · Simulación de torneos</small></footer><script>window.ARENA_BASE = '<%=request.getContextPath()%>';</script><script defer src="<%=request.getContextPath()%>/js/arena-icons.js?v=2026-12-03-responsive-r9"></script><script defer src="<%=request.getContextPath()%>/js/arena-home-state.js?v=2026-12-03-home-r12"></script><script defer src="<%=request.getContextPath()%>/js/arena-home.js?v=2026-12-03-home-r12"></script><script defer src="<%=request.getContextPath()%>/js/stitch-runtime.js?v=2026-12-03-home-r12"></script></body></html>