/* EKAGRA UTSAV’26 - scoring rules. Shared by the scoring site (browser, as window.EKS) and the API (Node, via require).

   Event record, one per event, saved by the scoring site:
     { st: "up" | "live" | "done",            upcoming / live now / completed (only completed events give tournament points)
       venue, time,                          shown on the event's card in the schedule (time replaces the data.js time)
       teams:  [{n: "Kyros", time: "10:30"}],    teams taking part, with an optional slot time
       rounds: [{name, time, live: true|false,  who: ["Kyros", ...] or null (= every team in the event),
                 sc: {"Kyros": 12, ...}}],        marks per team in that round
       manual: false, place: {"Kyros": 1},     placings entered by hand instead of ranking by total marks
       bonus:  [{n: "Kyros", pts: 100, note: "Jackpot (Double Dhamaka)"}],
       pm: "marks" | "",                     "marks": the marks entered ARE the tournament points for this event (no placing points)
       custom, name, date,                    points entry that is not on the schedule (money collection, cheering…): id starts with "x"
       rev, at }                              revision counter and save time (set by the API)

   Settings: { mode: "placing" | "marks", pts: [50, 30, 20, ...], powers: {"POWER NAME": "Team"}, enigma: true | false, rev }
     placing: a team gets pts[placing - 1] for each completed event;  marks: a team gets its total marks.
     Bonus lines are added on top in both modes. Enigma active: the ENIGMA holder's scores are hidden on the public site. */
