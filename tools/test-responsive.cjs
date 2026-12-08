// Prueba real de navegador en el servidor de CI, nunca en producción.
// Requiere Playwright y las credenciales ficticias de la base de pruebas.
"use strict";
const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");

const base = process.env.ARENA_TEST_URL;
const email = process.env.ARENA_TEST_EMAIL;
const password = process.env.ARENA_TEST_PASSWORD;
const widths = [320, 390, 768, 1024, 1366];
if (!base || !email || !password) throw new Error("Faltan variables del servidor CI");
const origin = new URL(base).origin;
if (!["127.0.0.1", "localhost"].includes(new URL(base).hostname))
  throw new Error("La prueba solo se permite en el servidor de CI local");

(async () => {
  const browser = await chromium.launch({headless:true, executablePath:process.env.ARENA_CHROMIUM_PATH || undefined});
  try {
    const ctx = await browser.newContext({viewport:{width:390,height:844}, reducedMotion:"reduce"});
    // Simular una conexión sin acceso a fuentes/recursos de terceros.
    await ctx.route("**/*", route => {
      const url = route.request().url();
      return /^https?:/.test(url) && new URL(url).origin !== origin
        ? route.abort() : route.continue();
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("dialog", dialog => dialog.accept());
    async function ready(view) {
      await page.goto(base + "/app?view=" + view,{waitUntil:"domcontentloaded"});
      await page.locator("body.arena-ready").waitFor({timeout:25000});
      await page.locator("main").waitFor({state:"visible",timeout:8000});
      assert.deepEqual(errors, [], "Excepciones en carga inicial: " + view);
      await page.locator("#arena-skeleton").waitFor({state:"detached",timeout:8000});
      assert.equal(await page.getByText("NO SE PUDIERON CARGAR LOS DATOS DEL TORNEO",{exact:true}).count(),0,
        "Error de renderizado en " + view);
      assert.deepEqual(errors, [], "Excepciones JavaScript en " + view);
    }
    async function geometry(view,width) {
      const bad = await page.evaluate(() => {
        const visible = e => e.getClientRects().length && getComputedStyle(e).visibility !== "hidden";
        const selectors = [
          ".arena-header-top", ".arena-brand", ".arena-header-actions", ".arena-navbar",
          ".arena-nav-link", ".arena-page-heading", ".arena-create-wrap", ".arena-auth-wrap",
          ".arena-mobile-bracket", ".arena-mobile-match", ".arena-admin-tools",
          ".arena-admin-match", "#teams-registry-table", ".arena-team-card",
          ".arena-pitch-field", ".arena-playback-controls", ".arena-match-scoreboard", ".live-watch-score", ".live-watch-content", ".live-watch-chronology", ".live-watch-statistics",
          ".arena-home-hero", ".arena-home-trophy", ".arena-simple-footer", "#arena-home .home-section", "#arena-home .home-match", "#arena-home .home-button"
        ];
        const width = document.documentElement.clientWidth;
        return Array.from(document.querySelectorAll(selectors.join(","))).filter(visible)
          .map(e=>({name:e.id||String(e.className).split(" ")[0],
            left:e.getBoundingClientRect().left,right:e.getBoundingClientRect().right}))
          .filter(e=>e.left < -2 || e.right > width + 2);
      });
      assert.deepEqual(bad, [], "Componentes fuera de pantalla: " + view + " " + width + "px");
      const nav = await page.locator(".arena-nav-link").evaluateAll(es =>
        es.map(e => ({height:e.getBoundingClientRect().height, width:e.getBoundingClientRect().width})));
      assert.ok(nav.every(e=>e.height >= 40 && e.width > 0),"Navegación táctil no disponible");
    }
    async function check(view,width,selector) {
      await page.setViewportSize({width,height:width<600?844:900});
      await ready(view);
      if (selector) await page.locator(selector).first().waitFor({state:"visible",timeout:8000});
      if (view === "inicio") {
        const payload=await data(), home=page.locator("#arena-home");
        assert.equal(await home.locator("#arena-home-hero h1").count(),1);
        assert.equal(await home.locator(".home-primary-kpis .home-editorial-kpi").count(),4);
        assert.equal(await home.locator(".arena-home-trophy .home-trophy-visual").count(),1);
        assert.equal(await home.locator("#arena-home-hero").evaluate(el=>Math.round(el.getBoundingClientRect().width)),await page.evaluate(()=>document.documentElement.clientWidth));
        assert.equal(await home.locator("#arena-home-results").isVisible(),!!payload.tournament);
        assert.equal(await home.locator("#arena-home-registration").isVisible(),true);
        assert.equal(await home.getByText("CUENTA REGRESIVA:",{exact:true}).count(),0);
        assert.equal(await home.locator("#arena-home-final #arena-home-registration").count(),0);
        if(payload.tournament?.status==="FINALIZADO"){
          assert.equal(await home.getAttribute("data-state"),"FINISHED");
          assert.equal(await home.locator("#arena-home-live-match").isVisible(),false);
          assert.equal(await home.locator("#arena-home-break").isVisible(),false);
          assert.equal(await home.locator("#arena-home-final").isVisible(),true);
          const final=payload.matches.find(m=>m.round===4);
          assert.equal(await home.locator("#arena-home-final .home-match .home-team").count(),2);
          assert.ok((await home.locator("#arena-home-final").textContent()).includes(final.aName));
          assert.ok((await home.locator("#arena-home-final").textContent()).includes(final.bName));
          assert.equal(await home.locator(".home-champion-banner").count(),1);
          assert.equal(await home.locator(".home-final-showcase .home-finalist").count(),2);
          assert.equal(await home.locator(".home-discipline-panel").count(),1);
          assert.equal(await home.locator(".home-path").count(),2);
          assert.equal(await home.locator(".home-path li").count(),8);
          assert.equal(await home.locator("#arena-home-team-rankings .home-rankings article").count(),payload.teams.filter(t=>t.participant).length);
          assert.equal(await home.locator("#arena-home-results [data-home-match-id]").count(),payload.matches.length);
          assert.equal(await home.locator("#arena-home-final a[href*='view=partido'][href*='play=1']").count(),1);
          assert.ok((await home.locator("#arena-home-hero").textContent()).includes("Finalizado:"));
          assert.equal(await home.locator("#arena-home-overview").getByText("Modalidad de resultados",{exact:true}).count(),1);
          await home.locator("#arena-home-round-filter").selectOption("4");
          assert.equal(await home.locator("#arena-home-result-list [data-home-match-id]").count(),1);
          assert.equal(await home.locator("#arena-home-result-list [data-home-match-id]").getAttribute("data-home-match-id"),String(final.id));
        } else if(!payload.tournament){
          assert.equal(await home.getAttribute("data-state"),"EMPTY");
          assert.equal(await home.locator("#arena-home-final").isVisible(),false);
        }
      }
      if (view === "cuadro") {
        const payload = await data();
        const summary = page.locator("#arena-bracket-summary");
        assert.equal(await summary.isVisible(), !!payload.tournament);
        if (payload.tournament) {
          const goals = payload.matches.some(m=>m.done||m.live) ? String(payload.totalGoals) : "—";
          assert.equal(await summary.locator('[data-summary="goals"]').textContent(),goals);
        }
      }
      await geometry(view,width);
      console.log("OK viewport",width,view);
    }
    async function data() {
      const response = await page.request.get(base + "/arena-data");
      assert.ok(response.ok());
      const result = await response.json();
      assert.equal(result.ok,true);
      return result;
    }

    const denied=await page.request.post(base+"/app",{form:{action:"tournament.simulateAll"},maxRedirects:0});
    assert.equal(denied.status(),403);
    // Un token válido no concede el rol ADMIN; los teléfonos privados tampoco salen al visitante.
    const visitor=await data();
    assert.equal(visitor.user,null);
    assert.ok(visitor.csrf);
    assert.ok(visitor.teams.every(t=>!t.phone&&!t.ownedByUser));
    for(const view of ["admin","crear"]){
      const forbidden=await page.request.get(base+"/app?view="+view,{maxRedirects:0});
      assert.equal(forbidden.status(),403);
    }
    const roleDenied=await page.request.post(base+"/app",{form:{action:"team.adminCreate",csrf:visitor.csrf,name:"CI NO AUTORIZADO"},maxRedirects:0});
    assert.equal(roleDenied.status(),302);
    const flash=await page.request.get(base+"/app?view=inicio");
    assert.ok((await flash.text()).includes("Solo el administrador puede realizar esta operación."));
    const afterDenied=await data();
    assert.equal(afterDenied.teams.length,visitor.teams.length);
    assert.ok(!afterDenied.teams.some(t=>t.name==="CI NO AUTORIZADO"));
    // Vistas públicas: no se exponen opciones del administrador.
    for (const width of widths) {
      for (const [view,selector] of [
        ["inicio",".arena-home-hero"],["cuadro","#arena-mobile-bracket"],
        ["equipos","#arena-teams-list"],["login","#arena-auth-form"],["registro","#arena-auth-form"]
      ]) {
        await check(view,width,selector);
        assert.equal(await page.locator(".arena-navbar [data-path='admin']").count(),0);
      }
    }
    // Estados adicionales con snapshots controlados: mismo JSP y JS real en Chromium.
    // Los fixtures no modifican la base ni reemplazan las pruebas de integración de arriba.
    {
      const teams=[{id:901,name:"Club Águila Ñ",status:"APROBADO",participant:true},{id:902,name:"Club B",status:"APROBADO",participant:true},{id:903,name:"Reserva",status:"APROBADO",participant:false}];
      const tournament={id:900,name:"Copa de prueba",status:"ACTIVO",creationMode:"MANUAL",start:"2026-01-01",end:"2026-01-02",prize:10,image:base+"/ci-tournament-cover.svg"};
      const coverHandler=route=>route.fulfill({status:200,contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="300" height="600"><rect width="300" height="600" fill="#245d4a"/></svg>'});
      await page.route("**/ci-tournament-cover.svg",coverHandler);
      const game={id:911,tournamentId:900,round:1,position:1,aId:901,bId:902,aName:teams[0].name,bName:teams[1].name,done:false,scoreA:null,scoreB:null};
      const final={...game,id:912,round:4,aId:null,bId:null,aName:"",bName:""};
      let fixture={ok:true,tournament:null,user:null,teams,matches:[],scorers:[],live:{phase:"NONE"},registrationOpen:true,finalized:0,totalGoals:0};
      let requestCount=0,fail=false;
      const handler=route=>{requestCount++;return route.fulfill({status:fail?503:200,contentType:"application/json",body:JSON.stringify(fail?{ok:false,error:"Fixture de desconexión"}:fixture)});};
      await page.route("**/arena-data",handler);
      try{
        await page.setViewportSize({width:390,height:844});
        await ready("inicio");
        const home=page.locator("#arena-home");
        assert.equal(await home.getAttribute("data-state"),"EMPTY");
        assert.equal(await home.locator("#arena-home-directory").isVisible(),true);
        assert.equal(await home.locator("#arena-home-final").isVisible(),false);
        assert.equal(await home.locator("#arena-home-results").isVisible(),false);
        assert.equal(await home.locator('a[href*="view=admin"]').count(),0);
        fixture={...fixture,tournament,matches:[game,final],registrationOpen:false};
        await page.waitForFunction(()=>document.querySelector("#arena-home")?.dataset.state==="ACTIVE_PENDING",null,{timeout:15000});
        assert.equal(await home.locator("#arena-home-upcoming").isVisible(),true);
        await page.waitForFunction(()=>document.querySelector(".home-cover")?.naturalWidth===300,null,{timeout:10000});
        assert.equal(await home.locator("#arena-home-registration a[href*='view=login']").count(),0);
        await home.locator("#arena-home-round-filter").selectOption("4");
        const first={...game,done:true,scoreA:2,scoreB:1,winnerId:901,resultSource:"MANUAL"};
        fixture={...fixture,matches:[first,{...game,id:912,round:4}],finalized:1,totalGoals:3};
        await page.waitForFunction(()=>document.querySelector("#arena-home")?.dataset.state==="ACTIVE_PARTIAL",null,{timeout:15000});
        assert.equal(await home.locator("#arena-home-round-filter").inputValue(),"4");
        assert.equal(await home.locator("#arena-home-final .home-match .home-team").count(),2);
        assert.equal(await home.locator("#arena-home-final #arena-home-registration").count(),0);
        await geometry("inicio-fixture",390);
        // Transición a la final en directo, sin resultado final ni eventos futuros.
        const live={tournamentId:900,mode:"LIVE",phase:"PLAYING",matchId:912,minute:25,scoreA:1,scoreB:0,remainingSeconds:43,matchSeconds:60,breakSeconds:20,
          first:{possessionA:60,possessionB:40,passesA:12,passesB:8,shotsA:1,shotsB:0,onA:1,onB:0},second:{},
          events:[{minute:12,type:"GOL",side:"A",player:"Jugador 9"},{minute:80,type:"GOL",side:"B",player:"FUTURO"}]};
        fixture={...fixture,live};
        await page.waitForFunction(()=>document.querySelector("#arena-home")?.dataset.state==="LIVE_PLAYING",null,{timeout:15000});
        const livePanel=home.locator("#arena-home-live-match");
        assert.equal(await home.locator("#arena-home-final").isVisible(),false);
        assert.equal(await livePanel.locator("#home-live-score").textContent(),"1 – 0");
        assert.equal(await livePanel.locator("#home-stat-possession-a").textContent(),"60%");
        assert.equal(await livePanel.locator("#home-live-events").getByText("FUTURO").count(),0);
        assert.equal(await livePanel.locator("#home-live-events .home-event").count(),1);
        const liveWatchLink=livePanel.getByRole("link",{name:"Ver partido en vivo · 2D",exact:true});
        const liveBracketLink=livePanel.getByRole("link",{name:"Seguir en el cuadro completo",exact:true});
        assert.equal(await liveWatchLink.count(),1);
        assert.equal(await liveBracketLink.count(),1);
        assert.match(await liveWatchLink.getAttribute("href"),/view=partido&id=912&live=1$/);
        assert.match(await liveBracketLink.getAttribute("href"),/view=cuadro&focusMatch=912$/);
        await liveWatchLink.focus();
        await page.evaluate(()=>{window.__liveScoreNode=document.querySelector("#home-live-score");window.__liveLink=document.activeElement;});
        fixture={...fixture,live:{...live,minute:40,scoreA:2,remainingSeconds:34,events:[live.events[0],{minute:38,type:"GOL",side:"A",player:"Jugador 10"}]}};
        await page.waitForFunction(()=>document.querySelector("#home-live-score")?.textContent==="2 – 0",null,{timeout:12000});
        assert.equal(await page.evaluate(()=>window.__liveScoreNode===document.querySelector("#home-live-score")&&window.__liveLink===document.activeElement),true);
        assert.equal(await home.locator("#arena-home-round-filter").inputValue(),"4");
        assert.equal(await livePanel.locator("#home-live-events .home-event").count(),2);
        fail=true;
        await home.locator("#arena-home-connection-status").waitFor({state:"visible",timeout:10000});
        assert.equal(await livePanel.locator("#home-live-score").textContent(),"2 – 0");
        assert.equal(await page.locator("#arena-skeleton").count(),0);
        fail=false;
        fixture={...fixture,live:{...live,minute:42,scoreA:2,remainingSeconds:32,events:[live.events[0],{minute:38,type:"GOL",side:"A",player:"Jugador 10"}]}};
        await home.locator("#arena-home-retry").click();
        await home.locator("#arena-home-connection-status").waitFor({state:"hidden",timeout:10000});
        assert.equal(await livePanel.locator("#home-live-minute").textContent(),"42′");
        // El servidor manda la pausa; no hay un reloj local que invente el inicio.
        fixture={...fixture,live:{tournamentId:900,mode:"LIVE",phase:"BREAK",nextMatchId:912,remainingSeconds:14,breakSeconds:20}};
        await page.waitForFunction(()=>document.querySelector("#arena-home")?.dataset.state==="LIVE_BREAK",null,{timeout:10000});
        const pause=home.locator("#arena-home-break");
        assert.equal(await livePanel.isVisible(),false);
        assert.equal(await pause.locator("#home-break-remaining").textContent(),"14 s");
        assert.equal(await pause.getByText("Último resultado",{exact:true}).count(),1);
        fixture={...fixture,live:{...fixture.live,remainingSeconds:7}};
        await page.waitForFunction(()=>document.querySelector("#home-break-remaining")?.textContent==="7 s",null,{timeout:10000});
        // Ocultar la pestaña suspende las consultas; volver reanuda de inmediato.
        await page.evaluate(()=>{Object.defineProperty(document,"visibilityState",{configurable:true,value:"hidden"});document.dispatchEvent(new Event("visibilitychange"));});
        const hiddenCount=requestCount;
        await page.waitForTimeout(2200);
        assert.equal(requestCount,hiddenCount,"No debe consultar estando oculta");
        const completed={...game,id:912,round:4,done:true,scoreA:3,scoreB:1,winnerId:901,resultSource:"LIVE",
          playedAt:"2026-03-04T20:00:00Z",report:{mode:"AUTOMATICA",total:{possessionA:60,possessionB:40,shotsA:10,shotsB:5,onA:4,onB:2}}};
        fixture={...fixture,tournament:{...tournament,status:"FINALIZADO",championId:901,completedAt:completed.playedAt},matches:[first,completed],scorers:[{player:"Jugador 9",team:teams[0].name,teamId:901,goals:2},{player:"Jugador 9",team:teams[1].name,teamId:902,goals:2}],live:{tournamentId:900,mode:"LIVE",phase:"FINISHED"},finalized:2,totalGoals:7,registrationOpen:true};
        await page.evaluate(()=>{delete document.visibilityState;document.dispatchEvent(new Event("visibilitychange"));});
        await page.waitForFunction(()=>document.querySelector("#arena-home")?.dataset.state==="FINISHED",null,{timeout:12000});
        assert.equal(await pause.isVisible(),false);
        assert.equal(await livePanel.isVisible(),false);
        assert.equal(await home.locator("#arena-home-final").isVisible(),true);
        assert.equal(await home.locator("#arena-home-round-filter").inputValue(),"4");
        assert.equal(await home.locator(".home-top-scorers article").count(),2);
        assert.equal(await home.locator(".home-path").count(),2);
        assert.equal(await home.locator(".home-final-stat").count(),1);
        assert.equal(await home.locator(".home-final-compare").count(),8);
        assert.equal(await home.locator(".home-finalist-winner").count(),1);
        assert.equal(await home.locator(".home-final-compare .home-stat-track").count(),8);
        assert.equal(await home.locator("#arena-home-final .home-score-column .home-score").textContent(),"3 – 1");
        assert.equal(await home.locator("#arena-home-hero.home-editorial-lower,#arena-home-overview.home-editorial-lower").count(),0);
        assert.equal(await home.locator(".home-editorial-lower #arena-home-hero,.home-editorial-lower #arena-home-overview").count(),0);
        assert.equal(await home.locator(".home-discipline-cards strong").allTextContents().then(x=>x.every(v=>v==="No registradas")),true);
        // Coverage distinguishes zero from a historical report with no disciplinary data.
        await page.evaluate(x=>window.ArenaHome.render({...x,discipline:{yellow:5,red:1,covered:1,expected:2,explanation:"Cobertura parcial"}}),fixture);
        assert.deepEqual(await home.locator(".home-discipline-cards strong").allTextContents(),["5","1"]);
        await page.evaluate(x=>window.ArenaHome.render(x),fixture);
        assert.equal(await home.locator(".home-leader-rank").allTextContents().then(x=>x.every(v=>v==="1")),true);
        assert.equal(await home.locator("#arena-home-overview").getByText("Modalidad mixta",{exact:true}).count(),1);
        assert.equal(await home.locator("#arena-home-final a[href*='id=912'][href*='play=1']").count(),1);
        assert.equal(await home.locator("#arena-home-final").getByText("Ver repetición",{exact:true}).count(),1);
        assert.equal(await home.locator("#arena-home-hero").getByText(/Finalizado:/).count(),1);
        assert.ok(!(await home.locator("#arena-home-hero").textContent()).includes("Fechas previstas:"));
        assert.equal(await home.locator("#arena-home-team-rankings .home-rankings article").count(),2);
        await geometry("inicio-final-fixture",390);
        // Falla en la primera consulta: se conserva el shell y se recupera sin recargar.
        fail=true;
        await page.goto(base+"/app?view=inicio",{waitUntil:"domcontentloaded"});
        await page.locator("body.arena-ready").waitFor({timeout:25000});
        await home.locator("#arena-home-connection-status").waitFor({state:"visible",timeout:8000});
        fail=false;
        await home.locator("#arena-home-retry").click();
        await page.waitForFunction(()=>document.querySelector("#arena-home")?.dataset.state==="FINISHED",null,{timeout:12000});
        assert.equal(await home.locator("#arena-home-connection-status").isVisible(),false);
        // Exercise the actual renderer and CSS in all state/theme/viewport combinations.
        // Pause polling during controlled snapshots; real integration remains tested above.
        const finishedFixture=fixture;
        const activeFixture={...fixture,tournament,scorers:[],registrationOpen:false,finalized:0,totalGoals:0,live:{phase:"NONE"},matches:[game,final]};
        const partialFixture={...activeFixture,matches:[first,{...game,id:912,round:4}],finalized:1,totalGoals:3};
        const states=[
          ["EMPTY",{...activeFixture,tournament:null,matches:[],registrationOpen:true}],
          ["ACTIVE_PENDING",activeFixture],
          ["ACTIVE_PARTIAL",partialFixture],
          ["LIVE_PLAYING",{...partialFixture,live}],
          ["LIVE_BREAK",{...partialFixture,live:{tournamentId:900,mode:"LIVE",phase:"BREAK",nextMatchId:912,remainingSeconds:12,breakSeconds:20}}],
          ["FINISHED",finishedFixture]
        ];
        const widthsHome=[320,360,390,430,600,768,820,1024,1366,1600,1920];
        await page.evaluate(()=>{Object.defineProperty(document,"visibilityState",{configurable:true,value:"hidden"});document.dispatchEvent(new Event("visibilitychange"));});
        const many={...finishedFixture,scorers:Array.from({length:19},(_,i)=>({player:"Goleador "+String(i+1).padStart(2,"0"),team:teams[i%2].name,teamId:teams[i%2].id,goals:i<3?5:i<10?3:1}))};
        await page.evaluate(x=>window.ArenaHome.render(x),many);
        assert.equal(await home.locator(".home-leader-row").count(),8);
        assert.equal(await home.locator(".home-leader-rank").allTextContents().then(x=>x.slice(0,3).every(v=>v==="1")),true);
        assert.equal(await home.locator(".home-page-count").textContent(),"1–8 de 19 jugadores");
        await home.locator("#home-scorer-page-next").click();
        assert.equal(await home.locator(".home-page-count").textContent(),"9–16 de 19 jugadores");
        await page.evaluate(x=>window.ArenaHome.render({...x,scorers:x.scorers.map((s,i)=>i===0?{...s,goals:6}:s)}),many);
        assert.equal(await home.locator(".home-page-count").textContent(),"9–16 de 19 jugadores");
        await home.locator("#home-scorer-page-next").click();
        assert.equal(await home.locator(".home-leader-row").count(),3);
        assert.equal(await home.locator("#home-scorer-page-next").isDisabled(),true);
        await home.locator("#home-scorer-page-prev").click();
        assert.equal(await home.locator(".home-leader-row").count(),8);
        await home.locator("#home-ranking-filter-4").click();
        assert.equal(await home.locator("#home-ranking-filter-4").getAttribute("aria-pressed"),"true");
        await page.evaluate(x=>window.ArenaHome.render(x),many);
        assert.equal(await home.locator("#home-ranking-filter-4").getAttribute("aria-pressed"),"true");
        await home.locator("#home-ranking-filter-all").click();
        assert.equal(await home.locator("#home-ranking-filter-all").getAttribute("aria-pressed"),"true");
        assert.equal(await home.locator("#arena-home-final").evaluate(el=>getComputedStyle(el).boxShadow),"none");
        assert.equal(await home.locator(".home-scorers-panel").evaluate(el=>getComputedStyle(el).backgroundColor),"rgba(0, 0, 0, 0)");
        await page.evaluate(x=>window.ArenaHome.render(x),finishedFixture);
        assert.equal(await home.locator(".home-leader-row").count(),2);
        assert.equal(await home.locator(".home-pagination").count(),0);
        for(const theme of ["light","dark"]){
          await page.locator('[data-arena-theme="'+theme+'"]').click();
          assert.equal(await page.locator('[data-arena-theme="'+theme+'"]').getAttribute("aria-pressed"),"true");
          for(const width of widthsHome){
            await page.setViewportSize({width,height:width<600?844:900});
            for(const [expected,snapshot] of states){
              const violations=await page.evaluate(({expected,snapshot})=>{
                window.ArenaHome.render(snapshot);
                const root=document.querySelector("#arena-home"),w=document.documentElement.clientWidth;
                const bounds=Array.from(root.querySelectorAll("section,article,.home-hero-art,.home-versus,.home-team,.home-button,.home-stat-row,.home-rankings dl,select,progress")).filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility!=="hidden")
                  .map(el=>({name:el.id||el.className,rect:el.getBoundingClientRect()}))
                  .filter(({rect})=>rect.left< -2||rect.right>w+2)
                  .map(({name,rect})=>({name,left:rect.left,right:rect.right}));
                const errors=[];
                if(root.dataset.state!==expected)errors.push("state "+root.dataset.state);
                if(document.documentElement.scrollWidth>w+2)errors.push("document overflow "+document.documentElement.scrollWidth+" / "+w);
                if(document.querySelector("#arena-home-main").getAttribute("aria-busy")!=="false")errors.push("busy");
                if(Array.from(root.querySelectorAll("a.home-button,button.home-button,select")).some(el=>el.getClientRects().length&&el.getBoundingClientRect().height<43))errors.push("touch target");
                const art=root.querySelector(".home-hero-art"),caption=art.querySelector(".home-trophy-caption"),visual=art.querySelector(".home-trophy-visual"),progress=art.querySelector(".home-trophy-progress"),cover=visual.querySelector(".home-cover");
                const a=art.getBoundingClientRect(),c=caption.getBoundingClientRect(),v=visual.getBoundingClientRect(),p=progress.getBoundingClientRect(),im=cover.getBoundingClientRect();
                if(c.bottom>v.top+1||v.bottom>p.top+1)errors.push("trophy overlap");
                if(v.width< a.width-56||p.width< a.width-56)errors.push("trophy not full width");
                if([c,v,p].some(b=>b.left<a.left-1||b.right>a.right+1||b.top<a.top-1||b.bottom>a.bottom+1))errors.push("trophy child overflow");
                if(im.width>0&&(im.left<v.left-1||im.right>v.right+1||im.top<v.top-1||im.bottom>v.bottom+1))errors.push("cover overflow");
                if(w<=680){
                  const copy=root.querySelector(".home-hero-copy").getBoundingClientRect();
                  const specs=[...root.querySelectorAll(".home-hero-spec")].map(el=>el.getBoundingClientRect());
                  if(copy.bottom>a.top+1)errors.push("mobile hero overlap");
                  if(specs.some((b,i)=>i>0&&specs[i-1].bottom>b.top+1))errors.push("mobile spec overlap");
                }
                const reg=document.querySelector("#arena-home-registration");
                if(expected!=="EMPTY"&&root.lastElementChild!==reg)errors.push("tab order");
                return {bounds,errors};
              },{expected,snapshot});
              assert.deepEqual(violations,{bounds:[],errors:[]},theme+" "+width+" "+expected);
            }
            await geometry("inicio-"+theme,width);
          }
          // Landscape phone/tablet: header must not consume the viewport.
          for(const [width,height] of [[844,390],[1024,768]]){
            await page.setViewportSize({width,height});
            await page.evaluate(snapshot=>window.ArenaHome.render(snapshot),states[3][1]);
            await geometry("inicio-landscape-"+theme,width);
            assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2),true);
          }
        }
        await page.setViewportSize({width:320,height:844});
        await page.evaluate(snapshot=>window.ArenaHome.render(snapshot),finishedFixture);
        await page.locator("#arena-home-round-filter").focus();
        assert.equal(await page.evaluate(()=>getComputedStyle(document.activeElement).outlineStyle),"solid");
        await page.locator(".home-skip-link").focus();
        await page.keyboard.press("Enter");
        assert.equal(await page.evaluate(()=>document.activeElement.id),"arena-home-main");
        // Delay initial response to inspect actual dark skeleton, with external fonts blocked.
        await page.unroute("**/ci-tournament-cover.svg",coverHandler);
        await page.unroute("**/arena-data",handler);
        let release;
        const gate=new Promise(resolve=>{release=resolve;});
        const slow=async route=>{await gate;await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify(finishedFixture)});};
        await page.route("**/arena-data",slow);
        try{
          await page.goto(base+"/app?view=inicio",{waitUntil:"domcontentloaded"});
          await page.locator("#arena-skeleton").waitFor({state:"visible"});
          assert.equal(await page.locator("html").getAttribute("class"),"dark");
          assert.equal(await page.locator("#arena-skeleton").getAttribute("aria-busy"),"true");
          assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector("#arena-skeleton")).backgroundColor),"rgb(20, 23, 28)");
          assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector("#arena-skeleton .ske-block")).animationName),"none");
          assert.equal(await page.locator("main").isVisible(),false);
          assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2),true);
          release();
          await page.locator("body.arena-ready").waitFor({timeout:25000});
          await page.locator("#arena-skeleton").waitFor({state:"detached"});
          assert.equal(await page.locator('[data-arena-theme="dark"]').getAttribute("aria-pressed"),"true");
          await page.locator('[data-arena-theme="light"]').click();
        }finally{release();await page.unroute("**/arena-data",slow);}
        console.log("OK Inicio: 132 combinaciones estado/tema/ancho, orientación horizontal, teclado y skeleton oscuro.");
        assert.deepEqual(errors,[]);
      }finally{await page.unroute("**/arena-data",handler);}
    }
    await page.setViewportSize({width:390,height:844});
    await ready("login");
    await page.locator("#arena-auth-form input[name=email]").fill(email);
    await page.locator("#arena-auth-form input[name=password]").fill(password);
    await Promise.all([page.waitForNavigation({waitUntil:"domcontentloaded"}),page.locator("#arena-auth-form button[type=submit]").click()]);
    await page.locator("body.arena-ready").waitFor({timeout:25000});
    assert.ok((await data()).user?.admin,"El inicio de sesión de prueba no autenticó ADMIN");
    for (const width of widths) {
      await check("admin",width,"#arena-quick-add-team");
      await check("crear",width,"#arena-create-form");
      assert.equal(await page.locator("#arena-create-team-list input:checked").count(),0);
      await page.locator("#arena-pick-random").click();
      assert.equal(await page.locator("#arena-create-team-list input:checked").count(),16);
      // Los 16 aprobados son obligatorios; quitar uno bloquea el envío.
      const checked = page.locator("#arena-create-team-list input:checked").first();
      const id = await checked.getAttribute("value");
      await checked.uncheck();
      assert.equal(await page.locator("#arena-create-form button[type=submit]").isDisabled(),true);
      await page.locator("#arena-create-team-list input[value='"+id+"']").check();
      assert.equal(await page.locator("#arena-create-team-list input:checked").count(),16);
      assert.equal(await page.locator("#arena-create-form button[type=submit]").isEnabled(),true);
    }

    // Exact approval gate in admin and create, without mutating the database.
    {
      const actual=await data();
      for(const approved of [15,17]){
        const teams=Array.from({length:20},(_,i)=>({id:800+i,name:"Club "+(i+1),status:i<approved?"APROBADO":"PENDIENTE"}));
        const fixture={...actual,tournament:null,teams,approved,matches:[],live:{phase:"NONE"}};
        const handler=route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify(fixture)});
        await page.route("**/arena-data",handler);
        try{
          await ready("admin");
          assert.equal(await page.locator("#arena-new-tournament").isDisabled(),true);
          await ready("crear");
          assert.equal(await page.locator("#arena-pick-random").isDisabled(),true);
          assert.equal(await page.locator("#arena-create-form button[type=submit]").isDisabled(),true);
          assert.match(await page.locator("#arena-approved-rule").textContent(),new RegExp(approved+" aprobados"));
        }finally{await page.unroute("**/arena-data",handler);}
      }
    }
    // Administrative UI fixture, no mutations sent to the database.
    {
      const actualAdmin=await data();
      const clubs=Array.from({length:19},(_,i)=>({id:800+i,name:i===18?"Águila Ñ final":"Club "+String(i+1).padStart(2,"0"),owner:"Representante",phone:"00000000",status:i<16?"APROBADO":"PENDIENTE"}));
      const games=Array.from({length:8},(_,i)=>({id:1000+i,round:1,position:i+1,aId:clubs[i*2].id,bId:clubs[i*2+1].id,aName:clubs[i*2].name,bName:clubs[i*2+1].name,ready:true,done:false}));
      const fixture={...actualAdmin,tournament:{id:700,name:"Copa administrativa CI",status:"ACTIVO"},teams:clubs,matches:games,approved:16,finalized:0,live:{phase:"NONE"}};
      const handler=route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify(fixture)});
      await page.route("**/arena-data",handler);
      try{
        await page.setViewportSize({width:1366,height:900});
        await ready("admin");
        assert.equal(await page.locator(".admin-kpi").count(),4);
        assert.equal(await page.locator(".admin-match-row").count(),4);
        assert.equal(await page.locator('[data-admin-status="ready"][aria-pressed="true"]').count(),1);
        assert.equal(await page.locator("details.admin-edit[open]").count(),0);
        await page.locator('[data-admin-expand="1000"]').click();
        await page.locator('#admin-edit-1000 input[name="scoreA"]').fill("3");
        await page.locator('#admin-edit-1000 input[name="scoreB"]').fill("1");
        await page.locator('button[data-admin-match-page="2"]:not(:disabled)').first().click();
        assert.equal(await page.locator('[data-admin-match-id="1004"]').count(),1);
        await page.locator('button[data-admin-match-page="1"]:not(:disabled)').first().click();
        assert.equal(await page.locator('#admin-edit-1000 input[name="scoreA"]').inputValue(),"3");
        assert.equal(await page.locator('#admin-edit-1000 input[name="scoreB"]').inputValue(),"1");
        await page.locator('#admin-edit-1000 input[name="scoreB"]').fill("3");
        await page.locator('#admin-edit-1000 button[type=submit]').click();
        assert.equal(await page.locator('#admin-edit-1000 .admin-form-error').isVisible(),true);
        await page.locator('[data-admin-round="2"]').click();
        assert.equal(await page.locator(".admin-match-row").count(),0);
        await page.locator('[data-admin-round="all"]').click();
        assert.equal(await page.locator(".admin-match-row").count(),4);
        assert.equal(await page.locator('#teams-registry-table [data-team-row]').count(),8);
        await page.locator('button[data-admin-team-page="3"]:not(:disabled)').first().click();
        assert.equal(await page.locator('#teams-registry-table [data-team-row]').count(),3);
        await page.locator('#arena-registry-search').fill("aguila n");
        assert.equal(await page.locator('#teams-registry-table [data-team-row]').count(),1);
        assert.match(await page.locator('#teams-registry-table tbody').textContent(),/Águila Ñ final/);
        await page.locator('#arena-registry-search').fill("");
        await page.locator('[data-admin-team-status="PENDIENTE"]').click();
        assert.equal(await page.locator('#teams-registry-table [data-team-row]').count(),3);
        assert.equal(await page.locator('#arena-registry-status').inputValue(),"PENDIENTE");
        assert.equal(await page.locator('#arena-quick-add-team input[name="name"]').isDisabled(),true);
        assert.equal(await page.locator('#arena-new-tournament').isDisabled(),true);
        for(const theme of ["light","dark"]){
          await page.locator('[data-arena-theme="'+theme+'"]').click();
          for(const width of widths){
            await page.setViewportSize({width,height:width<600?844:900});
            await geometry("admin-editorial-"+theme,width);
            assert.ok(await page.locator(".admin-page-button:not(:disabled),.admin-round-tabs button,.admin-btn").evaluateAll(es=>es.filter(e=>e.getClientRects().length).every(e=>e.getBoundingClientRect().height>=43)));
          }
        }
        await page.locator('[data-arena-theme="light"]').click();
        console.log("OK Administración: filtros, paginación, borradores, validación y 10 combinaciones responsive/tema.");
      }finally{await page.unroute("**/arena-data",handler);await ready("admin");}
    }

    // PostgreSQL arranca vacío: crear una edición de prueba para revisar replay.
    // En MySQL ya hay una edición finalizada por TournamentFlowTest.
    let payload = await data();
    if (!payload.matches.some(m=>m.done)) {
      await ready("crear");
      await page.locator('#arena-create-form input[name=name]').fill("Copa responsive CI");
      await page.locator('#arena-create-form input[name=start]').fill("2026-12-03");
      await page.locator('#arena-create-form input[name=end]').fill("2027-01-03");
      await page.locator("#arena-pick-random").click();
      await page.locator('#arena-create-form input[value="INSTANT"]').check();
      await Promise.all([page.waitForNavigation({waitUntil:"domcontentloaded",timeout:60000}),page.locator("#arena-create-form button[type=submit]").click()]);
      await page.locator("body.arena-ready").waitFor({timeout:25000});
      payload = await data();
    }
    // Entrar al replay de la final desde Inicio, usando el ID real de la edición.
    if(payload.tournament?.status==="FINALIZADO"){
      const final=payload.matches.find(m=>m.round===4);
      await ready("inicio");
      const replay=page.locator("#arena-home-final a[href*='play=1']");
      assert.equal(await replay.count(),1);
      await Promise.all([page.waitForNavigation({waitUntil:"domcontentloaded"}),replay.click()]);
      await page.locator("body.arena-ready").waitFor({timeout:25000});
      assert.equal(new URL(page.url()).searchParams.get("id"),String(final.id));
      assert.equal(new URL(page.url()).searchParams.get("play"),"1");
      assert.equal(await page.locator(".arena-pitch-player").count(),22);
      await page.locator("#btn-pause").click();
      await page.locator("#btn-reset").click();
      assert.equal(await page.locator("#score-home").textContent(),"0");
      assert.equal(await page.locator("#score-away").textContent(),"0");
      await page.locator("#btn-jump").click();
      assert.equal(await page.locator("#score-home").textContent(),String(final.scoreA));
      assert.equal(await page.locator("#score-away").textContent(),String(final.scoreB));
    }
    const coveredReports=payload.matches.filter(m=>m.done&&m.report?.disciplineRecorded);
    if(payload.tournament?.status==="FINALIZADO"&&coveredReports.length){
      const events=coveredReports.flatMap(m=>m.report.events||[]);
      assert.equal(payload.discipline.yellow,events.filter(e=>e.type==="AMARILLA").length);
      assert.equal(payload.discipline.red,events.filter(e=>e.type==="ROJA").length);
      assert.equal(payload.discipline.covered,coveredReports.length);
      await ready("cuadro");
      assert.equal(await page.locator('[data-summary="cards"]').textContent(),String(payload.discipline.yellow+payload.discipline.red));
    }
    const match = payload.matches.find(m=>m.done);
    assert.ok(match,"No hay partido de prueba finalizado");
    for (const width of widths) {
      await check("partido&id="+match.id,width,"#arena-pitch");
      assert.equal(await page.locator(".arena-pitch-player").count(),22);
      assert.ok(await page.locator("#btn-play").isVisible());
      await check("cuadro",width,"#arena-mobile-bracket");
      assert.ok(await page.locator("[data-mobile-match]").count()>0);
    }
    // Read-only live fixture using a real persisted match ID; no simulated writes.
    {
      const real=payload.matches.find(m=>m.done);
      const game={...real,done:false,live:true,scoreA:1,scoreB:0,report:undefined};
      const events=[{type:"GOL",minute:8,side:"A",player:"Jugador #9"},{type:"AMARILLA",minute:12,side:"B",player:"Jugador #4"},{type:"ROJA",minute:56,side:"B",player:"Jugador #5"},{type:"GOL",minute:80,side:"A",player:"Jugador #7"}];
      let fixture={...payload,tournament:{...payload.tournament,status:"ACTIVO"},matches:payload.matches.map(m=>m.id===real.id?game:m),live:{mode:"LIVE",phase:"PLAYING",matchId:real.id,tournamentId:payload.tournament.id,minute:12,scoreA:1,scoreB:0,remainingSeconds:52,matchSeconds:60,disciplineRecorded:true,events,first:{possessionA:60,possessionB:40,shotsA:3,shotsB:1},second:{shotsA:0,shotsB:0}}};
      const handler=route=>route.fulfill({status:200,contentType:"application/json",body:JSON.stringify(fixture)});
      await page.route("**/arena-data",handler);
      try{
        await page.setViewportSize({width:390,height:844});
        await ready("inicio");
        const watch=page.locator('#arena-home-live-match a[href*="live=1"]');
        assert.equal(await watch.count(),1);
        await Promise.all([page.waitForNavigation({waitUntil:"domcontentloaded"}),watch.click()]);
        await page.locator("#arena-live-watch").waitFor({timeout:25000});
        await page.locator("body.arena-ready").waitFor({timeout:25000});
        await page.evaluate(()=>{window.__watchPitch=document.querySelector("#arena-pitch");window.__watchPlayer=document.querySelector(".arena-pitch-player");});
        assert.equal(await page.locator("#live-watch-minute").textContent(),"12′");
        assert.equal(await page.locator("#live-watch-score-a").textContent(),"1");
        assert.equal(await page.locator(".arena-pitch-player:visible").count(),22);
        assert.equal(await page.locator(".arena-pitch-player[data-card=AMARILLA]").count(),1);
        assert.equal(await page.locator("#live-watch-events [data-live-event-minute]").count(),2);
        assert.equal(await page.locator("#btn-play,#btn-jump,#progress-track").count(),0);
        fixture={...fixture,live:{...fixture.live,minute:56,remainingSeconds:23}};
        await page.waitForFunction(()=>document.getElementById("live-watch-minute")?.textContent==="56′",{},{timeout:15000});
        await page.waitForFunction(()=>document.querySelector("#arena-pitch")?.dataset.tacticalMinute==="56",null,{timeout:5000});
        assert.equal(await page.locator(".arena-pitch-player:visible").count(),21);
        assert.equal(await page.evaluate(()=>window.__watchPitch===document.querySelector("#arena-pitch")&&window.__watchPlayer===document.querySelector(".arena-pitch-player")),true);
        assert.equal(await page.locator("#live-watch-events [data-live-event-minute]").count(),3);
        assert.equal(await page.locator('#live-watch-events [data-live-event-minute="80"]').count(),0);
        for(const width of widths){await page.setViewportSize({width,height:844});await geometry("partido-vivo",width);}
        fixture={...fixture,matches:fixture.matches.map(m=>m.id===real.id?real:m),live:{mode:"LIVE",phase:"BREAK",remainingSeconds:15}};
        await page.waitForFunction(()=>document.getElementById("live-watch-status")?.textContent==="FINALIZADO",{},{timeout:15000});
        assert.equal(await page.locator("#live-watch-score-a").textContent(),String(real.scoreA));
        assert.equal(await page.locator("#live-watch-completed-actions a[href*='play=1']").count(),1);
        assert.equal(await page.locator("#arena-live-watch").count(),1);
        assert.deepEqual(errors,[]);
        console.log("OK: visor 2D en vivo, tarjetas, sincronización, final y cinco anchos.");
      }finally{await page.unroute("**/arena-data",handler);}
    }
    await page.setViewportSize({width:1600,height:1000});
    await ready("cuadro");
    assert.ok(await page.locator("#bracket-viewport").isVisible(),"El panorama de escritorio debe conservarse");
    assert.equal(await page.locator("#arena-mobile-bracket").isVisible(),false);
    assert.deepEqual(errors,[]);
    console.log("OK: navegación, las ocho páginas, 5 anchos táctiles, selección editable y replay.");
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
