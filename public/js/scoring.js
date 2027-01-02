/* EKAGRA UTSAV’26 - scoring rules. Shared by the scoring site (browser, as window.EKS) and the API (Node, via require).

   Event record, one per event, saved by the scoring site:
     { st: "up" | "live" | "done",            upcoming / live now / completed (only completed events give tournament points)
       venue, time,                          shown on the event's card in the schedule (time replaces the data.js time)
       card: {mode, pts, div, aw, jp, src, note}   the scoring card from rules.js, saved with the scores (see rules.js)
       res:  {"": ["Kyros", "Valerians", ""]}      placings per division ("" = no divisions; else "Men", "Women"…): index 0 = 1st
       aw:   {"a1": "Kyros"}                       special mention key → team
       jp:   {"": {t: ["Kyros"], dd: "", ff: ""}}  jackpot per division: teams that placed it, Double Dhamaka user, Fortune's Flip user
       dp:   {"Kyros": 25}                         points typed directly (cards with mode "direct")
       mx:   {b30: "Kyros", att: {"Kyros": 82}}    marathon: most finishers within 30 min, attendance %
       teams:  [{n: "Kyros", time: "10:30"}],    live scores: teams taking part, with an optional slot time
       rounds: [{name, time, live, who: [...] or null, sc: {"Kyros": 12}}]   live scores: marks per round (LIVE tab)
       custom, name, date                     points entry not on the schedule (id starts with "x")
       award, name, cat                       award card from rules.js (id starts with "a")
       rev, at }                              revision counter and save time (set by the API)
     Records saved before cards existed (no `card`) are still counted the old way: placings from marks (or `place` when
     `manual`), points from the settings table or, with pm:"marks", the marks themselves, plus `bonus` lines.

   Adjustments (Adjust scores page), stored apart from events: {id, ev: event id or "", n: team, pts, note, at}.
     They count at once, whatever the event's status.
   Settings: { powers: {"POWER NAME": "Team"}, enigma: true | false, hold: [category numbers kept off the main site],
               hid: [ids of those categories' events, worked out by the scoring site], live: {live-day key: time switched on},
               ldv: {live-day key: {time, venue}} (shown for every event of that day unless the event has its own),
               mode/pts (old records only), rev }
     Enigma active: the ENIGMA holder's numbers are removed from the public view: its points, marks, adjustments and total.
     Its placings, special awards, qualifiers and jackpots still show, by name, without points. */
