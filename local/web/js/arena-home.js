/* BracketArena Home: semantic sections, server-authoritative state, safe rendering. */
(() => {
  "use strict";
  const base = window.ARENA_BASE || "";
  const go = (view, more = "") => base + "/app?view=" + view + more;
  const $ = id => document.getElementById(id);
  const e = v => String(v ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const n = v => v == null || !Number.isFinite(Number(v)) ? "—" : Number(v).toLocaleString("es-CR",{maximumFractionDigits:2});
  const percentage = v => v==null?"—":n(v)+"%";
  const covered = (v,count,expected,format=n) => v==null?"—":format(v)+(count<expected?" ("+count+"/"+expected+")":"");
  const round = r => ["","Octavos de final","Cuartos de final","Semifinales","Final"][r] || "Por definir";
  const modes = {MANUAL:"Gestión manual",INSTANT:"Simulación inmediata",LIVE:"Transmisión secuencial",INDIVIDUAL:"Simulación individual",MIXED:"Modalidad mixta",UNKNOWN:"Modalidad no registrada"};
  const key = id => encodeURIComponent(String(id));
  const route = (m,play=false) => go("partido","&id="+key(m.id)+(play?"&play=1":""));
  const focus = m => go("cuadro","&focusMatch="+key(m.id));
  const link = (href,label,secondary=false) => '<a class="home-button'+(secondary?' home-button-secondary':'')+'" href="'+e(href)+'">'+e(label)+'</a>';
  const label = (k,title,description="") => '<div class="home-heading"><div><p class="home-kicker">'+e(k)+'</p><h2>'+e(title)+'</h2>'+(description?'<p class="home-muted">'+e(description)+'</p>':'')+'</div></div>';
  const date = v => /^\d{4}-\d{2}-\d{2}$/.test(v||"") ? v.split("-").reverse().join("/") : "Por definir";
  const playedDate = v => {const d=new Date(v||"");return Number.isNaN(d.getTime())?"":d.toLocaleString("es-CR",{timeZone:"America/Costa_Rica",dateStyle:"medium",timeStyle:"short"});};
  const url = v => {try {const u=new URL(v);return ["https:","http:"].includes(u.protocol)&&!u.username&&!u.password?u.href:"";}catch{return "";}};
  const initials = name => String(name||"?").trim().split(/\s+/).slice(0,2).map(w=>w[0]||"").join("").toUpperCase()||"?";
  const crest = (name,shield) => '<span class="home-crest" aria-hidden="true"><span>'+e(initials(name))+'</span>'+(url(shield)?'<img alt="" loading="lazy" referrerpolicy="no-referrer" src="'+e(url(shield))+'">':'')+'</span>';
  const icon = name => '<span class="material-symbols-outlined" aria-hidden="true">'+e(name)+'</span>';
  const team = (name,shield) => '<div class="home-team">'+crest(name,shield)+'<strong>'+e(name||"Por definir")+'</strong></div>';
  const metric = (name,value,hint="") => '<article class="home-metric"><span>'+e(name)+'</span><strong>'+e(value)+'</strong>'+(hint?'<small>'+e(hint)+'</small>':'')+'</article>';
  const cache = new Map();
  let model = null, filterBound = false, tournamentId = null, liveIdentity = null, breakIdentity = null;

  function section(id,html) {
    const el=$("arena-home-"+id); if(!el)return;
    if(!html){el.hidden=true;return;}
    if(cache.get(id)!==html){
      const active=document.activeElement;
      const href=active&&el.contains(active)&&active.tagName==="A"?active.getAttribute("href"):null;
      const controlId=active&&el.contains(active)&&active.tagName==="BUTTON"&&active.id?active.id:null;
      el.innerHTML=html;cache.set(id,html);
      if(href){Array.from(el.querySelectorAll("a")).find(a=>a.getAttribute("href")===href)?.focus({preventScroll:true});}
      if(controlId){const control=$(controlId);if(control&&!control.disabled)control.focus({preventScroll:true});}
    }
    el.hidden=false;
  }
  // Restore the original Stitch editorial composition, retaining the authoritative model.
  const originalTrophy="https://lh3.googleusercontent.com/aida-public/AB6AXuBMOu45swSCeoJmuOEeq8TgU5M1AcXK7-SUF5b39F3DfyVbIEc1jTKkHXgL-LIhqhw5VnF37gfCgH0KrH2vKlXg_Tkt7JRm1-L8gZPKa8bNx9vrG5Jp8yqI8528b5DvGneWfwGVDeGm3uv9fqNzIjCIpyaKYfAwHYIvIV1_6aXmMpk0HqhCaQN4ZDYWsnM4h4rc0zgUSlhFeSEw3jjt24RJI8xr-_FXJctD_jdesW4";
  const spec=(name,value)=>'<div class="home-hero-spec"><span>'+e(name)+'</span><strong>'+e(value)+'</strong></div>';
  function trophy(s) {
    const t=s.tournament,cover=url(t?.image)||originalTrophy;
    return '<aside class="home-hero-art arena-home-trophy"><div class="home-trophy-caption"><span>'+e(t?"Trofeo de la competición":"El desafío")+'</span>'+icon("military_tech")+'</div><div class="home-trophy-visual">'+icon("emoji_events")+'<img class="home-cover" alt="" referrerpolicy="no-referrer" src="'+e(cover)+'"><div class="home-trophy-overlay">'+e(t?.name||"BracketArena")+'<small>'+e(t?.image?"Portada del torneo":"Imagen ilustrativa del trofeo")+'</small></div></div>'+
      (t?'<div class="home-trophy-progress"><div><span>Progreso del torneo</span><strong>'+s.finalized+' / '+s.totalMatches+' partidos</strong></div><progress max="100" value="'+s.progress+'" aria-label="Progreso del torneo"></progress><div class="home-trophy-rounds">'+s.rounds.map(r=>'<span>'+e(["","Octavos","Cuartos","Semis","Final"][r.round])+' '+r.completed+'/'+r.total+'</span>').join("")+'</div></div>':'<div class="home-trophy-progress"><div><span>Formato de competición</span><strong>16 clubes</strong></div><div class="home-trophy-rounds"><span>4 rondas</span><span>15 encuentros</span><span>1 campeón</span></div></div>')+'</aside>';
  }
  function hero(s) {
    const t=s.tournament,finished=s.state==="FINISHED";
    const eyebrow=!t?"Convocatoria de clubes":finished?"Torneo finalizado":s.state==="LIVE_PLAYING"?"● Partido en vivo":s.state==="LIVE_BREAK"?"Descanso entre partidos":"Torneo activo";
    const desc=!t?"Registrá tu club, seguí cada enfrentamiento y competí en un torneo de eliminación directa. El próximo campeonato comienza con tu equipo.":finished?(s.champion?"Campeón: "+s.champion.name+". Reviví la gran final y consultá todos los resultados del campeonato.":"Consultá los resultados registrados del campeonato."):"16 clubes en una competición de eliminación directa. Seguí el avance de cada ronda y los encuentros de esta edición.";
    const specs=t?spec(finished?"Conclusión registrada":"Periodo oficial",finished?(playedDate(t.completedAt)?"Finalizado: "+playedDate(t.completedAt):"Fecha no registrada"):"Fechas previstas: "+date(t.start)+" – "+date(t.end))+spec("Bolsa de premios",t.prize==null?"No registrada":"₡ "+n(t.prize))+spec("Fase en curso",finished?"Campeonato concluido":round(s.round)):spec("Formato","Eliminación directa")+spec("Participantes","16 equipos")+spec("Competición","4 rondas");
    const actions=t?link(go("cuadro"),"Ver cuadro")+(s.finalized?'<a class="home-button home-button-secondary" href="#arena-home-results">Ver resultados</a>':''):link(go(s.user?"equipos":"login"),"Registrar equipo")+(!s.user?link(go("registro"),"Crear cuenta",true):link(go("equipos"),"Ver clubes",true));
    return '<div class="home-hero-inner"><div class="home-hero-copy"><div class="home-editorial-badges"><span>'+e(eyebrow)+'</span><span>'+e(t?modes[s.creationMode]:"Competición eliminatoria")+'</span></div><div class="home-editorial-title"><p class="home-kicker">'+e(t?"Torneo de eliminación directa":"El desafío comienza aquí")+'</p><h1 id="home-title">'+e(t?.name||"BracketArena")+'</h1></div><p>'+e(desc)+'</p><div class="home-hero-specs">'+specs+'</div><div class="home-actions">'+actions+'</div></div>'+trophy(s)+'</div>';
  }
  function kpi(name,value,hint,symbol,accent=false) {
    return '<article class="home-metric home-editorial-kpi'+(accent?' home-kpi-accent':'')+'"><div><span>'+e(name)+'</span><strong>'+e(value)+'</strong><small>'+e(hint)+'</small></div><div class="home-kpi-icon">'+icon(symbol)+'</div></article>';
  }
  function overview(s) {
    if(!s.tournament)return '<div class="home-metrics home-primary-kpis">'+kpi("Clubes registrados",n(s.registeredCount),"Comunidad BracketArena","shield")+kpi("Clubes aprobados",n(s.approvedCount),"Habilitados para próximas ediciones","task_alt")+kpi("Formato de cada edición","16","Equipos participantes","groups")+kpi("Rondas por edición","4","Eliminación directa","account_tree")+'</div>';
    const finished=s.state==="FINISHED",stats=s.summary;
    return '<div class="home-metrics home-primary-kpis">'+kpi("Equipos participantes",n(s.participantCount),"Clubes seleccionados","shield")+kpi("Total partidos",n(s.totalMatches),"Cuatro rondas sin revancha","sports_soccer")+kpi("Partidos jugados",n(s.finalized),s.progress+"% de avance · "+n(s.pending)+" pendientes","task_alt",true)+kpi("Goles anotados",n(s.totalGoals),s.liveMatch?n(s.finalizedGoals)+" finalizados · "+n(s.liveGoals)+" en vivo":"Promedio: "+n(s.averageGoals)+" por encuentro","analytics")+'</div>'+
      '<div class="home-overview-details">'+label("La competición",finished?"Balance del campeonato":"Progreso por ronda")+'<div class="home-rounds">'+s.rounds.map(r=>'<div><span>'+round(r.round)+'</span><strong>'+r.completed+' / '+r.total+'</strong><progress aria-label="'+round(r.round)+'" max="'+Math.max(1,r.total)+'" value="'+r.completed+'"></progress>'+(r.goals!=null?'<small>'+n(r.goals)+' goles</small>':'')+'</div>').join("")+'</div>'+
      (finished?'<div class="home-metrics home-mode-metrics">'+metric("Modo de creación",modes[s.creationMode])+metric("Modalidad de resultados",modes[s.completionMode])+'</div>':"")+'</div>';
  }
  // Presentation helpers for the editorial sections below the tournament overview.
  const statPercent=v=>typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=100?v:null;
  function bar(v) {
    const p=statPercent(v);
    return '<span class="home-mini-track" aria-hidden="true"><i style="width:'+(p===null?0:p)+'%"></i></span>';
  }
  function matchAction(href,text,symbol,secondary=false) {
    return '<a class="home-button home-action-icon'+(secondary?' home-button-secondary':'')+'" href="'+e(href)+'">'+icon(symbol)+'<span>'+e(text)+'</span></a>';
  }
  function compareStat(name,a,b,percent=false) {
    const valid=v=>typeof v==="number"&&Number.isFinite(v)&&v>=0&&(!percent||v<=100);
    const total=valid(a)&&valid(b)?a+b:0;
    return '<div class="home-stat-row home-final-compare"><div><b>'+e(valid(a)?(percent?percentage(a):n(a)):"—")+'</b><span>'+e(name)+'</span><b>'+e(valid(b)?(percent?percentage(b):n(b)):"—")+'</b></div><div class="home-stat-track" aria-hidden="true"><span style="width:'+(total?100*a/total:0)+'%"></span><span style="width:'+(total?100*b/total:0)+'%"></span></div></div>';
  }
  function reportSummary(s) {
    if(!s.finalized)return "";
    const stats=s.summary;
    return label("Estadísticas consolidadas","Balance de los encuentros",stats.reports+' de '+stats.expected+' encuentros con informe. Datos simulados'+(stats.reconstructed?' · '+stats.reconstructed+' reconstruidos históricamente':'')+'. Las cifras entre paréntesis indican cobertura parcial.')+'<div class="home-metrics">'+
      [["Pases","passes","sync"],["Tiros","shots","sports_soccer"],["Tiros al arco","on","center_focus_strong"],["Ataques peligrosos","dangerous","bolt"],["Córners","corners","stadium"],["Faltas","fouls","warning"],["Precisión de tiro","accuracy","query_stats"]].map(([name,key,symbol])=>'<article class="home-metric home-detail-metric"><div class="home-detail-icon">'+icon(symbol)+'</div><span>'+e(name)+'</span><strong>'+e(key==="accuracy"?covered(stats.accuracy,stats.accuracyCovered,stats.expected,percentage):covered(stats[key],stats.coverage[key],stats.expected))+'</strong><small>'+e(key==="accuracy"?"Tiros al arco / tiros":(stats.coverage[key]||0)+" / "+stats.expected+" informes")+'</small></article>').join("")+'</div>';
  }
  function card(m,s,showcase=false,editorial=true) {
    const live=s.liveMatch?.match.id===m.id, status=m.done?"Finalizado":live?"En vivo":m.aId!=null&&m.bId!=null?"Pendiente":"Por definir";
    const score=m.done?n(m.scoreA)+" – "+n(m.scoreB):live?n(s.liveMatch.scoreA)+" – "+n(s.liveMatch.scoreB):"VS";
    const winner=m.done&&m.winnerId!=null?(String(m.winnerId)===String(m.aId)?m.aName:String(m.winnerId)===String(m.bId)?m.bName:""):"";
    const finalist=(id,name,shield,side)=>{
      const entry=s.rankings.find(x=>String(x.team.id)===String(id));
      const values=entry?.stats,won=m.done&&m.winnerId!=null&&String(m.winnerId)===String(id);
      return '<div class="home-finalist'+(won?' home-finalist-winner':'')+'"><div class="home-finalist-meta"><span>'+e(won?"Ganador de la final":side)+'</span><span>'+e(entry?entry.wins+" victorias":"")+'</span></div>'+team(name,shield)+'<div class="home-finalist-metrics"><span>Posesión media <b>'+e(values?covered(values.possession,values.possessionCovered,values.expected,percentage):"—")+'</b></span>'+bar(values?.possession)+'<span>Precisión de tiro <b>'+e(values?covered(values.accuracy,values.accuracyCovered,values.expected,percentage):"—")+'</b></span>'+bar(values?.accuracy)+'</div></div>';
    };
    if(!editorial){    return '<article class="home-match'+(showcase?' home-final-showcase':'')+'" data-home-match-id="'+e(m.id)+'"><div class="home-match-meta"><span>'+e(round(m.round)+" · "+m.position)+'</span><strong>'+e(status)+'</strong></div><div class="home-versus">'+(showcase?finalist(m.aId,m.aName,m.aShield,"Finalista A"):team(m.aName,m.aShield))+'<strong class="home-score">'+e(score)+'</strong>'+(showcase?finalist(m.bId,m.bName,m.bShield,"Finalista B"):team(m.bName,m.bShield))+'</div>'+(winner?'<p class="home-muted">Ganador: '+e(winner)+'</p>':'')+'<div class="home-actions">'+(m.done?(m.report?link(route(m),"Ficha técnica",true)+link(route(m,true),"Ver repetición",true):link(focus(m),"Ver resultado en el cuadro",true)):link(focus(m),"Ver en el cuadro",true))+'</div></article>';}
    const tone=m.done?"done":live?"live":m.aId!=null&&m.bId!=null?"ready":"waiting";
    const actions=m.done?(m.report?matchAction(route(m),"Ficha técnica","analytics",true)+matchAction(route(m,true),"Ver repetición","play_circle"):matchAction(focus(m),"Ver resultado en el cuadro","account_tree",true)):matchAction(focus(m),"Ver en el cuadro","account_tree",true);
    const played=m.done?playedDate(m.playedAt):"";
    return '<article class="home-match home-sport-card'+(showcase?' home-final-showcase':'')+'" data-home-match-id="'+e(m.id)+'"><div class="home-match-meta"><span class="home-match-round">'+icon(showcase?"emoji_events":"sports_soccer")+e(round(m.round)+" · "+m.position)+'</span><strong class="home-match-status" data-tone="'+tone+'"><i></i>'+e(status)+'</strong></div><div class="home-versus">'+(showcase?finalist(m.aId,m.aName,m.aShield,"Finalista A"):team(m.aName,m.aShield))+'<div class="home-score-column"><strong class="home-score">'+e(score)+'</strong><span>'+e(m.done?"Marcador final":live?"En juego":"Por disputar")+'</span></div>'+(showcase?finalist(m.bId,m.bName,m.bShield,"Finalista B"):team(m.bName,m.bShield))+'</div>'+(winner||played?'<div class="home-match-note">'+(winner?'<span>'+icon("task_alt")+'<span>Ganador: <b>'+e(winner)+'</b></span></span>':'')+(played?'<small>'+e(played)+'</small>':'')+'</div>':'')+'<div class="home-actions">'+actions+'</div></article>';
  }
  function registration(s) {
    let actions="",body="";
    if(!s.registrationOpen){body="Las inscripciones están cerradas mientras se disputa esta edición.";actions=link(go("cuadro"),"Seguir el torneo",true)+(s.user?.admin?link(go("admin"),"Administración",true):"");}
    else if(!s.user){body="Creá tu cuenta, registrá el club y esperá la aprobación del administrador.";actions=link(go("login"),"Registrar equipo")+link(go("registro"),"Crear cuenta",true)+link(go("login"),"Iniciar sesión",true);}
    else if(s.user.admin){body="Gestioná los clubes inscritos y prepará la próxima edición.";actions=link(go("admin"),"Gestionar equipos")+link(go("crear"),"Crear torneo",true);}
    else {body="Inscribí tu equipo y consultá el estado de aprobación.";actions=link(go("equipos"),"Registrar equipo");}
    const owned=s.user&&s.ownedTeams.length?'<div class="home-owned">'+s.ownedTeams.map(t=>'<span>'+e(t.name)+' · '+e(({APROBADO:"Aprobado",PENDIENTE:"Pendiente",RECHAZADO:"Rechazado"})[t.status]||t.status)+'</span>').join("")+'</div>':"";
    return '<div class="home-registration"><div class="home-registration-copy"><span class="home-registration-icon">'+icon(s.registrationOpen?"app_registration":"lock")+'</span>'+label("Participación",s.registrationOpen?(s.tournament?"Próxima edición":"Inscribí tu equipo"):"Inscripciones cerradas",body)+owned+'</div><div class="home-actions">'+actions+'</div></div>';
  }
  function directory(s) {
    if(!s.approvedTeams.length)return "";
    return label("Clubes habilitados","Conocé los equipos")+'<div class="home-clubs">'+s.approvedTeams.slice(0,12).map(t=>'<article class="home-club-tile">'+team(t.name,t.shield)+'<span class="home-club-verified">'+icon("verified")+' Aprobado</span></article>').join("")+'</div><div class="home-actions">'+link(go("equipos"),"Consultar directorio completo",true)+'</div>';
  }
  function finalistPath(s,entry) {
    if(!entry)return "";
    const t=entry.team, path=s.results.filter(m=>String(m.aId)===String(t.id)||String(m.bId)===String(t.id)).slice().sort((a,b)=>a.round-b.round||a.position-b.position);
    return '<article class="home-path"><div class="home-path-head">'+team(t.name,t.shield)+'<span>'+e(entry.status==="CHAMPION"?"Campeón":"Subcampeón")+'</span></div><dl>'+[["PJ",entry.played],["V",entry.wins],["D",entry.losses],["GF",entry.gf],["GC",entry.ga]].map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+n(v)+'</dd></div>').join("")+'</dl><ol>'+path.map(m=>{const isA=String(m.aId)===String(t.id),won=String(m.winnerId)===String(t.id);return '<li><span class="home-path-round">'+e(round(m.round))+'</span><strong>'+e(isA?m.bName:m.aName)+'</strong><span class="home-path-result" data-won="'+won+'"><b>'+n(isA?m.scoreA:m.scoreB)+' – '+n(isA?m.scoreB:m.scoreA)+'</b><small>'+ (won?"Victoria":"Derrota")+'</small></span></li>';}).join("")+'</ol></article>';
  }
  function finalPanel(s) {
    if(!s.final||!["READY","DONE"].includes(s.finalState))return "";
    const m=s.final,winner=s.champion,runner=s.runnerUp,done=s.finalState==="DONE";
    let html=label("El combate por el título",done?"Resultado de la gran final":"La gran final",done?"Marcador registrado del último encuentro.":"Los dos finalistas están definidos; el partido aún no se ha disputado.");
    if(done&&winner&&runner)html+='<div class="home-champion home-champion-banner"><div class="home-trophy-mark">'+icon("emoji_events")+'</div>'+crest(winner.name,winner.shield)+'<div class="home-champion-copy"><p class="home-kicker">Campeón del torneo</p><h3>'+e(winner.name)+'</h3><p>Subcampeón: '+e(runner.name)+'</p><small>'+e(playedDate(s.tournament.completedAt)?"Conclusión registrada: "+playedDate(s.tournament.completedAt):"Fecha de conclusión no registrada")+'</small></div></div>';
    else if(done)html+='<p class="home-muted">No se pudo confirmar el campeón con los datos del torneo y de la final.</p>';
    html+=card(m,s,true);
    if(done&&s.finalReport){
      const total=s.finalReport.total;
      html+='<div class="home-final-stat"><h3>Estadísticas de la final</h3><p class="home-muted">Informe '+(s.finalReport.mode==="RECONSTRUIDA"?"histórico reconstruido":"de simulación")+'.</p><div class="home-stat-teams"><strong>'+e(m.aName)+'</strong><strong>'+e(m.bName)+'</strong></div>'+
        [["Posesión","possession",true],["Tiros","shots"],["Tiros al arco","on"],["Pases","passes"],["Córners","corners"],["Faltas","fouls"],["Amarillas","yellow"],["Rojas","red"]].map(([name,key,percent])=>compareStat(name,total[key+"A"],total[key+"B"],percent)).join("")+'</div>';
    }
    if(done&&s.winnerStats&&s.runnerStats)html+='<div class="home-final-paths"><h3>Camino hacia la final</h3><div class="home-path-grid">'+finalistPath(s,s.winnerStats)+finalistPath(s,s.runnerStats)+'</div></div>';
    return html;
  }
  // Local UI state, retained across snapshots and reset only for a new edition.
  const scorerPageSize=8;
  let scorerPage=1, rankingRound="all";
  function pager(total,page){
    const pages=Math.max(1,Math.ceil(total/scorerPageSize));
    if(pages<=1)return "";
    const button=(target,text,id,disabled=false,current=false)=>'<button type="button" class="home-page-button" id="home-scorer-page-'+id+'" data-scorer-page="'+target+'"'+(disabled?' disabled':'')+(current?' aria-current="page"':'')+'>'+e(text)+'</button>';
    const visible=[...new Set([1,Math.max(1,page-1),page,Math.min(pages,page+1),pages])].sort((a,b)=>a-b);
    return '<nav class="home-pagination" aria-label="Páginas de goleadores"><span class="home-page-count" role="status">'+((page-1)*scorerPageSize+1)+'–'+Math.min(total,page*scorerPageSize)+' de '+total+' jugadores</span><div class="home-page-controls">'+button(page-1,"Anterior","prev",page===1)+visible.map((p,i)=>(i&&p-visible[i-1]>1?'<span aria-hidden="true">…</span>':'')+button(p,String(p),p,false,p===page)).join("")+button(page+1,"Siguiente","next",page===pages)+'</div></nav>';
  }
  function leaders(s) {
    if(!s.finalized&&!s.liveMatch)return "";
    const stats=s.summary, discipline=s.discipline;
    const cardValue=k=>discipline?.[k]==null?"No registradas":n(discipline[k]);
    const sorted=[...s.scorers].sort((a,b)=>b.goals-a.goals||String(a.player).localeCompare(String(b.player),"es")||String(a.team).localeCompare(String(b.team),"es"));
    scorerPage=Math.max(1,Math.min(Math.max(1,Math.ceil(sorted.length/scorerPageSize)),scorerPage));
    const visible=sorted.slice((scorerPage-1)*scorerPageSize,scorerPage*scorerPageSize);
    return '<div class="home-sports-columns"><div class="home-scorers-panel">'+label("Estadísticas simuladas","Tabla de goleo individual",s.liveMatch?"Incluye los goles revelados del partido en vivo.":stats.reconstructed?"Incluye informes históricos reconstruidos.":"Goles registrados en las cronologías disponibles.")+
      (s.topScorers.length?'<div class="home-top-scorers"><h3>'+(s.topScorers.length===1?"Máximo goleador":"Máximos goleadores empatados")+'</h3><div class="home-clubs">'+s.topScorers.slice(0,2).map(x=>'<article class="home-scorer-spotlight"><span class="home-scorer-medal">'+icon("military_tech")+'</span><div><p class="home-kicker">Máximo goleador</p><strong>'+e(x.player)+'</strong><p class="home-muted">'+e(x.team)+'</p></div><b class="home-goal-total">'+n(x.goals)+'<small>goles</small></b></article>').join("")+'</div>'+(s.topScorers.length>2?'<p class="home-muted">'+s.topScorers.length+' jugadores comparten el primer puesto. Consultá todos en la tabla.</p>':'')+'</div>':"")+
      (sorted.length?'<div class="home-leader-heading" aria-hidden="true"><span>Pos.</span><span>Jugador / club</span><span>Goles</span></div><div id="home-scorer-list" class="home-leaders">'+visible.map(x=>'<div class="home-leader-row"><span class="home-leader-rank">'+(sorted.findIndex(y=>y.goals===x.goals)+1)+'</span><div class="home-leader-name"><strong>'+e(x.player)+'</strong><span>'+e(x.team)+'</span></div><div class="home-leader-bar" aria-hidden="true"><i style="width:'+(sorted[0].goals>0?Math.max(0,Math.min(100,100*x.goals/sorted[0].goals)):0)+'%"></i></div><b>'+n(x.goals)+' goles</b></div>').join("")+'</div>'+pager(sorted.length,scorerPage):'<p class="home-muted">No hay goleadores disponibles.</p>')+
      (s.bestAttacks.length?'<div class="home-best-attack"><h3>'+(s.bestAttacks.length>1?"Mejores ataques empatados":"Mejor ataque")+'</h3><p>'+s.bestAttacks.map(x=>e(x.team.name)).join(" · ")+' — '+n(s.bestAttacks[0].gf)+' goles en partidos finalizados.</p></div>':"")+'</div><div class="home-discipline-panel">'+label("Disciplina y control","Disciplina del torneo","Datos simulados de los encuentros con registro disciplinario.")+'<div class="home-discipline-count">'+icon("gavel")+'<strong>'+e(covered(stats.fouls,stats.coverage.fouls,stats.expected))+'</strong><span>Faltas registradas</span></div><div class="home-discipline-cards"><div><i class="home-card-yellow" aria-hidden="true"></i><span>Amarillas</span><strong>'+e(cardValue("yellow"))+'</strong></div><div><i class="home-card-red" aria-hidden="true"></i><span>Rojas</span><strong>'+e(cardValue("red"))+'</strong></div></div><p class="home-muted">'+e(discipline?.explanation||"Los informes anteriores no registraban tarjetas.")+(discipline?.expected!=null?' · '+n(discipline.covered)+' / '+n(discipline.expected)+' encuentros con registro':"")+'</p></div></div>';
  }
  function rankings(s) {
    if(!s.finalized||!s.rankings.length)return "";
    const status=x=>x.status==="CHAMPION"?"Campeón":x.status==="RUNNER_UP"?"Subcampeón":x.status==="ELIMINATED"?"Eliminado":"En competencia";
    const groups=[4,3,2,1].map(r=>({round:r,items:s.rankings.filter(x=>x.roundReached===r)})).filter(g=>g.items.length);
    if(rankingRound!=="all"&&!groups.some(g=>String(g.round)===rankingRound))rankingRound="all";
    const filter=(id,name,count)=>'<button type="button" id="home-ranking-filter-'+id+'" data-ranking-round="'+id+'" aria-pressed="'+(rankingRound===String(id))+'" class="home-round-tab">'+e(name)+' <span>'+n(count)+'</span></button>';
    const row=x=>'<article class="home-ranking-row" data-team-status="'+e(x.status)+'"><div class="home-ranking-identity">'+team(x.team.name,x.team.shield)+'<small class="home-ranking-status">'+e(status(x))+'</small></div><dl>'+[["PJ",x.played],["V",x.wins],["D",x.losses],["GF",x.gf],["GC",x.ga],["DG",x.difference]].map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+n(v)+'</dd></div>').join("")+'</dl><div class="home-ranking-stats"><span>Posesión <b>'+e(covered(x.stats.possession,x.stats.possessionCovered,x.stats.expected,percentage))+'</b></span><span>Precisión <b>'+e(covered(x.stats.accuracy,x.stats.accuracyCovered,x.stats.expected,percentage))+'</b></span></div></article>';
    return label("Participantes","Desempeño por ronda","Consultá los clubes según la fase alcanzada. No se asignan puestos de liga ni tercero o cuarto.")+
      '<div class="home-round-tabs" role="group" aria-label="Filtrar desempeño por ronda">'+filter("all","Todos",s.rankings.length)+groups.map(g=>filter(g.round,round(g.round),g.items.length)).join("")+'</div>'+
      '<div class="home-rankings">'+groups.map(g=>'<div class="home-ranking-group" data-ranking-group="'+g.round+'"'+(rankingRound!=="all"&&rankingRound!==String(g.round)?' hidden':'')+'><div class="home-ranking-group-head"><h3>'+e(round(g.round))+'</h3><span>'+g.items.length+' '+(g.items.length===1?"equipo":"equipos")+'</span></div>'+g.items.map(row).join("")+'</div>').join("")+'</div><p class="home-ranking-legend home-muted">PJ: partidos jugados · V: victorias · D: derrotas · GF: goles a favor · GC: goles en contra · DG: diferencia de goles.</p>';
  }
  document.addEventListener("click",event=>{
    const button=event.target?.closest?.("#arena-home [data-scorer-page],#arena-home [data-ranking-round]");
    if(!button||button.disabled||!model)return;
    const id=button.id;
    if(button.dataset.scorerPage!==undefined){
      scorerPage=Number(button.dataset.scorerPage);
      section("leaders",leaders(model));
    }else{
      rankingRound=button.dataset.rankingRound;
      section("team-rankings",rankings(model));
    }
    window.ArenaIcons?.refresh?.();
    const control=$(id);
    if(control&&!control.disabled)control.focus({preventScroll:true});
    else if(button.dataset.scorerPage!==undefined)$("home-scorer-page-"+scorerPage)?.focus({preventScroll:true});
  });
  // Stable DOM for the duration of an encounter. Only its values and event list change.
  function patchText(id,value) {
    const el=$(id), text=String(value??"—");if(el&&el.textContent!==text)el.textContent=text;
  }
  function patchProgress(id,value,max) {
    const el=$(id);if(!el)return;
    if(max!=null&&el.max!==max)el.max=max;
    if(value==null){el.removeAttribute("value");return;}
    if(el.value!==value)el.value=value;
  }
  function patchHTML(id,html) {
    const el=$(id);if(el&&cache.get(id)!==html){el.innerHTML=html;cache.set(id,html);}
  }
  function livePanel(s) {
    const l=s.liveMatch, el=$("arena-home-live-match");
    if(!l){if(el)el.hidden=true;liveIdentity=null;return;}
    if(!el)return;
    const m=l.match, identity=JSON.stringify([s.tournament.id,m.id,m.aName,m.bName,m.aShield,m.bShield]);
    if(liveIdentity!==identity){
      liveIdentity=identity;
      cache.delete("home-live-events");
      el.innerHTML='<div class="home-live-head"><div><p class="home-kicker home-on-air"><span class="home-live-dot"></span> En vivo · Simulación</p><h2>'+e(round(m.round))+' · Partido '+e(m.position)+'</h2></div><div class="home-live-clock"><strong id="home-live-minute">—</strong><small id="home-live-period">—</small></div></div>'+
      '<div class="home-live-scoreboard"><div class="home-versus">'+team(m.aName,m.aShield)+'<strong class="home-score" id="home-live-score" aria-live="polite"></strong>'+team(m.bName,m.bShield)+'</div><progress id="home-live-progress" max="90" value="0" aria-label="Minuto simulado"></progress><div class="home-live-time"><span>0′</span><span>45′</span><span>90′</span></div><p id="home-live-remaining" class="home-muted"></p></div>'+
      '<div class="home-live-details"><section class="home-live-stats" aria-labelledby="home-live-stats-title"><h3 id="home-live-stats-title">Estadísticas parciales</h3><p class="home-muted">Datos de la simulación hasta el minuto mostrado.</p><div class="home-stat-teams"><strong>'+e(m.aName||"Local")+'</strong><strong>'+e(m.bName||"Visitante")+'</strong></div>'+
      l.metrics.map(v=>'<div class="home-stat-row"><div><b id="home-stat-'+v.key+'-a">—</b><span>'+e(v.label)+'</span><b id="home-stat-'+v.key+'-b">—</b></div><div class="home-stat-track" aria-hidden="true"><span id="home-stat-'+v.key+'-bar-a"></span><span id="home-stat-'+v.key+'-bar-b"></span></div></div>').join("")+
      '</section><section class="home-live-timeline" aria-labelledby="home-live-timeline-title"><h3 id="home-live-timeline-title">Cronología del partido</h3><p class="home-muted">Goles, sustituciones y tarjetas confirmados por el motor.</p><ol id="home-live-events" aria-label="Eventos del encuentro"></ol></section></div><div class="home-actions">'+matchAction(route(m)+"&live=1","Ver partido en vivo · 2D","play_circle")+link(focus(m),"Seguir en el cuadro completo",true)+'</div>';
    }
    el.hidden=false;
    patchText("home-live-minute",l.minute+"′");
    patchText("home-live-period",l.minute<=45?"Primer tiempo":"Segundo tiempo");
    patchText("home-live-score",n(l.scoreA)+" – "+n(l.scoreB));
    patchText("home-live-remaining",l.remainingSeconds==null?"":n(l.remainingSeconds)+" s reales restantes · 90 minutos simulados");
    patchProgress("home-live-progress",l.minute);
    for(const v of l.metrics){
      const format=x=>x==null?"—":n(x)+(v.percent?"%":"");
      patchText("home-stat-"+v.key+"-a",format(v.a));patchText("home-stat-"+v.key+"-b",format(v.b));
      const total=v.a!=null&&v.b!=null?v.a+v.b:0;
      const a=$("home-stat-"+v.key+"-bar-a"),b=$("home-stat-"+v.key+"-bar-b");
      if(a&&b){a.style.width=(total?100*v.a/total:0)+"%";b.style.width=(total?100*v.b/total:0)+"%";}
    }
    const events=l.events.filter(x=>["GOL","CAMBIO","AMARILLA","ROJA"].includes(x.type)&&["A","B"].includes(x.side));
    patchHTML("home-live-events",events.length?events.slice().reverse().map(x=>'<li class="home-event"><span class="home-event-minute">'+e(x.minute)+'′</span><span class="home-event-icon" aria-hidden="true">'+(x.type==="AMARILLA"||x.type==="ROJA"?'<i class="home-event-card '+(x.type==="ROJA"?"home-card-red":"home-card-yellow")+'"></i>':icon(x.type==="GOL"?"sports_soccer":"sync"))+'</span><div><strong>'+e(({GOL:"Gol",CAMBIO:"Sustitución",AMARILLA:"Tarjeta amarilla",ROJA:"Tarjeta roja"})[x.type])+' · '+e(x.side==="A"?m.aName:m.bName)+'</strong><span>'+e(x.player||"Jugador no indicado")+(x.type==="CAMBIO"&&x.outgoing?" entra · Sale "+e(x.outgoing):"")+'</span></div></li>').join(""):'<li class="home-muted">Aún no hay eventos.</li>');
  }
  function breakPanel(s) {
    const b=s.breakInfo,el=$("arena-home-break");
    if(!b){if(el)el.hidden=true;breakIdentity=null;return;}
    if(!el)return;
    const identity=JSON.stringify([s.tournament.id,b.next.id,s.lastResult?.id,s.lastResult?.scoreA,s.lastResult?.scoreB]);
    if(breakIdentity!==identity){
      breakIdentity=identity;
      const last=s.lastResult;
      el.innerHTML=label("Pausa de la transmisión","Entre encuentros","El siguiente partido comienza automáticamente.")+
      '<div class="home-break-clock"><span class="home-kicker">Próximo inicio</span><strong id="home-break-remaining">—</strong><progress id="home-break-progress" max="20" value="0" aria-label="Progreso del descanso"></progress></div>'+
      '<div class="home-break-grid">'+(last?'<div><h3>Último resultado</h3>'+card(last,s,false,false)+'</div>':"")+'<div><h3>Próximo encuentro</h3>'+card(b.next,s,false,false)+'</div></div>';
    }
    el.hidden=false;
    patchText("home-break-remaining",b.remainingSeconds==null?"Esperando actualización":n(b.remainingSeconds)+" s");
    patchProgress("home-break-progress",b.breakSeconds!=null&&b.remainingSeconds!=null?Math.max(0,b.breakSeconds-b.remainingSeconds):null,b.breakSeconds);
  }
  function results() {
    if(!model||!model.tournament)return;
    const el=$("arena-home-result-list"),filter=$("arena-home-round-filter");if(!el||!filter)return;
    const ms=model.matches.filter(m=>filter.value==="all"||String(m.round)===filter.value);
    const order=ms.map(m=>String(m.id)).join(",");
    if(!ms.length){
      if(cache.get("result-list-order")!=="empty"){el.innerHTML='<p class="home-muted">No hay encuentros de esta ronda.</p>';cache.set("result-list-order","empty");}
      return;
    }
    if(cache.get("result-list-order")!==order){
      el.innerHTML=ms.map(m=>card(m,model)).join("");
      cache.set("result-list-order",order);
      ms.forEach(m=>cache.set("result-card-"+m.id,card(m,model)));
      return;
    }
    const children=Array.from(el.children);
    ms.forEach((m,i)=>{
      const html=card(m,model),k="result-card-"+m.id,old=children[i];
      if(!old||cache.get(k)===html)return;
      const active=document.activeElement;
      const focused=old.contains(active)?Array.from(old.querySelectorAll("a")).indexOf(active):-1;
      const template=document.createElement("template");
      template.innerHTML=html;
      const replacement=template.content.firstElementChild;
      old.replaceWith(replacement);cache.set(k,html);
      if(focused>=0)replacement.querySelectorAll("a")[focused]?.focus({preventScroll:true});
    });
  }
  function connection(message="") {
    const el=$("arena-home-connection-status");if(!el)return;
    patchText("arena-home-connection-message",message);el.hidden=!message;
    const host=$("arena-home");if(host)host.dataset.connection=message?"stale":"connected";
  }
  function unavailable(message) {
    section("hero",'<div class="home-hero-copy"><p class="home-kicker">BracketArena</p><h1 id="home-title">No se pudieron cargar los datos</h1><p>La aplicación intentará recuperar la conexión automáticamente.</p></div>');
    connection(message);
  }
  function setRetry(handler) {
    const button=$("arena-home-retry");
    if(button)button.onclick=handler;
  }
  function render(data) {
    const s=window.ArenaHomeState.deriveHomeState(data);
    model=s;
    const host=$("arena-home");if(!host)return;host.dataset.state=s.state;
    const id=s.tournament?.id??null,filter=$("arena-home-round-filter");
    if(id!==tournamentId){tournamentId=id;scorerPage=1;rankingRound="all";if(filter)filter.value="all";cache.delete("result-list-order");}
    if(filter&&!filterBound){filter.addEventListener("change",results);filterBound=true;}
    // Keep DOM/tab order aligned with visual reading order; move only on state-family change.
    const registrationNode=$("arena-home-registration"), upcomingNode=$("arena-home-upcoming");
    if(registrationNode&&upcomingNode){
      const active=document.activeElement,restore=registrationNode.contains(active)?active:null;
      if(s.state==="EMPTY"&&upcomingNode.nextElementSibling!==registrationNode)upcomingNode.after(registrationNode);
      else if(s.state!=="EMPTY"&&host.lastElementChild!==registrationNode)host.append(registrationNode);
      if(restore&&document.activeElement!==restore)restore.focus({preventScroll:true});
    }
    section("hero",hero(s));
    section("overview",overview(s));
    section("report-summary",reportSummary(s));
    section("registration",registration(s));
    section("directory",!s.tournament?directory(s):"");
    section("how-it-works",!s.tournament?label("Cómo funciona","De tu inscripción al campeonato")+'<div class="home-steps"><article><div class="home-step-top">'+icon("person")+'<b>01</b></div><h3>Creá tu cuenta</h3><p>Accedé a tu perfil.</p></article><article><div class="home-step-top">'+icon("shield")+'<b>02</b></div><h3>Registrá tu club</h3><p>Esperá la aprobación.</p></article><article><div class="home-step-top">'+icon("emoji_events")+'<b>03</b></div><h3>Participá</h3><p>El administrador selecciona 16 equipos por edición.</p></article></div>':"");
    section("final",finalPanel(s));
    livePanel(s);
    breakPanel(s);
    section("upcoming",s.tournament&&s.state!=="FINISHED"&&!s.breakInfo&&s.upcoming.length?label("Próximos encuentros","Partidos listos para disputar")+'<div class="home-match-grid">'+s.upcoming.slice(0,4).map(m=>card(m,s)).join("")+'</div>':"");
    section("leaders",leaders(s));
    section("team-rankings",rankings(s));
    const res=$("arena-home-results");res.hidden=!s.tournament; if(s.tournament)results();
    connection();
    window.ArenaIcons?.refresh?.();
  }
  document.addEventListener("error",event=>{const img=event.target;if(img?.matches?.(".home-crest img,.home-cover"))img.hidden=true;},true);
  document.querySelector(".home-skip-link")?.addEventListener("click",()=>$("arena-home-main")?.focus({preventScroll:true}));
  window.ArenaHome={render,connection,unavailable,setRetry};
})();
