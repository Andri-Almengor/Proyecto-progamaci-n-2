const {deriveHomeState}=require("../web/js/arena-home-state.js");
const assert=require("node:assert/strict");
function runTests(derive,assert) {
 const teams=[{id:1,name:"Saprissa Ñ",status:"APROBADO",participant:true},{id:2,name:"Alajuelense",status:"APROBADO",participant:true},{id:3,name:"Otro",status:"APROBADO",participant:false}];
 const tournament={id:10,status:"ACTIVO",creationMode:"MANUAL"};
 const game={id:11,tournamentId:10,round:1,position:1,aId:1,bId:2,done:false,scoreA:null,scoreB:null};
 const final={...game,id:12,round:4,aId:null,bId:null};
 const base={ok:true,tournament,teams,matches:[game,final],live:{phase:"NONE"}};
 assert(derive({ok:true,tournament:null,teams}).state==="EMPTY","empty");
 const p=derive(base);assert(p.state==="ACTIVE_PENDING"&&p.participantCount===2&&p.approvedCount===3&&p.finalState==="UNDEFINED"&&p.averageGoals===null&&!p.registrationOpen,"manual pending");
 const done={...game,done:true,scoreA:3,scoreB:1,winnerId:1,resultSource:"MANUAL"};
 const partial={...base,matches:[done,{...final,aId:1,bId:2}]};
 const q=derive(partial);assert(q.state==="ACTIVE_PARTIAL"&&q.finalState==="READY"&&q.finalizedGoals===4&&q.averageGoals===4,"partial");
 const live={tournamentId:10,phase:"PLAYING",matchId:12,minute:30,scoreA:1,scoreB:0,remainingSeconds:40,first:{possessionA:60,possessionB:40,passesA:12,passesB:8},second:{possessionA:25,possessionB:75,passesA:99,passesB:99},events:[{minute:20},{minute:50}]};
 const playing=derive({...partial,live});assert(playing.state==="LIVE_PLAYING"&&playing.finalState==="PLAYING"&&playing.totalGoals===5&&playing.averageGoals===4&&playing.liveMatch.events.length===1,"live");
 assert(playing.liveMatch.remainingSeconds===40&&playing.liveMatch.metrics[0].a===60&&playing.liveMatch.metrics[1].a===12,"first half excludes second half");
 const late=derive({...partial,live:{...live,minute:60,second:{possessionA:40,possessionB:60,passesA:4,passesB:5}}});
 assert(late.liveMatch.metrics[0].a===55&&late.liveMatch.metrics[0].b===45&&late.liveMatch.metrics[1].a===16,"weighted possession and cumulative passes");
 const missing=derive({...partial,live:{...live,minute:0,first:null,second:null}});
 assert(missing.liveMatch.metrics.every(m=>m.a===null&&m.b===null),"missing stats unknown");
 assert(derive({...partial,live:{...live,tournamentId:99}}).state==="ACTIVE_PARTIAL","stale live");
 const paused=derive({...partial,live:{tournamentId:10,phase:"BREAK",nextMatchId:12,remainingSeconds:15}});assert(paused.state==="LIVE_BREAK"&&paused.breakInfo.remainingSeconds===15,"break");
 const finalDone={...final,aId:1,bId:2,done:true,scoreA:2,scoreB:1,winnerId:1,resultSource:"LIVE"};
 const completed={...partial,tournament:{...tournament,status:"FINALIZADO",championId:1},matches:[done,finalDone],live,scorers:[{goals:3},{goals:3},{goals:1}]};
 const f=derive(completed);assert(f.state==="FINISHED"&&f.finalState==="DONE"&&f.liveGoals===0&&f.totalGoals===7&&f.champion.id===1&&f.runnerUp.id===2&&f.completionMode==="MIXED"&&f.registrationOpen&&f.topScorers.length===2,"finished");
 assert(derive({...completed,tournament:{...completed.tournament,creationMode:"garbage"},matches:[{...done,resultSource:"UNKNOWN"},finalDone]}).completionMode==="UNKNOWN","historical");
 for(const mode of ["MANUAL","INSTANT","LIVE"]){const m=derive({...completed,tournament:{...completed.tournament,creationMode:mode},matches:[{...done,resultSource:mode},{...finalDone,resultSource:mode}]});assert(m.creationMode===mode&&m.completionMode===mode,"mode "+mode);}
 assert(derive({...partial,matches:[{...done,scoreB:null},final]}).averageGoals===null,"missing score");
 assert(derive({...base,live:{tournamentId:10,phase:"BREAK",nextMatchId:999,remainingSeconds:15}}).breakInfo===null,"invalid break");
 let error=false;try{derive({ok:false});}catch{error=true;}assert(error,"connection failure");
}
runTests(deriveHomeState,(ok,msg)=>assert.ok(ok,msg));
console.log("OK: modelo de estados de Inicio");
