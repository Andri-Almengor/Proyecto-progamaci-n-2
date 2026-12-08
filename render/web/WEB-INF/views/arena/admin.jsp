<%--
  BRACKET ARENA / PANTALLA: Panel administrativo: aprobación de equipos y gestión de partidos.
  Origen: HTML y clases originales de Stitch aportados al proyecto.
  Los datos y permisos se actualizan mediante /arena-data y stitch-runtime.js.
  La maquetación exportada se conserva sin reindentación para no cambiar su aspecto.
--%>
<%@page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<!DOCTYPE html>

<html class="light" lang="es"><head><meta charset="utf-8"/><meta content="width=device-width, initial-scale=1.0" name="viewport"/><meta content="web_standard" name="shell-type"/><link href="https://fonts.googleapis.com" rel="preconnect"/><link crossorigin="" href="https://fonts.gstatic.com" rel="preconnect"/><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&amp;family=Space+Grotesk:wght@600;700&amp;display=optional" rel="preload" as="style" onload="this.onload=null;this.rel='stylesheet'"/>
<style>@layer base{html,body{margin:0;padding:0;}body{overscroll-behavior:none;}main>:first-child{margin-top:0!important;}main>:last-child{margin-bottom:0!important;}}</style><link href="<%=request.getContextPath()%>/css/stitch.css?v=2026-12-03-responsive-r9" rel="stylesheet"/><link href="<%=request.getContextPath()%>/css/stitch-bridge.css?v=2026-12-03-responsive-r9" rel="stylesheet"/><link href="<%=request.getContextPath()%>/css/arena-admin.css?v=2026-12-03-admin-r1" rel="stylesheet"/></head><body class="bg-background font-body-md text-body-md text-on-surface antialiased arena-loading" data-arena-page="admin"><div aria-busy="true" aria-label="Cargando datos del torneo" id="arena-skeleton">
<div class="ske-nav"><div class="ske-block" style="width:160px;height:28px"></div><div class="ske-block" style="width:300px;height:16px"></div><div class="ske-block" style="width:120px;height:25px"></div></div>
<div class="ske-hero"><div><div class="ske-block" style="width:110px;height:14px"></div><div class="ske-block" style="width:80%;height:52px"></div><div class="ske-block" style="width:66%;height:18px"></div><div class="ske-block" style="width:73%;height:18px"></div><div class="ske-block" style="width:45%;height:35px"></div></div><div class="ske-block ske-cover"></div></div>
<div class="ske-cards"><div class="ske-block"></div><div class="ske-block"></div><div class="ske-block"></div><div class="ske-block"></div></div>
<div class="ske-panel"><div class="ske-block" style="width:35%;height:25px"></div><div class="ske-block" style="height:120px"></div><div class="ske-block" style="height:24px;width:70%"></div></div>
<div class="ske-panel"><div class="ske-block" style="width:42%;height:25px"></div><div class="ske-cards"><div class="ske-block"></div><div class="ske-block"></div></div></div>
</div><noscript><p style="padding:2rem;background:#fef3c7;color:#111">La interfaz necesita JavaScript para consultar los datos del torneo. Activá JavaScript para continuar.</p></noscript><%@ include file="partials/header.jspf" %><main class="w-full pt-28 bg-background min-h-screen" data-arena-main=""><% if (request.getAttribute("flash") != null) { %><div class="arena-flash <%= "error".equals(request.getAttribute("flashKind")) ? "error" : "" %>" role="status"><%=com.torneo.Web.esc(String.valueOf(request.getAttribute("flash")))%></div><% } %><div class="flex flex-col w-full">

<div class="arena-page-heading arena-admin-page-heading">
  <div class="arena-page-heading-copy"><span class="admin-kicker">BRACKETARENA · CONTROL DEL TORNEO</span><h1>Administración</h1><p id="admin-edition">Gestioná los clubes y encuentros desde un solo lugar.</p></div>
  <div class="arena-admin-toolbar-actions">
    <span class="arena-tournament-status" id="admin-tournament-status">Consultando torneo</span>
    <button id="arena-new-tournament" class="arena-action-secondary" type="button" disabled><span class="material-symbols-outlined">add_circle</span> Nuevo torneo</button>
  </div>
