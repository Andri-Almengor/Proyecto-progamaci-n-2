"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const runtime = fs.readFileSync(path.join(root, "web/js/stitch-runtime.js"),"utf8");
const create = fs.readFileSync(path.join(root,"web/WEB-INF/views/arena/create.jsp"),"utf8");
const store = fs.readFileSync(path.join(root,"src/java/com/torneo/Store.java"),"utf8");
const icons = fs.readFileSync(path.join(root,"web/js/arena-icons.js"),"utf8");
assert.doesNotThrow(() => new vm.Script(runtime));
assert.doesNotThrow(() => new vm.Script(icons));
assert.match(runtime,/Seleccionar los 16/);
assert.match(runtime,/Limpiar selección/);
assert.match(runtime,/const checked = \(\) => boxes\.filter/);
assert.match(runtime,/approved\.length === 16/);
assert.match(runtime,/boxes\.forEach\(\(input\) => input\.checked = true\)/);
assert.match(runtime,/boxes\.forEach\(\(input\) => input\.checked = false\)/);
assert.doesNotMatch(runtime, /name="teamIds" value="\$\{t\.id\}" checked/);
assert.match(store,/approved\.equals\(selected\)/);
assert.match(store,/for \(long id : selected\)/);
assert.match(store,/approved\.size\(\) != 16/);
assert.match(create, /<%@ include file="partials\/header\.jspf" %>/);
assert.doesNotMatch(create, /href="#" data-path="panel-de-administracion"/);

// 20 registrados; solo 16 aprobados en una instalación nueva.
const seed = fs.readFileSync(path.join(root,"database/seeds/demo_20_equipos.sql"),"utf8");
assert.match(seed,/Deportivo Saprissa/);
assert.match(seed,/Club Sport Cartaginés/);
assert.match(seed,/Inter San Carlos/);
assert.match(seed,/16 APROBADOS/);
assert.match(seed,/CASE WHEN @aprobados_antes/);

// Ningún ícono depende de cargar remotamente la fuente Material Symbols.
let svg = null;
const icon = {
  nodeType: 1, tagName: "SPAN", className: "material-symbols-outlined text-[20px]",
  textContent: "sports_soccer", classList: {contains: (x)=>x==="material-symbols-outlined"},
  replaceWith(value) {svg=value;}
};
const doc = {
  readyState:"complete", documentElement:{},
  body: {nodeType:1,classList:{contains:()=>false},
    querySelectorAll:()=>[icon]},
  createElementNS() {return {attrs:{},setAttribute(k,v){this.attrs[k]=v;},
    set innerHTML(v){this.svg=v;}};}
};
const observer={observe(){}};
vm.runInNewContext(icons,{document:doc,window:{},MutationObserver:class {constructor(){} observe(){}}});
assert.ok(svg);
assert.equal(svg.attrs["aria-hidden"],"true");
assert.match(svg.svg, /<circle/);
assert.doesNotMatch(svg.svg,/sports_soccer/);
// Regresión de los elementos marcados para retirar y de las acciones administrativas.
const adminPage = fs.readFileSync(path.join(root,"web/WEB-INF/views/arena/admin.jsp"),"utf8");
const homePage = fs.readFileSync(path.join(root,"web/WEB-INF/views/arena/home.jsp"),"utf8");
const bracketPage = fs.readFileSync(path.join(root,"web/WEB-INF/views/arena/bracket.jsp"),"utf8");
const actions = fs.readFileSync(path.join(root,"src/java/com/torneo/AppServlet.java"),"utf8");
assert.doesNotMatch(adminPage,/OPERACIONES LIVE|15 Partidos Totales|Hash: 88F4-CP25-LIVE/);
assert.doesNotMatch(homePage,/ÁRBITROS FEDERADOS|VAR CENTRALIZADO/);
assert.doesNotMatch(bracketPage,/Fase Eliminatoria|Knockout Directo|Información y marcadores actualizados/);
assert.doesNotMatch(create,/Alex Mercer|PANEL ADMIN\s*<span|Copa Premier 2026/);
assert.match(adminPage,/name="action" value="team.adminCreate"/);
assert.match(adminPage,/name="action" value="admin.profile"/);
assert.match(adminPage,/com\.torneo\.Web\.user\(request\)\.name/);
assert.match(actions,/case "team.adminCreate"/);
assert.match(actions,/case "admin.profile"/);
assert.match(store,/updateAdminName\(User admin, String fullName\)/);
console.log("OK: selección exacta, sorteo, catálogo CR e íconos SVG sin CDN.");
