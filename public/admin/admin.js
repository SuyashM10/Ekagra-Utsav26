/* EKAGRA UTSAV’26 - scoring site (/admin).
   Scores tab: opens on Today (search, what is still to do, today's events and live days, recently opened); "All days" / "Points entries" open the full list.
   Picking an event (Batch Money Collection, Overall awards, Cheering, Ace of the Day, Surprise Event, or a day, then its event) loads its scoring card (rules.js: placings, special mentions, jackpot, marathon, direct points),
   plus optional live scores (teams, rounds, marks) for the LIVE tab. Save writes to /api/admin; the public site shows it within ~10 s.
   Adjust scores (from an event, filled in, or the top-bar button): manual +/- points for any team, tied to an event or general; they count at once.
   Standings tab: one table, as of now or the end of a day. Powers tab: who holds each power, Enigma on/off, categories kept off the main site.
   Notices tab: the notice board on the main site's schedule page (post, correct, delete).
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
/* fixed points entries, typed by hand: Batch Money Collection (no date), Cheering and Ace of the Day (one per festival day); surprise events and The Royal Deck are added one by one (below).
   Entries saved earlier with "+ New points entry" are recognised by name (and date) and keep their own id. */
const SLOTS=[{id:"xbmcelysium",g:"bmc",name:"Batch Money Collection ~ Elysium’26",m:/elysium/i,date:""},
 {id:"xbmcekagra",g:"bmc",name:"Batch Money Collection ~ Ekagra’26",m:/ekagra/i,date:""},
 ...DAYS.map(d=>({id:"xcheer"+d.replace(/-/g,""),g:"cheer",name:"Cheering ("+dparts(d).dm+")",date:d})),
 ...DAYS.map(d=>({id:"xace"+d.replace(/-/g,""),g:"ace",name:"Ace of the Day ("+dparts(d).dm+")",date:d}))];
/* Surprise events: as many as wanted, each added with "+ Add a surprise event", named freely (Surprise Event 1, Treasure Hunt…),
   with a date and each batch's points typed by hand. Id xsurn<time made>; the ones first saved by day (xsurYYYYMMDD,
   "Surprise Event (25 Dec)") are listed with them, oldest first, and can be renamed too. */
const isSur=id=>isX(id)&&EK.xgrp(id,S.ev[id])==="sur";
const surAt=id=>/^xsurn/.test(id)?parseInt(id.slice(5),36)||0:S.ev[id]&&S.ev[id].date?Date.parse(S.ev[id].date+"T00:00:00"):0;
const surList=()=>Object.keys(S.ev).filter(isSur).sort((a,b)=>surAt(a)-surAt(b)||(a<b?-1:1));
/* The Royal Deck: as many entries as wanted, each with a name of its own (shown under THE ROYAL DECK on the main site), a date
   and each batch's points. Id xdeckn<time made>; the one first saved by day (xdeckYYYYMMDD, "The Royal Deck (27 Dec)") is listed with them. */
const isDeck=id=>isX(id)&&EK.xgrp(id,S.ev[id])==="deck";
const deckAt=id=>/^xdeckn/.test(id)?parseInt(id.slice(6),36)||0:S.ev[id]&&S.ev[id].date?Date.parse(S.ev[id].date+"T00:00:00"):0;
const deckList=()=>Object.keys(S.ev).filter(isDeck).sort((a,b)=>deckAt(a)-deckAt(b)||(a<b?-1:1));
const deckNm=r=>{const n=(r&&r.name||"").trim();return n&&!/^the royal deck\s*(\(\s*\d{1,2}\s+[a-z]{3,9}\.?\s*\))?$/i.test(n)?n:""};   // its own name ("" for the plain day name)
/* Misconduct: like The Royal Deck, entries added one by one, each with its own heading (shown under MISCONDUCT on the main site; empty: "Misconduct"),
   a date and each batch's points, plus or minus. Id xmisn<time made>. */
const isMis=id=>isX(id)&&EK.xgrp(id,S.ev[id])==="mis";
const misAt=id=>/^xmisn/.test(id)?parseInt(id.slice(5),36)||0:S.ev[id]&&S.ev[id].date?Date.parse(S.ev[id].date+"T00:00:00"):0;
const misList=()=>Object.keys(S.ev).filter(isMis).sort((a,b)=>misAt(a)-misAt(b)||(a<b?-1:1));
const misNm=r=>{const n=(r&&r.name||"").trim();return n&&!/^misconduct\s*(\(\s*\d{1,2}\s+[a-z]{3,9}\.?\s*\))?$/i.test(n)?n:""};
const MISHINT="A heading is optional: if given, it shows on the main site under MISCONDUCT in place of the word Misconduct. Check the date and type each batch’s points: minus for a deduction, plus if points are given back. They count in the standings as soon as they are saved.";
const DECKHINT="Give it a name (shown under THE ROYAL DECK on the main site), check the date and type each batch’s points (minus for deductions). They count in the standings as soon as they are saved.";
/* Cheering and Ace of the Day: the picker lists the days already saved (newest first) under "+ Add …"; adding opens today's
   (or the nearest day not saved yet) and the Day list on the card moves it to another day. Names stay "Cheering (25 Dec)". */
const DAYG={cheer:"cheering",ace:"Ace of the Day"};
const dayAdd=g=>{const M=slotMap(),l=SLOTS.filter(x=>x.g===g),free=l.filter(x=>!S.ev[M.of[x.id]]),t=today();
 const pick=free.find(x=>x.date===t)||free.filter(x=>x.date<t).pop()||free.find(x=>x.date>t)||l.find(x=>x.date===t)||l[l.length-1];return pick?M.of[pick.id]:""};
function switchDay(d){   // a cheering / Ace of the Day entry not saved yet goes to another day, with the points typed so far
 const sl=slotOf(cur.id),to=sl&&SLOTS.find(x=>x.g===sl.g&&x.date===d);if(!to)return;const id=slotMap().of[to.id];if(id===cur.id)return;
 const keep=clone(cur.rec.dp||{}),had=Object.values(keep).some(v=>v!==""&&v!=null),was=dirty;dirty=false;   // nothing saved under the old day: nothing to lose
 if(!openEvent(id)){dirty=was;return}
 if(S.ev[id])return toast(SLNAME[sl.g]+" for "+dparts(d).dm+" is already saved: it is open now."+(had?" The points you typed were not moved.":""),had);
 if(had){cur.rec.dp=keep;setDirty(true);renderEvent()}
}
const surNext=()=>{const used=new Set(surList().map(k=>(S.ev[k].name||"").trim().toLowerCase()));let n=surList().length+1;while(used.has("surprise event "+n))n++;return "Surprise Event "+n};
const SLOTID=new Set(SLOTS.map(x=>x.id));
const SURHINT="Type each batch’s points for this surprise event (minus for deductions). They count in the standings as soon as they are saved.";
const SLHINT={bmc:"No date or time. Type each team’s points: they count in the standings as soon as they are saved.",cheer:"Cheering points for this day, typed by hand. They count in the standings as soon as they are saved.",ace:"Ace of the Day points for this day, typed by hand. They count in the standings as soon as they are saved.",deck:"The Royal Deck points for this day, typed by hand (minus for deductions). They count in the standings as soon as they are saved.",sur:"Surprise Event points for this day, typed by hand. They count in the standings as soon as they are saved."};
const SLNAME={bmc:"Batch Money Collection",cheer:"Cheering",ace:"Ace of the Day",deck:"The Royal Deck",sur:"Surprise Event",mis:"Misconduct"};
function slotMap(){   // slot → id it is saved under; id → slot; saved entries that are not a slot
 const of={},back={},taken=new Set(),xs=Object.keys(S.ev).filter(k=>isX(k)&&!SLOTID.has(k)&&!isSur(k)&&!isDeck(k)&&!isMis(k));   // surprise events, The Royal Deck and Misconduct are listed on their own
 const fits=(sl,r)=>{const n=r.name||"";return sl.g==="bmc"?/batch\s*money/i.test(n)&&sl.m.test(n):sl.g==="ace"?/^ace of the day/i.test(n)&&r.date===sl.date:sl.g==="sur"?/^surprise event/i.test(n)&&r.date===sl.date:/^cheer/i.test(n)&&r.date===sl.date};
 SLOTS.forEach(sl=>{const k=S.ev[sl.id]?sl.id:xs.find(o=>!taken.has(o)&&fits(sl,S.ev[o]))||sl.id;taken.add(k);of[sl.id]=k;back[k]=sl});
 return{of,back,other:xs.filter(k=>!taken.has(k))};
}
const slotOf=id=>slotMap().back[id];
const teamOpts=(v,blank,sp,div)=>`<option value="">${blank||"—"}</option>`+TNs(sp,div).concat(v&&!TNs(sp,div).includes(v)?[v]:[]).map(n=>`<option value="${esc(n)}" ${v===n?"selected":""}>${esc(n)}</option>`).join("");   // sp, div: the teams of that sport's division (match teams only, never placings); v is kept if it is not one of them
/* the teams a sport and division's matches and fixtures can have: the batches, with SQUADS (data.js) in place of their batch:
   Men's volleyball has SOS 1 and SOS 2 (INV) where Super Giants of Saveetha would be */
const TNs=(sp,div)=>{const q=sp&&SQUADS[sp];if(!q||(q.div&&div!==q.div))return TN.slice();const k=Object.keys(q.t);return TN.flatMap(n=>n===q.in?k:[n])};
const sqHint=(sp,div)=>{const q=sp&&SQUADS[sp];return q&&(!q.div||div===q.div)?`<p class="hint">${esc(Object.keys(q.t).join(" and "))} are SOS’s two teams here. Whichever of them finishes 1st, 2nd or 3rd, the placing and its points go to ${esc(q.in)}.</p>`:""};
const meta=(id,rec)=>{
 const e=EK.byId[id];if(e){const r=rec||S.ev[id]||{},x=[r.en||EK.en(e),EK.surEv(e)&&r.ttl].filter(Boolean);return{name:nm(e)+x.map(v=>" · "+v).join(""),cat:EK.cat(e),d:e.d,t:e.t,c:e.c}}   // its English name (Tamil events) and a surprise event's own name after it
 const a=RULES.awardById[id];if(a)return{name:a.name,cat:CATS[a.c].n+" · Overall awards",d:"",t:"",c:a.c};
 const sl=slotOf(id);if(sl)return sl.g==="bmc"?{name:sl.name,cat:"Batch Money Collection",d:"",t:"",c:4}:{name:sl.name,title:SLNAME[sl.g],cat:dlong(sl.date),d:"",t:"",c:4};
 if(isSur(id)){rec=rec||S.ev[id]||{};return{name:rec.name||"Surprise Event",cat:"Surprise Event"+(rec.date?" · "+dlong(rec.date):""),d:rec.date||"",t:"",c:4}}
 if(isDeck(id)){rec=rec||S.ev[id]||{};return{name:deckNm(rec)||"The Royal Deck",cat:"The Royal Deck"+(rec.date?" · "+dlong(rec.date):""),d:rec.date||"",t:"",c:4}}
 if(isMis(id)){rec=rec||S.ev[id]||{};return{name:misNm(rec)||"Misconduct",cat:"Misconduct"+(rec.date?" · "+dlong(rec.date):""),d:rec.date||"",t:"",c:4}}
 rec=rec||S.ev[id]||{};return{name:rec.name||"Points entry",cat:"Other points (not on the schedule)",d:rec.date||"",t:"",c:4};
};
const freshCard=id=>clone(isX(id)?RULES.directCard():isA(id)?RULES.awardById[id].card:RULES.cardFor(EK.byId[id]));
function blank(id){
 const r={st:"up",venue:"",time:"",teams:TN.map(n=>({n,time:""})),rounds:[{name:"Round 1",time:"",live:false,who:null,sc:{}}],manual:false,place:{},bonus:[]};
 if(isX(id))Object.assign(r,{st:"done",teams:[],rounds:[]});
 {const sl=slotOf(id);if(sl)Object.assign(r,{custom:true,name:sl.name,date:sl.date})}
 if(isSur(id))Object.assign(r,{custom:true,name:surNext(),date:today()});   // a new surprise event: the next number and today, both can be changed
 if(isDeck(id)||isMis(id))Object.assign(r,{custom:true,name:"",date:today()});   // a new Royal Deck entry: its name typed, today (can be changed)
 if(isA(id)){const a=RULES.awardById[id];Object.assign(r,{st:"done",award:true,name:a.name,cat:a.c,teams:[],rounds:[]})}
 return r;
}
/* fills in the event's current card and the selections it needs; moves records saved before cards to the card format */
function prepare(id,r){
 const old=r.card?JSON.stringify(r.card):null,c=freshCard(id);r.card=c;
 const D=EKS.divsOf(c),len=c.mode==="place"||c.mode==="marathon"?c.pts.length:0;
 r.res=r.res||{};D.forEach(d=>{const a=Array.isArray(r.res[d])?r.res[d]:[];r.res[d]=Array.from({length:len},(_,i)=>a[i]||"")});
 r.aw=r.aw||{};r.jp=r.jp||{};D.forEach(d=>{const j=r.jp[d]||{};r.jp[d]={t:Array.isArray(j.t)?j.t:[],dd:j.dd||"",ff:j.ff||""}});
 {const o=r.sh||{};r.sh={};if(c.mode==="place")D.forEach(d=>{r.sh[d]=Array.from({length:len},(_,i)=>Array.isArray((o[d]||[])[i])?o[d][i].slice():[])})}   // shared placings: the other batches in each place
 r.qf=r.qf||{};(c.qf||[]).forEach(q=>{if(!Array.isArray(r.qf[q.k]))r.qf[q.k]=[]});   // qualifiers: the batches ticked
 r.dp=r.dp||{};r.cx=r.cx||{};r.mx=r.mx||{b30:"",att:{}};r.mx.att=r.mx.att||{};
 let changed=old!==null&&old!==JSON.stringify(c);
 if(c.nomk&&((r.rounds||[]).length||(r.teams||[]).length)){if(r.at||r.rev)changed=true;r.rounds=[];r.teams=[]}   // placings only (கருத்துக் கச்சேரி – இறுதிச்சுற்று): no marks rounds
 if(old===null&&(r.at||r.rev)){   // saved before scoring cards existed: carry the result over
  const lg=EKS.computeEvent(Object.assign({},r,{card:undefined}),S.cfg);
  if(c.mode==="direct"){lg.lines.forEach(l=>{if(l.kind==="direct")r.dp[l.n]=(r.dp[l.n]||0)+l.pts});if(r.pm==="marks")r.rounds=isX(id)?[]:[{name:"Round 1",time:"",live:false,who:null,sc:{}}]}
  else if(c.mode==="place"&&D.length===1)lg.rows.filter(x=>x.rank).forEach(x=>{if(x.rank<=len&&!r.res[""][x.rank-1])r.res[""][x.rank-1]=x.n});
  r.pm="";changed=true;
 }
 if(isX(id))r.teams=r.teams||[];
 return changed;
}

let KEY="",S={ev:{},cfg:{},adj:[],notes:[],mt:[],kt:[]},cur=null,dirty=false,saving=false,clearArm=0,conflictRec=undefined,cfgDraft=null,tab="scores",liveOpen=false,adjDel="",view="home";   // view: "home" (Today) or "event" (an event open)

/* ---------- talking to the API ---------- */
async function api(method,body){
 const r=await fetch("/api/admin",{method,cache:"no-store",headers:Object.assign({"x-admin-key":KEY},body?{"Content-Type":"application/json"}:{}),body:body?JSON.stringify(body):undefined});
 let j={};try{j=await r.json()}catch(e){}
 if(r.status===401){logout("Wrong passcode. Please enter it again.");const e=new Error("Wrong passcode");e.silent=1;throw e}
 if(!r.ok&&r.status!==409)throw new Error(j.error||("The server answered "+r.status+". Try again."));
 j.status=r.status;return j;
}
async function refresh(){const j=await api("GET");S={ev:j.ev||{},cfg:j.cfg||{},adj:j.adj||[],notes:j.notes||[],mt:j.mt||[],kt:j.kt||[]}}
const takeLists=j=>{if(j&&Array.isArray(j.mt))S.mt=j.mt;if(j&&Array.isArray(j.kt))S.kt=j.kt};   // answers that touch a knockout fixture carry every match and fixture
/* a change that would clear later matches of a fixture that were already played: the server lists them, the scorer decides */
const askClear=l=>confirm("This changes who plays in a later match that already has a result, so that result will be cleared:\n\n• "+l.join("\n• ")+"\n\nContinue?");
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
 view="home";showTab("scores");
}
/* ---------- live days: one switch shows a whole day of Akshara, Kalakrithi or Alankara (or Indoor events, Athletics, Esports) as LIVE on the main site.
   The switches sit on Today (today's) and at the top of each day in the event list, each with that day's time and venue. ---------- */
let ldBusy=false,ldEd="",ldDraft=null;   // ldEd: the live day whose time and venue are open; ldDraft: what is typed there, not saved yet
const ldName=x=>x.n+(x.day?" · "+x.day:"");
const ldOfDate=d=>EK.days.filter(x=>x.d===d||x.ids.some(i=>EK.byId[i]&&EK.byId[i].d===d));   // a group (Esports…) shows on each of its days
function ldBlock(d,title){
 const l=ldOfDate(d);if(!l.length)return"";const cfg=EKS.cfgOf(S.cfg);
 return `<div class="ldk">${title?`<p class="hlab">${title}</p>`:""}${l.map(x=>{const o=EK.dayOn(cfg.live,x.k),tv=cfg.ldv[x.k],ed=ldEd===x.k,tvs=tv?[tv.time,tv.venue].filter(Boolean).join(" · "):"";
  return `<div class="ldr${o?" on":""}"><button class="ldb${o?" on":""}" data-ld="${x.k}" aria-pressed="${o}"><span>${esc(ldName(x))}<small>${o?"Live on the website now: tap to turn off":"Tap to show the whole day as live"}</small></span><i>${o?"LIVE":"OFF"}</i></button>
   <button class="ldtv${tv?" set":""}" data-ldedit="${x.k}" aria-expanded="${ed}"><span>${tvs?esc(tvs):"Time and venue of the day"}</span><i class="cv" aria-hidden="true"></i></button>${ed?ldForm(x,cfg):""}</div>`}).join("")}</div>`;
}
function ldForm(x,cfg){const v=ldDraft&&ldDraft.k===x.k?ldDraft:cfg.ldv[x.k]||{time:"",venue:""},set=!!cfg.ldv[x.k];
 return `<div class="ldv"><p class="hint">Shown on the website for every event of ${esc(ldName(x))}. An event with its own time or venue (in its screen) keeps its own.</p>
  <label>Time<input data-ldf="time" value="${esc(v.time||"")}" maxlength="60" placeholder="e.g. 9:00 AM – 5:00 PM"></label>
  <label>Venue<input data-ldf="venue" value="${esc(v.venue||"")}" maxlength="120" placeholder="e.g. Main Auditorium"></label>
  <div class="ldva"><button class="btn pri" data-lds="${x.k}">Save time and venue</button>${set?`<button class="btn" data-ldx="${x.k}">Clear</button>`:""}</div></div>`}
const ldRedraw=()=>{if(pk.open)renderPicker();else if(view==="home")renderHome()};
/* saves the settings with one change; someone else's save just now is taken in and the change made again on it */
async function ldSend(change){
 const send=()=>{const c=Object.assign(EKS.cleanCfg(S.cfg),{rev:S.cfg.rev||0});Object.keys(c.live).forEach(q=>{if(!EK.dayOn(c.live,q))delete c.live[q]});   // drop days that have run out
  change(c);return api("POST",{action:"saveConfig",cfg:c,rev:c.rev})};
 let j=await send();if(j.status===409){S.cfg=j.cfg||{};j=await send()}
 if(j.status===409)throw new Error("The settings are being changed right now. Tap it again.");
 S.cfg=j.cfg;return j;
}
{const ts=$("#t-scores");
 ts.addEventListener("input",e=>{const f=e.target.dataset&&e.target.dataset.ldf;if(!f||!ldEd)return;const r=e.target.closest(".ldv");
  ldDraft={k:ldEd,time:r.querySelector('[data-ldf="time"]').value,venue:r.querySelector('[data-ldf="venue"]').value}});
 ts.addEventListener("click",async e=>{
  const te=e.target.closest("[data-ldedit]");if(te){const k=te.dataset.ldedit;ldEd=ldEd===k?"":k;ldDraft=null;return ldRedraw()}
  const sv=e.target.closest("[data-lds],[data-ldx]");
  if(sv&&!ldBusy){const clear=sv.hasAttribute("data-ldx"),k=clear?sv.dataset.ldx:sv.dataset.lds,x=EK.days.find(d=>d.k===k);if(!x)return;const r=sv.closest(".ldv");
   const time=clear?"":r.querySelector('[data-ldf="time"]').value.trim().slice(0,60),venue=clear?"":r.querySelector('[data-ldf="venue"]').value.trim().slice(0,120);
   ldBusy=true;sv.disabled=true;
   try{await ldSend(c=>{if(time||venue)c.ldv[k]={time,venue};else delete c.ldv[k]});ldDraft=null;ldEd="";
    toast(time||venue?`${ldName(x)}: ${[time,venue].filter(Boolean).join(" · ")}. Every event of that day shows it on the website within about 10 seconds.`:`${ldName(x)}: time and venue cleared. Its events show their own again.`)}
   catch(err){if(!err.silent)toast(err.message,1)}finally{ldBusy=false;ldRedraw()}return}
  const b=e.target.closest("[data-ld]");if(!b||ldBusy)return;
  const k=b.dataset.ld,x=EK.days.find(d=>d.k===k),on=!EK.dayOn(EKS.cfgOf(S.cfg).live,k);
  ldBusy=true;b.disabled=true;
  try{await ldSend(c=>{if(on)c.live[k]=Date.now();else delete c.live[k]});   // someone saved the settings just now: the switch is applied to theirs
   toast(on?`${ldName(x)} is live on the website within about 10 seconds.`:`${ldName(x)} is no longer live.`)}
  catch(err){if(!err.silent)toast(err.message,1)}finally{ldBusy=false;ldRedraw()}});
}
{const k=store.get("ek-admin-key");if(k){KEY=k;$("#le").textContent="Opening…";api("POST",{action:"check"}).then(()=>{$("#le").textContent="";start()}).catch(e=>{if(!e.silent)$("#le").textContent=e.message})}}