(function(root,factory){if(typeof module==="object"&&module.exports)module.exports=factory();else root.EKS=factory()})(this,function(){
"use strict";
const CV=1;   // bump when the public view's shape or the rules change: stored public snapshots are then rebuilt
const DEF_PTS=[50,30,20,0,0,0,0,0];
const num=v=>typeof v==="number"&&isFinite(v);
const r2=x=>Math.round(x*100)/100;
const str=(v,max)=>typeof v==="string"?v.trim().slice(0,max):"";
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);

/* ---------- cleaning: everything saved goes through these, so the stored data always has the shape above ---------- */
function cleanNum(v){const x=typeof v==="string"&&v.trim()!==""?Number(v):v;return num(x)&&Math.abs(x)<=1e6?r2(x):null}
function cleanEvent(x){
 x=x&&typeof x==="object"?x:{};
 const teams=[],seen=new Set();
 (Array.isArray(x.teams)?x.teams:[]).slice(0,16).forEach(t=>{const n=str(t&&t.n,60);if(n&&!seen.has(n)){seen.add(n);teams.push({n,time:str(t.time,20)})}});
 const rounds=(Array.isArray(x.rounds)?x.rounds:[]).slice(0,30).map(r=>{r=r&&typeof r==="object"?r:{};
  const who=Array.isArray(r.who)?[...new Set(r.who.map(n=>str(n,60)).filter(n=>seen.has(n)))]:null;
  const sc={};if(r.sc&&typeof r.sc==="object")Object.keys(r.sc).slice(0,16).forEach(k=>{const n=str(k,60),v=cleanNum(r.sc[k]);if(seen.has(n)&&v!==null)sc[n]=v});
  return{name:str(r.name,60),time:str(r.time,20),live:!!r.live,who,sc}});
 const place={};if(x.place&&typeof x.place==="object")Object.keys(x.place).slice(0,16).forEach(k=>{const v=Math.floor(+x.place[k]);if(seen.has(k)&&v>=1&&v<=99)place[k]=v});
 const bonus=(Array.isArray(x.bonus)?x.bonus:[]).slice(0,30).map(b=>({n:str(b&&b.n,60),pts:cleanNum(b&&b.pts),note:str(b&&b.note,120)})).filter(b=>b.n&&b.pts!==null);
 const st=["up","live","done"].includes(x.st)?x.st:"up";
 const extra=x.custom?{custom:true,name:str(x.name,80)||"Points",date:/^\d{4}-\d{2}-\d{2}$/.test(x.date)?x.date:""}:{};
 return{...extra,pm:x.pm==="marks"?"marks":"",st,venue:str(x.venue,120),time:str(x.time,60),teams,rounds:st==="done"?rounds.map(r=>Object.assign(r,{live:false})):rounds,manual:!!x.manual,place,bonus};
}
function cleanCfg(x){
 x=x&&typeof x==="object"?x:{};
 const pts=(Array.isArray(x.pts)?x.pts:DEF_PTS).slice(0,16).map(v=>{const n=cleanNum(v);return n===null?0:n});
 const powers={};if(x.powers&&typeof x.powers==="object")Object.keys(x.powers).slice(0,12).forEach(k=>{const n=str(k,40);if(n)powers[n]=str(x.powers[k],60)});
 return{mode:x.mode==="marks"?"marks":"placing",pts:pts.length?pts:DEF_PTS.slice(),powers,enigma:!!x.enigma};
}
function cfgOf(c){const o=cleanCfg(c);o.rev=c&&c.rev||0;return o}

/* ---------- one event: totals, placings and points ---------- */
const plays=(r,n)=>!Array.isArray(r.who)||r.who.includes(n);
function computeEvent(rec,cfg){
 rec=rec||{};cfg=cfgOf(cfg);
 const rounds=Array.isArray(rec.rounds)?rec.rounds:[],teams=Array.isArray(rec.teams)?rec.teams:[];
 const rows=teams.map(t=>{
  const sc=rounds.map(r=>plays(r,t.n)?(r.sc&&num(r.sc[t.n])?r.sc[t.n]:null):"x");   // number, null = not scored yet, "x" = not in this round
  const nums=sc.filter(num);
  return{n:t.n,time:t.time||"",sc,total:r2(nums.reduce((a,b)=>a+b,0)),has:nums.length>0,rank:null,base:0,bonus:0,pts:0}});
 if(rec.manual){rows.forEach(r=>{const p=rec.place&&+rec.place[r.n];r.rank=p>=1?Math.floor(p):null})}
 else{const s=rows.filter(r=>r.has).sort((a,b)=>b.total-a.total);s.forEach((r,i)=>{r.rank=i&&s[i-1].total===r.total?s[i-1].rank:i+1})}   // ties share a placing (1, 1, 3)
 const bonusBy={};(Array.isArray(rec.bonus)?rec.bonus:[]).forEach(b=>{if(b&&b.n&&num(b.pts))bonusBy[b.n]=r2((bonusBy[b.n]||0)+b.pts)});
 const mode=rec.pm==="marks"?"marks":cfg.mode;
 rows.forEach(r=>{r.base=mode==="marks"?r.total:(r.rank?(cfg.pts[r.rank-1]||0):0);r.bonus=bonusBy[r.n]||0;r.pts=r2(r.base+r.bonus)});
 rows.sort((a,b)=>(a.rank||999)-(b.rank||999)||b.total-a.total);
 return{rows,winner:rows.filter(r=>r.rank===1).map(r=>r.n),bonusBy,done:rec.st==="done"};
}

/* ---------- whole tournament: points from completed events ---------- */
function overall(state){
 const cfg=cfgOf(state&&state.cfg),T={};
 const add=n=>T[n]||(T[n]={n,total:0,ev:[]});
 Object.keys(state&&state.ev||{}).forEach(id=>{
  const rec=state.ev[id];if(!rec||rec.st!=="done")return;
  const r=computeEvent(rec,cfg),seen=new Set(),notes=n=>(rec.bonus||[]).filter(b=>b.n===n).map(b=>({pts:b.pts,note:b.note||""}));
  r.rows.forEach(x=>{seen.add(x.n);if(!x.has&&!x.bonus)return;const t=add(x.n);t.total+=x.pts;t.ev.push({id,rank:x.rank,marks:x.has?x.total:null,base:x.base,bonus:x.bonus,pts:x.pts,notes:notes(x.n)})});   // no marks and no bonus: no line for that team
  Object.keys(r.bonusBy).forEach(n=>{if(seen.has(n))return;const t=add(n),b=r.bonusBy[n];t.total+=b;t.ev.push({id,rank:null,marks:null,base:0,bonus:b,pts:b,notes:notes(n)})});
 });
 Object.values(T).forEach(t=>t.total=r2(t.total));
 return T;
}

/* ---------- what the public site may see (Enigma: the holder's numbers are removed, not just hidden) ---------- */
function hiddenTeam(cfg){cfg=cfgOf(cfg);return cfg.enigma?(cfg.powers.ENIGMA||""):""}
function publicView(state,now){
 state=state||{};const cfg=cfgOf(state.cfg),H=hiddenTeam(cfg),ev={};
 Object.keys(state.ev||{}).forEach(id=>{
  const rec=state.ev[id];if(!rec)return;
  const r=computeEvent(rec,cfg),shown=r.rows.filter(x=>x.n!==H),hid=r.rows.filter(x=>x.n===H);
  ev[id]={st:rec.st||"up",venue:rec.venue||"",time:rec.time||"",at:rec.at||0,pm:rec.pm||"",
   ...(rec.custom?{custom:true,name:rec.name||"Points",date:rec.date||""}:{}),
   rounds:(rec.rounds||[]).map(x=>({name:x.name||"",time:x.time||"",live:!!x.live})),
   rows:shown.map(x=>({n:x.n,time:x.time,sc:x.sc,total:x.total,has:x.has,rank:x.rank,base:x.base,bonus:x.bonus,pts:x.pts}))
    .concat(hid.map(x=>({n:x.n,h:1,time:x.time,sc:x.sc.map(v=>v==="x"?"x":null)}))),     // keeps which rounds it plays in, never its marks
   winner:r.winner.map(n=>n===H?"":n),
   bonus:(rec.bonus||[]).filter(b=>b&&b.n&&b.n!==H).map(b=>({n:b.n,pts:b.pts,note:b.note||""}))};
 });
 const all=overall(state),teams=Object.values(all).filter(t=>t.n!==H).sort((a,b)=>b.total-a.total);
 if(H)teams.push({n:H,h:1});
 return{cv:CV,v:now||0,mode:cfg.mode,pts:cfg.pts,powers:cfg.powers,hidden:H,ev,teams};
}
return{CV,DEF_PTS,cleanEvent,cleanCfg,cfgOf,computeEvent,overall,publicView,hiddenTeam};
});
