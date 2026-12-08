<%--
  BRACKET ARENA / PANTALLA: Formulario restringido para crear el torneo.
  Origen: HTML y clases originales de Stitch aportados al proyecto.
  Los datos y permisos se actualizan mediante /arena-data y stitch-runtime.js.
  La maquetación exportada se conserva sin reindentación para no cambiar su aspecto.
--%>
<%@page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<!DOCTYPE html>

<html class="light" lang="es"><head><meta charset="utf-8"/><meta content="width=device-width, initial-scale=1.0" name="viewport"/><meta content="web_standard" name="shell-type"/><link href="https://fonts.googleapis.com" rel="preconnect"/><link crossorigin="" href="https://fonts.gstatic.com" rel="preconnect"/><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&amp;family=Space+Grotesk:wght@600;700&amp;display=optional" rel="preload" as="style" onload="this.onload=null;this.rel='stylesheet'"/>
<style>@layer base{html,body{margin:0;padding:0;}body{overscroll-behavior:none;}main>:first-child{margin-top:0!important;}main>:last-child{margin-bottom:0!important;}}</style><link href="<%=request.getContextPath()%>/css/stitch.css?v=2026-12-03-responsive-r9" rel="stylesheet"/><link href="<%=request.getContextPath()%>/css/stitch-bridge.css?v=2026-12-03-responsive-r9" rel="stylesheet"/></head><body class="bg-background font-body-md text-body-md text-on-surface antialiased arena-loading" data-arena-page="create"><div aria-busy="true" aria-label="Cargando datos del torneo" id="arena-skeleton">
<div class="ske-nav"><div class="ske-block" style="width:160px;height:28px"></div><div class="ske-block" style="width:300px;height:16px"></div><div class="ske-block" style="width:120px;height:25px"></div></div>
<div class="ske-hero"><div><div class="ske-block" style="width:110px;height:14px"></div><div class="ske-block" style="width:80%;height:52px"></div><div class="ske-block" style="width:66%;height:18px"></div><div class="ske-block" style="width:73%;height:18px"></div><div class="ske-block" style="width:45%;height:35px"></div></div><div class="ske-block ske-cover"></div></div>
<div class="ske-cards"><div class="ske-block"></div><div class="ske-block"></div><div class="ske-block"></div><div class="ske-block"></div></div>
<div class="ske-panel"><div class="ske-block" style="width:35%;height:25px"></div><div class="ske-block" style="height:120px"></div><div class="ske-block" style="height:24px;width:70%"></div></div>
<div class="ske-panel"><div class="ske-block" style="width:42%;height:25px"></div><div class="ske-cards"><div class="ske-block"></div><div class="ske-block"></div></div></div>
</div><noscript><p style="padding:2rem;background:#fef3c7;color:#111">La interfaz necesita JavaScript para consultar los datos del torneo. Activá JavaScript para continuar.</p></noscript><%@ include file="partials/header.jspf" %><main class="w-full pt-28 bg-background min-h-screen" data-arena-main=""><% if (request.getAttribute("flash") != null) { %><div class="arena-flash <%= "error".equals(request.getAttribute("flashKind")) ? "error" : "" %>" role="status"><%=com.torneo.Web.esc(String.valueOf(request.getAttribute("flash")))%></div><% } %>
<section class="arena-page-heading arena-create-page-heading">
  <div class="arena-page-heading-copy">
    
    <h1>Crear nuevo torneo</h1>
    
  </div>
</section>
<section class="w-full px-margin py-space-xl"><div class="arena-create-wrap bg-surface shadow-md rounded-xl p-space-xl"><div class="flex items-center gap-space-sm mb-space-lg"><span class="material-symbols-outlined text-secondary">emoji_events</span><h2 class="font-headline-lg text-headline-lg">Configuración del torneo</h2></div><form class="arena-stitch-form" id="arena-create-form" method="post"><input name="csrf" value="<%=com.torneo.Web.esc((String)request.getAttribute("csrf"))%>" type="hidden"/><input name="action" type="hidden" value="tournament.create"/><div class="grid grid-cols-1 md:grid-cols-2 gap-space-md"><label>Nombre oficial<input maxlength="140" name="name" placeholder="Copa Nacional 2026" required=""/></label><label>Imagen del torneo (URL, opcional)<input maxlength="1024" name="image" placeholder="https://..." type="url"/></label><label>Fecha de inicio<input name="start" required="" type="date"/></label><label>Fecha de finalización<input name="end" required="" type="date"/></label><label class="md:col-span-2">Premio en colones (CRC)<input max="999999999999.99" min="0" name="prize" required="" step="0.01" type="number" value="0"/></label></div><div class="arena-create-team-section"><div class="arena-create-title-row"><h3 class="font-headline-md text-headline-md">Seleccioná los 16 participantes</h3><a class="arena-manual-add-link" href="<%=request.getContextPath()%>/app?view=admin#arena-quick-add-team"><span class="material-symbols-outlined">add_circle</span> Gestionar equipos aprobados</a></div><div class="grid grid-cols-1 md:grid-cols-2 gap-space-sm my-space-md" id="arena-create-team-list"></div></div><fieldset class="arena-mode-options" id="arena-mode-options">
  <legend class="font-headline-md text-headline-md">MODO DE SIMULACIÓN</legend>
  
  <label class="arena-mode-option">
    <input type="radio" name="simulationMode" value="MANUAL" checked/>
    <span><strong>MANUAL · UNO POR UNO</strong><small>Registrá o simulá cada partido cuando quieras.</small></span>
  </label>
  <label class="arena-mode-option">
    <input type="radio" name="simulationMode" value="INSTANT"/>
    <span><strong>SIMULACIÓN COMPLETA INMEDIATA</strong><small>Resuelve los 15 partidos y guarda sus reportes.</small></span>
  </label>
  <label class="arena-mode-option">
    <input type="radio" name="simulationMode" value="LIVE"/>
    <span><strong>TRANSMISIÓN EN VIVO · PARTIDO POR PARTIDO</strong><small>60 segundos por partido y 20 de descanso. Actualizaciones en Inicio y Cuadro.</small></span>
  </label>
</fieldset><button class="arena-action" type="submit" disabled>CREAR TORNEO Y GENERAR LLAVES</button></form></div></section></main><footer class="arena-simple-footer"><span>BracketArena</span><small>Proyecto académico · Simulación de torneos</small></footer><script>window.ARENA_BASE = '<%=request.getContextPath()%>';</script><script defer src="<%=request.getContextPath()%>/js/arena-icons.js?v=2026-12-03-responsive-r9"></script><script defer="" src="<%=request.getContextPath()%>/js/stitch-runtime.js?v=2026-12-07-approved-r1"></script></body></html>