/* ---------- tabs (Adjust scores opens from the top-bar button) ---------- */
document.querySelector(".tabs").onclick=e=>{const b=e.target.closest("[data-tab]");if(b)showTab(b.dataset.tab)};
$("#adjcta").onclick=()=>openAdjust("");
function showTab(t){tab=t;document.querySelectorAll(".tabs button").forEach(b=>b.classList.toggle("on",b.dataset.tab===t));
 ["scores","stand","powers","adjust","notes","match"].forEach(x=>$("#t-"+x).hidden=x!==t);$("#save").hidden=false;$("#bar").hidden=!(t==="scores"&&view==="event"&&cur&&!pk.open||t==="match");if(t==="scores")paintScores();if(t==="scores"&&cur)setDirty(dirty);$("#adjcta").classList.toggle("on",t==="adjust");
 if(t==="powers"){holdDraft=new Set(EKS.cfgOf(S.cfg).hold);cfgDraft=Object.assign(EKS.cleanCfg(S.cfg),{rev:S.cfg.rev||0});SP.forEach(p=>{if(!(p.n in cfgDraft.powers))cfgDraft.powers[p.n]=p.team||""});renderPowers()}
 if(t==="adjust")renderAdjust();
 if(t==="notes")renderNotices();
 if(t==="stand"){renderStand();refresh().then(()=>{if(tab==="stand")renderStand()}).catch(e=>{if(!e.silent)toast(e.message,1)})}   // show at once, then with everyone's latest saves
 if(t==="match")renderMatch();
 scrollTo({top:0});
}

/* ---------- event picker: Batch Money Collection, Overall awards, Cheering, Ace of the Day, The Royal Deck, Surprise Event, then the days; one section opens at a time ---------- */
const pk={open:false,g:""};
const stOf=id=>{const r=S.ev[id];return!r?"":r.award?"done":r.st==="live"?"live":r.st==="done"?"done":r.soon?"soon":"saved"};
const MK={soon:["◷","Upcoming"],live:["●","Live"],done:["✓","Completed"],saved:["◦","Saved"]};
const mk=id=>{const v=MK[stOf(id)];return v?`<i class="pm ${stOf(id)}" title="${v[1]}" aria-label="${v[1]}">${v[0]}</i>`:`<i class="pm"></i>`};
const ICON={bmc:'<path d="M3.5 7.5h15a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2zM5.5 7.5l9-3.5 1.4 3.5M16 13.5h2"/>',
 aw:'<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
 cheer:'<path d="M4 10v4h3l6 4.5v-13L7 10zM16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/>',
 ace:'<path d="M12 3.5C9.6 7 5 9.4 5 13.2a3.4 3.4 0 0 0 5.9 2.3L10 20.5h4l-.9-5a3.4 3.4 0 0 0 5.9-2.3c0-3.8-4.6-6.2-7-9.7z"/>',
 deck:'<path d="M8.5 6.5h7a1.5 1.5 0 0 1 1.5 1.5v11a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 19V8a1.5 1.5 0 0 1 1.5-1.5zM7 17.5l-2.4-.7a1.5 1.5 0 0 1-1-1.8L6.2 5.5M17 17.5l2.4-.7a1.5 1.5 0 0 0 1-1.8L17.8 5.5M12 10.5l1.6 2.5L12 15.5 10.4 13z"/>',
 mis:'<path d="M12 4 21 19.5H3zM12 10v4.5M12 17v.3"/>',
 sur:'<path d="M9 9.2a3 3 0 1 1 4.3 2.7c-.8.4-1.3 1.1-1.3 2v.6M12 17.6v.4M18 3.5l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z"/>',other:'<path d="M12 5v14M5 12h14"/>'};
const dchip=d=>{const p=dparts(d);return `<span class="dc${d===today()?" now":""}" aria-hidden="true"><small>${p.wd}</small><b>${p.day}</b><small>${p.mon}</small></span>`};
const ichip=k=>`<span class="dc sym" aria-hidden="true"><svg viewBox="0 0 24 24">${ICON[k]}</svg></span>`;
function info(id){   // what the closed picker shows for the open event
 const e=EK.byId[id];if(e)return{chip:dchip(e.d),title:nm(e),sub:EK.cat(e)+(e.t?" · "+EK.t12(e.t):"")};
 const a=RULES.awardById[id];if(a){const[c,w]=a.name.split(" · ");return{chip:ichip("aw"),title:c,sub:"Overall awards · "+(w||"")}}
 const sl=slotOf(id);if(sl){const p=sl.date&&dparts(sl.date);return sl.g==="bmc"?{chip:ichip("bmc"),title:sl.name,sub:"No date · points by hand"}:{chip:dchip(sl.date),title:SLNAME[sl.g],sub:p.long+", "+p.full}}
 const r=S.ev[id]||(cur&&cur.id===id?cur.rec:{});
 if(isSur(id))return{chip:r.date?dchip(r.date):ichip("sur"),title:r.name||"Surprise Event",sub:"Surprise Event"+(r.date?" · "+dparts(r.date).full:"")};
 if(isDeck(id))return{chip:r.date?dchip(r.date):ichip("deck"),title:deckNm(r)||"The Royal Deck",sub:"The Royal Deck"+(r.date?" · "+dparts(r.date).full:"")};
 if(isMis(id))return{chip:r.date?dchip(r.date):ichip("mis"),title:misNm(r)||"Misconduct",sub:"Misconduct"+(r.date?" · "+dparts(r.date).full:"")};
 return{chip:r.date?dchip(r.date):ichip("other"),title:r.name||"Points entry",sub:"Other points"+(r.date?" · "+dparts(r.date).full:"")};
}
function panelHTML(){
 const M=slotMap(),cid=cur&&cur.id,cd=cur&&EK.byId[cid]?EK.byId[cid].d:"";
 const row=(id,chip,title,sub)=>`<button class="pe${id===cid?" on":""}" data-pick="${esc(id)}">${chip}<span class="pn"><b>${esc(title)}</b>${sub?`<small>${esc(sub)}</small>`:""}</span>${mk(id)}</button>`;
 const sec=(g,chip,title,sub,body,cls)=>{const o=pk.g===g;return `<div class="pg${o?" open":""}${cls||""}"><button class="ph" data-g="${esc(g)}" aria-expanded="${o}">${chip}<span class="pn"><b>${title}</b><small>${sub}</small></span><i class="cv" aria-hidden="true"></i></button>${o?`<div class="pb">${body()}</div>`:""}</div>`};
 const bm=SLOTS.filter(x=>x.g==="bmc"),ch=SLOTS.filter(x=>x.g==="cheer"),ac=SLOTS.filter(x=>x.g==="ace"),dk=deckList(),su=surList(),mi=misList(),n=(k,one,many)=>k+" "+(k===1?one:many);
 let h=sec("bmc",ichip("bmc"),"Batch Money Collection","2 entries · no date · points by hand",()=>bm.map(x=>row(M.of[x.id],"",x.name,"Points by hand")).join(""));
 h+=sec("aw",ichip("aw"),"Overall awards",n(RULES.AWARDS.length,"category","categories")+" · counted at once",()=>RULES.AWARDS.map(a=>{const[c,w]=a.name.split(" · ");return row(a.id,"",c,w||"")}).join(""));
 // "+ Add" on top, then what is saved, newest first (no long list of empty days to scroll through)
 const add=(attr,title,sub)=>`<button class="pe padd" ${attr}><span class="dc sym" aria-hidden="true"><svg viewBox="0 0 24 24">${ICON.other}</svg></span><span class="pn"><b>${title}</b><small>${sub}</small></span></button>`;
 const days=(g,l)=>{const sv=l.filter(x=>S.ev[M.of[x.id]]).reverse();return{n:sv.length,body:()=>add(`data-addday="${g}"`,g==="cheer"?"Add cheering points":"Add Ace of the Day",(()=>{const sl=slotOf(dayAdd(g)),d=sl&&sl.date;return d?(d===today()?"Opens today":"Opens "+dparts(d).full)+" · the day can be changed":""})())+sv.map(x=>{const p=dparts(x.date);return row(M.of[x.id],dchip(x.date),p.long,p.full)}).join("")}};
 const dc=days("cheer",ch),da=days("ace",ac);
 h+=sec("cheer",ichip("cheer"),"Cheering",(dc.n?n(dc.n,"day","days")+" saved":"None yet")+" · points by hand",dc.body);
 h+=sec("ace",ichip("ace"),"Ace of the Day",(da.n?n(da.n,"day","days")+" saved":"None yet")+" · points by hand",da.body);
 h+=sec("deck",ichip("deck"),"The Royal Deck",(dk.length?n(dk.length,"entry","entries"):"None yet")+" · points by hand",()=>add("data-adddeck","Add The Royal Deck points","Give it a name, then each batch’s points")+dk.slice().reverse().map(id=>{const r=S.ev[id];return row(id,r.date?dchip(r.date):ichip("deck"),deckNm(r)||"The Royal Deck",r.date?dparts(r.date).full:"")}).join(""));
 h+=sec("sur",ichip("sur"),"Surprise Event",(su.length?n(su.length,"surprise event","surprise events"):"None yet")+" · points by hand",()=>add("data-addsur","Add a surprise event","Give it a name, then each batch’s points")+su.slice().reverse().map(id=>{const r=S.ev[id];return row(id,r.date?dchip(r.date):ichip("sur"),r.name||"Surprise Event",r.date?dparts(r.date).full:"")}).join(""));
 h+=sec("mis",ichip("mis"),"Misconduct",(mi.length?n(mi.length,"entry","entries"):"None yet")+" · plus or minus, by hand",()=>add("data-addmis","Add a misconduct entry","Each batch’s points; a heading if you like")+mi.slice().reverse().map(id=>{const r=S.ev[id];return row(id,r.date?dchip(r.date):ichip("mis"),misNm(r)||"Misconduct",r.date?dparts(r.date).full:"")}).join(""));
 if(M.other.length)h+=sec("other",ichip("other"),"Other points",n(M.other.length,"entry","entries")+" saved earlier",()=>M.other.map(id=>{const r=S.ev[id];return row(id,r.date?dchip(r.date):"",r.name||"Points entry",r.date?dparts(r.date).full:"")}).join(""));
 const g={};EK.order.forEach(e=>(g[e.d]=g[e.d]||[]).push(e));
 h+=`<p class="psep">Schedule · tap a day</p>`+DAYS.map(d=>{const l=g[d],p=dparts(d),lv=l.filter(e=>stOf(e.id)==="live").length,dn=l.filter(e=>stOf(e.id)==="done").length;
  return sec(d,dchip(d),p.long+(d===today()?'<em class="tg">Today</em>':""),p.full+" · "+n(l.length,"event","events")+(lv?` · <span class="lvn">${lv} live</span>`:"")+(dn?` · ${dn} done`:""),
   ()=>ldBlock(d,"Live day")+l.map(e=>row(e.id,"",nm(e),EK.cat(e)+(e.t?" · "+EK.t12(e.t):""))).join(""),d===cd?" cur":"")}).join("");
 return h+`<p class="legend"><span class="pm soon">◷</span> upcoming <span class="pm live">●</span> live <span class="pm done">✓</span> completed <span class="pm saved">◦</span> saved</p>`;
}
function renderPicker(){$("#evp").innerHTML=pk.open?panelHTML():"";paintScores()}
/* the full list: "All days" opens it at today (or the event's day), "Points entries" at the top */
function openPicker(g){pk.open=true;pk.g=g||"";renderPicker();
 const n=pk.g&&$("#evp").querySelector(`[data-g="${CSS.escape(pk.g)}"]`);if(n)n.scrollIntoView({block:"start"});else scrollTo({top:0})}
const closePicker=()=>{pk.open=false;renderPicker();scrollTo({top:0})};
$("#pkx").onclick=closePicker;
$("#evp").addEventListener("click",e=>{
 const h=e.target.closest("[data-g]");
 if(h){pk.g=pk.g===h.dataset.g?"":h.dataset.g;renderPicker();const n=pk.g&&$("#evp").querySelector(`[data-g="${CSS.escape(pk.g)}"]`);if(n)n.scrollIntoView({block:"start",behavior:"smooth"});return}
 const p=e.target.closest("[data-pick]");if(p&&openEvent(p.dataset.pick)){pk.open=false;renderPicker()}
 {const ad=e.target.closest("[data-addday]");if(ad){const id=dayAdd(ad.dataset.addday);if(id&&openEvent(id)){pk.open=false;renderPicker()}return}}   // saved when Save is tapped
 if(e.target.closest("[data-addmis]")&&openEvent("xmisn"+Date.now().toString(36))){pk.open=false;renderPicker();   // a new misconduct entry: saved when Save is tapped
  const i=$("#ed").querySelector('[data-f="cname"]');if(i)i.focus();return}
 if(e.target.closest("[data-adddeck]")&&openEvent("xdeckn"+Date.now().toString(36))){pk.open=false;renderPicker();   // saved when Save is tapped
  const i=$("#ed").querySelector('[data-f="cname"]');if(i)i.focus();return}
 if(e.target.closest("[data-addsur]")&&openEvent("xsurn"+Date.now().toString(36))){pk.open=false;renderPicker();   // saved when Save is tapped
  const i=$("#ed").querySelector('[data-f="cname"]');if(i){i.focus();i.select()}}
});
addEventListener("keydown",e=>{if(e.key==="Escape"&&pk.open)closePicker()});
/* which screen of the Scores tab shows: Today, an event, or the full list over either */
function paintScores(){const ev=view==="event"&&!!cur&&!pk.open,hm=!ev&&!pk.open;
 $("#home").hidden=!hm;$("#ed").hidden=!ev;$("#pickc").hidden=!pk.open;if(tab==="scores")$("#bar").hidden=!ev;if(hm)renderHome()}
function goHome(){
 if(dirty&&cur&&!confirm("You have unsaved changes for "+meta(cur.id,cur.rec).name+". Discard them?"))return;
 dirty=false;view="home";pk.open=false;renderPicker();scrollTo({top:0});
}

/* ---------- Today: search, what is still to do, today's events and live days, recently opened ---------- */
let homeQ="",todoOpen=false;
const RK="ek-recent",recent=()=>{try{const l=JSON.parse(store.get(RK)||"[]");return Array.isArray(l)?l:[]}catch(e){return[]}};
const known=id=>!!(EK.byId[id]||S.ev[id]||RULES.awardById[id]||slotOf(id));
const evChip=id=>{const v=stOf(id);return v==="live"?'<i class="mst live">LIVE</i>':v==="done"?'<i class="mst done">DONE</i>':v==="soon"?'<i class="mst up">UPCOMING</i>':""};
const hrow=(id,chip,title,sub,tail)=>`<button class="pe hr" data-pick="${esc(id)}">${chip||""}<span class="pn"><b>${esc(title)}</b>${sub?`<small>${sub}</small>`:""}</span>${tail===undefined?evChip(id):tail}<span class="ka" aria-hidden="true">›</span></button>`;
const fold=s=>String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9\u0900-\u0dff]+/g," ").trim();
function searchHTML(q){
 q=fold(q);if(!q)return"";const M=slotMap();
 const items=[...EK.order.map(e=>({id:e.id,t:nm(e),s:EK.cat(e)+" · "+dparts(e.d).dm,k:fold(nm(e)+" "+EK.en(e)+" "+EK.cat(e))})),   // Tamil events are found by their English name too
  ...misList().map(id=>({id,t:misNm(S.ev[id])||"Misconduct",s:"Misconduct"+(S.ev[id].date?" · "+dparts(S.ev[id].date).dm:""),k:fold(misNm(S.ev[id])+" misconduct")})),
  ...deckList().map(id=>({id,t:deckNm(S.ev[id])||"The Royal Deck",s:"The Royal Deck"+(S.ev[id].date?" · "+dparts(S.ev[id].date).dm:""),k:fold(deckNm(S.ev[id])+" the royal deck")})),
  ...RULES.AWARDS.map(a=>{const[c,w]=a.name.split(" · ");return{id:a.id,t:c,s:"Overall awards"+(w?" · "+w:""),k:fold(a.name+" overall awards")}}),
  ...SLOTS.filter(x=>x.g==="bmc").map(x=>({id:M.of[x.id],t:x.name,s:"Points by hand",k:fold(x.name)})),
  ...SLOTS.filter(x=>x.g!=="bmc"&&S.ev[M.of[x.id]]).map(x=>({id:M.of[x.id],t:x.name,s:"Saved · points by hand",k:fold(x.name)})),
  ...surList().map(id=>({id,t:S.ev[id].name||"Surprise Event",s:"Surprise Event"+(S.ev[id].date?" · "+dparts(S.ev[id].date).dm:""),k:fold((S.ev[id].name||"")+" surprise event")}))];
 const w=q.split(" "),hit=items.filter(x=>w.every(p=>x.k.includes(p)));
 return hit.length?`<div class="hl">${hit.slice(0,12).map(x=>hrow(x.id,"",x.t,esc(x.s))).join("")}</div>`+(hit.length>12?`<p class="hint">${hit.length-12} more: type more of the name.</p>`:""):`<p class="hint">Nothing matches “${esc(q)}”.</p>`;
}
const sportSub=id=>{const l=S.mt.filter(m=>m.ev===id),lv=l.filter(m=>m.st==="live").length,up=l.filter(m=>m.st!=="live"&&m.st!=="done").length;
 return l.length?[lv?`<span class="lvn">${lv} match${lv>1?"es":""} live</span>`:"",up?up+" up next":"",!lv&&!up?l.length+" played":""].filter(Boolean).join(" · "):""};
function todoHTML(){
 const td=today(),M=slotMap(),cfg=EKS.cfgOf(S.cfg),T=[];
 /* every festival day has Cheering, Ace of the Day and a Surprise Event: each shows here, ticked once today's is saved */
 const dm=dparts(td).dm,daily=[];
 if(DAYS.includes(td)){["cheer","ace"].forEach(g=>{const sl=SLOTS.find(x=>x.g===g&&x.date===td);if(!sl)return;const id=M.of[sl.id];
   daily.push(S.ev[id]?`<button class="td ok" data-pick="${esc(id)}"><i aria-hidden="true">✓</i><span>${SLNAME[g]} · ${dm}: added</span><b>Open ›</b></button>`:`<button class="td" data-addday="${g}"><i aria-hidden="true">!</i><span>${SLNAME[g]} · ${dm}: not added yet</span><b>Add ›</b></button>`)});
  const su=surList().filter(id=>S.ev[id].date===td);   // more than one can happen in a day: "+ Another"
  daily.push(su.length?`<div class="td ok tdd"><button class="tdo" data-pick="${esc(su[su.length-1])}"><i aria-hidden="true">✓</i><span>Surprise Event · ${dm}: ${su.length>1?su.length+" added":"added"}<small>${esc(su.map(id=>S.ev[id].name||"Surprise Event").join(" · "))}</small></span></button><button class="tda" data-addsur aria-label="Add another surprise event">+ Another</button></div>`:`<button class="td" data-addsur><i aria-hidden="true">!</i><span>Surprise Event · ${dm}: not added yet</span><b>Add ›</b></button>`)}
 const open=EK.order.filter(e=>(e.rd||e.d)<td&&RULES.cardFor(e).mode!=="none"&&!(S.ev[e.id]&&S.ev[e.id].st==="done"));
 if(open.length)T.push(`<button class="td" data-todo aria-expanded="${todoOpen}"><i aria-hidden="true">◷</i><span>${open.length} event${open.length>1?"s":""} from earlier days not Completed</span><b>${todoOpen?"Hide":"Show"}</b></button>`+
  (todoOpen?`<div class="hl tdl">${open.slice(-15).reverse().map(e=>hrow(e.id,dchip(e.d),nm(e),esc(EK.cat(e)))).join("")}</div>`:""));
 const empty=EK.order.filter(e=>{const r=S.ev[e.id];return r&&r.st==="done"&&r.card&&r.card.mode!=="none"&&!EKS.computeEvent(r,cfg).lines.length});
 empty.slice(0,4).forEach(e=>T.push(`<button class="td" data-pick="${e.id}"><i aria-hidden="true">!</i><span>Completed with no points yet: ${esc(nm(e))}</span><b>Open ›</b></button>`));
 return daily.join("")+(T.length?T.join(""):`<p class="hint hok">✓ ${daily.length?"Nothing else waiting":"Nothing waiting"}: every earlier event is Completed.</p>`);
}
function renderHome(){
 const box=$("#home");if(!box.querySelector("#hq")){box.innerHTML=`<div class="card hs"><label class="hsq"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg><input id="hq" type="search" placeholder="Find any event…" autocomplete="off" enterkeyhint="go" aria-label="Find an event"></label><div id="hres"></div></div>
  <div class="hbt"><button class="btn" data-home="all">All days</button><button class="btn" data-home="pts">Points entries</button></div><div id="hbody"></div>`;$("#hq").value=homeQ}   // All days / Points entries right under the search
 $("#hres").innerHTML=searchHTML(homeQ);
 const td=today(),p=dparts(td),tl=EK.order.filter(e=>e.d===td||e.rd===td),nd=tl.length?"":DAYS.find(d=>d>td);
 const sub=e=>e.rd===td&&e.d!==td?"Results today · "+esc(EK.cat(e)):sportSub(e.id)||esc(EK.cat(e)+(e.t?" · "+EK.t12(e.t):""));
 const rc=recent().filter(id=>known(id)&&!tl.some(e=>e.id===id)).slice(0,4);
 $("#hbody").innerHTML=`<div class="card hc"><h3>To do</h3>${todoHTML()}</div>
 <div class="card hc"><h3>Today <small>${esc(p.long+", "+p.full)}</small></h3>
  ${ldBlock(td,"Live days today")}${tl.length?`${ldOfDate(td).length?`<p class="hlab">Events</p>`:""}<div class="hl">${tl.map(e=>hrow(e.id,"",nm(e),sub(e))).join("")}</div>`:`<p class="hint">No events today.</p>`}
  ${nd?`<p class="hlab">Next · ${esc(dparts(nd).long+", "+dparts(nd).full)}</p><div class="hl">${EK.order.filter(e=>e.d===nd).map(e=>hrow(e.id,"",nm(e),esc(EK.cat(e)+(e.t?" · "+EK.t12(e.t):"")))).join("")}</div>`:""}</div>
 ${rc.length?`<div class="card hc"><h3>Recently opened</h3><div class="hl">${rc.map(id=>{const i=info(id);return hrow(id,i.chip,i.title,esc(i.sub))}).join("")}</div></div>`:""}`;
}
{const hm=$("#home");
 hm.addEventListener("input",e=>{if(e.target.id==="hq"){homeQ=e.target.value;$("#hres").innerHTML=searchHTML(homeQ)}});
 hm.addEventListener("keydown",e=>{if(e.target.id==="hq"&&e.key==="Enter"){const f=$("#hres [data-pick]");if(f){e.preventDefault();f.click()}}});
 hm.addEventListener("click",e=>{
  const p=e.target.closest("[data-pick]");if(p){openEvent(p.dataset.pick);return}
  const ad=e.target.closest("[data-addday]");if(ad){const id=dayAdd(ad.dataset.addday);if(id)openEvent(id);return}
  if(e.target.closest("[data-addsur]")){if(openEvent("xsurn"+Date.now().toString(36))){const i=$("#ed").querySelector('[data-f="cname"]');if(i){i.focus();i.select()}}return}   // a new surprise event dated today, saved when Save is tapped
  if(e.target.closest("[data-todo]")){todoOpen=!todoOpen;return renderHome()}
  const h=e.target.closest("[data-home]");if(!h)return;const td=today();
  if(h.dataset.home==="all")openPicker(DAYS.includes(td)?td:DAYS.find(d=>d>td)||DAYS[DAYS.length-1]);else openPicker("")});
}

