
import {FB} from "./firebase.js";
import {qrSvg} from "./qr.js";
import {makeXlsx} from "./xlsx.js";
var APP_VERSION="20270102143702";
"use strict";
/* ================= Dados base ================= */
var STATUSES=[
  {k:"ok",label:"Operacional"},
  {k:"empty",label:"Vazio"},
  {k:"clean",label:"Em limpeza"},
  {k:"maint",label:"Manutenção"},
  {k:"alert",label:"Alerta"}
];
var STL={};STATUSES.forEach(function(s){STL[s.k]=s.label});
var TABS=[
  {k:"mapa",label:"Mapa",icon:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>'},
  {k:"lt",label:"Limpezas e Tratamentos",icon:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/></svg>'},
  ,{k:"transf",label:"Transferências",icon:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h13l-3-3M20 16H7l3 3"/></svg>'}
  ,{k:"posturas",label:"Posturas",icon:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><ellipse cx="8.5" cy="14" rx="4.5" ry="5.5"/><ellipse cx="16.5" cy="8.5" rx="3.5" ry="4.5"/><ellipse cx="17" cy="18.5" rx="2.5" ry="3"/></svg>'}
  ,{k:"racoes",label:"Stock",icon:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7h12l-1.2 12.2A2 2 0 0 1 14.8 21H9.2a2 2 0 0 1-2-1.8L6 7z"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M9.5 12h5"/></svg>'}
  ,{k:"fichas",label:"Fichas",icon:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/></svg>'}
];
var LT_HASH="limpezas-tratamentos";
var histOpenFor=null,treatHistOpen=false; /* histórico do tanque fechado por defeito; fica aberto só enquanto se mexe nesse tanque */
/* O Mapa é o separador principal: no telemóvel fica ao centro da barra; no PC em primeiro e em destaque. */
/* Telemóvel: 4 atalhos + Mapa ao centro; os separadores menos usados ficam em "Mais" */
var TABBAR_ORDER=["lt","posturas","mapa","racoes","more"],MORE_TABS=["transf","fichas"];
var MORE_DESC={transf:"Mover peixe entre tanques e saídas",fichas:"Fichas públicas dos tanques e QR codes"};
var MORE_ICON='<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>';
var MAP_ICON='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4 3 6.5v13L9 17l6 2.5 6-2.5v-13L15 6.5 9 4z"/><path d="M9 4v13M15 6.5v13"/></svg>';
var TAB_SHORT={posturas:"Posturas",lt:"Limpezas",transf:"Transfer.",fichas:"Fichas",racoes:"Stock",mapa:"Mapa"};
function tabFromHash(h){return h==="limpezas"||h==="tratamentos"||h===LT_HASH||h==="lt"?"lt":(h==="racoes"||h==="stock"?"racoes":h==="fichas"?"fichas":h==="posturas"?"posturas":(h==="transferencias"||h==="transf"?"transf":(h==="mapa"?"mapa":null)))}
function tabHash(k){return k==="lt"?LT_HASH:(k==="transf"?"transferencias":k)}

/* Layout (quadro 1000x750, segundo o esboço) */
var TANKS=[];
function add(id,label,zone,group,x,y,w,h){TANKS.push({id:id,label:label,zone:zone,group:group,x:x,y:y,w:w,h:h})}
for(var i=0;i<6;i++){
  add("R"+(2*i+2),"R"+(2*i+2),"interior","R",620,70+i*60,150,48);
  add("R"+(2*i+1),"R"+(2*i+1),"interior","R",805,70+i*60,150,48);
}
add("Text1","Text 1","exterior","Text",420,66,140,56);
add("Text2","Text 2","exterior","Text",420,186,140,56);
add("Text3","Text 3","exterior","Text",420,306,140,56);
["PP5","PP4","PP3","PP2","PP1"].forEach(function(id,j){add(id,id,"exterior","PP",20+j*84,478,74,58)});
["PP11","PP10","PP9","PP8","PP7"].forEach(function(id,j){add(id,id,"exterior","PP",20+j*84,552,74,58)});
["P4","P3","P2","P1"].forEach(function(id,j){add(id,id,"exterior","P",478+j*100,478,88,58)});
["P8","P7","P6","P5"].forEach(function(id,j){add(id,id,"exterior","P",478+j*100,552,88,58)});
/* Fila de baixo à esquerda: IMTA fica a seguir ao Text 11 (a numeração dos Text avança da direita para a esquerda) */
add("IMTA","IMTA","exterior","IMTA",20,660,74,62);
[11,10,9,8].forEach(function(n,j){add("Text"+n,"Text "+n,"exterior","Text",102+j*82,660,74,62)});
[7,6,5,4].forEach(function(n,j){add("Text"+n,"Text "+n,"exterior","Text",478+j*124,660,112,62)});
var BYID={};TANKS.forEach(function(t){BYID[t.id]=t});
var GROUPS=[{k:"R",t:"Interior · R"},{k:"Text",t:"Exterior · Text"},{k:"P",t:"Exterior · P"},{k:"PP",t:"Exterior · PP"},{k:"IMTA",t:"Exterior · IMTA"}];
function natural(a,b){return +a.id.replace(/\D/g,"")-+b.id.replace(/\D/g,"")}

/* ================= Estado e sincronização (Firebase) ================= */
var UI_KEY="mwg_ui_v1";
function lsGet(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
var state={tanks:{},products:null,feeds:[],feedMoves:[],transfers:[],fichas:{}};
var ui=Object.assign({tab:"mapa",view:"map",theme:null,cams:{}},lsGet(UI_KEY)||{});
if(!ui.cams)ui.cams={};
function saveUI(){lsSet(UI_KEY,ui)}
function blank(){return{status:"ok",species:"",content:"",notes:"",updatedAt:0,log:[]}}
function tankData(id){if(!state.tanks[id])state.tanks[id]=blank();return state.tanks[id]}
function peek(id){return state.tanks[id]||blank()}
function logTo(td,text){td.log=td.log||[];var e={t:Date.now(),text:text};if(me&&me.name)e.by=me.name;td.log.push(e);if(td.log.length>LIM.log)td.log=td.log.slice(-LIM.log)}
/* Limites na app (o arquivo completo fica na folha Google). */
var LIM={log:150,cleans:30,treatments:60,transfers:400,moves:400};
function newId(p){return p+Date.now().toString(36)+Math.random().toString(36).slice(2,6)}

var me=null,isAdminUser=false,readOnly=false,saveEl=null,syncTimer=null,synced={},dataReady=false,online=navigator.onLine!==false,pendingWrites=0;
function setSave(cls,txt){saveEl=document.getElementById("save");if(!saveEl)return;saveEl.className="savestate "+cls;saveEl.querySelector("span").textContent=txt}
function idleSave(){if(pendingWrites>0)setSave("saving",online?"A guardar…":"Sem ligação — guarda quando voltar a rede");else setSave(online?"saved":"",online?"Sincronizado":"Sem ligação")}
window.addEventListener("online",function(){online=true;idleSave()});window.addEventListener("offline",function(){online=false;idleSave()});
function stable(v){
  if(Array.isArray(v))return"["+v.map(stable).join(",")+"]";
  if(v&&typeof v==="object")return"{"+Object.keys(v).sort().filter(function(k){return v[k]!==undefined}).map(function(k){return JSON.stringify(k)+":"+stable(v[k])}).join(",")+"}";
  return JSON.stringify(v===undefined?null:v);
}
function clean(o){return JSON.parse(JSON.stringify(o))}
function entities(){
  var E={};
  Object.keys(state.tanks).forEach(function(id){E["tanks/"+id]=state.tanks[id]});
  Object.keys(state.fichas||{}).forEach(function(id){E["fichas/"+id]=state.fichas[id]});
  if(state.products)E["meta/products"]={list:state.products};
  if(state.params)E["meta/params"]=state.params;
  (state.feeds||[]).forEach(function(f){E["feeds/"+f.id]=f});
  (state.feedMoves||[]).forEach(function(m){if(!m.id)m.id=newId("m");E["feedMoves/"+m.id]=m});
  (state.transfers||[]).forEach(function(x){if(!x.id)x.id=newId("x");E["transfers/"+x.id]=x});
  return E;
}
function persist(msg,act){
  if(readOnly){toast("Só leitura — não tem permissão para alterar");revertLocal();return}
  if(msg)toast(msg,act);
  setSave("saving","A guardar…");clearTimeout(syncTimer);syncTimer=setTimeout(syncNow,250);
}
function syncNow(){
  syncTimer=null;if(readOnly||!FB.db)return;
  var E=entities(),ops=[];
  Object.keys(E).forEach(function(k){var s=stable(E[k]);if(synced[k]!==s){synced[k]=s;ops.push([k,clean(E[k])])}});
  Object.keys(synced).forEach(function(k){if(!(k in E)){delete synced[k];ops.push([k,null])}});
  if(!ops.length){idleSave();return}
  for(var i=0;i<ops.length;i+=400){
    var batch=FB.writeBatch(FB.db);
    var now=Date.now();
    ops.slice(i,i+400).forEach(function(o){var r=FB.doc(FB.db,o[0]);if(o[1]){o[1]._mod=now;batch.set(r,o[1])}else batch.delete(r)});
    batch.set(FB.doc(FB.db,"meta/sync"),{t:now,by:me?me.name:""});
    pendingWrites++;idleSave();
    batch.commit().then(function(){pendingWrites--;idleSave()}).catch(function(err){pendingWrites--;setSave("err","Erro ao guardar");toast("Não foi possível guardar ("+(err&&err.code||err)+")");});
  }
}
function revertLocal(){
  var s={tanks:{},products:null,feeds:[],feedMoves:[],transfers:[],fichas:{}};
  Object.keys(synced).forEach(function(k){applyTo(s,k,JSON.parse(synced[k]))});
  state=s;sortArrays();scheduleRender(true);
}
function applyTo(s,k,d){
  var i=k.indexOf("/"),coll=k.slice(0,i),id=k.slice(i+1);
  if(coll==="tanks"){if(d)s.tanks[id]=d;else delete s.tanks[id];return}
  if(coll==="fichas"){if(!s.fichas)s.fichas={};if(d)s.fichas[id]=d;else delete s.fichas[id];return}
  if(coll==="meta"){if(id==="products")s.products=d?d.list:null;else if(id==="params"){s.params=d||null;if(typeof fichaCatchUp==="function")setTimeout(fichaCatchUp,0)}return}
  var arr=s[coll];if(!arr)return;
  var j=arr.findIndex(function(x){return x.id===id});
  if(d){d.id=id;if(j>=0)arr[j]=d;else arr.push(d)}else if(j>=0)arr.splice(j,1);
}
function sortArrays(){
  state.feeds.sort(function(a,b){return(a.createdAt||0)-(b.createdAt||0)});
  state.feedMoves.sort(function(a,b){return a.t-b.t});
  state.transfers.sort(function(a,b){return a.t-b.t});
}
var renderPending=false;
function isBusy(){var a=document.activeElement;return !!($("tmodal")||$("fmodal")||dirty||(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)&&a.closest&&a.closest("#view,.panel")))}
function scheduleRender(force){
  if(!dataReady||!$("view"))return;
  if(!force&&isBusy()){renderPending=true;return}
  renderPending=false;renderView();updateNavBadge();updateFeedBadge();
}
setInterval(function(){if(renderPending)scheduleRender()},1500);
var COLLS=["tanks","meta","feeds","fichas"],unsubs=[];
/* Transferências e movimentos de rações: só são carregados quando se abre o separador,
   e só os últimos JANELA_DIAS dias (o histórico completo fica na folha Google). */
var JANELA_DIAS=60,LAZY={transfers:null,feedMoves:null};
function lazyLoaded(c){return LAZY[c]==="ok"}
function ensureColl(c){
  if(LAZY[c]||!FB.db)return;LAZY[c]="loading";
  var desde=Date.now()-JANELA_DIAS*864e5;
  unsubs.push(FB.onSnapshot(FB.query(FB.collection(FB.db,c),FB.where("t",">=",desde)),function(snap){
    var changed=handleSnap(c,snap),first=LAZY[c]!=="ok";LAZY[c]="ok";
    if(first||changed){if(ui.tab===(c==="transfers"?"transf":"racoes"))scheduleRender(first);}
  },snapErr));
}
function startData(){
  if(unsubs.length)return;
  var loaded={};
  COLLS.forEach(function(c){
    unsubs.push(FB.onSnapshot(FB.collection(FB.db,c),function(snap){
      var changed=handleSnap(c,snap);
      loaded[c]=1;
      if(!dataReady&&COLLS.every(function(x){return loaded[x]})){dataReady=true;render();checkSeed();ensureDToday();fichaCatchUp();setTimeout(checkFutureDiary,2500)}
      else if(changed)scheduleRender();
    },snapErr));
  });
}
function handleSnap(c,snap){
  var changed=false;
  snap.docChanges().forEach(function(ch){
    var k=c+"/"+ch.doc.id;
    if(k==="meta/sync")return;
    if(ch.type==="removed"){if(k in synced){delete synced[k];applyTo(state,k,null);changed=true}}
    else{var d=ch.doc.data(),s=stable(d);if(synced[k]!==s){synced[k]=s;applyTo(state,k,JSON.parse(s));changed=true}}
  });
  if(changed)sortArrays();
  return changed;
}
function snapErr(err){
  if(err&&err.code==="permission-denied")showAuthMsg("Sem permissão para ver os dados. Peça ao administrador para aprovar o seu acesso.");
  else toast("Erro de ligação: "+(err&&err.code||err));
}
function stopData(){unsubs.forEach(function(u){try{u()}catch(e){}});unsubs=[];LAZY={transfers:null,feedMoves:null};photos={};photosOn=false;dTodayOn=false;dToday=null;dFoods=null;synced={};dataReady=false;state={tanks:{},products:null,feeds:[],feedMoves:[],transfers:[],fichas:{}}}

/* ================= Utilitários ================= */
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function fmt(t){if(!t)return"—";return new Date(t).toLocaleString("pt-PT",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"})}
function fmtShort(t){return new Date(t).toLocaleString("pt-PT",{weekday:"short",day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}
function hhmm(t){return new Date(t).toLocaleTimeString("pt-PT",{hour:"2-digit",minute:"2-digit"})}
function fmtDur(ms){ms=Math.abs(ms);var sec=Math.floor(ms/1000),h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),x=sec%60;function p(n){return(n<10?"0":"")+n}return h?h+":"+p(m)+":"+p(x):p(m)+":"+p(x)}
var toastT;
function toast(m,act){
  var el=document.getElementById("toast");if(!el)return;
  el.innerHTML=esc(m)+(act?'<button class="tact">'+esc(act.label)+'</button>':'');
  el.classList.toggle("has-act",!!act);
  if(act)el.querySelector(".tact").onclick=function(){el.classList.remove("show");act.fn()};
  el.classList.add("show");clearTimeout(toastT);toastT=setTimeout(function(){el.classList.remove("show","has-act")},act?3200:1800);
}
function applyTheme(){var th=ui.theme||((window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches)?"dark":"light");document.documentElement.setAttribute("data-theme",th)}
function isMobile(){return window.matchMedia&&matchMedia("(max-width:900px)").matches}
function $(id){return document.getElementById(id)}

/* ================= Limpeza semanal ================= */
function weekStart(t){var d=new Date(t);d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return d.getTime()}
function weekEnd(t){var d=new Date(weekStart(t));d.setDate(d.getDate()+7);return d.getTime()}
var curWeek=weekStart(Date.now());
function lastClean(id){var c=peek(id).cleans||[];return c.length?c[c.length-1]:0}
function cleanedThisWeek(id){return lastClean(id)>=weekStart(Date.now())}
function weekLabel(){var a=new Date(weekStart(Date.now())),b=new Date(weekEnd(Date.now())-1);function f(d){return d.toLocaleDateString("pt-PT",{day:"numeric",month:"short"})}return f(a)+" – "+f(b)}
function timeLeft(){var ms=weekEnd(Date.now())-Date.now(),d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5);return d>0?(d+(d===1?" dia":" dias")+" e "+h+" h"):(h>0?h+" h":Math.max(1,Math.ceil(ms/6e4))+" min")}
function setCleaned(id,on,silent,when){
  var td=tankData(id),now=Date.now(),ws=weekStart(now);td.cleans=td.cleans||[];
  var t=on?Math.min(when||now,now):0,past=on&&now-t>5*60000;
  if(on){td.cleans.push(t);td.cleans.sort(function(a,b){return a-b});logTo(td,"Limpeza registada"+(past?" · feita em "+fmt(t):""))}
  else{td.cleans=td.cleans.filter(function(c){return c<ws});logTo(td,"Limpeza desta semana anulada")}
  if(td.cleans.length>LIM.cleans)td.cleans=td.cleans.slice(-LIM.cleans);
  td.updatedAt=now;
  var after=function(){if(ui.tab==="lt")viewClean();else{refreshTank(id);if(selected===id)renderPanel()}};
  var undo=on?function(){var d=tankData(id),i=(d.cleans||[]).lastIndexOf(t);if(i>=0)d.cleans.splice(i,1);logTo(d,"Limpeza anulada");d.updatedAt=Date.now();persist(null);after()}
             :function(){setCleaned(id,true,true);persist(null);after()};
  if(!silent)persist(BYID[id].label+(on?(past?" — limpeza de "+fmt(t)+" registada"+(t<ws?" (semana anterior)":""):" limpo ✓"):" — limpeza anulada"),{label:"Anular",fn:undo});
}

/* ================= Tratamentos ================= */
var DEFAULT_PRODUCTS=[{name:"Peróxido (H₂O₂)",water:0},{name:"Formol",water:60},{name:"Iodo",water:0},{name:"Praziquantel",water:0},{name:"Cobre",water:0}];
function products(){if(!state.products)state.products=DEFAULT_PRODUCTS.slice();return state.products}
function isDefaultProduct(n){return DEFAULT_PRODUCTS.some(function(p){return p.name===n})}
function activeTreat(id){var t=peek(id).treat;return t&&!t.endedAt?t:null}
function isLate(t){return t&&t.waterUntil&&!t.waterOnAt&&t.waterUntil<=Date.now()}
function activeList(){return TANKS.filter(function(t){return activeTreat(t.id)}).map(function(t){return{id:t.id,t:activeTreat(t.id)}}).sort(function(a,b){return a.t.waterUntil-b.t.waterUntil})}
function gcalLink(ids,t){
  function z(d){return new Date(d).toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"")}
  var names=ids.map(function(i){return BYID[i].label}).join(", ");
  return "https://calendar.google.com/calendar/render?action=TEMPLATE&text="+encodeURIComponent("Ligar a água — "+names+" ("+t.product+")")+"&dates="+z(t.waterUntil)+"/"+z(t.waterUntil+5*60000)+"&details="+encodeURIComponent("MyWorkGuru: tratamento com "+t.product+" iniciado às "+hhmm(t.start)+".");
}
function startTreatment(ids,f){
  var now=Date.now(),mins=Math.max(0,Math.min(1440,parseInt(f.water,10)||0));
  var start=f.start&&f.start<now?f.start:now,past=now-start>5*60000,quando=past?" · feito em "+fmt(start):"";
  var done=mins&&start+mins*60000<=now; // tempo de paragem já passou: regista como concluído, sem temporizador
  ids.forEach(function(id){
    var td=tankData(id);td.treatments=td.treatments||[];
    var vol=parseFloat(String(f.vol||"").replace(",",".")),qty=treatQty(f.dose,vol);var t={product:f.product,dose:(f.dose||"").trim(),vol:vol>0?vol:null,qty:qty!=null?Math.round(qty*10)/10:null,notes:(f.notes||"").trim(),start:start,waterMin:mins,waterUntil:mins?start+mins*60000:0,waterOnAt:0,endedAt:0};
    if(mins&&!done){td.treat=t;logTo(td,"Tratamento iniciado: "+t.product+(t.dose?" ("+t.dose+(t.qty!=null?" · "+qtyTxt(t.qty)+" em "+nf(t.vol,0)+" L":"")+")":"")+" · água desligada "+mins+" min"+quando)}
    else{if(mins){t.waterOnAt=t.waterUntil;t.endedAt=t.waterUntil}else t.endedAt=start;
      td.treatments.push(t);td.treatments.sort(function(a,b){return a.start-b.start});
      logTo(td,"Tratamento registado: "+t.product+(t.dose?" ("+t.dose+(t.qty!=null?" · "+qtyTxt(t.qty)+" em "+nf(t.vol,0)+" L":"")+")":"")+(mins?" · água desligada "+mins+" min":"")+quando)}
    if(td.treatments.length>LIM.treatments)td.treatments=td.treatments.slice(-LIM.treatments);
    td.updatedAt=now;
  });
  if(f.other&&f.product&&!products().some(function(p){return p.name.toLowerCase()===f.product.toLowerCase()}))products().push({name:f.product,water:mins});
  var who=ids.length===1?BYID[ids[0]].label:ids.length+" tanques";
  persist(who+": "+f.product+(mins&&!done?" · temporizador "+mins+" min":" registado"+(past?" ("+fmt(start)+")":"")));
  if(mins&&!done)askNotify();
}
function waterOn(id,silent){
  var td=tankData(id),t=td.treat;if(!t)return;var now=Date.now();
  t.waterOnAt=now;t.endedAt=now;td.treatments=td.treatments||[];td.treatments.push(t);td.treat=null;
  var late=now-t.waterUntil;
  logTo(td,"Água ligada · fim do tratamento com "+t.product+(late>60000?" ("+Math.round(late/60000)+" min depois do previsto)":""));
  td.updatedAt=now;delete alerted[id];delete snooze[id];
  if(!silent)persist(BYID[id].label+": água ligada");
}
function cancelTreatment(id){
  var td=tankData(id);if(!td.treat)return;logTo(td,"Tratamento cancelado: "+td.treat.product);td.treat=null;td.updatedAt=Date.now();
  delete alerted[id];persist(BYID[id].label+": tratamento cancelado");
}
/* alertas */
var alerted={},snooze={},audioCtx=null,beepTimer=null;
function unlockAudio(){try{if(!audioCtx){var AC=window.AudioContext||window.webkitAudioContext;if(AC)audioCtx=new AC()}if(audioCtx&&audioCtx.state==="suspended")audioCtx.resume()}catch(e){}}
document.addEventListener("pointerdown",unlockAudio,{passive:true});
function beep(){
  try{unlockAudio();if(audioCtx){var t0=audioCtx.currentTime;[0,.35,.7].forEach(function(o){var g=audioCtx.createGain(),osc=audioCtx.createOscillator();osc.type="square";osc.frequency.value=880;g.gain.setValueAtTime(.0001,t0+o);g.gain.exponentialRampToValueAtTime(.25,t0+o+.02);g.gain.exponentialRampToValueAtTime(.0001,t0+o+.25);osc.connect(g);g.connect(audioCtx.destination);osc.start(t0+o);osc.stop(t0+o+.3)})}}catch(e){}
  try{navigator.vibrate&&navigator.vibrate([300,150,300,150,600])}catch(e){}
}
function askNotify(){try{if(window.Notification&&Notification.permission==="default")Notification.requestPermission().catch(function(){})}catch(e){}}
function sysNotify(ids){try{if(window.Notification&&Notification.permission==="granted")new Notification("Ligar a água",{body:ids.map(function(i){return BYID[i].label}).join(", ")+": acabou o tempo de paragem.",tag:"mwg-water",requireInteraction:true})}catch(e){}}
function lateDue(){var now=Date.now();return activeList().filter(function(x){return isLate(x.t)&&!(snooze[x.id]>now)})}
function showAlert(){
  var L=lateDue();var ov=$("alertov");
  if(!L.length){if(ov){ov.remove();clearInterval(beepTimer)}return}
  var isNew=!ov;
  if(!ov){ov=document.createElement("div");ov.id="alertov";ov.className="alertov";document.body.appendChild(ov)}
  ov.innerHTML='<div class="alertbox" role="alertdialog" aria-live="assertive"><h3>⏰ Ligar a água</h3>'+
    L.map(function(x){return '<p style="margin:0 0 10px"><b>'+esc(BYID[x.id].label)+'</b> — '+esc(x.t.product)+' · desde as '+hhmm(x.t.start)+' ('+x.t.waterMin+' min)</p>'}).join("")+
    '<div class="row" style="margin-top:14px"><button class="btn green" id="al-on" style="flex:1">'+(L.length>1?'Água ligada em todos':'Água ligada')+'</button><button class="btn ghost" id="al-snz">+5 min</button></div></div>';
  $("al-on").onclick=function(){L.forEach(function(x){waterOn(x.id,true)});persist(L.length>1?"Água ligada em "+L.length+" tanques":BYID[L[0].id].label+": água ligada");ov.remove();clearInterval(beepTimer);refreshAll()};
  $("al-snz").onclick=function(){var u=Date.now()+5*60000;L.forEach(function(x){snooze[x.id]=u});ov.remove();clearInterval(beepTimer)};
  if(isNew){beep();sysNotify(L.map(function(x){return x.id}));clearInterval(beepTimer);beepTimer=setInterval(function(){if($("alertov"))beep();else clearInterval(beepTimer)},20000)}
}
function tick(){
  var now=Date.now(),need=false;
  activeList().forEach(function(x){
    var t=x.t,left=t.waterUntil-now,late=left<=0;
    document.querySelectorAll('[data-cd="'+x.id+'"]').forEach(function(el){el.textContent=late?(el.dataset.long?"Atrasado "+fmtDur(left):"Ligar!"):fmtDur(left)});
    document.querySelectorAll('[data-lt="'+x.id+'"]').forEach(function(el){if(el.classList.contains("late")!==late){el.classList.toggle("late",late);if(el.dataset.rr)need=true}});
    if(late&&!alerted[x.id]&&!(snooze[x.id]>now)){alerted[x.id]=1;need=true;setTimeout(showAlert,0)}
    if(late&&snooze[x.id]&&snooze[x.id]<=now){delete snooze[x.id];setTimeout(showAlert,0)}
  });
  updateNavBadge();
  if(need&&ui.tab==="lt")renderActive();
}
function updateNavBadge(){
  var L=activeList(),late=L.some(function(x){return isLate(x.t)});
  document.querySelectorAll(".nbadge[data-nb]").forEach(function(b){b.textContent=L.length;b.style.display=L.length?"":"none";b.classList.toggle("late",late)});
}
/* ---- Desova / posturas: tankData.spawn = {since, note, by} enquanto há ovos; histórico em tankData.spawns ---- */
var EGG_ICON='<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><ellipse cx="8" cy="14" rx="5" ry="6"/><ellipse cx="17" cy="9" rx="4" ry="5" opacity=".85"/><ellipse cx="17.5" cy="19" rx="3" ry="3.5" opacity=".7"/></svg>';
function spawnOf(id){var d=peek(id);return d.spawn&&d.spawn.since?d.spawn:null}
function spawnDays(sp){return Math.max(0,Math.floor((Date.now()-sp.since)/864e5))}
function spawnBadge(id){var sp=spawnOf(id);if(!sp)return"";var n=spawnDays(sp);return '<span class="sbadge" title="Desova / posturas desde '+fmt(sp.since)+(sp.note?' — '+esc(sp.note):'')+'">'+EGG_ICON+(n?'<span>'+n+'d</span>':'')+'</span>'}
function spawnCount(){return TANKS.filter(function(t){return spawnOf(t.id)}).length}
function startSpawn(id,when,note){var td=tankData(id);td.spawn={since:when,note:note||"",by:me?me.name:""};td.updatedAt=Date.now();logTo(td,"Desova / posturas assinaladas"+(note?": "+note:"")+(Math.abs(Date.now()-when)>36e5?" (desde "+fmt(when)+")":""));persist(BYID[id].label+": desova assinalada");refreshTank(id);renderPanel();updatePostBadge();if(ui.tab==="posturas")viewPosturas()}
/* Recolhas com dados (viáveis, contagens, etc.) feitas entre duas datas */
function lotHasData(l){return l&&((l.epgS&&l.epgS.length)||l.cV!=null||l.cI!=null||l.epg!=null||l.gV!=null||l.gI!=null||l.gInc!=null||(l.ecl&&l.ecl.counts&&l.ecl.counts.length)||(l.sob&&l.sob.counts&&l.sob.counts.length))}
function lotsBetween(id,a,b){return (peek(id).eggLots||[]).filter(function(l){return l.t>=a-36e5&&l.t<=b+36e5&&lotHasData(l)})}
function endSpawn(id){var td=tankData(id),sp=td.spawn;if(!sp)return;var now=Date.now(),hasData=lotsBetween(id,sp.since,now).length>0;
  if(hasData)td.spawns=(td.spawns||[]).concat([{start:sp.since,end:now,note:sp.note||""}]).slice(-30);delete td.spawn;td.updatedAt=Date.now();
  logTo(td,"Desova terminada ("+(spawnDays(sp)+1)+(spawnDays(sp)?" dias":" dia")+")"+(hasData?"":" — sem recolhas registadas, não fica no histórico de desovas"));persist(BYID[id].label+": desova terminada"+(hasData?"":" (sem recolhas — não fica no histórico)"),{label:"Anular",fn:function(){var t2=tankData(id);t2.spawn=sp;if(hasData)t2.spawns=(t2.spawns||[]).slice(0,-1);persist(null);refreshTank(id);renderPanel();if(ui.tab==="posturas")viewPosturas()}});refreshTank(id);renderPanel();updatePostBadge();if(ui.tab==="posturas")viewPosturas()}
function badgeHTML(id){var t=activeTreat(id);if(!t)return"";var late=isLate(t);return '<span class="tbadge'+(late?' late':'')+'" data-lt="'+id+'" title="'+esc(t.product)+' — água desligada"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/><path d="M4 4l16 16"/></svg><span data-cd="'+id+'">'+(late?"Ligar!":fmtDur(t.waterUntil-Date.now()))+'</span></span>'}

/* ================= Shell ================= */
var root=$("root");
function render(){
  root.innerHTML='<div class="app">'+
   '<header class="top"><div class="brand"><img class="logo-mark" src="logo-mark.svg" alt="" width="34" height="34">MyWorkGuru</div>'+
    '<nav class="sections">'+TABS.map(function(t){return (t.k==="lt"?'<span class="nav-sep"></span>':'')+'<button data-tab="'+t.k+'"'+(t.k==="mapa"?' class="nav-main"':'')+'>'+(t.k==="mapa"?MAP_ICON:'')+t.label+(t.k==="lt"?'<span class="nbadge" data-nb style="display:none"></span>':'')+(t.k==="racoes"?'<span class="nbadge low" data-nf style="display:none"></span>':'')+(t.k==="posturas"?'<span class="nbadge spawnb" data-ns style="display:none"></span>':'')+'</button>'}).join("")+'</nav>'+
    '<div class="spacer"></div><a class="central-link" href="central.html" target="_blank" rel="noopener" title="Consultar e exportar para Excel (computador)"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg>Central</a><div class="savestate" id="save"><i></i><span>A ligar…</span></div>'+
    '<button class="userbtn" id="userBtn" title="Conta"><span class="uav">'+esc(((me&&me.name)||"?").trim().charAt(0).toUpperCase())+'</span><span class="unm">'+esc((me&&me.name)||"")+(readOnly?' · só leitura':'')+'</span><span class="nbadge low" data-nt style="display:none"></span></button>'+
    '<button class="iconbtn" id="themeBtn" title="Tema claro/escuro"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg></button></header>'+
   '<main id="view"></main>'+
   '<nav class="tabbar">'+tabbarHTML()+'</nav>'+
  '</div><div class="toast" id="toast"></div>';
  idleSave();updateTeamBadge();
  $("userBtn").onclick=openAccount;
  $("themeBtn").onclick=function(){ui.theme=document.documentElement.getAttribute("data-theme")==="dark"?"light":"dark";saveUI();applyTheme()};
  document.querySelectorAll("nav.sections [data-tab]").forEach(function(b){b.onclick=function(){setTab(b.dataset.tab)}});bindTabbar();
  renderView();updateNavBadge();updateFeedBadge();
}
function tabBtn(t){return t.k==="mapa"?'<button data-tab="mapa" class="tb-main" aria-label="Mapa"><span class="tb-ring">'+MAP_ICON+'</span><span class="tl">Mapa</span></button>':'<button data-tab="'+t.k+'">'+t.icon+'<span class="tl">'+(TAB_SHORT[t.k]||t.label)+'</span>'+(t.k==="lt"?'<span class="nbadge" data-nb style="display:none"></span>':'')+(t.k==="racoes"?'<span class="nbadge low" data-nf style="display:none"></span>':'')+(t.k==="posturas"?'<span class="nbadge spawnb" data-ns style="display:none"></span>':'')+'</button>'}
/* Barra do telemóvel: cinco lugares iguais, Mapa em destaque ao centro */
function tabbarHTML(){return TABBAR_ORDER.map(function(k){
  if(k==="more")return '<button data-more class="tb-more'+(MORE_TABS.indexOf(ui.tab)>=0?' on':'')+'" aria-label="Mais separadores">'+(MORE_TABS.indexOf(ui.tab)>=0?TABS.filter(function(t){return t.k===ui.tab})[0].icon:MORE_ICON)+'<span class="tl">'+(MORE_TABS.indexOf(ui.tab)>=0?(TAB_SHORT[ui.tab]||ui.tab):'Mais')+'</span></button>';
  return tabBtn(TABS.filter(function(t){return t.k===k})[0])}).join("")}
function bindTabbar(){document.querySelectorAll("nav.tabbar [data-tab]").forEach(function(b){b.onclick=function(){setTab(b.dataset.tab)}});var mb=document.querySelector("nav.tabbar [data-more]");if(mb)mb.onclick=openMore}
function openMore(){
  var m=$("moremenu");if(m){m.remove();return}
  m=document.createElement("div");m.id="moremenu";
  m.innerHTML='<div class="mm-back"></div><div class="mm-sheet" role="menu"><div class="mm-grab"></div>'+MORE_TABS.map(function(k){var t=TABS.filter(function(x){return x.k===k})[0];
    return '<button class="mm-item'+(ui.tab===k?' on':'')+'" data-go="'+k+'"><span class="mm-ic">'+t.icon+'</span><span class="mm-tx"><b>'+t.label+'</b><small>'+MORE_DESC[k]+'</small></span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button>'}).join("")+'<a class="mm-item" href="central.html" target="_blank" rel="noopener"><span class="mm-ic"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg></span><span class="mm-tx"><b>Central</b><small>Consultar tudo e exportar para Excel (melhor no computador)</small></span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg></a></div>';
  document.body.appendChild(m);requestAnimationFrame(function(){m.classList.add("open")});
  function close(){m.classList.remove("open");setTimeout(function(){m.remove()},200)}
  m.querySelector(".mm-back").onclick=close;
  m.querySelectorAll("[data-go]").forEach(function(b){b.onclick=function(){close();setTab(b.dataset.go)}});
}
function setTab(k,keepSel){
  if(k!=="mapa"&&dOpen)closeDiary();
  if(dirty)saveDraft(true);
  ui.tab=k;saveUI();if(!keepSel){selected=null}
  setHash(k==="mapa"?(selected||""):tabHash(k));
  renderView();window.scrollTo(0,0);
}
function setHash(h){try{history.replaceState(null,"",h?"#"+h:location.pathname+location.search)}catch(e){location.hash=h}}
function renderView(){
  var tb=document.querySelector("nav.tabbar");if(tb){tb.innerHTML=tabbarHTML();bindTabbar();updateNavBadge();updateFeedBadge();updatePostBadge()}
  document.querySelectorAll("[data-tab]").forEach(function(b){b.classList.toggle("on",b.dataset.tab===ui.tab)});
  if(ui.tab==="lt")viewLT();else if(ui.tab==="racoes")viewFeed();else if(ui.tab==="transf")viewTransfers();else if(ui.tab==="fichas")viewFichas();else if(ui.tab==="posturas")viewPosturas();else viewMap();
}
function refreshAll(){renderView();updateNavBadge();updatePostBadge()}

/* ================= Quadro (mapa) com pan/zoom ================= */
var cam=null,camKey="";
function boardHTML(){
  return '<div class="board" id="board">'+
    '<div class="zone interior" style="left:595px;top:30px;width:385px;height:410px"><span class="zlabel">Interior</span></div>'+
    '<div class="wall" style="left:786px;top:58px;width:3px;height:362px"></div>'+
    '<div class="area-label" style="left:420px;top:40px">Exterior</div>'+
    '<div class="area-label" style="left:20px;top:455px">PP</div>'+
    '<div class="area-label" style="left:478px;top:455px">P</div>'+
    '<div class="wall" style="left:451px;top:472px;width:3px;height:144px;opacity:.6"></div>'+
    '<div class="wall" style="left:451px;top:648px;width:3px;height:86px;opacity:.6"></div>'+
    TANKS.map(function(t){return tankHTML(t)}).join("")+'</div>';
}
function tankHTML(t){
  var d=peek(t.id),cd=cleanedThisWeek(t.id),cls="tank st-"+d.status+cleanCls(t.id),sub=d.species||"";
  if(activeTreat(t.id))cls+=" treating";if(spawnOf(t.id))cls+=" spawning";if(selected===t.id)cls+=" sel";if(!matches(t))cls+=" dim";if(t.w<80&&t.label.length>5)cls+=" tight";
  var aria=t.label+" — "+STL[d.status]+(cd?", limpo esta semana":", por limpar");
  return '<button class="'+cls+'" data-id="'+t.id+'" style="left:'+t.x+'px;top:'+t.y+'px;width:'+t.w+'px;height:'+t.h+'px" aria-label="'+esc(aria)+'"><span class="tdot"></span>'+badgeHTML(t.id)+spawnBadge(t.id)+'<span class="tid">'+esc(t.label)+'</span><span class="tsub'+(sub?'':' none')+'">'+(sub?esc(sub):'sem espécie')+'</span></button>';
}
function mapHTML(){
  return '<div class="mapwrap" id="mapwrap">'+boardHTML()+
   '<div class="maphint">Arraste para mover · roda/pinça para zoom</div>'+
   '<div class="zoomctl"><button id="zin" aria-label="Aproximar">+</button><button id="zout" aria-label="Afastar">−</button><button id="zfit" aria-label="Ajustar" title="Ajustar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button></div></div>';
}
function applyCam(){var b=$("board");if(b&&cam)b.style.transform="translate("+cam.x+"px,"+cam.y+"px) scale("+cam.s+")"}
function storeCam(){var w=$("mapwrap");if(!w||!cam)return;ui.cams[camKey]={x:cam.x,y:cam.y,s:cam.s,w:w.clientWidth,h:w.clientHeight};saveUI()}
var camSaveT;function storeCamSoon(){clearTimeout(camSaveT);camSaveT=setTimeout(storeCam,400)}
function fit(){
  var w=$("mapwrap");if(!w)return;var W=w.clientWidth,H=w.clientHeight,pad=16,s=Math.min((W-pad*2)/1000,(H-pad*2)/750);
  cam={s:s,x:(W-1000*s)/2,y:(H-750*s)/2};applyCam();storeCamSoon();
}
function zoomAt(f,cx,cy){
  var w=$("mapwrap");if(!w||!cam)return;var r=w.getBoundingClientRect();if(cx==null){cx=r.width/2;cy=r.height/2}
  var ns=Math.max(.25,Math.min(3.5,cam.s*f));f=ns/cam.s;cam.x=cx-(cx-cam.x)*f;cam.y=cy-(cy-cam.y)*f;cam.s=ns;applyCam();storeCamSoon();
}
function setupMap(key,onTap){
  var w=$("mapwrap");camKey=key;
  var sv=ui.cams[key];
  if(sv&&Math.abs(sv.w-w.clientWidth)<2&&Math.abs(sv.h-w.clientHeight)<2){cam={x:sv.x,y:sv.y,s:sv.s};applyCam()}else fit();
  var pts={},start=null,moved=0,pinch=null;
  w.addEventListener("pointerdown",function(e){
    if(e.target.closest(".zoomctl"))return;
    pts[e.pointerId]={x:e.clientX,y:e.clientY};try{w.setPointerCapture(e.pointerId)}catch(_){}
    var ids=Object.keys(pts);
    if(ids.length===1){start={x:e.clientX,y:e.clientY,vx:cam.x,vy:cam.y};moved=0;pinch=null}
    else if(ids.length===2){var a=pts[ids[0]],b=pts[ids[1]];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),s:cam.s};moved=99}
  });
  w.addEventListener("pointermove",function(e){
    if(!pts[e.pointerId])return;pts[e.pointerId]={x:e.clientX,y:e.clientY};
    var ids=Object.keys(pts),r=w.getBoundingClientRect();
    if(ids.length===2&&pinch){var a=pts[ids[0]],b=pts[ids[1]],d=Math.hypot(a.x-b.x,a.y-b.y);zoomAt((pinch.s*d/pinch.d)/cam.s,(a.x+b.x)/2-r.left,(a.y+b.y)/2-r.top)}
    else if(start){var dx=e.clientX-start.x,dy=e.clientY-start.y;moved=Math.max(moved,Math.abs(dx)+Math.abs(dy));if(moved>6){cam.x=start.vx+dx;cam.y=start.vy+dy;applyCam()}}
  });
  function end(e){
    var wasTap=moved<=6&&Object.keys(pts).length===1;delete pts[e.pointerId];
    if(wasTap&&e.type==="pointerup"){var el=document.elementFromPoint(e.clientX,e.clientY),t=el&&el.closest(".tank");if(t)onTap(t.dataset.id)}
    if(moved>6)storeCamSoon();
    var ids=Object.keys(pts);
    if(ids.length===1){var p=pts[ids[0]];start={x:p.x,y:p.y,vx:cam.x,vy:cam.y};pinch=null}
    if(!ids.length){start=null;pinch=null}
  }
  w.addEventListener("pointerup",end);w.addEventListener("pointercancel",end);
  w.addEventListener("wheel",function(e){e.preventDefault();var r=w.getBoundingClientRect();zoomAt(Math.exp(-e.deltaY*0.0015),e.clientX-r.left,e.clientY-r.top)},{passive:false});
  w.addEventListener("keydown",function(e){var t=e.target.closest&&e.target.closest(".tank");if(t&&(e.key==="Enter"||e.key===" ")){e.preventDefault();onTap(t.dataset.id)}});
  $("zin").onclick=function(){zoomAt(1.3)};$("zout").onclick=function(){zoomAt(1/1.3)};$("zfit").onclick=fit;
}
function centerOn(id){
  var t=BYID[id],w=$("mapwrap");if(!t||!w||!cam)return;
  var r=w.getBoundingClientRect(),x=(t.x+t.w/2)*cam.s+cam.x,y=(t.y+t.h/2)*cam.s+cam.y;
  if(x<40||x>r.width-40||y<40||y>r.height-40){cam.x+=r.width/2-x;cam.y+=r.height/2-y;applyCam()}
}

/* ================= Separador: MAPA (ver · limpar · tratar) ================= */
var selected=null,filterStatus=null,query="",dirty=false;
function matches(t){
  var d=peek(t.id);if(filterStatus&&d.status!==filterStatus)return false;
  if(query){var q=query.toLowerCase().replace(/\s+/g,""),hay=(t.id+t.label+" "+(d.species||"")+" "+(d.content||"")+" "+(d.notes||"")).toLowerCase().replace(/\s+/g,"");if(hay.indexOf(q)<0)return false}
  return true;
}
function needsClean(id){return peek(id).status!=="empty"}
function cleanTotal(){return TANKS.filter(function(t){return needsClean(t.id)}).length}
function cleanCount(){return TANKS.filter(function(t){return needsClean(t.id)&&cleanedThisWeek(t.id)}).length}
function cleanCls(id){return !needsClean(id)?" cl-na":(cleanedThisWeek(id)?" cl-done":" cl-todo")}
function viewMap(){
  var v=$("view");
  v.innerHTML='<div class="pagehead"><div><h1>Tanques</h1><p>Toque num tanque para ver o estado, marcar a limpeza ou iniciar um tratamento.</p></div></div>'+dBtnHtml()+
   seedBanner()+'<div class="stats" id="stats"></div>'+
   '<div class="toolbar"><label class="search"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="q" type="search" placeholder="Procurar tanque ou espécie" autocomplete="off"></label>'+
   '<div class="seg" id="viewSeg"><button data-v="map">Mapa</button><button data-v="list">Lista</button></div>'+
   '<div class="legend"><span><i style="background:color-mix(in srgb,var(--cdone) 35%,var(--surface))"></i>Limpo esta semana</span><span><i style="background:color-mix(in srgb,var(--ctodo) 40%,var(--surface))"></i>Falta limpar</span><span><i style="background:var(--surface)"></i>Vazio</span><span class="leg-spawn" id="legspawn"'+(spawnCount()?'':' hidden')+'>'+EGG_ICON+'Desova</span><span class="hcount" id="hcount">'+cleanCount()+'/'+cleanTotal()+'</span></div></div>'+
   '<div class="layout" id="layout"><div id="mainview"></div><div id="panelslot"></div></div>';
  var q=$("q");q.value=query;q.addEventListener("input",function(){query=q.value.trim();refreshMapFilters()});
  q.addEventListener("keydown",function(e){if(e.key==="Enter"){var r=TANKS.filter(matches);if(r.length){select(r[0].id);q.blur()}}});
  document.querySelectorAll("#viewSeg button").forEach(function(b){b.onclick=function(){ui.view=b.dataset.v;saveUI();renderMapMain()}});
  renderStats();renderMapMain();renderPanel();bindSeed();bindDBtn();ensureDToday();
}
function onTankTap(id){select(id)}
function renderStats(){
  var c={};STATUSES.forEach(function(s){c[s.k]=0});TANKS.forEach(function(t){c[peek(t.id).status]++});
  var el=$("stats");if(!el)return;
  el.innerHTML='<button class="stat'+(filterStatus?'':' on')+'" data-s=""><b>'+TANKS.length+'</b>Todos</button>'+
   STATUSES.map(function(s){return '<button class="stat st-'+s.k+(filterStatus===s.k?' on':'')+'" data-s="'+s.k+'"><span class="dot" style="background:var(--st)"></span><b>'+c[s.k]+'</b>'+s.label+'</button>'}).join("");
  el.querySelectorAll(".stat").forEach(function(b){b.onclick=function(){filterStatus=b.dataset.s||null;renderStats();refreshMapFilters()}});
}
function refreshMapFilters(){if(ui.view==="map")document.querySelectorAll(".tank").forEach(function(el){el.classList.toggle("dim",!matches(BYID[el.dataset.id]))});else renderMapList()}
function renderMapMain(){
  document.querySelectorAll("#viewSeg button").forEach(function(b){b.classList.toggle("on",b.dataset.v===ui.view)});
  if(ui.view==="map"){$("mainview").innerHTML=mapHTML();setupMap("status",onTankTap)}else renderMapList();
}
function renderMapList(){
  var html="";
  GROUPS.forEach(function(g){
    var list=TANKS.filter(function(t){return t.group===g.k}).filter(matches).sort(natural);if(!list.length)return;
    html+='<div class="group"><h3>'+g.t+'<span>'+list.length+'</span></h3><div class="cards">'+list.map(function(t){
      var d=peek(t.id),cd=cleanedThisWeek(t.id),cls="card st-"+d.status+cleanCls(t.id)+(selected===t.id?" sel":"");
      return '<div class="'+cls+'" style="padding-right:12px" data-id="'+t.id+'" role="button" tabindex="0"><div class="tid"><span class="cdot" title="'+STL[d.status]+'"></span>'+esc(t.label)+'</div><div class="tsub'+(d.species?'':' none')+'">'+(d.species?esc(d.species):'sem espécie')+'</div>'+(d.status!=="ok"?'<div class="tst">'+STL[d.status]+'</div>':'')+badgeHTML(t.id)+spawnBadge(t.id)+'</div>'}).join("")+'</div></div>';
  });
  var mv=$("mainview");mv.innerHTML=html||'<p class="empty">Nenhum tanque corresponde ao filtro.</p>';
  mv.querySelectorAll(".card").forEach(function(c){c.onclick=function(){select(c.dataset.id)};c.onkeydown=function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();select(c.dataset.id)}}});
}
function refreshTank(id){
  if(ui.tab!=="mapa")return;
  if(ui.view==="map")replaceTank(id);else renderMapList();
  renderStats();
  var hc=$("hcount");if(hc)hc.textContent=cleanCount()+"/"+cleanTotal();
  var ls=$("legspawn");if(ls)ls.hidden=!spawnCount();updatePostBadge();
}
function updateTankEl(id){refreshTank(id)}
function replaceTank(id){var el=document.querySelector('.tank[data-id="'+id+'"]');if(el){var tmp=document.createElement("div");tmp.innerHTML=tankHTML(BYID[id]);el.replaceWith(tmp.firstChild)}}
function toggleClean(id){var on=!cleanedThisWeek(id);setCleaned(id,on);refreshTank(id)}
/* painel (modo ver) */
function select(id){
  if(ui.tab!=="mapa"){selected=id;setTab("mapa",true);setHash(id);return}
  if(dirty&&selected&&selected!==id)saveDraft(true);
  selected=id;dirty=false;setHash(id);
  document.querySelectorAll(".tank,.card").forEach(function(el){el.classList.toggle("sel",el.dataset.id===id)});
  renderPanel();if(ui.view==="map")centerOn(id);
}
function closePanel(){
  if(dirty)saveDraft(true);selected=null;dirty=false;setHash("");
  document.querySelectorAll(".sel").forEach(function(el){el.classList.remove("sel")});renderPanel();
}
function speciesList(){var m={};Object.keys(state.tanks).forEach(function(k){var v=state.tanks[k].species;if(v)m[v]=1});return Object.keys(m).sort(function(a,b){return a.localeCompare(b,"pt")})}
function renderPanel(){
  var slot=$("panelslot"),layout=$("layout");if(!slot)return;
  if(!selected||!BYID[selected]){slot.innerHTML="";var was=layout.classList.contains("withpanel");layout.classList.remove("withpanel");if(was&&ui.view==="map"&&!isMobile())setTimeout(fit,0);return}
  var wasOpen=layout.classList.contains("withpanel");layout.classList.add("withpanel");
  var id=selected,t=BYID[id],d=peek(id),log=(d.log||[]).slice().reverse();
  var cd=cleanedThisWeek(id),lc=lastClean(id),at=activeTreat(id),lastT=(d.treatments||[]).slice(-1)[0];
  var cleanBox=!needsClean(id)?'':'<span class="lbl">Limpeza semanal</span><div class="cleanbox '+(cd?'done':'todo')+'"><div class="ct">'+(cd?'✓ Limpo esta semana':'Falta limpar esta semana')+'</div>'+
     '<div class="cm">'+(lc?'Última limpeza: '+fmt(lc):'Ainda sem limpezas registadas')+'</div>'+
     (cd?'<button class="btn ghost" id="cl-undo">Anular limpeza desta semana</button>':'<button class="btn green" id="cl-do">Marcar como limpo</button>')+
     '<div class="cl-past"><button class="linkbtn" id="cl-past-t">'+(cd?'Registar outra limpeza noutro dia':'Foi noutro dia?')+'</button>'+
       '<div id="cl-past-f" class="cl-past-f" hidden><input id="cl-when" type="datetime-local" value="'+localDT(Date.now())+'" max="'+localDT(Date.now()+60000)+'"><button class="btn green sm" id="cl-past-ok">Registar</button>'+
       '<div class="cm" id="cl-past-h" style="margin:6px 0 0"></div></div></div>'+
     '</div>';
  var treatBox='<span class="lbl">Tratamento</span>';
  if(at){var late=isLate(at);
    treatBox+='<div class="treatbox'+(late?' late':'')+'" data-lt="'+id+'"><div class="ct">'+esc(at.product)+(at.dose?' · '+esc(at.dose):'')+(at.qty!=null?' · '+qtyTxt(at.qty):'')+'</div>'+
      '<div class="cm">Água desligada às '+hhmm(at.start)+' · ligar às <b>'+hhmm(at.waterUntil)+'</b></div>'+
      '<div class="countdown" data-cd="'+id+'" data-long="1">'+(late?'Atrasado '+fmtDur(at.waterUntil-Date.now()):fmtDur(at.waterUntil-Date.now()))+'</div>'+
      '<div class="row" style="flex-wrap:wrap;margin-top:6px"><button class="btn green" id="t-on" style="flex:1">Água ligada</button><button class="btn ghost" id="t-cancel">Cancelar</button></div>'+
      '<a class="linkbtn" href="'+gcalLink([id],at)+'" target="_blank" rel="noopener">Lembrete no Google Calendar</a></div>';
  }else treatBox+='<div style="margin-bottom:18px"><button class="btn purple" id="t-new">+ Novo tratamento</button><div class="meta" style="margin-top:6px">'+(lastT?'Último: '+esc(lastT.product)+' · '+fmt(lastT.start):'Sem tratamentos registados')+'</div></div>';
  var sp=spawnOf(id),lastSp=(d.spawns||[]).filter(function(x){return lotsBetween(id,x.start,x.end).length}).slice(-1)[0],spawnBox='';
  if(d.status!=="empty"||sp){
    spawnBox='<span class="lbl">Desova / posturas</span>';
    if(sp)spawnBox+='<div class="spawnbox"><div class="ct">'+EGG_ICON.replace('width="12" height="12"','width="18" height="18"')+' Há posturas / ovos</div><div class="cm">Desde '+fmt(sp.since)+' · '+(spawnDays(sp)?spawnDays(sp)+(spawnDays(sp)===1?' dia':' dias'):'hoje')+(sp.by?' · por '+esc(sp.by):'')+'</div>'+(sp.note?'<div class="cm" style="color:var(--text)">'+esc(sp.note)+'</div>':'')+
      (function(){var r=epgPeriod(id);return r.n?'<div class="cm" style="color:var(--text)">Ovos em 1 g (média do período): <b>'+nf(Math.round(r.mean),0)+'</b> · '+r.n+(r.n===1?' dia':' dias')+'</div>'+epgDaysHTML(r):''})()+
      '<div class="row" style="flex-wrap:wrap"><button class="btn spawn" id="sp-lots" style="flex:1;justify-content:center">Recolhas de ovos e taxas'+((d.eggLots||[]).length?' ('+d.eggLots.length+')':'')+'</button><button class="btn ghost" id="sp-end">Terminou a desova</button></div></div>';
    else spawnBox+='<div style="margin-bottom:18px"><button class="btn spawn" id="sp-new">'+EGG_ICON.replace('width="12" height="12"','width="16" height="16"')+' Assinalar desova</button>'+
      '<div id="sp-form" class="sp-form" hidden><div class="formgrid"><div class="field"><label class="lbl" for="sp-when">Desde</label><input id="sp-when" type="datetime-local" value="'+localDT(Date.now())+'" max="'+localDT(Date.now()+60000)+'"></div>'+
      '<div class="field"><label class="lbl" for="sp-note">Nota (opcional)</label><input id="sp-note" maxlength="80" placeholder="Ex.: ovos flutuantes, ~200 ml"></div></div><div class="row"><button class="btn spawn" id="sp-ok" style="flex:1">Confirmar</button><button class="btn ghost" id="sp-cancel">Cancelar</button></div></div>'+
      ((d.eggLots||[]).length?'<button class="linkbtn" id="sp-lots" style="display:block;margin-top:8px">Ver recolhas de ovos ('+d.eggLots.length+')</button>':'')+
      '<div class="meta" style="margin-top:6px">'+(lastSp?'Última: '+new Date(lastSp.start).toLocaleDateString("pt-PT")+' a '+new Date(lastSp.end).toLocaleDateString("pt-PT"):'Sem desovas registadas')+'</div></div>';
  }
  slot.innerHTML=(isMobile()?'<div class="sheet-backdrop" id="bd"></div>':'')+
  '<aside class="panel"><div class="phead"><div style="flex:1"><h2>'+esc(t.label)+'</h2><span class="badge">'+(t.zone==="interior"?"Interior":"Exterior")+' · grupo '+t.group+'</span></div>'+
   '<button class="iconbtn" id="pclose" aria-label="Fechar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>'+
   '<div class="pbody">'+
    '<span class="lbl">Estado</span><div class="statuses">'+STATUSES.map(function(s){return '<button class="sbtn st-'+s.k+(d.status===s.k?' on':'')+'" data-s="'+s.k+'"><i></i>'+s.label+'</button>'}).join("")+'</div>'+
    cleanBox+treatBox+spawnBox+sampleBoxHTML(id)+
    '<span class="lbl">Peixe</span><div style="margin-bottom:18px"><div class="row" style="flex-wrap:wrap"><button class="btn ghost" id="x-from-panel">⇄ Transferir peixe</button>'+(t.group==="R"?'<button class="btn ghost" id="fi-from-panel">Ficha do peixe</button>':'')+'</div>'+(function(){var L=(d.log||[]).filter(function(l){return /^Transferência [→←]/.test(l.text)}).slice(-1)[0];return L?'<div class="meta" style="margin-top:6px">Última: '+esc(L.text.replace(/^Transferência /,""))+' · '+fmt(L.t)+'</div>':''})()+'</div>'+
    '<div class="field"><label class="lbl" for="fsp">Espécie</label><input id="fsp" maxlength="40" list="splist" placeholder="Ex.: Robalo, Dourada…" value="'+esc(d.species)+'"><datalist id="splist">'+speciesList().map(function(x){return '<option value="'+esc(x)+'">'}).join("")+'</datalist></div>'+
    '<div class="field"><label class="lbl" for="fvol">Volume do tanque cheio <small>(L)</small></label><input id="fvol" inputmode="decimal" autocomplete="off" placeholder="Ex.: 2500" value="'+nfx(d.vol,0)+'"></div>'+
    '<div class="field"><label class="lbl" for="fc">Lote / conteúdo</label><input id="fc" maxlength="80" placeholder="Ex.: lote 2311" value="'+esc(d.content)+'"></div>'+
    '<div class="field"><label class="lbl" for="fn">Notas</label><textarea id="fn" placeholder="Observações sobre este tanque">'+esc(d.notes)+'</textarea></div>'+
    '<div class="row" style="justify-content:space-between;margin-bottom:20px"><span class="meta">Atualizado: '+fmt(d.updatedAt)+'</span><button class="btn" id="fsave" disabled>Guardar</button></div>'+
    '<details class="histd" id="histd"'+(histOpenFor===id?' open':'')+'><summary><span>Histórico</span><b>'+log.length+'</b><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></summary>'+
    '<div class="row"><input id="lognew" style="flex:1;min-width:0;border:1px solid var(--line);background:var(--bg);border-radius:10px;padding:10px 12px;outline:none" placeholder="Adicionar registo…" maxlength="200"><button class="btn ghost" id="logadd">Adicionar</button></div>'+
    (log.length?'<ul class="log">'+log.slice(0,40).map(function(l){return '<li><time>'+fmt(l.t)+(l.by?' · '+esc(l.by):'')+'</time>'+esc(l.text)+'</li>'}).join("")+'</ul>':'<p class="empty" style="margin-top:10px">Sem registos ainda.</p>')+
   '</details></div></aside>';
  if(!wasOpen&&ui.view==="map"&&!isMobile())setTimeout(function(){fit();centerOn(id)},0);
  $("histd").addEventListener("toggle",function(){histOpenFor=this.open?id:null});
  $("pclose").onclick=closePanel;var bd=$("bd");if(bd)bd.onclick=closePanel;
  slot.querySelectorAll(".sbtn").forEach(function(b){b.onclick=function(){
    var td=tankData(id);if(td.status===b.dataset.s)return;captureDraft(td);
    var prev=td.status;td.status=b.dataset.s;td.updatedAt=Date.now();logTo(td,"Estado: "+STL[prev]+" → "+STL[td.status]);
    var auto=false;if(prev==="clean"&&td.status!=="empty"&&!cleanedThisWeek(id)){td.cleans=td.cleans||[];td.cleans.push(Date.now());logTo(td,"Limpeza registada (fim de Em limpeza)");auto=true}
    persist(t.label+": "+STL[td.status]+(auto?" · marcado como limpo":""));refreshTank(id);renderPanel();
  }});
  if($("cl-do"))$("cl-do").onclick=function(){captureDraft(tankData(id));setCleaned(id,true);refreshTank(id);renderPanel()};
  if($("cl-past-t"))$("cl-past-t").onclick=function(){var f=$("cl-past-f");f.hidden=!f.hidden;if(!f.hidden)pastHint()};
  function pastWhen(){var v=$("cl-when").value,d=v?new Date(v):null;return d&&!isNaN(d)?d.getTime():0}
  function pastHint(){var t=pastWhen(),h=$("cl-past-h"),ok=$("cl-past-ok");if(!h)return;
    if(!t){h.textContent="Escolha a data e hora.";ok.disabled=true;return}
    if(t>Date.now()+60000){h.textContent="⚠ A data não pode ser no futuro.";ok.disabled=true;return}
    ok.disabled=false;h.textContent=t>=weekStart(Date.now())?"Conta para a limpeza desta semana.":"É de uma semana anterior: fica no histórico, mas não conta para esta semana."}
  if($("cl-when")){$("cl-when").oninput=pastHint;$("cl-when").onchange=pastHint}
  if($("cl-past-ok"))$("cl-past-ok").onclick=function(){var t=pastWhen();if(!t||t>Date.now()+60000)return;captureDraft(tankData(id));setCleaned(id,true,false,t);refreshTank(id);renderPanel()};
  if($("cl-undo"))$("cl-undo").onclick=function(){captureDraft(tankData(id));setCleaned(id,false);refreshTank(id);renderPanel()};
  if($("t-new"))$("t-new").onclick=function(){captureDraft(tankData(id));openTreatModal([id])};
  if($("sp-new"))$("sp-new").onclick=function(){if(readOnly){toast("Só leitura — não tem permissão para alterar");return}this.hidden=true;$("sp-form").hidden=false};
  if($("sp-cancel"))$("sp-cancel").onclick=function(){$("sp-form").hidden=true;$("sp-new").hidden=false};
  if($("sp-ok"))$("sp-ok").onclick=function(){var v=$("sp-when").value,w=v?new Date(v).getTime():Date.now();if(!(w>0))w=Date.now();if(w>Date.now()+60000){toast("A data não pode ser no futuro");return}captureDraft(tankData(id));startSpawn(id,w,$("sp-note").value.trim())};
  if($("smp-new"))$("smp-new").onclick=function(){captureDraft(tankData(id));openSample(id,null)};
  if($("smp-scan"))$("smp-scan").onclick=function(){captureDraft(tankData(id));startSampleScan(id)};
  if($("smp-list"))$("smp-list").onclick=function(){captureDraft(tankData(id));openSamples(id)};
  document.querySelectorAll("[data-smpopen]").forEach(function(b){b.onclick=function(){captureDraft(tankData(id));openSample(id,b.dataset.smpopen)}});
  if($("sp-lots"))$("sp-lots").onclick=function(){captureDraft(tankData(id));openEggLots(id)};
  if($("sp-end"))$("sp-end").onclick=function(){if(readOnly){toast("Só leitura — não tem permissão para alterar");return}captureDraft(tankData(id));endSpawn(id)};
  if($("x-from-panel"))$("x-from-panel").onclick=function(){captureDraft(tankData(id));openTransfer(id)};
  if($("fi-from-panel"))$("fi-from-panel").onclick=function(){captureDraft(tankData(id));openFicha(id)};
  if($("t-on"))$("t-on").onclick=function(){captureDraft(tankData(id));waterOn(id);showAlert();refreshTank(id);renderPanel();updateNavBadge()};
  if($("t-cancel"))$("t-cancel").onclick=function(){var b=$("t-cancel");if(!b.dataset.c){b.dataset.c=1;b.textContent="Confirmar cancelar";b.className="btn danger";return}captureDraft(tankData(id));cancelTreatment(id);showAlert();refreshTank(id);renderPanel();updateNavBadge()};
  var fc=$("fc"),fn=$("fn"),fs=$("fsave"),fsp=$("fsp"),fvol=$("fvol");
  function mark(){dirty=(fsp.value.trim()!==(d.species||""))||(fc.value.trim()!==(d.content||""))||(fn.value!==(d.notes||""))||(fvol.value.trim()!==nfx(d.vol,0));fs.disabled=!dirty}
  fc.oninput=mark;fn.oninput=mark;fsp.oninput=mark;fvol.oninput=mark;
  fsp.addEventListener("keydown",function(e){if(e.key==="Enter"&&dirty)saveDraft(false)});
  fs.onclick=function(){saveDraft(false)};
  var ln=$("lognew");
  function addLog(){var v=ln.value.trim();if(!v)return;var td=tankData(id);captureDraft(td);logTo(td,v);td.updatedAt=Date.now();persist("Registo adicionado");renderPanel()}
  $("logadd").onclick=addLog;ln.addEventListener("keydown",function(e){if(e.key==="Enter")addLog()});
}
function captureDraft(td){
  if(!dirty)return;var fc=$("fc"),fn=$("fn"),fsp=$("fsp");
  if(fsp)td.species=fsp.value.trim();if(fc)td.content=fc.value.trim();if(fn)td.notes=fn.value;
  var fv=$("fvol");if(fv){var x=parseFloat(fv.value.replace(",","."));if(x>0&&x!==td.vol){logTo(td,"Volume do tanque: "+nfx(x,0)+" L"+(td.vol?" (era "+nfx(td.vol,0)+" L)":""));td.vol=x}else if(!fv.value.trim()&&td.vol)td.vol=null}dirty=false;
}
function saveDraft(silent){
  if(!$("fc")||!selected)return;var td=tankData(selected);dirty=true;captureDraft(td);td.updatedAt=Date.now();
  var id=selected;persist(silent?null:"Guardado");refreshTank(id);if(!silent)renderPanel();
}

/* ================= Janela "Novo tratamento" ================= */
var tform=null;
/* Dose em ppm (= mL por 1000 L) × volume de água → quantidade de produto */
function ppmOf(d){var m=String(d||"").replace(",",".").match(/(\d+(?:\.\d+)?)/);return m?parseFloat(m[1]):null}
function treatQty(dose,vol){var p=ppmOf(dose),v=parseFloat(String(vol==null?"":vol).replace(",","."));return p!=null&&v>0?p*v/1000:null}
function qtyTxt(q){return q==null?"":(q>=1000?nf(q/1000,q>=10000?1:2)+" L":nf(q,q<10?1:0)+" mL")}
function lastTreatVol(id){var d=peek(id),A=(d.treatments||[]).concat(d.treat?[d.treat]:[]).filter(function(t){return t.vol>0}).sort(function(a,b){return b.start-a.start});return A.length?A[0].vol:null}
function openTreatModal(ids){unlockAudio();tform={ids:ids,product:"",dose:"",vol:ids.length===1&&(tankVol(ids[0])||lastTreatVol(ids[0]))||"",tv:ids.length===1?tankVol(ids[0]):null,water:0,notes:"",other:false,more:false,start:Date.now()};renderTreatModal()}
function tPast(){return tform.start&&Date.now()-tform.start>5*60000}
function tDone(){var w=+tform.water||0;return w>0&&tform.start+w*60000<=Date.now()}
function closeTreatModal(){tform=null;var m=$("tmodal");if(m)m.remove()}
function hintText(){var w=+tform.water||0;
  if(tform.start>Date.now()+60000)return "⚠ A data e hora não podem ser no futuro.";
  if(tDone())return "O tratamento foi em "+fmt(tform.start)+": como o tempo de paragem ("+w+" min) já passou, fica registado como concluído, sem temporizador.";
  if(w>0)return (tPast()?"Início em "+fmt(tform.start)+". ":"")+"Arranca um temporizador até às "+hhmm(tform.start+w*60000)+" e avisa quando for para voltar a ligar a água.";
  return "Sem paragem de água: o tratamento fica só registado no histórico"+(tPast()?" com a data "+fmt(tform.start):"")+".";}
function qtyHTML(){var q=treatQty(tform.dose,tform.vol),n=tform.ids.length;
  if(q==null)return '<span>Quantidade de produto</span><b class="muted">—</b><small>Indique a dose (ppm) e o volume de água: 1 ppm = 1 mL por 1000 L</small>';
  return '<span>Quantidade a usar'+(n>1?' por tanque':'')+'</span><b>'+qtyTxt(q)+'</b><small>'+nf(ppmOf(tform.dose),ppmOf(tform.dose)%1?1:0)+' ppm × '+nf(+String(tform.vol).replace(",","."),0)+' L ÷ 1000'+(n>1?' · total '+n+' tanques: '+qtyTxt(q*n):'')+' · em pó: o mesmo valor em g</small>'}
function canStart(){return !!(tform.product&&tform.ids.length)&&!(tform.start>Date.now()+60000)}
function startLabel(){var w=+tform.water||0,n=tform.ids.length;return(w>0&&!tDone()?"Iniciar e parar água":"Registar tratamento")+(n>1?" ("+n+" tanques)":"")}
function pickerHTML(){
  var f=tform;
  if(!f.more)return '<button class="linkbtn" id="t-more" style="margin:-4px 0 6px">+ Aplicar também a outros tanques</button>';
  return '<span class="lbl">Tanques ('+f.ids.length+')</span>'+GROUPS.map(function(g){var list=TANKS.filter(function(t){return t.group===g.k}).sort(natural);
     return '<div class="pick"><div class="ph">'+g.t+' <button data-all="'+g.k+'">todos</button><button data-none="'+g.k+'">nenhum</button></div><div class="pc">'+
       list.map(function(t){var busy=!!activeTreat(t.id);return '<button class="tp'+(f.ids.indexOf(t.id)>=0?' on':'')+'" data-tp="'+t.id+'"'+(busy?' disabled title="Já em tratamento"':'')+'>'+esc(t.label.replace("Text ","T"))+'</button>'}).join("")+'</div></div>'}).join("");
}
function renderTreatModal(){
  var P=products(),f=tform,w=+f.water||0,m=$("tmodal");
  if(!m){m=document.createElement("div");m.id="tmodal";m.className="tmodal";document.body.appendChild(m)}
  var sc=m.querySelector(".tm-sheet"),st=sc?sc.scrollTop:0;
  m.innerHTML='<div class="tm-back"></div><div class="tm-sheet" role="dialog" aria-label="Novo tratamento"><div class="tm-h"><div><h3>Novo tratamento</h3><div class="meta">'+(f.ids.length?esc(f.ids.map(function(i){return BYID[i].label}).join(", ")):'Nenhum tanque escolhido')+'</div></div><button class="iconbtn" id="tm-x" aria-label="Fechar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>'+
   '<span class="lbl">Produto</span><div class="pchips">'+P.map(function(p,i){return '<button class="pchip'+(!f.other&&f.product===p.name?' on':'')+'" data-p="'+i+'">'+esc(p.name)+(p.water?' · '+p.water+'′':'')+'</button>'}).join("")+
     '<button class="pchip'+(f.other?' on':'')+'" id="p-other">+ Outro</button></div>'+
   '<div class="formgrid">'+
     (f.other?'<div class="field full"><label class="lbl" for="t-name">Nome do produto</label><input id="t-name" maxlength="40" placeholder="Ex.: Sal, Cloramina-T…" value="'+esc(f.product||"")+'"></div>':'')+
     '<div class="field full"><label class="lbl" for="t-when">Data e hora do tratamento</label><input id="t-when" type="datetime-local" value="'+localDT(f.start||Date.now())+'" max="'+localDT(Date.now()+60000)+'"></div>'+
     '<div class="field"><label class="lbl" for="t-dose">Dose</label><input id="t-dose" maxlength="40" placeholder="Ex.: 100 ppm" value="'+esc(f.dose||"")+'"></div>'+
     '<div class="field"><label class="lbl" for="t-vol">Volume de água <small>(L'+(f.ids.length>1?', por tanque':'')+')</small></label><input id="t-vol" inputmode="decimal" autocomplete="off" placeholder="Ex.: 1000" value="'+esc(String(f.vol||"").replace(".",","))+'"></div>'+
     (f.ids.length===1?'<div class="field full"><div class="an-g" style="grid-template-columns:1fr"><label><span>Tanque cheio ('+esc(BYID[f.ids[0]].label)+')</span><div class="u"><input id="t-tv" inputmode="decimal" autocomplete="off" placeholder="—" value="'+nfx(f.tv,0)+'"><i>L</i></div></label></div><div class="an-lv" id="t-lv"></div></div>':'')+
     '<div class="field full"><div class="tqty" id="t-qty">'+qtyHTML()+'</div></div>'+
     '<div class="field"><label class="lbl" for="t-water">Parar água (min)</label><input id="t-water" type="number" inputmode="numeric" min="0" max="1440" value="'+w+'"></div>'+
     '<div class="field full"><label class="lbl" for="t-notes">Notas</label><input id="t-notes" maxlength="120" placeholder="Opcional" value="'+esc(f.notes||"")+'"></div>'+
   '</div>'+pickerHTML()+'<p class="hint" id="t-hint">'+hintText()+'</p>'+
   '<div class="row"><button class="btn purple" id="t-start" style="flex:1"'+(canStart()?'':' disabled')+'>'+startLabel()+'</button><button class="btn ghost" id="t-x">Cancelar</button></div></div>';
  if(st)m.querySelector(".tm-sheet").scrollTop=st;
  var q=$;
  function readForm(){if(q("t-when")&&q("t-when").value){var dd=new Date(q("t-when").value);if(!isNaN(dd))tform.start=dd.getTime()}if(q("t-dose"))tform.dose=q("t-dose").value;if(q("t-vol"))tform.vol=q("t-vol").value;if(q("t-water"))tform.water=q("t-water").value;if(q("t-notes"))tform.notes=q("t-notes").value;if(q("t-name"))tform.product=q("t-name").value.trim();if(q("t-tv")){var x=parseFloat(q("t-tv").value.replace(",","."));tform.tv=x>0?x:null}}
  function tlv(){var el=q("t-lv");if(!el)return;var tv=tform.tv;el.innerHTML=tv>0?'<span>Nível da água:</span>'+[[1,"Cheio"],[.75,"¾"],[.5,"½"],[.25,"¼"]].map(function(z){return '<button type="button" class="tkc" data-lv="'+z[0]+'">'+z[1]+' <small>'+nfx(tv*z[0],0)+' L</small></button>'}).join(""):'<span class="hint" style="margin:0">Escreva o volume do tanque cheio para escolher o nível da água (fica guardado no tanque).</span>';
    el.querySelectorAll("[data-lv]").forEach(function(b){b.onclick=function(){q("t-vol").value=nfx(tv*+b.dataset.lv,0);upd()}})}
  function upd(){readForm();q("t-hint").textContent=hintText();if(q("t-qty"))q("t-qty").innerHTML=qtyHTML();var s=q("t-start");s.textContent=startLabel();s.disabled=!canStart()}
  m.querySelector(".tm-back").onclick=closeTreatModal;q("tm-x").onclick=closeTreatModal;q("t-x").onclick=closeTreatModal;
  m.querySelectorAll(".pchip[data-p]").forEach(function(b){b.onclick=function(){readForm();var p=products()[+b.dataset.p];tform.product=p.name;tform.water=p.water;tform.other=false;renderTreatModal()}});
  q("p-other").onclick=function(){readForm();tform.other=true;tform.product="";tform.water=0;renderTreatModal();setTimeout(function(){q("t-name")&&q("t-name").focus()},0)};
  ["t-dose","t-vol","t-water","t-notes","t-name","t-when"].forEach(function(x){if(q(x)){q(x).oninput=upd;q(x).onchange=upd}});
  if(q("t-tv")){q("t-tv").oninput=function(){readForm();tlv()};tlv()}
  if(q("t-more"))q("t-more").onclick=function(){readForm();tform.more=true;renderTreatModal()};
  m.querySelectorAll("[data-tp]").forEach(function(b){b.onclick=function(){readForm();var id=b.dataset.tp,i=tform.ids.indexOf(id);if(i>=0)tform.ids.splice(i,1);else tform.ids.push(id);renderTreatModal()}});
  m.querySelectorAll("[data-all],[data-none]").forEach(function(b){b.onclick=function(){readForm();var g=b.dataset.all||b.dataset.none;
    TANKS.filter(function(t){return t.group===g}).forEach(function(t){var i=tform.ids.indexOf(t.id);if(b.dataset.all){if(i<0&&!activeTreat(t.id))tform.ids.push(t.id)}else if(i>=0)tform.ids.splice(i,1)});renderTreatModal()}});
  q("t-start").onclick=function(){readForm();if(!canStart())return;var ids=tform.ids.filter(function(i){return !activeTreat(i)});if(!ids.length){closeTreatModal();return}
    if(tform.ids.length===1&&tform.tv>0)saveTankVol(tform.ids[0],tform.tv);startTreatment(ids,tform);closeTreatModal();
    if(ui.tab==="mapa"){ids.forEach(refreshTank);renderPanel()}
    updateNavBadge()};
}

/* ================= Separador: LIMPEZAS E TRATAMENTOS (só informação) ================= */
var hFilter=null;
function viewLT(){
  $("view").innerHTML='<div class="pagehead"><div><h1>Limpezas e Tratamentos</h1><p>Resumo e registos. Para marcar limpezas ou iniciar tratamentos, toque no tanque no Mapa.</p></div></div>'+
    '<div class="fchips jump"><button class="chip" data-jump="sec-clean"><i style="background:var(--cdone)"></i>Limpezas</button><button class="chip" data-jump="sec-treat"><i style="background:var(--treat)"></i>Tratamentos</button></div>'+
    '<div id="sec-active"></div><div id="sec-clean"></div><div id="sec-treat"></div>';
  document.querySelectorAll("[data-jump]").forEach(function(b){b.onclick=function(){var el=$(b.dataset.jump);if(el)el.scrollIntoView({behavior:"smooth",block:"start"})}});
  renderActive();viewClean();viewTreat();
}
function goMap(){setTab("mapa")}
function renderActive(){
  var va=$("sec-active");if(!va)return;var L=activeList();
  var groups={};L.forEach(function(x){var k=x.t.start+"|"+x.t.product;(groups[k]=groups[k]||[]).push(x)});
  if(!L.length){va.innerHTML="";return}
  va.innerHTML='<div class="section-title big" style="color:var(--treat)">Água desligada<span>'+L.length+'</span></div><div class="tgrid">'+Object.keys(groups).map(function(k){
    var arr=groups[k],t=arr[0].t,late=isLate(t),ids=arr.map(function(x){return x.id});
    return '<div class="tcard'+(late?' late':'')+'" data-lt="'+ids[0]+'" data-rr="1"><div class="tc-h"><span class="tc-tank">'+ids.map(function(i){return esc(BYID[i].label)}).join(", ")+'</span></div>'+
      '<div class="tc-prod">'+esc(t.product)+(t.dose?' · '+esc(t.dose):'')+(t.qty!=null?' · '+qtyTxt(t.qty):'')+'</div>'+
      '<div class="countdown" data-cd="'+ids[0]+'" data-long="1">'+(late?'Atrasado '+fmtDur(t.waterUntil-Date.now()):fmtDur(t.waterUntil-Date.now()))+'</div>'+
      '<div class="cm">Água desligada às '+hhmm(t.start)+' · ligar às <b>'+hhmm(t.waterUntil)+'</b> ('+t.waterMin+' min)</div>'+(t.notes?'<div class="cm">'+esc(t.notes)+'</div>':'')+
      '<div class="row"><button class="btn green" data-on="'+ids.join(",")+'" style="flex:1">'+(ids.length>1?'Água ligada em todos':'Água ligada')+'</button></div>'+
      '<a class="linkbtn" href="'+gcalLink(ids,t)+'" target="_blank" rel="noopener">Lembrete no Google Calendar</a></div>';
  }).join("")+'</div>';
  va.querySelectorAll("[data-on]").forEach(function(b){b.onclick=function(){var ids=b.dataset.on.split(",");ids.forEach(function(i){waterOn(i,true)});persist(ids.length>1?"Água ligada em "+ids.length+" tanques":BYID[ids[0]].label+": água ligada");showAlert();renderActive();viewTreat();updateNavBadge()}});
}
function viewClean(){
  var v=$("sec-clean");if(!v)return;
  var n=cleanCount(),N=cleanTotal(),pct=N?Math.round(100*n/N):100,empties=TANKS.length-N,miss=[].concat.apply([],GROUPS.map(function(g){return TANKS.filter(function(t){return t.group===g.k&&needsClean(t.id)&&!cleanedThisWeek(t.id)}).sort(natural)})),last=0,lastId=null;
  TANKS.forEach(function(t){var c=lastClean(t.id);if(c>last){last=c;lastId=t.id}});
  v.innerHTML='<div class="section-title big">Limpeza semanal</div>'+
   '<div class="csum"><div class="cs-top"><div class="cs-num"><b>'+n+'</b><span>/'+N+' limpos</span></div><div class="cs-pct">'+pct+'%</div></div>'+
    '<div class="cs-bar"><i style="width:'+pct+'%"></i></div>'+
    '<div class="cs-meta"><span>Semana '+weekLabel()+(empties?' · '+empties+(empties>1?' vazios não contam':' vazio não conta'):'')+'</span><span>Faltam '+timeLeft()+'</span></div></div>'+
   (miss.length?'<div class="cs-miss"><div class="cs-mh">Por limpar <span>'+miss.length+'</span></div><div class="cs-chips">'+
      miss.map(function(t){return '<button class="cs-chip" data-open="'+t.id+'">'+esc(t.label)+'</button>'}).join("")+'</div></div>'
    :'<div class="cs-done">✓ Todos os tanques limpos esta semana</div>')+
   (lastId?'<p class="hint" style="margin-top:10px">Última limpeza: <b>'+esc(BYID[lastId].label)+'</b> · '+fmtShort(last)+'</p>':'');
  v.querySelectorAll("[data-open]").forEach(function(b){b.onclick=function(){select(b.dataset.open)}});
}
function viewTreat(){
  var v=$("sec-treat");if(!v)return;var P=products();
  var hist=[];TANKS.forEach(function(t){(peek(t.id).treatments||[]).forEach(function(x){hist.push({id:t.id,t:x})})});
  hist.sort(function(a,b){return b.t.start-a.t.start});
  var prods={};hist.forEach(function(h){prods[h.t.product]=1});
  var hf=hist.filter(function(h){return !hFilter||h.t.product===hFilter});
  var html='<div class="section-title big">Tratamentos<button class="btn ghost sm" id="go-treat" style="margin-left:auto">Ir para o mapa →</button></div>'+
    '<details class="histd" id="thistd"'+(treatHistOpen?' open':'')+'><summary><span>Histórico de tratamentos</span><b>'+hist.length+'</b><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></summary>';
  if(hist.length){
    html+='<div class="fchips"><button class="chip'+(hFilter?'':' on')+'" data-hf="">Todos</button>'+Object.keys(prods).sort().map(function(p){return '<button class="chip'+(hFilter===p?' on':'')+'" data-hf="'+esc(p)+'">'+esc(p)+'</button>'}).join("")+'</div>'+
     '<table class="htable"><thead><tr><th>Data</th><th>Tanque</th><th>Produto</th><th class="hide-m">Água</th></tr></thead><tbody>'+
     hf.slice(0,80).map(function(h){var x=h.t,late=x.waterOnAt&&x.waterUntil?Math.round((x.waterOnAt-x.waterUntil)/60000):0;
       return '<tr><td>'+fmtShort(x.start)+'</td><td class="tk">'+esc(BYID[h.id].label)+'</td><td>'+esc(x.product)+(x.dose?'<div class="sub">'+esc(x.dose)+(x.qty!=null?' · '+qtyTxt(x.qty)+' em '+nf(x.vol,0)+' L':'')+'</div>':'')+(x.notes?'<div class="sub">'+esc(x.notes)+'</div>':'')+'</td><td class="hide-m">'+(x.waterMin?x.waterMin+' min'+(x.waterOnAt?'<div class="sub">ligada '+hhmm(x.waterOnAt)+(late>1?' (+'+late+' min)':'')+'</div>':''):'—')+'</td></tr>'}).join("")+'</tbody></table>';
  }else html+='<p class="empty">Ainda não há tratamentos registados.</p>';
  html+='</details>';
  html+='<div class="section-title">Produtos</div><p class="hint" style="margin-top:-4px">Minutos de paragem de água propostos por defeito.</p><div class="fchips">'+
    P.map(function(p,i){return '<span class="pchip">'+esc(p.name)+' · <input data-pw="'+i+'" type="number" min="0" max="1440" inputmode="numeric" value="'+(p.water||0)+'" style="width:52px;border:1px solid var(--line);border-radius:7px;padding:2px 4px;background:var(--bg)"> min'+(isDefaultProduct(p.name)?'':'<button class="linkbtn" data-pdel="'+i+'" style="padding:0 0 0 4px;text-decoration:none" title="Remover">×</button>')+'</span>'}).join("")+'</div>';
  v.innerHTML=html;
  $("thistd").addEventListener("toggle",function(){treatHistOpen=this.open});
  $("go-treat").onclick=goMap;
  v.querySelectorAll("[data-hf]").forEach(function(b){b.onclick=function(){hFilter=b.dataset.hf||null;viewTreat()}});
  v.querySelectorAll("[data-pw]").forEach(function(inp){inp.onchange=function(){var p=products()[+inp.dataset.pw];p.water=Math.max(0,Math.min(1440,parseInt(inp.value,10)||0));persist(p.name+": "+p.water+" min por defeito")}});
  v.querySelectorAll("[data-pdel]").forEach(function(b){b.onclick=function(){var P=products(),i=+b.dataset.pdel,nm=P[i].name;P.splice(i,1);persist("Removido: "+nm);viewTreat()}});
  updateNavBadge();
}

/* ================= Separador: RAÇÕES (stock) ================= */
var feedFilter=null,fform=null;
function feeds(){if(!state.feeds)state.feeds=[];return state.feeds}
function feedMoves(){if(!state.feedMoves)state.feedMoves=[];return state.feedMoves}
function feedById(id){return feeds().filter(function(f){return f.id===id})[0]}
function kg(x){return(Math.round((+x||0)*10)/10).toLocaleString("pt-PT",{maximumFractionDigits:1})}
function bagsOf(f,k){return f.bagKg>0?(k/f.bagKg):0}
function isLow(f){return f.minKg>0&&f.stockKg<=f.minKg}
function lowCount(){return feeds().filter(isLow).length}
function updateFeedBadge(){var n=lowCount();document.querySelectorAll(".nbadge[data-nf]").forEach(function(b){b.textContent=n;b.style.display=n?"":"none"})}
function addMove(f,delta,bags,dest,note){
  var mv={t:Date.now(),feedId:f.id,name:f.name,kg:Math.round(delta*10)/10,bags:bags||0,dest:(dest||"").trim(),note:(note||"").trim(),after:Math.round(f.stockKg*10)/10,id:newId("m"),by:me?me.name:""};
  feedMoves().push(mv);if(feedMoves().length>LIM.moves)state.feedMoves=feedMoves().slice(-LIM.moves);return mv;
}
/* ---- Consumo mensal: cada ração guarda use = {"AAAA-MM": kg retirados} (não conta acertos nem entradas) ---- */
var FEED_COLORS=["#0e7c86","#7c4dde","#e08a2c","#2b74d6","#d14d72","#5a9e2f","#b8860b","#6b7a8a"];
var MES=["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
var MES_L=["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
var consMonth=null,consSpan=6,useInitTried=false;
function monthKey(t){var d=new Date(t);return d.getFullYear()+"-"+(d.getMonth()<9?"0":"")+(d.getMonth()+1)}
function monthBack(n){var d=new Date();d.setDate(1);d.setMonth(d.getMonth()-n);return monthKey(d.getTime())}
function monthLabel(k,long){var p=k.split("-"),m=+p[1]-1;return long?MES_L[m]+" "+p[0]:MES[m]}
function isConsumption(m){return m.kg<0&&m.note!=="Acerto de contagem"}
function addUse(f,t,kgUsed){if(!f.use)f.use={};var k=monthKey(t);f.use[k]=Math.round(((f.use[k]||0)+kgUsed)*10)/10;if(f.use[k]<=0)delete f.use[k]}
function feedColor(f){var i=feeds().indexOf(f);return FEED_COLORS[(i<0?0:i)%FEED_COLORS.length]}
function dailyRate(f){var u=f.use||{},d=new Date(),dPrev=new Date(d.getFullYear(),d.getMonth(),0).getDate(),days=dPrev+d.getDate();var k=(u[monthBack(1)]||0)+(u[monthBack(0)]||0);return k>0?k/days:0}
/* Uma única vez: calcular o consumo a partir dos movimentos já guardados. */
function backfillUse(){
  if(useInitTried||readOnly||!FB.db)return;var need=feeds().filter(function(f){return !f.useInit});if(!need.length)return;useInitTried=true;
  FB.getDocs(FB.collection(FB.db,"feedMoves")).then(function(snap){
    var acc={};snap.forEach(function(d){var m=d.data();if(!isConsumption(m))return;var k=monthKey(m.t);acc[m.feedId]=acc[m.feedId]||{};acc[m.feedId][k]=(acc[m.feedId][k]||0)-m.kg});
    need.forEach(function(f){var a=acc[f.id]||{};f.use={};Object.keys(a).forEach(function(k){f.use[k]=Math.round(a[k]*10)/10});f.useInit=true});
    persist(null);if(ui.tab==="racoes"&&!isBusy())viewFeed();
  }).catch(function(){useInitTried=false});
}
function consumptionHtml(){
  var F=feeds();if(!F.length)return"";
  var months=[];for(var i=consSpan-1;i>=0;i--)months.push(monthBack(i));
  if(!consMonth||months.indexOf(consMonth)<0)consMonth=months[months.length-1];
  var tot=months.map(function(k){return F.reduce(function(a,f){return a+((f.use||{})[k]||0)},0)});
  var mx=Math.max.apply(null,tot.concat([1]));
  var W=Math.max(300,consSpan*54),H=150,B=20,T=16,bw=Math.min(34,(W/consSpan)*.58);
  var bars=months.map(function(k,i){
    var cx=(i+.5)*W/consSpan,y=H-B,sel=k===consMonth,seg="";
    F.forEach(function(f){var v=(f.use||{})[k]||0;if(!v)return;var h=(H-B-T)*v/mx;y-=h;seg+='<rect x="'+(cx-bw/2).toFixed(1)+'" y="'+y.toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+Math.max(h,.5).toFixed(1)+'" fill="'+feedColor(f)+'"'+(sel?'':' opacity=".55"')+'/>'});
    return '<g class="cb" data-cm="'+k+'">'+
      '<rect x="'+(cx-W/consSpan/2).toFixed(1)+'" y="0" width="'+(W/consSpan).toFixed(1)+'" height="'+H+'" fill="'+(sel?'var(--surface2)':'transparent')+'" rx="8"/>'+seg+
      (tot[i]?'<text x="'+cx.toFixed(1)+'" y="'+(y-4).toFixed(1)+'" text-anchor="middle" class="cv'+(sel?' on':'')+'">'+kg(tot[i])+'</text>':'')+
      '<text x="'+cx.toFixed(1)+'" y="'+(H-5)+'" text-anchor="middle" class="cm'+(sel?' on':'')+'">'+monthLabel(k)+'</text></g>';
  }).join("");
  var idx=months.indexOf(consMonth),cur=tot[idx],prev=idx>0?tot[idx-1]:null,isNow=consMonth===monthBack(0);
  var diff=prev?Math.round((cur-prev)/prev*100):null;
  var rows=F.map(function(f){var v=(f.use||{})[consMonth]||0,avg=months.reduce(function(a,k){return a+((f.use||{})[k]||0)},0)/consSpan;return{f:f,v:v,avg:avg}})
    .filter(function(r){return r.v>0||r.avg>0}).sort(function(a,b){return b.v-a.v||b.avg-a.avg});
  var maxRow=Math.max.apply(null,rows.map(function(r){return r.v}).concat([1]));
  var html='<div class="section-title big">Consumo mensal</div><div class="cons">'+
    '<div class="cons-top"><div><div class="cons-kg"><b>'+kg(cur)+'</b> kg</div><div class="cons-sub">gastos em '+monthLabel(consMonth,true)+(isNow?' (até hoje)':'')+
      (isNow&&cur>0?(function(){var d=new Date(),dim=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();return ' · a este ritmo, ≈ '+kg(Math.round(cur/d.getDate()*dim))+' kg no fim do mês'})():'')+
      (!isNow&&diff!=null&&isFinite(diff)?' · <span class="'+(diff>0?'up':'down')+'">'+(diff>0?'▲ +':'▼ ')+diff+'%</span> vs '+monthLabel(months[idx-1]):'')+'</div></div>'+
    '<div class="seg"><button data-span="6" class="'+(consSpan===6?'on':'')+'">6 meses</button><button data-span="12" class="'+(consSpan===12?'on':'')+'">12 meses</button></div></div>'+
    '<div class="cons-body"><div><div class="cons-chart"><svg viewBox="0 0 '+W+' '+H+'" style="min-width:'+(consSpan>6?560:0)+'px" role="img" aria-label="Consumo de ração por mês">'+bars+'</svg></div>'+
    '<p class="hint" style="margin:2px 0 10px">Toque num mês para ver o detalhe.</p></div><div>';
  if(!rows.length)html+='<p class="empty" style="margin:0">Ainda não há consumo registado neste período. O consumo conta cada vez que alguém faz <b>− Retirar</b>.</p>';
  else html+='<table class="ctable"><thead><tr><th>Ração</th><th style="text-align:right">'+monthLabel(consMonth)+'</th><th style="text-align:right" class="hide-s">Sacos</th><th style="text-align:right">Média/mês</th></tr></thead><tbody>'+
    rows.map(function(r){var f=r.f,pct=cur?Math.round(r.v/cur*100):0;
      return '<tr><td><div class="cname"><i style="background:'+feedColor(f)+'"></i>'+esc(f.name)+'</div><div class="cbar"><i style="width:'+(100*r.v/maxRow)+'%;background:'+feedColor(f)+'"></i></div></td>'+
        '<td style="text-align:right"><b>'+kg(r.v)+' kg</b>'+(r.v?'<div class="sub">'+pct+'%</div>':'')+'</td>'+
        '<td style="text-align:right" class="hide-s">'+(f.bagKg>0&&r.v?'≈ '+kg(r.v/f.bagKg):'—')+'</td>'+
        '<td style="text-align:right">'+kg(r.avg)+' kg</td></tr>'}).join("")+
    '</tbody></table><p class="hint" style="margin:8px 0 0">Média dos últimos '+consSpan+' meses. Conta só o que foi retirado (não conta entradas nem acertos de contagem).</p>';
  return html+'</div></div></div>';
}
/* Anular um movimento já registado: repõe o stock e o consumo e apaga o movimento. */
function undoMove(mid){
  var M=feedMoves(),i=-1;M.forEach(function(x,j){if(x.id===mid)i=j});if(i<0)return;
  var m=M[i],f=feedById(m.feedId);
  if(f){f.stockKg=Math.max(0,Math.round((f.stockKg-m.kg)*10)/10);if(isConsumption(m))addUse(f,m.t,m.kg)}
  M.splice(i,1);
  persist("Movimento anulado"+(f?" · "+f.name+" fica "+kg(f.stockKg)+" kg":""),{label:"Repor",fn:function(){var g=feedById(m.feedId);if(g){g.stockKg=Math.round((g.stockKg+m.kg)*10)/10;if(isConsumption(m))addUse(g,m.t,-m.kg)}feedMoves().push(m);sortArrays();persist(null);if(ui.tab==="racoes")viewFeed();updateFeedBadge()}});
  viewFeed();
}
function viewFeed(){
  ensureColl("feedMoves");
  backfillUse();
  var v=$("view"),F=feeds(),total=F.reduce(function(a,f){return a+(+f.stockKg||0)},0),low=F.filter(isLow);
  var html='<div class="pagehead"><div><h1>Stock de rações</h1><p>Retire sacos para abater ao stock; registe entradas quando chegar ração.</p></div><button class="btn" id="f-new">+ Nova ração</button></div>';
  if(!F.length){
    html+='<div class="csum" style="text-align:center;padding:28px"><div style="font-family:var(--display);font-size:18px;font-weight:600;margin-bottom:6px">Ainda não há rações</div><p class="hint" style="margin:0 0 14px">Comece por adicionar cada ração com o tamanho do saco e o stock atual.</p><button class="btn" id="f-new2">+ Adicionar primeira ração</button></div>';
  }else{
    html+='<div class="fsum"><div><b>'+kg(total)+'</b> kg em stock</div><div>'+F.length+(F.length>1?' rações':' ração')+'</div>'+(low.length?'<div class="flow">⚠ '+low.length+' com stock baixo</div>':'')+'</div>';
    html+='<div class="fgrid">'+F.map(function(f){
      var b=bagsOf(f,f.stockKg),lowc=isLow(f),pct=f.minKg>0?Math.min(100,100*f.stockKg/(f.minKg*3)):null;
      return '<div class="fcard'+(lowc?' low':'')+'"><div class="fc-h"><button class="fc-name" data-edit="'+f.id+'">'+esc(f.name)+'</button>'+(lowc?'<span class="fc-low">Stock baixo</span>':'')+'</div>'+
        '<div class="fc-kg"><b>'+kg(f.stockKg)+'</b> kg</div>'+
        '<div class="fc-bags">'+(f.bagKg>0?'≈ '+kg(b)+(Math.abs(b-1)<.05?' saco':' sacos')+' de '+kg(f.bagKg)+' kg':'')+(f.minKg>0?' · mín. '+kg(f.minKg)+' kg':'')+'</div>'+
        (function(){var r=dailyRate(f);if(!(r>0))return'';var d=Math.floor(f.stockKg/r);return '<div class="fc-days'+(d<14?' low':'')+'">'+(d<1?'Acaba hoje ao ritmo atual':'Dá para ≈ '+(d>=60?Math.round(d/30.44)+' meses':d+(d===1?' dia':' dias'))+' ao ritmo atual')+'</div>'})()+
        (pct!=null?'<div class="fc-bar'+(lowc?' low':'')+'"><i style="width:'+pct+'%"></i></div>':'')+
        '<div class="row fc-act"><button class="btn purple" data-take="'+f.id+'" style="flex:1">− Retirar</button><button class="btn ghost" data-in="'+f.id+'">+ Entrada</button></div></div>';
    }).join("")+'</div>';
    html+=consumptionHtml();
    var M=feedMoves().slice().reverse(),names={};M.forEach(function(m){names[m.feedId]=m.name});
    var MF=M.filter(function(m){return !feedFilter||m.feedId===feedFilter});
    html+='<div class="section-title big">Movimentos<span>'+(lazyLoaded("feedMoves")?M.length:'…')+'</span></div><p class="hint" style="margin-top:-6px">Últimos '+JANELA_DIAS+' dias. O histórico completo está na folha Google.</p>';
    if(M.length){
      html+='<div class="fchips"><button class="chip'+(feedFilter?'':' on')+'" data-ff="">Todas</button>'+Object.keys(names).map(function(id){var f=feedById(id);return '<button class="chip'+(feedFilter===id?' on':'')+'" data-ff="'+id+'">'+esc(f?f.name:names[id])+'</button>'}).join("")+'</div>'+
       '<table class="htable"><thead><tr><th>Data</th><th>Ração</th><th style="text-align:right">kg</th><th class="hide-m">Destino / nota</th></tr></thead><tbody>'+
       MF.slice(0,80).map(function(m){var f=feedById(m.feedId);return '<tr><td>'+fmtShort(m.t)+'</td><td>'+esc(f?f.name:m.name)+(m.bags?'<div class="sub">'+kg(m.bags)+(m.bags===1?' saco':' sacos')+'</div>':'')+'<div class="sub show-m">'+esc([m.dest,m.note].filter(Boolean).join(" · "))+'</div></td><td style="text-align:right" class="'+(m.kg<0?'mv-out':'mv-in')+'">'+(m.kg>0?'+':'')+kg(m.kg)+'<div class="sub">fica '+kg(m.after)+'</div><button class="linkbtn mv-del" data-mvdel="'+esc(m.id)+'">anular</button></td><td class="hide-m">'+esc([m.dest,m.note].filter(Boolean).join(" · "))+(m.by?'<div class="sub">por '+esc(m.by)+'</div>':'')+'</td></tr>'}).join("")+'</tbody></table>';
    }else html+='<p class="empty">Ainda não há movimentos.</p>';
  }
  v.innerHTML=html;
  [$("f-new"),$("f-new2")].forEach(function(b){if(b)b.onclick=function(){openFeedEdit(null)}});
  v.querySelectorAll("[data-edit]").forEach(function(b){b.onclick=function(){openFeedEdit(b.dataset.edit)}});
  v.querySelectorAll("[data-take]").forEach(function(b){b.onclick=function(){openFeedMove(b.dataset.take,-1)}});
  v.querySelectorAll("[data-in]").forEach(function(b){b.onclick=function(){openFeedMove(b.dataset.in,1)}});
  v.querySelectorAll("[data-mvdel]").forEach(function(b){b.onclick=function(){
    if(!b.dataset.c){b.dataset.c=1;b.textContent="confirmar?";b.classList.add("on");setTimeout(function(){if(b.isConnected){delete b.dataset.c;b.textContent="anular";b.classList.remove("on")}},4000);return}
    undoMove(b.dataset.mvdel)}});
  v.querySelectorAll("[data-cm]").forEach(function(g){g.onclick=function(){consMonth=g.dataset.cm;viewFeed()}});
  v.querySelectorAll("[data-span]").forEach(function(b){b.onclick=function(){consSpan=+b.dataset.span;consMonth=null;viewFeed()}});
  v.querySelectorAll("[data-ff]").forEach(function(b){b.onclick=function(){feedFilter=b.dataset.ff||null;viewFeed()}});
  updateFeedBadge();
}
/* janela genérica */
function openSheet(title,sub,body,bind){
  var m=$("fmodal");if(!m){m=document.createElement("div");m.id="fmodal";m.className="tmodal";document.body.appendChild(m)}
  m.innerHTML='<div class="tm-back"></div><div class="tm-sheet" role="dialog"><div class="tm-h"><div><h3>'+title+'</h3>'+(sub?'<div class="meta">'+sub+'</div>':'')+'</div><button class="iconbtn" data-x aria-label="Fechar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>'+body+'</div>';
  m.querySelector(".tm-back").onclick=closeSheet;m.querySelectorAll("[data-x]").forEach(function(b){b.onclick=closeSheet});
  bind(m);
}
function closeSheet(){var m=$("fmodal");if(m)m.remove();fichaOpenId=null}
function numVal(id){var el=$(id);if(!el)return 0;var v=parseFloat(String(el.value).replace(",","."));return isFinite(v)?v:0}
/* retirar / entrada */
function openFeedMove(id,dir){
  var f=feedById(id);if(!f)return;var take=dir<0;
  var tankOpts=TANKS.slice().sort(function(a,b){return GROUPS.findIndex(function(g){return g.k===a.group})-GROUPS.findIndex(function(g){return g.k===b.group})||natural(a,b)}).map(function(t){return '<option value="'+esc(t.label)+'">'}).join("");
  var body=
    (f.bagKg>0?'<span class="lbl">Sacos de '+kg(f.bagKg)+' kg</span><div class="stepper"><button data-st="-1" aria-label="Menos">−</button><input id="m-bags" type="number" inputmode="decimal" min="0" step="1" value="1"><button data-st="1" aria-label="Mais">+</button></div>':'')+
    '<div class="field"><label class="lbl" for="m-kg">'+(f.bagKg>0?'Ou indique os kg':'Quantidade (kg)')+'</label><input id="m-kg" type="number" inputmode="decimal" min="0" step="0.1" value="'+(f.bagKg>0?f.bagKg:'')+'"></div>'+
    (take?'<div class="field"><label class="lbl" for="m-dest">Destino (opcional)</label><input id="m-dest" list="m-tanks" maxlength="40" placeholder="Ex.: R7, zona exterior…"><datalist id="m-tanks">'+tankOpts+'</datalist></div>'
         :'<div class="field"><label class="lbl" for="m-note">Nota (opcional)</label><input id="m-note" maxlength="60" placeholder="Ex.: fornecedor, lote, validade…"></div>')+
    '<div class="mprev" id="m-prev"></div>'+
    '<div class="row"><button class="btn '+(take?'purple':'green')+'" id="m-ok" style="flex:1">'+(take?'Retirar do stock':'Adicionar ao stock')+'</button><button class="btn ghost" data-x>Cancelar</button></div>';
  openSheet(take?'Retirar ração':'Entrada de ração',esc(f.name)+' · stock atual '+kg(f.stockKg)+' kg',body,function(m){
    var syncing=false;
    function prev(){var q=numVal("m-kg"),after=f.stockKg+(take?-q:q),p=$("m-prev");
      p.innerHTML=q>0?('<b>'+(take?'−':'+')+kg(q)+' kg</b> → fica <b>'+kg(Math.max(0,after))+' kg</b>'+(take&&after<0?'<div class="warn">Atenção: é mais do que o stock registado ('+kg(f.stockKg)+' kg). O stock fica a 0.</div>':'')+(take&&f.minKg>0&&after<=f.minKg&&after>=0?'<div class="warn">Vai ficar abaixo do mínimo ('+kg(f.minKg)+' kg).</div>':'')):'Indique a quantidade.';
      $("m-ok").disabled=!(q>0)}
    if($("m-bags")){
      $("m-bags").oninput=function(){var b=numVal("m-bags");$("m-kg").value=b>0?Math.round(b*f.bagKg*10)/10:"";prev()};
      m.querySelectorAll("[data-st]").forEach(function(b){b.onclick=function(){var n=Math.max(0,numVal("m-bags")+(+b.dataset.st));$("m-bags").value=n;$("m-bags").oninput()}});
    }
    $("m-kg").oninput=function(){if($("m-bags")){var q=numVal("m-kg");$("m-bags").value=q>0?Math.round(q/f.bagKg*100)/100:0}prev()};
    prev();
    $("m-ok").onclick=function(){var q=numVal("m-kg");if(!(q>0))return;
      var before=f.stockKg,bags=$("m-bags")?numVal("m-bags"):0;
      f.stockKg=Math.max(0,Math.round((f.stockKg+(take?-q:q))*10)/10);
      var mv=addMove(f,take?-q:q,bags,take&&$("m-dest")?$("m-dest").value:"",!take&&$("m-note")?$("m-note").value:"");
      if(take)addUse(f,mv.t,q);
      closeSheet();
      persist((take?"Retirado ":"Entrada ")+kg(q)+" kg · "+f.name+" fica "+kg(f.stockKg)+" kg",{label:"Anular",fn:function(){var g=feedById(f.id);if(g){g.stockKg=Math.round((g.stockKg-(take?-q:q))*10)/10;if(g.stockKg<0)g.stockKg=0;if(take)addUse(g,mv.t,-q)}var M=feedMoves(),i=-1;M.forEach(function(x,j){if(x.id===mv.id)i=j});if(i>=0)M.splice(i,1);persist(null);if(ui.tab==="racoes")viewFeed();updateFeedBadge()}});
      viewFeed();
    };
  });
}
/* criar / editar ração */
function openFeedEdit(id){
  var f=id?feedById(id):null;
  var body='<div class="field"><label class="lbl" for="e-name">Nome da ração</label><input id="e-name" maxlength="50" placeholder="Ex.: Ração 2 mm, Engorda 4.5 mm…" value="'+esc(f?f.name:"")+'"></div>'+
    '<div class="formgrid"><div class="field"><label class="lbl" for="e-bag">Saco (kg)</label><input id="e-bag" type="number" inputmode="decimal" min="0" step="0.5" value="'+(f?f.bagKg:25)+'"></div>'+
    (f?'':'<div class="field"><label class="lbl" for="e-stock">Stock atual (kg)</label><input id="e-stock" type="number" inputmode="decimal" min="0" step="0.1" value="0"></div>')+
    '<div class="field"><label class="lbl" for="e-min">Aviso abaixo de (kg)</label><input id="e-min" type="number" inputmode="decimal" min="0" step="1" value="'+(f?f.minKg||0:0)+'"></div></div>'+
    (f?'<div class="field"><label class="lbl" for="e-fix">Corrigir stock (contagem)</label><input id="e-fix" type="number" inputmode="decimal" min="0" step="0.1" value="'+f.stockKg+'"><div class="meta" style="margin-top:4px">Use só se a contagem real for diferente — fica registado como acerto.</div></div>':'')+
    '<div class="row"><button class="btn" id="e-ok" style="flex:1">'+(f?'Guardar':'Adicionar ração')+'</button>'+(f?'<button class="btn ghost" id="e-del">Apagar</button>':'<button class="btn ghost" data-x>Cancelar</button>')+'</div>';
  openSheet(f?'Editar ração':'Nova ração','',body,function(){
    $("e-ok").onclick=function(){
      var name=$("e-name").value.trim();if(!name){$("e-name").focus();return}
      var bag=Math.max(0,numVal("e-bag")),min=Math.max(0,numVal("e-min"));
      if(f){f.name=name;f.bagKg=bag;f.minKg=min;var fix=Math.max(0,numVal("e-fix"));
        if(Math.abs(fix-f.stockKg)>=0.05){var d=fix-f.stockKg;f.stockKg=Math.round(fix*10)/10;addMove(f,d,0,"","Acerto de contagem")}
        persist(name+" guardada");}
      else{var nf={id:"f"+Date.now().toString(36)+Math.random().toString(36).slice(2,5),name:name,bagKg:bag,stockKg:Math.round(Math.max(0,numVal("e-stock"))*10)/10,minKg:min,createdAt:Date.now(),use:{},useInit:true};
        feeds().push(nf);if(nf.stockKg>0)addMove(nf,nf.stockKg,0,"","Stock inicial");persist(name+" adicionada")}
      closeSheet();viewFeed();
    };
    if($("e-del"))$("e-del").onclick=function(){var b=$("e-del");if(!b.dataset.c){b.dataset.c=1;b.textContent="Confirmar apagar";b.className="btn danger";return}
      var F=feeds(),i=F.indexOf(f);if(i>=0)F.splice(i,1);persist(f.name+" apagada");closeSheet();viewFeed()};
  });
}

/* ================= Separador: TRANSFERÊNCIAS ================= */
var OUT_REASONS=[
  {k:"banco",label:"Banco alimentar",detail:"Observação (opcional)"},
  {k:"externo",label:"Tanque fora do mapa",detail:"Qual tanque / local"},
  {k:"pessoa",label:"Levado por pessoa",detail:"Nome da pessoa"},
  {k:"outro",label:"Outro destino",detail:"Qual destino"}
];
var OUTL={};OUT_REASONS.forEach(function(r){OUTL[r.k]=r});
var trFilterTank="",trFilterType="",xform=null;
function transfers(){if(!state.transfers)state.transfers=[];return state.transfers}
function tankOptions(sel,withOut,outLabel){
  return (withOut?'<optgroup label="'+outLabel+'">'+withOut+'</optgroup>':'')+GROUPS.map(function(g){return '<optgroup label="'+g.t+'">'+TANKS.filter(function(t){return t.group===g.k}).sort(natural).map(function(t){return '<option value="'+t.id+'"'+(sel===t.id?' selected':'')+'>'+esc(t.label)+(peek(t.id).species?' — '+esc(peek(t.id).species):'')+(peek(t.id).status==="empty"?' (vazio)':'')+'</option>'}).join("")+'</optgroup>'}).join("");
}
function localDT(t){var d=new Date(t);function p(n){return(n<10?"0":"")+n}return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+"T"+p(d.getHours())+":"+p(d.getMinutes())}
function trFromLabel(x){return x.from==="fora"?"Fora do mapa":(BYID[x.from]?BYID[x.from].label:x.from)}
function trToLabel(x){if(x.to&&BYID[x.to])return BYID[x.to].label;var r=OUTL[x.out]||{label:"Saída"};return r.label+(x.outDetail?" ("+x.outDetail+")":"")}
/* ===== Anestesia com volume: tanque cheio → água deixada → ppm ⇄ mL (ppm = mL por 1000 L) ===== */
function tankVol(id){var d=BYID[id]?peek(id):null;return d&&d.vol>0?+d.vol:null}
function nfx(x,d){return x==null||!isFinite(x)?"":String(Math.round(x*Math.pow(10,d||1))/Math.pow(10,d||1)).replace(".",",")}
function anRowsHTML(pref,AN,tv,ro){var dis=ro?' disabled':'';return AN.map(function(a,i){var tq=i===0;
  return '<div class="anb"><div class="an-h"><b>'+(tq?'No tanque':'Na tina')+'</b><input id="'+pref+'p'+i+'" placeholder="Produto" autocomplete="off" value="'+esc(a.p||"")+'"'+dis+'></div>'+
   '<div class="an-g">'+(tq?'<label><span>Tanque cheio</span><div class="u"><input id="'+pref+'tv" inputmode="decimal" autocomplete="off" placeholder="—" value="'+nfx(tv)+'"'+dis+'><i>L</i></div></label>':'')+
   '<label><span>'+(tq?'Água deixada':'Água na tina')+'</span><div class="u"><input id="'+pref+'v'+i+'" inputmode="decimal" autocomplete="off" value="'+nfx(a.v)+'"'+dis+'><i>L</i></div></label>'+
   '<label><span>Dose</span><div class="u"><input id="'+pref+'ppm'+i+'" inputmode="decimal" autocomplete="off" value="'+nfx(a.ppm,2)+'"'+dis+'><i>ppm</i></div></label>'+
   '<label class="mlres"><span>Produto a usar</span><div class="u"><input id="'+pref+'d'+i+'" inputmode="decimal" autocomplete="off" value="'+nfx(a.d)+'"'+dis+'><i>mL</i></div></label></div>'+
   (tq?'<div class="an-lv" id="'+pref+'lv"></div>':'')+'</div>'}).join("")+'<p class="hint" style="margin:6px 0 0">Escolha os ppm e a app dá os mL a usar (ou escreva os mL e a app dá os ppm). 1 ppm = 1 mL por 1000 L.</p>'}
function anBind(pref,AN){var last=[null,null];
  function num(id){var e=$(id);if(!e)return null;var x=parseFloat(String(e.value).replace(",","."));return isFinite(x)?x:null}
  function calc(i){var v=num(pref+"v"+i),pp=num(pref+"ppm"+i),d=num(pref+"d"+i);if(!(v>0))return;
    if(last[i]==="d"&&d!=null)$(pref+"ppm"+i).value=nfx(d*1000/v,2);else if(pp!=null)$(pref+"d"+i).value=nfx(pp*v/1000);else if(d!=null)$(pref+"ppm"+i).value=nfx(d*1000/v,2)}
  function lv(){var el=$(pref+"lv"),tv=num(pref+"tv");if(!el)return;el.innerHTML=tv>0?'<span>Nível:</span>'+[[1,"Cheio"],[.75,"¾"],[.5,"½"],[.25,"¼"]].map(function(q){return '<button type="button" class="tkc" data-lv="'+q[0]+'">'+q[1]+' <small>'+nfx(tv*q[0],0)+' L</small></button>'}).join(""):'<span class="hint" style="margin:0">Escreva o volume do tanque cheio para escolher o nível (fica guardado no tanque).</span>';
    el.querySelectorAll("[data-lv]").forEach(function(b){b.onclick=function(){$(pref+"v0").value=nfx(tv*+b.dataset.lv,0);calc(0)}})}
  [0,1].forEach(function(i){if(!$(pref+"v"+i))return;
    $(pref+"ppm"+i).addEventListener("input",function(){last[i]="ppm";calc(i)});
    $(pref+"d"+i).addEventListener("input",function(){last[i]="d";calc(i)});
    $(pref+"v"+i).addEventListener("input",function(){calc(i)})});
  if($(pref+"tv")){$(pref+"tv").addEventListener("input",lv);lv()}
  return {read:function(){return {tv:num(pref+"tv"),an:[0,1].map(function(i){return {l:i?"Tina":"Tanque",p:($(pref+"p"+i).value||"").trim(),v:num(pref+"v"+i),ppm:num(pref+"ppm"+i),d:num(pref+"d"+i)}})}}}}
function anClean(L){var P=(L[0]&&L[0].p)||"";return L.filter(function(a){return a.d!=null||a.ppm!=null}).map(function(a){var o={l:a.l,p:a.p||P};if(a.d!=null)o.d=a.d;if(a.ppm!=null)o.ppm=a.ppm;if(a.v!=null)o.v=a.v;return o})}
function saveTankVol(id,tv){if(!BYID[id]||!(tv>0))return;var t=tankData(id);if(t.vol===tv)return;logTo(t,"Volume do tanque: "+nfx(tv,0)+" L"+(t.vol?" (era "+nfx(t.vol,0)+" L)":""));t.vol=tv;t.updatedAt=Date.now()}
function anOne(a){return (a.l?a.l+": ":"")+[a.p,a.ppm!=null?nfx(a.ppm,2)+" ppm":"",a.d!=null?nfx(a.d)+" mL":"",a.v!=null?"em "+nfx(a.v,0)+" L":""].filter(Boolean).join(" ")}
function anTxt(an){return (an||[]).filter(function(a){return a&&(a.p||a.d!=null||a.ppm!=null)}).map(anOne).join(" · ")}
function lastAnProduct(){var T=transfers();for(var i=T.length-1;i>=0;i--){var a=(T[i].an||[]).filter(function(z){return z.p})[0];if(a)return a.p}var p="";TANKS.forEach(function(t){(peek(t.id).samples||[]).forEach(function(s){if(s.anP)p=s.anP})});return p}
function trDesc(x){var p=[];if(x.species)p.push(x.species);if(x.qty)p.push(x.qty+" peixes");if(x.kg)p.push(kg(x.kg)+" kg");return p.join(" · ")}
function openTransfer(fromId){
  xform={t:Date.now(),from:fromId||"",to:"",species:fromId?(peek(fromId).species||""):"",qty:"",kg:"",outDetail:"",notes:"",srcEmpty:false,copySp:true,anOn:false,an:[{l:"Tanque",p:"",d:null},{l:"Tina",p:"",d:null}],tv:null};
  renderTransferSheet();
}
function renderTransferSheet(){
  var f=xform,isOut=f.to.indexOf("out:")===0,reason=isOut?OUTL[f.to.slice(4)]:null,toTank=!isOut&&BYID[f.to]?f.to:null;
  var outOpts=OUT_REASONS.map(function(r){return '<option value="out:'+r.k+'"'+(f.to==="out:"+r.k?' selected':'')+'>'+r.label+'</option>'}).join("");
  var body=
   '<div class="field"><label class="lbl" for="x-t">Data e hora</label><input id="x-t" type="datetime-local" value="'+localDT(f.t)+'"></div>'+
   '<div class="formgrid two"><div class="field"><label class="lbl" for="x-from">De</label><select id="x-from"><option value=""'+(f.from?'':' selected')+' disabled>Escolher origem…</option><option value="fora"'+(f.from==="fora"?' selected':'')+'>Entrada de fora do mapa</option>'+tankOptions(f.from)+'</select></div>'+
   '<div class="field"><label class="lbl" for="x-to">Para</label><select id="x-to"><option value=""'+(f.to?'':' selected')+' disabled>Escolher destino…</option>'+(f.from==="fora"?'':'<optgroup label="Saída (não vai para o mapa)">'+outOpts+'</optgroup>')+tankOptions(f.to)+'</select></div></div>'+
   (reason?'<div class="field"><label class="lbl" for="x-od">'+reason.detail+'</label><input id="x-od" maxlength="60" value="'+esc(f.outDetail)+'"></div>':'')+
   '<div class="formgrid"><div class="field full"><label class="lbl" for="x-sp">Espécie</label><input id="x-sp" maxlength="40" list="x-splist" placeholder="Ex.: Robalo" value="'+esc(f.species)+'"><datalist id="x-splist">'+speciesList().map(function(x){return '<option value="'+esc(x)+'">'}).join("")+'</datalist></div>'+
   '<div class="field"><label class="lbl" for="x-q">Nº de peixes</label><input id="x-q" type="number" inputmode="numeric" min="0" placeholder="Opcional" value="'+esc(f.qty)+'"></div>'+
   '<div class="field"><label class="lbl" for="x-kg">Peso total (kg)</label><input id="x-kg" type="number" inputmode="decimal" min="0" step="0.1" placeholder="Opcional" value="'+esc(f.kg)+'"></div>'+
   '<div class="field full"><label class="check" style="margin:2px 0"><input type="checkbox" id="x-anon"'+(f.anOn?' checked':'')+'> Foi usada anestesia</label>'+
     (f.anOn?'<div class="smp-box" style="margin-top:6px">'+anRowsHTML("x-an",f.an,f.tv!=null?f.tv:tankVol(f.from))+'</div>':'')+'</div>'+
   '<div class="field full"><label class="lbl" for="x-n">Notas</label><input id="x-n" maxlength="120" placeholder="Opcional (motivo, calibre…)" value="'+esc(f.notes)+'"></div></div>'+
   (f.from&&f.from!=="fora"?'<label class="check"><input type="checkbox" id="x-empty"'+(f.srcEmpty?' checked':'')+'> '+esc(BYID[f.from].label)+' ficou vazio (muda o estado para Vazio)</label>':'')+
   (toTank?'<label class="check"><input type="checkbox" id="x-copy"'+(f.copySp?' checked':'')+'> Pôr esta espécie em '+esc(BYID[toTank].label)+'</label>':'')+
   '<div class="row" style="margin-top:14px"><button class="btn" id="x-ok" style="flex:1">Registar transferência</button><button class="btn ghost" data-x>Cancelar</button></div>';
  openSheet("Transferência de peixe","",body,function(){
    function read(){var tv=$("x-t").value;if(tv){var d=new Date(tv);if(!isNaN(d))f.t=d.getTime()}
      f.species=$("x-sp").value.trim();f.qty=$("x-q").value;f.kg=$("x-kg").value;f.notes=$("x-n").value;if($("x-od"))f.outDetail=$("x-od").value;
      if($("x-empty"))f.srcEmpty=$("x-empty").checked;if($("x-copy"))f.copySp=$("x-copy").checked;
      if(XAN){var r=XAN.read();f.an=r.an;f.tv=r.tv}}
    var XAN=$("x-anp0")?anBind("x-an",f.an):null;
    function valid(){return f.from&&f.to&&f.from!==f.to}
    function upd(){read();$("x-ok").disabled=!valid()}
    $("x-from").onchange=function(){read();var nf=$("x-from").value;if(f.from!==nf&&(!f.species||(BYID[f.from]&&f.species===peek(f.from).species)))f.species=BYID[nf]?peek(nf).species||"":f.species;f.from=nf;if(nf==="fora"&&f.to.indexOf("out:")===0)f.to="";renderTransferSheet()};
    $("x-to").onchange=function(){read();f.to=$("x-to").value;renderTransferSheet()};
    $("x-anon").onchange=function(){read();f.anOn=$("x-anon").checked;if(f.anOn&&!f.an[0].p&&!f.an[1].p)f.an[0].p=lastAnProduct();renderTransferSheet();if(f.anOn&&$("x-anv0"))$("x-anv0").focus()};
    ["x-t","x-sp","x-q","x-kg","x-n","x-od"].forEach(function(id){if($(id))$(id).oninput=upd});
    upd();
    $("x-ok").onclick=function(){read();if(!valid())return;saveTransfer(f);closeSheet()};
  });
}
function saveTransfer(f){
  var isOut=f.to.indexOf("out:")===0,rec={id:"x"+Date.now().toString(36)+Math.random().toString(36).slice(2,5),t:f.t,from:f.from,to:isOut?"":f.to,out:isOut?f.to.slice(4):"",outDetail:isOut?(f.outDetail||"").trim():"",
    species:f.species,qty:Math.max(0,parseInt(f.qty,10)||0),kg:Math.max(0,Math.round((parseFloat(String(f.kg).replace(",","."))||0)*10)/10),notes:(f.notes||"").trim(),createdAt:Date.now(),by:me?me.name:""};
  var an=f.anOn?anClean(f.an||[]):[];if(an.length)rec.an=an;if(f.anOn&&f.tv>0)saveTankVol(f.from,f.tv);
  transfers().push(rec);if(transfers().length>LIM.transfers)state.transfers=transfers().slice(-LIM.transfers);
  var desc=trDesc(rec)+(rec.an?" · anestesia "+anTxt(rec.an):""),when=rec.t<Date.now()-5*60000?" (em "+fmt(rec.t)+")":"";
  if(BYID[rec.from]){var a=tankData(rec.from);logTo(a,"Transferência → "+trToLabel(rec)+(desc?" · "+desc:"")+when);a.updatedAt=Date.now();
    if(f.srcEmpty&&a.status!=="empty"){logTo(a,"Estado: "+STL[a.status]+" → Vazio");a.status="empty";a.species=""}}
  if(BYID[rec.to]){var b=tankData(rec.to);logTo(b,"Transferência ← "+trFromLabel(rec)+(desc?" · "+desc:"")+when);b.updatedAt=Date.now();
    if(f.copySp&&rec.species)b.species=rec.species;if(b.status==="empty"){logTo(b,"Estado: Vazio → Operacional");b.status="ok"}}
  persist("Transferência registada: "+trFromLabel(rec)+" → "+trToLabel(rec));
  if(ui.tab==="transf")viewTransfers();else if(ui.tab==="mapa"){[rec.from,rec.to].forEach(function(i){if(BYID[i])refreshTank(i)});renderPanel()}
}
function deleteTransfer(id){
  var T=transfers(),i=T.findIndex(function(x){return x.id===id});if(i<0)return;var x=T[i];T.splice(i,1);
  [x.from,x.to].forEach(function(tid){if(BYID[tid])logTo(tankData(tid),"Transferência apagada ("+trFromLabel(x)+" → "+trToLabel(x)+", "+fmt(x.t)+")")});
  persist("Transferência apagada");viewTransfers();
}
function dayLabel(t){var d=new Date(t);d.setHours(0,0,0,0);var today=new Date();today.setHours(0,0,0,0);var diff=Math.round((today-d)/864e5);
  if(diff===0)return"Hoje";if(diff===1)return"Ontem";return new Date(t).toLocaleDateString("pt-PT",{weekday:"long",day:"numeric",month:"long",year:d.getFullYear()!==today.getFullYear()?"numeric":undefined})}
function viewTransfers(){
  ensureColl("transfers");
  if(!lazyLoaded("transfers")){$("view").innerHTML='<div class="pagehead"><div><h1>Transferências</h1><p>A carregar…</p></div></div>';return}
  var v=$("view"),T=transfers().slice().sort(function(a,b){return b.t-a.t});
  var F=T.filter(function(x){if(trFilterTank&&x.from!==trFilterTank&&x.to!==trFilterTank)return false;if(trFilterType==="tank"&&!x.to)return false;if(trFilterType==="out"&&x.to)return false;if(trFilterType==="in"&&x.from!=="fora")return false;return true});
  var ms=new Date();ms.setDate(1);ms.setHours(0,0,0,0);
  var month=T.filter(function(x){return x.t>=ms.getTime()}),mOut=month.filter(function(x){return !x.to}).reduce(function(a,x){return a+(x.qty||0)},0);
  var html='<div class="pagehead"><div><h1>Transferências</h1><p>Registo de peixes que mudam de tanque ou saem do mapa. Aqui: últimos '+JANELA_DIAS+' dias; o histórico completo está na folha Google.</p></div><button class="btn" id="x-new">+ Nova transferência</button></div>'+
   '<div class="fsum"><div><b>'+month.length+'</b> este mês</div><div>'+month.filter(function(x){return x.to}).length+' entre tanques</div><div>'+(function(){var no=month.filter(function(x){return !x.to}).length;return no+(no===1?' saída':' saídas')})()+(mOut?' ('+mOut+' peixes)':'')+'</div></div>'+
   '<div class="toolbar"><select id="x-ft" class="selectf"><option value="">Todos os tanques</option>'+tankOptions(trFilterTank)+'</select>'+
   '<div class="seg" id="x-ty">'+[["","Todas"],["tank","Entre tanques"],["out","Saídas"],["in","Entradas"]].map(function(o){return '<button data-ty="'+o[0]+'" class="'+(trFilterType===o[0]?'on':'')+'">'+o[1]+'</button>'}).join("")+'</div></div>';
  if(!F.length)html+='<p class="empty" style="margin-top:20px">'+(T.length?'Nenhuma transferência com este filtro.':'Ainda não há transferências registadas. Use “+ Nova transferência” ou o botão “Transferir peixe” no painel de um tanque.')+'</p>';
  else{
    var lastDay="";html+='<div class="xlist">';
    F.slice(0,200).forEach(function(x){var dl=dayLabel(x.t);if(dl!==lastDay){html+='<div class="xday">'+dl+'</div>';lastDay=dl}
      var kind=x.to?"tank":(x.from==="fora"?"in":"out");
      html+='<button class="xitem k-'+kind+'" data-x="'+x.id+'"><span class="xtime">'+hhmm(x.t)+'</span><span class="xmain"><span class="xroute"><b>'+esc(trFromLabel(x))+'</b><span class="xarrow">→</span><b>'+esc(trToLabel(x))+'</b></span>'+(trDesc(x)||x.notes?'<span class="xdesc">'+esc([trDesc(x),x.notes].filter(Boolean).join(" · "))+'</span>':'')+'</span>'+(kind!=="tank"?'<span class="xtag">'+(kind==="out"?'Saída':'Entrada')+'</span>':'')+'</button>';
    });
    html+='</div>';if(F.length>200)html+='<p class="hint">A mostrar as 200 mais recentes.</p>';
  }
  v.innerHTML=html;
  $("x-new").onclick=function(){openTransfer(trFilterTank||"")};
  $("x-ft").onchange=function(){trFilterTank=$("x-ft").value;viewTransfers()};
  v.querySelectorAll("[data-ty]").forEach(function(b){b.onclick=function(){trFilterType=b.dataset.ty;viewTransfers()}});
  v.querySelectorAll("[data-x]").forEach(function(b){b.onclick=function(){showTransfer(b.dataset.x)}});
}
function showTransfer(id){
  var x=transfers().filter(function(r){return r.id===id})[0];if(!x)return;
  var rows=[["Data",fmt(x.t)],["De",trFromLabel(x)],["Para",trToLabel(x)],["Espécie",x.species],["Nº de peixes",x.qty||""],["Peso",x.kg?kg(x.kg)+" kg":""],["Anestesia",anTxt(x.an)],["Notas",x.notes],["Registado",fmt(x.createdAt)+(x.by?" por "+x.by:"")]].filter(function(r){return r[1]!==""&&r[1]!=null});
  openSheet("Transferência",fmt(x.t),'<table class="kv">'+rows.map(function(r){return '<tr><th>'+r[0]+'</th><td>'+esc(r[1])+'</td></tr>'}).join("")+'</table>'+
    '<div class="row" style="margin-top:14px">'+(BYID[x.from]?'<button class="btn ghost" data-go="'+x.from+'">Ver '+esc(BYID[x.from].label)+'</button>':'')+(BYID[x.to]?'<button class="btn ghost" data-go="'+x.to+'">Ver '+esc(BYID[x.to].label)+'</button>':'')+'<button class="btn ghost" id="x-del" style="margin-left:auto">Apagar</button></div>',function(m){
    m.querySelectorAll("[data-go]").forEach(function(b){b.onclick=function(){closeSheet();select(b.dataset.go)}});
    $("x-del").onclick=function(){var b=$("x-del");if(!b.dataset.c){b.dataset.c=1;b.textContent="Confirmar apagar";b.className="btn danger";return}closeSheet();deleteTransfer(id)};
  });
}

/* ================= Recolhas de ovos: viabilidade, incubação, taxa de eclosão e sobrevivência =================
   Guardado no próprio tanque: tankData.eggLots = [{id,t,phase,epg,gV,gI,gInc,tTank,tInc,volH2O2,
     ecl:{vol,counts:[]}, sob:{mouth,vol,counts:[]}, notes, by, upd}] (máx. 100). Segue o protocolo da equipa. */
var EGG_PHASES=["Mórula","Blástula","Gástrula","Embrião formado","Pré-eclosão"];
function eggLots(id){return (peek(id).eggLots||[]).slice().sort(function(a,b){return b.t-a.t})}
function nf(v,d){return v==null||!isFinite(v)?"—":(+v).toLocaleString("pt-PT",{maximumFractionDigits:d==null?1:d})}
function parseDec(s){return String(s||"").split(/[\s;]+/).map(function(x){return parseFloat(x.replace(",","."))}).filter(function(x){return isFinite(x)&&x>=0})}
function parseCounts(s){return String(s||"").split(/[\s;,]+/).map(function(x){return parseFloat(x.replace(",","."))}).filter(function(x){return isFinite(x)&&x>=0})}
/* Média de ovos em 1 g por dia (cada recolha com pesagens) — por tanque ou de todos */
function epgDays(onlyId,cur,curTank,from,to){var D={},T={};TANKS.forEach(function(t){if(onlyId&&t.id!==onlyId)return;var A=(peek(t.id).eggLots||[]).filter(function(l){return !cur||l.id!==cur.id});if(cur&&curTank===t.id)A=A.concat([cur]);A.forEach(function(l){if(from!=null&&l.t<from-36e5)return;if(to!=null&&l.t>to+36e5)return;var c=eggCalc(l);if(c.epg==null)return;var k=t.id+"|"+new Date(l.t).toDateString();(D[k]=D[k]||[]).push(c.epg);T[k]=Math.min(T[k]||l.t,l.t)})});var K=Object.keys(D).sort(function(a,b){return T[a]-T[b]});var days=K.map(function(k){return {t:T[k],mean:meanOf(D[k])}});return {n:days.length,mean:meanOf(days.map(function(d){return d.mean})),days:days}}
/* Ovos em 1 g do período de reprodução atual do tanque (desde que a desova foi assinalada) */
function epgPeriod(id,cur){var sp=spawnOf(id);return Object.assign(epgDays(id,cur,id,sp?sp.since:null,null),{since:sp?sp.since:null})}
function epgDaysHTML(r){return r.days.length?'<div class="epg-days">'+r.days.map(function(d){return '<span><small>'+new Date(d.t).toLocaleDateString("pt-PT",{day:"2-digit",month:"2-digit"})+'</small>'+nf(Math.round(d.mean),0)+'</span>'}).join("")+'</div>':""}
function meanOf(a){return a.length?a.reduce(function(s,x){return s+x},0)/a.length:null}
/* Todos os cálculos do protocolo num só sítio */
function eggCalc(L){
  var r={},n=function(v){return v==null||v===""?null:+v};
  var ps=(L.epgS||[]).filter(function(x){return x&&x.w>0&&x.n>0});r.epgN=ps.length;r.epgList=ps.map(function(x){return x.n/x.w});if(ps.length)r.epgMean=meanOf(r.epgList);
  var epg=r.epgMean!=null?r.epgMean:n(L.epg),gV=n(L.gV),gI=n(L.gI),gInc=n(L.gInc)!=null?n(L.gInc):gV;
  r.gTot=gV!=null||gI!=null?(gV||0)+(gI||0):null;
  r.viabPeso=r.gTot?(gV||0)/r.gTot*100:null;
  var cV=n(L.cV),cI=n(L.cI);r.cTot=cV!=null||cI!=null?(cV||0)+(cI||0):null;
  r.viabLupa=r.cTot?(cV||0)/r.cTot*100:null;
  r.viab=r.viabPeso!=null?r.viabPeso:r.viabLupa;
  r.epg=epg;r.ovosV=epg!=null&&gV!=null?epg*gV:null;
  r.gInc=gInc;
  r.esperadas=epg!=null&&gInc!=null?epg*gInc:null;
  r.dT=n(L.tTank)!=null&&n(L.tInc)!=null?Math.abs(n(L.tInc)-n(L.tTank)):null;
  r.aclimatar=r.dT!=null&&r.dT>=0.5;
  r.h2o2=n(L.volH2O2)!=null?n(L.volH2O2)*1:null;
  var e=L.ecl||{},ec=e.counts||[];r.eN=ec.length;r.eMean=meanOf(ec);
  r.eclodidas=r.eMean!=null&&n(e.vol)!=null?r.eMean*n(e.vol)*1000:null;
  r.tEcl=r.eclodidas!=null&&r.esperadas?r.eclodidas/r.esperadas*100:null;
  var s=L.sob||{},sc=s.counts||[];r.sN=sc.length;r.sMean=meanOf(sc);
  r.larvas=r.sMean!=null&&n(s.vol)!=null?r.sMean*n(s.vol)*1000:null;
  r.tSob=r.larvas!=null&&r.eclodidas?r.larvas/r.eclodidas*100:null;
  return r;
}
function rateCls(v,good,ok){return v==null?"":v>=good?" good":v>=ok?" mid":" bad"}
/* Nº da desova nesse dia, no mesmo tanque (1.ª, 2.ª…), pela hora */
function lotOrdinal(id,L){var k=new Date(L.t).toDateString(),same=(peek(id).eggLots||[]).filter(function(x){return new Date(x.t).toDateString()===k}).sort(function(a,b){return a.t-b.t});if(same.length<2)return"";var i=same.findIndex(function(x){return x.id===L.id});return i>=0?(i+1)+".ª desova do dia":""}
function openEggLots(id){
  var L=eggLots(id),t=BYID[id];
  var body='<p class="hint" style="margin-top:0">Cada desova tem a sua recolha. Se houver mais do que uma no mesmo dia, crie uma para cada, com a hora certa. Cada recolha segue o protocolo: viabilidade → incubação → taxa de eclosão → sobrevivência até à abertura da boca. Introduza os valores e a app faz as contas.</p>'+
    (readOnly?'':'<button class="btn spawn" id="el-new" style="width:100%;justify-content:center">'+EGG_ICON.replace('width="12" height="12"','width="16" height="16"')+' Nova desova (recolha de ovos)</button>')+
    (L.length?'<div class="el-list">'+L.map(function(x){var c=eggCalc(x);
      return '<button class="el-item" data-el="'+x.id+'"><div class="el-d"><b>'+new Date(x.t).toLocaleDateString("pt-PT",{day:"2-digit",month:"short"})+' <small style="font-weight:500;color:var(--muted)">'+new Date(x.t).toLocaleTimeString("pt-PT",{hour:"2-digit",minute:"2-digit"})+'</small></b><span>'+(lotOrdinal(id,x)?'<em class="ord">'+lotOrdinal(id,x)+'</em> ':'')+esc(x.phase||"")+((x.incs||[]).some(function(z){return z.to})?' · → '+esc(x.incs.filter(function(z){return z.to}).map(function(z){return z.to+(z.g!=null?" "+nf(z.g,1)+" g":"")}).join(", ")):"")+'</span></div>'+
        '<div class="el-k"><span>Viáveis</span><b class="'+rateCls(c.viab,70,50)+'">'+(c.viab!=null?nf(c.viab,0)+'%':'—')+'</b></div>'+
        '<div class="el-k"><span>Eclosão</span><b class="'+rateCls(c.tEcl,70,40)+'">'+(c.tEcl!=null?nf(c.tEcl,0)+'%':'—')+'</b></div>'+
        '<div class="el-k"><span>Sobrev.</span><b class="'+rateCls(c.tSob,60,30)+'">'+(c.tSob!=null?nf(c.tSob,0)+'%':'—')+'</b></div></button>'}).join("")+'</div>'
      :'<p class="empty">Ainda não há recolhas registadas neste tanque.</p>');
  openSheet("Recolhas de ovos · "+esc(t.label),L.length?L.length+(L.length===1?" recolha":" recolhas"):"",body,function(m){
    if($("el-new"))$("el-new").onclick=function(){openEggLot(id,null)};
    m.querySelectorAll("[data-el]").forEach(function(b){b.onclick=function(){openEggLot(id,b.dataset.el)}});
  });
}
/* Caixa de contagens: escreve um número e toca em "+" (o teclado numérico do iPhone não tem espaço nem Enter) */
var CNT={};
function cntBoxHTML(idc,counts,ph,dec){CNT[idc]=(counts||[]).slice();return '<div class="cnt-box" data-cb="'+idc+'"'+(dec?' data-dec="1"':'')+'><div class="cnt-chips"></div><div class="cnt-in"><input id="'+idc+'" inputmode="decimal" enterkeyhint="done" autocomplete="off" placeholder="'+(ph||"Nº de larvas")+'"><button type="button" class="btn spawn cnt-add" aria-label="Adicionar contagem">+ Adicionar</button></div></div>'}
function cntGet(idc){var a=(CNT[idc]||[]).slice(),el=$(idc),box=el&&el.closest(".cnt-box");if(el){(box&&box.dataset.dec?parseDec:parseCounts)(el.value).forEach(function(x){a.push(x)})}return a}
function cntRender(box){var idc=box.dataset.cb,A=CNT[idc]||[],c=box.querySelector(".cnt-chips");
  c.innerHTML=A.length?A.map(function(x,i){return '<button type="button" class="cnt-chip" data-ci="'+i+'" title="Tocar para apagar"><small>'+(i+1)+'</small>'+String(x).replace(".",",")+'<i>×</i></button>'}).join(""):'<span class="hint" style="margin:0">Ainda sem contagens.</span>'}
function cntBind(root,onChange){root.querySelectorAll(".cnt-box").forEach(function(box){
  var idc=box.dataset.cb,inp=box.querySelector("input"),add=box.querySelector(".cnt-add");
  var dec=!!box.dataset.dec;
  function push(){var v=(dec?parseDec:parseCounts)(inp.value);if(!v.length){inp.focus();return}CNT[idc]=(CNT[idc]||[]).concat(v);inp.value="";cntRender(box);onChange();inp.focus()}
  add.addEventListener("pointerdown",function(e){e.preventDefault()});
  add.onclick=push;
  inp.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "||(!dec&&e.key===",")){e.preventDefault();push()}});
  box.querySelector(".cnt-chips").addEventListener("click",function(e){var b=e.target.closest("[data-ci]");if(!b)return;CNT[idc].splice(+b.dataset.ci,1);cntRender(box);onChange()});
  cntRender(box);
})}
function openEggLot(id,lid,at){
  var td=tankData(id),isNew=!lid,L=isNew?{id:newId("e"),t:at||Date.now(),ecl:{counts:[]},sob:{counts:[]}}:clean((td.eggLots||[]).filter(function(x){return x.id===lid})[0]||{});
  if(!L.id){toast("Recolha não encontrada");return}
  L.ecl=L.ecl||{counts:[]};L.sob=L.sob||{counts:[]};
  var EPG=(L.epgS||[]).map(function(x){return {w:x.w,n:x.n}});
  /* incubadoras de destino: os ovos incubados podem ser divididos por várias (ex.: 200 g + 200 g) */
  var INC=(L.incs&&L.incs.length?L.incs:(L.gInc!=null?[{to:"",g:L.gInc}]:[])).map(function(x){return {to:x.to||"",g:x.g}});if(!INC.length)INC.push({to:"",g:null});
  var INCN={};TANKS.forEach(function(t){(peek(t.id).eggLots||[]).forEach(function(l){(l.incs||[]).forEach(function(x){if(x.to)INCN[x.to]=1})})});
  function v(x){return x==null?"":String(x).replace(".",",")}
  function F(idf,label,val,unit,ph){return '<div class="field"><label class="lbl" for="'+idf+'">'+label+(unit?' <small>('+unit+')</small>':'')+'</label><input id="'+idf+'" inputmode="decimal" autocomplete="off" value="'+v(val)+'"'+(ph?' placeholder="'+ph+'"':'')+'></div>'}
  function R(idr,label){return '<div class="er"><span>'+label+'</span><b id="'+idr+'">—</b></div>'}
  var body='<div class="eggform">'+
    '<details class="estep" open><summary><i>1</i>Recolha e viabilidade</summary><div class="formgrid">'+
      '<div class="field"><label class="lbl" for="e-date">Data da recolha</label><input id="e-date" type="datetime-local" value="'+localDT(L.t)+'" max="'+localDT(Date.now()+60000)+'"></div>'+
      '<div class="field"><label class="lbl" for="e-phase">Fase de desenvolvimento</label><input id="e-phase" list="e-phases" maxlength="40" value="'+esc(L.phase||"")+'" placeholder="Ex.: Gástrula"><datalist id="e-phases">'+EGG_PHASES.map(function(p){return '<option value="'+p+'">'}).join("")+'</datalist></div>'+
    '</div><div class="esub">🔬 Viabilidade à lupa <small>(contagem de uma amostra, junto com a fase)</small></div><div class="formgrid">'+
      F("e-cv","Ovos viáveis contados",L.cV,"nº")+F("e-ci","Ovos inviáveis contados",L.cI,"nº")+
    '</div><div class="eres">'+R("r-vlupa","Viabilidade à lupa")+'</div>'+
    '<div class="esub">⚖️ Pesagem dos ovos</div><div class="formgrid">'+
      
    '</div><div class="field full"><label class="lbl">Ovos em 1 g — pesagens de amostra <small>(peso em g + nº de ovos contados à lupa)</small></label>'+
      '<div class="epg-list" id="epg-list"></div>'+
      (readOnly?'':'<div class="epg-in"><input id="epg-w" inputmode="decimal" autocomplete="off" placeholder="Peso (g)"><input id="epg-n" inputmode="numeric" autocomplete="off" placeholder="Nº ovos"><button type="button" class="btn spawn" id="epg-add">+ Adicionar</button></div>')+
      '<div class="hint" style="margin:4px 0 0">Cada pesagem dá nº de ovos ÷ peso; a app faz a média. Sem pesagens, pode escrever o valor diretamente abaixo.</div></div>'+
    '<div class="formgrid">'+
      F("e-epg","Ovos em 1 g (valor direto)",L.epgS&&L.epgS.length?"":L.epg,"contagem","Ex.: 1500")+F("e-gv","Ovos viáveis",L.gV,"g")+F("e-gi","Ovos inviáveis",L.gI,"g")+
    '</div><div class="eres">'+R("r-epg","Ovos em 1 g (média do dia)")+R("r-epgt",(spawnOf(id)?"Média do período de reprodução":"Média de todos os dias")+" · "+esc(BYID[id].label))+'<div id="r-epgdays"></div>'+R("r-epga","Média de todos os dias · todos os tanques")+R("r-viab","Viabilidade por peso")+R("r-ovosv","Nº estimado de ovos viáveis")+'</div></details>'+
    '<details class="estep"'+(isNew?'':' open')+'><summary><i>2</i>Incubação e desinfeção</summary><div class="formgrid">'+
      '<div class="field full"><label class="lbl">Ovos incubados <small>— para onde vão (pode dividir por várias incubadoras)</small></label><div id="e-incs"></div>'+(readOnly?'':'<button type="button" class="btn ghost sm" id="e-incadd">+ Outra incubadora</button>')+'<div class="inc-sum" id="e-incsum"></div>'+
        '<datalist id="inc-dl">'+Object.keys(INCN).sort().map(function(n){return '<option value="'+esc(n)+'">'}).join("")+'</datalist></div>'+
      F("e-vol2","Água para desinfeção",L.volH2O2,"L")+
      F("e-ttank","Temperatura do tanque",L.tTank,"°C")+F("e-tinc","Temperatura da incubadora",L.tInc,"°C")+
    '</div><div class="eres">'+R("r-h2o2","H₂O₂ a usar (1 mL por litro)")+R("r-dt","Diferença de temperatura")+R("r-esp","Larvas esperadas após eclosão")+'</div>'+
    '<div class="ewarn" id="r-acl" hidden>⚠️ Diferença ≥ 0,5 °C: aclimatar os ovos à incubadora antes de os colocar.</div>'+
    '<div class="enote">🧪 Agitar suavemente e trocar a água (90–110 s). Lavar 3 a 4 vezes e colocar os ovos com cuidado na incubadora.</div></details>'+
    '<details class="estep"'+(L.ecl.counts.length?' open':'')+'><summary><i>3</i>Taxa de eclosão</summary><div class="formgrid">'+
      F("e-evol","Volume do balde",L.ecl.vol,"L")+
      '<div class="field full"><label class="lbl" for="e-ecnt">Contagens das pipetagens de 1 mL <small>(15 a 20)</small></label>'+cntBoxHTML("e-ecnt",L.ecl.counts)+'</div>'+
    '</div><div class="eres">'+R("r-en","Pipetagens · média por mL")+R("r-ecl","Total de larvas eclodidas")+'<div class="er big"><span>Taxa de eclosão</span><b id="r-tecl">—</b></div></div></details>'+
    '<details class="estep"'+(L.sob.counts.length?' open':'')+'><summary><i>4</i>Sobrevivência até abertura da boca</summary>'+
      '<label class="check" style="margin:2px 0 10px"><input type="checkbox" id="e-mouth"'+(L.sob.mouth?' checked':'')+'> Abertura da boca verificada à lupa</label><div class="formgrid">'+
      F("e-svol","Volume do balde",L.sob.vol,"L")+
      '<div class="field full"><label class="lbl" for="e-scnt">Contagens das pipetagens de 1 mL <small>(15 a 20)</small></label>'+cntBoxHTML("e-scnt",L.sob.counts)+'</div>'+
    '</div><div class="eres">'+R("r-sn","Pipetagens · média por mL")+R("r-lar","Total de larvas")+'<div class="er big"><span>Taxa de sobrevivência</span><b id="r-tsob">—</b></div></div></details>'+
    '<div class="field" style="margin-top:12px"><label class="lbl" for="e-notes">Notas</label><textarea id="e-notes" maxlength="300" style="min-height:56px">'+esc(L.notes||"")+'</textarea></div>'+
    (readOnly?'':'<div class="row esave"><button class="btn" id="e-save" style="flex:1">Guardar recolha</button>'+(isNew?'':'<button class="btn ghost" id="e-del">Apagar</button>')+'</div>')+
    '<details class="eproto"><summary>Ver fórmulas usadas</summary><ul>'+
      '<li><b>Viabilidade à lupa</b> = ovos viáveis contados ÷ total de ovos contados × 100</li>'+
      '<li><b>Ovos em 1 g</b> = média de (nº de ovos contados ÷ peso da amostra) das pesagens do dia; as médias gerais são a média das médias diárias</li><li><b>Viabilidade por peso</b> = g viáveis ÷ (g viáveis + g inviáveis) × 100</li>'+
      '<li><b>Larvas esperadas</b> = ovos em 1 g × g de ovos incubados (soma de todas as incubadoras)</li>'+
      '<li><b>Larvas eclodidas</b> = média das pipetagens (por mL) × volume do balde (mL)</li>'+
      '<li><b>Taxa de eclosão</b> = larvas eclodidas ÷ larvas esperadas × 100</li>'+
      '<li><b>Total de larvas</b> = média das pipetagens × volume do balde (mL)</li>'+
      '<li><b>Taxa de sobrevivência</b> = total de larvas ÷ larvas eclodidas × 100</li>'+
      '<li><b>H₂O₂</b> = 1 mL por cada litro de água</li></ul></details></div>';
  openSheet((isNew?"Nova recolha":"Recolha")+" · "+esc(BYID[id].label),"Protocolo de recolha de ovos",body,function(m){
    if(readOnly)m.querySelectorAll("input,textarea").forEach(function(i){i.disabled=true});
    function num(idf){var el=$(idf);if(!el)return null;var s=String(el.value).replace(",",".").trim();if(s==="")return null;var x=parseFloat(s);return isFinite(x)?x:null}
    function read(){
      var d=$("e-date").value;L.t=d?new Date(d).getTime()||L.t:L.t;L.phase=$("e-phase").value.trim();
      L.cV=num("e-cv");L.cI=num("e-ci");L.epgS=EPG.slice();L.epg=num("e-epg");if(EPG.length)L.epg=Math.round(meanOf(EPG.map(function(x){return x.n/x.w}))*10)/10;L.gV=num("e-gv");L.gI=num("e-gi");
      L.incs=INC.filter(function(x){return x.g!=null||x.to}).map(function(x){var o={to:x.to};if(x.g!=null)o.g=x.g;return o});var sg=L.incs.reduce(function(p,x){return p+(x.g||0)},0);L.gInc=L.incs.some(function(x){return x.g!=null})?sg:null;if(!L.incs.length)delete L.incs;L.volH2O2=num("e-vol2");L.tTank=num("e-ttank");L.tInc=num("e-tinc");
      L.ecl={vol:num("e-evol"),counts:cntGet("e-ecnt")};
      L.sob={mouth:$("e-mouth").checked,vol:num("e-svol"),counts:cntGet("e-scnt")};
      L.notes=$("e-notes").value.trim();
    }
    function incRender(){var el=$("e-incs");if(!el)return;var dis=readOnly?' disabled':'';
      el.innerHTML=INC.map(function(x,i){return '<div class="inc-r"><input data-it="'+i+'" list="inc-dl" placeholder="Incubadora (ex.: Inc 3)" autocomplete="off" value="'+esc(x.to||"")+'"'+dis+'><div class="u"><input data-ig="'+i+'" inputmode="decimal" placeholder="'+(INC.length===1&&L.gV!=null?'= viáveis':'g')+'" autocomplete="off" value="'+(x.g!=null?String(x.g).replace(".",","):"")+'"'+dis+'><i>g</i></div>'+(readOnly||INC.length<2?'':'<button type="button" class="rdel" data-ix="'+i+'">×</button>')+'</div>'}).join("")}
    function incSum(c){var el=$("e-incsum");if(!el)return;var rows=INC.filter(function(x){return x.g>0}),tot=rows.reduce(function(p,x){return p+x.g},0),gV=num("e-gv");
      if(!rows.length){el.innerHTML=gV!=null?'Sem gramas: conta como incubados os '+nf(gV,1)+' g viáveis.':'';return}
      el.innerHTML='Incubados <b>'+nf(tot,1)+' g</b>'+(rows.length>1?' em '+rows.length+' incubadoras':'')+(gV!=null?' de '+nf(gV,1)+' g viáveis'+(gV-tot>0.05?' · sobram '+nf(gV-tot,1)+' g':gV-tot<-0.05?' · <b style="color:var(--alert)">mais '+nf(tot-gV,1)+' g do que os viáveis</b>':''):'')+
        (function(){var e=c?(c.epgMean!=null?c.epgMean:c.epg):null;return e!=null&&rows.length>1?'<br>'+rows.map(function(x){return esc(x.to||"—")+': ~'+nf(Math.round(e*x.g),0)+' larvas'}).join(" · "):''})()}
    incRender();
    $("e-incs").addEventListener("input",function(e){var t=e.target;if(t.dataset.it!=null)INC[+t.dataset.it].to=t.value.trim();else if(t.dataset.ig!=null){var x=parseFloat(String(t.value).replace(",","."));INC[+t.dataset.ig].g=isFinite(x)?x:null}});
    $("e-incs").addEventListener("click",function(e){var b=e.target.closest("[data-ix]");if(!b)return;INC.splice(+b.dataset.ix,1);incRender();show()});
    if($("e-incadd"))$("e-incadd").onclick=function(){INC.push({to:"",g:null});incRender();var el=$("e-incs").querySelector('[data-it="'+(INC.length-1)+'"]');if(el)el.focus();show()};
    function show(){
      read();var c=eggCalc(L);incSum(c);
      function set(idr,txt,cls){var el=$(idr);if(el){el.textContent=txt;el.className=cls||""}}
      set("r-vlupa",c.viabLupa!=null?nf(c.viabLupa,1)+" %"+" ("+nf(c.cTot,0)+" ovos)":"—",rateCls(c.viabLupa,70,50));
      set("r-epg",c.epgN?nf(Math.round(c.epgMean),0)+" ovos/g ("+c.epgN+(c.epgN===1?" pesagem":" pesagens")+")":c.epg!=null?nf(Math.round(c.epg),0)+" ovos/g":"—");
      if($("e-epg"))$("e-epg").disabled=!!c.epgN||readOnly;
      (function(){
        var tk=epgPeriod(id,L),all=epgDays(null,L,id);var dd=$("r-epgdays");if(dd)dd.innerHTML=epgDaysHTML(tk);
        set("r-epgt",tk.n?nf(Math.round(tk.mean),0)+" ovos/g · "+tk.n+(tk.n===1?" dia":" dias")+(tk.since?" desde "+new Date(tk.since).toLocaleDateString("pt-PT",{day:"2-digit",month:"2-digit"}):""):"—");
        set("r-epga",all.n?nf(Math.round(all.mean),0)+" ovos/g · "+all.n+(all.n===1?" registo":" registos")+" (dia × tanque)":"—");})();
      set("r-viab",c.viabPeso!=null?nf(c.viabPeso,1)+" %":"—",rateCls(c.viabPeso,70,50));
      set("r-ovosv",c.ovosV!=null?nf(Math.round(c.ovosV),0)+" ovos":"—");
      set("r-h2o2",c.h2o2!=null?nf(c.h2o2,1)+" mL":"—");
      set("r-dt",c.dT!=null?nf(c.dT,1)+" °C":"—",c.dT==null?"":c.aclimatar?"bad":"good");
      $("r-acl").hidden=!c.aclimatar;
      set("r-esp",c.esperadas!=null?nf(Math.round(c.esperadas),0)+" larvas"+(L.gInc==null&&L.gV!=null?" (com os g viáveis)":""):"—");
      set("r-en",c.eN?c.eN+" · "+nf(c.eMean,2)+" larvas/mL"+(c.eN<15?" (faltam "+(15-c.eN)+")":""):"—");
      set("r-ecl",c.eclodidas!=null?nf(Math.round(c.eclodidas),0)+" larvas":"—");
      set("r-tecl",c.tEcl!=null?nf(c.tEcl,1)+" %":(c.eclodidas!=null?"falta ovos/g e g incubados":"—"),rateCls(c.tEcl,70,40));
      set("r-sn",c.sN?c.sN+" · "+nf(c.sMean,2)+" larvas/mL"+(c.sN<15?" (faltam "+(15-c.sN)+")":""):"—");
      set("r-lar",c.larvas!=null?nf(Math.round(c.larvas),0)+" larvas":"—");
      set("r-tsob",c.tSob!=null?nf(c.tSob,1)+" %":(c.larvas!=null?"falta a taxa de eclosão":"—"),rateCls(c.tSob,60,30));
    }
    function epgRender(){var el=$("epg-list");if(!el)return;el.innerHTML=EPG.length?EPG.map(function(x,i){return '<button type="button" class="cnt-chip epg-chip" data-ei="'+i+'" title="Tocar para apagar"><small>'+(i+1)+'</small>'+String(x.w).replace(".",",")+' g · '+x.n+' ovos → <b>'+nf(Math.round(x.n/x.w),0)+'/g</b>'+(readOnly?'':'<i>×</i>')+'</button>'}).join(""):'<span class="hint" style="margin:0">Ainda sem pesagens.</span>'}
    function epgPush(){var w=parseFloat(String($("epg-w").value).replace(",",".")),nn=parseFloat(String($("epg-n").value).replace(",","."));
      if(!(w>0)){$("epg-w").focus();return}if(!(nn>0)){$("epg-n").focus();return}
      EPG.push({w:w,n:nn});$("epg-w").value="";$("epg-n").value="";epgRender();show();$("epg-w").focus()}
    if($("epg-add")){$("epg-add").addEventListener("pointerdown",function(e){e.preventDefault()});$("epg-add").onclick=epgPush;
      $("epg-w").addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();$("epg-n").focus()}});
      $("epg-n").addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();epgPush()}})}
    $("epg-list").onclick=function(e){var b=e.target.closest("[data-ei]");if(!b||readOnly)return;EPG.splice(+b.dataset.ei,1);epgRender();show()};
    epgRender();
    cntBind(m,show);if(readOnly)m.querySelectorAll(".cnt-in").forEach(function(x){x.style.display="none"});
    m.querySelector(".eggform").addEventListener("input",show);m.querySelector(".eggform").addEventListener("change",show);show();
    if($("e-save"))$("e-save").onclick=function(){
      read();L.by=me?me.name:"";L.upd=Date.now();
      var t2=tankData(id),A=(t2.eggLots||[]).filter(function(x){return x.id!==L.id});A.push(clean(L));A.sort(function(a,b){return a.t-b.t});t2.eggLots=A.slice(-100);t2.updatedAt=Date.now();
      var c=eggCalc(L);if(isNew)logTo(t2,"Recolha de ovos registada"+(c.viab!=null?" · viáveis "+nf(c.viab,0)+"%":""));
      persist(BYID[id].label+": recolha de ovos guardada");openEggLots(id);if(ui.tab==="posturas")viewPosturas();
    };
    if($("e-del"))$("e-del").onclick=function(){var b=this;if(!b.dataset.c){b.dataset.c=1;b.textContent="Confirmar?";b.style.color="var(--alert)";return}
      var t2=tankData(id),old=t2.eggLots;t2.eggLots=(t2.eggLots||[]).filter(function(x){return x.id!==L.id});persist("Recolha apagada",{label:"Anular",fn:function(){tankData(id).eggLots=old;persist(null);if(ui.tab==="posturas")viewPosturas()}});openEggLots(id);if(ui.tab==="posturas")viewPosturas()};
  });
}

/* ================= Separador: POSTURAS (desovas ativas, recolhas de ovos e histórico) ================= */
var postHistOpen=false;
function spawningTanks(){return TANKS.filter(function(t){return spawnOf(t.id)}).sort(function(a,b){return spawnOf(a.id).since-spawnOf(b.id).since})}
function allEggLots(){var A=[];TANKS.forEach(function(t){(peek(t.id).eggLots||[]).forEach(function(l){A.push({id:t.id,l:l})})});return A.sort(function(a,b){return b.l.t-a.l.t})}
function pct0(v){return v!=null?nf(v,0)+"%":"—"}
function updatePostBadge(){var n=spawnCount();document.querySelectorAll(".nbadge[data-ns]").forEach(function(b){b.textContent=n;b.style.display=n?"":"none"})}
function viewPosturas(){
  var v=$("view"),S=spawningTanks(),A=allEggLots();
  var H=[];TANKS.forEach(function(t){(peek(t.id).spawns||[]).forEach(function(s){var L=lotsBetween(t.id,s.start,s.end);if(L.length)H.push({id:t.id,s:s,L:L})})});H.sort(function(a,b){return b.s.end-a.s.end});
  var html='<div class="pagehead"><div><h1>Posturas</h1><p>Tanques com desova, recolhas de ovos e as taxas de viabilidade, eclosão e sobrevivência.</p></div>'+(readOnly?'':'<button class="btn spawn" id="ps-new">'+EGG_ICON.replace('width="12" height="12"','width="16" height="16"')+' Assinalar desova</button>')+'</div>';
  html+='<div class="section-title big">Em desova agora<span>'+S.length+'</span></div>';
  if(!S.length)html+='<div class="ps-empty">'+EGG_ICON.replace('width="12" height="12"','width="40" height="40"')+'<p>Nenhum tanque com posturas neste momento.</p><p class="hint" style="margin:0">Assinale uma desova aqui ou no painel do tanque, no Mapa.</p></div>';
  else html+='<div class="psgrid">'+S.map(function(t){
    var sp=spawnOf(t.id),d=peek(t.id),L=eggLots(t.id),last=L[0],c=last?eggCalc(last):null,n=spawnDays(sp);
    return '<div class="pscard"><div class="ps-h"><div><div class="ps-t">'+esc(t.label)+'</div><div class="ps-sp">'+(d.species?esc(d.species):'<span class="muted">sem espécie</span>')+'</div></div><span class="sbadge static">'+EGG_ICON+'<span>'+(n?n+'d':'hoje')+'</span></span></div>'+
      '<div class="ps-m">Desde <b>'+fmt(sp.since)+'</b>'+(sp.by?' · '+esc(sp.by):'')+'</div>'+(sp.note?'<div class="ps-note">'+esc(sp.note)+'</div>':'')+
      (c?'<div class="ps-rates"><div><span>Viáveis</span><b class="'+rateCls(c.viab,70,50)+'">'+pct0(c.viab)+'</b></div><div><span>Eclosão</span><b class="'+rateCls(c.tEcl,70,40)+'">'+pct0(c.tEcl)+'</b></div><div><span>Sobrev.</span><b class="'+rateCls(c.tSob,60,30)+'">'+pct0(c.tSob)+'</b></div></div><div class="ps-last">Última recolha: '+new Date(last.t).toLocaleDateString("pt-PT",{day:"2-digit",month:"short"})+(last.phase?' · '+esc(last.phase):'')+' · '+L.length+(L.length===1?' desova registada':' desovas registadas')+'</div>'
        :'<div class="ps-last">Ainda sem recolhas de ovos.</div>')+
      (function(){var r=epgPeriod(t.id);return r.n?'<div class="ps-epg"><div><span>Ovos em 1 g · média do período</span><b>'+nf(Math.round(r.mean),0)+'</b><small>'+r.n+(r.n===1?' dia':' dias')+'</small></div>'+epgDaysHTML(r)+'</div>':''})()+
      '<div class="ps-act">'+(readOnly?'':'<button class="btn spawn sm" data-pnew="'+t.id+'">+ Desova</button>')+'<button class="btn ghost sm" data-plots="'+t.id+'">Ver recolhas</button>'+
        (readOnly?'':'<button class="btn ghost sm" data-pedit="'+t.id+'">Editar</button>')+'<button class="linkbtn" data-pmap="'+t.id+'">Ver no mapa</button></div></div>'}).join("")+'</div>';
  html+='<div class="section-title big">Recolhas de ovos<span>'+A.length+'</span></div>';
  if(!A.length)html+='<p class="empty">Ainda não há recolhas registadas.</p>';
  else html+='<table class="htable pstable"><thead><tr><th>Data</th><th>Tanque</th><th class="hide-m">Fase</th><th style="text-align:right">Viáveis</th><th style="text-align:right">Eclosão</th><th style="text-align:right">Sobrev.</th></tr></thead><tbody>'+
    A.slice(0,60).map(function(x){var c=eggCalc(x.l);return '<tr data-plot="'+x.id+'|'+x.l.id+'" style="cursor:pointer"><td>'+new Date(x.l.t).toLocaleDateString("pt-PT",{day:"2-digit",month:"short",year:"2-digit"})+'<div class="sub">'+new Date(x.l.t).toLocaleTimeString("pt-PT",{hour:"2-digit",minute:"2-digit"})+(lotOrdinal(x.id,x.l)?' · '+lotOrdinal(x.id,x.l):'')+'</div></td><td class="tk">'+esc(BYID[x.id].label)+'</td><td class="hide-m">'+esc(x.l.phase||"—")+'</td>'+
      '<td style="text-align:right" class="'+rateCls(c.viab,70,50)+'"><b>'+pct0(c.viab)+'</b></td><td style="text-align:right" class="'+rateCls(c.tEcl,70,40)+'"><b>'+pct0(c.tEcl)+'</b></td><td style="text-align:right" class="'+rateCls(c.tSob,60,30)+'"><b>'+pct0(c.tSob)+'</b></td></tr>'}).join("")+'</tbody></table>';
  html+='<details class="histd" id="pshist" style="margin-top:18px"'+(postHistOpen?' open':'')+'><summary><span>Desovas terminadas</span><b>'+H.length+'</b><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></summary>'+
    (H.length?'<table class="htable pstable"><thead><tr><th>Tanque</th><th>Período</th><th style="text-align:right">Recolhas</th><th style="text-align:right">Ovos/g</th><th style="text-align:right">Viáveis</th><th style="text-align:right">Eclosão</th></tr></thead><tbody>'+H.slice(0,80).map(function(h){
      var C=h.L.map(eggCalc),avg=function(k){var v=C.map(function(c){return c[k]}).filter(function(x){return x!=null});return v.length?v.reduce(function(a,b){return a+b},0)/v.length:null},vi=avg("viab"),ec=avg("tEcl");
      return '<tr><td class="tk">'+esc(BYID[h.id].label)+(h.s.note?'<div class="sub">'+esc(h.s.note)+'</div>':'')+'</td><td>'+new Date(h.s.start).toLocaleDateString("pt-PT",{day:"2-digit",month:"2-digit"})+' – '+new Date(h.s.end).toLocaleDateString("pt-PT",{day:"2-digit",month:"2-digit",year:"2-digit"})+'<div class="sub">'+(function(n){return n+(n===1?' dia':' dias')})(Math.floor((h.s.end-h.s.start)/864e5)+1)+'</div></td><td style="text-align:right">'+h.L.length+'</td><td style="text-align:right">'+(function(r){return r.n?'<b>'+nf(Math.round(r.mean),0)+'</b><div class="sub">'+r.n+(r.n===1?' dia':' dias')+'</div>':'—'})(epgDays(h.id,null,null,h.s.start,h.s.end))+'</td><td style="text-align:right" class="'+rateCls(vi,70,50)+'"><b>'+pct0(vi)+'</b></td><td style="text-align:right" class="'+rateCls(ec,70,40)+'"><b>'+pct0(ec)+'</b></td></tr>'}).join("")+'</tbody></table><p class="hint" style="margin:8px 0 0">Só aparecem desovas com recolhas de ovos registadas. Taxas = média das recolhas.</p>':'<p class="empty">Ainda não há desovas terminadas com recolhas registadas.</p>')+'</details>';
  v.innerHTML=html;
  if($("ps-new"))$("ps-new").onclick=openNewSpawn;
  v.querySelectorAll("[data-pnew]").forEach(function(b){b.onclick=function(){openEggLot(b.dataset.pnew,null)}});
  v.querySelectorAll("[data-plots]").forEach(function(b){b.onclick=function(){openEggLots(b.dataset.plots)}});
  v.querySelectorAll("[data-pedit]").forEach(function(b){b.onclick=function(){editSpawn(b.dataset.pedit)}});
  v.querySelectorAll("[data-pmap]").forEach(function(b){b.onclick=function(){select(b.dataset.pmap)}});
  v.querySelectorAll("[data-plot]").forEach(function(r){r.onclick=function(){var p=r.dataset.plot.split("|");openEggLot(p[0],p[1])}});
  $("pshist").addEventListener("toggle",function(){postHistOpen=this.open});
  if(isAdminUser){var cl=document.createElement("div");cl.className="ps-admin";cl.innerHTML='<button class="linkbtn" id="ps-clear">Apagar dados de desova (administrador)…</button>';v.appendChild(cl);$("ps-clear").onclick=openClearSpawn}
  updatePostBadge();
}
/* Só o administrador: apagar dados de teste das desovas */
function openClearSpawn(){
  var nH=0,nL=0,nA=0;TANKS.forEach(function(t){var d=peek(t.id);nH+=(d.spawns||[]).length;nL+=(d.eggLots||[]).length;if(spawnOf(t.id))nA++});
  function ck(idc,label,n,on){return '<label class="check" style="padding:10px 0;border-bottom:1px solid var(--line)"><input type="checkbox" id="'+idc+'"'+(on&&n?' checked':'')+(n?'':' disabled')+'> <span style="flex:1">'+label+'</span><b>'+n+'</b></label>'}
  openSheet("Apagar dados de desova","Útil para limpar registos de teste. Afeta todos os tanques.",
    ck("cl-h","Histórico de desovas terminadas",nH,true)+ck("cl-l","Recolhas de ovos (viabilidade, eclosão, sobrevivência)",nL,true)+ck("cl-a","Desovas ativas (tira o símbolo do mapa)",nA,false)+
    '<button class="btn" id="cl-go" style="width:100%;margin-top:14px;background:var(--alert)">Apagar selecionados</button><p class="hint" style="margin:8px 0 0">Pode anular logo a seguir no aviso que aparece.</p>',function(){
    $("cl-go").onclick=function(){
      var h=$("cl-h").checked,l=$("cl-l").checked,a=$("cl-a").checked;if(!h&&!l&&!a){toast("Escolha o que apagar");return}
      var b=this;if(!b.dataset.c){b.dataset.c=1;b.textContent="Tocar outra vez para confirmar";return}
      var backup={};TANKS.forEach(function(t){var d=state.tanks[t.id];if(!d)return;backup[t.id]={spawns:d.spawns,eggLots:d.eggLots,spawn:d.spawn};
        if(h)delete d.spawns;if(l)delete d.eggLots;if(a)delete d.spawn});
      closeSheet();
      persist("Dados de desova apagados",{label:"Anular",fn:function(){Object.keys(backup).forEach(function(id){var d=tankData(id),o=backup[id];["spawns","eggLots","spawn"].forEach(function(k){if(o[k]!==undefined)d[k]=o[k]})});persist(null);refreshAll();TANKS.forEach(function(t){refreshTank(t.id)})}});
      refreshAll();TANKS.forEach(function(t){refreshTank(t.id)});
    };
  });
}
function spawnFormHtml(sp,withTank){
  var opts=withTank?TANKS.filter(function(t){return peek(t.id).status!=="empty"||spawnOf(t.id)}).sort(function(a,b){return (GORDER[a.group]-GORDER[b.group])||natural(a,b)}):[];
  return (withTank?'<div class="field"><span class="lbl">Tanque</span><input type="hidden" id="sf-tank" value=""><div class="tkpick" id="sf-pick">'+opts.map(function(t,j){var pg=j&&opts[j-1].group!==t.group;return (pg?'<i class="tkbr"></i>':'')+'<button type="button" class="tkc'+(spawnOf(t.id)?' sp':'')+'" data-tk="'+t.id+'" title="'+esc(peek(t.id).species||"")+'">'+esc(t.id)+'</button>'}).join("")+'</div></div>':'')+
    '<div class="formgrid"><div class="field"><label class="lbl" for="sf-when">Desde</label><input id="sf-when" type="datetime-local" value="'+localDT(sp?sp.since:Date.now())+'" max="'+localDT(Date.now()+60000)+'"></div>'+
    '<div class="field"><label class="lbl" for="sf-note">Nota (opcional)</label><input id="sf-note" maxlength="80" value="'+esc(sp&&sp.note||"")+'" placeholder="Ex.: ovos flutuantes, ~200 ml"></div></div>';
}
function readWhen(){var v=$("sf-when").value,w=v?new Date(v).getTime():Date.now();if(!(w>0))w=Date.now();if(w>Date.now()+60000){toast("A data não pode ser no futuro");return null}return w}
function openNewSpawn(){
  openSheet("Assinalar desova","Escolha o tanque onde há posturas / ovos",spawnFormHtml(null,true)+'<button class="btn spawn" id="sf-ok" style="width:100%;justify-content:center">Confirmar</button>',function(){
    $("sf-ok").disabled=true;
    document.querySelectorAll("#sf-pick [data-tk]").forEach(function(b){b.onclick=function(){$("sf-tank").value=b.dataset.tk;document.querySelectorAll("#sf-pick .tkc").forEach(function(x){x.classList.toggle("on",x===b)});$("sf-ok").disabled=false;hint()}});
    function hint(){var id=$("sf-tank").value,h=$("sf-hint");if(h)h.textContent=!id?"Toque no tanque. Os que já estão em desova têm um ponto cor-de-rosa.":spawnOf(id)?BYID[id].label+" já está em desova: fica registada mais uma desova, com a sua recolha de ovos, à hora escolhida.":"O tanque fica assinalado no mapa e abre-se logo a recolha de ovos desta desova."}
    $("sf-pick").insertAdjacentHTML("afterend",'<p class="hint" id="sf-hint" style="margin:8px 0 10px"></p>');hint();
    $("sf-ok").onclick=function(){var w=readWhen();if(w==null)return;var id=$("sf-tank").value,note=$("sf-note").value.trim();if(!id)return;closeSheet();
      if(!spawnOf(id))startSpawn(id,w,note);
      if(ui.tab==="posturas")viewPosturas();
      if(!readOnly)setTimeout(function(){openEggLot(id,null,w)},50)};
  });
}
function editSpawn(id){
  var sp=spawnOf(id);if(!sp)return;
  openSheet("Editar desova · "+esc(BYID[id].label),"",spawnFormHtml(sp,false)+'<div class="row"><button class="btn" id="sf-ok" style="flex:1">Guardar</button><button class="btn ghost" id="sf-end">Terminou a desova</button></div>',function(){
    $("sf-ok").onclick=function(){var w=readWhen();if(w==null)return;var td=tankData(id);td.spawn.since=w;td.spawn.note=$("sf-note").value.trim();td.updatedAt=Date.now();logTo(td,"Desova editada");persist(BYID[id].label+": desova atualizada");closeSheet();refreshTank(id);if(ui.tab==="posturas")viewPosturas()};
    $("sf-end").onclick=function(){closeSheet();endSpawn(id);if(ui.tab==="posturas")viewPosturas()};
  });
}

/* ================= Amostragens (para já só no IMTA) =================
   tankData.samples = [{id,t,org,w:[g por indivíduo],batchG,batchN,nTotal,dead,obs,by}] (máx. 200).
   Cálculos: nº amostrados, peso médio, desvio, mín/máx, biomassa = peso médio × nº no tanque,
   mortalidade = mortos ÷ (vivos + mortos), crescimento e TCE (SGR) face à amostragem anterior do mesmo organismo. */
var SAMPLE_TANKS=TANKS.map(function(t){return t.id});
var SAMPLE_ORGS=["Peixe","Ostra","Mexilhão","Amêijoa","Algas","Pepino-do-mar","Poliquetas"];
function samplesOf(id){return (peek(id).samples||[]).slice().sort(function(a,b){return b.t-a.t})}
/* Indivíduos (folha de amostragem): peso, comprimento à furca, comprimento total e observações */
function indOf(S){if(S.ind&&S.ind.length)return S.ind.filter(function(x){return x&&(x.w>0||x.fl>0||x.tl>0||(x.obs||"").trim())});return (S.w||[]).filter(function(x){return x>0}).map(function(x){return {w:x}})}
function statsOf(a){a=a.filter(function(x){return x>0});if(!a.length)return null;var m=a.reduce(function(p,q){return p+q},0)/a.length;return {n:a.length,mean:m,min:Math.min.apply(null,a),max:Math.max.apply(null,a),sd:a.length>1?Math.sqrt(a.reduce(function(p,q){return p+(q-m)*(q-m)},0)/(a.length-1)):null}}
function sexOf(o){o=String(o||"").trim().toUpperCase();var m=o.match(/^(F|M|N)\s*(\?)?/);if(!m)return null;return {s:m[1],q:!!m[2]||m[1]==="N"}}
/* Resumo por tanque de origem (peixes que vieram de tanques diferentes) */
/* Peso líquido: tira a tara (chalavar, toalha, balde…) a cada peso registado */
/* tara de cada peixe: x.tg (g) guardada com o peixe; amostragens antigas usam a tara única S.tara */
function fishTara(S,x){return x&&x.tg!=null?+x.tg||0:(+S.tara||0)}
function indNet(S){return indOf(S).map(function(x){var t=fishTara(S,x);return t>0&&x.w>0?Object.assign({},x,{w:Math.max(0,Math.round((x.w-t)*10)/10)}):x})}
/* anestesia: pode ser no tanque e/ou numa tina */
function anList(S){if(S.an&&S.an.length)return S.an.filter(function(a){return a&&(a.p||a.d!=null)});return S.anP||S.anD!=null?[{l:"",p:S.anP||"",d:S.anD}]:[]}
function anText(S){return anList(S).map(anOne).join(" · ")}
function byOrigin(S){var I=indNet(S),G=[],M={};I.forEach(function(x,i){var k=x.orig||"";if(!M[k]){M[k]={orig:k,n:0,nos:[],w:[],fl:[],tl:[]};G.push(M[k])}var g=M[k];g.n++;g.nos.push(i+1);if(x.w>0)g.w.push(x.w);if(x.fl>0)g.fl.push(x.fl);if(x.tl>0)g.tl.push(x.tl)});
  function avg(a){return a.length?a.reduce(function(p,q){return p+q},0)/a.length:null}
  return G.map(function(g){var a=g.nos[0],b=g.nos[g.nos.length-1];return {orig:g.orig,n:g.n,range:a===b?String(a):a+"–"+b,w:avg(g.w),fl:avg(g.fl),tl:avg(g.tl)}})}
function sampleCalc(S,prev){
  var r={},I=indNet(S),w=I.map(function(x){return x.w}).filter(function(x){return x>0});
  var fl=statsOf(I.map(function(x){return x.fl})),tl=statsOf(I.map(function(x){return x.tl}));
  if(fl){r.flMean=fl.mean;r.flSd=fl.sd;r.flMin=fl.min;r.flMax=fl.max}if(tl){r.tlMean=tl.mean;r.tlSd=tl.sd;r.tlMin=tl.min;r.tlMax=tl.max}
  var K=I.filter(function(x){return x.w>0&&(x.fl>0||x.tl>0)}).map(function(x){var L=x.fl>0?x.fl:x.tl;return 100*x.w/(L*L*L)});if(K.length){r.k=K.reduce(function(a,b){return a+b},0)/K.length;r.kBy=I.some(function(x){return x.fl>0})?"furca":"total"}
  r.nF=0;r.nM=0;r.nU=0;r.def=0;I.forEach(function(x){var o=(x.obs||"").trim();if(!o)return;var sx=sexOf(o);if(sx){if(sx.q)r.nU++;else if(sx.s==="F")r.nF++;else r.nM++}var rest=o.replace(/^(F|M|N)\s*\??/i,"").trim();if(rest)r.def++});
  r.nInd=I.length;
  if(w.length){r.n=w.length;r.mean=w.reduce(function(a,b){return a+b},0)/w.length;r.min=Math.min.apply(null,w);r.max=Math.max.apply(null,w);
    r.sd=w.length>1?Math.sqrt(w.reduce(function(a,b){return a+(b-r.mean)*(b-r.mean)},0)/(w.length-1)):null;r.cv=r.sd!=null&&r.mean?r.sd/r.mean*100:null}
  else if(S.batchG>0&&S.batchN>0){r.n=S.batchN;r.mean=Math.max(0,S.batchG-(S.taras&&S.taras[0]?+S.taras[0].g||0:+S.tara||0))/S.batchN}
  r.bio=r.mean!=null&&S.nTotal>0?r.mean*S.nTotal/1000:null;
  r.mort=S.dead>0&&S.nTotal>=0?S.dead/((S.nTotal||0)+S.dead)*100:(S.dead===0?0:null);
  if(prev){var pc=sampleCalc(prev,null),days=(S.t-prev.t)/864e5;if(pc.mean>0&&r.mean>0&&days>=1){r.gain=r.mean-pc.mean;r.gDay=r.gain/days;r.sgr=(Math.log(r.mean)-Math.log(pc.mean))/days*100;r.days=Math.round(days)}}
  return r;
}
function prevSample(id,S){return (peek(id).samples||[]).filter(function(x){return x.org===S.org&&x.t<S.t&&x.id!==S.id}).sort(function(a,b){return b.t-a.t})[0]||null}
/* Nº da amostragem de cada organismo, pela data: 1.ª = "Inicial", depois "Amostragem 2", "Amostragem 3"… */
function sampleNo(id,S){var L=(peek(id).samples||[]).filter(function(x){return x.org===S.org&&x.id!==S.id}).concat([S]).sort(function(a,b){return a.t-b.t});return L.indexOf(S)+1}
function nf1(v,d){return v==null||!isFinite(v)?"—":(+v).toLocaleString("pt-PT",{maximumFractionDigits:d==null?1:d})}
function sampleName(n){return n<=1?"Inicial":"Amostragem "+n}
function tankSpecies(id){var d=peek(id),f=state.fichas&&state.fichas[id];return (d.species||(f&&f.species)||"").trim()}
function sampleOrgs(id){var o=[];(peek(id).samples||[]).slice().sort(function(a,b){return b.t-a.t}).forEach(function(s){if(s.org&&o.indexOf(s.org)<0)o.push(s.org)});return o}
function fdShort(t){return new Date(t).toLocaleDateString("pt-PT",{day:"2-digit",month:"2-digit",year:"numeric"})}
function sampleBoxHTML(id){
  if(SAMPLE_TANKS.indexOf(id)<0)return"";
  var L=samplesOf(id),orgs={};L.forEach(function(s){if(!orgs[s.org])orgs[s.org]=s});
  return '<span class="lbl">Amostragens</span><div class="smpbox">'+
    (Object.keys(orgs).length?'<div class="smp-last">'+Object.keys(orgs).map(function(o){var s=orgs[o],c=sampleCalc(s,prevSample(id,s));
      return '<button class="smp-li" data-smpopen="'+s.id+'"><div><b>'+esc(o)+'</b><small>'+sampleName(sampleNo(id,s))+' · '+fdShort(s.t)+'</small></div><div class="r"><b>'+(c.mean!=null?nf1(c.mean)+' g':'—')+'</b><small>'+(c.bio!=null?nf1(c.bio)+' kg':'')+(c.gDay!=null?(c.bio!=null?' · ':'')+(c.gDay>=0?'+':'')+nf1(c.gDay,2)+' g/dia':'')+'</small></div></button>'}).join("")+'</div>':'<p class="meta" style="margin:0 0 8px">Ainda sem amostragens. A primeira fica como <b>Inicial</b>.</p>')+
    '<div class="row" style="flex-wrap:wrap">'+(readOnly?'':'<button class="btn smp" id="smp-new">+ Nova amostragem</button><button class="btn ghost" id="smp-scan">📷 Ler folha</button>')+(L.length?'<button class="btn ghost" id="smp-list">Histórico ('+L.length+')</button>':'')+'</div></div>';
}
function openSamples(id){
  var L=samplesOf(id),byOrg={};L.forEach(function(s){(byOrg[s.org]=byOrg[s.org]||[]).push(s)});
  var body=(readOnly?'':'<div class="row" style="margin-bottom:8px"><button class="btn smp" id="sl-new" style="flex:1;justify-content:center">+ Nova amostragem</button><button class="btn ghost" id="sl-scan">📷 Ler folha</button></div>')+
    (L.length?Object.keys(byOrg).map(function(o){var A=byOrg[o].slice().sort(function(a,b){return a.t-b.t});
      return '<div class="smp-org">'+esc(o)+'<span>'+A.length+(A.length===1?' amostragem':' amostragens')+'</span></div><div class="smp-tl">'+A.slice().reverse().map(function(s){var n=A.indexOf(s)+1,c=sampleCalc(s,n>1?A[n-2]:null);
        return '<button class="smp-ti" data-smp="'+s.id+'"><span class="dot'+(n===1?' first':'')+'"></span><div class="h"><b>'+sampleName(n)+'</b><span>'+fdShort(s.t)+'</span></div>'+
          '<div class="v"><div><small>Peso médio</small><b>'+(c.mean!=null?nf1(c.mean)+' g':'—')+'</b></div><div><small>n</small><b>'+(c.n||'—')+'</b></div><div><small>Biomassa</small><b>'+(c.bio!=null?nf1(c.bio)+' kg':'—')+'</b></div><div><small>Crescimento</small><b class="'+(c.gDay==null?'':c.gDay>=0?'good':'bad')+'">'+(c.gDay!=null?(c.gDay>=0?'+':'')+nf1(c.gDay,2)+' g/d':'—')+'</b></div></div>'+
          (function(){var x=[];if(c.flMean!=null)x.push("Furca "+nf1(c.flMean)+" cm");if(c.tlMean!=null)x.push("Total "+nf1(c.tlMean)+" cm");if(c.k!=null)x.push("K "+nf1(c.k,2));if(c.nF||c.nM)x.push(c.nF+" F · "+c.nM+" M");if(s.temp!=null)x.push(nf1(s.temp)+" °C");return x.length?'<div class="o">'+x.join(" · ")+'</div>':""})()+(s.dead||s.obs?'<div class="o">'+(s.dead?s.dead+' mortos ('+nf1(c.mort,1)+'%)':'')+(s.dead&&s.obs?' · ':'')+esc(s.obs||"")+'</div>':'')+'</button>'}).join("")+'</div>'}).join("")
    :'<p class="empty">Ainda não há amostragens neste tanque.</p>');
  openSheet("Amostragens · "+esc(BYID[id].label),L.length?L.length+(L.length===1?" amostragem":" amostragens"):"",body,function(m){
    if($("sl-new"))$("sl-new").onclick=function(){openSample(id,null)};if($("sl-scan"))$("sl-scan").onclick=function(){startSampleScan(id)};
    m.querySelectorAll("[data-smp]").forEach(function(r){r.onclick=function(){openSample(id,r.dataset.smp)}});
  });
}
function openSample(id,sid){try{ensureColl("transfers")}catch(e){}
  var td=tankData(id),isNew=!sid,orgs=sampleOrgs(id),sp0=tankSpecies(id),isImta=id==="IMTA";
  var S=isNew?{id:newId("s"),t:Date.now(),org:orgs[0]||sp0||(isImta?"":"Peixe"),w:[]}:clean((td.samples||[]).filter(function(x){return x.id===sid})[0]||{});
  if(!S.id){toast("Amostragem não encontrada");return}
  var pv0=isNew&&S.org?prevSample(id,S):null;
  if(pv0){["nTotal","lote","anP","anD","tara","taras","an"].forEach(function(k){if(pv0[k]!=null&&S[k]==null)S[k]=JSON.parse(JSON.stringify(pv0[k]))})}
  /* taras: lista com nome e peso; amostragens antigas (tara única) passam a uma tara "Tara" */
  var TARAS=(S.taras||[]).map(function(t){return {n:t.n,g:t.g}});if(!TARAS.length&&+S.tara>0)TARAS=[{n:"Tara",g:+S.tara}];
  var IND=indOf(S).map(function(x){var ta=x.ta!=null?x.ta:(x.tg==null&&+S.tara>0?"Tara":"");return {w:x.w,fl:x.fl,tl:x.tl,obs:x.obs||"",orig:x.orig||"",dest:x.dest||"",no:x.no,ta:ta}});
  var AN=[{l:"Tanque",p:"",d:null},{l:"Tina",p:"",d:null}];(S.an&&S.an.length?S.an:(S.anP||S.anD!=null?[{l:"Tanque",p:S.anP||"",d:S.anD}]:[])).forEach(function(a){var k=/tina/i.test(a.l||"")?1:0;AN[k]={l:AN[k].l,p:a.p||"",d:a.d,ppm:a.ppm,v:a.v}});
  var TKOPTS='<datalist id="tk-dl">'+TANKS.slice().sort(byGroup).map(function(t){return '<option value="'+t.id+'">'}).join("")+'</datalist>';
  function v(x){return x==null?"":String(x).replace(".",",")}
  function T(idr,label,big){return '<div class="smp-k'+(big?' big':'')+'"><small>'+label+'</small><b id="'+idr+'">—</b></div>'}
  var base=isImta?SAMPLE_ORGS:[sp0||"Peixe"];
  var allOrgs=orgs.concat(base.filter(function(o){return o&&orgs.indexOf(o)<0}));
  function F(idf,label,val,ph,mode,cls){return '<div class="field'+(cls?' '+cls:'')+'"><label class="lbl" for="'+idf+'">'+label+'</label><input id="'+idf+'" '+(mode?'inputmode="'+mode+'" ':'')+'autocomplete="off" placeholder="'+(ph||"")+'" value="'+esc(v(val))+'"></div>'}
  var body='<div class="smpform">'+
    '<div class="smp-hdr"><div><b id="s-name">—</b><span id="s-sub"></span></div><input id="s-date" type="date" value="'+dateVal(S.t)+'" max="'+todayKey()+'" aria-label="Data da amostragem"></div>'+
    '<div class="lbl" style="margin-top:12px">'+(isImta?'Organismo':'Espécie')+'</div><div class="smp-orgs" id="s-orgs">'+allOrgs.map(function(o){return '<button type="button" class="tkc'+(o===S.org?' on':'')+'" data-org="'+esc(o)+'">'+esc(o)+'</button>'}).join("")+
      '<input id="s-org" maxlength="40" placeholder="Outro…" value="'+(allOrgs.indexOf(S.org)<0?esc(S.org||""):"")+'"></div>'+
    '<div class="formgrid smp-meta">'+F("s-lote","Lote",S.lote,"","","")+F("s-age","Idade",S.age,"Ex.: 2 anos","","")+F("s-nt","Nº no tanque",S.nTotal,"","numeric","")+F("s-dead","Mortos",S.dead,"desde a anterior","numeric","")+'</div>'+
    '<div class="smp-box"><div class="lbl">Anestesia</div>'+anRowsHTML("s-an",AN,tankVol(id),readOnly)+
      '<div class="formgrid" style="margin-top:6px">'+F("s-temp","Temp. água (°C)",S.temp,"Ex.: 24,5","decimal","")+'</div></div>'+
    '<div class="smp-box"><div class="lbl">Taras <small>— a descontar do peso (toalha, manga, chalavar…)</small></div><div id="s-taras"></div>'+(readOnly?'':'<button type="button" class="btn ghost sm" id="s-tadd">+ Tara</button>')+'<div id="s-trng"></div><p class="hint" id="s-tarah" style="margin:6px 0 0">Escreva os pesos como saem na balança e escolha em cada peixe a tara usada.</p></div>'+
    '<div class="lbl" style="margin-top:14px;display:flex;justify-content:space-between;align-items:baseline">Indivíduos <small id="s-indn" style="text-transform:none;letter-spacing:0"></small></div>'+
    (readOnly?'':'<div class="ind-mode" role="tablist"><button type="button" data-im="one">Peixe a peixe</button><button type="button" data-im="tab">Tabela</button></div>')+
    '<div id="ind-area"></div>'+
    '<details class="smp-batch"'+(S.batchG?' open':'')+'><summary>Pesaram em conjunto?</summary><div class="formgrid">'+
      '<div class="field"><label class="lbl" for="s-bg">Peso total (g)</label><input id="s-bg" inputmode="decimal" value="'+v(S.batchG)+'"></div>'+
      '<div class="field"><label class="lbl" for="s-bn">Nº de indivíduos</label><input id="s-bn" inputmode="numeric" value="'+v(S.batchN)+'"></div></div></details>'+
    '<div class="smp-res">'+T("s-rmean","Peso médio",1)+T("s-rbio","Biomassa",1)+T("s-rgr","Crescimento",1)+T("s-rfl","Comp. furca")+T("s-rtl","Comp. total")+T("s-rk","Fator K")+T("s-rn","Amostrados")+T("s-rsd","Desvio · CV")+T("s-rmm","Mín · máx")+T("s-rsex","Sexo F · M · ?")+T("s-rdef","Com obs./deform.")+T("s-rmort","Mortalidade")+T("s-rsgr","TCE")+'</div>'+
    '<div id="s-byorig"></div><div id="s-bydest"></div>'+
    '<div class="field" style="margin-top:10px"><label class="lbl" for="s-obs">Observações gerais</label><textarea id="s-obs" maxlength="400" style="min-height:50px">'+esc(S.obs||"")+'</textarea></div>'+
    (readOnly?'':'<div class="row esave"><button class="btn smp" id="s-save" style="flex:1;justify-content:center">Guardar</button>'+(isNew?'':'<button class="btn ghost" id="s-del">Apagar</button>')+'</div>'+(isNew?'':'<button type="button" class="btn ghost wide" id="s-move" style="margin-top:8px;justify-content:center">↪ Passar peixes para outro tanque…</button>'))+
    '<details class="eproto"><summary>Fórmulas</summary><ul><li><b>Peso médio</b> = soma dos pesos ÷ nº (ou peso total ÷ nº)</li><li><b>Biomassa</b> = peso médio × nº no tanque</li><li><b>Fator K</b> = 100 × peso ÷ comprimento³ (comprimento à furca; se não houver, o total)</li><li><b>Sexo</b>: obs. começadas por F ou M (com "?" contam como incertos)</li><li><b>Mortalidade</b> = mortos ÷ (vivos + mortos) × 100</li><li><b>Crescimento</b> = (peso médio − anterior) ÷ dias · <b>TCE</b> = (ln peso − ln anterior) ÷ dias × 100</li></ul></details></div>';
  openSheet(isNew?"Nova amostragem · "+esc(BYID[id].label):"Amostragem · "+esc(BYID[id].label),"",body,function(m){
    var SPLIT=true,tb=null,lastObs=null,MODE=readOnly?"tab":(function(){try{return localStorage.getItem("smp_mode")||(innerWidth<700?"one":"tab")}catch(e){return "tab"}})(),cur=0;
    function taraNow(){return TARAS.some(function(t){return t.n&&t.g>0})}
    function tg(x){if(!x||!x.ta)return 0;var t=TARAS.filter(function(z){return z.n===x.ta})[0];return t&&t.g>0?+t.g:0}
    function netTxt(w,x){var t=tg(x);return w>0?nf1(Math.max(0,w-t),1):""}
    function taraOpts(sel){return '<option value="">sem</option>'+TARAS.filter(function(t){return t.n}).map(function(t){return '<option value="'+esc(t.n)+'"'+(t.n===sel?' selected':'')+'>'+esc(t.n)+'</option>'}).join("")}
    function renderTaras(){var el=$("s-taras");if(!el)return;el.innerHTML=TARAS.map(function(t,i){return '<div class="ta-r"><input data-tn="'+i+'" placeholder="Nome (ex.: Toalha)" value="'+esc(t.n||"")+'"'+(readOnly?' disabled':'')+'><input data-tg="'+i+'" inputmode="decimal" placeholder="Peso" value="'+esc(v(t.g))+'"'+(readOnly?' disabled':'')+'><small>g</small>'+(readOnly?'':'<button type="button" class="rdel ta-x" data-tx="'+i+'" title="Tirar">×</button>')+'</div>'}).join("")||'<p class="hint" style="margin:0">Sem tara — os pesos ficam como escritos.</p>'}
    function drawRng(){var el=$("s-trng");if(!el)return;var n=Math.max(1,nFilled());el.innerHTML=!readOnly&&taraNow()?taraRangeHTML(TARAS,n):"";
      if($("tr-ok"))$("tr-ok").onclick=function(){var a=parseInt($("tr-a").value,10),b=parseInt($("tr-b").value,10),nm=$("tr-n").value;if(!(a>=1&&b>=a)){toast("Indique os números dos peixes");return}
        for(var i=a-1;i<b;i++){if(!IND[i])IND[i]={obs:""};IND[i].ta=nm}toast((nm||"Sem tara")+": peixes "+a+" a "+b);taraChanged(true);setTimeout(function(){if($("tr-a")){$("tr-a").value=b+1;$("tr-b").value=Math.max(b+1,nFilled())}},400)}}
    function taraChanged(){drawRng();clearTimeout(taraChanged.t);taraChanged.t=setTimeout(function(){if(MODE==="tab"){var w=$("ind-area").querySelector(".ind-wrap"),y=w?w.scrollTop:0;renderTable.keep=true;renderTable();var w2=$("ind-area").querySelector(".ind-wrap");if(w2)w2.scrollTop=y}else renderOne();show()},300)}
    function pnum(x){x=String(x).replace(",",".").trim();if(!x)return null;var n=parseFloat(x);return isFinite(n)?n:null}
    function filled(x){return x&&(x.w>0||x.fl>0||x.tl>0||(x.obs||"").trim())}
    function nFilled(){return IND.filter(filled).length}
    var QUICK=["F","M","F?","M?","Deformação","Escoliose"];
    function quickHTML(){return readOnly?'':'<div class="ind-quick"><span>Obs.:</span>'+QUICK.map(function(q){return '<button type="button" class="tkc" data-q="'+q+'">'+q+'</button>'}).join("")+'</div>'}
    function applyQuick(el,q){var c=el.value.trim(),rest=c.replace(/^(F|M|N)\s*\??/i,"").trim();el.value=/^(F|M)\??$/.test(q)?(q+(rest?" "+rest:"")):(c?c+" ":"")+q.toLowerCase();el.dispatchEvent(new Event("input",{bubbles:true}))}
    function bindQuick(getEl){$("ind-area").querySelectorAll(".ind-quick [data-q]").forEach(function(b){b.addEventListener("pointerdown",function(e){e.preventDefault()});b.onclick=function(){var el=getEl();if(el){applyQuick(el,b.dataset.q);el.focus()}}})}
    /* ---- modo TABELA ---- */
    function rowHTML(i){var x=IND[i]||{};function c(k,mode){return '<td><input data-r="'+i+'" data-c="'+k+'" '+(mode?'inputmode="'+mode+'" ':'')+'autocomplete="off" enterkeyhint="next" value="'+esc(k==="obs"?(x.obs||""):v(x[k]))+'"'+(readOnly?' disabled':'')+'></td>'}
      var nn=i+1;return '<tr><td class="n">'+(readOnly?nn:'<button type="button" class="rdel" data-del="'+i+'" title="Tocar para apagar a linha">'+nn+'</button>')+'</td><td class="og"><input data-r="'+i+'" data-c="orig" list="tk-dl" autocapitalize="characters" autocomplete="off" enterkeyhint="next" placeholder="'+esc(id)+'" value="'+esc(x.orig&&x.orig!==id?x.orig:"")+'"'+(readOnly?' disabled':'')+'></td><td class="og dst"><input data-r="'+i+'" data-c="dest" list="tk-dl" autocapitalize="characters" autocomplete="off" enterkeyhint="next" placeholder="'+esc(id)+'" value="'+esc(x.dest||"")+'"'+(readOnly?' disabled':'')+'></td>'+(taraNow()?'<td class="ta"><select data-r="'+i+'" data-c="ta"'+(readOnly?' disabled':'')+'>'+taraOpts(x.ta)+'</select></td>':'')+c("w","decimal")+(taraNow()?'<td class="net" data-net="'+i+'">'+netTxt(x.w,x)+'</td>':'')+c("fl","decimal")+c("tl","decimal")+c("obs","")+'</tr>'}
    function addRows(k){for(var i=0;i<k;i++){IND.push({obs:""});tb.insertAdjacentHTML("beforeend",rowHTML(IND.length-1))}}
    function ensureTail(){var last=IND[IND.length-1];if(!IND.length||filled(last))addRows(1)}
    function renderTable(){
      $("ind-area").innerHTML='<div class="ind-wrap"><table class="indt has-og'+(taraNow()?' has-net':'')+'"><thead><tr><th>Nº</th><th class="c-og">Origem<small>veio de</small></th><th class="c-dst">Destino<small>vai para</small></th>'+(taraNow()?'<th class="c-ta">Tara</th><th class="c-w">Bruto<small>g</small></th><th class="net c-net">Líquido<small>g</small></th>':'<th class="c-w">Peso<small>g</small></th>')+'<th class="c-fl">Furca<small>cm</small></th><th class="c-tl">Total<small>cm</small></th><th class="c-obs">Obs./deform.</th></tr></thead><tbody id="ind-b"></tbody></table></div>'+TKOPTS+
        (readOnly?'':'<div class="ind-add"><button type="button" class="btn ghost sm" data-add="1">+ 1 peixe</button><button type="button" class="btn ghost sm" data-add="10">+ 10 linhas</button><button type="button" class="btn ghost sm" id="rm-last">− 1 linha</button><button type="button" class="btn ghost sm" id="rm-empty">Tirar vazias</button></div><p class="hint" style="margin:4px 0 0">Enter passa à célula seguinte · toque no nº da linha para a apagar</p>')+quickHTML();
      tb=$("ind-b");tb.innerHTML=IND.map(function(_,i){return rowHTML(i)}).join("");if(!readOnly&&!renderTable.keep){ensureTail();while(IND.length<5)addRows(1)}renderTable.keep=false;
      var onIn=function(e){var t=e.target;if(!t.dataset.c)return;var r=+t.dataset.r;IND[r]=IND[r]||{obs:""};if(t.dataset.c==="obs")IND[r].obs=t.value;else if(t.dataset.c==="ta")IND[r].ta=t.value;else if(t.dataset.c==="orig"||t.dataset.c==="dest")IND[r][t.dataset.c]=t.value.toUpperCase().replace(/\s+/g,"");else IND[r][t.dataset.c]=pnum(t.value);
        if(t.dataset.c==="w"&&IND[r].ta==null&&taraNow()){var pv=r>0&&IND[r-1]?IND[r-1].ta:(TARAS[0]?TARAS[0].n:"");IND[r].ta=pv||"";var ts=tb.querySelector('select[data-r="'+r+'"]');if(ts)ts.value=IND[r].ta}
        /* a origem passa para a linha seguinte (os peixes do mesmo tanque vêm seguidos) */
        ["orig","dest"].forEach(function(k){if(t.dataset.c!==k&&!IND[r][k]&&r>0&&IND[r-1]&&IND[r-1][k]){IND[r][k]=IND[r-1][k];var oi=tb.querySelector('[data-r="'+r+'"][data-c="'+k+'"]');if(oi)oi.value=IND[r][k]}});
        if(t.dataset.c==="w"||t.dataset.c==="ta"){var nc=tb.querySelector('[data-net="'+r+'"]');if(nc)nc.textContent=netTxt(IND[r].w,IND[r])}
        if(r===IND.length-1)ensureTail();show()};tb.addEventListener("input",onIn);tb.addEventListener("change",function(e){if(e.target.tagName==="SELECT")onIn(e)});
      tb.addEventListener("focusin",function(e){var c=e.target.dataset.c;if(c)lastObs=c==="obs"?e.target:tb.querySelector('[data-r="'+e.target.dataset.r+'"][data-c="obs"]')});
      var ORD=["w","fl","tl","obs"];
      tb.addEventListener("keydown",function(e){if(e.key!=="Enter")return;var t=e.target;if(!t.dataset.c)return;e.preventDefault();var r=+t.dataset.r,ci=ORD.indexOf(t.dataset.c),nr=ci<3?r:r+1,nc=ci<3?ORD[ci+1]:"w";ensureTail();
        var n=tb.querySelector('[data-r="'+nr+'"][data-c="'+nc+'"]');if(n){n.focus();n.select&&n.select();n.scrollIntoView({block:"nearest"})}});
      $("ind-area").querySelectorAll("[data-add]").forEach(function(b){b.onclick=function(){var k=+b.dataset.add,first=IND.length;addRows(k);var n=tb.querySelector('[data-r="'+first+'"][data-c="w"]');if(n){n.focus();n.scrollIntoView({block:"nearest"})}}});
      function redraw(){var y=$("ind-area").querySelector(".ind-wrap").scrollTop;lastObs=null;renderTable.keep=true;renderTable();show();$("ind-area").querySelector(".ind-wrap").scrollTop=y}
      tb.addEventListener("click",function(e){var b=e.target.closest("[data-del]");if(!b)return;var i=+b.dataset.del;
        if(!filled(IND[i])||b.classList.contains("arm")){IND.splice(i,1);if(!IND.length)IND.push({obs:""});redraw();return}
        tb.querySelectorAll(".rdel.arm").forEach(function(x){x.classList.remove("arm");x.textContent=+x.dataset.del+1});b.classList.add("arm");b.textContent="×";setTimeout(function(){if(b.isConnected&&b.classList.contains("arm")){b.classList.remove("arm");b.textContent=i+1}},3000)});
      $("rm-last").onclick=function(){var b=this;if(IND.length<=1){return}var x=IND[IND.length-1];if(filled(x)&&!b.dataset.c){b.dataset.c=1;b.textContent="Apagar nº "+IND.length+"?";setTimeout(function(){if(b.isConnected){delete b.dataset.c;b.textContent="− 1 linha"}},3000);return}IND.pop();redraw()};
      $("rm-empty").onclick=function(){IND=IND.filter(filled);IND.push({obs:""});redraw()};
      bindQuick(function(){if(lastObs)return lastObs;var k=0;IND.forEach(function(x,i){if(filled(x))k=i});return tb.querySelector('[data-r="'+k+'"][data-c="obs"]')});
    }
    /* ---- modo PEIXE A PEIXE (um cartão grande, lista compacta por baixo) ---- */
    function renderOne(){
      while(IND.length&&!filled(IND[IND.length-1])&&IND.length-1>cur)IND.pop();
      if(cur>IND.length)cur=IND.length;var x=IND[cur]||{obs:""},isLast=cur>=nFilled();
      $("ind-area").innerHTML='<div class="one-card"><div class="one-h"><button type="button" class="one-nav" id="o-prev"'+(cur?'':' disabled')+' aria-label="Anterior">‹</button><b>Peixe '+(cur+1)+'</b><span>'+(isLast?'novo':'a editar')+'</span><button type="button" class="one-nav" id="o-next"'+(cur<IND.length-1||filled(IND[cur])?'':' disabled')+' aria-label="Seguinte">›</button></div>'+
        '<div class="one-ogd"><label class="one-obs one-og"><span>Origem <small>veio de</small></span><input id="o-og" list="tk-dl" autocapitalize="characters" autocomplete="off" enterkeyhint="next" placeholder="'+esc(id)+'" value="'+esc((function(o){return o&&o!==id?o:""})(x.orig||(cur>0&&IND[cur-1]?IND[cur-1].orig||"":"")))+'"></label>'+
        '<label class="one-obs one-og"><span>Destino <small>vai para</small></span><input id="o-dst" list="tk-dl" autocapitalize="characters" autocomplete="off" enterkeyhint="next" placeholder="'+esc(id)+'" value="'+esc(x.dest||(cur>0&&IND[cur-1]?IND[cur-1].dest||"":""))+'"></label></div>'+TKOPTS+
        (function(){if(!taraNow())return "";if(x.ta==null)x.ta=cur>0&&IND[cur-1]&&IND[cur-1].ta!=null?IND[cur-1].ta:(TARAS[0]?TARAS[0].n:"");return '<div class="o-ta"><span>Tara</span>'+[""].concat(TARAS.filter(function(t){return t.n}).map(function(t){return t.n})).map(function(n){var t=TARAS.filter(function(z){return z.n===n})[0];return '<button type="button" class="tkc'+((x.ta||"")===n?' on':'')+'" data-ota="'+esc(n)+'">'+(n?esc(n)+' <small>'+nf1(t.g)+' g</small>':'Sem tara')+'</button>'}).join("")+'</div>'})()+
        '<div class="one-grid"><label><span>Peso <small>'+(taraNow()?'balança':'g')+'</small></span><input id="o-w" inputmode="decimal" enterkeyhint="next" autocomplete="off" value="'+v(x.w)+'"><em class="o-net" id="o-net">'+(tg(x)&&netTxt(x.w,x)?'= '+netTxt(x.w,x)+' g sem tara':'')+'</em></label>'+
        '<label><span>Furca <small>cm</small></span><input id="o-fl" inputmode="decimal" enterkeyhint="next" autocomplete="off" value="'+v(x.fl)+'"></label>'+
        '<label><span>Total <small>cm</small></span><input id="o-tl" inputmode="decimal" enterkeyhint="next" autocomplete="off" value="'+v(x.tl)+'"></label></div>'+
        '<label class="one-obs"><span>Obs. / deformações</span><input id="o-obs" enterkeyhint="done" autocomplete="off" value="'+esc(x.obs||"")+'" placeholder="Ex.: F, M?, escoliose…"></label>'+quickHTML()+
        '<div class="one-act">'+(filled(IND[cur])&&!isLast?'<button type="button" class="btn ghost" id="o-del">Apagar</button>':'')+'<button type="button" class="btn smp" id="o-ok">'+(isLast?'Guardar e seguinte ›':'Guardar ›')+'</button></div></div>'+
        (nFilled()?'<div class="one-list">'+IND.map(function(y,i){if(!filled(y))return "";return '<button type="button" class="one-li'+(i===cur?' on':'')+'" data-oi="'+i+'"><b>'+(i+1)+'</b><span>'+(y.orig?'<i class="ogtag">'+esc(y.orig)+'</i>':'')+(y.dest&&y.dest!==id?'<i class="dsttag">→ '+esc(y.dest)+'</i>':'')+(y.w?nf1(Math.max(0,y.w-tg(y)),1)+' g':'—')+'</span><span>'+(y.fl?nf1(y.fl)+'':'—')+' / '+(y.tl?nf1(y.tl):'—')+' cm</span><em>'+esc(y.obs||"")+'</em></button>'}).join("")+'</div>':'');
      var F=["o-w","o-fl","o-tl","o-obs"];
      function grab(){var y=IND[cur]||(IND[cur]={obs:""});y.orig=$("o-og").value.toUpperCase().replace(/\s+/g,"");y.dest=$("o-dst").value.toUpperCase().replace(/\s+/g,"");y.w=pnum($("o-w").value);if($("o-net"))$("o-net").textContent=tg(y)&&netTxt(y.w,y)?"= "+netTxt(y.w,y)+" g sem tara":"";y.fl=pnum($("o-fl").value);y.tl=pnum($("o-tl").value);y.obs=$("o-obs").value}
      F.forEach(function(f,i){$(f).addEventListener("input",function(){grab();show()});$(f).addEventListener("keydown",function(e){if(e.key!=="Enter")return;e.preventDefault();if(i<3){$(F[i+1]).focus();$(F[i+1]).select()}else ok()})});
      $("o-og").addEventListener("input",function(){grab();show()});$("o-dst").addEventListener("input",function(){grab();show()});
      $("ind-area").querySelectorAll("[data-ota]").forEach(function(b){b.onclick=function(){var y=IND[cur]||(IND[cur]={obs:""});y.ta=b.dataset.ota;$("ind-area").querySelectorAll("[data-ota]").forEach(function(z){z.classList.toggle("on",z===b)});grab();show();$("o-w").focus()}});$("o-og").addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();$("o-w").focus()}});
      function ok(){grab();if(!filled(IND[cur])){$("o-w").focus();return}IND=IND.filter(filled);cur=IND.length;IND.push({obs:""});renderOne();show();var w=$("o-w");if(w){w.focus()}}
      $("o-ok").onclick=ok;
      if($("o-del"))$("o-del").onclick=function(){IND.splice(cur,1);if(cur>=IND.length)cur=Math.max(0,IND.length-1);renderOne();show()};
      $("o-prev").onclick=function(){grab();if(cur>0){cur--;renderOne()}};$("o-next").onclick=function(){grab();if(cur<IND.length-1||filled(IND[cur])){cur++;if(cur>=IND.length)IND.push({obs:""});renderOne()}};
      $("ind-area").querySelectorAll("[data-oi]").forEach(function(b){b.onclick=function(){grab();cur=+b.dataset.oi;renderOne();$("o-w").focus()}});
      bindQuick(function(){return $("o-obs")});
      var li=$("ind-area").querySelector(".one-li.on");if(li)li.scrollIntoView({block:"nearest"});
    }
    function setMode(md){if(!readOnly)try{localStorage.setItem("smp_mode",md)}catch(e){}
      if(md==="one"){IND=IND.filter(filled);cur=IND.length;IND.push({obs:""})}else{IND=IND.filter(filled)}
      MODE=md;m.querySelectorAll("[data-im]").forEach(function(b){b.classList.toggle("on",b.dataset.im===md)});(md==="one"?renderOne:renderTable)();show()}
    m.querySelectorAll("[data-im]").forEach(function(b){b.onclick=function(){setMode(b.dataset.im)}});
    renderTaras();drawRng();var ANB=anBind("s-an",AN);
    $("s-taras").addEventListener("input",function(e){var t=e.target;if(t.dataset.tn!=null){var i=+t.dataset.tn,old=TARAS[i].n;TARAS[i].n=t.value.trim();IND.forEach(function(x){if(old&&x.ta===old)x.ta=TARAS[i].n})}else if(t.dataset.tg!=null)TARAS[+t.dataset.tg].g=pnum(t.value);taraChanged()});
    $("s-taras").addEventListener("click",function(e){var b=e.target.closest("[data-tx]");if(!b)return;var i=+b.dataset.tx,n=TARAS[i].n;TARAS.splice(i,1);IND.forEach(function(x){if(x.ta===n)x.ta=""});renderTaras();taraChanged()});
    if($("s-tadd"))$("s-tadd").onclick=function(){var names=["Toalha","Manga","Chalavar","Balde"],used=TARAS.map(function(t){return t.n}),nm=names.filter(function(n){return used.indexOf(n)<0})[0]||"";TARAS.push({n:nm,g:null});renderTaras();var el=$("s-taras").querySelector('[data-tg="'+(TARAS.length-1)+'"]');if(el)el.focus();taraChanged()};
    function num(x){var el=$(x);if(!el)return null;var s=String(el.value).replace(",",".").trim();if(s==="")return null;var n=parseFloat(s);return isFinite(n)?n:null}
    function read(){var d=$("s-date").value;if(d){var keep=new Date(S.t),nd=new Date(d+"T00:00:00");nd.setHours(keep.getHours(),keep.getMinutes());S.t=nd.getTime()}
      var typed=$("s-org").value.trim(),on=m.querySelector(".smp-orgs .tkc.on");S.org=typed||(on?on.dataset.org:"");
      var I=IND.filter(function(x){return x&&(x.w>0||x.fl>0||x.tl>0||(x.obs||"").trim())}).map(function(x){var o={};if(x.w>0)o.w=x.w;if(x.fl>0)o.fl=x.fl;if(x.tl>0)o.tl=x.tl;if((x.obs||"").trim())o.obs=x.obs.trim();var og=normTank(x.orig)||String(x.orig||"").trim();o.orig=og||id;var dd=normTank(x.dest)||String(x.dest||"").trim();if(dd&&dd!==id)o.dest=dd;var g=tg(x);if(x.ta&&g){o.ta=x.ta;o.tg=g}else if(TARAS.length)o.tg=0;return o});
      S.ind=I;S.w=I.map(function(x){return x.w}).filter(function(x){return x>0});
      S.batchG=num("s-bg");S.batchN=num("s-bn");S.nTotal=num("s-nt");S.dead=num("s-dead");S.obs=$("s-obs").value.trim();
      S.lote=$("s-lote").value.trim()||null;S.age=$("s-age").value.trim()||null;S.temp=num("s-temp");
      var AR=ANB.read();S.an=anClean(AR.an);S.anTv=AR.tv;var a0=S.an[0]||{};S.anP=a0.p||null;S.anD=a0.d!=null?a0.d:null;
      S.taras=TARAS.filter(function(t){return t.n&&t.g>0}).map(function(t){return {n:t.n,g:t.g}});S.tara=null}
    function show(){read();var p=prevSample(id,S),c=sampleCalc(S,p),n=S.org?sampleNo(id,S):0;function set(i,t,cls){var e=$(i);if(e){e.textContent=t;e.className=cls||""}}
      set("s-name",S.org?sampleName(n):(isImta?"Escolha o organismo":"Escolha a espécie"));$("s-sub").textContent=S.org?" · "+S.org+(p?" · anterior: "+fdShort(p.t):""):"";
      $("s-indn").textContent=c.nInd?c.nInd+(c.nInd===1?" indivíduo":" indivíduos"):"";
      set("s-rmean",c.mean!=null?nf1(c.mean,1)+" g":"—");set("s-rbio",c.bio!=null?nf1(c.bio,2)+" kg":"—");
      set("s-rgr",c.gDay!=null?(c.gain>=0?"+":"")+nf1(c.gDay,2)+" g/dia":(n<=1?"inicial":"—"),c.gDay==null?"":c.gDay>=0?"good":"bad");
      set("s-rfl",c.flMean!=null?nf1(c.flMean,1)+" cm":"—");set("s-rtl",c.tlMean!=null?nf1(c.tlMean,1)+" cm":"—");set("s-rk",c.k!=null?nf1(c.k,2):"—");
      set("s-rn",c.n?String(c.n):"—");set("s-rsd",c.sd!=null?nf1(c.sd,0)+" g · "+nf1(c.cv,0)+"%":"—");set("s-rmm",c.min!=null?nf1(c.min,0)+" · "+nf1(c.max,0)+" g":"—");
      set("s-rsex",c.nF||c.nM||c.nU?c.nF+" · "+c.nM+" · "+c.nU:"—");set("s-rdef",c.def?String(c.def):"—");
      set("s-rmort",c.mort!=null?nf1(c.mort,1)+" %":"—");set("s-rsgr",c.sgr!=null?nf1(c.sgr,2)+" %/dia":"—");
      var th=$("s-tarah");if(th)th.innerHTML=taraNow()?"Escolha em cada peixe a tara usada (coluna <b>Tara</b>). Os resultados já estão <b>sem a tara</b>.":"Escreva os pesos como saem na balança. Se usou toalha, manga ou chalavar, acrescente a tara.";
      var dg={},dn=0;(S.ind||[]).forEach(function(x){var k=x.dest||id;dg[k]=(dg[k]||0)+1;if(x.dest)dn++});var de=$("s-bydest");
      if(de){var keep=$("s-split")?$("s-split").checked:SPLIT;SPLIT=keep;de.innerHTML=dn?'<div class="lbl" style="margin-top:12px">Por tanque de destino</div><div class="dst-sum">'+Object.keys(dg).map(function(k){return '<span><i class="dsttag">→ '+esc(k)+'</i>'+dg[k]+(dg[k]===1?' peixe':' peixes')+'</span>'}).join("")+'</div>'+
        (readOnly?'':'<label class="check smp-split"><input type="checkbox" id="s-split"'+(SPLIT?' checked':'')+'> Registar a transferência dos peixes para os tanques de destino <small>Ao guardar: fica uma transferência '+esc(BYID[id].label)+' → destino (nº de peixes e kg) e a amostragem passa a ser o ponto de partida desses tanques. A amostragem continua toda aqui no '+esc(BYID[id].label)+'.</small></label>'):""}
      var bo=byOrigin(S),el=$("s-byorig");if(el)el.innerHTML=bo.length>1||(bo.length===1&&bo[0].orig)?'<div class="lbl" style="margin-top:12px">Por tanque de origem</div><table class="htable byog"><thead><tr><th>Origem</th><th>Nºs</th><th>Peixes</th><th>Peso médio</th><th>Furca</th><th>Total</th></tr></thead><tbody>'+bo.map(function(g){return '<tr><td><b>'+esc(g.orig||"—")+'</b></td><td>'+esc(g.range)+'</td><td>'+g.n+'</td><td>'+(g.w!=null?nf1(g.w,0)+' g':'—')+'</td><td>'+(g.fl!=null?nf1(g.fl)+' cm':'—')+'</td><td>'+(g.tl!=null?nf1(g.tl)+' cm':'—')+'</td></tr>'}).join("")+'</tbody></table>':"";
    }
    if(readOnly)m.querySelectorAll(".smpform input,.smpform textarea,.smp-orgs button").forEach(function(i){i.disabled=true});
    m.querySelectorAll(".smp-orgs [data-org]").forEach(function(b){b.onclick=function(){m.querySelectorAll(".smp-orgs .tkc").forEach(function(x){x.classList.toggle("on",x===b)});$("s-org").value="";
      if(isNew){var pv=prevSample(id,{id:S.id,org:b.dataset.org,t:S.t});if(pv&&pv.nTotal&&!$("s-nt").value)$("s-nt").value=v(pv.nTotal)}show()}});
    $("s-org").addEventListener("input",function(){if(this.value.trim())m.querySelectorAll(".smp-orgs .tkc").forEach(function(x){x.classList.remove("on")})});
    m.querySelector(".smpform").addEventListener("input",show);m.querySelector(".smpform").addEventListener("change",show);setMode(MODE);
    if($("s-save"))$("s-save").onclick=function(){read();if(!S.org){toast(isImta?"Escolha o organismo":"Indique a espécie");return}
      var c0=sampleCalc(S,null);if(c0.mean==null&&!c0.nInd&&!S.obs&&S.dead==null){toast("Introduza pelo menos um indivíduo");var f0=$("ind-area").querySelector("input");if(f0)f0.focus();return}
      var bad=(S.ind||[]).filter(function(x){return x.dest&&!BYID[x.dest]}).map(function(x){return x.dest});if(bad.length){toast("Destino desconhecido: "+bad.filter(function(v,i,a){return a.indexOf(v)===i}).join(", "));return}
      var sp=$("s-split")&&$("s-split").checked,go=sp?(S.ind||[]).filter(function(x){return x.dest}):[],gd={};go.forEach(function(x){(gd[x.dest]=gd[x.dest]||[]).push(x)});
      syncXfer(sp?gd:{});
      if(S.anTv>0)saveTankVol(id,S.anTv);delete S.anTv;
      S.by=me?me.name:"";S.upd=Date.now();var t2=tankData(id),A=(t2.samples||[]).filter(function(x){return x.id!==S.id});A.push(clean(S));A.sort(function(a,b){return a.t-b.t});t2.samples=A.slice(-200);t2.updatedAt=Date.now();
      var n=sampleNo(id,S),c=sampleCalc(S,prevSample(id,S));if(isNew)logTo(t2,sampleName(n)+" de "+S.org+" ("+fdShort(S.t)+")"+(c.mean!=null?": peso médio "+nf1(c.mean)+" g":"")+(c.n?", n="+c.n:""));
      sampleToFicha(id,S,c);
      persist(BYID[id].label+": "+sampleName(n).toLowerCase()+" de "+S.org+" guardada"+(go.length?" · transferência para "+Object.keys(gd).join(", "):""));openSamples(id);renderPanel()};
    function syncXfer(gd){sampleXfer(id,S,gd)}
    if($("s-move"))$("s-move").onclick=function(){read();var bo=byOrigin(S).filter(function(g){return g.orig});
      if(!bo.length){toast("Os peixes não têm origem indicada — preencha a coluna Origem primeiro");return}
      var opts2=TANKS.slice().sort(byGroup).map(function(t){return t.id}).filter(function(x){return x!==id});
      openSheet("Passar peixes para outro tanque","Os peixes escolhidos saem desta amostragem e ficam numa amostragem do outro tanque, com a mesma data, anestesia, temperatura e tara.",
        '<div class="lbl">Que peixes (por origem)?</div><div class="mv-or">'+bo.map(function(g){return '<label class="check"><input type="checkbox" data-mo="'+esc(g.orig)+'"> <b>'+esc(g.orig)+'</b> · '+g.n+(g.n===1?' peixe':' peixes')+' (nºs '+esc(g.range)+')</label>'}).join("")+'</div>'+
        '<div class="field" style="margin-top:10px"><label class="lbl" for="mv-tk">Para o tanque</label><select id="mv-tk" class="ss-sel"><option value="">Escolher…</option>'+opts2.map(function(o){return '<option>'+o+'</option>'}).join("")+'</select></div>'+
        '<button class="btn smp wide" id="mv-ok" style="margin-top:12px;justify-content:center">Passar peixes</button>',function(m2){
        $("mv-ok").onclick=function(){var O=[].slice.call(m2.querySelectorAll("[data-mo]:checked")).map(function(c){return c.dataset.mo}),to=$("mv-tk").value;
          if(!O.length){toast("Escolha pelo menos um grupo");return}if(!to){toast("Escolha o tanque");return}
          var all=S.ind||[],mv=all.filter(function(x){return O.indexOf(x.orig)>=0}),st=all.filter(function(x){return O.indexOf(x.orig)<0});
          if(!st.length&&!confirm("Todos os peixes vão passar para "+to+". Esta amostragem fica vazia e é apagada. Continuar?"))return;
          var t2=tankData(id);S.ind=st;S.w=st.map(function(x){return x.w}).filter(function(x){return x>0});S.upd=Date.now();
          if(st.length){t2.samples=(t2.samples||[]).map(function(x){return x.id===S.id?clean(S):x});sampleToFicha(id,S,sampleCalc(S,prevSample(id,S)))}
          else{t2.samples=(t2.samples||[]).filter(function(x){return x.id!==S.id});sampleToFicha(id,S,null)}
          var N={id:newId("s"),t:S.t,org:tankSpecies(to)||S.org,anP:S.anP,anD:S.anD,an:S.an,temp:S.temp,tara:S.tara,taras:S.taras,lote:S.lote,age:S.age,by:me?me.name:"",upd:Date.now(),ind:mv,w:mv.map(function(x){return x.w}).filter(function(x){return x>0})};
          var pv=prevSample(to,N);N.nTotal=pv&&pv.nTotal!=null?pv.nTotal:null;
          var t3=tankData(to);t3.samples=(t3.samples||[]).concat([clean(N)]).sort(function(a,b){return a.t-b.t});t3.updatedAt=Date.now();t2.updatedAt=Date.now();
          logTo(t2,mv.length+" peixes da amostragem de "+fdShort(S.t)+" passados para "+to+" (origem "+O.join(", ")+")");logTo(t3,sampleName(sampleNo(to,N))+" ("+fdShort(N.t)+"): "+mv.length+" peixes vindos da folha do "+BYID[id].label+" (origem "+O.join(", ")+")");
          sampleToFicha(to,N,sampleCalc(N,prevSample(to,N)));
          persist(mv.length+" peixes passados para "+to);closeSheet();openSamples(id);renderPanel()}})};
    if($("s-del"))$("s-del").onclick=function(){var b=this;if(!b.dataset.c){b.dataset.c=1;b.textContent="Confirmar?";b.style.color="var(--alert)";return}
      if(S.xfer&&confirm("Esta amostragem registou transferências para "+Object.keys(S.xfer).join(", ")+". Apagar também essas transferências e o ponto de partida nesses tanques?"))syncXfer({});
      var t2=tankData(id),old=t2.samples;t2.samples=(t2.samples||[]).filter(function(x){return x.id!==S.id});sampleToFicha(id,S,null);persist("Amostragem apagada",{label:"Anular",fn:function(){tankData(id).samples=old;persist(null);renderPanel()}});openSamples(id);renderPanel()};
  });
}
/* ---------- Ler folha de amostragem (fotografia → amostragens por tanque) ---------- */
function samplePrompt(defTank){
  var T=TANKS.map(function(t){return t.id}).join(", ");
  return "És um assistente que lê folhas de AMOSTRAGEM de peixes de uma instalação de aquacultura (escritas à mão sobre uma tabela impressa).\n"+
   "Cabeçalho possível: DATA, TANQUE, ESPÉCIE, LOTE, IDADE, Nº DE INDIVÍDUOS NO TANQUE. Pode haver notas soltas, por ex. 'anestesia 500ppm' ou 'anestesia 500 ml' (quantidade de anestésico em mL — só o número) e 'temp = 24,5' (temperatura da água em °C).\n"+
   "ANESTESIA pode ter sido feita em dois sítios: no TANQUE e numa TINA. Ex.: 'Fenoxietanol 175 ml + 50 ml' com a nota 'Tina' → tanque 175, tina 50 (a 2.ª dose, ou a que tem 'tina' escrito, é a da tina). Devolve em \"anestesia\":{\"produto\":...,\"tanque\":175,\"tina\":50}.\n"+
   "Tabela: colunas Nº PEIXES, CHIP (opcional; '—', '-', '/' ou vazio = sem chip), PESO (g), COMP. FURCA (cm), COMP. TOTAL (cm), OBS./DEFORMAÇÕES. Nas observações aparecem letras como F, M, F?, M?, n, n? (sexo) e notas (ex.: 'sangue + esperma', 'deficiência coluna', 'escoliose') — notas escritas ao lado de uma linha pertencem a essa linha.\n"+
   "TANQUE DA AMOSTRAGEM: é o tanque do cabeçalho ou um nome de tanque escrito à parte no topo/canto da folha (ex.: 'R7')"+(defTank?"; se não houver, usa "+defTank:"")+".\n"+
   "ORIGEM: na margem esquerda podem estar escritos outros tanques (ex.: 'PP1', 'PP2', 'PP3'), junto ao primeiro peixe de cada grupo, com grupos separados por linhas vazias ou '#'. Isso indica o TANQUE DE ORIGEM desses peixes: cada peixe fica com a origem do grupo onde está, até ao grupo seguinte.\n"+
   "DESTINO: na margem DIREITA pode haver uma coluna escrita à mão (às vezes com o título 'Destino') com um tanque em cada linha (ex.: 'R12', 'R8', 'R11'). É o TANQUE PARA ONDE ESSE PEIXE FOI: lê-o linha a linha, alinhado com o peixe da mesma linha. Se não houver, destino = null.\n"+
   "PESO: se os pesos estiverem escritos em kg com 3 casas (ex.: '3,900', '2,426', '1,500' em peixes com 40–60 cm), converte para GRAMAS (3900, 2426, 1500).\n"+
   "Tanques possíveis (usa exatamente estes nomes): "+T+". Normaliza 'PP 1', 'pp1' → 'PP1', etc.\n"+
   "Regras: lê apenas o que está escrito; ignora linhas vazias; não inventes valores; vírgula decimal = ponto (48,5 → 48.5); se um número estiver ilegível ou ambíguo, devolve o melhor palpite e põe o nome do campo em \"duvida\" (\"peso\", \"furca\", \"total\", \"obs\", \"origem\", \"destino\" ou \"chip\"). Data em AAAA-MM-DD.\n"+
   "Responde só com JSON neste formato:\n"+
   "{\"data\":\"2026-10-01\",\"tanque\":\"R7\",\"especie\":null,\"lote\":null,\"idade\":null,\"n_tanque\":null,\"anestesia\":{\"produto\":\"Fenoxietanol\",\"tanque\":175,\"tina\":50},\"temp\":24.5,\"individuos\":[{\"n\":1,\"origem\":null,\"destino\":\"R12\",\"chip\":null,\"peso\":2210,\"furca\":48.5,\"total\":52.5,\"obs\":\"F\",\"duvida\":[]}]}";
}
/* Transferência pelos destinos de uma amostragem: por cada tanque de destino, uma transferência por tanque de origem
   (origem do peixe, ou o tanque da amostragem) + cópia dos peixes como ponto de partida nesse tanque.
   S.xfer[destino]={xs:{origem:id da transferência}, s:id da amostragem copiada}; guardar de novo atualiza em vez de duplicar */
function sampleXfer(id,S,gd){var X=S.xfer||{},nx={},T=transfers();
  function xids(r){var o=r.xs?Object.keys(r.xs).map(function(k){return r.xs[k]}):[];if(r.x)o.push(r.x);return o}
  function dropX(xid){var i=T.findIndex(function(z){return z.id===xid});if(i>=0)T.splice(i,1)}
  Object.keys(X).forEach(function(to){if(gd[to])return;var r=X[to];xids(r).forEach(dropX);
    if(r.s&&BYID[to]){var t3=tankData(to),c=(t3.samples||[]).filter(function(z){return z.id===r.s})[0];t3.samples=(t3.samples||[]).filter(function(z){return z.id!==r.s});if(c)sampleToFicha(to,c,null);t3.updatedAt=Date.now()}
    logTo(tankData(id),"Transferência da amostragem de "+fdShort(S.t)+" para "+to+" anulada")});
  Object.keys(gd).forEach(function(to){var L=gd[to],r=X[to]||{},old={},isNewX=!r.s,xs={};if(r.xs)Object.keys(r.xs).forEach(function(k){old[k]=r.xs[k]});if(r.x)old[id]=r.x;
    var byF={};L.forEach(function(x){var f=x.orig&&BYID[x.orig]&&x.orig!==to?x.orig:id;(byF[f]=byF[f]||[]).push(x)});
    Object.keys(old).forEach(function(f){if(!byF[f])dropX(old[f])});
    Object.keys(byF).forEach(function(f){var M=byF[f],kgT=M.reduce(function(p,x){return p+Math.max(0,(x.w||0)-(x.tg!=null?x.tg:0))},0)/1000;
      var rec=old[f]?T.filter(function(z){return z.id===old[f]})[0]:null,nw=!rec;
      if(!rec){rec={id:"x"+Date.now().toString(36)+Math.random().toString(36).slice(2,5),createdAt:Date.now()};T.push(rec)}
      Object.assign(rec,{t:S.t,from:f,to:to,out:"",outDetail:"",species:S.org||"",qty:M.length,kg:Math.round(kgT*10)/10,notes:"Amostragem de "+fdShort(S.t)+(f!==id?" (folha do "+BYID[id].label+")":""),sample:S.id,by:me?me.name:""});
      if(nw){var desc=M.length+" peixes"+(rec.kg?" · "+kg(rec.kg)+" kg":"");logTo(tankData(f),"Transferência → "+BYID[to].label+" · "+desc+" (amostragem de "+fdShort(S.t)+")");logTo(tankData(to),"Transferência ← "+BYID[f].label+" · "+desc+" (amostragem de "+fdShort(S.t)+")");tankData(f).updatedAt=Date.now()}
      xs[f]=rec.id});
    if(T.length>LIM.transfers)state.transfers=T.slice(-LIM.transfers);
    var t3=tankData(to),N=r.s?(t3.samples||[]).filter(function(z){return z.id===r.s})[0]:null;
    if(!N){N={id:newId("s"),t:S.t,org:S.org||tankSpecies(to),lote:S.lote,age:S.age}}
    Object.assign(N,{from:S.id,fromTank:id,anP:S.anP,anD:S.anD,an:S.an,temp:S.temp,taras:S.taras,tara:null,by:me?me.name:"",upd:Date.now(),ind:clean(L),obs:"Ponto de partida: peixes vindos da amostragem do "+BYID[id].label+" ("+fdShort(S.t)+")"});
    N.w=N.ind.map(function(x){return Math.max(0,(x.w||0)-(x.tg||0))}).filter(function(x){return x>0});
    var pvN=prevSample(to,N);N.nTotal=(pvN&&pvN.nTotal!=null?pvN.nTotal:0)+L.length;
    t3.samples=(t3.samples||[]).filter(function(z){return z.id!==N.id}).concat([clean(N)]).sort(function(a,b){return a.t-b.t});t3.updatedAt=Date.now();
    if(isNewX){if(t3.status==="empty"){logTo(t3,"Estado: Vazio → Operacional");t3.status="ok"}if(!t3.species&&S.org)t3.species=S.org}
    sampleToFicha(to,N,sampleCalc(N,prevSample(to,N)));nx[to]={xs:xs,s:N.id}});
  S.xfer=Object.keys(nx).length?nx:null}
/* Folhas de amostragem com pesos em kg ("3,900" na coluna PESO (g)): se os pesos são todos pequenos e os peixes medem mais de 15 cm, passa para gramas */
/* ferramenta: aplicar uma tara a um intervalo de peixes (ex.: do 2 ao 21 → Manga) */
function taraRangeHTML(TAR,n){return '<div class="ta-rng"><span>Aplicar</span><select id="tr-n">'+TAR.filter(function(t){return t.n}).map(function(t){return '<option value="'+esc(t.n)+'">'+esc(t.n)+'</option>'}).join("")+'<option value="">Sem tara</option></select><span>do peixe</span><input id="tr-a" inputmode="numeric" value="1"><span>ao</span><input id="tr-b" inputmode="numeric" value="'+n+'"><button type="button" class="btn ghost sm" id="tr-ok">Aplicar</button></div>'}
function fixKgWeights(I){var W=I.filter(function(x){return x.w>0}),L=I.filter(function(x){return (x.fl||x.tl)>0});if(!W.length||!L.length)return false;
  var maxW=Math.max.apply(null,W.map(function(x){return x.w})),avgL=L.reduce(function(p,x){return p+(x.tl||x.fl)},0)/L.length;
  if(maxW<30&&avgL>15){I.forEach(function(x){if(x.w>0)x.w=Math.round(x.w*1000*10)/10});return true}return false}
function startSampleScan(defTank){
  if(readOnly){toast("Só leitura — não tem permissão para alterar");return}
  loadAiCfg().then(function(c){
    if(!c||!c.key){if(isAdminUser){toast("Primeiro configure o serviço de leitura");openAiSettings()}else toast("A leitura de folhas ainda não está configurada. Peça ao administrador.");return}
    function pick(cam){var inp=document.createElement("input");inp.type="file";inp.accept="image/*";if(cam)inp.setAttribute("capture","environment");inp.style.display="none";document.body.appendChild(inp);
      inp.onchange=function(){var f=inp.files&&inp.files[0];inp.remove();if(!f)return;runSampleScan(f,defTank)};inp.click()}
    openSheet("Ler folha de amostragem","Fotografe a folha inteira, de frente e com boa luz. Pode ter vários tanques.",
      '<div class="scan-pick"><button class="btn" id="sc-cam">Tirar fotografia</button><button class="btn ghost" id="sc-gal">Escolher da galeria</button></div>',function(){
      $("sc-cam").onclick=function(){closeSheet();pick(true)};$("sc-gal").onclick=function(){closeSheet();pick(false)}});
  });
}
function runSampleScan(file,defTank){
  openSheet("A ler a folha…","Folhas com muitos peixes podem demorar até um minuto",'<div class="scan-wait"><div class="spin"></div><p id="sc-st">A preparar a fotografia…</p></div>',function(){});
  prepScan(file).then(function(url){if($("sc-st"))$("sc-st").textContent="A ler os valores…";return aiRead(url,samplePrompt(defTank)).then(function(j){return{j:j,url:url}})})
  .then(function(res){showSampleReview(res.j,res.url,defTank)})
  .catch(function(e){var msg=aiErrMsg(e);
    openSheet("Leitura da folha","",'<p class="empty" style="color:var(--alert)">'+esc(msg)+'</p><div class="scan-pick"><button class="btn" id="sc-retry">Tentar de novo com a mesma fotografia</button><button class="btn ghost" id="sc-again">Usar outra fotografia</button></div>',function(){$("sc-retry").onclick=function(){closeSheet();runSampleScan(file,defTank)};$("sc-again").onclick=function(){closeSheet();startSampleScan(defTank)}})});
}
function showSampleReview(j,url,defTank){
  /* compatível com a resposta antiga (grupos por tanque) */
  var raw=j.individuos||[];if(!raw.length&&(j.grupos||j.groups))(j.grupos||j.groups).forEach(function(g){(g.individuos||[]).forEach(function(x){raw.push(Object.assign({origem:g.tanque},x))})});
  function tk(v){return normTank(v)||String(v||"").trim().toUpperCase().replace(/\s+/g,"")}
  var I=raw.map(function(x){var d={};(x.duvida||x.doubt||[]).forEach(function(k){d[k]=1});var ch=String(x.chip||"").trim();if(/^[-—–\/\\.]*$/.test(ch))ch="";
    var wp=parseFloat(String(x.peso==null?"":x.peso).replace(",","."));return {orig:tk(x.origem),dest:tk(x.destino),chip:ch,w:isFinite(wp)?Math.round(wp*1000)/1000:null,fl:numOr(x.furca),tl:numOr(x.total),obs:String(x.obs||"").trim(),dv:d}}).filter(function(x){return x.w||x.fl||x.tl||x.obs});
  if(!I.length){openSheet("Leitura da folha","",'<p class="empty">Não foi possível encontrar peixes nesta fotografia.</p><button class="btn wide" id="sc-again">Tirar outra fotografia</button>',function(){$("sc-again").onclick=function(){closeSheet();startSampleScan(defTank)}});return}
  var kgFix=fixKgWeights(I);
  var main0=normTank(j.tanque)||defTank||"",an=j.anestesia||{},d0=j.data&&/^\d{4}-\d{2}-\d{2}$/.test(j.data)?j.data:todayKey();
  I.forEach(function(x){if(x.orig===main0)x.orig="";if(x.dest===main0)x.dest=""});
  var anT=numOr(an.tanque!=null?an.tanque:(an.dose!=null?an.dose:an.ppm)),anTi=numOr(an.tina);
  function v(x){return x==null?"":String(x).replace(".",",")}
  var opts=TANKS.slice().sort(byGroup).map(function(t){return t.id}),hasChip=I.some(function(x){return x.chip});
  var body='<details class="sc-photo"><summary>Ver fotografia lida</summary><img src="'+url+'" alt=""></details>'+
    '<p class="hint">Confira os valores. Os duvidosos estão a amarelo.'+(kgFix?' <b>Os pesos estavam em kg e foram passados para gramas.</b>':'')+'</p>'+
    '<div class="formgrid"><div class="field"><label class="lbl" for="ss-tk">Tanque da amostragem</label><select id="ss-tk" class="ss-sel"><option value="">Escolher…</option>'+opts.map(function(o){return '<option'+(o===main0?' selected':'')+'>'+o+'</option>'}).join("")+'</select></div>'+
      '<div class="field"><label class="lbl" for="ss-d">Data</label><input id="ss-d" type="date" max="'+todayKey()+'" value="'+d0+'"></div></div>'+
    '<div class="smp-box"><div class="lbl">Anestesia</div>'+
      '<div class="an-r"><b>Produto</b><input id="ss-anp" value="'+esc(an.produto||"")+'" placeholder="Produto" style="grid-column:span 3"></div>'+
      '<div class="an-r"><b>No tanque</b><input id="ss-and" inputmode="decimal" placeholder="Dose" value="'+v(anT)+'"><small>mL</small></div>'+
      '<div class="an-r"><b>Na tina</b><input id="ss-and2" inputmode="decimal" placeholder="Dose" value="'+v(anTi)+'"><small>mL</small></div>'+
      '<div class="formgrid" style="margin-top:6px"><div class="field"><label class="lbl" for="ss-temp">Temp. água (°C)</label><input id="ss-temp" inputmode="decimal" value="'+v(numOr(j.temp))+'"></div></div></div>'+
    '<div class="smp-box"><div class="lbl">Taras <small>— toalha, manga… (o que estava na balança com o peixe)</small></div><div id="ss-taras"></div><button type="button" class="btn ghost sm" id="ss-tadd">+ Tara</button><div id="ss-trng"></div></div>'+
    '<div id="ss-sum"></div>'+
    '<div class="ind-wrap" style="max-height:none;margin-top:10px" id="ss-tbl"></div>'+
    '<datalist id="tk-dl">'+opts.map(function(o){return '<option value="'+o+'">'}).join("")+'</datalist>'+
    '<button class="btn smp wide" id="ss-save" style="margin-top:12px;justify-content:center">Criar amostragem</button>';
  var TAR=[];
  function tgOf(x){var t=TAR.filter(function(z){return z.n&&z.n===x.ta})[0];return t&&t.g>0?+t.g:0}
  function hasT(){return TAR.some(function(t){return t.n&&t.g>0})}
  function tableHTML(){return '<table class="indt has-og'+(hasChip||hasT()?' has-net':'')+'"><thead><tr><th>Nº</th><th class="c-og">Origem<small>veio de</small></th><th class="c-dst">Destino<small>vai para</small></th>'+(hasChip?'<th class="c-ta">Chip</th>':'')+(hasT()?'<th class="c-ta">Tara</th><th class="c-w">Bruto<small>g</small></th><th class="net c-net">Líquido<small>g</small></th>':'<th class="c-w">Peso<small>g</small></th>')+'<th class="c-fl">Furca<small>cm</small></th><th class="c-tl">Total<small>cm</small></th><th class="c-obs">Obs.</th></tr></thead><tbody id="ss-b">'+
      I.map(function(x,i){function c(k,val,mode,dk,cls){return '<td'+(cls?' class="'+cls+'"':'')+'><input class="'+(x.dv[dk]?'doubt':'')+'" data-r="'+i+'" data-c="'+k+'" '+(mode?'inputmode="'+mode+'" ':'')+(cls&&cls.indexOf("og")>=0?'list="tk-dl" autocapitalize="characters" placeholder="'+esc(main0)+'" ':'')+'value="'+esc(k==="obs"||k==="orig"||k==="dest"||k==="chip"?val:v(val))+'"></td>'}
        var g=tgOf(x),net=x.w>0?nf1(Math.max(0,x.w-g),1):"";
        return '<tr><td class="n">'+(i+1)+'</td>'+c("orig",x.orig,"","origem","og")+c("dest",x.dest,"","destino","og dst")+(hasChip?c("chip",x.chip,"","chip",""):'')+
          (hasT()?'<td class="ta"><select data-r="'+i+'" data-c="ta"><option value="">sem</option>'+TAR.filter(function(t){return t.n}).map(function(t){return '<option value="'+esc(t.n)+'"'+(t.n===x.ta?' selected':'')+'>'+esc(t.n)+'</option>'}).join("")+'</select></td>':'')+
          c("w",x.w,"decimal","peso")+(hasT()?'<td class="net" data-net="'+i+'">'+net+'</td>':'')+c("fl",x.fl,"decimal","furca")+c("tl",x.tl,"decimal","total")+c("obs",x.obs,"","obs")+'</tr>'}).join("")+'</tbody></table>'}
  openSheet("Folha de amostragem lida",I.length+" peixes",body,function(m){
    var XF=true;
    function drawTable(){var w=$("ss-tbl"),y=w.scrollLeft;w.innerHTML=tableHTML();w.scrollLeft=y;$("ss-trng").innerHTML=hasT()?taraRangeHTML(TAR,I.length):"";
      if($("tr-ok"))$("tr-ok").onclick=function(){var a=parseInt($("tr-a").value,10),b=parseInt($("tr-b").value,10),nm=$("tr-n").value;if(!(a>=1&&b>=a)){toast("Indique os números dos peixes");return}
        for(var i=a-1;i<Math.min(b,I.length);i++)I[i].ta=nm;drawTable();toast((nm||"Sem tara")+": peixes "+a+" a "+Math.min(b,I.length));var na=Math.min(b,I.length)+1;if(na<=I.length){$("tr-a").value=na;$("tr-b").value=I.length}}}
    function drawTaras(){$("ss-taras").innerHTML=TAR.map(function(t,i){return '<div class="ta-r"><input data-tn="'+i+'" placeholder="Nome (ex.: Toalha)" value="'+esc(t.n||"")+'"><input data-tg="'+i+'" inputmode="decimal" placeholder="Peso" value="'+esc(v(t.g))+'"><small>g</small><button type="button" class="rdel ta-x" data-tx="'+i+'">×</button></div>'}).join("")||'<p class="hint" style="margin:0">Sem tara — os pesos ficam como lidos.</p>'}
    var tT=null;
    $("ss-taras").addEventListener("input",function(e){var t=e.target;if(t.dataset.tn!=null){var i=+t.dataset.tn,old=TAR[i].n;TAR[i].n=t.value.trim();I.forEach(function(x){if(old&&x.ta===old)x.ta=TAR[i].n})}else if(t.dataset.tg!=null)TAR[+t.dataset.tg].g=numOr(t.value);clearTimeout(tT);tT=setTimeout(function(){drawTable();sum()},350)});
    $("ss-taras").addEventListener("click",function(e){var b=e.target.closest("[data-tx]");if(!b)return;var i=+b.dataset.tx,n=TAR[i].n;TAR.splice(i,1);I.forEach(function(x){if(x.ta===n)x.ta=""});drawTaras();drawTable();sum()});
    $("ss-tadd").onclick=function(){var names=["Toalha","Manga","Chalavar","Balde"],used=TAR.map(function(t){return t.n}),nm=names.filter(function(n){return used.indexOf(n)<0})[0]||"";var first=!TAR.length;TAR.push({n:nm,g:null});if(first)I.forEach(function(x){if(x.ta==null)x.ta=nm});drawTaras();drawTable();var el=$("ss-taras").querySelector('[data-tg="'+(TAR.length-1)+'"]');if(el)el.focus()};
    drawTaras();drawTable();
    function main(){return $("ss-tk").value}
    function sum(){var mt=main()||"?",g={},n=0;I.forEach(function(x){if(x.dest&&x.dest!==main()){g[x.dest]=(g[x.dest]||0)+1;n++}});
      if($("ss-xf"))XF=$("ss-xf").checked;
      $("ss-sum").innerHTML=n?'<div class="smp-box"><div class="lbl">Por tanque de destino</div><div class="dst-sum">'+Object.keys(g).map(function(k){return '<span><i class="dsttag">→ '+esc(k)+'</i>'+g[k]+(g[k]===1?' peixe':' peixes')+'</span>'}).join("")+(I.length>n?'<span><i class="dsttag">fica no '+esc(mt)+'</i>'+(I.length-n)+'</span>':'')+'</div>'+
        '<label class="check smp-split"><input type="checkbox" id="ss-xf"'+(XF?' checked':'')+'> Registar a transferência dos peixes para os tanques de destino <small>A amostragem fica toda no '+esc(mt)+'; cada destino recebe uma transferência e os seus peixes como ponto de partida.</small></label></div>':'';
      var ok=Object.keys(g).every(function(k){return BYID[k]});$("ss-save").textContent=n&&XF?"Criar amostragem e transferências":"Criar amostragem"}
    m.addEventListener("input",function(e){var t=e.target;if(t.dataset.r==null)return;var x=I[+t.dataset.r];t.classList.remove("doubt");
      if(t.dataset.c==="ta"){x.ta=t.value;var nc=m.querySelector('[data-net="'+t.dataset.r+'"]');if(nc)nc.textContent=x.w>0?nf1(Math.max(0,x.w-tgOf(x)),1):"";return}
      if(t.dataset.c==="w"){x.w=numOr(t.value);var nc2=m.querySelector('[data-net="'+t.dataset.r+'"]');if(nc2)nc2.textContent=x.w>0?nf1(Math.max(0,x.w-tgOf(x)),1):"";return}
      if(t.dataset.c==="obs"||t.dataset.c==="chip")x[t.dataset.c]=t.value;else if(t.dataset.c==="orig"||t.dataset.c==="dest"){x[t.dataset.c]=t.value.toUpperCase().replace(/\s+/g,"");if(t.dataset.c==="dest")sum()}else x[t.dataset.c]=numOr(t.value)});
    m.addEventListener("change",function(e){if(e.target.id==="ss-xf"){XF=e.target.checked;sum()}else if(e.target.dataset&&e.target.dataset.c==="ta")m.dispatchEvent(new Event("input"))||0});
    $("ss-tk").addEventListener("change",function(){m.querySelectorAll('#ss-b td.og input').forEach(function(i){i.placeholder=main()});sum()});sum();
    $("ss-save").onclick=function(){var id=main();if(!id){toast("Escolha o tanque da amostragem");$("ss-tk").focus();return}
      var bad=[];I.forEach(function(x){[x.orig,x.dest].forEach(function(t){if(t&&!BYID[t]&&bad.indexOf(t)<0)bad.push(t)})});if(bad.length){toast("Tanque desconhecido: "+bad.join(", "));return}
      var d=$("ss-d").value||todayKey(),t=new Date(d+"T10:00:00").getTime(),anp=$("ss-anp").value.trim(),a1=numOr($("ss-and").value),a2=numOr($("ss-and2").value),temp=numOr($("ss-temp").value);
      var org=(j.especie&&String(j.especie).trim())||tankSpecies(id)||"Peixe";
      var S={id:newId("s"),t:t,org:org,temp:temp,lote:j.lote||null,age:j.idade||null,by:me?me.name:"",upd:Date.now(),src:"folha"};
      S.an=[{l:"Tanque",p:anp,d:a1},{l:"Tina",p:anp,d:a2}].filter(function(a){return a.d!=null||(a.l==="Tanque"&&a.p)});var a0=S.an[0]||{};S.anP=a0.p||null;S.anD=a0.d!=null?a0.d:null;
      var pv=prevSample(id,S);S.nTotal=numOr(j.n_tanque)!=null?numOr(j.n_tanque):(pv&&pv.nTotal!=null?pv.nTotal:null);if(!S.lote&&pv&&pv.lote)S.lote=pv.lote;
      S.ind=I.map(function(x){var o={orig:x.orig||id};if(x.dest&&x.dest!==id)o.dest=x.dest;if(x.w>0)o.w=x.w;if(x.fl>0)o.fl=x.fl;if(x.tl>0)o.tl=x.tl;
        var g=tgOf(x);if(hasT()){if(x.ta&&g){o.ta=x.ta;o.tg=g}else o.tg=0}var ob=(x.obs||"").trim(),ch=String(x.chip||"").trim();if(ch)ob=(ob?ob+" · ":"")+"chip "+ch;if(ob)o.obs=ob;return o}).filter(function(o){return o.w||o.fl||o.tl||o.obs});
      S.taras=TAR.filter(function(t){return t.n&&t.g>0}).map(function(t){return {n:t.n,g:t.g}});if(!S.taras.length)delete S.taras;
      S.w=S.ind.map(function(x){return Math.max(0,x.w-(x.tg||0))}).filter(function(x){return x>0});
      var gd={};if(XF)S.ind.forEach(function(x){if(x.dest)(gd[x.dest]=gd[x.dest]||[]).push(x)});
      if(Object.keys(gd).length)sampleXfer(id,S,gd);
      var t2=tankData(id);t2.samples=(t2.samples||[]).concat([clean(S)]).sort(function(a,b){return a.t-b.t}).slice(-200);t2.updatedAt=Date.now();
      var c=sampleCalc(S,prevSample(id,S)),n=sampleNo(id,S);
      logTo(t2,sampleName(n)+" de "+org+" ("+fdShort(S.t)+", folha)"+(c.mean!=null?": peso médio "+nf1(c.mean)+" g":"")+", n="+S.ind.length);
      sampleToFicha(id,S,c);
      var k=Object.keys(gd);persist("Amostragem do "+BYID[id].label+" criada"+(k.length?" · transferência para "+k.join(", "):""));closeSheet();renderPanel()};
  });
}
/* A amostragem passa para a ficha do tanque (crescimento): peso médio e comprimento total médio (ou à furca) */
function sampleToFicha(id,S,c){var f=state.fichas&&state.fichas[id];if(!f||id==="IMTA")return;var key="s_"+S.id;
  f.pesagens=(f.pesagens||[]).filter(function(x){return x.id!==key});
  if(c&&c.mean!=null){var L=c.tlMean!=null?c.tlMean:c.flMean;f.pesagens.push({id:key,t:S.t,weight:Math.round(c.mean*10)/10,length:L!=null?Math.round(L*10)/10:null,n:c.n||null,by:S.by||""})}
  f.updatedAt=Date.now()}

/* ================= Separador: FICHAS (informação pública do peixe por tanque) ================= */
var FICHA_TANKS=TANKS.filter(function(t){return t.group==="R"}).sort(natural);
function fichas(){if(!state.fichas)state.fichas={};return state.fichas}
function fichaOf(id){return fichas()[id]||null}
function lastWeigh(f){if(!f||!f.pesagens||!f.pesagens.length)return null;return f.pesagens.slice().sort(function(a,b){return b.t-a.t})[0]}
function fmtDate(t){return t?new Date(t).toLocaleDateString("pt-PT",{day:"2-digit",month:"2-digit",year:"numeric"}):"—"}
function dateVal(t){if(!t)return"";var d=new Date(t);function p(n){return(n<10?"0":"")+n}return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())}
function parseDate(v){if(!v)return 0;var d=new Date(v+"T12:00:00");return isNaN(d)?0:d.getTime()}
function ageText(birth){
  if(!birth)return"";var days=Math.floor((Date.now()-birth)/864e5);if(days<0)return"";
  if(days<60)return days+(days===1?" dia":" dias");
  var m=Math.floor(days/30.44);if(m<24)return m+" meses";
  var y=Math.floor(m/12),r=m%12;return y+(y===1?" ano":" anos")+(r?" e "+r+(r===1?" mês":" meses"):"");
}
function num(x,d){return(+x||0).toLocaleString("pt-PT",{maximumFractionDigits:d==null?1:d})}
function numIn(id){var v=$(id)?String($(id).value).replace(",",".").trim():"";if(v==="")return null;var n=parseFloat(v);return isFinite(n)?n:null}
function fichaUrl(id){return new URL("ficha.html?t="+encodeURIComponent(id),location.href.split("#")[0].split("?")[0]).href}

/* ---- Fotografias (guardadas comprimidas no Firestore: "fotos" = miniatura + dados, "fotosFull" = imagem) ---- */
var PHOTO_CATS=[{k:"especie",label:"Espécie"},{k:"amostragem",label:"Amostragens"},{k:"praticas",label:"Práticas"}];
var PCAT={};PHOTO_CATS.forEach(function(c){PCAT[c.k]=c.label});
var photos={},photosOn=false,fichaOpenId=null,photoCat="especie";
function ensurePhotos(){
  if(photosOn||!FB.db)return;photosOn=true;
  unsubs.push(FB.onSnapshot(FB.collection(FB.db,"fotos"),function(s){
    s.docChanges().forEach(function(ch){if(ch.type==="removed")delete photos[ch.doc.id];else{var d=ch.doc.data();d.id=ch.doc.id;photos[ch.doc.id]=d}});
    if(fichaOpenId&&$("fi-gallery"))renderFichaGallery(fichaOpenId);
    if(ui.tab==="fichas"&&!isBusy())viewFichas();
  },snapErr));
}
function tankPhotos(id,cat){return Object.keys(photos).map(function(k){return photos[k]}).filter(function(p){return p.tank===id&&(!cat||p.cat===cat)}).sort(function(a,b){return(b.t||0)-(a.t||0)})}
function coverOf(id){var f=fichaOf(id)||{};if(f.cover&&photos[f.cover])return photos[f.cover];return tankPhotos(id,"especie")[0]||null}
function loadImg(file){return new Promise(function(res,rej){var u=URL.createObjectURL(file),i=new Image();i.onload=function(){res(i)};i.onerror=function(){rej(new Error("Imagem inválida"))};i.src=u})}
function toJpeg(img,max,q){var W=img.naturalWidth,H=img.naturalHeight,r=Math.min(1,max/Math.max(W,H)),w=Math.max(1,Math.round(W*r)),h=Math.max(1,Math.round(H*r)),c=document.createElement("canvas");c.width=w;c.height=h;var g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,w,h);g.drawImage(img,0,0,w,h);return{data:c.toDataURL("image/jpeg",q),w:w,h:h}}
function prepPhoto(file){
  return loadImg(file).then(function(img){
    var max=1600,q=.82,full=toJpeg(img,max,q);
    while(full.data.length>850000&&q>.45){q-=.08;if(q<.6)max=1280;full=toJpeg(img,max,q)}
    return{full:full,thumb:toJpeg(img,420,.72)};
  });
}
function uploadPhotos(id,files,cat,caption,when){
  var list=Array.prototype.slice.call(files||[]).filter(function(f){return /^image\//.test(f.type)||/\.(jpe?g|png|heic|webp)$/i.test(f.name)});
  if(!list.length)return Promise.resolve(0);
  var st=$("fi-up-status"),done=0;
  function next(i){
    if(i>=list.length)return Promise.resolve(done);
    if(st)st.textContent="A preparar "+(i+1)+" de "+list.length+"…";
    return prepPhoto(list[i]).then(function(p){
      var pid=newId("f"),b=FB.writeBatch(FB.db),t=when||Date.now();
      b.set(FB.doc(FB.db,"fotos/"+pid),{tank:id,cat:cat,caption:caption||"",t:t,by:me?me.name:"",w:p.full.w,h:p.full.h,thumb:p.thumb.data,createdAt:Date.now()});
      b.set(FB.doc(FB.db,"fotosFull/"+pid),{tank:id,data:p.full.data});
      if(st)st.textContent="A enviar "+(i+1)+" de "+list.length+"…";
      return b.commit().then(function(){done++;});
    }).catch(function(e){toast("Não foi possível enviar "+list[i].name+": "+(e&&e.code||e&&e.message||e))}).then(function(){return next(i+1)});
  }
  return next(0).then(function(n){
    if(st)st.textContent=n?(n===1?"1 fotografia adicionada.":n+" fotografias adicionadas."):"";
    if(n){var td=tankData(id);logTo(td,(n===1?"Fotografia adicionada":n+" fotografias adicionadas")+" ("+PCAT[cat]+")");td.updatedAt=Date.now();persist(null)}
    return n;
  });
}
function deletePhoto(pid){
  var p=photos[pid];if(!p)return;var b=FB.writeBatch(FB.db);
  b.delete(FB.doc(FB.db,"fotos/"+pid));b.delete(FB.doc(FB.db,"fotosFull/"+pid));
  b.commit().then(function(){
    var f=fichaOf(p.tank);if(f&&f.cover===pid){f.cover="";persist(null)}
    toast("Fotografia apagada");
  }).catch(function(e){toast("Erro ao apagar: "+(e&&e.code||e))});
}
function setCover(id,pid){var f=fichaOf(id)||{species:peek(id).species||"",pesagens:[]};f=clean(f);f.cover=pid;fichas()[id]=f;persist("Capa da ficha atualizada");renderFichaGallery(id)}
function openPhotoViewer(pid){
  var p=photos[pid];if(!p)return;
  var ov=document.createElement("div");ov.className="pv";ov.innerHTML='<button class="pv-x" aria-label="Fechar">×</button><img class="pv-img" src="'+p.thumb+'" alt=""><div class="pv-cap"><b>'+esc(PCAT[p.cat]||"")+'</b>'+(p.caption?' · '+esc(p.caption):'')+'<span>'+fmtDate(p.t)+(p.by?' · '+esc(p.by):'')+'</span></div>';
  document.body.appendChild(ov);
  ov.onclick=function(e){if(e.target===ov||e.target.classList.contains("pv-x"))ov.remove()};
  FB.getDoc(FB.doc(FB.db,"fotosFull/"+pid)).then(function(s){if(s.exists()){var im=ov.querySelector(".pv-img");if(im)im.src=s.data().data}}).catch(function(){});
}
function renderFichaGallery(id){
  var g=$("fi-gallery");if(!g)return;var f=fichaOf(id)||{},cov=coverOf(id),L=tankPhotos(id);
  if(!L.length){g.innerHTML='<p class="hint" style="margin:8px 0 0">Ainda sem fotografias.</p>';return}
  g.innerHTML=PHOTO_CATS.map(function(c){var P=L.filter(function(p){return p.cat===c.k});if(!P.length)return"";
    return '<div class="gal-h">'+c.label+' <span>'+P.length+'</span></div><div class="gal">'+P.map(function(p){var isC=cov&&cov.id===p.id;
      return '<figure class="gal-i'+(isC?' cover':'')+'"><img src="'+p.thumb+'" alt="'+esc(p.caption||c.label)+'" data-pv="'+p.id+'" loading="lazy">'+
        (isC?'<span class="gal-badge">Capa</span>':'')+
        '<div class="gal-act"><button data-cov="'+p.id+'" title="Usar como capa da ficha" aria-label="Usar como capa">★</button><button data-pdel2="'+p.id+'" title="Apagar" aria-label="Apagar">×</button></div>'+
        (p.caption?'<figcaption>'+esc(p.caption)+'</figcaption>':'')+'</figure>'}).join("")+'</div>'}).join("");
  g.querySelectorAll("[data-pv]").forEach(function(im){im.onclick=function(){openPhotoViewer(im.dataset.pv)}});
  g.querySelectorAll("[data-cov]").forEach(function(b){b.onclick=function(){setCover(id,b.dataset.cov)}});
  g.querySelectorAll("[data-pdel2]").forEach(function(b){b.onclick=function(){if(!b.dataset.c){b.dataset.c=1;b.textContent="?";b.classList.add("warn");b.title="Tocar outra vez para apagar";return}deletePhoto(b.dataset.pdel2)}});
}

function viewFichas(){
  ensurePhotos();
  var v=$("view");
  v.innerHTML='<div class="pagehead"><div><h1>Fichas dos tanques</h1><p>Informação do peixe em cada tanque interior. É o que vê quem ler o QR code do tanque (sem login).</p></div><a class="btn ghost" href="qrs.html" target="_blank" rel="noopener">Imprimir QR codes</a></div>'+
   '<div class="figrid">'+FICHA_TANKS.map(function(t){
     var f=fichaOf(t.id)||{},w=lastWeigh(f),sp=f.species||peek(t.id).species||"",age=ageText(f.birth),cov=coverOf(t.id),np=tankPhotos(t.id).length;
     var empty=!sp&&!w&&!f.count&&!f.birth;
     return '<div class="ficard'+(empty?' empty':'')+'">'+
       (cov?'<div class="fi-cover" style="background-image:url('+cov.thumb+')"><span class="fi-t on-img">'+esc(t.label)+'</span><span class="fi-qr">'+'<button class="iconbtn sm" data-qr="'+t.id+'" title="QR code" aria-label="QR code de '+esc(t.label)+'">'+QR_ICON+'</button>'+'</span></div>':'')+
       '<div class="fi-body">'+(cov?'':'<div class="fi-h"><span class="fi-t">'+esc(t.label)+'</span>'+'<button class="iconbtn sm" data-qr="'+t.id+'" title="QR code" aria-label="QR code de '+esc(t.label)+'">'+QR_ICON+'</button>'+'</div>')+
       '<div class="fi-sp">'+(sp?esc(sp):'<span class="muted">Sem espécie</span>')+(f.sci?' <i class="fi-sci">'+esc(f.sci)+'</i>':'')+'</div>'+
       '<div class="fi-stats">'+
         '<div><span>Idade</span><b>'+(age||'—')+'</b></div>'+
         '<div><span>Nº peixes</span><b>'+(f.count?num(f.count,0):'—')+'</b></div>'+
         '<div><span>Peso médio</span><b>'+(w&&w.weight?num(w.weight)+' g':'—')+'</b></div>'+
         '<div><span>Tamanho</span><b>'+(w&&w.length?num(w.length)+' cm':'—')+'</b></div>'+
       '</div>'+
       '<div class="fi-foot">'+(w?'Última pesagem: '+fmtDate(w.t):'Sem pesagens')+(np?' · '+np+(np===1?' foto':' fotos'):'')+'</div>'+
       '<button class="btn '+(empty?'':'ghost ')+'fi-edit" data-fe="'+t.id+'">'+(empty?'Preencher ficha':'Editar ficha')+'</button></div></div>';
   }).join("")+'</div>';
  v.querySelectorAll("[data-fe]").forEach(function(b){b.onclick=function(){openFicha(b.dataset.fe)}});
  v.querySelectorAll("[data-qr]").forEach(function(b){b.onclick=function(){openQr(b.dataset.qr)}});
}
var QR_ICON='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/></svg>';
function openQr(id){
  var url=fichaUrl(id),svg="";try{svg=qrSvg(url)}catch(e){svg='<p class="auth-err">'+esc(e.message)+'</p>'}
  openSheet("QR code · "+esc(BYID[id].label),"Quem ler este código vê a ficha pública do tanque",
    '<div class="qrbox">'+svg+'<div class="qr-cap">'+esc(BYID[id].label)+'</div></div>'+
    '<p class="hint" style="word-break:break-all;text-align:center">'+esc(url)+'</p>'+
    '<div class="row"><a class="btn" style="flex:1;text-align:center;text-decoration:none" href="'+esc(url)+'" target="_blank" rel="noopener">Abrir ficha pública</a><a class="btn ghost" style="text-decoration:none" href="qrs.html" target="_blank" rel="noopener">Imprimir todos</a></div>',function(){});
}
function openFicha(id){
  ensurePhotos();fichaOpenId=id;
  var t=BYID[id],f=clean(fichaOf(id)||{species:peek(id).species||"",pesagens:[]});
  if(!f.pesagens)f.pesagens=[];
  var P=f.pesagens.slice().sort(function(a,b){return b.t-a.t});
  function v(x){return x==null||x===""?"":esc(x)}
  var body='<p class="pubnote">🌐 Esta ficha é pública: qualquer pessoa com o QR code do tanque a pode ver.</p>'+
   '<div class="fsec">Espécie</div><div class="formgrid">'+
    '<div class="field"><label class="lbl" for="fi-sp">Nome comum</label><input id="fi-sp" maxlength="40" list="fi-splist" placeholder="Ex.: Robalo" value="'+v(f.species)+'"><datalist id="fi-splist">'+speciesList().map(function(x){return '<option value="'+esc(x)+'">'}).join("")+'</datalist></div>'+
    '<div class="field"><label class="lbl" for="fi-sci">Nome científico</label><input id="fi-sci" maxlength="60" placeholder="Ex.: Dicentrarchus labrax" value="'+v(f.sci)+'"></div>'+
    '<div class="field full"><label class="lbl" for="fi-about">Sobre a espécie</label><textarea id="fi-about" maxlength="900" style="min-height:80px" placeholder="Curiosidades, habitat, porque é estudada aqui…">'+v(f.about)+'</textarea></div>'+
   '</div>'+
   '<div class="fsec">Lote e população</div><div class="formgrid">'+
    '<div class="field"><label class="lbl" for="fi-birth">Nascimento / eclosão</label><input id="fi-birth" type="date" value="'+dateVal(f.birth)+'"></div>'+
    '<div class="field"><label class="lbl" for="fi-in">Entrada no tanque</label><input id="fi-in" type="date" value="'+dateVal(f.entry)+'"></div>'+
    '<div class="field"><label class="lbl" for="fi-count">Nº de peixes</label><input id="fi-count" type="number" inputmode="numeric" min="0" value="'+(f.count||"")+'"></div>'+
    '<div class="field"><label class="lbl" for="fi-lote">Lote</label><input id="fi-lote" maxlength="40" value="'+v(f.lote)+'"></div>'+
    '<div class="field full"><label class="lbl" for="fi-orig">Origem</label><input id="fi-orig" maxlength="60" placeholder="Ex.: maternidade, fornecedor…" value="'+v(f.origin)+'"></div>'+
   '</div>'+
   '<div class="fsec">Condições do tanque</div>'+(function(){var lv=f.live||{},p=[];function dd(k){return k===todayKey()?"hoje":k===dayShift(todayKey(),-1)?"ontem":k.slice(8,10)+"/"+k.slice(5,7)}
      if(lv.temp!=null)p.push(fmtNum(lv.temp)+" °C ("+dd(lv.tempD)+")");if(lv.o2!=null)p.push(fmtNum(lv.o2)+" mg/L O₂ ("+dd(lv.o2D)+")");
      if(lv.feed){var g=0;Object.keys(lv.feed).forEach(function(x){g+=lv.feed[x]});p.push(fmtNum(g)+" g de alimento ("+dd(lv.feedD)+")")}
      return '<p class="hint" style="margin:0 0 8px">'+(p.length?'<b>Dos registos diários (é isto que aparece na ficha):</b> '+p.join(" · ")+'. Os campos abaixo só são usados se não houver registo diário.':'A temperatura, o oxigénio e a refeição vêm sozinhos dos <b>registos diários</b>; os campos abaixo só são usados enquanto não houver registos.')+'</p>'})()+'<div class="formgrid">'+
    '<div class="field"><label class="lbl" for="fi-temp">Temperatura (°C)</label><input id="fi-temp" type="number" inputmode="decimal" step="0.1" value="'+(f.temp!=null?f.temp:"")+'"></div>'+
    '<div class="field"><label class="lbl" for="fi-sal">Salinidade (‰)'+(salParam()?' <small>· geral: '+fmtNum(salParam().sal)+'</small>':'')+'</label><input id="fi-sal" type="number" inputmode="decimal" step="0.1" placeholder="'+(salParam()?'Usa o valor geral':'')+'" value="'+(f.sal!=null&&!salParam()?f.sal:"")+'"></div>'+
    '<div class="field"><label class="lbl" for="fi-o2">Oxigénio (mg/L)</label><input id="fi-o2" type="number" inputmode="decimal" step="0.1" value="'+(f.o2!=null?f.o2:"")+'"></div>'+
    '<div class="field"><label class="lbl" for="fi-feed">Alimentação</label><input id="fi-feed" maxlength="60" placeholder="Ex.: ração 2 mm, 3×/dia" value="'+v(f.feed)+'"></div>'+
   '</div>'+
   '<div class="field"><label class="lbl" for="fi-notes">Notas (visíveis na ficha)</label><textarea id="fi-notes" maxlength="400" style="min-height:60px">'+v(f.notes)+'</textarea></div>'+
   '<div class="row" style="margin-bottom:18px"><button class="btn" id="fi-save" style="flex:1">Guardar ficha</button><a class="btn ghost" style="text-decoration:none" href="'+esc(fichaUrl(id)+"&v="+APP_VERSION)+'" target="_blank" rel="noopener">Ver pública</a></div>'+
   '<div class="fsec">Fotografias</div>'+
   '<div class="wform up-form"><div class="pchips" id="fi-cats">'+PHOTO_CATS.map(function(c){return '<button class="pchip'+(photoCat===c.k?' on':'')+'" data-pc="'+c.k+'">'+c.label+'</button>'}).join("")+'</div>'+
     '<div class="formgrid"><div class="field"><label class="lbl" for="fi-pcap">Legenda (opcional)</label><input id="fi-pcap" maxlength="80" placeholder="Ex.: amostragem de outubro"></div>'+
     '<div class="field"><label class="lbl" for="fi-pdate">Data da fotografia</label><input id="fi-pdate" type="date" value="'+dateVal(Date.now())+'"></div></div>'+
     '<label class="btn purple up-btn" for="fi-files">＋ Adicionar fotografias</label><input id="fi-files" type="file" accept="image/*" multiple hidden>'+
     '<p class="hint" id="fi-up-status" style="margin:8px 0 0"></p></div>'+
   '<div id="fi-gallery"></div>'+
   '<div class="fsec" style="margin-top:18px">Pesagens</div>'+
   '<div class="wform"><div class="formgrid">'+
     '<div class="field"><label class="lbl" for="pw-d">Data</label><input id="pw-d" type="date" value="'+dateVal(Date.now())+'"></div>'+
     '<div class="field"><label class="lbl" for="pw-n">Amostra (nº)</label><input id="pw-n" type="number" inputmode="numeric" min="0" placeholder="Opcional"></div>'+
     '<div class="field"><label class="lbl" for="pw-w">Peso médio (g)</label><input id="pw-w" type="number" inputmode="decimal" min="0" step="0.1"></div>'+
     '<div class="field"><label class="lbl" for="pw-l">Tamanho médio (cm)</label><input id="pw-l" type="number" inputmode="decimal" min="0" step="0.1"></div>'+
   '</div><button class="btn purple" id="pw-add" style="width:100%">+ Registar pesagem</button></div>'+
   (P.length?'<table class="htable" style="margin-top:10px"><thead><tr><th>Data</th><th style="text-align:right">Peso</th><th style="text-align:right">Tamanho</th><th></th></tr></thead><tbody>'+
     P.map(function(w){return '<tr><td>'+fmtDate(w.t)+(w.n?'<div class="sub">amostra '+num(w.n,0)+'</div>':'')+(w.by?'<div class="sub">por '+esc(w.by)+'</div>':'')+'</td><td style="text-align:right">'+(w.weight?num(w.weight)+' g':'—')+'</td><td style="text-align:right">'+(w.length?num(w.length)+' cm':'—')+'</td><td style="text-align:right"><button class="linkbtn" data-pwdel="'+esc(w.id)+'" title="Apagar">×</button></td></tr>'}).join("")+'</tbody></table>':'<p class="hint" style="margin-top:8px">Ainda sem pesagens.</p>');
  openSheet("Ficha · "+esc(t.label),f.updatedAt?"Atualizada em "+fmt(f.updatedAt)+(f.by?" por "+esc(f.by):""):"Ficha nova",body,function(m){
        function read(){
      f.species=$("fi-sp").value.trim();f.sci=$("fi-sci").value.trim();f.about=$("fi-about").value.trim();
      f.birth=parseDate($("fi-birth").value);f.entry=parseDate($("fi-in").value);f.count=Math.max(0,parseInt($("fi-count").value,10)||0);
      f.lote=$("fi-lote").value.trim();f.origin=$("fi-orig").value.trim();f.notes=$("fi-notes").value.trim();f.feed=$("fi-feed").value.trim();
      var nt=numIn("fi-temp"),ns=numIn("fi-sal"),no=numIn("fi-o2");
      if(nt!==(f.temp==null?null:f.temp)||ns!==(f.sal==null?null:f.sal)||no!==(f.o2==null?null:f.o2))f.condAt=Date.now();
      f.temp=nt;f.sal=ns;f.o2=no;
    }
    function save(msg){
      read();var cur=fichaOf(id);if(cur&&cur.cover)f.cover=cur.cover;if(cur&&cur.live)f.live=cur.live;
      f.updatedAt=Date.now();f.by=me?me.name:"";fichas()[id]=clean(f);
      var td=tankData(id);if(f.species&&td.species!==f.species){td.species=f.species;td.updatedAt=Date.now()}
      logTo(td,msg);persist(t.label+": "+msg.toLowerCase());
    }
    $("fi-save").onclick=function(){save("Ficha atualizada");closeSheet();fichaOpenId=null;if(ui.tab==="fichas")viewFichas()};
    $("pw-add").onclick=function(){
      var w=numIn("pw-w"),l=numIn("pw-l"),n=parseInt($("pw-n").value,10),d=parseDate($("pw-d").value)||Date.now();
      if(!(w>0)&&!(l>0)){toast("Indique o peso médio ou o tamanho");return}
      read();f.pesagens.push({id:newId("w"),t:d,weight:w>0?Math.round(w*10)/10:0,length:l>0?Math.round(l*10)/10:0,n:n>0?n:0,by:me?me.name:""});
      save("Pesagem registada"+(w>0?": "+num(w)+" g":"")+(l>0?" · "+num(l)+" cm":""));openFicha(id);if(ui.tab==="fichas")viewFichas();
    };
    document.querySelectorAll("[data-pwdel]").forEach(function(b){b.onclick=function(){if(!b.dataset.c){b.dataset.c=1;b.textContent="apagar?";b.style.color="var(--alert)";return}
      read();f.pesagens=f.pesagens.filter(function(w){return w.id!==b.dataset.pwdel});save("Pesagem apagada");openFicha(id);if(ui.tab==="fichas")viewFichas()}});
    document.querySelectorAll("[data-pc]").forEach(function(b){b.onclick=function(){photoCat=b.dataset.pc;document.querySelectorAll("[data-pc]").forEach(function(x){x.classList.toggle("on",x===b)})}});
    $("fi-files").onchange=function(){
      var files=this.files,cap=$("fi-pcap").value.trim(),when=parseDate($("fi-pdate").value)||Date.now(),lbl=document.querySelector(".up-btn");
      if(!files||!files.length)return;lbl.classList.add("busy");
      uploadPhotos(id,files,photoCat,cap,when).then(function(){lbl.classList.remove("busy");$("fi-files").value="";$("fi-pcap").value=""});
    };
    renderFichaGallery(id);
  });
}

/* ================= Registos diários (painel lateral do Mapa): oxigénio e alimentação =================
   Um documento por dia em "diario/AAAA-MM-DD":
     {d, r:{R1:{o2,sat,temp,sp,t,by}}, al:{R1:{items:{"7mmSH Sparos":800}, t, by}}, _mod}
   Lista de alimentos em "diario/_config" {foods:[...]} ("—" = coluna vazia no Excel).
   Leituras: 1 por dia aberto (+ alterações), 1 do dia anterior, 1 da lista de alimentos. */
var OXY_F=[{k:"o2",label:"O₂",unit:"mg/L"},{k:"sat",label:"Sat.",unit:"%"},{k:"temp",label:"Temp.",unit:"°C"}];
var DEFAULT_FOODS=["22mm Sparus","7mmSH Sparos","7mm seca Sparos","Mar-17 Vitalis Repro","Mar-9 Vitalis Prima","Mar-22 Vitalis Prima","Mar-9 Vitalis Repro","Pota","Cavala","Douradinhas","Carapau","Sardinha","8mm Skretting","—","Mexilhão","Poliquetas"];
var dToday=null,dTodayKey="",dTodayOn=false,dDay=null,dPrev=null,dDate="",dUnsub=null,dMode="oxy",dFoods=null,dOpen=false;
var LASTFOOD_KEY="mwg_lastfood";
function todayKey(){return dateVal(Date.now())}
function dayShift(k,n){var d=new Date(k+"T12:00:00");d.setDate(d.getDate()+n);return dateVal(d.getTime())}
var GORDER={R:0,Text:1,P:2,PP:3,IMTA:4};
function byGroup(a,b){return (GORDER[a.group]-GORDER[b.group])||natural(a,b)}
function dTanks(){return TANKS.filter(function(t){return peek(t.id).status!=="empty"}).sort(byGroup)}
function oxyHas(r){return !!r&&(r.o2!=null||r.sat!=null||r.temp!=null)}
function alItems(a){var o={};if(a&&a.items)Object.keys(a.items).forEach(function(k){var g=a.items[k];if(g!=null&&g>0)o[k]=g});return o}
function alHas(a){return Object.keys(alItems(a)).length>0}
function oxyLow(r){return !!r&&((r.o2!=null&&r.o2<5)||(r.sat!=null&&r.sat<70))}
function dCount(day,which){var T=dTanks();if(!day)return 0;return T.filter(function(t){return which==="oxy"?oxyHas((day.r||{})[t.id]):alHas((day.al||{})[t.id])}).length}
function foodsList(){return (dFoods||DEFAULT_FOODS).filter(function(f){return f&&f!=="—"})}
var FOOD_RENAME={"8mm Aquasoja":"8mm Skretting"}; /* nomes corrigidos em listas já guardadas */
function loadFoods(){if(dFoods)return Promise.resolve(dFoods);return FB.getDoc(FB.doc(FB.db,"diario/_config")).then(function(s){
  dFoods=s.exists()&&s.data().foods&&s.data().foods.length?s.data().foods:DEFAULT_FOODS.slice();
  var ch=false;dFoods=dFoods.map(function(f){if(FOOD_RENAME[f]){ch=true;return FOOD_RENAME[f]}return f});
  if(ch&&s.exists()&&!readOnly)FB.setDoc(FB.doc(FB.db,"diario/_config"),{foods:dFoods,_mod:Date.now(),by:me?me.name:""}).catch(function(){});
  return dFoods}).catch(function(){dFoods=DEFAULT_FOODS.slice();return dFoods})}
function lastFood(id){var m=lsGet(LASTFOOD_KEY)||{};return m[id]||""}
function setLastFood(id,f){var m=lsGet(LASTFOOD_KEY)||{};m[id]=f;lsSet(LASTFOOD_KEY,m)}
function ensureDToday(){
  var k=todayKey();if(dTodayOn&&dTodayKey===k||!FB.db)return;
  dTodayOn=true;dTodayKey=k;
  unsubs.push(FB.onSnapshot(FB.doc(FB.db,"diario/"+k),function(s){if(dTodayKey!==k)return;dToday=s.exists()?s.data():null;updateDBtn();if(dToday){DCACHE[k]=dToday;fichaCatchUp()}},function(){}));
  /* fichas: recupera também os últimos 3 dias (uma vez por sessão), para tanques sem registo hoje */
  [3,2,1].forEach(function(n){var dk=dayShift(k,-n);FB.getDoc(FB.doc(FB.db,"diario/"+dk)).then(function(s){if(s.exists()){DCACHE[dk]=s.data();fichaCatchUp()}}).catch(function(){})});
}
var DCACHE={},fcuT=null;
/* Passa os registos diários em memória para as fichas — só quando os dados (fichas) e o papel do utilizador já estão carregados */
function fichaCatchUp(){clearTimeout(fcuT);fcuT=setTimeout(function(){if(!dataReady||readOnly||!me){fcuT=setTimeout(fichaCatchUp,2000);return}
  Object.keys(DCACHE).sort().forEach(function(dk){var d=DCACHE[dk];try{fichaLive(dk,d.r,d.al)}catch(e){}});try{fichaSal()}catch(e){}},400)}
var DIARY_ICON='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="17" rx="2"/><path d="M8 2v4M16 2v4M4 10h16M8 14h3M8 17.5h6"/></svg>';
function dBtnHtml(){var tot=dTanks().length,o=dCount(dToday,"oxy"),a=dCount(dToday,"al"),done=tot&&o>=tot&&a>=tot,left=Math.max(0,tot-o)+Math.max(0,tot-a);
  return '<button class="dhandle'+(done?' done':'')+'" id="d-open" title="Registos diários — Oxigénio '+o+'/'+tot+' · Alimentação '+a+'/'+tot+'" aria-label="Abrir registos diários">'+DIARY_ICON+
    '<span class="dh-txt">Registos diários</span><span class="dh-st'+(done?'':' todo')+'">'+(done?'✓':'')+'</span></button>'}
function updateDBtn(){var b=$("d-open");if(b){b.outerHTML=dBtnHtml();bindDBtn()}}
function bindDBtn(){var b=$("d-open");if(b)b.onclick=function(){openDiary(todayKey())}}

function fmtNum(v){return v==null?"":String(v).replace(".",",")}
function readNum(el){var s=String(el.value).replace(",",".").trim();if(s==="")return null;var n=parseFloat(s);return isFinite(n)?Math.round(n*100)/100:null}
function longDay(k){var o={weekday:"long",day:"numeric",month:"long"};if(k&&k.slice(0,4)!==todayKey().slice(0,4))o.year="numeric";return new Date(k+"T12:00:00").toLocaleDateString("pt-PT",o)}
function fullDay(k){return new Date(k+"T12:00:00").toLocaleDateString("pt-PT",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}
/* Registos gravados no futuro (data da folha mal lida, ex.: 2027): propõe passá-los para o mesmo dia do ano certo */
var futChecked=false;
function checkFutureDiary(){if(futChecked||readOnly)return;futChecked=true;var tk=todayKey();
  FB.getDocs(FB.query(FB.collection(FB.db,"diario"),FB.where("d",">",tk))).then(function(snap){var L=[];
    snap.forEach(function(d){var x=d.data();if(!x.d||!/^\d{4}-\d{2}-\d{2}$/.test(x.d))return;var y=+tk.slice(0,4),to=y+x.d.slice(4);if(to>tk)to=(y-1)+x.d.slice(4);
      var n=Object.keys(x.r||{}).length+Object.keys(x.al||{}).length;if(n)L.push({from:x.d,to:to,data:x,n:n})});
    if(!L.length)return;
    openSheet("Registos com data no futuro","Provavelmente a data da folha foi mal lida",
      '<p>Há registos diários gravados em dias que ainda não chegaram:</p><ul class="fut-l">'+L.map(function(f){return '<li><b>'+fullDay(f.from)+'</b> → '+fullDay(f.to)+' <small>('+f.n+' registos de tanques)</small></li>'}).join("")+'</ul>'+
      '<p class="hint">Ao passar, juntam-se ao que já existe nesse dia (os valores da folha substituem os do mesmo tanque e campo) e o dia errado fica apagado.</p>'+
      '<div class="row"><button class="btn" id="fut-ok" style="flex:1">Passar para o ano certo</button><button class="btn ghost" data-x>Agora não</button></div>',function(){
      $("fut-ok").onclick=function(){$("fut-ok").disabled=true;
        Promise.all(L.map(function(f){return FB.getDoc(FB.doc(FB.db,"diario/"+f.to)).then(function(s){return s.exists()?s.data():{}})})).then(function(T){
          var B=FB.writeBatch(FB.db);
          L.forEach(function(f,i){var cur=T[i]||{},F=f.data,up={d:f.to,_mod:Date.now(),r:{},al:{}};
            Object.keys(F.r||{}).forEach(function(id){var a=F.r[id]||{},o=Object.assign({},(cur.r||{})[id]||{});Object.keys(a).forEach(function(k){if(a[k]!=null&&a[k]!=="")o[k]=a[k]});up.r[id]=o});
            Object.keys(F.al||{}).forEach(function(id){var a=F.al[id]||{},c=(cur.al||{})[id]||{},o=Object.assign({},c,a);o.items=Object.assign({},c.items||{},a.items||{});up.al[id]=o});
            if(!Object.keys(up.r).length)delete up.r;if(!Object.keys(up.al).length)delete up.al;
            B.set(FB.doc(FB.db,"diario/"+f.to),up,{merge:true});B.delete(FB.doc(FB.db,"diario/"+f.from));try{fichaLive(f.to,up.r,up.al)}catch(e){}});
          return B.commit()}).then(function(){closeSheet();toast("Registos passados para "+L.map(function(f){return f.to.slice(8,10)+"/"+f.to.slice(5,7)+"/"+f.to.slice(0,4)}).join(", "));if(dOpen)openDiary(L[L.length-1].to)})
        .catch(function(e){$("fut-ok").disabled=false;toast("Não foi possível passar: "+(e&&e.code||e))})}})}).catch(function(){})}

/* ---- Painel lateral ---- */
function closeDiary(){var d=$("drawer");if(d){d.classList.remove("open");setTimeout(function(){if(!dOpen&&d.parentNode)d.remove()},250)}dOpen=false;if(dUnsub){dUnsub();dUnsub=null}document.body.classList.remove("drawer-on")}
function openDiary(k){
  dDate=k;dDay=null;dPrev=null;if(dUnsub){dUnsub();dUnsub=null}
  var d=$("drawer");
  if(!d){d=document.createElement("div");d.id="drawer";d.innerHTML='<div class="dr-bg"></div><aside class="dr" role="dialog" aria-label="Registos diários"></aside>';document.body.appendChild(d);
    d.querySelector(".dr-bg").onclick=closeDiary;
    document.addEventListener("keydown",function(e){if(e.key==="Escape"&&dOpen&&!$("fmodal"))closeDiary()});}
  dOpen=true;document.body.classList.add("drawer-on");
  requestAnimationFrame(function(){d.classList.add("open")});
  var isToday=k===todayKey();
  d.querySelector(".dr").innerHTML='<div class="dr-h"><div><h2>Registos diários</h2><p>'+(isToday?"Hoje, ":"")+longDay(k)+'</p></div><button class="iconbtn" id="d-x" aria-label="Fechar">×</button></div>'+
    '<div class="dr-tools"><div class="oxy-date"><button class="iconbtn sm" id="d-prev" aria-label="Dia anterior">‹</button><input type="date" id="d-d" value="'+k+'" max="'+todayKey()+'"><button class="iconbtn sm" id="d-next" aria-label="Dia seguinte"'+(isToday?' disabled':'')+'>›</button></div>'+
      '<div class="seg" id="d-seg"><button data-dm="oxy">Oxigénio <b id="d-no"></b></button><button data-dm="al">Alimentação <b id="d-na"></b></button></div>'+
      (readOnly?'':'<button class="btn scanbtn" id="d-scan" title="Tirar fotografia à folha de registo e passar os valores para a app"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>Ler folha</button>')+'</div>'+
    '<div class="dr-body" id="d-body"><div class="skel" style="height:40px;margin:14px 0"></div></div>'+
    '<div class="dr-foot"><input type="month" id="d-m" value="'+k.slice(0,7)+'" max="'+todayKey().slice(0,7)+'"><button class="btn ghost" id="d-xls">Descarregar Excel</button><span class="hint" id="d-xs"></span></div>';
  $("d-x").onclick=closeDiary;
  if($("d-scan"))$("d-scan").onclick=startScan;
  $("d-d").onchange=function(){var v=this.value;if(v&&v<=todayKey())openDiary(v)};
  $("d-prev").onclick=function(){openDiary(dayShift(k,-1))};
  $("d-next").onclick=function(){var n=dayShift(k,1);if(n<=todayKey())openDiary(n)};
  d.querySelectorAll("[data-dm]").forEach(function(b){b.onclick=function(){dMode=b.dataset.dm;renderDiaryBody()}});
  $("d-xls").onclick=function(){exportDiary($("d-m").value)};
  loadFoods().then(function(){
    if(!dOpen||dDate!==k)return;
    dUnsub=FB.onSnapshot(FB.doc(FB.db,"diario/"+k),function(s){dDay=s.exists()?s.data():null;if(!$("d-body").dataset.ready)renderDiaryBody();else fillDiary()},function(e){$("d-body").innerHTML='<p class="empty">Não foi possível ler os registos ('+esc(e&&e.code||e)+'). Confirme se as regras do Firebase incluem <b>diario</b>.</p>'});
    FB.getDoc(FB.doc(FB.db,"diario/"+dayShift(k,-1))).then(function(s){dPrev=s.exists()?s.data():null;if($("d-body").dataset.ready)fillDiary(true)}).catch(function(){});
  });
}
function renderDiaryBody(){
  var B=$("d-body");if(!B)return;B.dataset.ready=1;
  document.querySelectorAll("[data-dm]").forEach(function(b){b.classList.toggle("on",b.dataset.dm===dMode)});
  var T=dTanks();
  if(!T.length){B.innerHTML='<p class="empty">Não há tanques com peixe.</p>';return}
  if(dMode==="oxy"){
    B.innerHTML=salBarHTML()+'<p class="hint dr-hint">Grava sozinho ao passar ao campo seguinte. A cinzento: valor do dia anterior.</p>'+
      '<div class="oxy-head"><span>Tanque</span>'+OXY_F.map(function(f){return '<span>'+f.label+' <small>'+f.unit+'</small></span>'}).join("")+'<span></span></div>'+
      T.map(function(t){var sp=peek(t.id).species||"";
        return '<div class="oxy-row" data-ot="'+t.id+'"><div class="oxy-t"><b>'+esc(t.label)+'</b>'+(sp?'<small>'+esc(sp)+'</small>':'')+(readOnly?'':'<button type="button" class="d-obsb">+ obs.</button>')+'</div>'+
          OXY_F.map(function(f){return '<input class="oxy-in" data-f="'+f.k+'" inputmode="decimal" enterkeyhint="next" autocomplete="off" aria-label="'+f.label+' '+esc(t.label)+'">'}).join("")+
          '<span class="oxy-ok"></span>'+'<input class="d-obs" maxlength="200" autocomplete="off" enterkeyhint="done" placeholder="Observações (ex.: enriquecimento, peixe agitado…)" hidden>'+'</div>'}).join("");
  } else {
    B.innerHTML='<p class="hint dr-hint">Escolha o alimento e escreva os gramas. Fica sugerido o último alimento dado a cada tanque; a cinzento, os gramas do dia anterior.'+(readOnly?'':' <button class="linkbtn" id="d-foods">Editar lista de alimentos</button>')+'</p>'+
      T.map(function(t){var sp=peek(t.id).species||"";
        return '<div class="al-row" data-ot="'+t.id+'"><div class="oxy-t"><b>'+esc(t.label)+'</b>'+(sp?'<small>'+esc(sp)+'</small>':'')+(readOnly?'':'<button type="button" class="d-obsb">+ obs.</button>')+'</div><div class="al-lines"></div><span class="oxy-ok"></span><input class="d-obs" maxlength="200" autocomplete="off" enterkeyhint="done" placeholder="Observações (ex.: enriquecimento, peixe agitado…)" hidden></div>'}).join("");
    var fb=$("d-foods");if(fb)fb.onclick=editFoods;
  }
  fillDiary(true);bindDiaryInputs();bindSalBar();
}
function foodOptions(sel){var L=foodsList();if(sel&&L.indexOf(sel)<0)L=[sel].concat(L);
  return '<option value=""'+(sel?'':' selected')+'>Alimento…</option>'+L.map(function(f){return '<option'+(f===sel?' selected':'')+'>'+esc(f)+'</option>'}).join("")}
function alLineHtml(food,g,ph){return '<div class="al-line"><select class="al-f">'+foodOptions(food)+'</select><input class="al-g oxy-in" inputmode="numeric" enterkeyhint="next" autocomplete="off" value="'+(g!=null?g:"")+'" placeholder="'+(ph!=null?ph:"")+'"><span class="al-u">g</span><button class="al-x" aria-label="Remover">×</button></div>'}
function fillDiary(force){
  var B=$("d-body");if(!B)return;
  var no=$("d-no"),na=$("d-na"),tot=dTanks().length;if(no)no.textContent=dCount(dDay,"oxy")+"/"+tot;if(na)na.textContent=dCount(dDay,"al")+"/"+tot;
  B.querySelectorAll("[data-ot]").forEach(function(row){
    var id=row.dataset.ot,pt=+row.dataset.pt||0;
    if(dMode==="oxy"){
      var r=(dDay&&dDay.r||{})[id],p=(dPrev&&dPrev.r||{})[id];
      if(pt){if((pt<0&&!oxyHas(r))||(pt>0&&r&&r.t>=pt))row.dataset.pt="";else return}
      row.querySelectorAll(".oxy-in").forEach(function(el){var f=el.dataset.f;if(document.activeElement!==el)el.value=r&&r[f]!=null?fmtNum(r[f]):"";el.placeholder=p&&p[f]!=null?fmtNum(p[f]):""});
      fillObs(row,r&&r.obs);row.classList.toggle("saved",oxyHas(r));row.classList.toggle("low",oxyLow(r));
      var ok=row.querySelector(".oxy-ok");ok.textContent=oxyLow(r)?"!":(oxyHas(r)?"✓":"");ok.title=r&&r.by?"Registado por "+r.by:"";
    } else {
      var a=(dDay&&dDay.al||{})[id],pa=alItems((dPrev&&dPrev.al||{})[id]),items=alItems(a);
      if(pt){if((pt<0&&!alHas(a))||(pt>0&&a&&a.t>=pt))row.dataset.pt="";else return}
      if(!force&&row.contains(document.activeElement))return;
      var L=row.querySelector(".al-lines"),keys=Object.keys(items),html;
      if(keys.length)html=keys.map(function(f){return alLineHtml(f,items[f],pa[f])}).join("");
      else{var pk=Object.keys(pa),f0=pk[0]||lastFood(id);html=pk.length?pk.map(function(f){return alLineHtml(f,null,pa[f])}).join(""):alLineHtml(f0,null,null)}
      L.innerHTML=html+(readOnly?'':'<button class="linkbtn al-add">+ outro alimento</button>');fillObs(row,a&&a.obs);
      row.classList.toggle("saved",keys.length>0);
      var ok2=row.querySelector(".oxy-ok");ok2.textContent=keys.length?"✓":"";ok2.title=a&&a.by?"Registado por "+a.by:"";
      if(readOnly)row.querySelectorAll("input,select").forEach(function(i){i.disabled=true});
    }
  });
}
function fillObs(row,o){var el=row.querySelector(".d-obs"),b=row.querySelector(".d-obsb");if(!el)return;if(document.activeElement!==el)el.value=o||"";if(o)el.hidden=false;else if(document.activeElement!==el&&!el.dataset.open)el.hidden=true;if(b)b.hidden=!el.hidden;if(readOnly)el.disabled=true}
function bindDiaryInputs(){
  var B=$("d-body");if(!B||B.dataset.bound)return;B.dataset.bound=1;
  function inputs(){return Array.prototype.slice.call(B.querySelectorAll(".oxy-in"))}
  B.addEventListener("keydown",function(e){if(e.key==="Enter"&&e.target.classList.contains("d-obs")){e.preventDefault();e.target.blur();return}if(e.key!=="Enter"||!e.target.classList.contains("oxy-in"))return;e.preventDefault();var L=inputs(),i=L.indexOf(e.target),n=L[i+1];if(n){n.focus();n.select&&n.select()}else e.target.blur()});
  B.addEventListener("focusin",function(e){if(e.target.matches("input,select"))e.target.dataset.v=e.target.value});
  B.addEventListener("focusout",function(e){var el=e.target;if(!el.matches("input"))return;if(el.value===el.dataset.v)return;var row=el.closest("[data-ot]");if(dMode==="oxy")saveOxyRow(row);else saveAlRow(row)});
  B.addEventListener("change",function(e){if(!e.target.classList.contains("al-f"))return;var row=e.target.closest("[data-ot]"),g=e.target.parentNode.querySelector(".al-g");
    if(e.target.value)setLastFood(row.dataset.ot,e.target.value);if(g.value.trim())saveAlRow(row);else g.focus()});
  B.addEventListener("click",function(e){
    if(e.target.classList.contains("d-obsb")){var o=e.target.closest("[data-ot]").querySelector(".d-obs");o.hidden=false;o.dataset.open=1;e.target.hidden=true;o.focus();return}
    if(e.target.classList.contains("al-add")){var L=e.target.parentNode;e.target.insertAdjacentHTML("beforebegin",alLineHtml("",null,null));L.querySelectorAll(".al-f")[L.querySelectorAll(".al-f").length-1].focus()}
    else if(e.target.classList.contains("al-x")){var row=e.target.closest("[data-ot]"),line=e.target.parentNode,had=line.querySelector(".al-g").value.trim();
      if(row.querySelectorAll(".al-line").length>1)line.remove();else{line.querySelector(".al-g").value=""}
      if(had)saveAlRow(row)}
  });
}
/* Ficha pública: guarda a última temperatura/O₂ e a alimentação do dia (a ficha não pode ler o diário) */
function fichaLive(dk,R,AL){if(readOnly||!state.fichas)return;var ch=false;
  function num0(v){v=parseFloat(String(v==null?"":v).replace(",","."));return isFinite(v)?v:null}
  Object.keys(R||{}).forEach(function(id){var f=state.fichas[id],x=R[id];if(!f||!x||typeof x!=="object")return;var lv=f.live=f.live||{};
    var t=num0(x.temp),o=num0(x.o2);if(t!=null&&(!lv.tempD||dk>=lv.tempD)){lv.temp=t;lv.tempD=dk;ch=true}if(o!=null&&(!lv.o2D||dk>=lv.o2D)){lv.o2=o;lv.o2D=dk;ch=true}});
  Object.keys(AL||{}).forEach(function(id){var f=state.fichas[id],x=AL[id];if(!f||!x||!x.items)return;var lv=f.live=f.live||{};
    var it={};Object.keys(x.items).forEach(function(k){var g=num0(x.items[k]);if(g>0)it[k]=g});if(!Object.keys(it).length)return;
    if(!lv.feedD||dk>=lv.feedD){lv.feed=it;lv.feedD=dk;ch=true}});
  if(ch)persist()}
/* Salinidade: parâmetro geral (igual em todos os tanques), medido de vez em quando */
function salParam(){return state.params&&state.params.sal!=null?state.params:null}
function fichaSal(){var P=salParam();if(!P||readOnly||!state.fichas)return;var ch=false;
  Object.keys(state.fichas).forEach(function(id){var f=state.fichas[id];if(!f)return;var lv=f.live=f.live||{};if(lv.sal!==P.sal||lv.salD!==P.salD){lv.sal=P.sal;lv.salD=P.salD;ch=true}});
  if(ch)persist()}
function salBarHTML(){var P=salParam();
  return '<div class="salbar"><div class="sb-i"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 9c2-2 4-2 6 0s4 2 6 0 4-2 6 0M2 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/></svg></div><div class="sb-t"><span>Salinidade <small>· todos os tanques</small></span>'+
    (P?'<b>'+fmtNum(P.sal)+' ‰</b><small>medida a '+P.salD.slice(8,10)+'/'+P.salD.slice(5,7)+'/'+P.salD.slice(0,4)+(P.by?' · '+esc(P.by):'')+'</small>':'<b class="muted">—</b><small>ainda sem medição</small>')+'</div>'+
    (readOnly?'':'<button class="btn ghost sm" id="sal-ed">'+(P?'Alterar':'Registar')+'</button>')+'</div>'}
function openSalEdit(){var P=salParam();
  openSheet("Salinidade","Valor geral, igual para todos os tanques. Passa também para as fichas.",
    '<div class="formgrid"><div class="field"><label class="lbl" for="sal-v">Salinidade (‰)</label><input id="sal-v" inputmode="decimal" autocomplete="off" placeholder="Ex.: 36" value="'+(P?fmtNum(P.sal):"")+'"></div>'+
    '<div class="field"><label class="lbl" for="sal-d">Data da medição</label><input id="sal-d" type="date" max="'+todayKey()+'" value="'+todayKey()+'"></div></div>'+
    (P&&P.hist&&P.hist.length>1?'<details class="histd"><summary>Medições anteriores ('+(P.hist.length-1)+')</summary><table class="htable"><tbody>'+P.hist.slice(0,-1).reverse().map(function(h){return '<tr><td>'+h.d.slice(8,10)+'/'+h.d.slice(5,7)+'/'+h.d.slice(0,4)+'</td><td style="text-align:right"><b>'+fmtNum(h.v)+' ‰</b></td><td class="sub" style="text-align:right">'+esc(h.by||"")+'</td></tr>'}).join("")+'</tbody></table></details>':'')+
    '<div class="row" style="margin-top:12px"><button class="btn" id="sal-ok" style="flex:1">Guardar</button><button class="btn ghost" data-x>Cancelar</button></div>',function(){
      setTimeout(function(){$("sal-v").focus()},50);
      $("sal-ok").onclick=function(){var v=parseFloat(String($("sal-v").value).replace(",",".")),d=$("sal-d").value||todayKey();
        if(!(v>=0&&v<=60)){$("sal-v").focus();toast("Indique a salinidade em ‰ (0 a 60)");return}
        var old=state.params||{},H=(old.hist||[]).slice();H.push({v:v,d:d,by:me?me.name:"",t:Date.now()});H.sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:a.t-b.t});
        var last=H[H.length-1];state.params=Object.assign({},old,{sal:last.v,salD:last.d,by:last.by,t:Date.now(),hist:H.slice(-30)});
        closeSheet();fichaSal();persist("Salinidade: "+fmtNum(v)+" ‰ (todos os tanques e fichas)");var sb=document.querySelector(".salbar");if(sb){sb.outerHTML=salBarHTML();bindSalBar()}}})}
function bindSalBar(){var b=$("sal-ed");if(b)b.onclick=openSalEdit}
function canEditDay(){if(readOnly){toast("Só leitura — não tem permissão para alterar");return false}return true}
function writeDay(row,upd,label){
  setSave("saving","A guardar…");
  var dk0=dDate;return FB.setDoc(FB.doc(FB.db,"diario/"+dDate),upd,{merge:true}).then(function(){idleSave();try{fichaLive(dk0,upd.r,upd.al)}catch(e){}})
    .catch(function(e){row.dataset.pt="";idleSave();toast("Não foi possível guardar "+label+": "+(e&&e.code||e))});
}
function saveOxyRow(row){
  if(!canEditDay())return;
  var id=row.dataset.ot,rec={},any=false;
  row.querySelectorAll(".oxy-in").forEach(function(el){var v=readNum(el);rec[el.dataset.f]=v;if(v!=null)any=true});
  var ob=row.querySelector(".d-obs"),obs=ob?ob.value.trim():"";
  var k=dDate,val=any||obs?{o2:rec.o2,sat:rec.sat,temp:rec.temp,obs:obs||null,sp:peek(id).species||"",t:Date.now(),by:me?me.name:""}:null;
  var upd={d:k,_mod:Date.now(),r:{}};upd.r[id]=val;row.dataset.pt=val?val.t:-1;
  writeDay(row,upd,BYID[id].label).then(function(){
    if(val&&oxyLow(val))toast(BYID[id].label+": oxigénio baixo ("+(val.o2!=null&&val.o2<5?fmtNum(val.o2)+" mg/L":fmtNum(val.sat)+" %")+")");
    if(val&&k===todayKey()&&fichaOf(id)){var f=fichaOf(id),ch=false;
      if(val.temp!=null&&f.temp!==val.temp){f.temp=val.temp;ch=true}
      if(val.o2!=null&&f.o2!==val.o2){f.o2=val.o2;ch=true}
      if(ch){f.condAt=Date.now();persist(null)}}
  });
}
function saveAlRow(row){
  if(!canEditDay())return;
  var id=row.dataset.ot,items={},any=false;
  row.querySelectorAll(".al-line").forEach(function(l){var f=l.querySelector(".al-f").value,g=readNum(l.querySelector(".al-g"));if(f&&g!=null&&g>0){items[f]=Math.round((items[f]||0)+g);any=true}});
  var old=alItems((dDay&&dDay.al||{})[id]);Object.keys(old).forEach(function(f){if(!(f in items))items[f]=null});
  var ob=row.querySelector(".d-obs"),obs=ob?ob.value.trim():"";
  var t=Date.now(),upd={d:dDate,_mod:t,al:{}};upd.al[id]={items:items,obs:obs||null,t:t,by:me?me.name:""};row.dataset.pt=any||obs?t:-1;
  Object.keys(items).forEach(function(f){if(items[f])setLastFood(id,f)});
  writeDay(row,upd,BYID[id].label);
}
function editFoods(){
  var cur=(dFoods||DEFAULT_FOODS).join("\n");
  openSheet("Lista de alimentos","Uma linha por alimento, pela ordem das colunas do Excel. Escreva — para deixar uma coluna vazia.",
    '<textarea id="fd-t" style="min-height:300px;font-size:15px;line-height:1.5">'+esc(cur)+'</textarea><div class="row" style="margin-top:12px"><button class="btn" id="fd-ok" style="flex:1">Guardar lista</button><button class="btn ghost" id="fd-def">Repor lista original</button></div>',function(){
    $("fd-def").onclick=function(){$("fd-t").value=DEFAULT_FOODS.join("\n")};
    $("fd-ok").onclick=function(){
      var L=$("fd-t").value.split("\n").map(function(x){return x.trim().replace(/^-+$/,"—")}).filter(function(x,i,a){return x&&(x==="—"||a.indexOf(x)===i)});
      if(!L.filter(function(x){return x!=="—"}).length){toast("A lista não pode ficar vazia");return}
      FB.setDoc(FB.doc(FB.db,"diario/_config"),{foods:L,_mod:Date.now(),by:me?me.name:""}).then(function(){dFoods=L;closeSheet();toast("Lista de alimentos guardada");renderDiaryBody()}).catch(function(e){toast("Erro: "+(e&&e.code||e))});
    };
  });
}

/* ---- Exportação para Excel: uma folha por tanque no formato do Excel do trabalho ---- */
function exportDiary(month){
  if(!month)return;var st=$("d-xs"),from=month+"-01",to=month+"-31";st.textContent="A preparar…";
  Promise.all([loadFoods(),FB.getDocs(FB.query(FB.collection(FB.db,"diario"),FB.where("d",">=",from)))]).then(function(res){
    var foods=res[0],snap=res[1],days=[];snap.forEach(function(d){var x=d.data();if(x.d&&x.d<=to)days.push(x)});
    days.sort(function(a,b){return a.d<b.d?-1:1});
    var ids={},extra={};days.forEach(function(d){
      Object.keys(d.r||{}).forEach(function(id){if(oxyHas(d.r[id]))ids[id]=1});
      Object.keys(d.al||{}).forEach(function(id){var it=alItems(d.al[id]);if(Object.keys(it).length){ids[id]=1;Object.keys(it).forEach(function(f){if(foods.indexOf(f)<0)extra[f]=1})}});
    });
    var cols=Object.keys(ids).filter(function(id){return BYID[id]}).map(function(id){return BYID[id]}).sort(byGroup);
    if(!cols.length){st.textContent="Não há registos em "+monthLabel(month,true)+".";return}
    var F=foods.concat(Object.keys(extra));
    var p=month.split("-"),dim=new Date(+p[0],+p[1],0).getDate(),byDay={};days.forEach(function(d){byDay[+d.d.slice(8,10)]=d});
    var mes="Mês : "+MES_L[+p[1]-1].charAt(0).toUpperCase()+MES_L[+p[1]-1].slice(1)+" "+p[0];
    function dt(k){return{date:new Date(k+"T12:00:00").getTime()}}
    var sheets=cols.map(function(t){
      var f=fichaOf(t.id)||{},sp=f.sci||f.species||peek(t.id).species||"",H=function(v){return{v:v,s:4}};
      var r1=[H("TANQUE:"),H(""),H(t.label),H("Lote:"),H(f.lote||""),H("")].concat(F.map(function(){return H("")}));
      var r2=[H("ESPÉCIE:"),H(""),{v:sp,s:5},H(""),H(""),H("")].concat(F.map(function(x,i){return i===0?{v:mes,s:5}:H("")}));
      var head=["Dia","N.º Ind","O2mg/l","O2Sat %","T.ºC","Sat% calculada"].concat(F.map(function(x){return x==="—"?"":x})).map(function(h){return{v:h,s:6}});
      var rows=[r1,r2,[],["",{v:"Ração: "+(f.feed||""),s:9}],["","","","","","",{v:"Alimento (g)",s:9}],head],tot=F.map(function(){return 0});
      for(var i=1;i<=dim;i++){var dd=byDay[i]||{},r=(dd.r||{})[t.id]||{},it=alItems((dd.al||{})[t.id]);
        rows.push([{v:i,s:7},{v:"",s:8},{v:r.o2!=null?r.o2:"",s:8},{v:r.sat!=null?r.sat:"",s:8},{v:r.temp!=null?r.temp:"",s:8},{v:"",s:8}].concat(F.map(function(x,j){var g=x==="—"?null:it[x];if(g)tot[j]+=g;return{v:g||"",s:8}})))}
      rows.push([{v:"Total",s:6},{v:"",s:6},{v:"",s:6},{v:"",s:6},{v:"",s:6},{v:"",s:6}].concat(tot.map(function(g,j){return{v:F[j]==="—"||!g?"":g,s:6}})));
      return{name:t.label,plain:true,widths:[8,9,10,10,9,14].concat(F.map(function(x){return x==="—"?6:Math.max(11,Math.min(22,x.length+2))})),rows:rows};
    });
    var ox=[["Data","Tanque","Espécie","O2 (mg/L)","Saturação (%)","Temperatura (°C)","Hora","Registado por"]],al=[["Data","Tanque","Espécie","Alimento","Gramas","Registado por"]];
    days.forEach(function(d){cols.forEach(function(t){var r=(d.r||{})[t.id];
      if(oxyHas(r))ox.push([dt(d.d),t.label,r.sp||"",r.o2!=null?r.o2:"",r.sat!=null?r.sat:"",r.temp!=null?r.temp:"",r.t?new Date(r.t).toLocaleTimeString("pt-PT",{hour:"2-digit",minute:"2-digit"}):"",r.by||""]);
      var a=(d.al||{})[t.id],it=alItems(a);Object.keys(it).forEach(function(f){al.push([dt(d.d),t.label,peek(t.id).species||"",f,it[f],a.by||""])});
    })});
    sheets.push({name:"Oxigénio (lista)",widths:[12,9,18,10,13,16,8,16],rows:ox},{name:"Alimentação (lista)",widths:[12,9,18,22,10,16],rows:al});
    var blob=makeXlsx(sheets),a=document.createElement("a");
    a.href=URL.createObjectURL(blob);a.download="Registos_diarios_"+month+".xlsx";document.body.appendChild(a);a.click();
    setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},4000);
    st.textContent=cols.length+(cols.length===1?" tanque":" tanques")+", "+days.length+(days.length===1?" dia":" dias")+".";
  }).catch(function(e){st.textContent="Erro: "+(e&&e.code||e)});
}

/* ================= Ler folha de registo por fotografia (IA com visão) =================
   A chave do serviço fica em "config/ai" no Firestore (só a equipa com acesso de edição a pode ler; só o administrador a muda).
   Fluxo: fotografia → preparação da imagem (endireitar tamanho, cinzento, contraste) → IA devolve JSON → ecrã de confirmação → gravar no dia. */
var aiCfg=null;
function loadAiCfg(){if(aiCfg&&aiCfg.key)return Promise.resolve(aiCfg);return FB.getDoc(FB.doc(FB.db,"config/ai")).then(function(s){var d=s.exists()?s.data():{};if(d.key)aiCfg=d;return d}).catch(function(e){console.warn("config/ai",e);return {_err:String(e&&e.code||e&&e.message||e)}})}
function keyHint(k){k=String(k||"");return k.length>8?k.slice(0,4)+"…"+k.slice(-4):"…"}
function openAiSettings(){
  loadAiCfg().then(function(c){
    openSheet("Leitura de folhas (IA)","Serviço usado para ler as fotografias das folhas de registo",
      '<div class="field"><label class="lbl" for="ai-p">Serviço</label><select id="ai-p" class="selectf"><option value="gemini"'+(c.provider!=="claude"?' selected':'')+'>Google Gemini</option><option value="claude"'+(c.provider==="claude"?' selected':'')+'>Anthropic Claude</option></select></div>'+
      '<div class="field"><label class="lbl" for="ai-k">Chave de acesso (API key)</label><input id="ai-k" type="text" name="mwg-ai-key-'+Date.now()+'" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" data-lpignore="true" data-1p-ignore data-bwignore class="keyin" placeholder="'+(c.key?"Chave guardada ("+keyHint(c.key)+") — deixe vazio para manter":"Cole aqui a chave")+'"></div>'+
      '<div class="field"><label class="lbl" for="ai-m">Modelo <small>(opcional)</small></label><input id="ai-m" value="'+esc(c.model||"")+'" placeholder="Automático"></div>'+
      '<p class="hint">Gemini: crie a chave em aistudio.google.com → "Get API key". Claude: em console.anthropic.com → "API keys". A chave fica guardada na base de dados da app e só os editores a podem usar.</p>'+
      '<div class="row"><button class="btn" id="ai-save" style="flex:1">Guardar</button>'+(c.key?'<button class="btn ghost" id="ai-del">Apagar chave</button>':'')+'</div>',function(){
      $("ai-save").onclick=function(){var k=$("ai-k").value.trim(),n={provider:$("ai-p").value,model:$("ai-m").value.trim(),key:k||c.key||"",by:me?me.name:"",t:Date.now()};
        if(!n.key){toast("Cole a chave de acesso");return}
        if(k&&(k.length<20||/\s/.test(k))){toast("Isto não parece uma chave de API (é demasiado curta). Cole a chave copiada do AI Studio.");return}
        FB.setDoc(FB.doc(FB.db,"config/ai"),n).then(function(){aiCfg=n;closeSheet();toast("Leitura de folhas configurada")}).catch(function(e){toast("Erro ao guardar: "+(e&&e.code||e)+" — confirme as regras do Firebase")})};
      if($("ai-del"))$("ai-del").onclick=function(){FB.setDoc(FB.doc(FB.db,"config/ai"),{provider:c.provider||"gemini",key:"",model:""}).then(function(){aiCfg=null;closeSheet();toast("Chave apagada")})};
    });
  });
}
/* Preparar a fotografia: no máximo 2000 px, tons de cinzento e contraste esticado (a letra fica mais nítida) */
function prepScan(file){
  return loadImg(file).then(function(img){
    var W=img.naturalWidth,H=img.naturalHeight,r=Math.min(1,1800/Math.max(W,H)),w=Math.round(W*r),h=Math.round(H*r),c=document.createElement("canvas");c.width=w;c.height=h;
    var g=c.getContext("2d");g.drawImage(img,0,0,w,h);var D=g.getImageData(0,0,w,h),d=D.data,hist=new Array(256).fill(0),i;
    for(i=0;i<d.length;i+=4){var y=Math.round(.299*d[i]+.587*d[i+1]+.114*d[i+2]);d[i]=y;hist[y]++}
    var tot=w*h,lo=0,hi=255,acc=0;for(i=0;i<256;i++){acc+=hist[i];if(acc>tot*.01){lo=i;break}}acc=0;for(i=255;i>=0;i--){acc+=hist[i];if(acc>tot*.01){hi=i;break}}
    var sc=hi>lo?255/(hi-lo):1;for(i=0;i<d.length;i+=4){var v=Math.max(0,Math.min(255,(d[i]-lo)*sc));d[i]=d[i+1]=d[i+2]=v}
    g.putImageData(D,0,0);return c.toDataURL("image/jpeg",.82);
  });
}
function scanPrompt(){
  var T=dTanks().map(function(t){return t.id}).join(", "),F=foodsList().join(" | ");
  return "És um assistente que lê folhas de registo diário de uma instalação de aquacultura, escritas à mão ou impressas.\n"+
   "Na fotografia há uma folha com, para cada tanque, valores medidos de manhã: oxigénio dissolvido (O2, mg/L, normalmente entre 3 e 12), saturação de oxigénio (%, normalmente entre 40 e 130), temperatura (°C, normalmente entre 10 e 30) e, se existir, alimentação dada (gramas por tipo de alimento).\n"+
   "Tanques possíveis (usa exatamente estes nomes): "+T+". Escritas como 'PP 1', 'pp1' ou 'T1'/'Text 1' devem ser normalizadas para estes nomes.\n"+
   "Alimentos possíveis (usa exatamente estes nomes quando corresponderem): "+F+".\n"+
   "A folha pode ser de um só dia (uma linha por tanque) ou de um só tanque ao longo do mês (uma linha por dia, com o tanque e o mês no cabeçalho). Neste segundo caso devolve uma linha por dia preenchido, com o tanque do cabeçalho e o campo \"data\" dessa linha (AAAA-MM-DD, usando o mês e o ano do cabeçalho); ignora dias sem valores e colunas calculadas.\n"+
   "Na coluna da alimentação pode aparecer escrito um número de 'bolas' (ex.: '2 bolas', '4 bol.', '3B'): é a ração "+bolaFood()+" (semi-húmida). Nesse caso devolve {\"nome\":\""+bolaFood()+"\",\"bolas\":N} em vez de gramas — a app converte (1 bola = 12,5 g).\n"+
   "ALIMENTAÇÃO: TODA a quantidade de comida (número com ou sem 'g', bolas, calibre, nome de ração, peixe ou marisco) vai SEMPRE em \"alimento\" — usa o nome da lista que mais se parecer (ex.: '7mm' ou '7 SH' → 7mmSH Sparos, '22' → 22mm Sparus, 'lula'/'pota' → Pota) e, se não houver nenhum parecido, o nome como está escrito. Se só houver um número sem nome, usa o alimento da coluna/cabeçalho dessa folha. Nunca ponhas rações ou quantidades nas observações.\n"+
   "OBSERVAÇÕES (raras): \"obs_alimento\" só para palavras SEM quantidade de comida que não sejam ração, ex.: '80 + enriquecimento' → alimento 80 g e obs_alimento 'enriquecimento'; 'não comeu', 'sobrou ração', 'comeu pouco'. \"obs\" só para notas escritas sobre os parâmetros ou o tanque (ex.: 'água turva', 'sonda avariada'). Vistos, ✓, x, traços e rabiscos ignora. Na dúvida, não ponhas observação.\n"+   "Regras: lê apenas o que está escrito; não inventes valores; vírgula decimal = ponto; se um número estiver ilegível ou ambíguo, devolve o teu melhor palpite e põe o nome do campo em \"duvida\". Se a folha tiver data, devolve-a em AAAA-MM-DD.\n"+
   "Responde só com JSON neste formato:\n"+
   "{\"data\":\"AAAA-MM-DD ou null\",\"linhas\":[{\"tanque\":\"R1\",\"data\":\"AAAA-MM-DD (só se cada linha for um dia)\",\"o2\":5.7,\"sat\":75.5,\"temp\":18.9,\"alimento\":[{\"nome\":\"7mmSH Sparos\",\"g\":800}],\"obs_alimento\":\"enriquecimento\",\"obs\":null,\"duvida\":[\"o2\"]}]}";
}
/* Lista de modelos Gemini que aceitam imagens, do melhor para o pior (os nomes mudam com frequência).
   Se um estiver sobrecarregado, a leitura tenta o seguinte. */
/* Lista de modelos Flash disponíveis para a chave (guardada 12 h para poupar pedidos) */
function aiGeminiModels(key){
  if(aiCfg&&aiCfg.model)return Promise.resolve([aiCfg.model]);
  try{var ck=JSON.parse(localStorage.getItem("ai_models")||"null");if(ck&&ck.k===key.slice(-6)&&Date.now()-ck.t<12*36e5&&ck.m&&ck.m.length)return Promise.resolve(ck.m)}catch(e){}
  return fetchT("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200",{headers:{"x-goog-api-key":key}},15000).then(function(r){return r.json()}).then(function(j){
    var L=(j.models||[]).filter(function(m){var n=m.name.replace("models/","");return (m.supportedGenerationMethods||[]).indexOf("generateContent")>=0&&/^gemini-/.test(n)&&!/embed|tts|audio|image|imagen|live|native|aqa|exp|robotics|computer|transcribe/i.test(n)}).map(function(m){return m.name.replace("models/","")});
    function ver(n){var m=n.match(/^gemini-(\d+(?:\.\d+)?)/);return m?parseFloat(m[1]):0}
    L.sort(function(a,b){return (ver(b)-ver(a))||(/preview/.test(a)-/preview/.test(b))});
    /* Só modelos "Flash" (nível gratuito). Alterna Flash e Flash-Lite: cada modelo tem a sua capacidade e o seu limite */
    var flash=L.filter(function(n){return /flash/.test(n)&&!/lite/.test(n)}).slice(0,3),lite=L.filter(function(n){return /flash-lite/.test(n)}).slice(0,3),out=[];
    for(var i=0;i<3;i++){if(flash[i])out.push(flash[i]);if(lite[i])out.push(lite[i])}
    if(!out.length)out=["gemini-2.5-flash","gemini-2.5-flash-lite"];
    try{localStorage.setItem("ai_models",JSON.stringify({k:key.slice(-6),t:Date.now(),m:out}))}catch(e){}
    return out;
  }).catch(function(){return ["gemini-2.5-flash","gemini-2.5-flash-lite"]});
}
/* fetch com limite de tempo (no telemóvel, um pedido preso dá "Load failed") */
function fetchT(url,opt,ms){var ac=typeof AbortController!=="undefined"?new AbortController():null,o=Object.assign({},opt||{});if(ac)o.signal=ac.signal;var tm=setTimeout(function(){if(ac)ac.abort()},ms||60000);
  return fetch(url,o).then(function(r){clearTimeout(tm);return r},function(e){clearTimeout(tm);throw new Error(e&&e.name==="AbortError"?"timeout":(e&&e.message)||"network")})}
/* erros que valem nova tentativa: serviço ocupado, limite por minuto, rede instável, tempo esgotado */
function aiBusy(e){return /high demand|overloaded|unavailable|try again|503|500|502|504|429|RESOURCE_EXHAUSTED|rate|quota|Load failed|Failed to fetch|NetworkError|network|timeout|aborted|internal/i.test(String(e&&e.message||e))}
function aiDailyOut(e){return /per ?day|PerDay|daily/i.test(String(e&&e.message||e))}
function aiErrMsg(e){var m=String(e&&e.message||e);
  if(m==="NOPERM")return "A sua conta não tem permissão para usar a leitura de folhas. Peça ao administrador o papel de Editor.";
  if(m==="NOKEY")return "A leitura de folhas não está configurada (ou não foi possível obter a chave — verifique a internet).";
  if(/Load failed|Failed to fetch|NetworkError|network|timeout|aborted/i.test(m))return "A ligação à internet falhou a meio do envio. Verifique a rede (Wi-Fi ou dados) e toque em “Tentar de novo” — não precisa de tirar outra fotografia.";
  if(aiDailyOut(e))return "Atingiu o limite diário gratuito de leituras. Volta a funcionar amanhã de manhã (por volta das 8h).";
  if(aiBusy(e))return "O serviço de leitura (Gemini) está muito ocupado neste momento. Espere um minuto e toque em “Tentar de novo” — a fotografia pode ser a mesma.";
  if(/API key|API_KEY|permission|403|401/i.test(m))return "A chave de acesso foi recusada. Confirme a chave em 📷 Leitura de folhas (IA).";
  return "Não foi possível ler a folha: "+m}
function sleep(ms){return new Promise(function(r){setTimeout(r,ms)})}
/* modelos que já esgotaram o limite diário hoje (não se volta a tentar até amanhã) */
function aiSpent(){try{var o=JSON.parse(localStorage.getItem("ai_spent")||"{}");return o.d===todayKey()?o.m||[]:[]}catch(e){return []}}
function aiMarkSpent(m){try{var L=aiSpent();if(L.indexOf(m)<0)L.push(m);localStorage.setItem("ai_spent",JSON.stringify({d:todayKey(),m:L}))}catch(e){}}
function aiRead(dataUrl,promptTxt){
  return loadAiCfg().then(function(c){
    if(c&&c._err&&/permission/i.test(c._err))throw new Error("NOPERM");if(!c||!c.key)throw new Error("NOKEY");
    var b64=dataUrl.split(",")[1],prompt=promptTxt||scanPrompt();
    function st(t){if($("sc-st"))$("sc-st").textContent=t}
    if(c.provider==="claude"){
      return fetchT("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"content-type":"application/json","x-api-key":c.key,"anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},
        body:JSON.stringify({model:c.model||"claude-sonnet-5-5",max_tokens:8000,messages:[{role:"user",content:[{type:"image",source:{type:"base64",media_type:"image/jpeg",data:b64}},{type:"text",text:prompt}]}]})},120000)
        .then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error((j.error&&j.error.message)||("HTTP "+r.status));return (j.content||[]).map(function(x){return x.text||""}).join("")})});
    }
    function call(model){
      return fetchT("https://generativelanguage.googleapis.com/v1beta/models/"+model+":generateContent",{method:"POST",headers:{"content-type":"application/json","x-goog-api-key":c.key},
        body:JSON.stringify({contents:[{role:"user",parts:[{text:prompt},{inline_data:{mime_type:"image/jpeg",data:b64}}]}],generationConfig:{temperature:0,responseMimeType:"application/json"}})},90000)
        .then(function(r){return r.json().catch(function(){return {}}).then(function(j){if(!r.ok)throw new Error((j.error&&j.error.message)||("HTTP "+r.status));var p=(((j.candidates||[])[0]||{}).content||{}).parts||[];var t=p.map(function(x){return x.text||""}).join("");if(!t)throw new Error("unavailable: resposta vazia");return t})});
    }
    return aiGeminiModels(c.key).then(function(models){
      var spent=aiSpent(),M=models.filter(function(m){return spent.indexOf(m)<0});if(!M.length)M=models.slice();
      /* até 9 tentativas, a rodar pelos modelos, com esperas crescentes (≈ 1 min 30 no total) */
      var waits=[0,0,1500,2500,4000,6000,8000,10000,12000],lastErr=null,t0=Date.now();
      function next(i){
        if(i>=waits.length||!M.length)throw lastErr||new Error("Sem resposta");
        var model=M[i%M.length];
        st(i?"O serviço está ocupado — a tentar outra vez ("+(i+1)+"/"+waits.length+")…":"A ler os valores…");
        return sleep(waits[i]).then(function(){return call(model)}).catch(function(e){lastErr=e;
          if(aiDailyOut(e)){aiMarkSpent(model);M=M.filter(function(x){return x!==model});return next(i)}
          if(aiBusy(e)&&Date.now()-t0<150000)return next(i+1);throw e});
      }
      return next(0);
    });
  }).then(function(txt){
    var m=String(txt).match(/\{[\s\S]*\}/);if(!m)throw new Error("Resposta sem dados");return JSON.parse(m[0]);
  });
}
function normTank(s){
  var x=String(s||"").replace(/\s+/g,"").toUpperCase();if(!x)return null;
  var tk=TANKS.filter(function(t){return t.id.toUpperCase()===x||t.label.replace(/\s+/g,"").toUpperCase()===x})[0];if(tk)return tk.id;
  var m=x.match(/^(TEXT|TEX|TE|T)(\d+)$/);if(m&&BYID["Text"+m[2]])return "Text"+m[2];
  return null;
}
/* "Bolas" = ração 22 semi-húmida da Sparos; cada bola pesa 12,5 g */
var BOLA_G=12.5;
function bolaFood(){var L=foodsList();return L.filter(function(f){return /^22/.test(f.replace(/\s+/g,""))})[0]||"22mm Sparus"}
function normFood(s){var L=foodsList(),x=String(s||"").toLowerCase().replace(/\s+/g,"");return L.filter(function(f){return f.toLowerCase().replace(/\s+/g,"")===x})[0]||L.filter(function(f){var y=f.toLowerCase().replace(/\s+/g,"");return y.indexOf(x)>=0||x.indexOf(y)>=0})[0]||String(s||"").trim()}
function numOr(v){if(v==null||v==="")return null;var n=parseFloat(String(v).replace(",","."));return isFinite(n)?Math.round(n*100)/100:null}

function startScan(){
  if(readOnly){toast("Só leitura — não tem permissão para alterar");return}
  loadAiCfg().then(function(c){
    if(!c||!c.key){if(isAdminUser){toast("Primeiro configure o serviço de leitura");openAiSettings()}else toast("A leitura de folhas ainda não está configurada. Peça ao administrador.");return}
    function pick(cam){var inp=document.createElement("input");inp.type="file";inp.accept="image/*";if(cam)inp.setAttribute("capture","environment");inp.style.display="none";document.body.appendChild(inp);
      inp.onchange=function(){var f=inp.files&&inp.files[0];inp.remove();if(!f)return;runScan(f)};inp.click()}
    openSheet("Ler folha de registo","Fotografe a folha inteira, de frente e com boa luz",
      '<div class="scan-pick"><button class="btn" id="sc-cam"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>Tirar fotografia</button>'+
      '<button class="btn ghost" id="sc-gal"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-9 9"/></svg>Escolher da galeria</button></div>',function(){
      $("sc-cam").onclick=function(){closeSheet();pick(true)};
      $("sc-gal").onclick=function(){closeSheet();pick(false)};
    });
  });
}
function runScan(file){
  openSheet("A ler a folha…","Pode demorar uns segundos",'<div class="scan-wait"><div class="spin"></div><p id="sc-st">A preparar a fotografia…</p></div>',function(){});
  prepScan(file).then(function(url){if($("sc-st"))$("sc-st").textContent="A ler os valores…";return aiRead(url).then(function(j){return{j:j,url:url}})})
  .then(function(res){showScanReview(res.j,res.url)})
  .catch(function(e){var msg=aiErrMsg(e);
    openSheet("Leitura da folha","",'<p class="empty" style="color:var(--alert)">'+esc(msg)+'</p>'+(aiBusy(e)?'':'<p class="hint">Se o problema for a fotografia: folha inteira, de frente, com boa luz e sem sombras.</p>')+
      '<div class="scan-pick"><button class="btn" id="sc-retry">Tentar de novo com a mesma fotografia</button><button class="btn ghost" id="sc-again">Usar outra fotografia</button></div>',function(){$("sc-retry").onclick=function(){closeSheet();runScan(file)};$("sc-again").onclick=function(){closeSheet();startScan()}})});
}
function showScanReview(j,url){
  var rows={},unknown=[];
  var isD=function(x){return x&&/^\d{4}-\d{2}-\d{2}$/.test(x)};
  /* datas lidas no futuro (ano ou mês mal lido) passam para o ano certo */
  var tk0=todayKey();function fixD(x){if(!isD(x)||x<=tk0)return x;var y=+tk0.slice(0,4),c=y+x.slice(4);if(c>tk0)c=(y-1)+x.slice(4);return c}
  if(j&&j.data)j.data=fixD(j.data);(j.linhas||j.rows||[]).forEach(function(l){if(l.data)l.data=fixD(l.data)});
  (j.linhas||j.rows||[]).forEach(function(l){var id=normTank(l.tanque||l.tank);if(!id){unknown.push(l.tanque||l.tank);return}
    var key=(isD(l.data)?l.data:"")+"|"+id,r=rows[key]||{id:id,d:isD(l.data)?l.data:"",o2:null,sat:null,temp:null,al:{},dv:{}};
    ["o2","sat","temp"].forEach(function(k){var v=numOr(l[k]);if(v!=null)r[k]=v});
    (l.alimento||l.food||[]).forEach(function(a){var nb=numOr(a.bolas),g=nb!=null?Math.round(nb*BOLA_G*10)/10:numOr(a.g),n=nb!=null?bolaFood():normFood(a.nome||a.name);if(nb!=null&&g){r.bolas=r.bolas||{};r.bolas[n]=(r.bolas[n]||0)+nb}if(n&&g)r.al[n]=(r.al[n]||0)+g});
    function addO(k,x){x=String(x||"").trim();if(!x||/^null$/i.test(x))return;r[k]=r[k]?(r[k].indexOf(x)<0?r[k]+"; "+x:r[k]):x}
    /* segurança: quantidades de ração que vieram nas observações voltam para a alimentação */
    function rescue(x){var keep=[];String(x||"").split(/\s*(?:;|\+|,(?!\d)|\be\b)\s*/).forEach(function(part){var q=part.trim();if(!q)return;
      var m=q.match(/(\d+(?:[.,]\d+)?)\s*(g|gr|gramas|kg|bolas?|bol\.?|b)?\b/i);var nm=q.replace(/(\d+(?:[.,]\d+)?)\s*(g|gr|gramas|kg|bolas?|bol\.?)?\b/ig,"").replace(/[()]/g," ").trim();
      if(m){var v=parseFloat(m[1].replace(",",".")),u=(m[2]||"").toLowerCase(),f=nm?normFood(nm):"";if(/^b/.test(u)){f=bolaFood();v=Math.round(v*BOLA_G*10)/10}else if(u==="kg")v=v*1000;
        if(f&&foodsList().indexOf(f)>=0&&v>0){r.al[f]=(r.al[f]||0)+v;return}}
      keep.push(q)});return keep.join("; ")}
    addO("obsA",rescue(l.obs_alimento||l.obsAlimento));addO("obsR",rescue(l.obs));
    (l.duvida||l.doubt||[]).forEach(function(k){r.dv[k]=1});rows[key]=r});
  var ids=Object.keys(rows).sort(function(a,b){var x=rows[a],y=rows[b];return (x.d<y.d?-1:x.d>y.d?1:0)||byGroup(BYID[x.id],BYID[y.id])});
  var multi=ids.some(function(k){return rows[k].d});
  var sheetDate=j.data&&/^\d{4}-\d{2}-\d{2}$/.test(j.data)?j.data:null,day=dDate||todayKey();
  if(!ids.length){openSheet("Leitura da folha","",'<p class="empty">Não foi possível encontrar valores de tanques nesta fotografia.</p><button class="btn wide" id="sc-again">Tirar outra fotografia</button>',function(){$("sc-again").onclick=function(){closeSheet();startScan()}});return}
  function v(x){return x==null?"":String(x).replace(".",",")}
  var body='<details class="sc-photo"><summary>Ver fotografia lida</summary><img src="'+url+'" alt=""></details>'+
    (multi?'<div class="ewarn">Folha com vários dias: cada linha vai para o seu dia.</div>':'')+(!multi&&sheetDate&&sheetDate!==day?'<div class="ewarn">A folha parece ser de <b>'+longDay(sheetDate)+'</b>. <label class="check" style="margin-top:6px"><input type="checkbox" id="sc-usedate" checked> Guardar nesse dia (e não em '+longDay(day)+')</label></div>':'')+
    (!multi?'<div class="sc-dest" id="sc-dest"></div>':'')+
    '<p class="hint">Confira os valores lidos. Os que a leitura achou duvidosos estão a amarelo. Corrija o que for preciso e toque em <b>Passar para a app</b>.</p>'+
    '<div class="sc-head"><span>Tanque</span><span>O₂</span><span>Sat. %</span><span>Temp.</span><span>Alimento (g)</span></div>'+'<p class="hint" style="margin:2px 0 6px">"Bolas" = '+esc(bolaFood())+' · 1 bola = 12,5 g (já convertido).</p>'+
    ids.map(function(key){var r=rows[key],id=r.id,fk=Object.keys(r.al);
      function inp(k,val){return '<input class="oxy-in'+(r.dv[k]?' doubt':'')+'" data-k="'+k+'" inputmode="decimal" value="'+v(val)+'">'}
      return '<div class="sc-row" data-ot="'+id+'" data-day="'+r.d+'"><b>'+esc(BYID[id].label)+(r.d?'<small class="sc-d">'+r.d.slice(8,10)+'/'+r.d.slice(5,7)+'</small>':'')+'</b>'+inp("o2",r.o2)+inp("sat",r.sat)+inp("temp",r.temp)+
        '<div class="sc-al">'+(fk.length?fk.map(function(f){return '<div class="sc-ali"><span title="'+esc(f)+'">'+esc(f)+(r.bolas&&r.bolas[f]?' <em class="sc-bolas">'+String(r.bolas[f]).replace(".",",")+(r.bolas[f]===1?' bola':' bolas')+'</em>':'')+'</span><input class="oxy-in'+(r.dv.alimento||r.dv.g?' doubt':'')+'" data-f="'+esc(f)+'" inputmode="numeric" value="'+v(r.al[f])+'"></div>'}).join(""):'<span class="muted">—</span>')+'</div>'+
        '<div class="sc-obs"><label><span>Obs. alimentação</span><input data-o="al" maxlength="200" placeholder="—" value="'+esc(r.obsA||"")+'"></label><label><span>Obs. parâmetros</span><input data-o="r" maxlength="200" placeholder="—" value="'+esc(r.obsR||"")+'"></label></div></div>'}).join("")+
    (unknown.length?'<p class="hint" style="color:var(--maint)">Não reconheci estes tanques: '+esc(unknown.join(", "))+'. Não serão gravados.</p>':'')+
    '<div class="row esave"><button class="btn" id="sc-ok" style="flex:1">Passar para a app</button><button class="btn ghost" id="sc-again">Outra fotografia</button></div>';
  openSheet("Valores lidos da folha",ids.length+(ids.length===1?" linha lida":" linhas lidas"),body,function(m){
    $("sc-again").onclick=function(){closeSheet();startScan()};
    function destTxt(){var el=$("sc-dest");if(!el)return;var dk=$("sc-usedate")&&$("sc-usedate").checked?sheetDate:day;el.innerHTML='Vai ficar gravado em <b>'+fullDay(dk)+'</b>'}
    destTxt();if($("sc-usedate"))$("sc-usedate").onchange=destTxt;
    $("sc-ok").onclick=function(){
      var day2=$("sc-usedate")&&$("sc-usedate").checked?sheetDate:day,U={},t=Date.now(),by=me?me.name:"",nO=0,nA=0;
      m.querySelectorAll(".sc-row").forEach(function(row){var id=row.dataset.ot,dk=row.dataset.day||day2,upd=U[dk]||(U[dk]={d:dk,_mod:t,r:{},al:{}}),rec={},any=false;
        row.querySelectorAll("[data-k]").forEach(function(el){var x=readNum(el);rec[el.dataset.k]=x;if(x!=null)any=true});
        var oR=(row.querySelector('[data-o="r"]').value||"").trim(),oA=(row.querySelector('[data-o="al"]').value||"").trim();
        /* só grava os campos lidos: uma folha só de alimentação não apaga os parâmetros já registados (e vice-versa) */
        if(any||oR){var rr={sp:peek(id).species||"",t:t,by:by+" (folha)"};["o2","sat","temp"].forEach(function(k){if(rec[k]!=null)rr[k]=rec[k]});if(oR)rr.obs=oR;upd.r[id]=rr;if(any)nO++}
        var items={},anyA=false;row.querySelectorAll("[data-f]").forEach(function(el){var g=readNum(el);if(g!=null&&g>0){items[el.dataset.f]=Math.round(g*10)/10;anyA=true}});
        if(anyA||oA){upd.al[id]={t:t,by:by+" (folha)"};if(anyA)upd.al[id].items=items;if(oA)upd.al[id].obs=oA;}if(anyA){nA++;Object.keys(items).forEach(function(f){setLastFood(id,f)})}
      });
      var nOb=0;Object.keys(U).forEach(function(dk){nOb+=Object.keys(U[dk].r).length+Object.keys(U[dk].al).length});
      if(!nO&&!nA&&!nOb){toast("Não há valores para gravar");return}
      var B=FB.writeBatch(FB.db),days=Object.keys(U).sort();days.forEach(function(dk){var u=U[dk];if(!Object.keys(u.r).length)delete u.r;if(!Object.keys(u.al).length)delete u.al;B.set(FB.doc(FB.db,"diario/"+dk),u,{merge:true})});try{days.forEach(function(dk){fichaLive(dk,U[dk].r,U[dk].al)})}catch(e){}
      setSave("saving","A guardar…");
      B.commit().then(function(){idleSave();closeSheet();toast("Folha gravada em "+days.map(function(dk){return dk.slice(8,10)+"/"+dk.slice(5,7)+"/"+dk.slice(0,4)}).join(", ")+": "+nO+" de oxigénio, "+nA+" de alimentação");var last=days[days.length-1];if(dOpen&&dDate!==last)openDiary(last)})
        .catch(function(e){idleSave();toast("Não foi possível guardar: "+(e&&e.code||e))});
    };
  });
}

/* ================= Login, registo e aprovação ================= */
var LOGO='<div class="logo"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg></div>';
var EYE='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
var EYE_OFF='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.6 5.1A10.7 10.7 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-2.4 3.3M6.6 6.6C3.8 8.3 2 12 2 12s3.5 7 10 7c1.9 0 3.5-.5 4.9-1.3"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="M3 3l18 18"/></svg>';
var ROLE_L={pending:"A aguardar",viewer:"Só leitura",editor:"Editor",admin:"Administrador"};
var meUnsub=null,pendUnsub=null,pendingCount=0,authUser=null,entered=false,regName="";
function authShell(inner){root.innerHTML='<div class="auth"><div class="auth-card"><div class="auth-logo"><img src="icon-192.png" alt="MyWorkGuru" width="96" height="96"></div>'+inner+'</div></div><div class="toast" id="toast"></div>'}
function showAuthMsg(m){authShell('<p class="auth-p">'+esc(m)+'</p><button class="btn ghost wide" id="a-out">Terminar sessão</button>');$("a-out").onclick=doSignOut}
function authErr(e){var c=(e&&e.code)||"";return({
  "auth/invalid-credential":"Email ou palavra-passe errados.","auth/wrong-password":"Email ou palavra-passe errados.","auth/user-not-found":"Não existe conta com esse email.",
  "auth/email-already-in-use":"Já existe uma conta com esse email. Use “Entrar”.","auth/weak-password":"A palavra-passe tem de ter pelo menos 6 caracteres.",
  "auth/invalid-email":"O email não é válido.","auth/too-many-requests":"Demasiadas tentativas. Espere um pouco e tente outra vez.",
  "auth/network-request-failed":"Sem ligação à internet.","auth/missing-password":"Escreva a palavra-passe."
})[c]||("Erro: "+(c||e))}
function viewAuth(mode){
  mode=mode||"login";var reg=mode==="register",reset=mode==="reset";
  authShell('<h1 class="auth-h">'+(reg?'Criar conta':reset?'Recuperar palavra-passe':'Entrar')+'</h1>'+
    (reg?'<p class="auth-p">Depois de criar a conta, o administrador tem de aprovar o seu acesso.</p>':'')+
    (reset?'<p class="auth-p">Enviamos-lhe um email com um link para escolher uma nova palavra-passe.</p>':'')+
    '<form id="a-form" novalidate>'+
    (reg?'<div class="field"><label class="lbl" for="a-name">Nome</label><input id="a-name" autocomplete="name" maxlength="40" required></div>':'')+
    '<div class="field"><label class="lbl" for="a-email">Email</label><input id="a-email" type="email" autocomplete="email" inputmode="email" required></div>'+
    (reset?'':'<div class="field"><label class="lbl" for="a-pass">Palavra-passe'+(reg?' <span class="lbl-note">(mínimo 6 caracteres)</span>':'')+'</label><div class="pwwrap"><input id="a-pass" type="password" autocomplete="'+(reg?'new-password':'current-password')+'" minlength="6" required><button type="button" class="pweye" id="a-eye" aria-label="Mostrar palavra-passe" title="Mostrar palavra-passe">'+EYE+'</button></div></div>')+
    '<p class="auth-err" id="a-err"></p>'+
    '<button class="btn wide" id="a-go" type="submit">'+(reg?'Criar conta':reset?'Enviar email':'Entrar')+'</button></form>'+
    '<div class="auth-links">'+(mode!=="login"?'<button class="linkbtn" data-m="login">Já tenho conta — entrar</button>':'<button class="linkbtn" data-m="register">Criar conta nova</button><button class="linkbtn" data-m="reset">Esqueci-me da palavra-passe</button>')+'</div>');
  document.querySelectorAll("[data-m]").forEach(function(b){b.onclick=function(){viewAuth(b.dataset.m)}});
  var eye=$("a-eye");if(eye)eye.onclick=function(){var i=$("a-pass"),show=i.type==="password";i.type=show?"text":"password";eye.innerHTML=show?EYE_OFF:EYE;eye.setAttribute("aria-label",show?"Esconder palavra-passe":"Mostrar palavra-passe");eye.title=eye.getAttribute("aria-label");eye.classList.toggle("on",show);i.focus()};
  $("a-form").onsubmit=function(e){
    e.preventDefault();var err=$("a-err"),go=$("a-go"),email=$("a-email").value.trim();err.textContent="";
    if(reg&&!$("a-name").value.trim()){err.textContent="Escreva o seu nome.";return}
    go.disabled=true;
    var p;
    if(reset)p=FB.sendPasswordResetEmail(FB.auth,email).then(function(){err.className="auth-ok";err.textContent="Email enviado. Veja a caixa de entrada (e o spam)."});
    else if(reg){regName=$("a-name").value.trim();p=FB.createUserWithEmailAndPassword(FB.auth,email,$("a-pass").value).then(function(c){var nm=$("a-name").value.trim();return FB.updateProfile(c.user,{displayName:nm}).then(function(){return ensureProfile(c.user,nm)}).then(function(d){if(d&&d.name!==nm)return FB.updateDoc(FB.doc(FB.db,"users/"+c.user.uid),{name:nm})})})}
    else p=FB.signInWithEmailAndPassword(FB.auth,email,$("a-pass").value);
    p.catch(function(e2){err.className="auth-err";err.textContent=authErr(e2)}).then(function(){go.disabled=false});
  };
}
function ensureProfile(user,name){
  var ref=FB.doc(FB.db,"users/"+user.uid);
  return FB.getDoc(ref).then(function(s){if(s.exists())return s.data();var d={name:name||regName||user.displayName||(user.email||"").split("@")[0],email:user.email||"",role:"pending",createdAt:Date.now()};return FB.setDoc(ref,d).then(function(){return d})});
}
var ME_KEY="mwg_me_";
function enterApp(){
  readOnly=me.role==="viewer";document.body.classList.toggle("ro",readOnly);
  if(!entered){entered=true;if(!$("view"))authShell('<p class="auth-p">A carregar dados…</p>');startData();if(isAdminUser&&!pendUnsub)watchPending()}
  else if($("view")){render()}
}
function onAuth(user){
  authUser=user;if(meUnsub){meUnsub();meUnsub=null}if(pendUnsub){pendUnsub();pendUnsub=null}
  if(!user){me=null;isAdminUser=false;entered=false;stopData();document.body.classList.remove("ro");viewAuth("login");return}
  // Arranque rápido: se este telemóvel já conhece o acesso desta conta, mostra logo os dados guardados
  // e confirma as permissões em segundo plano (quem manda continua a ser o Firebase).
  var cached=lsGet(ME_KEY+user.uid);
  if(cached&&cached.role&&cached.role!=="pending"){me=cached;isAdminUser=!!cached.admin;enterApp()}
  else authShell('<p class="auth-p">A entrar…</p>');
  Promise.all([ensureProfile(user),FB.getDoc(FB.doc(FB.db,"config/admin"))]).then(function(r){
    var a=r[1];
    if(!a.exists()){entered=false;stopData();lsSet(ME_KEY+user.uid,null);viewClaim();return}
    isAdminUser=a.data().uid===user.uid;
    meUnsub=FB.onSnapshot(FB.doc(FB.db,"users/"+user.uid),function(s){
      if(!s.exists()){entered=false;stopData();lsSet(ME_KEY+user.uid,null);showAuthMsg("O seu pedido de acesso foi recusado ou o acesso foi removido.");return}
      var d=s.data(),prevRole=me&&me.role;
      me={uid:user.uid,name:d.name||user.displayName||"",email:d.email,role:isAdminUser?"admin":d.role,admin:isAdminUser};
      lsSet(ME_KEY+user.uid,me);
      if(me.role==="pending"){entered=false;stopData();viewWaiting();return}
      if(entered&&prevRole===me.role){if(isAdminUser&&!pendUnsub)watchPending();var ub=document.querySelector("#userBtn .unm");if(ub)ub.textContent=me.name+(readOnly?" · só leitura":"");return}
      enterApp();
    },function(e){if(!entered)showAuthMsg("Erro ao ler o seu perfil: "+(e&&e.code||e))});
  }).catch(function(e){if(!entered)showAuthMsg("Erro ao entrar: "+(e&&e.code||e))});
}
function viewWaiting(){
  authShell('<h1 class="auth-h">A aguardar aprovação</h1><p class="auth-p">Olá <b>'+esc(me.name)+'</b>. O seu pedido foi enviado ao administrador. Assim que for aprovado, a app abre automaticamente aqui.</p><p class="auth-p small">'+esc(me.email||"")+'</p><button class="btn ghost wide" id="a-out">Terminar sessão</button>');
  $("a-out").onclick=doSignOut;
}
function viewClaim(){
  authShell('<h1 class="auth-h">Configuração inicial</h1><p class="auth-p">Ainda não existe administrador. A primeira conta a confirmar fica como <b>administrador</b> e passa a aprovar o acesso dos colegas.</p><p class="auth-err" id="a-err"></p><button class="btn wide" id="a-claim">Sou o responsável — tornar-me administrador</button><button class="btn ghost wide" id="a-out" style="margin-top:8px">Terminar sessão</button>');
  $("a-out").onclick=doSignOut;
  $("a-claim").onclick=function(){var b=$("a-claim");b.disabled=true;
    FB.setDoc(FB.doc(FB.db,"config/admin"),{uid:authUser.uid,at:Date.now()}).then(function(){return FB.updateDoc(FB.doc(FB.db,"users/"+authUser.uid),{role:"admin"})}).then(function(){onAuth(authUser)})
    .catch(function(e){b.disabled=false;$("a-err").textContent="Não foi possível: "+(e&&e.code||e)+(e&&e.code==="permission-denied"?" — já existe administrador ou as regras de segurança ainda não foram publicadas.":"")})};
}
function doSignOut(){if(dirty)saveDraft(true);if(authUser)lsSet(ME_KEY+authUser.uid,null);if(syncTimer){clearTimeout(syncTimer);syncNow()}FB.signOut(FB.auth)}
function watchPending(){
  pendUnsub=FB.onSnapshot(FB.query(FB.collection(FB.db,"users"),FB.where("role","==","pending")),function(s){pendingCount=s.size;updateTeamBadge();var t=$("teamlist");if(t)renderTeam()},function(){});
}
function updateTeamBadge(){document.querySelectorAll("[data-nt]").forEach(function(b){b.textContent=pendingCount;b.style.display=pendingCount?"":"none"})}
function openAccount(){
  openSheet(esc(me.name),esc(me.email||"")+' · '+ROLE_L[me.role],
    (isAdminUser?'<button class="btn wide" id="ac-team" style="margin-bottom:8px">Equipa e pedidos de acesso'+(pendingCount?' ('+pendingCount+')':'')+'</button>':'')+
    (isAdminUser?'<button class="btn ghost wide" id="ac-ai" style="margin-bottom:8px">📷 Leitura de folhas (IA)</button>':'')+
    (readOnly?'<p class="hint">Tem acesso só de leitura. Para alterar dados, peça ao administrador para o tornar editor.</p>':'')+
    '<button class="btn ghost wide" id="ac-out">Terminar sessão</button>',function(){
    if($("ac-team"))$("ac-team").onclick=openTeam;if($("ac-ai"))$("ac-ai").onclick=openAiSettings;$("ac-out").onclick=function(){closeSheet();doSignOut()};
  });
}
var teamUsers=[];
function openTeam(){
  openSheet("Equipa","Aprove pedidos e defina quem pode editar",'<div id="teamlist"><p class="hint">A carregar…</p></div>',function(){renderTeam()});
}
function renderTeam(){
  FB.getDocs(FB.collection(FB.db,"users")).then(function(s){
    var L=[];s.forEach(function(d){var x=d.data();x.uid=d.id;L.push(x)});
    var order={pending:0,admin:1,editor:2,viewer:3};L.sort(function(a,b){return(order[a.role]-order[b.role])||String(a.name).localeCompare(String(b.name),"pt")});
    var el=$("teamlist");if(!el)return;
    el.innerHTML=L.map(function(u){var self=u.uid===me.uid;
      return '<div class="tm-u'+(u.role==="pending"?' pend':'')+'"><div class="tm-i"><b>'+esc(u.name||"(sem nome)")+(self?' (você)':'')+'</b><span>'+esc(u.email||"")+'</span><span class="tm-r r-'+u.role+'">'+ROLE_L[u.role]+'</span>'+(u.role!=="pending"&&u.email?'<label class="check tm-al"><input type="checkbox" data-al="'+u.uid+'"'+(u.alerts?' checked':'')+'> Recebe alertas por email (stock baixo)</label>':'')+'</div>'+
        (self?'':(u.role==="pending"
          ?'<div class="tm-a"><button class="btn sm" data-r="editor" data-u="'+u.uid+'">Aprovar editor</button><button class="btn ghost sm" data-r="viewer" data-u="'+u.uid+'">Só leitura</button><button class="btn ghost sm" data-del="'+u.uid+'">Recusar</button></div>'
          :'<div class="tm-a"><button class="btn ghost sm" data-r="'+(u.role==="editor"?'viewer':'editor')+'" data-u="'+u.uid+'">'+(u.role==="editor"?'Passar a só leitura':'Passar a editor')+'</button><button class="btn ghost sm" data-del="'+u.uid+'">Remover</button></div>'))+'</div>'}).join("")||'<p class="hint">Ainda não há utilizadores.</p>';
    el.querySelectorAll("[data-r]").forEach(function(b){b.onclick=function(){b.disabled=true;FB.updateDoc(FB.doc(FB.db,"users/"+b.dataset.u),{role:b.dataset.r}).then(function(){toast("Acesso atualizado");renderTeam()}).catch(function(e){b.disabled=false;toast("Erro: "+(e&&e.code||e))})}});
    el.querySelectorAll("[data-al]").forEach(function(c){c.onchange=function(){c.disabled=true;FB.updateDoc(FB.doc(FB.db,"users/"+c.dataset.al),{alerts:c.checked}).then(function(){c.disabled=false;toast(c.checked?"Vai receber os alertas por email":"Deixa de receber alertas")}).catch(function(e){c.disabled=false;c.checked=!c.checked;toast("Erro: "+(e&&e.code||e))})}});
    el.querySelectorAll("[data-del]").forEach(function(b){b.onclick=function(){if(!b.dataset.c){b.dataset.c=1;b.textContent="Confirmar";b.className="btn danger sm";return}FB.deleteDoc(FB.doc(FB.db,"users/"+b.dataset.del)).then(function(){toast("Acesso removido");renderTeam()}).catch(function(e){toast("Erro: "+(e&&e.code||e))})}});
  }).catch(function(e){var el=$("teamlist");if(el)el.innerHTML='<p class="auth-err">Erro: '+esc(e&&e.code||e)+'</p>'});
}
/* importação única dos dados da versão anterior */
var seedData=null;
function checkSeed(){
  if(!isAdminUser||Object.keys(state.tanks).length)return;
  fetch("seed.json",{cache:"no-store"}).then(function(r){return r.ok?r.json():null}).then(function(d){if(d&&d.tanks&&Object.keys(d.tanks).length&&!Object.keys(state.tanks).length){seedData=d;scheduleRender(true)}}).catch(function(){});
}
function seedBanner(){
  if(!seedData||!isAdminUser||Object.keys(state.tanks).length)return"";
  return '<div class="seedbar"><div><b>Importar dados da versão anterior</b><span>'+Object.keys(seedData.tanks).length+' tanques com registos (limpezas, estados, histórico) e a lista de produtos.</span></div><button class="btn" id="seed-go">Importar</button></div>';
}
function bindSeed(){var b=$("seed-go");if(!b)return;b.onclick=function(){
  var d=seedData;state.tanks=d.tanks||{};state.products=d.products||null;state.feeds=d.feeds||[];state.feedMoves=(d.feedMoves||[]).map(function(m){m.id=m.id||newId("m");return m});state.transfers=d.transfers||[];
  seedData=null;persist("Dados importados");renderView();
}}

/* ================= Aviso de nova versão (verifica no GitHub, não gasta leituras do Firebase) ================= */
var lastVerCheck=0,newVer=null;
function checkVersion(){
  if(APP_VERSION==="dev"||newVer||Date.now()-lastVerCheck<60000)return;lastVerCheck=Date.now();
  fetch("version.json?t="+Date.now(),{cache:"no-store"}).then(function(r){return r.ok?r.json():null}).then(function(j){
    if(j&&j.version&&j.version!==APP_VERSION){newVer=j.version;showUpdateBar()}
  }).catch(function(){});
}
function showUpdateBar(){
  if($("updbar"))return;var b=document.createElement("button");b.id="updbar";b.className="updbar";
  b.innerHTML='<b>Nova versão disponível</b><span>Tocar para atualizar</span>';
  b.onclick=function(){b.disabled=true;b.querySelector("span").textContent="A atualizar…";
    if(dirty)saveDraft(true);if(syncTimer){clearTimeout(syncTimer);syncNow()}
    setTimeout(function(){location.replace(location.pathname+"?v="+newVer+location.hash)},pendingWrites>0?1200:150)};
  document.body.appendChild(b);
}
setTimeout(checkVersion,8000);setInterval(checkVersion,10*60000);
document.addEventListener("visibilitychange",function(){if(!document.hidden)checkVersion()});

/* ================= Arranque ================= */
applyTheme();
if(window.matchMedia)try{matchMedia("(prefers-color-scheme: dark)").addEventListener("change",function(){if(!ui.theme)applyTheme()})}catch(e){}
(function(){var h=(location.hash||"").replace("#","");
  if(BYID[h]){ui.tab="mapa";selected=h}else if(tabFromHash(h))ui.tab=tabFromHash(h);else ui.tab="mapa"; /* sem link direto, a app abre sempre no Mapa */
  if(ui.tab==="limpezas"||ui.tab==="tratamentos")ui.tab="lt";
  if(!TABS.some(function(t){return t.k===ui.tab}))ui.tab="mapa";
  if(ui.tab!=="mapa")setHash(tabHash(ui.tab));
})();
FB.auth.languageCode="pt";
FB.onAuthStateChanged(FB.auth,onAuth);
var rt;window.addEventListener("resize",function(){clearTimeout(rt);rt=setTimeout(function(){if($("mapwrap"))fit()},150)});
window.addEventListener("hashchange",function(){var h=(location.hash||"").replace("#","");if(h==="registos"){if(ui.tab!=="mapa")setTab("mapa");openDiary(todayKey());return}if(BYID[h]&&h!==selected)select(h);else if(tabFromHash(h)&&ui.tab!==tabFromHash(h))setTab(tabFromHash(h))});
window.addEventListener("keydown",function(e){if(e.key==="Escape"&&selected&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName))closePanel()});
window.addEventListener("beforeunload",function(){if(dirty)saveDraft(true);if(syncTimer){clearTimeout(syncTimer);syncNow()}});
setInterval(tick,1000);
setInterval(function(){var w=weekStart(Date.now());if(w!==curWeek){curWeek=w;renderView()}else if(ui.tab==="lt"){var ws=document.querySelector(".week .ws");if(ws)ws.textContent="Faltam "+timeLeft()+" · recomeça na segunda às 00:00"}},60000);
document.addEventListener("visibilitychange",function(){if(!document.hidden){var w=weekStart(Date.now());if(w!==curWeek){curWeek=w;renderView()}tick()}});
setTimeout(tick,50);
