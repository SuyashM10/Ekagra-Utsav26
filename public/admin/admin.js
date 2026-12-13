/* EKAGRA UTSAV’26 - scoring site (/admin).
   Scores tab: pick an event (Batch Money Collection, Overall awards, Cheering, or a day, then its event) and its scoring card loads (rules.js: placings, special mentions, jackpot, marathon, direct points),
   plus optional live scores (teams, rounds, marks) for the LIVE tab. Save writes to /api/admin; the public site shows it within ~10 s.
   Adjust scores (button in the top bar): manual +/- points for any team, tied to an event or general; they count at once.
   Superpowers tab: who holds each power, and Enigma on/off. Notices tab: the notice board on the main site's schedule page.
   Needs data.js, core.js (EK), rules.js (RULES) and scoring.js (EKS) loaded first. */
(()=>{
const $=s=>document.querySelector(s),esc=EK.esc,TN=TEAMS.filter(t=>!t.with).map(t=>t.n);   // teams scored on their own (with:"…" in data.js = marks entered under that team)
const clone=o=>JSON.parse(JSON.stringify(o));
const nm=e=>EK.nice(e.n);
const dlabel=d=>new Date(d+"T00:00:00").toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short"});
const dlong=d=>new Date(d+"T00:00:00").toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long"});
const tlabel=t=>new Date(t).toLocaleString("en-IN",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"});
const store={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}};
const kind=id=>id[0];   // e = event in data.js, x = points entry made here, a = award card from rules.js
const isX=id=>kind(id)==="x",isA=id=>kind(id)==="a";
const sgn=v=>(v>0?"+":"")+EK.fmt(v);
const today=()=>new Date().toLocaleDateString("en-CA");
const DAYS=[...new Set(EK.order.map(e=>e.d))];   // festival days that have events, in order
const dparts=d=>{const x=new Date(d+"T00:00:00"),f=o=>x.toLocaleDateString("en-IN",o);return{wd:f({weekday:"short"}).toUpperCase(),day:f({day:"numeric"}),mon:f({month:"short"}).toUpperCase(),long:f({weekday:"long"}),full:f({day:"numeric",month:"long"}),dm:f({day:"numeric",month:"short"})}};
/* fixed points entries, typed by hand: Batch Money Collection (no date) and Cheering (one per festival day).
   Entries saved earlier with "+ New points entry" are recognised by name (and date) and keep their own id. */
const SLOTS=[{id:"xbmcelysium",g:"bmc",name:"Batch Money Collection ~ Elysium’26",m:/elysium/i,date:""},
 {id:"xbmcekagra",g:"bmc",name:"Batch Money Collection ~ Ekagra’26",m:/ekagra/i,date:""},
 ...DAYS.map(d=>({id:"xcheer"+d.replace(/-/g,""),g:"cheer",name:"Cheering ("+dparts(d).dm+")",date:d}))];
const SLOTID=new Set(SLOTS.map(x=>x.id));
const SLHINT={bmc:"No date or time. Type each team’s points: they count in the standings as soon as they are saved.",cheer:"Cheering points for this day, typed by hand. They count in the standings as soon as they are saved."};
function slotMap(){   // slot → id it is saved under; id → slot; saved entries that are not a slot
 const of={},back={},taken=new Set(),xs=Object.keys(S.ev).filter(k=>isX(k)&&!SLOTID.has(k));
 const fits=(sl,r)=>{const n=r.name||"";return sl.g==="bmc"?/batch\s*money/i.test(n)&&sl.m.test(n):/^cheer/i.test(n)&&r.date===sl.date};
 SLOTS.forEach(sl=>{const k=S.ev[sl.id]?sl.id:xs.find(o=>!taken.has(o)&&fits(sl,S.ev[o]))||sl.id;taken.add(k);of[sl.id]=k;back[k]=sl});
 return{of,back,other:xs.filter(k=>!taken.has(k))};
}
const slotOf=id=>slotMap().back[id];
const teamOpts=(v,blank)=>`<option value="">${blank||"—"}</option>`+TN.map(n=>`<option value="${esc(n)}" ${v===n?"selected":""}>${esc(n)}</option>`).join("");
const meta=(id,rec)=>{
 const e=EK.byId[id];if(e)return{name:nm(e),cat:EK.cat(e),d:e.d,t:e.t,c:e.c};
 const a=RULES.awardById[id];if(a)return{name:a.name,cat:CATS[a.c].n+" · Overall awards",d:"",t:"",c:a.c};
 const sl=slotOf(id);if(sl)return sl.g==="bmc"?{name:sl.name,cat:"Batch Money Collection",d:"",t:"",c:4}:{name:sl.name,title:"Cheering",cat:dlong(sl.date),d:"",t:"",c:4};
 rec=rec||S.ev[id]||{};return{name:rec.name||"Points entry",cat:"Other points (not on the schedule)",d:rec.date||"",t:"",c:4};
};
const freshCard=id=>clone(isX(id)?RULES.directCard():isA(id)?RULES.awardById[id].card:RULES.cardFor(EK.byId[id]));
function blank(id){
 const r={st:"up",venue:"",time:"",teams:TN.map(n=>({n,time:""})),rounds:[{name:"Round 1",time:"",live:false,who:null,sc:{}}],manual:false,place:{},bonus:[]};
 if(isX(id))Object.assign(r,{st:"done",teams:[],rounds:[]});
 {const sl=slotOf(id);if(sl)Object.assign(r,{custom:true,name:sl.name,date:sl.date})}
 if(isA(id)){const a=RULES.awardById[id];Object.assign(r,{st:"done",award:true,name:a.name,cat:a.c,teams:[],rounds:[]})}
 return r;
}
/* fills in the event's current card and the selections it needs; moves records saved before cards to the card format */
function prepare(id,r){
 const old=r.card?JSON.stringify(r.card):null,c=freshCard(id);r.card=c;
 const D=EKS.divsOf(c),len=c.mode==="place"||c.mode==="marathon"?c.pts.length:0;
 r.res=r.res||{};D.forEach(d=>{const a=Array.isArray(r.res[d])?r.res[d]:[];r.res[d]=Array.from({length:len},(_,i)=>a[i]||"")});
 r.aw=r.aw||{};r.jp=r.jp||{};D.forEach(d=>{const j=r.jp[d]||{};r.jp[d]={t:Array.isArray(j.t)?j.t:[],dd:j.dd||"",ff:j.ff||""}});
 r.dp=r.dp||{};r.mx=r.mx||{b30:"",att:{}};r.mx.att=r.mx.att||{};
 let changed=old!==null&&old!==JSON.stringify(c);
 if(old===null&&(r.at||r.rev)){   // saved before scoring cards existed: carry the result over
  const lg=EKS.computeEvent(Object.assign({},r,{card:undefined}),S.cfg);
  if(c.mode==="direct"){lg.lines.forEach(l=>{if(l.kind==="direct")r.dp[l.n]=(r.dp[l.n]||0)+l.pts});if(r.pm==="marks")r.rounds=isX(id)?[]:[{name:"Round 1",time:"",live:false,who:null,sc:{}}]}
  else if(c.mode==="place"&&D.length===1)lg.rows.filter(x=>x.rank).forEach(x=>{if(x.rank<=len&&!r.res[""][x.rank-1])r.res[""][x.rank-1]=x.n});
  r.pm="";changed=true;
 }
 if(isX(id))r.teams=r.teams||[];
 return changed;
}

let KEY="",S={ev:{},cfg:{},adj:[],notes:[],mt:[]},cur=null,dirty=false,saving=false,clearArm=0,conflictRec=undefined,cfgDraft=null,tab="scores",liveOpen=false,adjDel="";

/* ---------- talking to the API ---------- */
async function api(method,body){
 const r=await fetch("/api/admin",{method,cache:"no-store",headers:Object.assign({"x-admin-key":KEY},body?{"Content-Type":"application/json"}:{}),body:body?JSON.stringify(body):undefined});
 let j={};try{j=await r.json()}catch(e){}
 if(r.status===401){logout("Wrong passcode. Please enter it again.");const e=new Error("Wrong passcode");e.silent=1;throw e}
 if(!r.ok&&r.status!==409)throw new Error(j.error||("The server answered "+r.status+". Try again."));
 j.status=r.status;return j;
}
async function refresh(){const j=await api("GET");S={ev:j.ev||{},cfg:j.cfg||{},adj:j.adj||[],notes:j.notes||[],mt:j.mt||[]}}
function toast(msg,bad){const t=$("#toast");t.textContent=msg;t.className="on"+(bad?" bad":"");clearTimeout(toast.t);toast.t=setTimeout(()=>t.className="",bad?6000:3500)}

/* ---------- login ---------- */
$("#lf").onsubmit=async e=>{e.preventDefault();KEY=$("#pw").value.trim();$("#le").textContent="Checking…";
 try{await api("POST",{action:"check"});store.set("ek-admin-key",$("#rem").checked?KEY:null);$("#le").textContent="";start()}
 catch(err){if(!err.silent)$("#le").textContent=err.message}};
function logout(msg){KEY="";store.set("ek-admin-key",null);$("#app").hidden=true;$("#bar").hidden=true;$("#out").hidden=true;$("#adjcta").hidden=true;$("#login").hidden=false;$("#pw").value="";$("#le").textContent=msg||""}
$("#out").onclick=()=>{if(dirty&&!confirm("You have unsaved changes. Log out anyway?"))return;dirty=false;logout("")};
async function start(){
 $("#login").hidden=true;$("#app").hidden=false;$("#out").hidden=false;$("#adjcta").hidden=false;
 try{await refresh()}catch(e){if(!e.silent)toast(e.message,1);return}
 openEvent(defaultEvent());showTab("scores");
}
{const k=store.get("ek-admin-key");if(k){KEY=k;$("#le").textContent="Opening…";api("POST",{action:"check"}).then(()=>{$("#le").textContent="";start()}).catch(e=>{if(!e.silent)$("#le").textContent=e.message})}}

/* ---------- tabs (Adjust scores opens from the top-bar button) ---------- */
document.querySelector(".tabs").onclick=e=>{const b=e.target.closest("[data-tab]");if(b)showTab(b.dataset.tab)};
$("#adjcta").onclick=()=>showTab("adjust");
function showTab(t){tab=t;document.querySelectorAll(".tabs button").forEach(b=>b.classList.toggle("on",b.dataset.tab===t));
 ["scores","powers","adjust","notes","match"].forEach(x=>$("#t-"+x).hidden=x!==t);$("#bar").hidden=t!=="scores"||pk.open;$("#adjcta").classList.toggle("on",t==="adjust");
 if(t==="powers"){cfgDraft=Object.assign(EKS.cleanCfg(S.cfg),{rev:S.cfg.rev||0});SP.forEach(p=>{if(!(p.n in cfgDraft.powers))cfgDraft.powers[p.n]=p.team||""});renderPowers()}
 if(t==="adjust")renderAdjust();
 if(t==="notes")renderNotices();
 if(t==="match")renderMatch();
 scrollTo({top:0});
}

/* ---------- event picker: Batch Money Collection, Overall awards, Cheering, then the days; one section opens at a time ---------- */
const pk={open:false,g:""};
const stOf=id=>{const r=S.ev[id];return!r?"":r.award?"done":r.st==="live"?"live":r.st==="done"?"done":"saved"};
const MK={live:["●","Live"],done:["✓","Completed"],saved:["◦","Saved"]};
const mk=id=>{const v=MK[stOf(id)];return v?`<i class="pm ${stOf(id)}" title="${v[1]}" aria-label="${v[1]}">${v[0]}</i>`:`<i class="pm"></i>`};
const ICON={bmc:'<path d="M3.5 7.5h15a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2zM5.5 7.5l9-3.5 1.4 3.5M16 13.5h2"/>',
 aw:'<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
 cheer:'<path d="M4 10v4h3l6 4.5v-13L7 10zM16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/>',other:'<path d="M12 5v14M5 12h14"/>'};
const dchip=d=>{const p=dparts(d);return `<span class="dc${d===today()?" now":""}" aria-hidden="true"><small>${p.wd}</small><b>${p.day}</b><small>${p.mon}</small></span>`};
const ichip=k=>`<span class="dc sym" aria-hidden="true"><svg viewBox="0 0 24 24">${ICON[k]}</svg></span>`;
function info(id){   // what the closed picker shows for the open event
 const e=EK.byId[id];if(e)return{chip:dchip(e.d),title:nm(e),sub:EK.cat(e)+(e.t?" · "+EK.t12(e.t):"")};
 const a=RULES.awardById[id];if(a){const[c,w]=a.name.split(" · ");return{chip:ichip("aw"),title:c,sub:"Overall awards · "+(w||"")}}
 const sl=slotOf(id);if(sl){const p=sl.date&&dparts(sl.date);return sl.g==="bmc"?{chip:ichip("bmc"),title:sl.name,sub:"No date · points by hand"}:{chip:dchip(sl.date),title:"Cheering",sub:p.long+", "+p.full}}
 const r=S.ev[id]||(cur&&cur.id===id?cur.rec:{});return{chip:r.date?dchip(r.date):ichip("other"),title:r.name||"Points entry",sub:"Other points"+(r.date?" · "+dparts(r.date).full:"")};
}
function panelHTML(){
 const M=slotMap(),cid=cur&&cur.id,cd=cur&&EK.byId[cid]?EK.byId[cid].d:"";
 const row=(id,chip,title,sub)=>`<button class="pe${id===cid?" on":""}" data-pick="${esc(id)}">${chip}<span class="pn"><b>${esc(title)}</b>${sub?`<small>${esc(sub)}</small>`:""}</span>${mk(id)}</button>`;
 const sec=(g,chip,title,sub,body,cls)=>{const o=pk.g===g;return `<div class="pg${o?" open":""}${cls||""}"><button class="ph" data-g="${esc(g)}" aria-expanded="${o}">${chip}<span class="pn"><b>${title}</b><small>${sub}</small></span><i class="cv" aria-hidden="true"></i></button>${o?`<div class="pb">${body()}</div>`:""}</div>`};
 const bm=SLOTS.filter(x=>x.g==="bmc"),ch=SLOTS.filter(x=>x.g==="cheer"),n=(k,one,many)=>k+" "+(k===1?one:many);
 let h=sec("bmc",ichip("bmc"),"Batch Money Collection","2 entries · no date · points by hand",()=>bm.map(x=>row(M.of[x.id],"",x.name,"Points by hand")).join(""));
 h+=sec("aw",ichip("aw"),"Overall awards",n(RULES.AWARDS.length,"category","categories")+" · counted at once",()=>RULES.AWARDS.map(a=>{const[c,w]=a.name.split(" · ");return row(a.id,"",c,w||"")}).join(""));
 h+=sec("cheer",ichip("cheer"),"Cheering","Points by hand, day by day",()=>ch.map(x=>{const p=dparts(x.date);return row(M.of[x.id],dchip(x.date),p.long,p.full)}).join(""));
 if(M.other.length)h+=sec("other",ichip("other"),"Other points",n(M.other.length,"entry","entries")+" saved earlier",()=>M.other.map(id=>{const r=S.ev[id];return row(id,r.date?dchip(r.date):"",r.name||"Points entry",r.date?dparts(r.date).full:"")}).join(""));
 const g={};EK.order.forEach(e=>(g[e.d]=g[e.d]||[]).push(e));
 h+=`<p class="psep">Schedule · tap a day</p>`+DAYS.map(d=>{const l=g[d],p=dparts(d),lv=l.filter(e=>stOf(e.id)==="live").length,dn=l.filter(e=>stOf(e.id)==="done").length;
  return sec(d,dchip(d),p.long+(d===today()?'<em class="tg">Today</em>':""),p.full+" · "+n(l.length,"event","events")+(lv?` · <span class="lvn">${lv} live</span>`:"")+(dn?` · ${dn} done`:""),
   ()=>l.map(e=>row(e.id,"",nm(e),EK.cat(e)+(e.t?" · "+EK.t12(e.t):""))).join(""),d===cd?" cur":"")}).join("");
 return h+`<p class="legend"><span class="pm live">●</span> live <span class="pm done">✓</span> completed <span class="pm saved">◦</span> saved</p>`;
}
function renderPicker(){
 const b=$("#evbtn"),i=cur?info(cur.id):{chip:"",title:"Choose an event",sub:""};
 b.innerHTML=`${i.chip}<span class="pn"><b>${esc(i.title)}</b><small>${esc(i.sub)}</small></span><span class="evx">${pk.open?"Close":"Change"}</span>`;
 b.setAttribute("aria-expanded",pk.open);$("#evp").hidden=!pk.open;$("#evp").innerHTML=pk.open?panelHTML():"";$("#ed").hidden=pk.open;$("#bar").hidden=pk.open||tab!=="scores";
}
function defaultEvent(){const live=EK.order.find(e=>S.ev[e.id]&&S.ev[e.id].st==="live");if(live)return live.id;
 return(EK.order.find(e=>e.d>=today())||EK.order[0]).id}
$("#evbtn").onclick=()=>{pk.open=!pk.open;pk.g="";renderPicker();if(!pk.open)scrollTo({top:0})};
$("#evp").addEventListener("click",e=>{
 const h=e.target.closest("[data-g]");
 if(h){pk.g=pk.g===h.dataset.g?"":h.dataset.g;renderPicker();const n=pk.g&&$("#evp").querySelector(`[data-g="${CSS.escape(pk.g)}"]`);if(n)n.scrollIntoView({block:"start",behavior:"smooth"});return}
 const p=e.target.closest("[data-pick]");if(p&&openEvent(p.dataset.pick)){pk.open=false;renderPicker()}
});
addEventListener("keydown",e=>{if(e.key==="Escape"&&pk.open){pk.open=false;renderPicker();$("#evbtn").focus()}});

function openEvent(id){
 if(dirty&&cur&&cur.id!==id&&!confirm("You have unsaved changes for "+meta(cur.id,cur.rec).name+". Discard them?"))return false;
 if(!EK.byId[id]&&!S.ev[id]&&!RULES.awardById[id]&&!slotOf(id))return false;
 const saved=S.ev[id],r=saved?clone(saved):blank(id);delete r.rev;delete r.at;
 if(saved){r.at=saved.at;r.rev=saved.rev}
 {const keep=n=>TN.includes(n);   // drop lines for teams now counted under another team (saved before with:"…" was set)
  r.teams=(r.teams||[]).filter(t=>keep(t.n));(r.rounds||[]).forEach(x=>{if(Array.isArray(x.who))x.who=x.who.filter(keep);Object.keys(x.sc||{}).forEach(n=>{if(!keep(n))delete x.sc[n]})});Object.keys(r.place||{}).forEach(n=>{if(!keep(n))delete r.place[n]})}
 {const keep=n=>TN.includes(n);r.bonus=(r.bonus||[]).filter(b=>!b.n||keep(b.n))}
 let changed=prepare(id,r);delete r.at;delete r.rev;
 {const keep=n=>!n||TN.includes(n);   // and anything else that names a team not scored on its own
  Object.keys(r.dp).forEach(n=>{if(!keep(n))delete r.dp[n]});Object.keys(r.aw).forEach(k=>{if(!keep(r.aw[k]))delete r.aw[k]});Object.keys(r.mx.att).forEach(n=>{if(!keep(n))delete r.mx.att[n]});
  if(!keep(r.mx.b30))r.mx.b30="";Object.keys(r.res).forEach(d=>r.res[d]=r.res[d].map(n=>keep(n)?n:""));Object.values(r.jp).forEach(j=>{j.t=j.t.filter(keep);if(!keep(j.dd))j.dd="";if(!keep(j.ff))j.ff=""})}
 {const sl=slotOf(id);if(sl){const want={custom:true,name:sl.name,date:sl.date,st:"done"};Object.keys(want).forEach(k=>{if(r[k]!==want[k]){r[k]=want[k];if(saved)changed=true}})}}   // fixed entries keep their fixed name and date
 cur={id,rev:saved?saved.rev||0:0,rec:r,changed};liveOpen=!!(r.rounds||[]).some(x=>Object.keys(x.sc||{}).length||x.live);
 conflictRec=undefined;clearArm=0;setDirty(changed);renderEvent();renderPicker();scrollTo({top:0});return true;
}
function setDirty(v){dirty=v;const s=$("#bs"),saved=cur&&S.ev[cur.id];
 s.className=v?"dirty":"";s.textContent=v?"Unsaved changes":saved?"Saved "+new Date(saved.at).toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"}):"Nothing saved for this event yet"}
addEventListener("beforeunload",e=>{if(dirty||(mc&&mc.st!=="saved")){e.preventDefault();e.returnValue=""}});

/* ---------- event editor ---------- */
const hasTeam=n=>cur.rec.teams.some(t=>t.n===n);
const plays=(x,n)=>!Array.isArray(x.who)||x.who.includes(n);
const HINT={up:"Not started yet.",live:"Shows on the LIVE tab. Tick ‘Live now’ on the round being played (Live scores below).",done:"Final: the points on this card now count in the standings."};
function renderEvent(){
 const r=cur.rec,e=meta(cur.id,r),SL=slotOf(cur.id),X=isX(cur.id),A=isA(cur.id),E=!X&&!A,W=A?"card":X?"entry":"event";
 const banner=conflictRec!==undefined?`<div class="banner"><b>Someone else saved this event</b>${conflictRec&&conflictRec.at?" at "+new Date(conflictRec.at).toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"}):""} while you were editing.<br><button class="btn" data-act="cload">Load their version</button><button class="btn" data-act="cmine">Save mine over it</button></div>`:
  cur.changed?`<div class="banner">${SL?`This entry now sits under <b>${SL.g==="bmc"?"Batch Money Collection":"Cheering"}</b>${SL.g==="bmc"?", with its new name and no date":""}. Check the points and tap <b>Save</b>: the totals do not change.`:"The scoring card for this event has been updated (rulebook or format change). Check it and tap <b>Save</b> to apply it."}</div>`:"";
 $("#ed").innerHTML=banner+`
 <div class="card"><div class="eh"><h2>${esc(e.title||e.name)}</h2><p>${esc(e.cat)}${E&&e.d?" · "+dlong(e.d):""}${e.t?" · "+esc(e.t):""}</p></div>
  ${X&&!SL?`<label>Name<input data-f="cname" value="${esc(r.name)}" maxlength="80" placeholder="e.g. Cheering (10 Dec)"></label><label>Date<input type="date" data-f="cdate" value="${esc(r.date)}"></label>`:""}
  ${A||SL?`<p class="hint">${SL?SLHINT[SL.g]:"Counts in the standings as soon as it is saved."}</p>`:`<div class="seg" role="group" aria-label="Event status">${[["up","Upcoming"],["live","Live now"],["done","Completed"]].map(([v,t])=>`<button data-act="st" data-v="${v}" class="${r.st===v?"on "+v:""}" aria-pressed="${r.st===v}">${t}</button>`).join("")}</div><p class="hint">${HINT[r.st]}</p>`}</div>
 ${E&&spOf(cur.id)?matchesHTML(cur.id):""}
 ${cardHTML(r)}
 <div class="card"><h3>Points from this ${W}</h3><div id="res" class="reswrap"></div></div>
 ${E?`<div class="card"><h3>On the schedule card</h3>
  <label>Venue<input data-f="venue" value="${esc(r.venue)}" placeholder="${e.c===5?"Online":"e.g. Main Auditorium"}" maxlength="120"></label>
  <label>Time<input data-f="time" value="${esc(r.time)}" placeholder="${esc(e.t||"e.g. 10:00 AM – 1:00 PM")}" maxlength="60"></label>
  <p class="hint">Leave Time empty to keep the time printed in the schedule.</p></div>
 ${spOf(cur.id)&&!r.rounds.some(x=>Object.keys(x.sc||{}).length||x.live)?"":`<details class="card" id="livebox" ${liveOpen?"open":""}><summary><h3>Live scores and marks <small>(optional)</small></h3></summary>
  <p class="hint">For the LIVE tab and to fill the placings from marks. Not needed if you only enter the result.</p>
  <h4>Teams taking part</h4>
  <div class="chips">${TN.map(n=>`<button data-act="team" data-n="${esc(n)}" class="chip ${hasTeam(n)?"on":""}" aria-pressed="${hasTeam(n)}">${esc(n)}</button>`).join("")}</div>
  ${r.teams.map(t=>`<label class="row"><span>${esc(t.n)}</span><input type="time" data-f="ttime" data-n="${esc(t.n)}" value="${esc(t.time)}" aria-label="${esc(t.n)} time"></label>`).join("")}
  <h4>Rounds and marks</h4>
  ${r.rounds.map(roundHTML).join("")||`<p class="hint">No rounds yet.</p>`}
  <button class="btn" data-act="addr">+ Add round</button>
  <p class="hint">For a match, add a round per match and pick the two teams under ‘Who plays’.</p></details>`}`:""}
 ${r.bonus.length?`<div class="card"><h3>Older bonus lines</h3><p class="hint">Saved before Adjust scores existed. They still count with this event; new ones go in Adjust scores.</p>${r.bonus.map(bonusHTML).join("")}</div>`:""}
 <div class="card danger"><h3>Start over</h3><button class="btn warn" data-act="clear">${clearArm?"Tap again to delete everything saved for this "+W:X&&!SL?"Delete this points entry":"Clear this "+W}</button></div>`;
 renderResult();
}
function cardHTML(r){
 const c=r.card,D=EKS.divsOf(c),multi=c.div.length>0,mar=c.mode==="marathon";
 let h=`<div class="card sc"><h3>Scoring card</h3><p class="src">${esc(c.src)}</p>${c.note?`<p class="note">${esc(c.note)}</p>`:""}`;
 if(c.mode==="none")h+=`<p class="hint">This event gives no points. If a team should still gain or lose points, use <b>Adjust scores</b>.</p>`;
 if((c.mode==="place"||mar)&&c.pts.length){
  h+=D.map(d=>`${multi?`<h4>${esc(d)}</h4>`:`<h4>Placings</h4>`}`+c.pts.map((p,i)=>`<label class="row"><span>${EK.ord(i+1)} <small>${EK.fmt(p)} pts</small></span><select data-f="res" data-d="${esc(d)}" data-i="${i}" aria-label="${EK.ord(i+1)}${multi?" "+esc(d):""}">${teamOpts(r.res[d][i])}</select></label>`).join("")).join("");
  if(!multi&&r.rounds&&r.rounds.length)h+=`<button class="btn" data-act="fill">Fill placings from marks</button>`;
 }
 if(mar)h+=`<h4>Bonus and attendance</h4><label class="row"><span>Most finishers within 30 min <small>30 pts</small></span><select data-f="b30">${teamOpts(r.mx.b30)}</select></label>`+
  TN.map(n=>`<label class="row"><span>${esc(n)} <small>attendance %</small></span><input type="number" inputmode="decimal" step="any" min="0" max="100" data-f="att" data-n="${esc(n)}" value="${r.mx.att[n]==null?"":r.mx.att[n]}" placeholder="%"></label>`).join("");
 if(c.mode==="direct")h+=`<h4>Points</h4>`+TN.map(n=>`<label class="row"><span>${esc(n)}</span><input type="number" step="any" data-f="dp" data-n="${esc(n)}" value="${r.dp[n]==null?"":r.dp[n]}" placeholder="points" aria-label="${esc(n)} points"></label>`).join("")+`<p class="hint">Leave empty for teams that get nothing. Minus for deductions.</p>`;
 if(c.aw.length)h+=`<h4>Special mentions</h4>`+c.aw.map(a=>`<label class="row"><span>${esc(a.n)} <small>${EK.fmt(a.pts)} pts</small></span><select data-f="aw" data-k="${esc(a.k)}">${teamOpts(r.aw[a.k])}</select></label>`).join("");
 if(c.jp){
  h+=`<h4>Jackpot</h4>`+D.map(d=>{const j=r.jp[d];return `<div class="jp">${multi?`<p class="jpd">${esc(d)}</p>`:""}<div class="who"><span>Placed by:</span>${TN.map(n=>`<button data-act="jpt" data-d="${esc(d)}" data-n="${esc(n)}" class="chip sm ${j.t.includes(n)?"on":""}" aria-pressed="${j.t.includes(n)}">${esc(n)}</button>`).join("")}</div>
   ${j.t.length?`<label class="row"><span>Double Dhamaka used by</span><select data-f="jdd" data-d="${esc(d)}"><option value="">—</option>${j.t.map(n=>`<option ${j.dd===n?"selected":""}>${esc(n)}</option>`).join("")}</select></label>
   <label class="row"><span>Fortune’s Flip used by</span><select data-f="jff" data-d="${esc(d)}"><option value="">—</option>${j.t.map(n=>`<option ${j.ff===n?"selected":""}>${esc(n)}</option>`).join("")}</select></label>`:""}</div>`}).join("")+
   `<p class="hint">Winner with its own jackpot: +50 (Double Dhamaka: +100). A losing team’s jackpot: +50 to the winner, unless it used Fortune’s Flip (then record its jackpot on the next event it picks).</p>`;
 } else if(c.mode==="place"&&c.pts.length)h+=`<p class="hint">No jackpot can be placed on this event.</p>`;
 return h+`</div>`;
}
function roundHTML(x,i){
 const r=cur.rec,on=r.teams.filter(t=>plays(x,t.n));
 return `<div class="rd ${x.live?"live":""}">
  <div class="rh"><input data-f="rname" data-r="${i}" value="${esc(x.name)}" placeholder="Round ${i+1}" aria-label="Round name" maxlength="60"><input type="time" data-f="rtime" data-r="${i}" value="${esc(x.time)}" aria-label="Round time"><button class="x" data-act="rdel" data-r="${i}" aria-label="Remove round">×</button></div>
  <label class="chk"><input type="checkbox" data-act="rlive" data-r="${i}" ${x.live?"checked":""}> Live now (shown on the LIVE tab)</label>
  ${r.teams.length?`<div class="who"><span>Who plays:</span>${r.teams.map(t=>`<button data-act="who" data-r="${i}" data-n="${esc(t.n)}" class="chip sm ${plays(x,t.n)?"on":""}" aria-pressed="${plays(x,t.n)}">${esc(t.n)}</button>`).join("")}</div>`:""}
  <div class="scs">${on.map(t=>`<label class="row"><span>${esc(t.n)}</span><input type="number" inputmode="decimal" step="any" data-f="sc" data-r="${i}" data-n="${esc(t.n)}" value="${x.sc&&x.sc[t.n]!=null?x.sc[t.n]:""}" placeholder="marks" aria-label="${esc(t.n)} marks"></label>`).join("")||`<p class="hint">${r.teams.length?"Pick who plays in this round.":"Choose the teams taking part first."}</p>`}</div></div>`;
}
const bonusHTML=(b,i)=>`<div class="bn"><select data-f="bn" data-b="${i}" aria-label="Team">${["",...TN].map(n=>`<option value="${esc(n)}" ${b.n===n?"selected":""}>${n?esc(n):"Team…"}</option>`).join("")}</select><input type="number" step="any" data-f="bp" data-b="${i}" value="${b.pts==null?"":b.pts}" placeholder="± points" aria-label="Points"><input data-f="bnote" data-b="${i}" value="${esc(b.note)}" placeholder="Reason" maxlength="120" aria-label="Reason"><button class="x" data-act="bdel" data-b="${i}" aria-label="Remove bonus line">×</button></div>`;
function renderResult(){
 const box=$("#res");if(!box)return;const r=cur.rec,cfg=EKS.cfgOf(S.cfg),H=EKS.hiddenTeam(cfg),c=EKS.computeEvent(r,cfg);
 const by={};c.lines.forEach(l=>(by[l.n]=by[l.n]||[]).push(l));
 const names=Object.keys(by).sort((a,b)=>c.tp[b]-c.tp[a]);
 const adj=S.adj.filter(a=>a.ev===cur.id);
 const dup=[];if(r.card.mode==="place")EKS.divsOf(r.card).forEach(d=>{const a=r.res[d].filter(Boolean);a.forEach((n,i)=>{if(a.indexOf(n)!==i&&!dup.includes(n))dup.push(n)})});
 box.innerHTML=(names.length?names.map(n=>`<div class="pt"><div class="pth"><b>${esc(n)}</b>${n===H?'<span class="tag">hidden on site</span>':""}<strong>${EK.fmt(c.tp[n])}</strong></div>${by[n].map(l=>`<div class="ptl"><span>${esc(l.label)}</span><span>${sgn(l.pts)}</span></div>`).join("")}</div>`).join(""):`<p class="hint">No points yet: fill in the card above.</p>`)+
  (dup.length?`<p class="err">${dup.map(esc).join(", ")} ${dup.length>1?"are":"is"} placed twice.</p>`:"")+
  (c.done?"":`<p class="hint">These count in the standings once the event is marked <b>Completed</b>.</p>`)+
  (adj.length?`<p class="hint">Adjustments for this ${isA(cur.id)?"card":isX(cur.id)?"entry":"event"} (already counted): ${adj.map(a=>`${esc(a.n)} ${sgn(a.pts)}${a.note?" ("+esc(a.note)+")":""}`).join(", ")}</p>`:"");
}

/* ---------- editing ---------- */
const ed=$("#ed");
ed.addEventListener("click",e=>{const m=e.target.closest("[data-mt]");if(m)return openMatch(m.dataset.mt);const b=e.target.closest("[data-act]");if(!b||b.tagName==="INPUT")return;if(b.dataset.act==="madd")return addMatch(b);act(b.dataset.act,b)});
ed.addEventListener("change",e=>{const t=e.target;if(t.matches("input[type=checkbox][data-act]"))act(t.dataset.act,t);else if(t.matches("select[data-f]"))field(t)});
ed.addEventListener("input",e=>{if(e.target.matches("input[data-f]"))field(e.target)});
ed.addEventListener("toggle",e=>{if(e.target.id==="livebox")liveOpen=e.target.open},true);
function act(a,el){
 const r=cur.rec,i=+el.dataset.r,n=el.dataset.n,d=el.dataset.d;
 if(a==="cload"){const cr=conflictRec;cur.rec=cr?clone(cr):blank(cur.id);cur.rev=cr?cr.rev:0;if(cr)S.ev[cur.id]=cr;else delete S.ev[cur.id];delete cur.rec.rev;delete cur.rec.at;cur.changed=prepare(cur.id,cur.rec);conflictRec=undefined;setDirty(cur.changed);renderPicker();return renderEvent()}
 if(a==="cmine"){cur.rev=conflictRec?conflictRec.rev:0;conflictRec=undefined;renderEvent();return save()}
 if(a==="clear"){if(!clearArm){clearArm=setTimeout(()=>{clearArm=0;if(cur)renderEvent()},5000);return renderEvent()}clearTimeout(clearArm);clearArm=0;return clearEvent()}
 if(a==="st"){r.st=el.dataset.v;if(r.st==="done")r.rounds.forEach(x=>x.live=false)}
 else if(a==="team"){if(hasTeam(n)){r.teams=r.teams.filter(t=>t.n!==n);r.rounds.forEach(x=>{if(x.sc)delete x.sc[n];if(Array.isArray(x.who))x.who=x.who.filter(w=>w!==n)});delete r.place[n]}
  else{r.teams.push({n,time:""});r.teams.sort((a,b)=>TN.indexOf(a.n)-TN.indexOf(b.n))}}
 else if(a==="addr")r.rounds.push({name:"Round "+(r.rounds.length+1),time:"",live:false,who:null,sc:{}});
 else if(a==="rdel"){const x=r.rounds[i];if(x&&Object.keys(x.sc||{}).length&&!confirm("Remove "+(x.name||"this round")+" and its marks?"))return;r.rounds.splice(i,1)}
 else if(a==="rlive"){r.rounds[i].live=el.checked;if(el.checked&&r.st!=="live")r.st="live"}
 else if(a==="who"){const x=r.rounds[i],all=r.teams.map(t=>t.n);let w=Array.isArray(x.who)?x.who.slice():all.slice();
  if(w.includes(n)){w=w.filter(v=>v!==n);if(x.sc)delete x.sc[n]}else w.push(n);
  w=all.filter(v=>w.includes(v));x.who=w.length===all.length?null:w}
 else if(a==="fill"){const rows=EKS.computeEvent(Object.assign({},r,{card:undefined,manual:false}),S.cfg).rows.filter(x=>x.has).sort((p,q)=>q.total-p.total);
  if(!rows.length)return toast("No marks entered yet.",1);
  r.res[""]=r.res[""].map((_,k)=>rows[k]?rows[k].n:"");
  const tie=rows.some((x,k)=>k&&k<r.res[""].length&&rows[k-1].total===x.total);if(tie)toast("Two teams have the same marks: check the order of the placings.",1)}
 else if(a==="jpt"){const j=r.jp[d];j.t=j.t.includes(n)?j.t.filter(x=>x!==n):[...j.t,n];if(!j.t.includes(j.dd))j.dd="";if(!j.t.includes(j.ff))j.ff=""}
 else if(a==="bdel")r.bonus.splice(+el.dataset.b,1);
 else return;
 setDirty(true);renderEvent();
}
function field(t){
 const r=cur.rec,f=t.dataset.f,v=t.value,i=+t.dataset.r,n=t.dataset.n,d=t.dataset.d,b=r.bonus[+t.dataset.b];
 const numv=v===""||!isFinite(+v)?null:+v;
 if(f==="venue"||f==="time")r[f]=v;
 else if(f==="cname"){r.name=v;renderPicker()}else if(f==="cdate"){r.date=v;renderPicker()}
 else if(f==="ttime"){const x=r.teams.find(x=>x.n===n);if(x)x.time=v}
 else if(f==="rname")r.rounds[i].name=v;
 else if(f==="rtime")r.rounds[i].time=v;
 else if(f==="sc"){const x=r.rounds[i];x.sc=x.sc||{};if(numv===null)delete x.sc[n];else x.sc[n]=numv}
 else if(f==="res")r.res[d][+t.dataset.i]=v;
 else if(f==="aw"){if(v)r.aw[t.dataset.k]=v;else delete r.aw[t.dataset.k]}
 else if(f==="dp"){if(numv===null)delete r.dp[n];else r.dp[n]=numv}
 else if(f==="b30")r.mx.b30=v;
 else if(f==="att"){if(numv===null)delete r.mx.att[n];else r.mx.att[n]=numv}
 else if(f==="jdd")r.jp[d].dd=v;else if(f==="jff")r.jp[d].ff=v;
 else if(f==="bn")b.n=v;else if(f==="bp")b.pts=numv;else if(f==="bnote")b.note=v;
 setDirty(true);renderResult();
}

/* ---------- saving ---------- */
$("#save").onclick=()=>save();
async function save(){
 if(!cur||saving)return;
 if(isX(cur.id)&&!slotOf(cur.id)&&!(cur.rec.name||"").trim())return toast("Give this points entry a name.",1);
 const bad=cur.rec.bonus.find(b=>!b.n||b.pts==null);if(bad)return toast("Each older bonus line needs a team and points (or remove it).",1);
 saving=true;$("#save").disabled=true;$("#bs").textContent="Saving…";
 try{const j=await api("POST",{action:"saveEvent",id:cur.id,rec:cur.rec,rev:cur.rev});
  if(j.status===409){conflictRec=j.rec||null;renderEvent();setDirty(true);return toast("Not saved: someone else changed this event. Choose what to keep.",1)}
  S.ev[cur.id]=j.rec;cur.rev=j.rec.rev;cur.rec=clone(j.rec);delete cur.rec.rev;delete cur.rec.at;prepare(cur.id,cur.rec);cur.changed=false;
  setDirty(false);renderPicker();renderEvent();toast("Saved. The website shows it within about 10 seconds.");
 }catch(e){if(!e.silent){toast(e.message,1);setDirty(true)}}
 finally{saving=false;$("#save").disabled=false}
}
async function clearEvent(){
 const sl=slotOf(cur.id),X=isX(cur.id)&&!sl,w=isA(cur.id)?"card":isX(cur.id)?"entry":"event";
 const next=()=>{dirty=false;const id=sl?slotMap().of[sl.id]:X?defaultEvent():cur.id;cur=null;openEvent(id)};
 if(!S.ev[cur.id])return next();
 try{const j=await api("POST",{action:"clearEvent",id:cur.id,rev:cur.rev});
  if(j.status===409){conflictRec=j.rec||null;renderEvent();return toast("Not cleared: someone else changed this "+w+" just now.",1)}
  delete S.ev[cur.id];next();toast(X?"Points entry deleted.":"Cleared. Nothing is saved for this "+w+" now.");
 }catch(e){if(!e.silent)toast(e.message,1)}
}
// pick up other organisers' saves while nothing is being edited here
setInterval(async()=>{if(!KEY||document.hidden||saving)return;if(tab==="scores"&&dirty)return;
 try{const before=cur&&S.ev[cur.id]?S.ev[cur.id].rev:0;await refresh();
  if(tab==="adjust")return renderAdjust(true);
  if(tab==="notes")return renderNotices(true);
  if(tab==="match"){const s=mc&&S.mt.find(x=>x.id===mc.id);if(mc&&!s&&!mc.saving){mc=null;return showTab("scores")}
   if(s&&(s.rev||0)>mc.rev&&mc.st==="saved"&&!mc.saving){mc.m=clone(s);mc.rev=s.rev;mc.undo=[];renderMatch()}return}
  if(tab!=="scores")return;renderPicker();const now=cur&&S.ev[cur.id]?S.ev[cur.id].rev:0;if(cur&&now!==before)openEvent(cur.id);else renderResult()}catch(e){}},20000);

/* ---------- match scoreboards (sports.js): the Simhastra sports, scored live; each match saves on its own ---------- */
const spOf=id=>{const e=EK.byId[id];return e&&e.c===3?EKM.sportOf(e.n):""};
const STAGES=["Match 1","Match 2","Match 3","Quarter-final 1","Quarter-final 2","Quarter-final 3","Quarter-final 4","Semi-final 1","Semi-final 2","3rd place match","Final"];
const mtitle=m=>[m.div,m.name].filter(Boolean).join(" · ")||"Match";
const mchip=st=>`<i class="mst ${st}">${st==="live"?"LIVE":st==="done"?"FINAL":"UPCOMING"}</i>`;
function divOpts(id){const S_=EKM.SPORTS[spOf(id)];return S_.divs||((cur&&cur.id===id&&cur.rec.card)?cur.rec.card.div:RULES.cardFor(EK.byId[id]).div)||[]}
function matchesHTML(id){
 const S_=EKM.SPORTS[spOf(id)],race=S_.k==="race",l=S.mt.filter(m=>m.ev===id),D=divOpts(id),w=race?"race":"match";
 return `<div class="card mts"><h3>${race?"Races":"Matches"} <small>live scoreboard · saves on its own</small></h3>
  ${l.length?l.map(m=>`<button class="mtr" data-mt="${esc(m.id)}"><span class="pn"><b>${esc(mtitle(m))}</b><small>${esc(EKM.line(m)||(race?"No times yet":"No score yet"))}</small></span>${mchip(m.st)}<span class="ka" aria-hidden="true">›</span></button>`).join(""):`<p class="hint">No ${race?"races":"matches"} yet. Add one to keep its score live on the website.</p>`}
  <details class="addm"><summary>+ Add ${w}</summary>
   ${race?`<label>Race<input id="nm-name" list="nm-list" placeholder="${esc(S_.races[0])}" maxlength="60"></label><datalist id="nm-list">${S_.races.map(x=>`<option value="${esc(x)}">`).join("")}</datalist>`
   :`${D.length?`<label>Division<select id="nm-div">${D.map(d=>`<option>${esc(d)}</option>`).join("")}</select></label>`:""}
    <label>Match<input id="nm-name" list="nm-list" placeholder="e.g. Semi-final 1" maxlength="60"></label><datalist id="nm-list">${STAGES.map(x=>`<option value="${x}">`).join("")}</datalist>
    <div class="two"><label>Team A<select id="nm-a">${teamOpts("","Choose…")}</select></label><label>Team B<select id="nm-b">${teamOpts("","Choose…")}</select></label></div>`}
   <button class="btn pri" data-act="madd">Add and open the scorer</button></details></div>`;
}
async function addMatch(b){
 const id=cur.id,sp=spOf(id),S_=EKM.SPORTS[sp],name=($("#nm-name").value||"").trim();
 if(!name)return toast(S_.k==="race"?"Name the race, e.g. 100 m · Men.":"Name the match, e.g. Semi-final 1.",1);
 const o={ev:id,name,div:$("#nm-div")?$("#nm-div").value:"",fin:EKM.isFinal(name)};
 if(S_.k==="race"&&sp==="ironman")o.div=/woman/i.test(name)?"Iron-woman":"Iron-man";
 if(S_.k!=="race"){o.a=$("#nm-a").value;o.b=$("#nm-b").value;if(!o.a||!o.b||o.a===o.b)return toast("Choose two different teams.",1)}
 b.disabled=true;
 try{const j=await api("POST",{action:"saveMatch",m:EKM.newMatch(sp,o),rev:0});S.mt.push(j.m);openMatch(j.m.id)}catch(e){if(!e.silent)toast(e.message,1)}finally{b.disabled=false}
}

let mc=null,mtT=0,mtDel=0;   // the match open in the scorer: working copy, revision, undo list, save state
function openMatch(id){const m=S.mt.find(x=>x.id===id);if(!m)return;mc={id,m:clone(m),rev:m.rev||0,undo:[],st:"saved",at:m.at};mtDel=0;showTab("match")}
function leaveMatch(){if(mc&&mc.st==="pending"){clearTimeout(mtT);saveMatch()}showTab("scores");renderEvent();renderPicker()}
const curInn=m=>m.sc.inn[m.sc.i];
function change(fn,keep){mc.undo.push(JSON.stringify({sc:mc.m.sc,st:mc.m.st}));if(mc.undo.length>60)mc.undo.shift();fn(mc.m);if(!keep)autoFinal();queueSave();renderMatch()}   // keep: a status chosen by hand stays
function autoFinal(){   // a decided match (target reached, sets or games won) is marked final; Undo brings it back
 const m=mc.m,i=EKM.info(m);if(m.st==="done"||!i.win||EKM.SPORTS[m.sp].k==="pts")return;
 m.st="done";toast("Match over: "+i.text+". Marked Final (Undo to go back).");
}
function queueSave(){mc.st="pending";paintSave();clearTimeout(mtT);mtT=setTimeout(saveMatch,450)}
async function saveMatch(){
 if(!mc)return;if(mc.saving){mc.queued=true;return}
 const k=mc,id=k.id;k.saving=true;k.st="saving";paintSave();
 try{const j=await api("POST",{action:"saveMatch",m:Object.assign(clone(k.m),{id}),rev:k.rev});
  if(j.status===409){
   if(!j.m){S.mt=S.mt.filter(x=>x.id!==id);if(mc===k){mc=null;showTab("scores");renderEvent()}return toast("This match was deleted on another device.",1)}
   const i=S.mt.findIndex(x=>x.id===id);if(i>=0)S.mt[i]=j.m;k.m=clone(j.m);k.rev=j.m.rev;k.undo=[];k.queued=false;k.st="saved";if(mc===k)renderMatch();
   return toast("Someone else updated this match: their latest score is shown. Make your change again.",1)}
  const i=S.mt.findIndex(x=>x.id===id);if(i>=0)S.mt[i]=j.m;else S.mt.push(j.m);
  k.rev=j.m.rev;k.at=j.m.at;k.st=k.queued?"pending":"saved";
 }catch(e){k.st="error";if(!e.silent)toast("Not saved: "+e.message+" Trying again…",1);setTimeout(()=>{if(mc===k&&k.st==="error")saveMatch()},4000)}
 finally{k.saving=false;if(mc===k){paintSave();if(k.queued){k.queued=false;saveMatch()}}}
}
function paintSave(){const el=$("#mt-save");if(!el||!mc)return;
 el.className="mtsave "+mc.st;el.textContent=mc.st==="saved"?"Saved"+(mc.at?" · "+new Date(mc.at).toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit",second:"2-digit"}):""):mc.st==="error"?"Not saved yet: trying again":"Saving…"}
const big=(t,cls)=>`<button class="mb ${cls||""}" data-m="${t[0]}"${t[2]!=null?` data-v="${t[2]}"`:""}${t[3]?` data-s="${t[3]}"`:""}>${t[1]}</button>`;
function boardHTML(m){
 const S_=EKM.SPORTS[m.sp],sc=m.sc,i=EKM.info(m),N=k=>esc(m[k]||"");
 if(S_.k==="cricket"){
  const I=curInn(m),max=sc.ov*6,over=I.w>=10||I.b>=max,bt=sc.i===0?(sc.bat==="b"?"b":"a"):(sc.bat==="b"?"a":"b");
  return `<div class="inn">${[0,1].map(k=>{const x=i.inn[k];return `<button class="${sc.i===k?"on":""}" data-m="inn" data-v="${k}"><small>${k?"2ND":"1ST"} INNINGS</small><b>${x.r}/${x.w}</b><span>${esc(x.n)} · ${x.ov} ov</span></button>`}).join("")}</div>
   ${sc.i===1||over?`<p class="mtx">${esc(i.text)}</p>`:""}
   <div class="mbig"><b>${I.r}/${I.w}</b><span>${N(bt)} · ${EKM.ovs(I.b)} of ${sc.ov} overs</span></div>
   <div class="pad">${[["run","0",0],["run","1",1],["run","2",2],["run","3",3],["run","4",4],["run","6",6],["ext","Wide +1",1],["ext","No ball +1",1],["wkt","Wicket",1]].map(t=>big(t,t[0]==="wkt"?"wk":t[0]==="ext"?"ex":"")).join("")}</div>
   ${sc.i===0?`<button class="btn wide" data-m="inn2">${over?"Start the 2nd innings":"End the 1st innings · start the 2nd"}</button>`:""}
   <div class="fix"><label>Runs<input type="number" min="0" data-mf="ir" value="${I.r}"></label><label>Wickets<input type="number" min="0" max="10" data-mf="iw" value="${I.w}"></label><label>Overs<input data-mf="io" value="${EKM.ovs(I.b)}" inputmode="decimal"></label></div>
   <p class="hint">Each button is one ball: runs (byes count, leg byes do not), a dot ball (0) or a wicket. Wides and no-balls add a run but no ball. Correct any number in the boxes.</p>`;
 }
 if(S_.k==="pts"){
  const P=EKM.periods(m).concat(S_.pens?["Penalties"]:[],["Full time"]),pen=sc.per==="Penalties";
  const col=k=>`<div class="tcol"><b class="tn">${N(k)}</b><div class="ts">${pen?(sc["p"+k]||0):sc[k]}</div><div class="tb">${(pen?[1]:S_.btn).map(v=>big([pen?"pen":"pt","+"+v,v,k],"up")).join("")}${big([pen?"pen":"pt","−1",-1,k],"dn")}</div></div>`;
  return `<p class="mtx">${esc(S_.unit)}${pen?" · penalties (score "+sc.a+" – "+sc.b+")":""}</p><div class="tcols">${col("a")}${col("b")}</div>
   <div class="pers">${P.map(x=>`<button class="chip sm ${sc.per===x?"on":""}" data-m="per" data-v="${esc(x)}">${esc(x)}</button>`).join("")}</div>
   ${i.text?`<p class="mtx res">${esc(i.text)}</p>`:""}`;
 }
 if(S_.k==="sets"){
  const cur_=sc.s[sc.s.length-1],w=i.setsWon;
  const col=k=>`<div class="tcol"><b class="tn">${N(k)}</b><div class="ts">${cur_[k==="a"?0:1]}</div>${sc.bo>1?`<small class="tw">Sets won: ${w[k==="a"?0:1]}</small>`:""}<div class="tb">${big(["set","+1",1,k],"up one")}${big(["set","−1",-1,k],"dn")}</div></div>`;
  return `<p class="mtx">${sc.bo>1?"Best of "+sc.bo+" sets · ":""}set to ${sc.to}, win by 2${sc.bo>1?" · Set "+sc.s.length:""}</p><div class="tcols">${col("a")}${col("b")}</div>
   ${sc.s.length>1?`<p class="hint">Sets: ${sc.s.map((x,j)=>"Set "+(j+1)+" "+x[0]+"–"+x[1]).join(" · ")}</p>`:""}
   ${i.text?`<p class="mtx res">${esc(i.text)}</p>`:""}
   <div class="pers">${sc.s.length>1?`<button class="chip sm" data-m="setdel">Remove the last set</button>`:""}<button class="chip sm" data-m="setnew">Start a new set</button></div>`;
 }
 if(S_.k==="tennis"){
  const L=["0","15","30","40"];
  const col=k=>{const j=k==="a"?0:1;return `<div class="tcol"><b class="tn">${N(k)}</b><div class="ts">${sc.g[j]}</div><small class="tw">Points: ${L[sc.p[j]]}</small><div class="tb">${big(["tp","Point",1,k],"up one")}${big(["tg","−1 game",-1,k],"dn")}</div></div>`};
  return `<p class="mtx">Games · first to ${sc.first} (best of ${sc.first*2-1}) · deciding point at deuce</p><div class="tcols">${col("a")}${col("b")}</div>
   <div class="pers"><button class="chip sm" data-m="tpr">Reset the points of this game</button></div>${i.text?`<p class="mtx res">${esc(i.text)}</p>`:""}`;
 }
 if(S_.k==="race"){
  const u=sc.unit==="m";
  return `<p class="mtx">${u?"Distance in metres, e.g. 5.42":"Time, e.g. 12.84 or 1:05.32"} · best ${u?"distance":"time"} wins</p>
   ${sc.r.map((x,j)=>`<div class="rrow"><select data-mf="rn" data-i="${j}" aria-label="Team">${teamOpts(x.n,"Team…")}</select><input data-mf="rp" data-i="${j}" value="${esc(x.p)}" placeholder="Name" maxlength="60" aria-label="Participant (optional)"><input data-mf="rv" data-i="${j}" value="${esc(x.v)}" placeholder="${u?"5.42":"12.84"}" inputmode="decimal" maxlength="20"><button class="x" data-m="rdel" data-v="${j}" aria-label="Remove">×</button></div>`).join("")||`<p class="hint">No entries yet.</p>`}
   <button class="btn" data-m="radd">+ Add entry</button>
   ${i.rows.some(x=>x.rank)?`<h4>Order</h4>`+i.rows.map(x=>`<div class="ptl"><span>${x.rank?EK.ord(x.rank):"–"} · ${esc(x.n)}${x.p?" ("+esc(x.p)+")":""}</span><span>${esc(x.v||"")}${x.val!=null&&u?" m":""}</span></div>`).join(""):""}`;
 }
 return "";
}
function detailsHTML(m){
 const S_=EKM.SPORTS[m.sp],sc=m.sc,D=divOpts(m.ev),race=S_.k==="race";
 return `<details class="card"${mc.det?" open":""} id="mdet"><summary><h3>${race?"Race":"Match"} details <small>${race?"name, how it is measured":"name, teams, format"}</small></h3></summary>
  <label>${race?"Race":"Match"}<input data-mf="name" value="${esc(m.name)}" maxlength="60"></label>
  ${!race&&D.length?`<label>Division<select data-mf="div">${D.map(d=>`<option ${m.div===d?"selected":""}>${esc(d)}</option>`).join("")}</select></label>`:""}
  ${race?"":`<div class="two"><label>Team A<select data-mf="a">${teamOpts(m.a,"Choose…")}</select></label><label>Team B<select data-mf="b">${teamOpts(m.b,"Choose…")}</select></label></div>`}
  ${S_.k==="cricket"?`<label>Bats first<select data-mf="bat"><option value="a" ${sc.bat!=="b"?"selected":""}>${esc(m.a||"Team A")}</option><option value="b" ${sc.bat==="b"?"selected":""}>${esc(m.b||"Team B")}</option></select></label>
   <label>Overs per innings<input type="number" min="1" max="50" data-mf="ov" value="${sc.ov}"></label>`:""}
  ${S_.k==="sets"?`<div class="two"><label>Set to (points)<input type="number" min="1" max="99" data-mf="to" value="${sc.to}"></label><label>Best of (sets)<select data-mf="bo">${[1,3,5].map(x=>`<option ${sc.bo===x?"selected":""}>${x}</option>`).join("")}</select></label></div>`:""}
  ${S_.k==="tennis"?`<label>Games to win<input type="number" min="1" max="9" data-mf="first" value="${sc.first}"></label>`:""}
  ${race?`<label>Measured in<select data-mf="unit"><option value="time" ${sc.unit!=="m"?"selected":""}>Time (fastest wins)</option><option value="m" ${sc.unit==="m"?"selected":""}>Distance in metres (longest wins)</option></select></label>`:""}
  <label>Note on the result <small>(optional)</small><input data-mf="note" value="${esc(m.note)}" maxlength="120" placeholder="e.g. Won in a super over"></label>
  <button class="btn warn" data-m="mdel">${mtDel?"Tap again to delete this "+(race?"race":"match"):"Delete this "+(race?"race":"match")}</button></details>`;
}
function renderMatch(){
 const box=$("#t-match");if(!mc){box.innerHTML="";return}
 const m=mc.m,e=EK.byId[m.ev],S_=EKM.SPORTS[m.sp],race=S_.k==="race";
 box.innerHTML=`<div class="card mh"><button class="back" data-m="back">← ${esc(e?nm(e):"Back")}</button>
  <div class="mhd"><h2>${esc(race?m.name:mtitle(m))}</h2>${race?"":`<p>${esc(m.a||"Team A")} <i>vs</i> ${esc(m.b||"Team B")}</p>`}</div>
  <div class="seg" role="group" aria-label="Match status">${[["up","Upcoming"],["live","Live now"],["done","Final"]].map(([v,t])=>`<button data-m="st" data-v="${v}" class="${m.st===v?"on "+v:""}" aria-pressed="${m.st===v}">${t}</button>`).join("")}</div>
  <p class="hint">${m.st==="live"?"On the LIVE tab of the website now.":m.st==="done"?"Final: shown with the event’s results.":"Set it to Live now when it starts: it then shows on the LIVE tab."}</p>
  <p id="mt-save" class="mtsave"></p></div>
 <div class="card board ${S_.k}">${boardHTML(m)}<div class="undo"><button class="btn" data-m="undo" ${mc.undo.length?"":"disabled"}>↶ Undo</button></div></div>
 ${detailsHTML(m)}`;
 paintSave();
}
const mbox=$("#t-match");
mbox.addEventListener("toggle",e=>{if(e.target.id==="mdet"&&mc)mc.det=e.target.open},true);
mbox.addEventListener("click",async e=>{
 const b=e.target.closest("[data-m]");if(!b||!mc||b.disabled)return;const a=b.dataset.m,v=+b.dataset.v,k=b.dataset.s,m=mc.m,sc=m.sc;
 if(a==="back")return leaveMatch();
 if(a==="undo"){const u=mc.undo.pop();if(u){Object.assign(m,JSON.parse(u));queueSave();renderMatch()}return}
 if(a==="mdel"){if(!mtDel){mtDel=setTimeout(()=>{mtDel=0;if(mc)renderMatch()},5000);return renderMatch()}
  clearTimeout(mtDel);mtDel=0;clearTimeout(mtT);
  try{const j=await api("POST",{action:"delMatch",mid:mc.id,rev:mc.rev});if(j.status===409&&j.m){mc.m=clone(j.m);mc.rev=j.m.rev;renderMatch();return toast("Someone else updated this match just now: check it, then delete again.",1)}
   S.mt=S.mt.filter(x=>x.id!==mc.id);mc=null;showTab("scores");renderEvent();toast("Deleted.")}catch(err){if(!err.silent)toast(err.message,1)}return}
 if(a==="st")return change(x=>{x.st=b.dataset.v},1);
 // cricket
 if(a==="inn")return change(x=>{x.sc.i=v});
 if(a==="inn2")return change(x=>{x.sc.i=1;if(x.st==="up")x.st="live"});
 if(a==="run"||a==="ext"||a==="wkt"){const I=curInn(m),over=I.w>=10||I.b>=sc.ov*6;
  if(over&&a!=="ext")return toast(sc.i===0?"This innings is complete: start the 2nd innings, or correct the numbers below.":"This innings is complete. Correct the numbers below if needed.",1);
  return change(x=>{const J=curInn(x);if(a==="run"){J.r+=v;J.b++}else if(a==="ext")J.r+=v;else{J.w=Math.min(10,J.w+1);J.b++}if(x.st==="up")x.st="live"})}
 // running scores
 if(a==="pt")return change(x=>{x.sc[k]=Math.max(0,x.sc[k]+v);if(x.st==="up")x.st="live"});
 if(a==="per")return change(x=>{x.sc.per=b.dataset.v;if(b.dataset.v==="Penalties"){if(x.sc.pa==null)x.sc.pa=0;if(x.sc.pb==null)x.sc.pb=0}});
 if(a==="pen")return change(x=>{const f="p"+k;x.sc[f]=Math.max(0,(x.sc[f]||0)+v)});
 // sets: a set that is won starts the next one, unless the match is over
 if(a==="set")return change(x=>{const s=x.sc.s,c=s[s.length-1],j=k==="a"?0:1;c[j]=Math.max(0,c[j]+v);if(x.st==="up")x.st="live";
  if(v>0&&EKM.setWin(c,x.sc.to)>=0){const w=EKM.setsWon(x.sc);if(Math.max(...w)<Math.ceil(x.sc.bo/2))s.push([0,0])}});
 if(a==="setnew")return change(x=>{x.sc.s.push([0,0])});
 if(a==="setdel")return change(x=>{if(x.sc.s.length>1)x.sc.s.pop()});
 // tennis: 0-15-30-40, deciding point at deuce, so the 4th point wins the game
 if(a==="tp")return change(x=>{const j=k==="a"?0:1;if(x.sc.p[j]>=3){x.sc.g[j]++;x.sc.p=[0,0]}else x.sc.p[j]++;if(x.st==="up")x.st="live"});
 if(a==="tg")return change(x=>{const j=k==="a"?0:1;x.sc.g[j]=Math.max(0,x.sc.g[j]+v)});
 if(a==="tpr")return change(x=>{x.sc.p=[0,0]});
 // races
 if(a==="radd")return change(x=>{const used=x.sc.r.map(y=>y.n);x.sc.r.push({n:TN.find(n=>!used.includes(n))||TN[0],p:"",v:""})});
 if(a==="rdel")return change(x=>{x.sc.r.splice(v,1)});
});
mbox.addEventListener("change",e=>{const t=e.target,f=t.dataset.mf;if(!f||!mc)return;const m=mc.m,sc=m.sc,v=t.value,n=+v;
 if(f==="name"||f==="note"||f==="div"||f==="a"||f==="b"){m[f]=v.trim();if(f==="name")m.fin=EKM.isFinal(m.name);queueSave();return renderMatch()}
 if(f==="ir"||f==="iw"||f==="io")return change(x=>{const J=curInn(x);if(f==="ir")J.r=Math.max(0,Math.round(n)||0);if(f==="iw")J.w=Math.min(10,Math.max(0,Math.round(n)||0));
  if(f==="io"){const mt=/^(\d+)(?:\.(\d))?$/.exec(v.trim());if(mt)J.b=(+mt[1])*6+Math.min(5,+(mt[2]||0));else toast("Overs like 4.2 (4 overs and 2 balls).",1)}});
 if(f==="bat")return change(x=>{x.sc.bat=v==="b"?"b":"a"});
 if(f==="ov"||f==="to"||f==="first"||f==="bo")return change(x=>{x.sc[f]=Math.max(1,Math.round(n)||1)});
 if(f==="unit")return change(x=>{x.sc.unit=v==="m"?"m":"time"});
 if(f==="rn"||f==="rp"||f==="rv"){const r=sc.r[+t.dataset.i];if(!r)return;r[f==="rn"?"n":f==="rp"?"p":"v"]=v.trim();queueSave();return renderMatch()}
});

/* ---------- Adjust scores ---------- */
function adjOptions(){   // same order as the picker: Batch Money Collection, Overall awards, Cheering, other entries, then the days
 const M=slotMap(),o=(id,t)=>`<option value="${esc(id)}">${esc(t)}</option>`,g={};EK.order.forEach(e=>(g[e.d]=g[e.d]||[]).push(e));
 return `<optgroup label="Batch Money Collection">${SLOTS.filter(x=>x.g==="bmc").map(x=>o(M.of[x.id],x.name)).join("")}</optgroup>`+
  `<optgroup label="Overall awards">${RULES.AWARDS.map(a=>o(a.id,a.name)).join("")}</optgroup>`+
  `<optgroup label="Cheering">${SLOTS.filter(x=>x.g==="cheer").map(x=>o(M.of[x.id],"Cheering — "+dlabel(x.date))).join("")}</optgroup>`+
  (M.other.length?`<optgroup label="Other points">${M.other.map(id=>o(id,S.ev[id].name||"Points entry")).join("")}</optgroup>`:"")+
  DAYS.map(d=>`<optgroup label="${dlabel(d)}">${g[d].map(e=>o(e.id,nm(e)+" — "+EK.cat(e))).join("")}</optgroup>`).join("");
}
const evName=id=>id?meta(id).name:"General (not tied to an event)";
function renderAdjust(keepForm){
 const box=$("#t-adjust"),prev=keepForm&&box.querySelector("#aj-ev")?{ev:$("#aj-ev").value,n:$("#aj-n").value,p:$("#aj-p").value,note:$("#aj-note").value}:null;
 const list=S.adj.slice().sort((a,b)=>(b.at||0)-(a.at||0));
 const tot={};S.adj.forEach(a=>tot[a.n]=(tot[a.n]||0)+a.pts);
 box.innerHTML=`<div class="card"><button class="back" data-aj="back">← Back to scores</button><h2>Adjust scores</h2>
  <p class="hint">Add or take away points for a team: penalties, cheering, corrections. An adjustment counts in the standings straight away, whatever the event’s status, and shows with the event on the website.</p>
  <label>Event<select id="aj-ev"><option value="">General (not tied to an event)</option>${adjOptions()}</select></label>
  <label>Team<select id="aj-n">${teamOpts("","Choose a team…")}</select></label>
  <label>Points<input id="aj-p" type="number" step="any" placeholder="e.g. 10 or -6"></label>
  <label>Reason<input id="aj-note" list="adjnotes" maxlength="120" placeholder="e.g. Walkover, Cheering (12 Dec)"></label>
  <button class="btn pri" data-aj="add">Add adjustment</button></div>
 <div class="card"><h3>Adjustments so far</h3>
  ${Object.keys(tot).length?`<p class="hint">Net per team: ${Object.keys(tot).map(n=>`${esc(n)} ${sgn(tot[n])}`).join(" · ")}</p>`:""}
  ${list.length?list.map(a=>`<div class="aj"><div><b class="${a.pts<0?"neg":"pos"}">${sgn(a.pts)}</b> ${esc(a.n)}<small>${esc(evName(a.ev))}${a.note?" · "+esc(a.note):""} · ${tlabel(a.at)}</small></div><button class="x" data-aj="del" data-id="${esc(a.id)}" aria-label="Delete adjustment">${adjDel===a.id?"✓?":"×"}</button></div>`).join(""):`<p class="hint">None yet.</p>`}</div>`;
 const ev=prev?prev.ev:(cur?cur.id:"");$("#aj-ev").value=ev;if($("#aj-ev").value!==ev)$("#aj-ev").value="";
 if(prev){$("#aj-n").value=prev.n;$("#aj-p").value=prev.p;$("#aj-note").value=prev.note}
}
$("#t-adjust").addEventListener("click",async e=>{
 const b=e.target.closest("[data-aj]");if(!b)return;const a=b.dataset.aj;
 if(a==="back")return showTab("scores");
 if(a==="add"){
  const adj={ev:$("#aj-ev").value,n:$("#aj-n").value,pts:$("#aj-p").value===""?null:+$("#aj-p").value,note:$("#aj-note").value.trim()};
  if(!adj.n)return toast("Choose a team.",1);if(!adj.pts||!isFinite(adj.pts))return toast("Enter the points (not 0). Use a minus sign to take points away.",1);
  b.disabled=true;
  try{const j=await api("POST",{action:"addAdj",adj});S.adj.push(j.adj);$("#aj-p").value="";$("#aj-note").value="";renderAdjust(true);toast(`${sgn(j.adj.pts)} for ${j.adj.n} added. The website shows it within about 10 seconds.`)}
  catch(err){if(!err.silent)toast(err.message,1)}finally{b.disabled=false}
 }
 if(a==="del"){const id=b.dataset.id;
  if(adjDel!==id){adjDel=id;renderAdjust(true);setTimeout(()=>{if(adjDel===id){adjDel="";if(tab==="adjust")renderAdjust(true)}},4000);return}
  adjDel="";
  try{await api("POST",{action:"delAdj",aid:id});S.adj=S.adj.filter(x=>x.id!==id);renderAdjust(true);toast("Adjustment deleted.")}catch(err){if(!err.silent)toast(err.message,1)}
 }
});

/* ---------- notice board: news and changes shown at the top of the main site's schedule page (the 5 newest) ---------- */
let nbDel="";
function renderNotices(keepForm){
 const box=$("#t-notes"),prev=keepForm&&box.querySelector("#nb-t")?{t:$("#nb-t").value,i:$("#nb-i").checked}:null;
 const l=S.notes.slice().sort((a,b)=>(b.at||0)-(a.at||0)),td=today(),n=l.filter(x=>new Date(x.at).toLocaleDateString("en-CA")===td).length;
 box.innerHTML=`<div class="card"><h3>Notice board</h3>
  <p class="hint">Shows at the top of the main site’s schedule page, newest first: the 5 newest notices are on the site. A new notice appears within about 10 seconds.</p>
  <label>Notice<textarea id="nb-t" maxlength="280" rows="3" placeholder="e.g. Rangotsav moves to 10:00 AM in the Main Auditorium."></textarea></label>
  <p class="hint nbc"><span id="nb-c">0</span> / 280</p>
  <label class="chk"><input type="checkbox" id="nb-i"> Important: highlight it in red</label>
  <button class="btn pri" data-nb="add">Post notice</button></div>
 <div class="card"><h3>Posted</h3><p class="hint">Today: ${n} notice${n===1?"":"s"}. <span class="nbon">●</span> = on the main site now.</p>
  ${l.length?l.map((x,i)=>`<div class="nbi${x.imp?" imp":""}"><div><small>${i<5?'<b class="on">●</b> ':""}${tlabel(x.at)}${x.imp?' · <b class="im">Important</b>':""}</small><p>${esc(x.text)}</p></div><button class="x" data-nb="del" data-id="${esc(x.id)}" aria-label="Delete notice">${nbDel===x.id?"✓?":"×"}</button></div>`).join(""):`<p class="hint">No notices yet.</p>`}</div>`;
 if(prev){$("#nb-t").value=prev.t;$("#nb-i").checked=prev.i}
 $("#nb-c").textContent=$("#nb-t").value.length;
}
$("#t-notes").addEventListener("input",e=>{if(e.target.id==="nb-t")$("#nb-c").textContent=e.target.value.length});
$("#t-notes").addEventListener("click",async e=>{
 const b=e.target.closest("[data-nb]");if(!b)return;
 if(b.dataset.nb==="add"){
  const note={text:$("#nb-t").value.trim(),imp:$("#nb-i").checked};if(!note.text)return toast("Write the notice first.",1);
  b.disabled=true;
  try{const j=await api("POST",{action:"addNote",note});S.notes.push(j.note);$("#nb-t").value="";$("#nb-i").checked=false;renderNotices(true);toast("Posted. The main site shows it within about 10 seconds.")}
  catch(err){if(!err.silent)toast(err.message,1)}finally{b.disabled=false}
 }
 if(b.dataset.nb==="del"){const id=b.dataset.id;
  if(nbDel!==id){nbDel=id;renderNotices(true);setTimeout(()=>{if(nbDel===id){nbDel="";if(tab==="notes")renderNotices(true)}},4000);return}
  nbDel="";
  try{await api("POST",{action:"delNote",nid:id});S.notes=S.notes.filter(x=>x.id!==id);renderNotices(true);toast("Notice deleted.")}catch(err){if(!err.silent)toast(err.message,1)}
 }
});

/* ---------- superpowers ---------- */
function renderPowers(){const c=cfgDraft;
 $("#t-powers").innerHTML=`<div class="card"><h3>Superpowers</h3><p class="hint">The team chosen here appears under “Allotted to” on the website.</p>
 ${SP.map(p=>`<label class="row pw"><span>${esc(p.n)}<small>${esc(p.e)}</small></span><select data-pw="${esc(p.n)}"><option value="">Not allotted</option>${TN.map(n=>`<option value="${esc(n)}" ${c.powers[p.n]===n?"selected":""}>${esc(n)}</option>`).join("")}</select></label>${p.n==="ENIGMA"?`<label class="chk"><input type="checkbox" id="enig" ${c.enigma?"checked":""}> Enigma is active: hide ${esc(c.powers.ENIGMA||"the holder")}’s scores on the website</label>`:""}`).join("")}
 <button class="btn pri" data-cfg="save">Save superpowers</button></div>
 <div class="card"><h3>Passcode</h3><p class="hint">To change it: Vercel → this project → Settings → Environment Variables → ADMIN_PASSCODE, then redeploy. Everyone using the old passcode is logged out.</p></div>`}
{const el=$("#t-powers");
 el.addEventListener("change",e=>{const t=e.target,c=cfgDraft;
  if(t.dataset.pw!==undefined){c.powers[t.dataset.pw]=t.value;if(t.dataset.pw==="ENIGMA")renderPowers()}else if(t.id==="enig")c.enigma=t.checked});
 el.addEventListener("click",async e=>{if(!e.target.closest("[data-cfg]"))return;
  if(cfgDraft.enigma&&!cfgDraft.powers.ENIGMA)return toast("Choose who holds Enigma before switching it on.",1);
  try{const j=await api("POST",{action:"saveConfig",cfg:cfgDraft,rev:cfgDraft.rev});
   if(j.status===409){S.cfg=j.cfg||{};showTab(tab);return toast("Someone else changed these settings just now. They are reloaded: make your change again.",1)}
   S.cfg=j.cfg;showTab(tab);toast("Saved. The website updates within about 10 seconds.")}catch(err){if(!err.silent)toast(err.message,1)}});
}
})();