function openEvent(id){
 if(dirty&&cur&&cur.id!==id&&!confirm("You have unsaved changes for "+meta(cur.id,cur.rec).name+". Discard them?"))return false;
 if(!EK.byId[id]&&!S.ev[id]&&!RULES.awardById[id]&&!slotOf(id)&&!isSur(id)&&!isDeck(id)&&!isMis(id))return false;
 const saved=S.ev[id],r=saved?clone(saved):blank(id);delete r.rev;delete r.at;
 if(saved){r.at=saved.at;r.rev=saved.rev}
 {const keep=n=>TN.includes(n);   // drop lines for teams now counted under another team (saved before with:"…" was set)
  r.teams=(r.teams||[]).filter(t=>keep(t.n));(r.rounds||[]).forEach(x=>{if(Array.isArray(x.who))x.who=x.who.filter(keep);Object.keys(x.sc||{}).forEach(n=>{if(!keep(n))delete x.sc[n]})});Object.keys(r.place||{}).forEach(n=>{if(!keep(n))delete r.place[n]})}
 {const keep=n=>TN.includes(n);r.bonus=(r.bonus||[]).filter(b=>!b.n||keep(b.n))}
 let changed=prepare(id,r);delete r.at;delete r.rev;
 {const sb=EK.byId[id]&&EK.subs(EK.byId[id].n);if(sb&&r.sub)sb.forEach(g=>g.l.forEach(x=>{if(x.o&&r.sub[x.o]&&!r.sub[x.k]){r.sub[x.k]=r.sub[x.o];delete r.sub[x.o];if(saved)changed=true}}))}
 if(r.card.race&&r.sub){const D=EKS.divsOf(r.card);D.forEach(d=>{const a=r.sub[d];if(Array.isArray(a)&&a.some(Boolean)&&!r.res[d].some(Boolean)){r.res[d]=r.res[d].map((n,i)=>a[i]||"");changed=true}})}   // Swimming: each race's 1st–3rd entered under Individual events become its placings (Save to give the points)   // a renamed individual event keeps its saved result (Save to store it under the new name)
 {const keep=n=>!n||TN.includes(n);   // and anything else that names a team not scored on its own
  Object.keys(r.dp).forEach(n=>{if(!keep(n))delete r.dp[n]});Object.keys(r.aw).forEach(k=>{if(!keep(r.aw[k]))delete r.aw[k]});Object.keys(r.mx.att).forEach(n=>{if(!keep(n))delete r.mx.att[n]});
  if(!keep(r.mx.b30))r.mx.b30="";Object.keys(r.res).forEach(d=>r.res[d]=r.res[d].map(n=>keep(n)?n:""));Object.keys(r.sh||{}).forEach(d=>r.sh[d]=r.sh[d].map(l=>l.filter(n=>n&&keep(n))));Object.values(r.jp).forEach(j=>{j.t=j.t.filter(keep);if(!keep(j.dd))j.dd="";if(!keep(j.ff))j.ff=""})}
 {const sl=slotOf(id);if(sl){const want={custom:true,name:sl.name,date:sl.date,st:"done"};Object.keys(want).forEach(k=>{if(r[k]!==want[k]){r[k]=want[k];if(saved)changed=true}})}}   // fixed entries keep their fixed name and date
 if((isSur(id)||isDeck(id)||isMis(id))&&(r.custom!==true||r.st!=="done")){r.custom=true;r.st="done";if(saved)changed=true}   // a surprise event or Royal Deck entry counts as soon as it is saved
 view="event";if(!/^x(surn|deckn|misn)/.test(id)||saved)store.set(RK,JSON.stringify([id,...recent().filter(x=>x!==id)].slice(0,8)));   // a new surprise event only once saved
 cur={id,rev:saved?saved.rev||0:0,rec:r,changed};liveOpen=!!(r.rounds||[]).some(x=>Object.keys(x.sc||{}).length||x.live);
 conflictRec=undefined;clearArm=0;setDirty(changed);renderEvent();renderPicker();scrollTo({top:0});return true;
}
function setDirty(v){dirty=v;const s=$("#bs"),saved=cur&&S.ev[cur.id];
 s.className=v?"dirty":"";s.textContent=v?"Unsaved changes":saved?"Saved "+new Date(saved.at).toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"}):"Nothing saved for this event yet"}
addEventListener("beforeunload",e=>{if(dirty||(mc&&mc.dirty)){e.preventDefault();e.returnValue=""}});

/* ---------- event editor ---------- */
const hasTeam=n=>cur.rec.teams.some(t=>t.n===n);
const plays=(x,n)=>!Array.isArray(x.who)||x.who.includes(n);
const HINT={up:"Not started. Upcoming puts it on the website’s LIVE tab with an UPCOMING tag.",soon:"On the LIVE tab, tagged UPCOMING. Tap Live now when it starts.",live:"On the website’s LIVE tab.",done:"Final: its points count in the standings."};
function renderEvent(){
 const r=cur.rec,e=meta(cur.id,r),SL=slotOf(cur.id),SR=isSur(cur.id),SD=isDeck(cur.id),SM=isMis(cur.id),X=isX(cur.id),A=isA(cur.id),E=!X&&!A,W=A?"card":SR?"surprise event":X?"entry":"event";
 const banner=conflictRec!==undefined?`<div class="banner"><b>Someone else saved this event</b>${conflictRec&&conflictRec.at?" at "+new Date(conflictRec.at).toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"}):""} while you were editing.<br><button class="btn" data-act="cload">Load their version</button><button class="btn" data-act="cmine">Save mine over it</button></div>`:
  cur.changed?`<div class="banner">${SL?`This entry now sits under <b>${SLNAME[SL.g]}</b>${SL.g==="bmc"?", with its new name and no date":""}. Check the points and tap <b>Save</b>: the totals do not change.`:"The scoring card for this event has been updated (rulebook or format change). Check it and tap <b>Save</b> to apply it."}</div>`:"";
 $("#ed").innerHTML=banner+`
 <div class="card ehc"><div class="ehr"><button class="ehb" data-home="back" aria-label="Back to Today">‹</button>${info(cur.id).chip}<div class="eh"><h2>${esc(e.title||e.name)}</h2><p>${esc(e.cat)}${e.t?" · "+esc(EK.t12(e.t)):""}</p></div><button id="evbtn" class="evx" aria-haspopup="true">Change</button></div>
  ${SL&&DAYG[SL.g]&&!S.ev[cur.id]?`<label>Day<select data-sday>${SLOTS.filter(x=>x.g===SL.g).map(x=>{const sv=!!S.ev[slotMap().of[x.id]];return `<option value="${x.date}"${x.date===SL.date?" selected":""} data-sub="${esc(dparts(x.date).long+(x.date===today()?" · today":"")+(sv?" · saved already":""))}">${esc(dparts(x.date).full)}</option>`}).join("")}</select></label>`:""}
  ${X&&!SL?`<label>${SD?"Name <small>(shown under THE ROYAL DECK)</small>":SM?"Heading <small>(optional, shown under MISCONDUCT)</small>":"Name"}<input data-f="cname" value="${esc(SD?deckNm(r):SM?misNm(r):r.name)}" maxlength="80" placeholder="${SD?"e.g. King’s Decree":SM?"e.g. Late to the stage":SR?"e.g. Treasure Hunt":"e.g. Cheering (10 Dec)"}"></label><label>Date<input type="date" data-f="cdate" value="${esc(r.date)}"></label>`:""}
  ${A||SL||SR||SD||SM?`<p class="hint">${SL?SLHINT[SL.g]:SR?SURHINT:SD?DECKHINT:SM?MISHINT:"Counts in the standings as soon as it is saved."}</p>`:`<div class="seg" role="group" aria-label="Event status">${[["soon","Upcoming"],["live","Live now"],["done","Completed"]].map(([v,t])=>{const on=v==="soon"?r.st==="up"&&!!r.soon:r.st===v;return `<button data-act="st" data-v="${v}" class="${on?"on "+v:""}" aria-pressed="${on}">${t}</button>`}).join("")}</div><p class="hint">${HINT[r.st==="up"&&r.soon?"soon":r.st]}</p>${r.st==="done"?`<label class="chk"><input type="checkbox" data-act="lvshow" ${r.nolv?"":"checked"}> Keep on the LIVE tab today, tagged COMPLETED</label><p class="hint">It leaves by itself when the day ends, and stays in Latest results.</p>`:""}`}</div>
 ${E&&spOf(cur.id)?matchesHTML(cur.id):""}
 ${cardHTML(r)}
 ${E&&!r.card.race&&EK.subs(EK.byId[cur.id].n)?subsHTML(r,EK.subs(EK.byId[cur.id].n)):""}
 <div class="card" data-sec="pts" data-lab="Points"><h3>Points from this ${W}</h3><div id="res" class="reswrap"></div>${E||A||SL||S.ev[cur.id]?`<button class="btn ajb" data-act="adj">± Adjust points for this ${W}</button>`:""}</div>
 ${E?`<div class="card" data-sec="sch" data-lab="Venue & time" data-def="shut"><h3>On the schedule card <small>venue and time</small></h3>
  ${(()=>{const dk=EK.dayFor(cur.id),dv=dk&&EKS.cfgOf(S.cfg).ldv[dk]||{},dx=dk&&EK.days.find(x=>x.k===dk);
   return `<label>Venue<input data-f="venue" value="${esc(r.venue)}" placeholder="${esc(dv.venue||(e.c===5?"Online":"e.g. Main Auditorium"))}" maxlength="120"></label>
  <label>Time<input data-f="time" value="${esc(r.time)}" placeholder="${esc(dv.time||e.t||"e.g. 10:00 AM – 1:00 PM")}" maxlength="60"></label>
  ${dv.time||dv.venue?`<p class="hint">Left empty, this event shows the time and venue of ${esc(ldName(dx))} (set on Today or in the day’s list).</p>`:""}`})()}
  <p class="hint">Leave Time empty to keep the time printed in the schedule.</p></div>
 ${(spOf(cur.id)||r.card&&r.card.nomk)&&!r.rounds.some(x=>Object.keys(x.sc||{}).length||x.live)?"":`<div class="card" id="livebox" data-sec="marks" data-lab="Marks" data-def="${liveOpen?"open":"shut"}"><h3>Live scores and marks <small>optional</small></h3>
  <p class="hint">For the LIVE tab and to fill the placings from marks. Not needed if you only enter the result.</p>
  <h4>Teams taking part</h4>
  <div class="chips">${TN.map(n=>`<button data-act="team" data-n="${esc(n)}" class="chip ${hasTeam(n)?"on":""}" aria-pressed="${hasTeam(n)}">${esc(n)}</button>`).join("")}</div>
  ${r.teams.map(t=>`<label class="row"><span>${esc(t.n)}</span><input type="time" data-f="ttime" data-n="${esc(t.n)}" value="${esc(t.time)}" aria-label="${esc(t.n)} time"></label>`).join("")}
  <h4>Rounds and marks</h4>
  ${r.rounds.map(roundHTML).join("")||`<p class="hint">No rounds yet.</p>`}
  <button class="btn" data-act="addr">+ Add round</button>
  <p class="hint">For a match, add a round per match and pick the two teams under ‘Who plays’.</p></div>`}`:""}
 ${r.bonus.length?`<div class="card" data-sec="bonus" data-lab="Bonus"><h3>Older bonus lines</h3><p class="hint">Saved before Adjust scores existed. They still count with this event; new ones go in Adjust scores.</p>${r.bonus.map(bonusHTML).join("")}</div>`:""}
 <div class="card danger" data-sec="danger" data-def="shut"><h3>Start over <small>clear or delete</small></h3><button class="btn warn" data-act="clear">${clearArm?"Tap again to delete everything saved for this "+W:SR?"Delete this surprise event":SD?"Delete this Royal Deck entry":X&&!SL?"Delete this points entry":"Clear this "+W}</button></div>`;
 sectionize();renderResult();
}
/* events inside an event (Athletics, Swimming: SUB in data.js): 1st, 2nd, 3rd of each; results only, no points */
const subSum=a=>a&&a.some(Boolean)?a.map((n,i)=>n?EK.ord(i+1)+" "+n:"").filter(Boolean).join(" · "):"Not entered yet";
function subsHTML(r,G){
 const S_=r.sub||{},done=G.reduce((k,g)=>k+g.l.filter(x=>(S_[x.k]||[]).some(Boolean)).length,0),all=G.reduce((k,g)=>k+g.l.length,0);
 return `<div class="card sbe" data-sec="subs" data-lab="Events"><h3>Individual events <small>${done} of ${all} entered · results only</small></h3>
  <p class="hint">The 1st, 2nd and 3rd of each event show on the event’s card in the schedule. They give no points: the placings above do.</p>`+
  G.map(g=>(g.g?`<h4>${esc(g.g)}</h4>`:"")+g.l.map(x=>{const a=S_[x.k]||[];return `<details class="sbx" data-sk="${esc(x.k)}"><summary><span class="pn"><b>${esc(x.k)}</b><small>${esc(subSum(a))}</small></span></summary>
   ${[0,1,2].map(i=>`<label class="row"><span>${EK.ord(i+1)}</span><select data-f="sub" data-k="${esc(x.k)}" data-i="${i}" aria-label="${esc(x.k)} ${EK.ord(i+1)}">${teamOpts(a[i]||"")}</select></label>`).join("")}</details>`}).join("")).join("")+`</div>`;
}
/* the other batches sharing place i+1 of division d (each gets that place's points), and + Shared; only once the place is filled */
function shHTML(r,c,d,i){
 if(c.mode!=="place"||!r.res[d][i])return"";const o=EK.ord(i+1),l=r.sh[d][i];
 return l.map((n,j)=>`<label class="row shr"><span>${o} <small>shared</small></span><select data-f="sh" data-d="${esc(d)}" data-i="${i}" data-j="${j}" aria-label="${o} shared">${teamOpts(n)}</select><button class="shx" data-act="shdel" data-d="${esc(d)}" data-i="${i}" data-j="${j}" aria-label="Remove">×</button></label>`).join("")+
  `<button class="shadd" data-act="shadd" data-d="${esc(d)}" data-i="${i}">+ Shared ${o}</button>`;
}
function cardHTML(r){
 const c=r.card,D=EKS.divsOf(c),multi=c.div.length>0,mar=c.mode==="marathon";
 let h=`<div class="card sc" data-sec="sc" data-lab="Scoring"><h3>Scoring card <small>placings and points</small></h3><p class="src">${esc(c.src)}</p>${c.note?`<p class="note">${esc(c.note)}</p>`:""}`;
 if(EK.en(EK.byId[cur.id]))h+=`<label class="row ttl"><span>English name <small>on the main site after ${esc(nm(EK.byId[cur.id]))}</small></span><input data-f="en" maxlength="60" value="${esc(r.en||EK.en(EK.byId[cur.id]))}" placeholder="${esc(EK.en(EK.byId[cur.id]))}" aria-label="English name"></label>`;
 if(EK.surEv(EK.byId[cur.id]))h+=`<label class="row ttl"><span>Name of this surprise event <small>on the main site after ${esc(nm(EK.byId[cur.id]))}</small></span><input data-f="ttl" maxlength="60" value="${esc(r.ttl||"")}" placeholder="e.g. Blind Date with a Book" aria-label="Name of this surprise event"></label>`;
 if(c.mode==="none")h+=`<p class="hint">This event gives no points. If a team should still gain or lose points, use <b>Adjust scores</b>.</p>`;
 if((c.mode==="place"||mar)&&c.pts.length){
  h+=D.map(d=>`${multi?`<h4>${esc(d)}</h4>`:`<h4>Placings</h4>`}`+c.pts.map((p,i)=>`<label class="row"><span>${EK.ord(i+1)} <small>${EK.fmt(p)} pts</small></span><select data-f="res" data-d="${esc(d)}" data-i="${i}" aria-label="${EK.ord(i+1)}${multi?" "+esc(d):""}">${teamOpts(r.res[d][i])}</select></label>`+shHTML(r,c,d,i)).join("")).join("")+
   (c.mode==="place"?`<p class="hint">Two batches in the same place? Tap <b>+ Shared</b> under it: each gets that place’s points.</p>`:"");
  if(!multi&&!c.nomk&&r.rounds&&r.rounds.length)h+=`<button class="btn" data-act="fill">Fill placings from marks</button>`;
 }
 if(mar)h+=`<h4>Bonus and attendance</h4><label class="row"><span>Most finishers within 30 min <small>30 pts</small></span><select data-f="b30">${teamOpts(r.mx.b30)}</select></label>`+
  TN.map(n=>`<label class="row"><span>${esc(n)} <small>attendance %</small></span><input type="number" inputmode="decimal" step="any" min="0" max="100" data-f="att" data-n="${esc(n)}" value="${r.mx.att[n]==null?"":r.mx.att[n]}" placeholder="%"></label>`).join("");
 (c.cx||[]).forEach(p=>{const o=r.cx[p.k]||{};   // a part marked per batch (Palette of Flavours' surprise events)
  h+=`<h4>${esc(p.n)} <small>each batch’s points</small></h4>`+TN.map(n=>`<label class="row"><span>${esc(n)}</span><input type="number" step="any" data-f="cx" data-k="${esc(p.k)}" data-n="${esc(n)}" value="${o[n]==null?"":o[n]}" placeholder="points" aria-label="${esc(p.n)}: ${esc(n)} points"></label>`).join("")+`<p class="hint">Leave empty for batches that get nothing. Minus for deductions.</p>`});
 if(c.mode==="direct")h+=`<h4>Points</h4>`+TN.map(n=>`<label class="row"><span>${esc(n)}</span><input type="number" step="any" data-f="dp" data-n="${esc(n)}" value="${r.dp[n]==null?"":r.dp[n]}" placeholder="points" aria-label="${esc(n)} points"></label>`).join("")+`<p class="hint">Leave empty for teams that get nothing. Minus for deductions.</p>`;
 if(c.qf&&c.qf.length)h+=c.qf.map(q=>{const l=r.qf[q.k]||[];return `<h4>${esc(q.n)} <small>${EK.fmt(q.pts)} pts to each</small></h4><div class="who"><span>Qualified:</span>${TN.map(n=>`<button data-act="qft" data-k="${esc(q.k)}" data-n="${esc(n)}" class="chip sm ${l.includes(n)?"on":""}" aria-pressed="${l.includes(n)}">${esc(n)}</button>`).join("")}</div>`}).join("")+`<p class="hint">Tick every batch that met it: each one gets the points.</p>`;
 if(c.aw.length)h+=`<h4>${c.qf?"Titles":"Special mentions"}</h4>`+c.aw.map(a=>`<label class="row"><span>${esc(a.n)} <small>${EK.fmt(a.pts)} pts</small></span><select data-f="aw" data-k="${esc(a.k)}">${teamOpts(r.aw[a.k])}</select></label>`).join("");
 if(c.jp){
  const JD=(()=>{const J=D.filter(d=>!/mixed/i.test(d));return J.length?J:D})();   // no jackpot on mixed doubles (rulebook)
  const jsum=JD.map(d=>(multi?d+": ":"")+(r.jp[d].t.length?r.jp[d].t.map(n=>(TEAMS.find(t=>t.n===n)||{}).sh||n).join(", "):"none")).join(" · "),jany=JD.some(d=>r.jp[d].t.length);
  const pk=EK.picks(EK.byId[cur.id]).filter(n=>TN.includes(n));   // batches that picked this event in LOTS › JACKPOTS
  h+=`<details class="jpx"${jany||pk.length||jpOpen.has(cur.id)?" open":""}><summary><span>Jackpot</span><small>${esc(jsum)}</small><i class="cv" aria-hidden="true"></i></summary>`+
   (pk.length?`<p class="jpk">Picked in LOTS: <b>${esc(pk.join(", "))}</b>. Tick ${pk.length>1?"them":"it"} under Placed by if ${pk.length>1?"they":"it"} played the jackpot here.</p>`:"")+JD.map(d=>{const j=r.jp[d];return `<div class="jp">${multi?`<p class="jpd">${esc(d)}</p>`:""}<div class="who"><span>Placed by:</span>${TN.map(n=>`<button data-act="jpt" data-d="${esc(d)}" data-n="${esc(n)}" class="chip sm ${j.t.includes(n)?"on":""}" aria-pressed="${j.t.includes(n)}">${esc(n)}</button>`).join("")}</div>
   ${j.t.length?`<label class="row"><span>Double Dhamaka used by</span><select data-f="jdd" data-d="${esc(d)}"><option value="">—</option>${j.t.map(n=>`<option ${j.dd===n?"selected":""}>${esc(n)}</option>`).join("")}</select></label>
   <label class="row"><span>Fortune’s Flip used by</span><select data-f="jff" data-d="${esc(d)}"><option value="">—</option>${j.t.map(n=>`<option ${j.ff===n?"selected":""}>${esc(n)}</option>`).join("")}</select></label>`:""}</div>`}).join("")+
   (JD.length<D.length?`<p class="hint">No jackpot on mixed doubles.</p>`:"")+`<p class="hint">Winner with its own jackpot: +50 (Double Dhamaka: +100). A losing team’s jackpot: +50 to the winner, unless it used Fortune’s Flip (then record its jackpot on the next event it picks).</p></details>`;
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
 const dup=[];if(r.card.mode==="place")EKS.divsOf(r.card).forEach(d=>{const a=r.res[d].flatMap((n,i)=>n?[n,...((r.sh||{})[d]||[])[i]||[]]:[]).filter(Boolean);a.forEach((n,i)=>{if(a.indexOf(n)!==i&&!dup.includes(n))dup.push(n)})});
 box.innerHTML=(names.length?names.map(n=>`<div class="pt"><div class="pth"><b>${esc(n)}</b>${n===H?'<span class="tag">hidden on site</span>':""}<strong>${EK.fmt(c.tp[n])}</strong></div>${by[n].map(l=>`<div class="ptl"><span>${esc(l.label)}</span><span>${sgn(l.pts)}</span></div>`).join("")}</div>`).join(""):`<p class="hint">No points yet: fill in the card above.</p>`)+
  (dup.length?`<p class="err">${dup.map(esc).join(", ")} ${dup.length>1?"are":"is"} placed twice.</p>`:"")+
  (c.done?"":`<p class="hint">These count in the standings once the event is marked <b>Completed</b>.</p>`)+
  (adj.length?`<p class="hint">Adjustments for this ${isA(cur.id)?"card":isX(cur.id)?"entry":"event"} (already counted): ${adj.map(a=>`${esc(a.n)} ${sgn(a.pts)}${a.note?" ("+esc(a.note)+")":""}`).join(", ")}</p>`:"");
 secBadges();
}

/* ---------- the event screen in parts: each part's heading is a bar to tap (fold / unfold, remembered for each event on this
   phone), with a badge saying where it stands (2 LIVE, 3 of 4 placed…); a bar of chips that stays at the top jumps to a part and
   lights the one on screen. ---------- */
const jpOpen=new Set();   // events whose Jackpot part was opened by hand
const SECI={mt:'<path d="M4 7h16M4 12h10M4 17h7"/><circle cx="18" cy="16" r="3"/>',fix:'<path d="M3 5h5v6H3M3 13h5v6H3M8 8h4v8H8M12 12h9"/>',sc:'<path d="M8 4h8v4a4 4 0 0 1-8 0zM6 5H3a3 3 0 0 0 5 3M18 5h3a3 3 0 0 1-5 3M12 12v4M8 20h8M10 16h4v4h-4z"/>',
 pts:'<path d="m12 3 2.6 5.5 6 .8-4.4 4.2 1.1 6L12 16.6 6.7 19.5l1.1-6L3.4 9.3l6-.8z"/>',sch:'<path d="M12 21s-6-5.4-6-10a6 6 0 0 1 12 0c0 4.6-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/>',
 marks:'<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>',subs:'<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',bonus:'<path d="M12 5v14M5 12h14"/>',danger:'<path d="M12 4 2.5 20h19zM12 10v4M12 17h.01"/>'};
let SECST={};try{SECST=JSON.parse(localStorage.getItem("ek-sec")||"{}")||{}}catch(e){SECST={}}
const secKey=k=>cur.id+":"+k;
function secSave(k,open){SECST[secKey(k)]=open?1:0;const ks=Object.keys(SECST);if(ks.length>400)delete SECST[ks[0]];try{localStorage.setItem("ek-sec",JSON.stringify(SECST))}catch(e){}}
function sectionize(){
 const ed=$("#ed"),L=[...ed.querySelectorAll(":scope > .card[data-sec]")];
 L.forEach(c=>{const k=c.dataset.sec,h=c.querySelector(":scope > h3");if(!h)return;
  const v=SECST[secKey(k)],shut=!c.hasAttribute("data-force")&&(v===undefined?c.dataset.def==="shut":v===0);
  const b=document.createElement("button");b.type="button";b.className="sech";b.dataset.secx=k;b.setAttribute("aria-expanded",String(!shut));b.setAttribute("aria-controls","secb-"+k);
  b.innerHTML=`<span class="seci" aria-hidden="true"><svg viewBox="0 0 24 24">${SECI[k]||SECI.bonus}</svg></span><span class="sect">${h.innerHTML}</span><i class="secg"></i><i class="cv" aria-hidden="true"></i>`;
  const body=document.createElement("div");body.className="secb";body.id="secb-"+k;
  while(h.nextSibling)body.appendChild(h.nextSibling);h.replaceWith(b);c.appendChild(body);c.id="sec-"+k;c.classList.add("sec");c.classList.toggle("shut",shut)});
 const J=L.filter(c=>c.dataset.lab);
 if(J.length>=3){const nav=document.createElement("nav");nav.className="jump";nav.setAttribute("aria-label","Parts of this event");
  nav.innerHTML=`<button data-jump="top" class="jt" aria-label="Back to the event’s name and status">↑</button>`+J.map(c=>`<button data-jump="${c.dataset.sec}">${esc(c.dataset.lab)}<i></i></button>`).join("");
  const head=ed.querySelector(":scope > .ehc");ed.insertBefore(nav,head?head.nextSibling:ed.firstChild)}
 spyOn="";setToph();secBadges();requestAnimationFrame(spy);
}
/* the badges on the bars (and LIVE on the jump chips), kept up to date as things are typed: renderResult calls this */
function secBadges(){
 if(!cur)return;const r=cur.rec,id=cur.id,ed=$("#ed"),set=(k,t,c)=>{const g=ed.querySelector(`#sec-${k} .secg`);if(g){g.textContent=t||"";g.className="secg"+(c?" "+c:"")}
  const j=ed.querySelector(`.jump [data-jump="${k}"] i`);if(j){j.textContent=c==="live"?t:"";j.className=c==="live"?"live":""}};
 const mt=S.mt.filter(m=>m.ev===id),lv=mt.filter(m=>m.st==="live").length;
 set("mt",lv?lv+" LIVE":mt.length?mt.length+" match"+(mt.length>1?"es":""):"None yet",lv?"live":"");
 const mine=(S.kt||[]).filter(t=>t.ev===id),fl=S.mt.filter(m=>m.st==="live"&&mine.some(t=>t.id===m.kt)).length;
 set("fix",fl?fl+" LIVE":mine.length?mine.map(t=>t.div||"Set up").join(", "):"Not set up",fl?"live":mine.length?"ok":"");
 const c=r.card,D=EKS.divsOf(c);
 if((c.mode==="place"||c.mode==="marathon")&&!c.pts.length&&(c.aw.length||c.qf)){const a=c.aw.filter(x=>r.aw[x.k]).length,q=(c.qf||[]).reduce((k,x)=>k+((r.qf||{})[x.k]||[]).length,0);
  set("sc",a||q?[c.aw.length?a+" of "+c.aw.length+" titles":"",q?q+" qualified":""].filter(Boolean).join(" · "):"To fill",a===c.aw.length&&a?"ok":a||q?"warn":"")}   // titles and qualifiers only (the Queen's Gambit)
 else if(c.mode==="place"||c.mode==="marathon"){const tot=D.length*c.pts.length,f=D.reduce((k,d)=>k+(r.res[d]||[]).filter(Boolean).length,0);set("sc",!tot?"":f===tot?"All placed":f?f+" of "+tot+" placed":"To fill",f===tot&&tot?"ok":f?"warn":"")}
 else if(c.mode==="direct"){const n=TN.filter(t=>r.dp&&r.dp[t]!==""&&r.dp[t]!=null).length;set("sc",n?n+" batch"+(n>1?"es":""):"To fill",n?"ok":"")}
 else set("sc","No points");
 const cv=EKS.computeEvent(r,EKS.cfgOf(S.cfg));set("pts",cv.done&&cv.lines.length?"In standings":cv.lines.length?"Counts once Completed":"No points yet",cv.done&&cv.lines.length?"ok":cv.lines.length?"warn":"");
 set("sch",[r.venue,r.time].filter(Boolean).join(" · ")||"As in schedule",r.venue||r.time?"ok":"");
 const rn=(r.rounds||[]).length;set("marks",rn?rn+" round"+(rn>1?"s":""):"");
}
function secToggle(k){const s=$("#sec-"+k);if(!s)return;const open=s.classList.contains("shut");s.classList.toggle("shut",!open);s.querySelector(".sech").setAttribute("aria-expanded",String(open));secSave(k,open);spyOn="";spy()}
const jumpOff=()=>{const j=$("#ed .jump");return(j?j.getBoundingClientRect().height:0)+($(".top")?$(".top").offsetHeight:56)+8};
function jumpTo(k){
 const el=k==="top"?$("#ed .ehc"):$("#sec-"+k);if(!el)return;if(k!=="top"&&el.classList.contains("shut"))secToggle(k);
 const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;scrollTo({top:Math.max(0,el.getBoundingClientRect().top+scrollY-jumpOff()),behavior:RM?"auto":"smooth"});
 if(k!=="top"){const b=el.querySelector(".sech");if(b)setTimeout(()=>b.focus({preventScroll:true}),RM?0:450)}
}
/* which part is on screen: its chip is lit, and scrolled into view in the bar */
let spyOn="";
function spy(){
 const j=$("#ed .jump");if(!j||tab!=="scores"||$("#t-scores").hidden)return;const off=j.getBoundingClientRect().bottom+14;let on="";
 $("#ed").querySelectorAll(":scope > .sec[data-lab]").forEach(s=>{if(s.getBoundingClientRect().top<=off)on=s.dataset.sec});
 if(on===spyOn)return;spyOn=on;
 j.querySelectorAll("[data-jump]").forEach(b=>{const x=b.dataset.jump===on;b.classList.toggle("on",x);if(x)b.setAttribute("aria-current","true");else b.removeAttribute("aria-current");
  if(x){const r=b.getBoundingClientRect(),q=j.getBoundingClientRect();if(r.left<q.left+8||r.right>q.right-8)j.scrollLeft+=r.left-q.left-40}});
}
const setToph=()=>document.documentElement.style.setProperty("--toph",($(".top")?$(".top").offsetHeight:56)+"px");   // the jump bar sits right under the top bar
{let raf=0;addEventListener("scroll",()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;spy()})},{passive:true});
 setToph();addEventListener("resize",setToph);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(setToph)}

