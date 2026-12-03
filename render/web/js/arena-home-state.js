/* Pure home presentation model; no DOM, timers or simulated results. */
(function(root){
"use strict";
// Only server-reported partial stats; missing values are unknown, never invented.
function liveMetrics(live,minute) {
  const first=live.first, second=live.second, a=Math.min(45,minute), b=Math.max(0,minute-45);
  const num=v=>Number.isFinite(v)&&v>=0?v:null;
  const sum=k=>{
    const x=num(first?.[k]), y=num(second?.[k]);
    if(x==null|| (b>0&&y==null))return null;
    return x+(b>0?y:0);
  };
  const possession=side=>{
    const x=num(first?.["possession"+side]), y=num(second?.["possession"+side]);
    if(!minute||x==null||x>100||(b>0&&(y==null||y>100)))return null;
    return Math.round((x*a+(b>0?y*b:0))/minute);
  };
  return [
    {key:"possession",label:"Posesión",a:possession("A"),b:possession("B"),percent:true},
    ...[["passes","Pases"],["shots","Tiros"],["on","Tiros al arco"],["dangerous","Ataques peligrosos"],["corners","Córners"],["fouls","Faltas"],["yellow","Amarillas"],["red","Rojas"]].map(([key,label])=>({key,label,a:sum(key+"A"),b:sum(key+"B")}))
  ];
}
// Aggregates only persisted final reports. Coverage is explicit per metric.
function summarizeReports(matches,teamId=null) {
  const valid=v=>Number.isInteger(v)&&v>=0;
  const fields=["passes","shots","on","dangerous","corners","fouls","yellow","red"];
  const aggregate=Object.fromEntries(fields.map(k=>[k,{value:0,covered:0}]));
  let reports=0,reconstructed=0,possessionSum=0,possessionCovered=0,accuracyShots=0,accuracyOn=0,accuracyCovered=0;
  for(const m of matches){
    const total=m.report?.total;if(!total)continue;
    reports++;if(m.report.mode==="RECONSTRUIDA")reconstructed++;
    const sides=teamId==null?["A","B"]:[String(m.aId)===String(teamId)?"A":"B"];
    for(const k of fields){
      const values=sides.map(side=>total[k+side]);
      if(values.every(valid)){aggregate[k].value+=values.reduce((a,b)=>a+b,0);aggregate[k].covered++;}
    }
    const shotValues=sides.map(side=>total["shots"+side]),onValues=sides.map(side=>total["on"+side]);
    if(shotValues.every(valid)&&onValues.every((v,i)=>valid(v)&&v<=shotValues[i])){
      accuracyShots+=shotValues.reduce((a,b)=>a+b,0);accuracyOn+=onValues.reduce((a,b)=>a+b,0);accuracyCovered++;
    }
    if(teamId!=null){const p=total["possession"+sides[0]];if(valid(p)&&p<=100){possessionSum+=p;possessionCovered++;}}
  }
  const stats=Object.fromEntries(fields.map(k=>[k,aggregate[k].covered?aggregate[k].value:null]));
  return {...stats,coverage:Object.fromEntries(fields.map(k=>[k,aggregate[k].covered])),reports,reconstructed,expected:matches.length,
    accuracy:accuracyCovered&&accuracyShots?100*accuracyOn/accuracyShots:null,accuracyCovered,
    possession:possessionCovered?possessionSum/possessionCovered:null,possessionCovered};
}
function deriveHomeState(data) {
  if (!data || data.ok === false) throw new Error("Snapshot no disponible");
  const t=data.tournament||null, teams=Array.isArray(data.teams)?data.teams:[], raw=Array.isArray(data.matches)?data.matches:[];
  const validMode=v=>["MANUAL","INSTANT","LIVE"].includes(v)?v:"UNKNOWN";
  const positiveInt=v=>Number.isInteger(v)&&v>=0;
  const idEq=(a,b)=>a!=null&&b!=null&&String(a)===String(b);
  const matches=t?raw.filter(m=>m.tournamentId==null||idEq(m.tournamentId,t.id)):[];
  const done=matches.filter(m=>m.done===true), finished=t?.status==="FINALIZADO";
  const active=!!t&&!finished;
  const participants=t?teams.filter(x=>x.participant===true):[];
  const ready=matches.filter(m=>!m.done&&m.aId!=null&&m.bId!=null).sort((a,b)=>a.round-b.round||a.position-b.position);
  const live=data.live||{};
  const sameRun=active&&idEq(live.tournamentId,t.id);
  const current=sameRun&&live.phase==="PLAYING"?ready.find(m=>idEq(m.id,live.matchId))||null:null;
  const next=sameRun&&live.phase==="BREAK"?ready.find(m=>idEq(m.id,live.nextMatchId))||null:null;
  const state=!t?"EMPTY":finished?"FINISHED":current?"LIVE_PLAYING":next?"LIVE_BREAK":done.length?"ACTIVE_PARTIAL":"ACTIVE_PENDING";
  const final=matches.find(m=>m.round===4)||null;
  const finalState=!final?"UNDEFINED":final.done?"DONE":idEq(final.id,current?.id)?"PLAYING":final.aId!=null&&final.bId!=null?"READY":"UNDEFINED";
  const finalScores=done.filter(m=>positiveInt(m.scoreA)&&positiveInt(m.scoreB));
  const finalizedGoals=finalScores.reduce((sum,m)=>sum+m.scoreA+m.scoreB,0);
  const liveGoals=current&&positiveInt(live.scoreA)&&positiveInt(live.scoreB)?live.scoreA+live.scoreB:0;
  const sources=[...new Set(done.map(m=>["MANUAL","INDIVIDUAL","INSTANT","LIVE"].includes(m.resultSource)?m.resultSource:"UNKNOWN"))];
  const completionMode=!finished||!done.length||done.length!==matches.length||sources.includes("UNKNOWN")?"UNKNOWN":sources.length>1?"MIXED":sources[0];
  const winnerId=finished&&finalState==="DONE"&&idEq(final.winnerId,t?.championId)&&positiveInt(final.scoreA)&&positiveInt(final.scoreB)&&final.scoreA!==final.scoreB&&idEq(final.winnerId,final.scoreA>final.scoreB?final.aId:final.bId)?final.winnerId:null;
  const runnerId=winnerId==null?null:idEq(winnerId,final.aId)?final.bId:final.aId;
  const table=participants.map(team=>{
    const played=finalScores.filter(m=>idEq(m.aId,team.id)||idEq(m.bId,team.id));
    let wins=0,gf=0,ga=0,eliminatedRound=null;
    for(const m of played){const a=idEq(m.aId,team.id);gf+=a?m.scoreA:m.scoreB;ga+=a?m.scoreB:m.scoreA;if(idEq(m.winnerId,team.id))wins++;else if(m.winnerId!=null)eliminatedRound=m.round;}
    const teamMatches=matches.filter(m=>idEq(m.aId,team.id)||idEq(m.bId,team.id));
    const roundReached=teamMatches.reduce((n,m)=>Math.max(n,m.round||0),1);
    const status=idEq(team.id,winnerId)?"CHAMPION":idEq(team.id,runnerId)?"RUNNER_UP":eliminatedRound!=null?"ELIMINATED":"COMPETING";
    return {team,stats:summarizeReports(played,team.id),played:played.length,wins,losses:played.filter(m=>m.winnerId!=null&&!idEq(m.winnerId,team.id)).length,gf,ga,difference:gf-ga,roundReached,eliminatedRound,status};
  }).sort((a,b)=>({CHAMPION:0,RUNNER_UP:1,COMPETING:2,ELIMINATED:3}[a.status]-{CHAMPION:0,RUNNER_UP:1,COMPETING:2,ELIMINATED:3}[b.status])||b.roundReached-a.roundReached||b.wins-a.wins||b.difference-a.difference||a.team.name.localeCompare(b.team.name));
  const results=[...done].sort((a,b)=>(Date.parse(b.playedAt||"")||0)-(Date.parse(a.playedAt||"")||0)||b.round-a.round||b.position-a.position);
  const scorers=t&&Array.isArray(data.scorers)?data.scorers.filter(s=>positiveInt(s.goals)&&s.goals>0):[];
  const maxGoals=scorers.reduce((n,s)=>Math.max(n,s.goals),0);
  const rounds=[1,2,3,4].map(round=>{
    const all=matches.filter(m=>m.round===round), completed=all.filter(m=>m.done), scores=completed.filter(m=>positiveInt(m.scoreA)&&positiveInt(m.scoreB));
    return {round,total:all.length,completed:completed.length,goals:scores.length===completed.length&&completed.length?scores.reduce((n,m)=>n+m.scoreA+m.scoreB,0):null};
  });
  const summary=summarizeReports(done);
  const maxTeamGoals=table.reduce((n,x)=>Math.max(n,x.gf),0);
  const bestAttacks=done.length&&finalScores.length===done.length&&maxTeamGoals>0?table.filter(x=>x.gf===maxTeamGoals):[];
  const winnerStats=table.find(x=>idEq(x.team.id,winnerId))||null;
  const runnerStats=table.find(x=>idEq(x.team.id,runnerId))||null;
  const finalReport=finalState==="DONE"&&final?.report?.total?final.report:null;
  const minute=Math.max(0,Math.min(90,Number(live.minute)||0));
  const liveMatch=current?{match:current,minute,scoreA:positiveInt(live.scoreA)?live.scoreA:null,scoreB:positiveInt(live.scoreB)?live.scoreB:null,
    remainingSeconds:positiveInt(live.remainingSeconds)?live.remainingSeconds:null,
    first:live.first||null,second:live.second||null,metrics:liveMetrics(live,minute),
    events:(Array.isArray(live.events)?live.events:[]).filter(e=>positiveInt(e.minute)&&e.minute<=minute).sort((a,b)=>a.minute-b.minute)}:null;
  const registrationOpen=!active&&data.registrationOpen!==false;
  return {state,tournament:t,discipline:t&&data.discipline?data.discipline:null,summary,rounds,bestAttacks,winnerStats,runnerStats,finalReport,creationMode:validMode(t?.creationMode),completionMode,executionMode:current||next?"LIVE":active?"NORMAL":null,participants,participantCount:participants.length,registeredCount:teams.length,approvedCount:teams.filter(x=>x.status==="APROBADO").length,approvedTeams:teams.filter(x=>x.status==="APROBADO"),matches,finalized:done.length,totalMatches:matches.length,progress:matches.length?Math.round(done.length*100/matches.length):0,pending:matches.length-done.length,round:active?(current?.round||next?.round||matches.filter(m=>!m.done).sort((a,b)=>a.round-b.round)[0]?.round||null):null,finalizedGoals,liveGoals,totalGoals:finalizedGoals+liveGoals,averageGoals:done.length&&finalScores.length===done.length?finalizedGoals/done.length:null,totalFouls:t&&positiveInt(data.totalFouls)?data.totalFouls:null,liveMatch,breakInfo:next?{next,remainingSeconds:positiveInt(live.remainingSeconds)?live.remainingSeconds:null,breakSeconds:positiveInt(live.breakSeconds)&&live.breakSeconds>0?live.breakSeconds:null}:null,upcoming:ready.filter(m=>!idEq(m.id,current?.id)),results,lastResult:results[0]||null,final,finalState,champion:participants.find(x=>idEq(x.id,winnerId))||null,runnerUp:participants.find(x=>idEq(x.id,runnerId))||null,rankings:table,scorers,topScorers:scorers.filter(s=>s.goals===maxGoals),registrationOpen,user:data.user||null,ownedTeams:teams.filter(x=>x.ownedByUser===true)};
}
const api={deriveHomeState};
if(typeof module==="object"&&module.exports)module.exports=api;else root.ArenaHomeState=api;
})(typeof globalThis!=="undefined"?globalThis:this);
