const fs=require("node:fs");
const path=require("node:path");
function pollingTest(runtime) {
  let nextId=0,now=0,queue=new Map(),requests=[],notices=[],handlers={},docHandlers={},max=0,inflight=0,draws=0,retry;
  class Ctrl{constructor(){const listeners=[];this.signal={aborted:false,addEventListener:(name,cb)=>listeners.push(cb)};this.abort=()=>{if(this.signal.aborted)return;this.signal.aborted=true;listeners.forEach(cb=>cb());};}}
  const win={ARENA_BASE:"",setTimeout(fn,ms){const id=++nextId;queue.set(id,{fn,at:now+ms});return id;},clearTimeout(id){queue.delete(id);},addEventListener(name,fn){handlers[name]=fn;},ArenaHome:{render(){draws++;},connection(v){notices.push(v);},setRetry(fn){retry=fn;}}};
  const doc={body:{dataset:{arenaPage:"home"}},visibilityState:"visible",querySelector:()=>null,querySelectorAll:()=>[],addEventListener:(n,fn)=>{docHandlers[n]=fn;}};
  const nav={onLine:true},log={warn(){},error(){}};
  const fetch=(_url,opts)=>new Promise((resolve,reject)=>{inflight++;max=Math.max(max,inflight);let done=false;
    const finish=fn=>{if(done)return;done=true;inflight--;fn();};
    const request={resolve:data=>finish(()=>resolve({ok:true,json:async()=>data})),fail:()=>finish(()=>reject(Error("red"))),signal:opts.signal};
    opts.signal.addEventListener("abort",()=>request.fail());requests.push(request);
  });
  const split=runtime.lastIndexOf('  if (document.readyState === "loading")');if(split<0)throw Error("test extraction");
  new Function("window","document","navigator","fetch","AbortController","console","NodeFilter",runtime.slice(0,split)+"window.__start=startLivePolling;})();")(win,doc,nav,fetch,Ctrl,log,{SHOW_TEXT:4});
  const flush=async()=>{for(let i=0;i<12;i++)await Promise.resolve();};
  async function advance(ms){const end=now+ms;while(true){const item=[...queue].filter(([,v])=>v.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!item)break;queue.delete(item[0]);now=item[1].at;item[1].fn();await flush();}now=end;await flush();}
  let checks=0;const assert=(ok,msg)=>{checks++;if(!ok)throw Error(msg);};
  const data={ok:true,tournament:null,matches:[],live:{phase:"PLAYING"}};
  return (async()=>{
    win.__start();win.__start();await advance(0);assert(requests.length===1,"one request");
    retry();retry();await advance(1000);assert(requests.length===1&&max===1,"retry while pending");
    requests[0].resolve(data);await flush();await advance(0);assert(draws===1&&requests.length===2,"coalesced retry");
    await advance(10000);assert(requests[1].signal.aborted&&notices.length===1,"deadline cancels pending request");
    await advance(2999);assert(requests.length===2,"backoff");await advance(1);assert(requests.length===3,"retry after backoff");
    doc.visibilityState="hidden";docHandlers.visibilitychange();await flush();await advance(20000);assert(requests.length===3&&requests[2].signal.aborted,"hidden pause");
    doc.visibilityState="visible";docHandlers.visibilitychange();await advance(0);assert(requests.length===4,"visible immediate");
    nav.onLine=false;handlers.offline();await flush();await advance(20000);assert(requests.length===4&&requests[3].signal.aborted,"offline pause");
    nav.onLine=true;handlers.online();await advance(0);assert(requests.length===5,"online immediate");
    requests[4].resolve(data);await flush();await advance(1499);assert(requests.length===5,"normal live interval");await advance(1);assert(requests.length===6&&draws===2,"next tick");
    handlers.pagehide();await flush();await advance(30000);assert(requests.length===6&&requests[5].signal.aborted&&max===1,"dispose and no overlap");
    handlers.pageshow({persisted:true});await advance(0);assert(requests.length===7,"bfcache restore");handlers.pagehide();await flush();
    return checks;
  })();
}
pollingTest(fs.readFileSync(path.join(__dirname,"../web/js/stitch-runtime.js"),"utf8")).then(n=>console.log("OK: "+n+" comprobaciones de polling")).catch(e=>{console.error(e);process.exitCode=1;});