</div>
<div class="admin-editorial-canvas">
  <section class="admin-kpis" data-original-section="0" aria-label="Resumen administrativo"><div></div><div></div><div></div><div></div></section>
  <section class="admin-simulation arena-tournament-controls" data-original-section="1" aria-label="Simulación">
    <div class="admin-section-heading"><span class="admin-kicker">CONTROL DE COMPETICIÓN</span><h2>Simulación del torneo</h2><p>Elegí cómo disputar los partidos pendientes.</p></div>
    <div class="admin-simulation-options">
      <div><span class="material-symbols-outlined">bolt</span><h3>Simulación instantánea</h3><p>Resuelve los encuentros pendientes de una sola vez.</p><button class="arena-action arena-simulate-all" id="open-batch-sim-modal" type="button">Simular todos</button></div>
      <div id="arena-admin-live-controls" class="arena-admin-live-options"></div>
    </div>
  </section>
  <section class="admin-editorial-section" data-original-section="2" aria-labelledby="admin-matches-title">
    <div class="admin-section-heading"><span class="admin-kicker">GESTIÓN DE COMPETICIÓN</span><h2 id="admin-matches-title">Gestor de Marcadores y Partidos</h2><p>Filtrá los encuentros, simulá individualmente o registrá un marcador definitivo.</p></div>
    <div id="admin-match-content"></div>
  </section>
<!-- 2. GESTOR DE INSCRIPCIONES Y SOLICITUDES -->
<section class="admin-editorial-section admin-registry" data-original-section="3" aria-label="Gestor de inscripciones">
<div class="flex flex-col md:flex-row md:items-end justify-between gap-space-sm">
<div>

<span class="admin-kicker">COMUNIDAD DE CLUBES</span><h2 class="font-headline-lg text-headline-lg uppercase text-primary">Gestor de Inscripciones y Solicitudes</h2><p>Consultá, buscá y administrá los equipos registrados.</p>
</div>
<div class="arena-registry-filters" aria-label="Filtrar clubes">
     <label class="arena-registry-search">Buscar club<input type="search" id="arena-registry-search" placeholder="Nombre del club"/></label>
     <label>Estado<select id="arena-registry-status"><option value="">Todos</option><option value="APROBADO">Aprobados</option><option value="PENDIENTE">Pendientes</option><option value="RECHAZADO">Rechazados</option></select></label>
   </div>
</div>

<div class="arena-admin-tools">
  <details id="arena-quick-add-team" class="arena-admin-details">
    <summary><span class="material-symbols-outlined">add_circle</span> Agregar equipo manualmente</summary>
    <form method="post" action="<%=request.getContextPath()%>/app" class="arena-admin-mini-form">
      <input type="hidden" name="csrf" value="<%=com.torneo.Web.esc((String)request.getAttribute("csrf"))%>"/>
      <input type="hidden" name="action" value="team.adminCreate"/>
      <label>Nombre del equipo<input name="name" maxlength="100" minlength="3" autocomplete="off" required placeholder="Nombre del club"/></label>
      <label>Teléfono (opcional)<input name="phone" maxlength="20" inputmode="tel" placeholder="00000000"/></label>
      <label>Escudo (URL opcional)<input name="shield" maxlength="1024" type="url" placeholder="https://..."/></label>
      <label class="arena-quick-approval"><input type="checkbox" name="approved" checked/> Habilitar para el próximo torneo</label>
      <button class="arena-action" type="submit">Guardar equipo</button>
      
    </form>
  </details>
  <details id="arena-admin-profile" class="arena-admin-details">
    <summary><span class="material-symbols-outlined">person</span> Editar nombre del administrador</summary>
    <form method="post" action="<%=request.getContextPath()%>/app" class="arena-admin-mini-form arena-admin-profile-form">
      <input type="hidden" name="csrf" value="<%=com.torneo.Web.esc((String)request.getAttribute("csrf"))%>"/>
      <input type="hidden" name="action" value="admin.profile"/>
      <label>Nombre que aparece en el encabezado
        <input name="fullName" maxlength="120" minlength="3" value="<%=com.torneo.Web.esc(com.torneo.Web.user(request).name)%>" required/>
      </label>
      <button class="arena-action-secondary" type="submit">Actualizar nombre</button>
    </form>
  </details>