(function(root,factory){if(typeof module==="object"&&module.exports)module.exports=factory();else root.EKS=factory()})(this,function(){
"use strict";
const CV=20;   // bump when the public view's shape or the rules change: stored public snapshots are then rebuilt
const DEF_PTS=[50,30,20,0,0,0,0,0];
const num=v=>typeof v==="number"&&isFinite(v);
const r2=x=>Math.round(x*100)/100;
const str=(v,max)=>typeof v==="string"?v.trim().slice(0,max):"";
const ord=n=>{const s=["th","st","nd","rd"],v=n%100;return n+(s[(v-20)%10]||s[v]||s[0])};
const obj=v=>v&&typeof v==="object"&&!Array.isArray(v)?v:{};

/* ---------- cleaning: everything saved goes through these, so the stored data always has the shape above ---------- */
function cleanNum(v){const x=typeof v==="string"&&v.trim()!==""?Number(v):v;return num(x)&&Math.abs(x)<=1e6?r2(x):null}
function cleanCard(c){
 if(!c||typeof c!=="object")return null;
 const mode=["place","direct","none","marathon"].includes(c.mode)?c.mode:"place";
 const pts=(Array.isArray(c.pts)?c.pts:[]).slice(0,12).map(v=>{const n=cleanNum(v);return n===null?0:n});
 const div=[...new Set((Array.isArray(c.div)?c.div:[]).slice(0,24).map(d=>str(d,48)).filter(Boolean))];   // up to 24 (indoor games: 5 categories; swimming: 6 races; athletics: 19 events, named in full)
 const aw=(Array.isArray(c.aw)?c.aw:[]).slice(0,20).map(a=>({k:str(a&&a.k,12),n:str(a&&a.n,80),pts:cleanNum(a&&a.pts)||0})).filter(a=>a.k&&a.n);
 const qf=(Array.isArray(c.qf)?c.qf:[]).slice(0,6).map(a=>({k:str(a&&a.k,12),n:str(a&&a.n,80),pts:cleanNum(a&&a.pts)||0})).filter(a=>a.k&&a.n);   // every batch ticked gets the points
 return Object.assign({mode,pts,div,aw,jp:!!c.jp,src:str(c.src,160),note:str(c.note,300)},qf.length?{qf}:{},c.nomk?{nomk:true}:{},c.race?{race:true}:{},
  (cx=>cx.length?{cx}:{})((Array.isArray(c.cx)?c.cx:[]).slice(0,4).map((x,i)=>({k:/^[a-z0-9]{1,8}$/.test(x&&x.k)?x.k:"x"+(i+1),n:str(x&&x.n,40)||"Part "+(i+1)}))));   // cx: parts marked per batch
}
const divsOf=card=>card&&card.div&&card.div.length?card.div:[""];
function cleanEvent(x){
 x=obj(x);
 const teams=[],seen=new Set();
 (Array.isArray(x.teams)?x.teams:[]).slice(0,16).forEach(t=>{const n=str(t&&t.n,60);if(n&&!seen.has(n)){seen.add(n);teams.push({n,time:str(t.time,20)})}});
 const rounds=(Array.isArray(x.rounds)?x.rounds:[]).slice(0,30).map(r=>{r=obj(r);
  const who=Array.isArray(r.who)?[...new Set(r.who.map(n=>str(n,60)).filter(n=>seen.has(n)))]:null;
  const sc={};Object.keys(obj(r.sc)).slice(0,16).forEach(k=>{const n=str(k,60),v=cleanNum(r.sc[k]);if(seen.has(n)&&v!==null)sc[n]=v});
  return{name:str(r.name,60),time:str(r.time,20),live:!!r.live,who,sc}});
 const place={};Object.keys(obj(x.place)).slice(0,16).forEach(k=>{const v=Math.floor(+x.place[k]);if(seen.has(k)&&v>=1&&v<=99)place[k]=v});
 const bonus=(Array.isArray(x.bonus)?x.bonus:[]).slice(0,30).map(b=>({n:str(b&&b.n,60),pts:cleanNum(b&&b.pts),note:str(b&&b.note,120)})).filter(b=>b.n&&b.pts!==null);
 const st=["up","live","done"].includes(x.st)?x.st:"up";
 const out={pm:x.pm==="marks"?"marks":"",st,venue:str(x.venue,120),time:str(x.time,60),teams,
  rounds:st==="done"?rounds.map(r=>Object.assign(r,{live:false})):rounds,manual:!!x.manual,place,bonus};
 if(st==="up"&&x.soon)out.soon=true;
 if(st==="done"){const t=Math.floor(+x.dn);if(t>0&&t<1e14)out.dn=t;if(x.nolv)out.nolv=true}   // when it was marked Completed (it stays on the LIVE tab, tagged COMPLETED, until that day ends) and whether that is switched off   // the UPCOMING tag on the main site’s LIVE tab; only while the event has not started
 if(x.custom)Object.assign(out,{custom:true,name:str(x.name,80)||"Points",date:/^\d{4}-\d{2}-\d{2}$/.test(x.date)?x.date:""});
 else if(!x.award){const t=str(x.ttl,60),en=str(x.en,60);if(t)out.ttl=t;if(en)out.en=en}   // ttl: a surprise event's own name for the day; en: an English name (Tamil events); both shown after the schedule name
 {const s={};Object.keys(obj(x.sub)).slice(0,60).forEach(k=>{const a=x.sub[k];if(!Array.isArray(a))return;const v=a.slice(0,3).map(n=>str(n,60));if(v.some(Boolean))s[str(k,80)]=v});
  if(Object.keys(s).length)out.sub=s}   // results of the events inside this event (e.g. 100m · Men): 1st, 2nd, 3rd; no points
 if(x.award)Object.assign(out,{award:true,name:str(x.name,100)||"Awards",cat:Number.isInteger(x.cat)&&x.cat>=0&&x.cat<10?x.cat:4});
 const card=cleanCard(x.card);
 if(card){
  out.card=card;const D=divsOf(card),len=card.mode==="place"||card.mode==="marathon"?card.pts.length:0,res={},jp={};
  D.forEach(d=>{const a=Array.isArray(obj(x.res)[d])?x.res[d]:[];res[d]=Array.from({length:len},(_,i)=>str(a[i],60));
   const j=obj(obj(x.jp)[d]),t=[...new Set((Array.isArray(j.t)?j.t:[]).map(n=>str(n,60)).filter(Boolean))].slice(0,16);
   jp[d]={t,dd:t.includes(j.dd)?j.dd:"",ff:t.includes(j.ff)?j.ff:""}});
  out.res=res;if(card.jp)out.jp=jp;
  if(card.mode==="place"){   // shared placings: sh[d][i] = the other batches that share place i+1 with res[d][i] (each gets that place's points)
   const sh={};D.forEach(d=>{const a=Array.isArray(obj(x.sh)[d])?x.sh[d]:[];const v=Array.from({length:len},(_,i)=>res[d][i]?[...new Set((Array.isArray(a[i])?a[i]:[]).map(n=>str(n,60)).filter(n=>n&&n!==res[d][i]))].slice(0,4):[]);
    if(v.some(l=>l.length))sh[d]=v});
   if(Object.keys(sh).length)out.sh=sh}
  out.aw={};card.aw.forEach(a=>{const v=str(obj(x.aw)[a.k],60);if(v)out.aw[a.k]=v});
  if(card.qf){out.qf={};card.qf.forEach(q=>{const l=[...new Set((Array.isArray(obj(x.qf)[q.k])?x.qf[q.k]:[]).map(n=>str(n,60)).filter(Boolean))].slice(0,16);if(l.length)out.qf[q.k]=l})}
  if(card.cx){out.cx={};card.cx.forEach(p=>{const o=obj(obj(x.cx)[p.k]),v={};Object.keys(o).slice(0,16).forEach(k=>{const n=str(k,60),q=cleanNum(o[k]);if(n&&q!==null&&q!==0)v[n]=q});if(Object.keys(v).length)out.cx[p.k]=v})}   // each batch's points in a part
  if(card.mode==="direct"){out.dp={};Object.keys(obj(x.dp)).slice(0,16).forEach(k=>{const n=str(k,60),v=cleanNum(x.dp[k]);if(n&&v!==null)out.dp[n]=v})}
  if(card.mode==="marathon"){const m=obj(x.mx),att={};Object.keys(obj(m.att)).slice(0,16).forEach(k=>{const n=str(k,60),v=cleanNum(m.att[k]);if(n&&v!==null)att[n]=Math.max(0,Math.min(100,v))});out.mx={b30:str(m.b30,60),att}}
 }
 return out;
}
/* a notice for the main site's notice board: plain text (line breaks kept), up to 280 characters; imp = highlighted */
function cleanNote(n){
 const t=String(n&&n.text||"").replace(/\r\n?/g,"\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g," ").replace(/[ ]{2,}/g," ").replace(/\n{3,}/g,"\n\n").trim().slice(0,280).trim();
 return t?{text:t,imp:!!(n&&n.imp)}:null;
}
function cleanAdj(a){
 a=obj(a);const n=str(a.n,60),pts=cleanNum(a.pts),ev=str(a.ev,40);
 if(!n||pts===null||pts===0)return null;
 return{ev:/^[exa][0-9a-z]{1,30}$/.test(ev)?ev:"",n,pts,note:str(a.note,120)};
}
function cleanCfg(x){
 x=obj(x);
 const pts=(Array.isArray(x.pts)?x.pts:DEF_PTS).slice(0,16).map(v=>{const n=cleanNum(v);return n===null?0:n});
 const powers={};Object.keys(obj(x.powers)).slice(0,12).forEach(k=>{const n=str(k,40);if(n)powers[n]=str(x.powers[k],60)});
 const hold=[...new Set((Array.isArray(x.hold)?x.hold:[]).map(Number).filter(v=>Number.isInteger(v)&&v>=0&&v<10))].sort();
 const hid=hold.length?[...new Set((Array.isArray(x.hid)?x.hid:[]).map(v=>str(v,40)).filter(v=>/^[a-z][0-9a-z]{1,39}$/.test(v)))].slice(0,600):[];
 const live={};Object.keys(obj(x.live)).slice(0,30).forEach(k=>{const v=+x.live[k];if(/^[a-z0-9]{1,16}$/.test(k)&&Number.isFinite(v)&&v>0)live[k]=v});
 const ldv={};Object.keys(obj(x.ldv)).slice(0,30).forEach(k=>{const v=obj(x.ldv[k]),time=str(v.time,60),venue=str(v.venue,120);if(/^[a-z0-9]{1,16}$/.test(k)&&(time||venue))ldv[k]={time,venue}});
 /* cg: the scoring site's Standings › By category: events added to (a) or taken out of (r) a category's usual list */
 const cg={},ids=a=>[...new Set((Array.isArray(a)?a:[]).map(v=>str(v,40)).filter(v=>/^[a-z][0-9a-z]{1,39}$/.test(v)))].slice(0,300);
 Object.keys(obj(x.cg)).slice(0,20).forEach(k=>{if(!/^[a-z0-9]{1,16}$/.test(k))return;const v=obj(x.cg[k]),a=ids(v.a),r=ids(v.r);if(a.length||r.length)cg[k]={a,r}});
 return{mode:x.mode==="marks"?"marks":"placing",pts:pts.length?pts:DEF_PTS.slice(),powers,enigma:!!x.enigma,hold,hid,live,ldv,cg};
}
function cfgOf(c){const o=cleanCfg(c);o.rev=c&&c.rev||0;return o}

/* ---------- one event: marks (for LIVE) and point lines (for the standings) ---------- */
const plays=(r,n)=>!Array.isArray(r.who)||r.who.includes(n);
function computeEvent(rec,cfg){
 rec=rec||{};cfg=cfgOf(cfg);
 const rounds=Array.isArray(rec.rounds)?rec.rounds:[],teams=Array.isArray(rec.teams)?rec.teams:[];
 const rows=teams.map(t=>{
  const sc=rounds.map(r=>plays(r,t.n)?(r.sc&&num(r.sc[t.n])?r.sc[t.n]:null):"x");   // number, null = not scored yet, "x" = not in this round
  const nums=sc.filter(num);
  return{n:t.n,time:t.time||"",sc,total:r2(nums.reduce((a,b)=>a+b,0)),has:nums.length>0,rank:null,pts:0}});
 const lines=[],res=[],aw=[];let winner=[];
 const line=(n,label,pts,kind)=>{if(n&&num(pts)&&pts!==0)lines.push({n,label,pts:r2(pts),kind})};
 const c=rec.card;
 if(c){
  const D=divsOf(c),multi=c.div.length>0,R=d=>obj(rec.res)[d]||[];
  const SH=(d,i)=>c.mode==="place"&&R(d)[i]?((obj(rec.sh)[d]||[])[i]||[]).filter(n=>n&&n!==R(d)[i]):[];   // batches sharing that place
  const AT=(d,i)=>R(d)[i]?[R(d)[i],...SH(d,i)]:[];   // everyone in place i+1
  if(c.mode==="place"||c.mode==="marathon"){
   D.forEach(d=>R(d).forEach((n,i)=>{if(!n)return;const p=c.pts[i]||0;AT(d,i).forEach(m=>{res.push({d,p:i+1,n:m,pts:p});line(m,ord(i+1)+(SH(d,i).length?" (shared)":"")+(multi?" · "+d:""),p,"place")})}));
   winner=[...new Set(D.flatMap(d=>AT(d,0)))];
  }
  if(c.mode==="marathon"&&rec.mx){const m=rec.mx;if(m.b30)line(m.b30,"Most finishers within 30 min",30,"extra");Object.keys(obj(m.att)).forEach(n=>line(n,"Attendance "+m.att[n]+"%",m.att[n],"extra"))}
  if(c.mode==="direct")Object.keys(obj(rec.dp)).forEach(n=>line(n,"Points",rec.dp[n],"direct"));
  (c.cx||[]).forEach(p=>{const o=obj(obj(rec.cx)[p.k]);Object.keys(o).forEach(n=>{if(+o[n])line(n,p.n,+o[n],"extra")})});   // parts marked per batch (Palette of Flavours' surprise events)
  (c.aw||[]).forEach(a=>{const n=obj(rec.aw)[a.k];if(n){aw.push({name:a.n,n,pts:a.pts});line(n,a.n,a.pts,"award")}});
  (c.qf||[]).forEach(q=>{const l=obj(rec.qf)[q.k];(Array.isArray(l)?l:[]).forEach(n=>line(n,q.n,q.pts,"qual"))});   // every batch that qualified
  // Jackpot (Imperium Royale rulebook): the winner gets +50 for its own jackpot, +100 with Double Dhamaka. If the winner had no
  // jackpot here, a losing team's jackpot (+50, never doubled) goes to the winner, unless that team used Fortune's Flip
  // (it moves the jackpot to a later event instead). Several jackpots on one event still give a single jackpot.
  // A shared 1st place: each batch in it counts as the winner.
  if(c.jp)D.forEach(d=>{const j=obj(obj(rec.jp)[d]),t=Array.isArray(j.t)?j.t:[],sfx=multi?" · "+d:"";
   if(!R(d)[0]||!t.length)return;
   AT(d,0).forEach(W=>{if(t.includes(W))line(W,(j.dd===W?"Jackpot (Double Dhamaka)":"Jackpot")+sfx,j.dd===W?100:50,"jackpot");
    else{const lost=t.filter(x=>x!==j.ff&&!AT(d,0).includes(x));if(lost.length)line(W,"Jackpot from "+lost.join(", ")+sfx,50,"jackpot")}})});
  if(!multi&&c.mode==="place"&&R("").some(Boolean)){const a=R("");rows.forEach(r=>{const i=a.findIndex((n,k)=>AT("",k).includes(r.n));r.rank=i>=0?i+1:null})}   // placings set: they rank the marks table

  else if(!multi){const s=rows.filter(r=>r.has).sort((a,b)=>b.total-a.total);s.forEach((r,i)=>{r.rank=i&&s[i-1].total===r.total?s[i-1].rank:i+1})}
 } else {
  // saved before scoring cards: placings from marks (or by hand), points from the settings table or the marks themselves
  if(rec.manual)rows.forEach(r=>{const p=rec.place&&+rec.place[r.n];r.rank=p>=1?Math.floor(p):null});
  else{const s=rows.filter(r=>r.has).sort((a,b)=>b.total-a.total);s.forEach((r,i)=>{r.rank=i&&s[i-1].total===r.total?s[i-1].rank:i+1})}   // ties share a placing (1, 1, 3)
  const marks=rec.pm==="marks"||cfg.mode==="marks";
  rows.forEach(r=>{if(marks)line(r.n,"Points",r.total,"direct");else if(r.rank){line(r.n,ord(r.rank),cfg.pts[r.rank-1]||0,"place");res.push({d:"",p:r.rank,n:r.n,pts:cfg.pts[r.rank-1]||0})}});
  winner=rows.filter(r=>r.rank===1).map(r=>r.n);
 }
 (Array.isArray(rec.bonus)?rec.bonus:[]).forEach(b=>{if(b&&b.n&&num(b.pts))line(b.n,b.note||"Bonus",b.pts,"bonus")});
 const tp={};lines.forEach(l=>tp[l.n]=r2((tp[l.n]||0)+l.pts));
 rows.forEach(r=>r.pts=tp[r.n]||0);
 rows.sort((a,b)=>(a.rank||999)-(b.rank||999)||b.total-a.total);
 // counts in the standings once Completed; swimming and athletics (each race or event placed on its own) race by race, as soon as one is placed, whatever the status
 return{rows,lines,tp,res,aw,winner,done:rec.st==="done"||!!rec.award||!!(c&&c.race&&res.length)};
}

/* ---------- whole tournament: completed events + all adjustments (skip: ids left out, with the adjustments tied to them) ---------- */
function overall(state,skip){
 const cfg=cfgOf(state&&state.cfg),T={},evs=obj(state&&state.ev);
 const add=n=>T[n]||(T[n]={n,total:0,ev:[]});
 const entry=(t,id)=>{let e=t.ev.find(x=>x.id===id);if(!e){e={id,pts:0,lines:[]};t.ev.push(e)}return e};
 /* e.at: when the points were added, as the scoring site's standings show it: the time the event was marked Completed
    (else its last save); an entry made only of adjustments (or the "" one, not tied to an event): the latest of them */
 const evAt=new Set();
 Object.keys(evs).forEach(id=>{
  const rec=evs[id];if(!rec||skip&&skip.has(id))return;const r=computeEvent(rec,cfg);if(!r.done)return;const at=Math.floor(+(rec.dn||rec.at))||0;
  r.lines.forEach(l=>{const t=add(l.n),e=entry(t,id);e.at=at;evAt.add(e);e.pts=r2(e.pts+l.pts);e.lines.push({label:l.label,pts:l.pts});t.total=r2(t.total+l.pts)});
 });
 (Array.isArray(state&&state.adj)?state.adj:[]).forEach(a=>{
  if(!a||!a.n||!num(a.pts)||skip&&a.ev&&skip.has(a.ev))return;const t=add(a.n),e=entry(t,a.ev||"");
  if(!evAt.has(e))e.at=Math.max(e.at||0,Math.floor(+a.at)||0);
  e.pts=r2(e.pts+a.pts);e.lines.push({label:"Adjustment"+(a.note?": "+a.note:""),pts:a.pts,adj:1});t.total=r2(t.total+a.pts);
 });
 return T;
}

/* what the Enigma team still shows in an event's result, by name and without points: its placings, special awards, qualifiers and jackpots
   (not points given directly, marathon extras or bonuses: those are only points) */
const ENIG_SHOWS=new Set(["place","award","qual","jackpot"]);
/* ---------- what the public site may see (Enigma: the holder's points are removed, not just hidden; its placings stay;
   held categories (hold/hid in the settings): their events, matches and points are left out until they are revealed) ---------- */
function hiddenTeam(cfg){cfg=cfgOf(cfg);return cfg.enigma?(cfg.powers.ENIGMA||""):""}
function publicView(state,now){
 state=state||{};const cfg=cfgOf(state.cfg),H=hiddenTeam(cfg),ev={},adj=Array.isArray(state.adj)?state.adj:[],HELD=new Set(cfg.hid);
 Object.keys(obj(state.ev)).forEach(id=>{
  const rec=state.ev[id];if(!rec||HELD.has(id))return;
  const r=computeEvent(rec,cfg),shown=r.rows.filter(x=>x.n!==H),hid=r.rows.filter(x=>x.n===H),tp={};
  Object.keys(r.tp).forEach(n=>{if(n!==H)tp[n]=r.tp[n]});
  const rl=!rec.award&&(rec.st||"up")==="up"&&rec.card&&rec.card.race&&r.res.length>0;   // athletics / swimming with a race placed: on the main site it is under way (Live)
  ev[id]={st:rec.award?"done":rl?"live":rec.st||"up",venue:rec.venue||"",time:rec.time||"",at:rec.at||0,
   ...(rec.custom?{custom:true,name:rec.name||"Points",date:rec.date||""}:{}),
   ...(rec.ttl&&!rec.custom?{ttl:rec.ttl}:{}),...(rec.en&&!rec.custom?{en:rec.en}:{}),
   ...(rec.soon&&!rl&&(rec.st||"up")==="up"&&!rec.custom&&!rec.award?{soon:true}:{}),
   ...(rec.st==="done"&&!rec.custom&&!rec.award?{dn:rec.dn||rec.at||0,...(rec.nolv?{nolv:true}:{})}:{}),   // completed: shown on LIVE that day (time saved before dn existed: the last save)
   ...(rec.award?{award:true,name:rec.name||"Awards",cat:rec.cat}:{}),
   ...(rec.sub?{sub:Object.fromEntries(Object.keys(rec.sub).map(k=>[k,rec.sub[k].map(n=>({n:n||""}))]))}:{}),   // placings only: shown with Enigma on too
   mode:rec.card?rec.card.mode:"old",div:rec.card?rec.card.div:[],...(rec.card&&rec.card.race?{race:1}:{}),   // race: each division is a race (Swimming)
   rounds:(rec.rounds||[]).map(x=>({name:x.name||"",time:x.time||"",live:!!x.live})),
   rows:shown.map(x=>({n:x.n,time:x.time,sc:x.sc,total:x.total,has:x.has,rank:x.rank,pts:x.pts}))
    .concat(hid.map(x=>({n:x.n,h:1,time:x.time,rank:x.rank,sc:x.sc.map(v=>v==="x"?"x":null)}))),     // its placing and which rounds it plays in, never its marks
   res:r.res.map(x=>x.n===H?{d:x.d,p:x.p,n:H,pts:null,h:1}:x),   // Enigma: the hidden team's placing by name, without its points
   aw:r.aw.map(x=>x.n===H?{name:x.name,n:H,pts:null,h:1}:x),
   lines:r.lines.filter(l=>l.n!==H||ENIG_SHOWS.has(l.kind)).map(l=>l.n===H?{n:l.n,label:l.label,pts:null,kind:l.kind,h:1}:{n:l.n,label:l.label,pts:l.pts,kind:l.kind}),tp,
   winner:r.winner.slice(),
   ...(H&&!r.res.length&&!rec.custom&&!rec.award&&r.lines.some(l=>l.kind==="direct"||l.kind==="extra")?(()=>{const T=Object.keys(r.tp).filter(n=>r.tp[n]>0).sort((a,b)=>r.tp[b]-r.tp[a]),rk={};T.forEach((n,i)=>rk[n]=i&&r.tp[T[i-1]]===r.tp[n]?rk[T[i-1]]:i+1);
     return{top:T.filter(n=>rk[n]===1),rk}})():{}),   // Enigma on, an event placed by its points (not a points entry such as Cheering, nor awards): each team's placing from everyone's points (ties share one), so the site needn't work it out from points without the hidden team's
   adj:adj.filter(a=>a&&a.ev===id&&a.n!==H).map(a=>({n:a.n,pts:a.pts,note:a.note||""}))};
 });
 const all=overall(state,HELD),teams=Object.values(all).filter(t=>t.n!==H).sort((a,b)=>b.total-a.total);
 if(H)teams.push({n:H,h:1});
 const notes=(Array.isArray(state.notes)?state.notes:[]).filter(n=>n&&n.text).sort((a,b)=>(b.at||0)-(a.at||0)).slice(0,5).map(n=>({at:n.at||0,text:n.text,imp:!!n.imp}));   // the 5 newest
 /* match scoreboards (sports.js): Enigma covers placings and points only, so a two-team match always shows its score, live and final.
    An individual results list (Athletics, Swimming) is a list of placings: the hidden team's lines there stay blank. */
 const mt=(Array.isArray(state.mt)?state.mt:[]).filter(m=>m&&m.id&&m.ev&&!HELD.has(m.ev)).map(m=>{
  const o={id:m.id,ev:m.ev,sp:m.sp,name:m.name||"",div:m.div||"",fin:!!m.fin,st:m.st||"up",a:m.a||"",b:m.b||"",note:m.note||"",sc:m.sc||{},at:m.at||0,c:m.c||0};
  if(m.w)o.w=m.w;if(m.kt){o.kt=m.kt;o.kg=m.kg}   // declared winner; the knockout fixture game it belongs to
  if(H&&Array.isArray(o.sc.r))o.sc=Object.assign({},o.sc,{r:o.sc.r.map(x=>x&&x.n===H?{n:H,p:"",v:"",h:1}:x)});
  return o});
 /* knockout fixtures (bracket.js) switched on for the website; the main site works out each bracket from them and the matches */
 const kt=(Array.isArray(state.kt)?state.kt:[]).filter(t=>t&&t.id&&t.show&&t.ev&&!HELD.has(t.ev)).map(t=>({id:t.id,ev:t.ev,sp:t.sp,div:t.div||"",slots:t.slots,third:!!t.third,sch:t.sch||{},c:t.c||0}));
 /* adjustments not tied to an event, by batch and day (India time): the main site works out each batch's points of today from them */
 const xadj={};adj.forEach(a=>{if(!a||a.ev||!a.n||a.n===H||!num(a.pts))return;const d=new Date(+a.at||0).toLocaleDateString("en-CA",{timeZone:"Asia/Kolkata"});const t=xadj[a.n]||(xadj[a.n]={});t[d]=Math.round(((t[d]||0)+a.pts)*100)/100});
 return{cv:CV,v:now||0,powers:cfg.powers,hidden:H,ev,teams,notes,mt,kt,ld:cfg.live,ldv:cfg.ldv,xadj};
}
return{CV,DEF_PTS,cleanEvent,cleanCard,cleanAdj,cleanNote,cleanCfg,cfgOf,computeEvent,overall,publicView,hiddenTeam,divsOf};
});
