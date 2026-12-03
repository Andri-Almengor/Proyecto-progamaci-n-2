const fs=require("node:fs");
const path=require("node:path");
function startupTest(runtime){
  const classes=()=>{const v=new Set();return {add:x=>v.add(x),remove:x=>v.delete(x),contains:x=>v.has(x),toggle:(x,on)=>on?v.add(x):v.delete(x)};};
  const el=()=>({classList:classes(),style:{},attrs:{},matches:()=>true,setAttribute(k,v){this.attrs[k]=v;},remove(){this.removed=true;}});
  const sections=[el(),el()],buttons=[el(),el()];buttons[0].dataset={arenaTheme:"light"};buttons[1].dataset={arenaTheme:"dark"};
  const main=el(),skeleton=el(),body=el(),html=el();body.dataset={arenaPage:"home"};body.classList.add("arena-loading");
  let saved="dark";
  const doc={body,documentElement:html,querySelector:q=>q==="#arena-home-main"?main:q==="#arena-skeleton"?skeleton:null,querySelectorAll:q=>q==='[data-arena-theme]'?buttons:q.includes("section")?sections:[]};
  const win={matchMedia:()=>({matches:true}),setTimeout:fn=>fn()};
  const storage={getItem:()=>saved,setItem:(_,v)=>{saved=v;}};
  const split=runtime.lastIndexOf('  if (document.readyState === "loading")');
  new Function("window","document","localStorage",runtime.slice(0,split)+"window.__test={initializeTheme,reveal};})();")(win,doc,storage);
  let n=0;const check=(v,msg)=>{n++;if(!v)throw Error(msg);};
  win.__test.initializeTheme();
  check(html.classList.contains("dark"),"saved theme");
  check(buttons[1].attrs["aria-pressed"]==="true"&&buttons[0].attrs["aria-pressed"]==="false","both theme controls");
  buttons[0].onclick();
  check(saved==="light"&&html.classList.contains("light"),"theme click");
  win.__test.reveal();
  check(sections.every(s=>s.classList.contains("arena-stagger")),"all sections animated");
  check(body.classList.contains("arena-ready")&&!body.classList.contains("arena-loading"),"body ready");
  check(main.attrs["aria-busy"]==="false"&&skeleton.attrs["aria-busy"]==="false"&&skeleton.removed,"skeleton detached");
  return n;
}
console.log("OK: "+startupTest(fs.readFileSync(path.join(__dirname,"../web/js/stitch-runtime.js"),"utf8"))+" comprobaciones de carga inicial");