</div>
<div id="admin-registry-counts" class="admin-registry-counts"></div>
<div class="admin-registry-table-wrap">
<table class="w-full text-left" id="teams-registry-table">
<thead>
<tr class="bg-surface-container-high text-on-surface font-label-sm text-label-sm uppercase">
<th class="p-space-md">Escudo / Club</th>
<th class="p-space-md">Dueño / Representante</th>
<th class="p-space-md">Contacto (Costa Rica)</th>
<th class="p-space-md">Estado Oficial</th>
<th class="p-space-md text-right">Acción de Registro</th>
</tr>
</thead>
<tbody></tbody>
</table>
</div>
<div id="admin-registry-pager"></div>
</section>
</div>
<!-- MODAL: BATCH SIMULATION WARNING (IRREVERSIBLE) -->
<div class="fixed inset-0 z-50 hidden items-center justify-center bg-black/60 backdrop-blur-sm p-4" id="batch-sim-modal" role="dialog" aria-modal="true" aria-labelledby="admin-batch-title">
<div class="bg-surface max-w-lg w-full rounded p-space-lg shadow-[8px_8px_0px_#000000] flex flex-col gap-space-md relative">
<div class="flex items-center gap-space-sm text-error">
<span class="material-symbols-outlined text-[32px]">warning</span>
<h3 id="admin-batch-title" class="font-headline-md text-headline-md uppercase text-primary">Confirmar simulación masiva</h3>
</div>
<div class="font-body-md text-body-md text-on-surface flex flex-col gap-2">
<p class="font-bold text-error">
          ADVERTENCIA DE IRREVERSIBILIDAD TOTAL:
        </p>
<p class="text-on-surface-variant">
          Esta acción simulará los <strong id="admin-batch-pending" class="text-primary">partidos pendientes</strong> de la edición actual hasta determinar el campeón.
        </p>
<div class="bg-surface-container-high p-space-sm rounded font-body-sm text-body-sm text-on-surface">
          • Los marcadores serán generados por la simulación.<br/>
          • El cuadro pasará a estado finalizado.<br/>
          • No será posible revertir las llaves ni ajustar marcadores manualmente.
        </div>
</div>
<div class="flex items-center justify-end gap-space-sm pt-space-sm">
<button class="bg-surface-container-high hover:bg-surface-container text-on-surface font-label-md text-label-md uppercase px-space-md py-2.5 rounded transition-colors" id="close-batch-sim-modal" type="button">
          Cancelar
        </button>
<button class="bg-error hover:bg-on-error-container text-on-error font-label-md text-label-md uppercase px-space-lg py-2.5 rounded shadow-sm flex items-center gap-2 transition-colors" id="confirm-batch-sim" type="button">
<span class="material-symbols-outlined text-[18px]">bolt</span>
          Proceder y Cerrar Torneo
        </button>
</div>
</div>
</div>
<!-- Client-side Interactive Logic -->

</div></main><footer class="arena-simple-footer"><span>BracketArena</span><small>Proyecto académico · Simulación de torneos</small></footer><script>window.ARENA_BASE = '<%=request.getContextPath()%>';</script><script defer src="<%=request.getContextPath()%>/js/arena-icons.js?v=2026-12-03-responsive-r9"></script><script defer="" src="<%=request.getContextPath()%>/js/stitch-runtime.js?v=2026-12-07-approved-r1"></script></body></html>