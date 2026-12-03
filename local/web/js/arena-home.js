/* BracketArena Home: semantic sections, server-authoritative state, safe rendering. */
(() => {
  "use strict";
  const base = window.ARENA_BASE || "";
  const go = (view, more = "") => base + "/app?view=" + view + more;
  const $ = id => document.getElementById(id);
  const e = v => String(v ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const n = v => v == null ? "—" : Number(v).toLocaleString("es-CR",{maximumFractionDigits:2});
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
  const crest = (name,shield) => '<span class="home-crest"><span>'+e(initials(name))+'</span>'+(url(shield)?'<img alt="" loading="lazy" referrerpolicy="no-referrer" src="'+e(url(shield))+'">':'')+'</span>';
  const icon = name => '<span class="material-symbols-outlined" aria-hidden="true">'+e(name)+'</span>';
  const team = (name,shield) => '<div class="home-team">'+crest(name,shield)+'<strong>'+e(name||"Por definir")+'</strong></div>';
  const metric = (name,value,hint="") => '<article class="home-metric"><span>'+e(name)+'</span><strong>'+e(value)+'</strong>'+(hint?'<small>'+e(hint)+'</small>':'')+'</article>';
  const cache = new Map();
  let model = null, filterBound = false, tournamentId = null, liveIdentity = null, breakIdentity = null;

  function section(id,html) {
    const el=$("arena-home-"+id); if(!el)return;
    if(!html){el.hidden=true;return;}
    if(cache.get(id)!==html){el.innerHTML=html;cache.set(id,html);}
    el.hidden=false;
  }
  function hero(s) {
    const t=s.tournament, finished=s.state==="FINISHED";
    if(!t)return '<div class="home-hero-copy"><p class="home-kicker">Bienvenido a BracketArena</p><h1 id="home-title">Tu próximo desafío.<br>Tu próximo campeón.</h1><p>Bienvenido a BracketArena, el espacio para registrar clubes, disputar torneos eliminatorios y seguir cada encuentro.</p><div class="home-actions">'+link(go(s.user?"equipos":"login"),"Registrar equipo")+(!s.user?link(go("registro"),"Crear cuenta",true):link(go("equipos"),"Ver clubes",true))+'</div></div><div class="home-hero-art">'+icon("emoji_events")+'<strong>16 equipos</strong><span>4 rondas · 1 campeón</span><small>Formato de cada edición</small></div>';
    const title=finished&&s.champion?s.champion.name:t.name;
    const eyebrow=finished?"Torneo finalizado":s.state==="LIVE_PLAYING"?"● Partido en vivo":s.state==="LIVE_BREAK"?"Descanso entre partidos":"Torneo activo";
    return '<div class="home-hero-copy"><p class="home-kicker">'+e(eyebrow)+'</p><h1 id="home-title">'+e(title)+'</h1><p>'+e(finished?(s.champion?"Campeón de "+t.name:"Resultados de "+t.name):"Eliminación directa · "+modes[s.creationMode])+'</p><div class="home-hero-meta"><span>Fechas previstas: '+e(date(t.start))+' – '+e(date(t.end))+'</span><span>Premio: ₡'+e(n(t.prize))+'</span></div><div class="home-actions">'+link(go("cuadro"),"Ver cuadro completo")+(s.finalized?'<a class="home-button home-button-secondary" href="#arena-home-results">Ver resultados</a>':'')+'</div></div><div class="home-hero-art">'+(finished&&s.champion?crest(s.champion.name,s.champion.shield):url(t.image)?'<img class="home-cover" alt="" src="'+e(url(t.image))+'">':icon("emoji_events"))+'<strong>'+e(s.finalized+" / "+s.totalMatches)+'</strong><span>Partidos completados</span><progress max="100" value="'+s.progress+'" aria-label="Progreso del torneo"></progress></div>';
  }
  function overview(s) {
    if(!s.tournament)return label("La comunidad","Clubes de BracketArena")+'<div class="home-metrics">'+metric("Clubes registrados",n(s.registeredCount))+metric("Clubes aprobados",n(s.approvedCount),"Disponibles para futuras selecciones")+'</div>';
    return label("La competición","Resumen del torneo")+'<div class="home-metrics">'+metric("Participantes",n(s.participantCount))+metric("Completados",s.finalized+" / "+s.totalMatches,s.progress+"% de avance")+metric("Goles",n(s.totalGoals),s.liveMatch?n(s.finalizedGoals)+" finalizados · "+n(s.liveGoals)+" en vivo":"De partidos finalizados")+metric("Promedio de goles",n(s.averageGoals),"Por encuentro finalizado")+(s.totalFouls!=null&&s.finalized?metric("Faltas simuladas",n(s.totalFouls)):"")+'</div><div class="home-rounds">'+[1,2,3,4].map(r=>{const ms=s.matches.filter(m=>m.round===r),done=ms.filter(m=>m.done).length;return '<div><span>'+round(r)+'</span><strong>'+done+' / '+ms.length+'</strong><progress aria-label="'+round(r)+'" max="'+Math.max(1,ms.length)+'" value="'+done+'"></progress></div>';}).join("")+'</div>';
  }
  function card(m,s) {
    const live=s.liveMatch?.match.id===m.id, status=m.done?"Finalizado":live?"En vivo":m.aId!=null&&m.bId!=null?"Pendiente":"Por definir";
    const score=m.done?n(m.scoreA)+" – "+n(m.scoreB):live?n(s.liveMatch.scoreA)+" – "+n(s.liveMatch.scoreB):"VS";
    const winner=m.done?(m.winnerId===m.aId?m.aName:m.winnerId===m.bId?m.bName:""):"";
    return '<article class="home-match" data-home-match-id="'+e(m.id)+'"><div class="home-match-meta"><span>'+e(round(m.round)+" · "+m.position)+'</span><strong>'+e(status)+'</strong></div><div class="home-versus">'+team(m.aName,m.aShield)+'<strong class="home-score">'+e(score)+'</strong>'+team(m.bName,m.bShield)+'</div>'+(winner?'<p class="home-muted">Ganador: '+e(winner)+'</p>':'')+'<div class="home-actions">'+(m.done?link(route(m),"Ficha técnica",true)+link(route(m,true),"Ver repetición",true):link(focus(m),"Ver en el cuadro",true))+'</div></article>';
  }
  function registration(s) {
    let actions="",body="";
    if(!s.registrationOpen){body="Las inscripciones están cerradas mientras se disputa esta edición.";actions=link(go("cuadro"),"Seguir el torneo",true)+(s.user?.admin?link(go("admin"),"Administración",true):"");}
    else if(!s.user){body="Creá tu cuenta, registrá el club y esperá la aprobación del administrador.";actions=link(go("login"),"Registrar equipo")+link(go("registro"),"Crear cuenta",true)+link(go("login"),"Iniciar sesión",true);}
    else if(s.user.admin){body="Gestioná los clubes inscritos y prepará la próxima edición.";actions=link(go("admin"),"Gestionar equipos")+link(go("crear"),"Crear torneo",true);}
    else {body="Inscribí tu equipo y consultá el estado de aprobación.";actions=link(go("equipos"),"Registrar equipo");}
    const owned=s.user&&s.ownedTeams.length?'<div class="home-owned">'+s.ownedTeams.map(t=>'<span>'+e(t.name)+' · '+e(({APROBADO:"Aprobado",PENDIENTE:"Pendiente",RECHAZADO:"Rechazado"})[t.status]||t.status)+'</span>').join("")+'</div>':"";
    return '<div class="home-registration"><div>'+label("Participación",s.registrationOpen?(s.tournament?"Próxima edición":"Inscribí tu equipo"):"Inscripciones cerradas",body)+owned+'</div><div class="home-actions">'+actions+'</div></div>';
  }
  function directory(s) {
    if(!s.approvedTeams.length)return "";
    return label("Clubes habilitados","Conocé los equipos")+'<div class="home-clubs">'+s.approvedTeams.slice(0,12).map(t=>'<article>'+team(t.name,t.shield)+'</article>').join("")+'</div><div class="home-actions">'+link(go("equipos"),"Consultar directorio completo",true)+'</div>';
  }
  function finalPanel(s) {
    if(!s.final||!["READY","DONE"].includes(s.finalState))return "";
    const m=s.final, winner=s.champion, runner=s.runnerUp;
    return label("El título",s.finalState==="DONE"?"Resultado de la gran final":"La gran final",s.finalState==="READY"?"Los dos finalistas están definidos.":"")+(winner&&runner?'<div class="home-champion">'+crest(winner.name,winner.shield)+'<div><p class="home-kicker">Campeón</p><h3>'+e(winner.name)+'</h3><p>Subcampeón: '+e(runner.name)+'</p>'+(playedDate(s.tournament.completedAt)?'<small>Conclusión registrada: '+e(playedDate(s.tournament.completedAt))+'</small>':'')+'</div></div>':"")+card(m,s);
  }
  function leaders(s) {
    if(!s.scorers.length)return "";
    return label("Estadísticas simuladas","Goleadores")+'<div class="home-leaders">'+[...s.scorers].sort((a,b)=>b.goals-a.goals).filter((x,i)=>i<8||s.topScorers.includes(x)).map(x=>'<div><strong>'+e(x.player)+'</strong><span>'+e(x.team)+'</span><b>'+n(x.goals)+' goles</b></div>').join("")+'</div>';
  }
  function rankings(s) {
    if(!s.finalized||!s.rankings.length)return "";
    const status=x=>x.status==="CHAMPION"?"Campeón":x.status==="RUNNER_UP"?"Subcampeón":x.status==="ELIMINATED"?"Eliminado · "+round(x.eliminatedRound):"En competencia · "+round(x.roundReached);
    return label("Participantes","Desempeño por ronda")+'<div class="home-rankings">'+s.rankings.map(x=>'<article><div>'+team(x.team.name,x.team.shield)+'<small>'+e(status(x))+'</small></div><dl>'+[["PJ",x.played],["V",x.wins],["D",x.losses],["GF",x.gf],["GC",x.ga],["DG",x.difference]].map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+n(v)+'</dd></div>').join("")+'</dl></article>').join("")+'</div>';
  }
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
      '</section><section class="home-live-timeline" aria-labelledby="home-live-timeline-title"><h3 id="home-live-timeline-title">Cronología del partido</h3><p class="home-muted">Goles y sustituciones confirmados por el motor.</p><ol id="home-live-events" aria-label="Eventos del encuentro"></ol></section></div><div class="home-actions">'+link(focus(m),"Seguir en el cuadro completo")+'</div>';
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
    const events=l.events.filter(x=>["GOL","CAMBIO"].includes(x.type)&&["A","B"].includes(x.side));
    patchHTML("home-live-events",events.length?events.slice().reverse().map(x=>'<li class="home-event"><span class="home-event-minute">'+e(x.minute)+'′</span><span class="home-event-icon" aria-hidden="true">'+icon(x.type==="GOL"?"sports_soccer":"sync")+'</span><div><strong>'+e(x.type==="GOL"?"Gol":"Sustitución")+' · '+e(x.side==="A"?m.aName:m.bName)+'</strong><span>'+e(x.player||"Jugador no indicado")+(x.type==="CAMBIO"&&x.outgoing?" entra · Sale "+e(x.outgoing):"")+'</span></div></li>').join(""):'<li class="home-muted">Aún no hay goles ni sustituciones.</li>');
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
      '<div class="home-break-grid">'+(last?'<div><h3>Último resultado</h3>'+card(last,s)+'</div>':"")+'<div><h3>Próximo encuentro</h3>'+card(b.next,s)+'</div></div>';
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
    if(id!==tournamentId){tournamentId=id;if(filter)filter.value="all";cache.delete("result-list-order");}
    if(filter&&!filterBound){filter.addEventListener("change",results);filterBound=true;}
    section("hero",hero(s));
    section("overview",overview(s));
    section("registration",registration(s));
    section("directory",!s.tournament?directory(s):"");
    section("how-it-works",!s.tournament?label("Cómo funciona","De tu inscripción al campeonato")+'<div class="home-steps"><article><b>01</b><h3>Creá tu cuenta</h3><p>Accedé a tu perfil.</p></article><article><b>02</b><h3>Registrá tu club</h3><p>Esperá la aprobación.</p></article><article><b>03</b><h3>Participá</h3><p>El administrador selecciona 16 equipos por edición.</p></article></div>':"");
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
  window.ArenaHome={render,connection,unavailable,setRetry};
})();
