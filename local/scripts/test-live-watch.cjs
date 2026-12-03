// Pure live snapshot contract: no future events or foreign matches.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
function testLive(source){
  const w={addEventListener(){}},doc={addEventListener(){}};
  new Function("window","document",source)(w,doc);
  const {snapshot,metrics}=w.ArenaLiveWatch;
  const m={id:7,tournamentId:3,live:true,done:false,aName:"Águilas",bName:"Ñandú"};
  const events=[{type:"GOL",minute:8,side:"A",player:"Jugador #9"},{type:"AMARILLA",minute:12,side:"B",player:"Jugador #4"},{type:"ROJA",minute:56,side:"B",player:"Jugador #5"},{type:"GOL",minute:80,side:"A",player:"Jugador #7"}];
  const data={tournament:{id:3},matches:[m],live:{tournamentId:3,mode:"LIVE",phase:"PLAYING",matchId:7,minute:12,remainingSeconds:52,scoreA:1,scoreB:0,disciplineRecorded:true,events,first:{possessionA:60,possessionB:40,shotsA:3,shotsB:1},second:{shotsA:0,shotsB:0}}};
  let n=0;const check=(v,msg)=>{n++;if(!v)throw Error(msg);};
  let s=snapshot(data,7);
  check(s.minute===12&&s.scoreA===1&&s.scoreB===0,"authoritative score");
  check(s.events.length===2&&s.events.every(e=>e.minute<=12),"no future events");
  check(metrics(s).find(x=>x[0]==="Amarillas")[2]===1,"yellow revealed");
  check(metrics(s).find(x=>x[0]==="Rojas")[2]===0,"future red hidden");
  check(metrics(s).find(x=>x[0]==="Posesión")[1]===60,"first half possession");
  check(metrics(s).find(x=>x[0]==="Tiros")[1]===3,"partial stats");
  check(snapshot(data,8)===null,"wrong id");
  check(snapshot({...data,live:{...data.live,tournamentId:5}},7)===null,"foreign tournament");
  check(snapshot({...data,live:{...data.live,phase:"BREAK"}},7)===null,"break is not playing");
  check(snapshot({...data,matches:[{...m,live:false}]},7)===null,"not playing");
  s=snapshot({...data,live:{...data.live,minute:0}},7);
  check(metrics(s)[0][1]===null&&s.events.length===0,"minute zero no invented possession");
  s=snapshot({...data,live:{...data.live,minute:56,second:{possessionA:40,possessionB:60}}},7);
  check(s.events.length===3&&metrics(s).find(x=>x[0]==="Rojas")[2]===1,"red revealed");
  check(metrics(s)[0][1]===56,"weighted possession");
  s=snapshot({...data,matches:[{...m,done:true,live:false,scoreA:2,scoreB:0,report:{events,total:{shotsA:7,shotsB:3},disciplineRecorded:true}}],live:{phase:"BREAK",remainingSeconds:15}},7);
  check(s.done&&s.minute===90&&s.scoreA===2&&s.events.length===4,"final snapshot");
  check(s.breakSeconds===15,"break seconds");
  check(metrics(s).find(x=>x[0]==="Tiros")[1]===7,"final stats");
  check(snapshot({...data,matches:[{...m,tournamentId:9}]},7)===null,"foreign match");
  return n;
}
console.log("OK: "+testLive(fs.readFileSync(path.join(__dirname,"../web/js/arena-live-watch.js"),"utf8"))+" comprobaciones del visor en directo.");