/* ---------- editing ---------- */
const ed=$("#ed");
ed.addEventListener("click",e=>{
 if(e.target.closest("[data-home=back]"))return goHome();
 if(e.target.closest("#evbtn")){const x=EK.byId[cur.id],sl=slotOf(cur.id);return openPicker(x?x.d:sl?sl.g:isSur(cur.id)?"sur":isDeck(cur.id)?"deck":isMis(cur.id)?"mis":isA(cur.id)?"aw":"")}
 const sx=e.target.closest("[data-secx]");if(sx)return secToggle(sx.dataset.secx);
 const jp=e.target.closest("[data-jump]");if(jp)return jumpTo(jp.dataset.jump);
 const md=e.target.closest("[data-mtdiv]");if(md){mtView[cur.id].div=md.dataset.mtdiv;return renderEvent()}
 const mdn=e.target.closest("[data-mtdone]");if(mdn){mtView[cur.id].done=mdn.getAttribute("aria-expanded")!=="true";return renderEvent()}
 const x=e.target.closest("[data-kx]");if(x&&x.tagName!=="INPUT"&&x.tagName!=="SELECT")return void kxAct(x);const m=e.target.closest("[data-mt]");if(m)return openMatch(m.dataset.mt);const b=e.target.closest("[data-act]");if(!b||b.tagName==="INPUT")return;if(b.dataset.act==="madd")return addMatch(b);act(b.dataset.act,b)});
ed.addEventListener("change",e=>{const t=e.target;if(t.matches("[data-kx]"))return void kxChange(t);
 // + Add match: the chosen division's teams (Men's volleyball: SOS 1 and SOS 2 (INV) instead of Super Giants of Saveetha)
 if(t.id==="nm-div"){const sp=spOf(cur.id),L=TNs(sp,t.value);["#nm-a","#nm-b"].forEach(s=>{const x=$(s);x.innerHTML=teamOpts(L.includes(x.value)?x.value:"","Choose…",sp,t.value)});$("#nm-sq").innerHTML=sqHint(sp,t.value);return}
 if(t.matches("select[data-sday]"))return void switchDay(t.value);if(t.matches("input[type=checkbox][data-act]"))act(t.dataset.act,t);else if(t.matches("select[data-f]"))field(t)});
ed.addEventListener("input",e=>{if(e.target.matches("input[data-f]"))field(e.target)});
ed.addEventListener("toggle",e=>{const d=e.target;if(d.classList&&d.classList.contains("ktmore")){d.open?kx.more.add(d.dataset.kt):kx.more.delete(d.dataset.kt)}if(d.classList&&d.classList.contains("jpx")&&cur){d.open?jpOpen.add(cur.id):jpOpen.delete(cur.id)}},true);   // a fixture's "All matches and settings" stays as it was left
function act(a,el){
 if(a==="adj")return openAdjust(cur.id);
 const r=cur.rec,i=+el.dataset.r,n=el.dataset.n,d=el.dataset.d;
 if(a==="cload"){const cr=conflictRec;cur.rec=cr?clone(cr):blank(cur.id);cur.rev=cr?cr.rev:0;if(cr)S.ev[cur.id]=cr;else delete S.ev[cur.id];delete cur.rec.rev;delete cur.rec.at;cur.changed=prepare(cur.id,cur.rec);conflictRec=undefined;setDirty(cur.changed);renderPicker();return renderEvent()}
 if(a==="cmine"){cur.rev=conflictRec?conflictRec.rev:0;conflictRec=undefined;renderEvent();return save()}
 if(a==="clear"){if(!clearArm){clearArm=setTimeout(()=>{clearArm=0;if(cur)renderEvent()},5000);return renderEvent()}clearTimeout(clearArm);clearArm=0;return clearEvent()}
 if(a==="st"){const v=el.dataset.v,was=r.st;   // tapping Upcoming or Live now again switches it off
  if(v==="soon"){r.soon=!(r.st==="up"&&r.soon);if(r.soon)r.st="up"}else{r.st=v==="live"&&r.st==="live"?"up":v;r.soon=false}
  if(r.st!=="live")r.rounds.forEach(x=>x.live=false);
  if(r.st==="done"&&was!=="done"){r.dn=Date.now();delete r.nolv}else if(r.st!=="done"){delete r.dn;delete r.nolv}}   // completed now: on LIVE (tagged COMPLETED) for the rest of today
 else if(a==="lvshow")r.nolv=!el.checked;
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
 else if(a==="qft"){const k=el.dataset.k,l=r.qf[k]||[];r.qf[k]=l.includes(n)?l.filter(x=>x!==n):TN.filter(x=>x===n||l.includes(x))}
 else if(a==="shadd")r.sh[d][+el.dataset.i].push("");   // + Shared: another batch in that place
 else if(a==="shdel")r.sh[d][+el.dataset.i].splice(+el.dataset.j,1);
 else if(a==="jpt"){const j=r.jp[d];j.t=j.t.includes(n)?j.t.filter(x=>x!==n):[...j.t,n];if(!j.t.includes(j.dd))j.dd="";if(!j.t.includes(j.ff))j.ff=""}
 else if(a==="bdel")r.bonus.splice(+el.dataset.b,1);
 else return;
 setDirty(true);renderEvent();
}
function field(t){
 const r=cur.rec,f=t.dataset.f,v=t.value,i=+t.dataset.r,n=t.dataset.n,d=t.dataset.d,b=r.bonus[+t.dataset.b];
 const numv=v===""||!isFinite(+v)?null:+v;
 if(f==="venue"||f==="time")r[f]=v;
 else if(f==="cname"){r.name=v;renderPicker();const h=$("#ed").querySelector(".eh h2");if(h)h.textContent=(isDeck(cur.id)?deckNm(r):isMis(cur.id)?misNm(r):v)||meta(cur.id,{}).name}else if(f==="cdate"){r.date=v;renderPicker()}
 else if(f==="ttime"){const x=r.teams.find(x=>x.n===n);if(x)x.time=v}
 else if(f==="rname")r.rounds[i].name=v;
 else if(f==="rtime")r.rounds[i].time=v;
 else if(f==="sc"){const x=r.rounds[i];x.sc=x.sc||{};if(numv===null)delete x.sc[n];else x.sc[n]=numv}
 else if(f==="res"){r.res[d][+t.dataset.i]=v;setDirty(true);return renderEvent()}
 else if(f==="sh")r.sh[d][+t.dataset.i][+t.dataset.j]=v;
 else if(f==="en"){const w=v.trim(),dflt=EK.en(EK.byId[cur.id]);if(w&&w!==dflt)r.en=w;else delete r.en;const h=$("#ed").querySelector(".eh h2");if(h)h.textContent=meta(cur.id,r).name}   // empty or the usual one: the usual English name
 else if(f==="ttl"){r.ttl=v.trim();const h=$("#ed").querySelector(".eh h2");if(h)h.textContent=meta(cur.id,r).name}
 else if(f==="aw"){if(v)r.aw[t.dataset.k]=v;else delete r.aw[t.dataset.k]}
 else if(f==="dp"){if(numv===null)delete r.dp[n];else r.dp[n]=numv}
 else if(f==="cx"){const k=t.dataset.k;r.cx[k]=r.cx[k]||{};if(numv===null||numv===0)delete r.cx[k][n];else r.cx[k][n]=numv}
 else if(f==="b30")r.mx.b30=v;
 else if(f==="sub"){const k=t.dataset.k;r.sub=r.sub||{};const a=(r.sub[k]||["","",""]).slice();a[+t.dataset.i]=v;r.sub[k]=a;
  const d=t.closest("details");if(d)d.querySelector("summary small").textContent=subSum(a)}
 else if(f==="att"){if(numv===null)delete r.mx.att[n];else r.mx.att[n]=numv}
 else if(f==="jdd")r.jp[d].dd=v;else if(f==="jff")r.jp[d].ff=v;
 else if(f==="bn")b.n=v;else if(f==="bp")b.pts=numv;else if(f==="bnote")b.note=v;
 setDirty(true);renderResult();
}

/* ---------- saving ---------- */
$("#save").onclick=()=>tab==="match"?(tapOn(mc)?tapSave(mc):saveMatch()):save();
async function save(){
 if(!cur||saving)return;
 if(isMis(cur.id)&&!(cur.rec.name||"").trim())cur.rec.name="Misconduct";   // the heading is optional: shown as plain "Misconduct"
 if(isX(cur.id)&&!slotOf(cur.id)&&!(cur.rec.name||"").trim())return toast("Give this points entry a name.",1);
 const bad=cur.rec.bonus.find(b=>!b.n||b.pts==null);if(bad)return toast("Each older bonus line needs a team and points (or remove it).",1);
 saving=true;$("#save").disabled=true;$("#bs").textContent="Saving…";
 try{const j=await api("POST",{action:"saveEvent",id:cur.id,rec:cur.rec,rev:cur.rev});
  if(j.status===409){conflictRec=j.rec||null;renderEvent();setDirty(true);return toast("Not saved: someone else changed this event. Choose what to keep.",1)}
  S.ev[cur.id]=j.rec;cur.rev=j.rec.rev;cur.rec=clone(j.rec);delete cur.rec.rev;delete cur.rec.at;prepare(cur.id,cur.rec);cur.changed=false;
  setDirty(false);renderPicker();renderEvent();const hc=heldCat(cur.id);
  toast(hc?`Saved. ${hc} is kept off the main site: it counts in Standings here and shows on the website when you reveal it.`:"Saved. The website shows it within about 10 seconds.");
 }catch(e){if(!e.silent){toast(e.message,1);setDirty(true)}}
 finally{saving=false;$("#save").disabled=false}
}
async function clearEvent(){
 const sl=slotOf(cur.id),X=isX(cur.id)&&!sl,w=isA(cur.id)?"card":isX(cur.id)?"entry":"event";
 const next=()=>{dirty=false;if(X&&!sl){cur=null;view="home";return renderPicker()}const id=sl?slotMap().of[sl.id]:cur.id;cur=null;openEvent(id)};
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
  if(tab==="match"){const s=mc&&S.mt.find(x=>x.id===mc.id);if(mc&&!s&&!mc.saving){mc=null;showTab("scores");return renderEvent()}
   if(s&&(s.rev||0)>mc.rev&&!mc.dirty&&!mc.saving){Object.assign(mc,{m:clone(s),rev:s.rev,at:s.at});renderMatch()}return}
  if(tab!=="scores")return;renderPicker();if(view!=="event"||!cur||pk.open)return;const now=S.ev[cur.id]?S.ev[cur.id].rev:0;if(now!==before)openEvent(cur.id);else renderResult()}catch(e){}},20000);

/* ---------- match scores (sports.js): the Simhastra team sports; the overall score of each match is typed in and saved ---------- */
const spOf=id=>{const e=EK.byId[id];return e&&e.c===3?EKM.sportOf(e.n):""};
const STAGES=["Match 1","Match 2","Match 3","Quarter-final 1","Quarter-final 2","Quarter-final 3","Quarter-final 4","Semi-final 1","Semi-final 2","3rd place match","Final"];
const mtitle=m=>[m.div,m.name].filter(Boolean).join(" · ")||"Match";
const mchip=st=>st==="live"||st==="done"?`<i class="mst ${st}">${st==="live"?"LIVE":"FINAL"}</i>`:"";
function divOpts(id){const S_=EKM.SPORTS[spOf(id)];return S_.divs||((cur&&cur.id===id&&cur.rec.card)?cur.rec.card.div:RULES.cardFor(EK.byId[id]).div)||[]}
/* ---------- KNOCKOUT FIXTURES (bracket.js): set up here, in the sport's event screen; the website shows them on LIVE › Fixtures.
   Creating one makes (or links) its matches; every later match is made (or changed) by the server as results come in.
   Each fixture shows a "Score a match" list on top (and its live matches as buttons); the rounds, switches and actions are folded below. ---------- */
