/* Live spectator: uses the existing tactical replay, never predicts events. */
(() => {
  "use strict";
  const base=window.ARENA_BASE||"";
  const $=id=>document.getElementById(id);
  const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const equal=(a,b)=>a!=null&&b!=null&&String(a)===String(b);
  const finite=v=>typeof v==="number"&&Number.isFinite(v)&&v>=0;
  const value=v=>finite(v)?v:null;
  const names={GOL:"Gol",CAMBIO:"Sustitución",AMARILLA:"Tarjeta amarilla",ROJA:"Tarjeta roja"};
  const route=(id,mode)=>base+"/app?view=partido&id="+encodeURIComponent(String(id))+(mode?"&"+mode+"=1":"");
  const bracket=base+"/app?view=cuadro";
  function revealed(events,minute){
    return (Array.isArray(events)?events:[]).filter(e=>e&&Object.prototype.hasOwnProperty.call(names,e.type)&&["A","B"].includes(e.side)&&finite(e.minute)&&e.minute<=minute&&e.minute<=90).slice().sort((a,b)=>a.minute-b.minute);
  }
  function snapshot(data,id){
    const t=data?.tournament,m=(data?.matches||[]).find(x=>equal(x.id,id));
    if(!t||!m||(m.tournamentId!=null&&!equal(m.tournamentId,t.id)))return null;
    const l=data.live||{};
    const next=l.phase==="PLAYING"&&!equal(l.matchId,id)&&(data.matches||[]).find(x=>equal(x.id,l.matchId)&&x.live&&!x.done);
    if(m.done)return {m,done:true,minute:90,scoreA:value(m.scoreA),scoreB:value(m.scoreB),events:revealed(m.report?.events,90),total:m.report?.total||null,discipline:m.report?.disciplineRecorded===true,next:next||null,breakSeconds:l.phase==="BREAK"?value(l.remainingSeconds):null};
    if(!m.live||l.mode!=="LIVE"||l.phase!=="PLAYING"||!equal(l.matchId,id)||(l.tournamentId!=null&&!equal(l.tournamentId,t.id))||!finite(l.minute)||l.minute>90)return null;
    const minute=Math.floor(l.minute);
    return {m,done:false,minute,scoreA:value(l.scoreA),scoreB:value(l.scoreB),events:revealed(l.events,minute),first:l.first||null,second:l.second||null,remaining:value(l.remainingSeconds),discipline:l.disciplineRecorded===true};
  }
  function metrics(s){
    function sum(key){
      if(s.done)return value(s.total?.[key]);
      const a=value(s.first?.[key]),b=value(s.second?.[key]);
      return a==null&&b==null?null:(a||0)+(b||0);
    }
    function possession(side){
      if(s.done)return value(s.total?.["possession"+side]);
      const a=Math.min(s.minute,45),b=Math.max(0,s.minute-45),x=value(s.first?.["possession"+side]),y=value(s.second?.["possession"+side]);
      return !s.minute||(a&&x==null)||(b&&y==null)?null:Math.round(((x||0)*a+(y||0)*b)/s.minute);
    }
    const rows=[["Posesión",possession("A"),possession("B"),"%"],...[
      ["Pases","passes"],["Tiros","shots"],["Tiros al arco","on"],["Ataques peligrosos","dangerous"],["Córners","corners"],["Faltas","fouls"]
    ].map(([label,key])=>[label,sum(key+"A"),sum(key+"B"),""])];
    if(s.discipline)for(const [label,key] of [["Amarillas","AMARILLA"],["Rojas","ROJA"]])rows.push([label,s.events.filter(e=>e.type===key&&e.side==="A").length,s.events.filter(e=>e.type===key&&e.side==="B").length,""]);
    return rows;
  }
  let current=null;
  const write=(id,text)=>{const el=$(id);if(el&&el.textContent!==String(text))el.textContent=String(text);};
  const markup=(id,html)=>{const el=$(id);if(el&&el.dataset.rendered!==html){el.innerHTML=html;el.dataset.rendered=html;}};
  function stop(){if(current?.frame!=null)window.cancelAnimationFrame?.(current.frame);if(current)current.frame=null;}
  function visual(s){
    stop();const c=current;if(!c)return;
    c.pitch.setEvents(s.events);
    const target=s.minute,from=c.visualMinute??target;
    if(s.done||window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches||target<=from||!window.requestAnimationFrame||document.visibilityState==="hidden"){
      c.visualMinute=target;c.pitch.update(target,1);return;
    }
    // Only interpolate over confirmed minutes. No local extrapolation.
    let began=null;const duration=Math.min(900,Math.max(200,(target-from)*230));
    function animate(ts){
      if(current!==c||c.disconnected||document.visibilityState==="hidden"){c.frame=null;return;}
      if(began===null)began=ts;
      const progress=Math.min(1,Math.max(0,(ts-began)/duration));
      c.visualMinute=from+(target-from)*progress;c.pitch.update(c.visualMinute,1);
      c.frame=progress<1?window.requestAnimationFrame(animate):null;
    }
    c.frame=window.requestAnimationFrame(animate);
  }
  function render(data){
    if(!current)return false;
    const s=snapshot(data,current.id);
    if(!s){disconnect("El encuentro ya no está disponible. Se conserva el último marcador confirmado.");return false;}
    if(current.last&&((current.last.done&&!s.done)||(!s.done&&s.minute<current.last.minute)))return false;
    current.disconnected=false;
    write("live-watch-connection",s.done?"Resultado definitivo":"Conexión activa · reloj del servidor");
    write("live-watch-status",s.done?"FINALIZADO":"● EN VIVO");$("live-watch-status").dataset.finished=String(s.done);
    write("live-watch-minute",s.minute+"′");
    write("live-watch-period",s.done?"Final del partido":s.minute<=45?"Primer tiempo":"Segundo tiempo");
    write("live-watch-score-a",s.scoreA??"—");write("live-watch-score-b",s.scoreB??"—");
    write("live-watch-remaining",s.done?"90 minutos simulados":s.remaining==null?"":s.remaining+" segundos reales restantes");
    $("live-watch-progress").value=s.minute;
    markup("live-watch-stats",metrics(s).map(([name,a,b,suffix])=>{
      const total=a!=null&&b!=null?a+b:0;
      return '<div class="live-watch-stat"><div><b>'+esc(a==null?"—":a+suffix)+'</b><span>'+esc(name)+'</span><b>'+esc(b==null?"—":b+suffix)+'</b></div><div class="live-watch-bar" aria-hidden="true"><i style="width:'+(total?100*a/total:0)+'%"></i><i style="width:'+(total?100*b/total:0)+'%"></i></div></div>';
    }).join(""));
    write("live-watch-event-count",s.events.length+" eventos");
    markup("live-watch-events",s.events.length?s.events.slice().reverse().map(e=>'<li data-live-event-minute="'+esc(e.minute)+'"><span class="live-watch-event-minute">'+esc(e.minute)+'′</span><span class="live-watch-event-symbol" data-event="'+esc(e.type)+'" aria-hidden="true">'+(e.type==="GOL"?"⚽":e.type==="CAMBIO"?"↔":"")+'</span><div><strong>'+esc(names[e.type])+' · '+esc(e.side==="A"?s.m.aName:s.m.bName)+'</strong><small>'+esc(e.player)+(e.type==="CAMBIO"&&e.outgoing?' · Sale '+esc(e.outgoing):"")+'</small></div></li>').join(""):'<li class="live-watch-empty">Todavía no hay eventos registrados.</li>');
    const latest=s.events.at(-1);
    write("live-watch-latest",latest?latest.minute+"′ · "+names[latest.type]+" · "+(latest.side==="A"?s.m.aName:s.m.bName)+" · "+latest.player:"El partido está en desarrollo.");
    markup("live-watch-completed-actions",s.done?'<a class="live-watch-button live-watch-primary" href="'+esc(route(s.m.id,"play"))+'">Reproducir simulación (Replay 2D)</a><a class="live-watch-button" href="'+esc(route(s.m.id))+'">Ver ficha técnica</a>'+(s.next?'<a class="live-watch-button live-watch-primary" href="'+esc(route(s.next.id,"live"))+'">Ver siguiente partido en vivo</a>':""):'');
    write("live-watch-next",s.done?(s.next?"Ya se disputa otro encuentro.":s.breakSeconds!=null?"Siguiente encuentro en "+s.breakSeconds+" s.":"Encuentro concluido."):"");
    if(!current.last||current.last.minute!==s.minute||current.last.done!==s.done||JSON.stringify(current.last.events)!==JSON.stringify(s.events)||current.visualMinute!==s.minute&&current.frame==null)visual(s);
    current.last=s;return true;
  }
  function disconnect(message){
    if(!current)return;current.disconnected=true;stop();
    write("live-watch-connection",message||"Conexión interrumpida. Esperando actualización.");
  }
  function open(data,id){
    const s=snapshot(data,id),field=$("arena-pitch"),main=document.querySelector("main");
    if(!s||s.done||!field||!main||!window.ArenaPitch)return false;
    stop();field.remove();
    main.innerHTML='<div id="arena-live-watch" class="live-watch" aria-label="Transmisión del partido en vivo"><section class="live-watch-hero"><div class="live-watch-top"><div><p class="live-watch-kicker">BRACKETARENA · TRANSMISIÓN 2D</p><h1>'+esc(["","Octavos de final","Cuartos de final","Semifinales","Gran final"][s.m.round]||"Partido")+' · Encuentro '+esc(s.m.position)+'</h1><p>'+esc(data.tournament.name)+'</p></div><span id="live-watch-status" class="live-watch-status"></span></div><div class="live-watch-score"><strong>'+esc(s.m.aName)+'</strong><div><b id="live-watch-score-a">—</b><span>:</span><b id="live-watch-score-b">—</b></div><strong>'+esc(s.m.bName)+'</strong></div><div class="live-watch-clock"><strong id="live-watch-minute">—</strong><span id="live-watch-period"></span><span id="live-watch-remaining"></span></div><progress id="live-watch-progress" max="90" value="0" aria-label="Minuto confirmado de 90"></progress><p id="live-watch-connection" role="status"></p></section><div class="live-watch-content"><section class="live-watch-field-section"><div class="live-watch-heading"><div><p class="live-watch-kicker">TRANSMISIÓN DEL ENCUENTRO</p><h2>Partido en vivo · 2D</h2></div><span>Sin adelantos</span></div><div id="live-watch-field"></div><p id="live-watch-latest" class="live-watch-latest"></p><p class="live-watch-note">Movimiento táctico ilustrativo del mismo motor de Replay 2D. El marcador y la cronología son los confirmados por el servidor.</p></section><section class="live-watch-chronology"><div class="live-watch-heading"><div><p class="live-watch-kicker">MINUTO A MINUTO</p><h2>Cronología</h2></div><span id="live-watch-event-count"></span></div><ol id="live-watch-events"></ol></section><section class="live-watch-statistics"><p class="live-watch-kicker">RENDIMIENTO DEL ENCUENTRO</p><h2>Estadísticas del partido</h2><div class="live-watch-stat-teams"><b>'+esc(s.m.aName)+'</b><b>'+esc(s.m.bName)+'</b></div><div id="live-watch-stats"></div></section><section class="live-watch-actions"><div id="live-watch-completed-actions"></div><p id="live-watch-next"></p><a class="live-watch-button" href="'+esc(bracket+'&focusMatch='+encodeURIComponent(id))+'">Volver al cuadro</a><a class="live-watch-button" href="'+esc(base+'/app?view=inicio')+'">Volver a Inicio</a></section></div></div>';
    $("live-watch-field").appendChild(field);
    const heatmap=$("toggle-heatmap");
    if(heatmap)heatmap.onclick=()=>{const overlay=$("heatmap-overlay");if(overlay){overlay.hidden=!overlay.hidden;heatmap.textContent="Zonas de calor: "+(overlay.hidden?"OFF":"ON");}};
    current={id:String(id),pitch:window.ArenaPitch.create(field,{id:s.m.id,home:s.m.aName,away:s.m.bName,events:s.events}),frame:null,visualMinute:s.minute,last:null,disconnected:false};
    render(data);window.ArenaIcons?.refresh?.();return true;
  }
  window.ArenaLiveWatch={open,render,disconnect,active:()=>!!current,snapshot,metrics};
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")stop();});
  window.addEventListener("pagehide",stop);
})();