let kx={ed:null,more:new Set()};   // ed: the fixture being set up {ev, div, id, rev, pick (teams ticked), slots (first-round order), from (built from N matches), show, third}; more: fixtures whose "All matches" part is open
const ktOf=(id,div)=>(S.kt||[]).find(t=>t.ev===id&&(t.div||"")===(div||""));
const ktById=tid=>(S.kt||[]).find(t=>t.id===tid);
const KST={bye:"BYE",wait:"TO BE DECIDED",up:"UPCOMING",ready:"READY",live:"LIVE",tie:"TIE",done:"FINAL"};
const side=s=>s.t||s.wait||"BYE";
const gTitle=g=>{const n=g.m&&g.m.name||g.name;return(g.no&&!/^match\b/i.test(n)?"Match "+g.no+" · ":"")+n};   // "Match 3 · Semi-final 1", or just "Match 1" when the match is named so
const loose=(id,d)=>S.mt.filter(m=>m.ev===id&&(m.div||"")===(d||"")&&!m.kt);   // this division's matches that are in no fixture
function fixturesHTML(id){
 const D=divOpts(id),list=D.length?D:[""],mine=(S.kt||[]).filter(t=>t.ev===id),live=S.mt.filter(m=>m.st==="live"&&mine.some(t=>t.id===m.kt)).length;
 return `<div class="card kts" data-sec="fix" data-lab="Fixture" data-def="shut"${kx.ed&&kx.ed.ev===id?" data-force":""}><h3>Knockout fixture <small>on LIVE › Fixtures</small></h3>${list.map(d=>{
  if(kx.ed&&kx.ed.ev===id&&kx.ed.div===d)return ktEditHTML(d);
  const T=ktOf(id,d);if(T)return ktHTML(T);
  const n=loose(id,d).length;
  return `<div class="ktnew">${n?`<button class="btn pri" data-kx="infer" data-d="${esc(d)}">Build from the ${n} match${n>1?"es":""} played${d?" · "+esc(d):""}</button>`:""}<button class="btn" data-kx="new" data-d="${esc(d)}">+ Create fixture${d?" · "+esc(d):""}</button></div>`}).join("")}</div>`;
}
function ktHTML(T){
 const B=EKB.resolve(T,S.mt),k=T.id,place=cur&&cur.rec.card&&cur.rec.card.mode==="place",n=loose(T.ev,T.div).length;
 const real=r=>r.games.filter(g=>g.st!=="none"&&g.st!=="bye");
 const groups=B.rounds.map(r=>[r.name,real(r)]).concat(B.third&&B.third.st!=="none"&&B.third.st!=="bye"?[["Third place",[B.third]]]:[]).filter(x=>x[1].length);
 const opt=g=>`<option value="${g.k}"${g.m?"":" disabled"}>${esc(gTitle(g)+" · "+side(g.A)+" vs "+side(g.B)+" · "+(KST[g.st]||""))}</option>`;
 const lives=B.games.filter(g=>g.st==="live"&&g.m);
 const row=g=>{
  const who=g.st==="bye"?`${esc(side(g.A.bye?g.B:g.A))} <i class="ktvs">goes through (bye)</i>`:`${esc(side(g.A))} <i class="ktvs">vs</i> ${esc(side(g.B))}`;
  const res=g.m&&(g.st==="done"||g.st==="live")?EKM.info(g.m).text||EKM.line(g.m):g.st==="tie"?"Level: open it and declare who goes through":"";
  return `<button class="ktb" data-kx="open" data-t="${k}" data-k="${g.k}"${g.st==="bye"?" disabled":""}><span class="pn"><b>${who}</b><small>${esc([g.no?gTitle(g):"",res].filter(Boolean).join(" · "))}</small></span><i class="kst ${g.st}">${KST[g.st]||""}</i></button>`};
 return `<div class="kto"><div class="ktoh"><b>${esc(T.div||"Fixture")}</b><i class="kst ${T.show?"done":"wait"}">${T.show?"ON THE WEBSITE":"NOT SHOWN YET"}</i><span>${B.teams.length} teams · ${B.rounds.map(r=>r.name).join(" → ")}</span></div>
  <label class="ktgo">Score a match<select data-kx="go" data-t="${k}"><option value="" data-ph>Choose a match…</option>${groups.map(([nm,gs])=>`<optgroup label="${esc(nm)}">${gs.map(opt).join("")}</optgroup>`).join("")}</select></label>
  ${lives.map(g=>`<button class="ktlv" data-kx="open" data-t="${k}" data-k="${g.k}"><i class="kst live">LIVE</i><span>${esc(gTitle(g))} · ${esc(EKM.line(g.m))}</span><b aria-hidden="true">›</b></button>`).join("")}
  ${B.champion?`<p class="ktc"><b>Champion: ${esc(B.champion)}</b>${B.runnerUp?` · Runner-up: ${esc(B.runnerUp)}`:""}${B.thirdPlace?` · Third: ${esc(B.thirdPlace)}`:""}</p>
   ${place?`<button class="btn" data-kx="fill" data-t="${k}">Fill placings from the fixture</button><p class="hint">Puts these teams in the placings on this event's card below. Check them, then tap Save.</p>`:""}`:""}
  ${!B.started&&n?`<button class="btn pri" data-kx="rebuild" data-t="${k}">Rebuild from the ${n} match${n>1?"es":""} played</button><p class="hint">This fixture has no results yet, but ${n} match${n>1?"es":""} of this division ${n>1?"were":"was"} played outside it. Rebuilding arranges the fixture from them and links them in.</p>`:""}
  <details class="ktmore" data-kt="${k}"${kx.more.has(k)?" open":""}><summary>All matches and settings</summary>
   <label class="chk"><input type="checkbox" data-kx="show" data-t="${k}"${T.show?" checked":""}> Show on the website</label>
   <label class="chk"><input type="checkbox" data-kx="third" data-t="${k}"${T.third?" checked":""}${B.R<2?" disabled":""}> Third-place match (the two semi-final losers)</label>
   ${B.rounds.map(r=>{const gs=r.games.filter(g=>g.st!=="none");return gs.length?`<h4>${r.name}</h4>${gs.map(row).join("")}`:""}).join("")}
   ${B.third&&B.third.st!=="none"?`<h4>Third place</h4>${row(B.third)}`:""}
   <div class="ktact"><button class="btn" data-kx="edit" data-t="${k}"${B.started?" disabled":""}>Change teams or order</button><button class="btn warn" data-kx="reset" data-t="${k}">Reset fixture</button><button class="btn warn" data-kx="del" data-t="${k}">Delete fixture</button></div>
   ${B.started?`<p class="hint">Results are in, so the teams and their order are fixed. Reset the fixture to change them.</p>`:""}
  </details></div>`;
}
function ktEditHTML(d){
 const E=kx.ed,n=E.pick.length,size=E.slots.length,byes=size-n;
 const opt=v=>`<option value="">BYE</option>`+E.pick.map(t=>`<option value="${esc(t)}"${t===v?" selected":""}>${esc(t)}</option>`).join("");
 const pairs=[];for(let i=0;i<E.slots.length;i+=2)pairs.push(i);
 return `<div class="kte"><h4>${E.id?"Change the":"New"} fixture${d?" · "+esc(d):""}</h4>
  ${E.from?`<p class="mtx">Worked out from ${E.from} match${E.from>1?"es":""} already played. Check the first round below, then tap <b>${E.id?"Save changes":"Create fixture"}</b>: those matches are linked into the fixture with their scores, nothing is entered again.</p>`:""}
  <p class="hint"><b>1.</b> Tick the teams taking part. A team you tick goes into a free place; a team you untick leaves a bye.</p>
  <div class="ktpick">${TNs(spOf(E.ev),E.div).map(t=>`<label class="chk"><input type="checkbox" data-kx="pick" value="${esc(t)}"${E.pick.includes(t)?" checked":""}> ${esc(t)}</label>`).join("")}</div>
  ${sqHint(spOf(E.ev),E.div)}
  ${n>=2?`<p class="hint"><b>2.</b> First round: ${size} places, ${byes?byes+" bye"+(byes>1?"s":"")+" (a team with a bye goes straight to the next round)":"no byes"}. Change any place to move a team or a bye: the two swap places.</p>
  ${pairs.map((i,j)=>`<div class="ktpair"><span>Game ${j+1}</span><select data-kx="slot" data-i="${i}" aria-label="Game ${j+1}, first team">${opt(E.slots[i])}</select><small>vs</small><select data-kx="slot" data-i="${i+1}" aria-label="Game ${j+1}, second team">${opt(E.slots[i+1])}</select></div>`).join("")}
  <button class="btn" data-kx="auto">Arrange automatically</button><p class="hint">Arrange automatically seeds the ticked teams afresh${E.from?" and drops the draw worked out from the matches":""}.</p>`:`<p class="hint">Tick at least two teams.</p>`}
  ${E.id?"":`<label class="chk"><input type="checkbox" data-kx="eshow"${E.show?" checked":""}> Show on the website straight away</label>`}
  <div class="ktact"><button class="btn pri" data-kx="save"${n>=2?"":" disabled"}>${E.id?"Save changes":"Create fixture"}</button><button class="btn" data-kx="cancel">Cancel</button></div></div>`;
}
/* save a fixture; true when saved. A change that clears played matches is asked about first */
async function ktSave(t,cascade){
 const j=await api("POST",Object.assign({action:"saveTourney",t,rev:t.rev||0},cascade?{cascade:true}:{}));
 if(j.status===409&&j.confirm){if(!askClear(j.confirm))return false;return ktSave(t,true)}
 takeLists(j);
 if(j.status===409){toast("Someone else changed this fixture just now: their version is shown. Make your change again.",1);return false}
 return true;
}
/* the editor, filled in from the draw worked out from the matches played (new fixture, or a fixture with no results yet) */
function fromMatches(id,d,T){
 const r=EKB.infer(loose(id,d));
 if(r.error){toast(r.error,1);return false}
 const L=TNs(spOf(id),d);kx.ed={ev:id,div:d,pick:L.filter(t=>r.slots.includes(t)).concat(r.slots.filter(t=>t&&!L.includes(t))),slots:r.slots,id:T?T.id:"",rev:T?T.rev:0,show:true,third:r.third,from:r.used};
 return true;
}
async function kxAct(b){
 const a=b.dataset.kx,T=b.dataset.t?ktById(b.dataset.t):null,id=cur.id,busy=x=>{b.disabled=x};
 if(a==="new"){const d=b.dataset.d||"",L=TNs(spOf(id),d);kx.ed={ev:id,div:d,pick:L,slots:EKB.build(L),id:"",rev:0,show:false};return renderEvent()}
 if(a==="infer"){const d=b.dataset.d||"",L=TNs(spOf(id),d);if(!fromMatches(id,d))kx.ed={ev:id,div:d,pick:L,slots:EKB.build(L),id:"",rev:0,show:false};return renderEvent()}
 if(a==="rebuild"&&T){if(fromMatches(id,T.div||"",T))renderEvent();return}
 if(a==="edit"&&T){const L=TNs(T.sp,T.div||""),pick=L.filter(n=>T.slots.includes(n)).concat(T.slots.filter(n=>n&&!L.includes(n)));kx.ed={ev:id,div:T.div||"",pick,slots:T.slots.slice(),id:T.id,rev:T.rev};return renderEvent()}
 if(a==="cancel"){kx.ed=null;return renderEvent()}
 if(a==="auto"&&kx.ed){kx.ed.slots=EKB.build(kx.ed.pick);kx.ed.from=0;return renderEvent()}
 if(a==="save"&&kx.ed){const E=kx.ed,old=E.id?ktById(E.id):null;busy(true);
  const t=Object.assign(old?clone(old):{third:!!E.third,show:!!E.show,sch:{}},{id:E.id||undefined,rev:E.rev,sp:spOf(id),ev:id,div:E.div,slots:E.slots});if(old&&E.third)t.third=true;
  try{if(await ktSave(t)){kx.ed=null;toast(E.from?(E.id?"Fixture rebuilt from the matches played.":"Fixture created from the matches played"+(E.show?": it is on the website now (LIVE › Fixtures).":".")):E.id?"Fixture saved.":"Fixture created: its first-round matches are ready to score.")}}
  catch(e){if(!e.silent)toast(e.message,1)}finally{busy(false)}return renderEvent()}
 if(a==="open"&&T){const g=EKB.resolve(T,S.mt).byKey[b.dataset.k];if(!g)return;if(g.m)return openMatch(g.m.id);return toast(g.st==="wait"?"The teams for this match are not known yet: they come from the earlier matches.":"This match is not ready yet.",1)}
 if(a==="reset"&&T){if(!confirm("Reset the whole fixture"+(T.div?" ("+T.div+")":"")+"? Every result in it is cleared and the first round starts again."))return;busy(true);
  try{const j=await api("POST",{action:"resetTourney",tid:T.id,rev:T.rev});takeLists(j);toast(j.status===409?"Someone else changed this fixture just now: try again.":"Fixture reset.",j.status===409)}catch(e){if(!e.silent)toast(e.message,1)}finally{busy(false)}return renderEvent()}
 if(a==="del"&&T){if(!confirm("Delete this fixture"+(T.div?" ("+T.div+")":"")+"? Matches already played stay as ordinary matches; the others are removed."))return;busy(true);
  try{const j=await api("POST",{action:"delTourney",tid:T.id,rev:T.rev});takeLists(j);toast(j.status===409?"Someone else changed this fixture just now: try again.":"Fixture deleted.",j.status===409)}catch(e){if(!e.silent)toast(e.message,1)}finally{busy(false)}return renderEvent()}
 if(a==="fill"&&T){const B=EKB.resolve(T,S.mt),r=cur.rec,D=divOpts(id),d=D.includes(T.div)?T.div:"";
  if(!r.res||!Array.isArray(r.res[d]))return toast("This event's card has no placings to fill.",1);
  const p=[B.champion,B.runnerUp,B.thirdPlace].map(n=>n&&EK.batch(n));r.res[d]=r.res[d].map((x,i)=>p[i]||x);setDirty(true);renderEvent();   // SOS 1 / SOS 2 (INV) → Super Giants of Saveetha
  return toast("Placings filled from the fixture. Check them on the card, then tap Save.")}
}
async function kxChange(t){
 const a=t.dataset.kx;
 if(a==="go"&&t.dataset.t){const T=ktById(t.dataset.t),g=T&&EKB.resolve(T,S.mt).byKey[t.value];t.value="";if(g&&g.m)return openMatch(g.m.id);return}
 if(a==="eshow"&&kx.ed){kx.ed.show=t.checked;return}
 if(a==="pick"&&kx.ed){const E=kx.ed,v=t.value,L=TNs(spOf(E.ev),E.div),b=EK.batch(v);
  if(t.checked&&b!==v&&E.pick.includes(b)){E.pick=E.pick.map(n=>n===b?v:n);E.slots=E.slots.map(x=>x===b?v:x)}   // SOS 1 / SOS 2 (INV) take SOS's place
  if(t.checked){if(!E.pick.includes(v))E.pick=L.filter(n=>n===v||E.pick.includes(n)).concat(E.pick.filter(n=>!L.includes(n)));
   if(!E.slots.includes(v)){const h=E.home&&E.home[v];let i=h!=null&&h<E.slots.length&&!E.slots[h]?h:E.slots.indexOf("");if(i<0){E.slots=E.slots.concat(Array(E.slots.length).fill(""));i=E.slots.indexOf("")}E.slots[i]=v}}   // back to its own place if free, else a free place (a full draw doubles, the new half all byes)
  else{E.pick=E.pick.filter(n=>n!==v);E.home=E.home||{};E.home[v]=E.slots.indexOf(v);E.slots=E.slots.map(x=>x===v?"":x);while(E.slots.length>2&&E.slots.slice(E.slots.length/2).every(x=>!x))E.slots=E.slots.slice(0,E.slots.length/2)}   // a bye where it was
  return renderEvent()}
 if(a==="slot"&&kx.ed){const S_=kx.ed.slots,i=+t.dataset.i,v=t.value;if(S_[i]===v)return;
  const j=v?S_.indexOf(v):S_.findIndex((x,k)=>!x&&k!==i);
  if(j<0){toast("Every place has a team. Untick a team to make room for a bye.",1);return renderEvent()}
  [S_[i],S_[j]]=[S_[j],S_[i]];return renderEvent()}
 if((a==="show"||a==="third")&&t.dataset.t){const T=ktById(t.dataset.t);if(!T)return;const n=clone(T);n[a]=t.checked;t.disabled=true;
  try{if(await ktSave(n))toast(a==="show"?(t.checked?"The fixture is now on the website (LIVE › Fixtures).":"The fixture is hidden from the website."):(t.checked?"Third-place match added.":"Third-place match removed."))}catch(e){if(!e.silent)toast(e.message,1)}
  return renderEvent()}
}
const mtView={};   // per event: {div: the division shown ("" all), done: Completed open (null: open only when nothing is live or to come)}
function matchesHTML(id){
 const all=S.mt.filter(m=>m.ev===id),D=divOpts(id),v=mtView[id]||(mtView[id]={div:"",done:null});if(v.div&&!D.includes(v.div))v.div="";
 const l=all.filter(m=>!v.div||(m.div||"")===v.div),lv=l.filter(m=>m.st==="live"),up=l.filter(m=>m.st!=="live"&&m.st!=="done"),dn=l.filter(m=>m.st==="done").reverse();
 const showDone=v.done===null?!(lv.length||up.length):v.done;
 const row=m=>`<button class="mtr${m.st==="live"?" lv":""}" data-mt="${esc(m.id)}"><span class="pn"><b>${esc(mtitle(m))}</b><small>${esc(EKM.line(m)||"No score yet")}${m.kt?" · Knockout fixture":""}</small></span>${mchip(m.st)}<span class="ka" aria-hidden="true">›</span></button>`;
 const filt=D.length>1&&all.length>3?`<div class="mtf" role="group" aria-label="Division">${["",...D].map(d=>{const k=all.filter(m=>(!d||(m.div||"")===d)&&m.st==="live").length;return `<button data-mtdiv="${esc(d)}" class="chip sm${v.div===d?" on":""}" aria-pressed="${v.div===d}">${d?esc(d):"All"}${k?` <i class="kl">${k} LIVE</i>`:""}</button>`}).join("")}</div>`:"";
 return fixturesHTML(id)+`<div class="card mts" data-sec="mt" data-lab="Matches"><h3>Matches <small>tap a match to score it</small></h3>${filt}
  ${l.length?(lv.length?`<p class="mtg live">Live now · ${lv.length}</p>${lv.map(row).join("")}`:"")+(up.length?`<p class="mtg">Up next · ${up.length}</p>${up.map(row).join("")}`:"")+
   (dn.length?`<button class="mtg mtd" data-mtdone aria-expanded="${showDone}"><span>Completed · ${dn.length}</span><i class="cv" aria-hidden="true"></i></button>${showDone?dn.map(row).join(""):""}`:"")
   :`<p class="hint">${all.length?"No matches in this division yet.":"No matches yet. Add one to show its score on the website."}</p>`}
  <details class="addm"><summary>+ Add match</summary>
   ${D.length?`<label>Division<select id="nm-div">${D.map(d=>`<option>${esc(d)}</option>`).join("")}</select></label>`:""}
   <label>Match<input id="nm-name" list="nm-list" placeholder="e.g. Semi-final 1" maxlength="60"></label><datalist id="nm-list">${STAGES.map(x=>`<option value="${x}">`).join("")}</datalist>
   <div class="two"><label>Team A<select id="nm-a">${teamOpts("","Choose…",spOf(id),D[0]||"")}</select></label><label>Team B<select id="nm-b">${teamOpts("","Choose…",spOf(id),D[0]||"")}</select></label></div><div id="nm-sq">${sqHint(spOf(id),D[0]||"")}</div>
   <button class="btn pri" data-act="madd">Add match</button></details></div>`;
}
async function addMatch(b){
 const id=cur.id,sp=spOf(id),name=($("#nm-name").value||"").trim();
 if(!name)return toast("Name the match, e.g. Semi-final 1.",1);
 const o={ev:id,name,div:$("#nm-div")?$("#nm-div").value:"",fin:EKM.isFinal(name),a:$("#nm-a").value,b:$("#nm-b").value};
 if(!o.a||!o.b||o.a===o.b)return toast("Choose two different teams.",1);
 b.disabled=true;
 try{const j=await api("POST",{action:"saveMatch",m:EKM.newMatch(sp,o),rev:0});S.mt.push(j.m);openMatch(j.m.id)}catch(e){if(!e.silent)toast(e.message,1)}finally{b.disabled=false}
}

/* the score form of one match: type the score as it stands, tap Save (the bottom bar); update it as often as needed */
let mc=null,mtDel=0;
/* LIVE SCORING (basketball, kabaddi, football, volleyball, throwball). "Tap to score": the score's buttons, each tap saved by itself (quick taps go as one save);
   if another scorer saves the same match meanwhile, their score is kept and the taps made here are added to it.
   "Type the score" is the form above. The Quarter (basketball) or Half (kabaddi) buttons put e.g. "Quarter 3" or "2nd half" under the
   match's live score on the website. */
/* the sports scored by tapping: their buttons ([points, label, size: 1 wide, 2 big]) and their periods (shown under the live score on
   the website). Kabaddi: +1 / +2 / +3 for a raid's touch and bonus points or a tackle (a super tackle is +2), and All out (lona) +2.
   Football: Goal +1, and the penalty shoot-out tapped the same way once Penalties is chosen. Volleyball and throwball (sets):
   +1 per point in the set being played; a set won by its points (and 2 clear) moves the taps to the next set. */
const TAPS={
 basketball:{btn:[[1],[2],[3]],per:"Quarter",pers:[["Q1","Quarter 1"],["Q2","Quarter 2"],["HT","Half-time"],["Q3","Quarter 3"],["Q4","Quarter 4"],["OT","Overtime"]]},
 kabaddi:{btn:[[1],[2],[3],[2,"All out",1]],per:"Half",pers:[["1st","1st half"],["HT","Half-time"],["2nd","2nd half"],["ET","Extra time"],["GR","Golden raid"]]},
 football:{btn:[[1,"Goal",2]],per:"Half",pers:[["1st","1st half"],["HT","Half-time"],["2nd","2nd half"],["ET","Extra time"],["PEN","Penalties"]],pens:1},
 volleyball:{sets:1,btn:[[1,"Point",2]]},
 throwball:{sets:1,btn:[[1,"Point",2]]}};
/* what a tap changes: "a" / "b" (the score), "pa" / "pb" (penalty shoot-out), "s<set>a" / "s<set>b" (a set's points) */
const kGet=(sc,k)=>{const x=/^s(\d+)([ab])$/.exec(k);if(x)return(sc.s[+x[1]]||[0,0])[x[2]==="a"?0:1];return +sc[k]||0};
const kSet=(sc,k,v)=>{const x=/^s(\d+)([ab])$/.exec(k);if(x){if(sc.s[+x[1]])sc.s[+x[1]][x[2]==="a"?0:1]=v;return}sc[k]=v;
 if(k==="pa"&&sc.pb==null)sc.pb=0;if(k==="pb"&&sc.pa==null)sc.pa=0};
/* the set being played: the first not yet won, unless the match is decided (then its last set); mc.set when one was chosen */
function setNow(m){const sc=m.sc,need=Math.ceil(sc.bo/2),w=[0,0];
 for(let j=0;j<sc.s.length;j++){const k=EKM.setWin(sc.s[j],sc.to);if(k<0)return j;w[k]++;if(w[k]>=need)return j}return sc.s.length-1}
const setOn=m=>mc&&mc.set!=null&&mc.set<m.sc.s.length?mc.set:setNow(m);
const TAPSP=sp=>!!TAPS[sp];
const MMK="ek-mmode",mmode=()=>{try{return localStorage.getItem(MMK)==="type"?"type":"tap"}catch(e){return"tap"}};   // each phone remembers its choice
const tapOn=k=>!!k&&k.mode==="tap"&&TAPSP(k.m.sp);
/* a team's colour (data.js rc) on its tap pad, with the text colour that reads best on it; its logo beside its name */
const TCOL={};TEAMS.forEach(t=>{const c=(t.rc||"184,146,74").split(",").map(Number),L=c.map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)}),l=.2126*L[0]+.7152*L[1]+.0722*L[2];
 TCOL[t.n]={rc:c.join(","),tx:1.05/(l+.05)>=(l+.05)/.056?"#fff":"#160a0c"}});Object.keys(EK.SQ).forEach(k=>{if(TCOL[EK.SQ[k]])TCOL[k]=TCOL[EK.SQ[k]]});
const tlogo=n=>{const t=TEAMS.find(x=>x.n===EK.squad(n));return t?`<img class="tapl" src="/assets/img/teams/team-${t.n.toLowerCase().replace(/[^a-z0-9]+/g,"-")}.webp" alt="" width="26" height="26">`:""};
const tstyle=n=>{const c=TCOL[n];return c?` style="--tc:${c.rc};--tt:${c.tx}"`:""};
/* Swap ends: the two pads change sides (when teams change ends), remembered on this phone for that match */
const SWK="ek-swap",swapped=id=>{try{return(JSON.parse(store.get(SWK)||"[]")||[]).includes(id)}catch(e){return false}};
function swapSet(id,on){let l=[];try{l=JSON.parse(store.get(SWK)||"[]")||[]}catch(e){}l=l.filter(x=>x!==id);if(on)l.push(id);store.set(SWK,JSON.stringify(l.slice(-60)))}
/* the next match of the same event to score: live first, then not started, same division first */
function nextMatch(m){const l=S.mt.filter(x=>x.ev===m.ev&&x.id!==m.id&&x.st!=="done"),w=x=>(x.st==="live"?0:2)+((x.div||"")===(m.div||"")?0:1);return l.sort((a,b)=>w(a)-w(b))[0]||null}
function openMatch(id){const m=S.mt.find(x=>x.id===id);if(!m)return;mc={id,m:clone(m),rev:m.rev||0,dirty:false,at:m.at,mode:mmode(),pend:{},undo:[],ver:0,set:null};mtDel=0;
 /* a final made before its format changed (throwball: best of 3 from Dec 2026), not started yet: it takes the final's format; Save (or the first tap) keeps it */
 const S_=EKM.SPORTS[m.sp],sc=mc.m.sc;let up=false;
 if(m.fin&&S_&&S_.k==="sets"&&m.st==="up"&&sc&&sc.s.every(x=>!x[0]&&!x[1])&&(sc.bo!==S_.boF||sc.to!==S_.toF)){mc.m.sc={to:S_.toF,bo:S_.boF,s:Array.from({length:S_.boF},()=>[0,0])};mc.dirty=up=true}
 showTab("match");if(up)toast(`${S_.n} final: best of ${S_.boF} sets of ${S_.toF}. ${tapOn(mc)?"The first tap saves it (or tap Save now).":"Tap Save to keep it."}`)}
function leaveMatch(){
 if(tapOn(mc)&&mc.dirty){clearTimeout(mc.tt);tapSave(mc)}   // taps still waiting go now; nothing to confirm
 else if(mc&&mc.dirty&&!confirm("This match has unsaved changes. Leave without saving?"))return;
 mc=null;showTab("scores");renderEvent();renderPicker();setDirty(dirty)}
function mDirty(v){mc.dirty=v;paintMBar()}
function paintMBar(){if(tab!=="match"||!mc)return;const s=$("#bs"),tap=tapOn(mc),busy=tap&&(mc.q||mc.saving),at=mc.at?new Date(mc.at).toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"}):"";
 $("#save").hidden=tap&&(busy||!mc.dirty);s.className=mc.dirty&&!busy?"dirty":tap&&at?"ok":"";
 s.textContent=busy?"Saving…":mc.dirty?(mc.err?"Not saved: tap Save to try again":"Unsaved changes"):at?(tap?"✓ Saved "+at+" · each tap saves itself":"Saved "+at):tap?"Each tap saves itself":"Nothing saved yet"}
/* tap scoring: change the score, then save a moment later (several quick taps go as one save) */
function tapAdd(t,n,rec,lb){const m=mc.m;if(m.st==="done")return;const was=kGet(m.sc,t),v=Math.max(0,was+n),d=v-was;if(!d)return;
 kSet(m.sc,t,v);mc.pend[t]=(mc.pend[t]||0)+d;if(rec){mc.undo.push({t,n:d,lb:lb||""});if(mc.undo.length>40)mc.undo.shift()}
 if(m.st==="up"){m.st="live";mc.stSet=true}   // the first point starts the match
 if(TAPS[m.sp].sets&&mc.set!=null&&EKM.setWin(m.sc.s[mc.set]||[0,0],m.sc.to)>=0)mc.set=null;   // a chosen set just won: back to the set being played
 queueTap(mc);renderMatch()}
function queueTap(k,now){k.dirty=true;k.ver++;k.q=true;clearTimeout(k.tt);k.tt=setTimeout(()=>tapSave(k),now?0:500);if(mc===k)paintMBar()}
async function tapSave(k){
 clearTimeout(k.tt);if(k.saving){k.again=true;return}
 k.saving=true;k.again=false;k.q=false;k.err=false;const ver=k.ver,sent=Object.assign({},k.pend);if(mc===k)paintMBar();
 try{const cas=k.cascade;k.cascade=false;
  const j=await api("POST",Object.assign({action:"saveMatch",m:Object.assign(clone(k.m),{id:k.id}),rev:k.rev},cas?{cascade:true}:{}));
  if(j.status===409&&j.confirm){if(askClear(j.confirm)){k.cascade=true;k.again=true}else{k.err=true;toast("Not saved: nothing was changed.",1)}return}
  takeLists(j);
  if(j.status===409){
   if(!j.m){S.mt=S.mt.filter(x=>x.id!==k.id);k.dirty=false;if(mc===k){mc=null;showTab("scores");renderEvent()}return toast("This match was deleted on another device.",1)}
   const m=clone(j.m);Object.keys(k.pend).forEach(x=>kSet(m.sc,x,Math.max(0,kGet(m.sc,x)+k.pend[x])));if(k.stSet)m.st=k.m.st;if(k.perSet)m.sc.per=k.m.sc.per;
   Object.assign(k,{m,rev:j.m.rev,at:j.m.at});k.again=true;toast("Another scorer updated this match too: their points and yours are both kept.");
  }else{
   const i=S.mt.findIndex(x=>x.id===k.id);if(i>=0)S.mt[i]=j.m;else S.mt.push(j.m);
   Object.keys(sent).forEach(x=>{k.pend[x]-=sent[x];if(!k.pend[x])delete k.pend[x]});Object.assign(k,{rev:j.m.rev,at:j.m.at});
   if(k.ver===ver){k.dirty=false;k.stSet=false;k.perSet=false}
  }
 }catch(e){k.err=true;if(!e.silent)toast(e.message,1)}
 finally{k.saving=false;if(k.again||(!k.err&&k.dirty&&k.ver!==ver))k.tt=setTimeout(()=>tapSave(k),0),k.q=true;if(mc===k){renderMatch()}}
}
async function saveMatch(cascade){
 if(!mc||mc.saving)return;const k=mc;k.saving=true;$("#save").disabled=true;$("#bs").textContent="Saving…";let again=false;
 try{const j=await api("POST",Object.assign({action:"saveMatch",m:Object.assign(clone(k.m),{id:k.id}),rev:k.rev},cascade?{cascade:true}:{}));
  if(j.status===409&&j.confirm){again=askClear(j.confirm);if(!again)toast("Not saved: nothing was changed.",1);return}
  takeLists(j);
  if(j.status===409){
   if(!j.m){S.mt=S.mt.filter(x=>x.id!==k.id);if(mc===k){mc=null;showTab("scores");renderEvent()}return toast("This match was deleted on another device.",1)}
   const i=S.mt.findIndex(x=>x.id===k.id);if(i>=0)S.mt[i]=j.m;Object.assign(k,{m:clone(j.m),rev:j.m.rev,at:j.m.at,dirty:false});if(mc===k)renderMatch();
   return toast("Someone else changed this match: their score is shown now. Make your change again.",1)}
  const i=S.mt.findIndex(x=>x.id===k.id);if(i>=0)S.mt[i]=j.m;else S.mt.push(j.m);
  Object.assign(k,{rev:j.m.rev,at:j.m.at,dirty:false});if(mc===k)renderMatch();toast("Saved. The website shows it within about 10 seconds."+(k.m.kt&&k.m.st==="done"?" The fixture moves on by itself.":""));
 }catch(e){if(!e.silent)toast(e.message,1)}
 finally{k.saving=false;$("#save").disabled=false;paintMBar();if(again&&mc===k)saveMatch(true)}
}
function scoreHTML(m){
 const S_=EKM.SPORTS[m.sp],sc=m.sc,A=esc(m.a||"Team A"),B=esc(m.b||"Team B");
 const num=(f,v,lab,x)=>`<label>${lab}<input type="number" inputmode="numeric" min="0" data-mf="${f}" value="${v==null?"":v}"${x||""}></label>`;
 if(S_.k==="cricket"){const first=sc.bat==="b"?"b":"a",T=[first==="a"?A:B,first==="a"?B:A];
  return `<div class="two"><label>Bats first<select data-mf="bat"><option value="a" ${first==="a"?"selected":""}>${A}</option><option value="b" ${first==="b"?"selected":""}>${B}</option></select></label>${num("ov",sc.ov,"Overs per innings",' max="50"')}</div>`+
   [0,1].map(k=>{const I=sc.inn[k];return `<h4>${k?"2nd":"1st"} innings · ${T[k]}</h4><div class="three">${num("r"+k,I.r,"Runs")}${num("w"+k,I.w,"Wickets",' max="10"')}<label>Overs<input data-mf="o${k}" value="${EKM.ovs(I.b)}" inputmode="decimal" placeholder="e.g. 5.3"></label></div>`}).join("");}
 if(S_.k==="pts")return `<h4>${esc(S_.unit)}</h4><div class="two">${num("a",sc.a,A)}${num("b",sc.b,B)}</div>`+
  (S_.pens?`<h4>Penalty shoot-out <small>only if the match is tied</small></h4><div class="two">${num("pa",sc.pa,A)}${num("pb",sc.pb,B)}</div>`:"");
 if(S_.k==="sets")return sc.s.map((x,j)=>`<h4>${sc.bo>1?"Set "+(j+1):"Points"}</h4><div class="two">${num("s"+j+"a",x[0],A)}${num("s"+j+"b",x[1],B)}</div>`).join("");
 if(S_.k==="tennis")return `<h4>Games</h4><div class="two">${num("ga",sc.g[0],A)}${num("gb",sc.g[1],B)}</div>`;
 return "";
}
function detailsHTML(m){
 const S_=EKM.SPORTS[m.sp],sc=m.sc,D=divOpts(m.ev);
 return `<details class="card"${mc.det?" open":""} id="mdet"><summary><h3>Match details <small>name, teams, format</small></h3></summary>
  <label>Match<input data-mf="name" value="${esc(m.name)}" maxlength="60"></label>
  ${D.length?`<label>Division<select data-mf="div">${D.map(d=>`<option ${m.div===d?"selected":""}>${esc(d)}</option>`).join("")}</select></label>`:""}
  <div class="two"><label>Team A<select data-mf="a"${m.kt?" disabled":""}>${teamOpts(m.a,"Choose…",m.sp,m.div)}</select></label><label>Team B<select data-mf="b"${m.kt?" disabled":""}>${teamOpts(m.b,"Choose…",m.sp,m.div)}</select></label></div>${m.kt?`<p class="hint">The knockout fixture sets who plays in this match.</p>`:""}
  ${S_.k==="sets"?`<div class="two"><label>Set to (points)<input type="number" min="1" max="99" data-mf="to" value="${sc.to}"></label><label>Best of (sets)<select data-mf="bo">${[1,3,5].map(x=>`<option ${sc.bo===x?"selected":""}>${x}</option>`).join("")}</select></label></div>`:""}
  ${S_.k==="tennis"?`<label>Games to win<input type="number" min="1" max="9" data-mf="first" value="${sc.first}"></label>`:""}
  <label>Note on the result <small>(optional)</small><input data-mf="note" value="${esc(m.note)}" maxlength="120" placeholder="e.g. Won in a super over"></label>
  ${m.kt?"":`<button class="btn warn" data-m="mdel">${mtDel?"Tap again to delete this match":"Delete this match"}</button>`}</details>`;
}
function tapHTML(m){
 const T=TAPS[m.sp],sc=m.sc,fin=m.st==="done",u=mc.undo[mc.undo.length-1],N=t=>esc(m[t]||(t==="a"?"Team A":"Team B")),side=k=>/a$/.test(k)?"a":"b";
 const cs=T.sets?setOn(m):0,key=t=>T.sets?"s"+cs+t:t,tag=T.sets&&sc.bo>1?"Set "+(cs+1):"";
 const btn=(k,n,lb,w,who)=>`<button data-m="tap" data-t="${k}" data-n="${n}"${lb||tag?` data-lb="${esc(lb&&!T.sets?lb:tag)}"`:""}${w===1?' class="w"':w===2?' class="big"':""}${fin?" disabled":""} aria-label="${lb?esc(lb)+": add "+n:"Add "+n} to ${who}">${lb?`${esc(lb)} <b>+${n}</b>`:"+"+n}</button>`;
 const sw=swapped(mc.id),sides=sw?["b","a"]:["a","b"];
 const col=t=>{const k=key(t);return `<div class="tapc tm"${tstyle(m[t])}><p class="tapn">${tlogo(m[t])}<span>${N(t)}</span></p><p class="taps" aria-live="polite">${kGet(sc,k)}</p>
  <div class="tapb">${T.btn.map(([n,lb,w])=>btn(k,n,lb,w,N(t))).join("")}</div>
  <button class="tapm" data-m="tap" data-t="${k}" data-n="-1"${tag?` data-lb="${tag}"`:""}${fin||!kGet(sc,k)?" disabled":""} aria-label="Take 1 off ${N(t)}">−1</button></div>`};
 // sets: which set the taps go to (tap another set to correct it), and the sets won so far
 const sets=T.sets?(()=>{const w=EKM.setsWon(sc,fin),win=EKM.setWin(sc.s[cs]||[0,0],sc.to);
  return `${sc.bo>1?`<div class="tset" role="group" aria-label="Set">${sc.s.map((x,j)=>{const k=EKM.setWin(x,sc.to);return `<button data-m="set" data-v="${j}" class="${j===cs?"on":""}${k>=0?" won":""}" aria-pressed="${j===cs}">Set ${j+1}<small>${x[0]||x[1]?x[0]+"–"+x[1]:"–"}${k>=0?" · "+esc((TEAMS.find(z=>z.n===m[k?"b":"a"])||{}).sh||m[k?"b":"a"]||""):""}</small></button>`}).join("")}</div>`:""}
   <p class="tsh">${sc.bo>1?`<b>Set ${cs+1}</b> of ${sc.bo} · to ${sc.to} points (2 clear) · Sets ${w[0]} – ${w[1]}`:`To ${sc.to} points (2 clear)`}</p>
   ${win<0&&!fin&&cs>0&&!(sc.s[cs][0]||sc.s[cs][1])&&EKM.setWin(sc.s[cs-1],sc.to)>=0?`<p class="hint">Set ${cs} went to ${N(EKM.setWin(sc.s[cs-1],sc.to)?"b":"a")} (${sc.s[cs-1][0]}–${sc.s[cs-1][1]}). The taps now go to Set ${cs+1}.</p>`:""}
   ${win>=0&&!fin?`<p class="hint">${sc.bo>1?"Set "+(cs+1)+" won by "+N(win?"b":"a")+". ":"Won by "+N(win?"b":"a")+": "}${sc.bo>1&&cs<sc.s.length-1&&Math.max(...w)<Math.ceil(sc.bo/2)?"The next point goes to Set "+(cs+2)+".":"Tap <b>Final</b> when the match is over."}</p>`:""}`})():"";
 // football: the penalty shoot-out, tapped the same way, once Penalties is chosen below (or already started)
 const pens=T.pens&&(sc.per==="Penalties"||sc.pa||sc.pb)?`<h4>Penalty shoot-out <small>penalties scored</small></h4><div class="tap tpen">${sides.map(t=>{const k="p"+t;return `<div class="tapc tm"${tstyle(m[t])}><p class="tapn">${tlogo(m[t])}<span>${N(t)}</span></p><p class="taps">${kGet(sc,k)}</p>
  <div class="tapb">${btn(k,1,"Penalty scored",1,N(t))}</div><button class="tapm" data-m="tap" data-t="${k}" data-n="-1" data-lb="Penalty"${fin||!kGet(sc,k)?" disabled":""} aria-label="Take a penalty off ${N(t)}">−1</button></div>`}).join("")}</div>`:"";
 return `${sets}<div class="tap">${sides.map(col).join("")}</div>${pens}
  <div class="tapx"><button class="btn tapsw" data-m="swap" aria-pressed="${sw}">⇄ Swap ends</button><button class="btn tapu" data-m="undo"${u&&!fin?"":" disabled"}>${u&&!fin?`Undo: ${u.lb?esc(u.lb)+" ":""}${u.n>0?"+":"−"}${Math.abs(u.n)} ${N(side(u.t))}`:"Undo last tap"}</button></div>
  ${T.pens&&!pens&&!fin?`<p class="hint">A shoot-out? Tap <b>PEN</b> below to tap the penalties here.</p>`:""}
  ${fin?`<p class="hint">This match is Final. Tap <b>Live now</b> to change the score, or use Type the score.</p>`:""}`;
}
const qtrHTML=m=>!TAPS[m.sp].pers?"":`<h4>${TAPS[m.sp].per} <small>shown under the live score on the website</small></h4><div class="qtr" style="--n:${TAPS[m.sp].pers.length}" role="group" aria-label="${TAPS[m.sp].per}">${TAPS[m.sp].pers.map(([s,l])=>`<button data-m="qtr" data-v="${l}" class="${m.sc.per===l?"on":""}" aria-pressed="${m.sc.per===l}" aria-label="${l}">${s}</button>`).join("")}</div>`;
const MHINT={up:"Not started: tap Live now when it starts (it then shows on the LIVE tab), or Final when it is over.",live:"On the LIVE tab of the website. Update the score whenever you like.",done:"Final: shown with the event’s results."};
function renderMatch(){
 const box=$("#t-match");if(!mc){box.innerHTML="";return}
 const m=mc.m,e=EK.byId[m.ev];
 box.innerHTML=`<div class="card mh"><button class="back" data-m="back">← ${esc(e?nm(e):"Back")}</button>
  <div class="mhd"><h2>${esc(mtitle(m))}</h2><p>${esc(m.a||"Team A")} <i>vs</i> ${esc(m.b||"Team B")}</p></div>
  <div class="seg" role="group" aria-label="Match status">${[["live","Live now"],["done","Final"]].map(([v,t])=>`<button data-m="st" data-v="${v}" class="${m.st===v?"on "+v:""}" aria-pressed="${m.st===v}">${t}</button>`).join("")}</div>
  <p class="hint">${MHINT[m.st]}</p></div>
 <div class="card"><h3>Score</h3>${TAPSP(m.sp)?`<div class="seg mmode" role="group" aria-label="How to score">${[["tap","Tap to score"],["type","Type the score"]].map(([v,t])=>`<button data-m="mode" data-v="${v}" class="${mc.mode===v?"on soon":""}" aria-pressed="${mc.mode===v}">${t}</button>`).join("")}</div>`:""}
  ${tapOn(mc)?tapHTML(m):scoreHTML(m)}${TAPSP(m.sp)?qtrHTML(m):""}<p class="mtx res" id="mt-prev">${esc(EKM.info(m).text||"")}</p>
  <p class="hint">${tapOn(mc)?"Each tap is saved by itself: the website shows it within about 10–20 seconds.":"Type the overall score as it stands and tap <b>Save</b>."}</p></div>
 ${m.kt?winHTML(m):""}${(()=>{const n=nextMatch(m);return n?`<button class="card mnext${m.st==="done"?" hot":""}" data-m="next" data-id="${esc(n.id)}"><span class="pn"><small>${m.st==="done"?"Next match to score":"Next match"}</small><b>${esc(mtitle(n))}</b><small>${esc(n.a||"Team A")} vs ${esc(n.b||"Team B")}${n.st==="live"?" · live now":""}</small></span><span class="ka" aria-hidden="true">›</span></button>`:""})()}${detailsHTML(m)}`;
 paintMBar();
}
/* a game of a knockout fixture: who goes through (from the score, or declared for a tie-break or walkover) and Reset match */
function winHTML(m){
 const auto=EKM.info(Object.assign({},m,{w:""})).win,N=t=>esc(m[t]||(t==="a"?"Team A":"Team B"));
 return `<div class="card"><h3>Who goes through <small>knockout fixture</small></h3>
  ${m.st!=="done"?`<p class="hint">Once this match is <b>Final</b>, its winner moves on in the fixture by itself.</p>`:
   `<p class="mtx ${m.w||auto?"":"bad"}">${m.w?`Declared: <b>${N(m.w)}</b> goes through.`:auto?`<b>${N(auto)}</b> won, so they go through.`:`The score is level: choose who goes through.`}</p>
   <div class="seg" role="group" aria-label="Declare who goes through">${["a","b"].map(t=>`<button data-m="win" data-v="${t}" class="${m.w===t?"on soon":""}" aria-pressed="${m.w===t}">${N(t)}</button>`).join("")}</div>
   ${m.w?`<button class="btn" data-m="win" data-v="">Go by the score again</button>`:""}
   <p class="hint">Declare the winner only for a tie-break or a walkover; otherwise the score decides.</p>`}
  <button class="btn warn" data-m="kreset">Reset match</button><p class="hint">Clears the score and puts the match back to not started.</p></div>`;
}
const mbox=$("#t-match");
mbox.addEventListener("toggle",e=>{if(e.target.id==="mdet"&&mc)mc.det=e.target.open},true);
mbox.addEventListener("click",async e=>{
 const b=e.target.closest("[data-m]");if(!b||!mc||b.disabled)return;const a=b.dataset.m;
 if(a==="back")return leaveMatch();
 if(a==="swap"){swapSet(mc.id,!swapped(mc.id));return renderMatch()}
 if(a==="next"){const id=b.dataset.id;if(tapOn(mc)&&mc.dirty){clearTimeout(mc.tt);tapSave(mc)}else if(mc.dirty&&!confirm("This match has unsaved changes. Leave without saving?"))return;openMatch(id);return}
 if(a==="st"){const v=b.dataset.v;mc.m.st=v==="live"&&mc.m.st==="live"?"up":v;if(tapOn(mc)){mc.stSet=true;queueTap(mc,true)}else mDirty(true);return renderMatch()}   // tapping Live now again switches it off; in Tap to score it saves at once
 if(a==="mode"){const v=b.dataset.v==="type"?"type":"tap";if(v===mc.mode)return;
  if(v==="tap"&&mc.dirty){await saveMatch();if(!mc||mc.dirty)return}   // a typed score is saved before tapping starts
  if(v==="type"&&mc.dirty)await tapSave(mc);
  if(!mc)return;mc.mode=v;mc.undo=[];try{localStorage.setItem(MMK,v)}catch(err){}return renderMatch()}
 if(a==="win"){const v=b.dataset.v;mc.m.w=v==="a"||v==="b"?(mc.m.w===v?"":v):"";if(tapOn(mc))queueTap(mc,true);else mDirty(true);return renderMatch()}
 if(a==="kreset"){if(!confirm("Reset this match? Its score is cleared and it goes back to not started."))return;
  const o=mc.m;mc.m=Object.assign(EKM.newMatch(o.sp,{ev:o.ev,name:o.name,div:o.div,fin:o.fin,a:o.a,b:o.b}),{kt:o.kt,kg:o.kg,note:""});mc.undo=[];mc.pend={};mc.set=null;
  if(tapOn(mc)){mc.stSet=true;mc.perSet=true;queueTap(mc,true)}else{mDirty(true);saveMatch()}return renderMatch()}
 if(a==="tap"){const t=b.dataset.t;if(!/^(a|b|pa|pb|s\d+[ab])$/.test(t))return;return tapAdd(t,+b.dataset.n,true,b.dataset.lb)}
 if(a==="set"){const j=+b.dataset.v;mc.set=j===setNow(mc.m)?null:j;return renderMatch()}   // taps go to that set (to correct it); the set being played again when it is
 if(a==="undo"){const u=mc.undo.pop();if(u)tapAdd(u.t,-u.n,false);return}
 if(a==="qtr"){const v=b.dataset.v;mc.m.sc.per=mc.m.sc.per===v?"":v;if(tapOn(mc)){mc.perSet=true;queueTap(mc,true)}else mDirty(true);return renderMatch()}
 if(a==="mdel"){if(!mtDel){mtDel=setTimeout(()=>{mtDel=0;if(mc)renderMatch()},5000);return renderMatch()}
  clearTimeout(mtDel);mtDel=0;
  try{const j=await api("POST",{action:"delMatch",mid:mc.id,rev:mc.rev});if(j.status===409&&j.m){Object.assign(mc,{m:clone(j.m),rev:j.m.rev,dirty:false});renderMatch();return toast("Someone else changed this match just now: check it, then delete again.",1)}
   S.mt=S.mt.filter(x=>x.id!==mc.id);mc=null;showTab("scores");renderEvent();setDirty(dirty);toast("Match deleted.")}catch(err){if(!err.silent)toast(err.message,1)}}
});
// typing: numbers go into the match at once (the result line below updates); Save sends them
mbox.addEventListener("input",e=>{const t=e.target,f=t.dataset.mf;if(!f||!mc||t.tagName==="SELECT")return;
 const m=mc.m,sc=m.sc,v=t.value.trim(),n=v===""?0:Math.max(0,Math.round(+v)||0);let ok=true;
 if(/^[rw][01]$/.test(f)){const I=sc.inn[+f[1]];if(f[0]==="r")I.r=n;else I.w=Math.min(10,n)}
 else if(/^o[01]$/.test(f)){const I=sc.inn[+f[1]],x=/^(\d+)(?:\.(\d))?$/.exec(v);if(v==="")I.b=0;else if(x)I.b=(+x[1])*6+Math.min(5,+(x[2]||0));else ok=false}
 else if(f==="a"||f==="b")sc[f]=n;
 else if(f==="pa"||f==="pb")sc[f]=v===""?null:n;
 else if(/^s\d[ab]$/.test(f))sc.s[+f[1]][f[2]==="a"?0:1]=n;
 else if(f==="ga"||f==="gb")sc.g[f==="ga"?0:1]=n;
 else if(f==="ov"||f==="to"||f==="first")sc[f]=Math.max(1,n||1);
 else if(f==="name"||f==="note"){m[f]=t.value;if(f==="name")m.fin=EKM.isFinal(t.value)}
 else return;
 if(m.sp==="cricket")sc.i=sc.inn[1].r||sc.inn[1].w||sc.inn[1].b?1:0;   // the 2nd innings has started once it has a score
 t.classList.toggle("bad",!ok);if(tapOn(mc))mc.ver++;mDirty(true);const pv=$("#mt-prev");if(pv)pv.textContent=EKM.info(m).text||"";
});
mbox.addEventListener("change",e=>{const t=e.target,f=t.dataset.mf;if(!f||!mc||t.tagName!=="SELECT")return;const m=mc.m,sc=m.sc;
 if(f==="bat")sc.bat=t.value==="b"?"b":"a";
 else if(f==="bo"){sc.bo=+t.value;while(sc.s.length<sc.bo)sc.s.push([0,0]);sc.s.length=sc.bo}
 else if(f==="div"||f==="a"||f==="b")m[f]=t.value;
 else return;
 mDirty(true);renderMatch()});

/* ---------- Adjust scores ---------- */
function adjOptions(){   // same order as the picker: Batch Money Collection, Overall awards, Cheering, Ace of the Day, The Royal Deck, Surprise Event, other entries, then the days
 const M=slotMap(),o=(id,t)=>`<option value="${esc(id)}">${esc(t)}</option>`,g={};EK.order.forEach(e=>(g[e.d]=g[e.d]||[]).push(e));
 return `<optgroup label="Batch Money Collection">${SLOTS.filter(x=>x.g==="bmc").map(x=>o(M.of[x.id],x.name)).join("")}</optgroup>`+
  `<optgroup label="Overall awards">${RULES.AWARDS.map(a=>o(a.id,a.name)).join("")}</optgroup>`+
  `<optgroup label="Cheering">${SLOTS.filter(x=>x.g==="cheer").map(x=>o(M.of[x.id],"Cheering — "+dlabel(x.date))).join("")}</optgroup>`+
  `<optgroup label="Ace of the Day">${SLOTS.filter(x=>x.g==="ace").map(x=>o(M.of[x.id],"Ace of the Day — "+dlabel(x.date))).join("")}</optgroup>`+
  (misList().length?`<optgroup label="Misconduct">${misList().map(id=>o(id,"Misconduct"+(misNm(S.ev[id])?" · "+misNm(S.ev[id]):"")+(S.ev[id].date?" — "+dlabel(S.ev[id].date):""))).join("")}</optgroup>`:"")+
  (deckList().length?`<optgroup label="The Royal Deck">${deckList().map(id=>o(id,"The Royal Deck"+(deckNm(S.ev[id])?" · "+deckNm(S.ev[id]):"")+(S.ev[id].date?" — "+dlabel(S.ev[id].date):""))).join("")}</optgroup>`:"")+
  (surList().length?`<optgroup label="Surprise Event">${surList().map(id=>o(id,(S.ev[id].name||"Surprise Event")+(S.ev[id].date?" — "+dlabel(S.ev[id].date):""))).join("")}</optgroup>`:"")+
  (M.other.length?`<optgroup label="Other points">${M.other.map(id=>o(id,S.ev[id].name||"Points entry")).join("")}</optgroup>`:"")+
  DAYS.map(d=>`<optgroup label="${dlabel(d)}">${g[d].map(e=>o(e.id,nm(e)+" — "+EK.cat(e))).join("")}</optgroup>`).join("");
}
const evName=id=>id?meta(id).name:"General (not tied to an event)";
/* the form: ev "" = not chosen yet, "-" = general; from = the event it was opened from (filled in, Back goes there) */
let ajS={ev:"",from:"",team:"",why:"",n:1,per:3,p:"",note:""};
const AJR=[["short","Participants short"],["walk","Walkover"],["mis","Misconduct"],["corr","Correction"],["other","Other"]];
const shn=n=>(TEAMS.find(t=>t.n===n)||{}).sh||n;
const perOf=id=>/battle\s*dance/i.test(id&&EK.byId[id]?EK.byId[id].n:"")?2:3;   // per participant short: −3 (Imperium Royale rulebook), −2 in Battle Dance
function openAdjust(ev){ajS={ev:ev||"",from:ev||"",team:"",why:"",n:1,per:perOf(ev),p:"",note:""};showTab("adjust")}
function ajLabel(){const p=+ajS.p,t=ajS.team?shn(ajS.team):"";return !ajS.p||!isFinite(p)||!p?"Add adjustment":p<0?`Take ${EK.fmt(-p)} point${p===-1?"":"s"}${t?" from "+t:""}`:`Give ${EK.fmt(p)} point${p===1?"":"s"}${t?" to "+t:""}`}
const ajShort=()=>{ajS.p=String(-ajS.per*ajS.n);ajS.note=ajS.n+" participant"+(ajS.n>1?"s":"")+" short"};
function renderAdjust(keepForm){
 const box=$("#t-adjust");if(keepForm&&box.querySelector("#aj-p")){if($("#aj-ev"))ajS.ev=$("#aj-ev").value;ajS.p=$("#aj-p").value;ajS.note=$("#aj-note").value}
 const list=S.adj.slice().sort((a,b)=>(b.at||0)-(a.at||0)),tot={};S.adj.forEach(a=>tot[a.n]=(tot[a.n]||0)+a.pts);
 const F=ajS.from,fn=F?meta(F).title||meta(F).name:"",fd=F?dayOfId(F):"";
 box.innerHTML=`<div class="card aja"><button class="back" data-aj="back">← ${F?"Back to "+esc(fn):"Back to scores"}</button><h2>${F?"Adjust · "+esc(fn):"Adjust scores"}</h2>
  <p class="hint">Counts in the standings straight away, whatever the event’s status, and shows with the event on the website.</p>
  ${F?`<p class="ajev">Counts with <b>${esc(fn)}</b>${fd&&fd!=="0"?" · "+esc(dparts(fd).dm):""} <button class="lnk" data-aj="anyev">Change</button></p>`:`<label>Event<select id="aj-ev"><option value="">Choose an event…</option><option value="-" data-sub="Counts on the day it is added">General (not tied to an event)</option>${adjOptions()}</select></label>`}
  <p class="lab2">Batch</p><div class="chips">${TN.map(n=>`<button class="chip${ajS.team===n?" on":""}" data-aj="team" data-n="${esc(n)}" aria-pressed="${ajS.team===n}">${esc(shn(n))}</button>`).join("")}</div>
  <p class="lab2">Reason</p><div class="chips">${AJR.map(([k,t])=>`<button class="chip sm${ajS.why===k?" on":""}" data-aj="why" data-k="${k}" aria-pressed="${ajS.why===k}">${t}</button>`).join("")}</div>
  ${ajS.why==="short"?`<div class="ajs"><span>Participants short</span><button class="x" data-aj="n" data-d="-1" aria-label="One fewer"${ajS.n<=1?" disabled":""}>−</button><b aria-live="polite">${ajS.n}</b><button class="x" data-aj="n" data-d="1" aria-label="One more">+</button></div>
   <div class="seg ajper" role="group" aria-label="Points per participant short">${[3,2].map(v=>`<button data-aj="per" data-v="${v}" class="${ajS.per===v?"on soon":""}" aria-pressed="${ajS.per===v}">−${v} each${v===2?" (Battle Dance)":""}</button>`).join("")}</div>`:""}
  <label>Points<input id="aj-p" type="number" step="any" inputmode="decimal" placeholder="e.g. 10 or -6" value="${esc(ajS.p)}"></label>
  <label>Note <small>(shown with it)</small><input id="aj-note" list="adjnotes" maxlength="120" placeholder="e.g. Walkover" value="${esc(ajS.note)}"></label>
  <button class="btn pri ajgo" data-aj="add">${esc(ajLabel())}</button></div>
 <div class="card"><h3>Adjustments so far</h3>
  ${Object.keys(tot).length?`<p class="hint">Net per team: ${Object.keys(tot).map(n=>`${esc(n)} ${sgn(tot[n])}`).join(" · ")}</p>`:""}
  ${list.length?list.map(a=>`<div class="aj"><div><b class="${a.pts<0?"neg":"pos"}">${sgn(a.pts)}</b> ${esc(a.n)}<small>${esc(evName(a.ev))}${a.note?" · "+esc(a.note):""} · ${tlabel(a.at)}</small></div><button class="x" data-aj="del" data-id="${esc(a.id)}" aria-label="Delete adjustment">${adjDel===a.id?"✓?":"×"}</button></div>`).join(""):`<p class="hint">None yet.</p>`}</div>`;
 if($("#aj-ev")){$("#aj-ev").value=ajS.ev;if($("#aj-ev").value!==ajS.ev)$("#aj-ev").value=""}
}
$("#t-adjust").addEventListener("input",e=>{if(e.target.id==="aj-p"){ajS.p=e.target.value;const g=$(".ajgo");if(g)g.textContent=ajLabel()}});
$("#t-adjust").addEventListener("click",async e=>{
 const b=e.target.closest("[data-aj]");if(!b)return;const a=b.dataset.aj;
 if(a==="back")return showTab("scores");
 const keep=()=>renderAdjust(true);
 if(a==="anyev"){keep();ajS.ev=ajS.from;ajS.from="";return renderAdjust()}
 if(a==="team"){keep();ajS.team=ajS.team===b.dataset.n?"":b.dataset.n;return renderAdjust()}
 if(a==="why"){keep();const k=b.dataset.k,was=ajS.why,auto=!ajS.note||AJR.some(([,t])=>t===ajS.note)||/participants? short$/.test(ajS.note);
  ajS.why=was===k?"":k;if(ajS.why==="short"){ajS.n=Math.max(1,ajS.n);ajShort()}else{if(was==="short")ajS.p="";if(auto)ajS.note=ajS.why?AJR.find(([x])=>x===ajS.why)[1]:""}return renderAdjust()}
 if(a==="n"){keep();ajS.n=Math.max(1,Math.min(30,ajS.n+(+b.dataset.d)));ajShort();return renderAdjust()}
 if(a==="per"){keep();ajS.per=+b.dataset.v===2?2:3;ajShort();return renderAdjust()}
 if(a==="add"){keep();
  const ev=ajS.from||ajS.ev,adj={ev:ev==="-"?"":ev,n:ajS.team,pts:ajS.p===""?null:+ajS.p,note:ajS.note.trim()};
  if(!ev)return toast("Choose the event it counts with (or General).",1);if(!adj.n)return toast("Choose a batch.",1);if(!adj.pts||!isFinite(adj.pts))return toast("Enter the points (not 0). Use a minus sign to take points away.",1);
  b.disabled=true;
  try{const j=await api("POST",{action:"addAdj",adj});S.adj.push(j.adj);Object.assign(ajS,{team:"",why:"",n:1,p:"",note:""});renderAdjust();toast(`${sgn(j.adj.pts)} for ${j.adj.n} added. The website shows it within about 10 seconds.`)}
  catch(err){if(!err.silent)toast(err.message,1)}finally{b.disabled=false}
 }
 if(a==="del"){const id=b.dataset.id;
  if(adjDel!==id){adjDel=id;renderAdjust(true);setTimeout(()=>{if(adjDel===id){adjDel="";if(tab==="adjust")renderAdjust(true)}},4000);return}
  adjDel="";
  try{await api("POST",{action:"delAdj",aid:id});S.adj=S.adj.filter(x=>x.id!==id);renderAdjust(true);toast("Adjustment deleted.")}catch(err){if(!err.silent)toast(err.message,1)}
 }
});

/* ---------- notice board: news and changes shown at the top of the main site's schedule page (the 5 newest) ---------- */
let nbDel="",nbEd="";   // nbEd: the notice being corrected
function renderNotices(keepForm){
 const box=$("#t-notes"),prev=keepForm&&box.querySelector("#nb-t")?{t:$("#nb-t").value,i:$("#nb-i").checked}:null;
 const l=S.notes.slice().sort((a,b)=>(b.at||0)-(a.at||0)),td=today(),n=l.filter(x=>new Date(x.at).toLocaleDateString("en-CA")===td).length;
 box.innerHTML=`<div class="card"><h3>${nbEd?"Edit notice":"Notice board"}</h3>
  <p class="hint">Shows at the top of the main site’s schedule page, newest first: the 5 newest notices are on the site. A new notice appears within about 10 seconds.</p>
  <label>Notice<textarea id="nb-t" maxlength="280" rows="3" placeholder="e.g. Rangotsav moves to 10:00 AM in the Main Auditorium."></textarea></label>
  <p class="hint nbc"><span id="nb-c">0</span> / 280</p>
  <label class="chk"><input type="checkbox" id="nb-i"> Important: highlight it in red</label>
  ${nbEd?`<div class="ldva"><button class="btn pri" data-nb="save">Save changes</button><button class="btn" data-nb="cancel">Cancel</button></div><p class="hint">It keeps its place and time on the main site.</p>`:`<button class="btn pri" data-nb="add">Post notice</button>`}</div>
 <div class="card"><h3>Posted</h3><p class="hint">Today: ${n} notice${n===1?"":"s"}. <span class="nbon">●</span> = on the main site now.</p>
  ${l.length?l.map((x,i)=>`<div class="nbi${x.imp?" imp":""}"><div><small>${i<5?'<b class="on">●</b> ':""}${tlabel(x.at)}${x.imp?' · <b class="im">Important</b>':""}</small><p>${esc(x.text)}</p></div><button class="x nbe${nbEd===x.id?" on":""}" data-nb="edit" data-id="${esc(x.id)}" aria-label="Edit notice">✎</button><button class="x" data-nb="del" data-id="${esc(x.id)}" aria-label="Delete notice">${nbDel===x.id?"✓?":"×"}</button></div>`).join(""):`<p class="hint">No notices yet.</p>`}</div>`;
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
 if(b.dataset.nb==="edit"){const x=S.notes.find(n=>n.id===b.dataset.id);if(!x)return;nbEd=x.id;renderNotices();$("#nb-t").value=x.text;$("#nb-i").checked=!!x.imp;$("#nb-c").textContent=x.text.length;scrollTo({top:0});$("#nb-t").focus();return}
 if(b.dataset.nb==="cancel"){nbEd="";renderNotices();return}
 if(b.dataset.nb==="save"){const note={text:$("#nb-t").value.trim(),imp:$("#nb-i").checked};if(!note.text)return toast("Write the notice first.",1);
  b.disabled=true;
  try{const j=await api("POST",{action:"editNote",nid:nbEd,note});S.notes=S.notes.map(n=>n.id===j.note.id?j.note:n);nbEd="";renderNotices();toast("Saved. The main site shows the change within about 10 seconds.")}
  catch(err){if(!err.silent)toast(err.message,1)}finally{b.disabled=false}return}
 if(b.dataset.nb==="del"){const id=b.dataset.id;
  if(nbDel!==id){nbDel=id;renderNotices(true);setTimeout(()=>{if(nbDel===id){nbDel="";if(tab==="notes")renderNotices(true)}},4000);return}
  nbDel="";
  try{await api("POST",{action:"delNote",nid:id});S.notes=S.notes.filter(x=>x.id!==id);if(nbEd===id)nbEd="";renderNotices(true);toast("Notice deleted.")}catch(err){if(!err.silent)toast(err.message,1)}
 }
});

/* ---------- standings: everything saved here (also what the main site hides), and categories kept off the main site ---------- */
const HOLDC=[3,0,2,1,5];   // Simhastra, Kalakrithi, Akshara, Alankara, Alterverse
let holdDraft=new Set(),openSt="";   // holdDraft: the categories ticked under Powers › Keep off the main site
const holdIds=h=>[...EK.ev.filter(e=>h.has(e.c)).map(e=>e.id),...RULES.AWARDS.filter(a=>h.has(a.c)).map(a=>a.id)];
function heldCat(id){const c=EKS.cfgOf(S.cfg);if(!c.hid.includes(id))return"";const m=meta(id);return CATS[m.c]?CATS[m.c].n:"This category"}
const host=n=>{const t=TEAMS.find(x=>x.n===n);return t&&t.with||n};   // marks of a team counted under another (Invincibles → SOS)
/* ---------- the standings at the end of a day: everything counted up to and including that day.
   An event counts on its date in the schedule; Cheering, Ace of the Day, The Royal Deck and surprise events on their own date; special awards
   (and entries with no date) on the day they were saved; Batch Money Collection from the start; an adjustment on its event's
   day, else on the day it was added. ---------- */

const istDay=t=>t?new Date(t).toLocaleDateString("en-CA",{timeZone:"Asia/Kolkata"}):"";
function dayOfId(id){   // "0": counted from the start
 if(!id)return"";const e=EK.byId[id];if(e)return e.rd||e.d||"";const r=S.ev[id]||{};   // rd: results on a later day (the Queen's Gambit)
 if(isX(id))return EK.xgrp(id,r)==="bmc"?"0":r.date||istDay(r.dn||r.at)||"0";
 return istDay(r.dn||r.at);
}
const adjDay=a=>a.ev&&dayOfId(a.ev)||istDay(a.at);
function totalsTo(D,before){   // each batch's total up to the end of day D (before: up to the day before)
 const ok=d=>!d||(before?d<D:d<=D),ev={};Object.keys(S.ev).forEach(id=>{if(ok(dayOfId(id)))ev[id]=S.ev[id]});
 const all=EKS.overall(Object.assign({},S,{ev,adj:S.adj.filter(a=>ok(adjDay(a)))})),T={};TN.forEach(n=>T[n]=0);
 Object.values(all).forEach(t=>{const n=host(t.n);T[n]=Math.round(((T[n]||0)+t.total)*100)/100});return T;
}
/* ---------- Standings › By category: each batch's points from one category's events, everything they won there (placings, special awards,
   jackpots, adjustments on those events), plus any points entry added to it (The Royal Deck, a surprise event, Cheering…). Each starts from its
   usual list (CG); its event list adds or takes out events, saved for everyone in the settings (cfg.cg). ---------- */
const cgAw=c=>RULES.AWARDS.filter(a=>a.c===c).map(a=>a.id);
const cgEv=f=>EK.order.filter(f).map(e=>e.id);
const cgDay=k=>(EK.days.find(x=>x.k===k)||{ids:[]}).ids.slice();
const CG=[
 {k:"carre",n:"Carré Noir",s:"English literature",ids:()=>cgEv(e=>e.c===2&&String(e.s)==="0").concat("acarrenoir")},
 {k:"hindi",n:"साहित्य",s:"Hindi literature",ids:()=>cgEv(e=>e.c===2&&String(e.s)==="1")},
 {k:"tamil",n:"வாகை சூடவா",s:"Tamil literature",ids:()=>cgEv(e=>e.c===2&&String(e.s)==="2").concat("avaagai")},
 {k:"akshara",n:"Akshara",s:"All literature",ids:()=>cgEv(e=>e.c===2).concat(cgAw(2))},
 {k:"kalakrithi",n:"Kalakrithi",s:"Every Kalakrithi event",ids:()=>cgEv(e=>e.c===0).concat(cgAw(0))},
 {k:"alankara",n:"Alankara",s:"Every Alankara event",ids:()=>cgEv(e=>e.c===1).concat(cgAw(1))},
 {k:"simhastra",n:"Simhastra",s:"All sports",ids:()=>cgEv(e=>e.c===3).concat(cgAw(3))},
 {k:"indoor",n:"Indoor events",s:"Simhastra",ids:()=>cgDay("indoor").concat("asimindoor")},
 {k:"athletics",n:"Athletics",s:"Simhastra",ids:()=>cgDay("athletics")},
 {k:"esports",n:"Esports",s:"Simhastra",ids:()=>cgDay("esports")},
 {k:"alterverse",n:"Alterverse",s:"Every Alterverse event",ids:()=>cgEv(e=>e.c===5).concat(cgAw(5))},
 {k:"imperium",n:"Imperium Royale",s:"Every Imperium Royale event",ids:()=>cgEv(e=>e.c===6).concat(cgAw(6))},
];
let cgK="carre",cgOpen="",cgEd=false;
const cgOf=k=>EKS.cfgOf(S.cfg).cg[k]||{a:[],r:[]};
function cgIds(g){const o=cgOf(g.k),r=new Set(o.r),L=g.ids().filter(id=>!r.has(id));o.a.forEach(id=>{if(!L.includes(id)&&!r.has(id)&&(EK.byId[id]||S.ev[id]||RULES.awardById[id]))L.push(id)});return L}
function cgTotals(L){   // each batch's points from these events, in all and per event
 const set=new Set(L),ev={};L.forEach(id=>{if(S.ev[id])ev[id]=S.ev[id]});
 const all=EKS.overall({ev,adj:S.adj.filter(a=>a.ev&&set.has(a.ev)),cfg:S.cfg}),T={};TN.forEach(n=>T[n]={total:0,ev:{}});
 Object.values(all).forEach(t=>{const n=host(t.n);T[n]=T[n]||{total:0,ev:{}};T[n].total=Math.round((T[n].total+t.total)*100)/100;t.ev.forEach(e=>{if(e.id)T[n].ev[e.id]=Math.round(((T[n].ev[e.id]||0)+e.pts)*100)/100})});
 return T;
}
const cgName=id=>{const m=meta(id);return m.title||m.name};
const cgSub=id=>{const m=meta(id),d=EK.byId[id]?EK.byId[id].rd||EK.byId[id].d:(S.ev[id]||{}).date;return[m.cat,d?dparts(d).dm:""].filter(Boolean).join(" · ")};
const cgTag=id=>({deck:"ROYAL DECK",mis:"MISCONDUCT",sur:"SURPRISE",cheer:"CHEERING",ace:"ACE",bmc:"MONEY"})[EK.xgrp(id,S.ev[id])]||"ENTRY";
function cgHTML(){
 const g=CG.find(x=>x.k===cgK)||CG[0],L=cgIds(g),T=cgTotals(L),o=cgOf(g.k),[l,R]=rankOf(Object.fromEntries(TN.map(n=>[n,T[n].total])));
 const gave=L.filter(id=>TN.some(n=>T[n].ev[id])).length,pts=v=>(v>0?"+":"")+EK.fmt(v),ch=o.a.length||o.r.length;
 const rows=l.map(n=>{const op=cgOpen===n,ids=op?L.filter(id=>T[n].ev[id]):[];
  return `<div class="sdx${op?" o":""}" role="row"><button class="sdr sdb" data-cgt="${esc(n)}" aria-expanded="${op}"><span class="srk" role="cell">${R[n]}</span><span class="snm" role="cell">${esc(shn(n))}</span><b role="cell">${EK.fmt(T[n].total)}</b></button>`+
   (op?`<div class="stb">${ids.length?ids.map(id=>`<div class="ste"><div>${esc(cgName(id))}<small>${esc(cgSub(id))}</small></div><b class="${T[n].ev[id]<0?"neg":"pos"}">${pts(T[n].ev[id])}</b></div>`).join(""):`<p class="hint">No points from ${esc(g.n)} yet.</p>`}</div>`:"")+`</div>`}).join("");
 const inL=new Set(L),opts=[   // points entries first (oldest first), then events, then special awards
  ...Object.keys(S.ev).filter(id=>isX(id)&&!inL.has(id)).sort((a,b)=>String(S.ev[a].date||"").localeCompare(String(S.ev[b].date||""))),
  ...EK.order.map(e=>e.id).filter(id=>!inL.has(id)),...RULES.AWARDS.map(a=>a.id).filter(id=>!inL.has(id))];
 return `<div class="card stc cgc"><div class="sthx"><h3>By category</h3><label class="asof"><span>Category</span><select data-cg aria-label="Category">${CG.map(x=>`<option value="${x.k}"${x.k===g.k?" selected":""} data-sub="${esc(x.s)}">${esc(x.n)}</option>`).join("")}</select></label></div>
  <p class="hint">Everything each batch won in <b>${esc(g.n)}</b>: placings, special awards, jackpots and adjustments on its events${o.a.some(isX)?", and the points entries added to it":""}. ${L.length} event${L.length===1?"":"s"}, ${gave} with points so far.</p>
  <div class="sdt cgt" role="table" aria-label="${esc(g.n)} standings"><div class="sdr sdh" role="row"><span role="columnheader">#</span><span role="columnheader">Batch</span><span role="columnheader">Points</span></div>${rows}</div>
  <p class="hint">Tap a batch to see which events its points came from.</p>
  <details class="cge"${cgEd?" open":""}><summary><span>Events in ${esc(g.n)}</span><small>${L.length}${ch?" · changed":""}</small><i class="cv" aria-hidden="true"></i></summary>
   <div class="cgl">${L.map(id=>`<div class="ste cgi"><div>${esc(cgName(id))}<small>${esc(cgSub(id))}${o.a.includes(id)?" · added":""}</small></div><button class="shx" data-cgr="${esc(id)}" aria-label="Take ${esc(cgName(id))} out of ${esc(g.n)}">×</button></div>`).join("")||`<p class="hint">No events.</p>`}</div>
   <label class="row cga"><span>Add an event or points entry</span><select data-cga aria-label="Add to ${esc(g.n)}"><option value="">Choose…</option>${opts.map(id=>`<option value="${esc(id)}" data-sub="${esc(cgSub(id))}"${isX(id)?` data-tag="${cgTag(id)}"`:""}>${esc(cgName(id))}</option>`).join("")}</select></label>
   ${ch?`<button class="btn" data-cgreset>Back to the usual list</button>`:""}
   <p class="hint">Saved for everyone straight away. It changes only this table, not the standings above.</p></details></div>`;
}
async function cgSave(k,f){try{await ldSend(c=>{const o=c.cg[k]||{a:[],r:[]};f(o);if(o.a.length||o.r.length)c.cg[k]=o;else delete c.cg[k]});cgEd=true;renderStand();toast("Saved.")}catch(err){if(!err.silent)toast(err.message,1)}}
/* ---------- Standings: one table, "As of" Now (everything saved here) or the end of a day. That day's gain, the move since the
   day before, the gap to the leader; tap a batch (Now) for where its points came from, newest first. ---------- */
let stAsOf="";
const rankOf=X=>{const l=TN.slice().sort((a,b)=>(X[b]||0)-(X[a]||0)||TN.indexOf(a)-TN.indexOf(b)),r={};l.forEach((n,i)=>r[n]=i&&(X[l[i-1]]||0)===(X[n]||0)?r[l[i-1]]:i+1);return[l,r]};
function renderStand(){
 const cfg=EKS.cfgOf(S.cfg),H=EKS.hiddenTeam(cfg),held=new Set(cfg.hid),td=istDay(Date.now()),days=DAYS.filter(d=>d<=td);
 if(stAsOf&&!days.includes(stAsOf))stAsOf="";
 const now=!stAsOf,D=stAsOf||td;
 const all=EKS.overall(S),T={};TN.forEach(n=>T[n]={n,total:0,ev:{}});
 Object.values(all).forEach(t=>{const n=host(t.n);if(!T[n])T[n]={n,total:0,ev:{}};T[n].total=Math.round((T[n].total+t.total)*100)/100;
  t.ev.forEach(e=>{T[n].ev[e.id]=Math.round(((T[n].ev[e.id]||0)+e.pts)*100)/100})});
 const At=totalsTo(D),P=totalsTo(D,true),tot={};TN.forEach(n=>tot[n]=now?T[n].total:At[n]||0);
 const[l,R]=rankOf(tot),[,R0]=rankOf(P),first=D===days[0]||!Object.values(P).some(Boolean),lead=tot[l[0]]||0;
 const pub={};if(now)EKS.publicView(S).teams.forEach(t=>pub[host(t.n)]=t.h?null:Math.round(((pub[host(t.n)]||0)+t.total)*100)/100);
 const evName=id=>{if(!id)return["Adjustments",""];const m=meta(id);return[m.title||m.name,m.cat]};
 const pts=v=>(v>0?"+":"")+EK.fmt(v);
 /* when the points were added: the time the event was marked Completed (else its last save); for adjustments, the latest one */
 const when=(id,n)=>id?((S.ev[id]||{}).dn||(S.ev[id]||{}).at||0):Math.max(0,...S.adj.filter(a=>host(a.n)===n).map(a=>a.at||0));
 const heldNames=cfg.hold.map(c=>CATS[c].n);
 const done=id=>{const r=S.ev[id];return r&&(r.st==="done"||isX(id)||isA(id))};
 const gives=id=>Object.values(EKS.overall({ev:{[id]:S.ev[id]},adj:[],cfg:S.cfg})).some(t=>t.total);
 const on=Object.keys(S.ev).filter(id=>dayOfId(id)===D&&done(id)&&gives(id)).map(id=>meta(id).title||meta(id).name),na=S.adj.filter(a=>adjDay(a)===D).length;
 if(na)on.push(na+" adjustment"+(na>1?"s":""));
 const open=EK.order.filter(e=>(e.rd||e.d)===D&&RULES.cardFor(e).mode!=="none"&&!(S.ev[e.id]&&S.ev[e.id].st==="done")),dd=dparts(D);
 $("#t-stand").innerHTML=`<div class="card stc"><div class="sthx"><h3>Standings</h3><label class="asof"><span>As of</span><select data-asof aria-label="Standings as of">
   <option value=""${now?" selected":""} data-sub="Everything saved here">Now</option>${days.slice().reverse().map(d=>`<option value="${d}"${d===stAsOf?" selected":""} data-sub="${esc(dparts(d).long+(d===td?" · today":""))}">End of ${esc(dparts(d).dm)}</option>`).join("")}</select></label></div>
  ${now&&(H||heldNames.length)?`<div class="sth">${H?`<p><b>Enigma is on:</b> the main site hides ${esc(H)}${/s$/i.test(H)?"’":"’s"} points and total. Its placings, special awards and jackpots still show, without points.</p>`:""}${heldNames.length?`<p><b>Kept off the main site:</b> ${esc(heldNames.join(", "))} (change it under Powers).</p>`:""}</div>`:""}
  <div class="sdt st5" role="table" aria-label="Standings ${now?"now":"at the end of "+esc(dd.full)}"><div class="sdr sdh" role="row"><span role="columnheader">#</span><span role="columnheader">Batch</span><span role="columnheader">${D===td?"Today":"That day"}</span><span class="sgp" role="columnheader">Gap</span><span role="columnheader">Total</span></div>
  ${l.map(n=>{const g=Math.round(((At[n]||0)-(P[n]||0))*100)/100,mv=first?0:R0[n]-R[n],gap=Math.round((lead-tot[n])*100)/100,o=now&&openSt===n,r=T[n];
   const p=n in pub?pub[n]:0,diff=!now?"":p===null?"Main site: hidden (Enigma)":p!==undefined&&p!==tot[n]?"Main site: "+EK.fmt(p):"";
   const ids=o?Object.keys(r.ev).filter(k=>r.ev[k]).sort((a,b)=>when(b,n)-when(a,n)):[];
   return `<div class="sdx${o?" o":""}" role="row"><button class="sdr sdb" data-st="${esc(n)}"${now?` aria-expanded="${o}"`:" disabled"}><span class="srk" role="cell">${R[n]}${mv?`<i class="${mv>0?"up":"dn"}" aria-label="${mv>0?"up":"down"} ${Math.abs(mv)}">${mv>0?"▲":"▼"}${Math.abs(mv)}</i>`:""}</span><span class="snm" role="cell">${esc(shn(n))}${diff?`<small>${diff}</small>`:""}</span><span class="sdg${g>0?" pos":g<0?" neg":""}" role="cell">${g>0?"+"+EK.fmt(g):g<0?"−"+EK.fmt(-g):"–"}</span><span class="sgp" role="cell">${gap?"−"+EK.fmt(gap):"–"}</span><b role="cell">${EK.fmt(tot[n])}</b></button>`+
    (o?`<div class="stb">${ids.length?ids.map(id=>{const [a,c]=evName(id),t=when(id,n);return `<div class="ste"><div>${esc(a)}${held.has(id)?'<span class="tag">Off main site</span>':""}<small>${esc([c,t?"added "+tlabel(t):""].filter(Boolean).join(" · "))}</small></div><b class="${r.ev[id]<0?"neg":"pos"}">${pts(r.ev[id])}</b></div>`}).join(""):`<p class="hint">No points yet.</p>`}</div>`:"")+`</div>`}).join("")}</div>
  ${now?`<p class="hint">Tap a batch to see where its points came from, newest first.</p>`:""}
  <p class="hint"><b class="sdo">Counted on ${esc(dd.dm)}:</b> ${on.length?esc(on.join(", ")):"nothing yet"}.</p>
  ${open.length?`<p class="hint sdo"><b>Not completed yet${D<td?" (counted on its day once it is)":""}:</b> ${esc(open.map(e=>e.n).join(", "))}.</p>`:""}
  <details class="sinfo"><summary>How it’s counted</summary><p class="hint"><b>Now</b> is every completed event and adjustment saved here, including what the main site doesn’t show (the Enigma holder’s points, categories kept off the main site).</p>
   <p class="hint"><b>End of a day</b> is each batch’s total once everything up to that day is in. Events count on their date in the schedule (the Queen’s Gambit on its results day, 4 Jan); Cheering, Ace of the Day, The Royal Deck and surprise events on their own date; special awards on the day saved; Batch Money Collection from the start; adjustments on their event’s day, else the day added.</p></details>
  <button class="btn" data-sa="ref">Refresh</button></div>`+cgHTML();
}
{const el=$("#t-stand");
 el.addEventListener("change",e=>{if(e.target.matches("[data-asof]")){stAsOf=e.target.value;openSt="";renderStand()}
  if(e.target.matches("[data-cg]")){cgK=e.target.value;cgOpen="";cgEd=false;renderStand()}
  if(e.target.matches("[data-cga]")&&e.target.value){const id=e.target.value,g=CG.find(x=>x.k===cgK);cgSave(cgK,o=>{o.r=o.r.filter(x=>x!==id);if(!g.ids().includes(id)&&!o.a.includes(id))o.a.push(id)})}});
 el.addEventListener("click",async e=>{
  const h=e.target.closest("[data-st]");if(h&&!h.disabled){openSt=openSt===h.dataset.st?"":h.dataset.st;return renderStand()}
  const ct=e.target.closest("[data-cgt]");if(ct){cgOpen=cgOpen===ct.dataset.cgt?"":ct.dataset.cgt;cgEd=!!e.target.closest(".cgc details[open]");return renderStand()}
  const cr=e.target.closest("[data-cgr]");if(cr){const id=cr.dataset.cgr,g=CG.find(x=>x.k===cgK);return cgSave(cgK,o=>{o.a=o.a.filter(x=>x!==id);if(g.ids().includes(id)&&!o.r.includes(id))o.r.push(id)})}
  if(e.target.closest("[data-cgreset]"))return cgSave(cgK,o=>{o.a=[];o.r=[]});
  const b=e.target.closest("[data-sa=ref]");if(!b)return;
  try{await refresh();renderStand();toast("Standings updated.")}catch(err){if(!err.silent)toast(err.message,1)}});
}

/* ---------- superpowers ---------- */
function renderPowers(){const c=cfgDraft;
 $("#t-powers").innerHTML=`<div class="card"><h3>Superpowers</h3><p class="hint">The team chosen here appears under “Allotted to” on the website.</p>
 ${SP.map(p=>`<label class="row pw"><span>${esc(p.n)}<small>${esc(p.e)}</small></span><select data-pw="${esc(p.n)}"><option value="">Not allotted</option>${TN.map(n=>`<option value="${esc(n)}" ${c.powers[p.n]===n?"selected":""}>${esc(n)}</option>`).join("")}</select></label>${p.n==="ENIGMA"?`<label class="chk"><input type="checkbox" id="enig" ${c.enigma?"checked":""}> Enigma is active: hide ${esc(c.powers.ENIGMA||"the holder")}’s scores on the website <small>(their 1st / 2nd / 3rd placings and points; sports match scores, live and final, still show)</small></label>`:""}`).join("")}
 <button class="btn pri" data-cfg="save">Save superpowers</button></div>
 <div class="card"><h3>Keep off the main site</h3>
  <p class="hint">Results in a ticked category are saved and counted in Standings here, but the main site shows nothing of them (no LIVE, results or points) until you untick it and save. Use it to keep Alankara a surprise, then reveal everything at once.</p>
  ${HOLDC.map(c=>`<label class="chk"><input type="checkbox" data-hold="${c}" ${holdDraft.has(c)?"checked":""}> ${esc(CATS[c].n)}${EKS.cfgOf(S.cfg).hold.includes(c)?' <span class="tag">Kept off now</span>':""}</label>`).join("")}
  <button class="btn pri" data-sa="hold">Save</button></div>
 <div class="card"><h3>Passcode</h3><p class="hint">To change it: Vercel → this project → Settings → Environment Variables → ADMIN_PASSCODE, then redeploy. Everyone using the old passcode is logged out.</p></div>`}
{const el=$("#t-powers");
 el.addEventListener("change",e=>{const t=e.target,c=cfgDraft;
  if(t.dataset.hold!==undefined){const k=+t.dataset.hold;t.checked?holdDraft.add(k):holdDraft.delete(k);return}
  if(t.dataset.pw!==undefined){c.powers[t.dataset.pw]=t.value;if(t.dataset.pw==="ENIGMA")renderPowers()}else if(t.id==="enig")c.enigma=t.checked});
 el.addEventListener("click",async e=>{
  const hb=e.target.closest("[data-sa=hold]");
  if(hb){const hold=[...holdDraft].sort(),cfg=Object.assign(EKS.cleanCfg(S.cfg),{rev:S.cfg.rev||0,hold,hid:holdIds(new Set(hold))}),was=EKS.cfgOf(S.cfg).hold;
   hb.disabled=true;
   try{const j=await api("POST",{action:"saveConfig",cfg,rev:cfg.rev});
    if(j.status===409){S.cfg=j.cfg||{};holdDraft=new Set(EKS.cfgOf(S.cfg).hold);renderPowers();return toast("Someone else changed the settings just now. They are reloaded: tick again and save.",1)}
    S.cfg=j.cfg;holdDraft=new Set(EKS.cfgOf(S.cfg).hold);cfgDraft=Object.assign(EKS.cleanCfg(S.cfg),{rev:S.cfg.rev||0,powers:cfgDraft.powers,enigma:cfgDraft.enigma});renderPowers();   // superpowers being changed are kept
    const shown=was.filter(c=>!hold.includes(c)).map(c=>CATS[c].n);
    toast(shown.length?`Saved. ${shown.join(", ")} now show${shown.length===1?"s":""} on the main site within about 10 seconds.`:hold.length?`Saved. ${hold.map(c=>CATS[c].n).join(", ")} stay${hold.length===1?"s":""} off the main site.`:"Saved.")}
   catch(err){if(!err.silent)toast(err.message,1)}finally{hb.disabled=false}return}
  if(!e.target.closest("[data-cfg]"))return;
  if(cfgDraft.enigma&&!cfgDraft.powers.ENIGMA)return toast("Choose who holds Enigma before switching it on.",1);
  try{const j=await api("POST",{action:"saveConfig",cfg:cfgDraft,rev:cfgDraft.rev});
   if(j.status===409){S.cfg=j.cfg||{};showTab(tab);return toast("Someone else changed these settings just now. They are reloaded: make your change again.",1)}
   S.cfg=j.cfg;showTab(tab);toast("Saved. The website updates within about 10 seconds.")}catch(err){if(!err.silent)toast(err.message,1)}});
}
})();
