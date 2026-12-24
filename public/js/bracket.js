/* EKAGRA UTSAV’26 - KNOCKOUT FIXTURES: the bracket engine, shared by the scoring site (EKB), the API (require) and the main site.
   A tournament is one sport and division (e.g. Basketball · Men). It keeps only:
     slots  the first-round order, top to bottom ("" = a bye); its length is a power of two
     third  whether there is a third-place match
     show   whether the main site shows it
     sch    date / time / venue per game, set in the scoring site
   Everything else is worked out from the match results every time it is needed: who plays in each later game, who won,
   the champion. So a corrected result moves the right team on, and a team can never advance twice.
   Every game with two known teams is an ordinary match (sports.js), linked by m.kt (the tournament's id) and m.kg (the game's key:
   "round-index", e.g. "0-2", or "T" for the third-place match). sync() says which matches to create, update or reset so that the
   saved matches always agree with the bracket. */
(function(root,factory){if(typeof module==="object"&&module.exports)module.exports=factory(require("./sports.js"));else root.EKB=factory(root.EKM)})(this,function(EKM){
"use strict";
const obj=v=>v&&typeof v==="object"&&!Array.isArray(v)?v:{};
const str=(v,n)=>String(v==null?"":v).replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,n);
const TID=/^t[0-9a-z]{4,30}$/,GK=/^(\d{1,2}-\d{1,3}|T)$/,MAX=64;
const pow2=n=>{let s=2;while(s<n)s*=2;return s};
/* standard seeding: the positions of seeds 1…size, so that seeds 1 and 2 can meet only in the final and byes go to the top seeds */
function seedPos(size){let a=[1];while(a.length<size){const n=a.length*2;a=a.flatMap(x=>[x,n+1-x])}return a}
/* the first-round order for teams listed by seed (1st = top seed): byes are spread out and given to the top seeds */
function build(teams){const t=[...new Set((teams||[]).map(x=>str(x,60)).filter(Boolean))].slice(0,MAX),size=pow2(Math.max(2,t.length));return seedPos(size).map(s=>t[s-1]||"")}
const teamsOf=T=>T.slots.filter(Boolean);

/* ---------- cleaning (the API stores only what this returns) ---------- */
function clean(t){
 t=obj(t);if(!EKM.SPORTS[t.sp]||!/^e[0-9a-z]{1,10}$/.test(String(t.ev)))return null;
 let slots=(Array.isArray(t.slots)?t.slots:[]).slice(0,MAX).map(x=>str(x,60));
 const seen=new Set();slots=slots.map(x=>x&&!seen.has(x)?(seen.add(x),x):"");   // a team appears once
 if(slots.length<2||slots.length!==pow2(slots.length)||slots.filter(Boolean).length<2)return null;
 const sch={};Object.keys(obj(t.sch)).forEach(k=>{if(!GK.test(k))return;const x=obj(t.sch[k]),o={date:/^\d{4}-\d\d-\d\d$/.test(x.date)?x.date:"",time:str(x.time,40),venue:str(x.venue,80)};if(o.date||o.time||o.venue)sch[k]=o});
 return{sp:t.sp,ev:t.ev,div:str(t.div,30),slots,third:!!t.third,show:!!t.show,sch};
}

/* ---------- reading a bracket ---------- */
const same=(m,a,b)=>!!m&&((m.a===a&&m.b===b)||(m.a===b&&m.b===a));
/* the winner of a final match: the team the organisers declared (ties, walkovers), else the one the score says */
function winnerOf(m){if(!m||m.st!=="done")return"";if(m.w==="a"||m.w==="b")return m[m.w]||"";const w=EKM.info(m).win;return w?m[w]||"":""}
/* anything typed on the scoreboard (a match that is live or final counts as played too) */
function hasScore(m){if(!m)return false;if(m.st!=="up"||m.w)return true;const s=m.sc||{};
 if(Array.isArray(s.inn))return s.inn.some(x=>x&&(x.r||x.w||x.b));
 if(Array.isArray(s.s))return s.s.some(x=>x&&(x[0]||x[1]));
 if(Array.isArray(s.g))return s.g.some(Boolean)||(s.p||[]).some(Boolean);
 return!!(s.a||s.b||s.pa||s.pb)}
function roundName(games){return games===1?"Final":games===2?"Semi-finals":games===4?"Quarter-finals":"Round of "+games*2}
const one={"Final":"Final","Semi-finals":"Semi-final","Quarter-finals":"Quarter-final"};
/* the name a game's match is given: "Quarter-final 2", "Semi-final 1", "Final", "Third-place match", "Round of 16 · Match 5" */
function gameName(g){return g.k==="T"?"Third-place match":g.rn==="Final"?"Final":(one[g.rn]?one[g.rn]+" ":g.rn+" · Match ")+(g.ri||g.i+1)}   // ri: counted among the round's real matches (byes skipped)

/* every game of the bracket, worked out from the matches.
   A side is {t:"Kyros"} (known), {bye:1} (nobody: a bye) or {wait:"Winner – Match 3"} (decided by an earlier game).
   st: none (two byes) · bye (one team goes straight through) · wait (a team is not known yet) · up (first round, not started) ·
       ready (later round, both teams known, not started) · live · tie (final but no winner yet: the organisers must declare one) · done */
function resolve(T,mts){
 const size=T.slots.length,R=Math.round(Math.log2(size)),by={};
 (mts||[]).forEach(m=>{if(m&&m.kt&&m.kt===T.id&&GK.test(m.kg||"")&&(!by[m.kg]||(m.c||0)<(by[m.kg].c||0)))by[m.kg]=m});
 const rounds=[],games=[],per={};let num=0,prev=T.slots.map(t=>t?{t}:{bye:1});
 const play=(g,m)=>{   // a game with two sides that are not byes
  g.no=++num;g.ri=per[g.r]=(per[g.r]||0)+(g.k==="T"?0:1);g.m=m||null;const a=g.A.t||"",b=g.B.t||"";
  if(!a||!b)g.st="wait";
  else if(m&&same(m,a,b)){g.st=m.st==="up"?(g.r===0?"up":"ready"):m.st==="live"?"live":"done";if(g.st==="done"){g.w=winnerOf(m);if(g.w)g.l=g.w===a?b:a;else g.st="tie"}}
  else g.st=g.r===0?"up":"ready";
  g.out=g.w?{t:g.w}:{wait:"Winner – Match "+g.no,src:g.k};g.lose=g.l?{t:g.l}:{wait:"Loser – Match "+g.no,src:g.k}};
 for(let r=0;r<R;r++){
  const n=prev.length/2,rn=roundName(n),gs=[];
  for(let i=0;i<n;i++){
   const g={k:r+"-"+i,r,i,rn,A:prev[2*i],B:prev[2*i+1],sch:obj(T.sch)[r+"-"+i]||null};
   if(g.A.bye&&g.B.bye){g.st="none";g.out=g.lose={bye:1}}
   else if(g.A.bye||g.B.bye){g.st="bye";g.out=g.A.bye?g.B:g.A;g.lose={bye:1}}   // the other side goes through, as soon as it is known
   else play(g,by[g.k]);
   g.name=gameName(g);gs.push(g);games.push(g)}
  rounds.push({r,name:rn,games:gs});prev=gs.map(g=>g.out)}
 const fin=rounds[R-1].games[0];let third=null;
 if(T.third&&R>=2){const s=rounds[R-2].games;third={k:"T",r:R-1,i:1,rn:"Third place",A:s[0].lose,B:s[1].lose,sch:obj(T.sch).T||null};
  if(third.A.bye&&third.B.bye){third.st="none";third.out={bye:1}}
  else if(third.A.bye||third.B.bye){third.st="bye";third.out=third.A.bye?third.B:third.A}
  else play(third,by.T);
  third.name=gameName(third);games.push(third)}
 const champ=fin.out&&fin.out.t&&(fin.st==="done"||fin.st==="bye")?fin.out.t:"";
 const runner=fin.st==="done"?fin.l:"";
 const thirdT=third?(third.st==="done"?third.w:third.st==="bye"&&third.out.t?third.out.t:""):"";
 return{T,size,R,rounds,third,games,byKey:Object.fromEntries(games.map(g=>[g.k,g])),final:fin,champion:champ,runnerUp:runner,thirdPlace:thirdT,
  teams:teamsOf(T),started:games.some(g=>g.m&&hasScore(g.m))};
}

/* ---------- keeping the matches in step with the bracket ----------
   What to change so that every game with two known teams has exactly one match with those teams, and no other match is linked:
   create  new matches (or an existing match of the same event, division and teams that is not in any bracket yet, which is linked)
   update  matches whose teams change but that were never played, or that are only being linked
   reset   matches that were played but whose teams change: their score is cleared (the scoring site asks first)
   remove  linked matches whose game no longer has two known teams (if played, they are listed in reset as well) */
function sync(T,mts,mk){
 mk=mk||(()=>({}));const B=resolve(T,mts),out={create:[],update:[],reset:[],remove:[]},used=new Set();
 (mts||[]).forEach(m=>{if(m&&m.kt===T.id&&(!GK.test(m.kg||"")||!B.byKey[m.kg]||B.byKey[m.kg].m!==m))out.remove.push(m)});   // a stray link (an old game, or a second match for one game)
 B.games.forEach(g=>{
  const a=g.A&&g.A.t,b=g.B&&g.B.t,m=g.m,real=g.st!=="none"&&g.st!=="bye";
  if(!(real&&a&&b)){if(m){out.remove.push(m);if(hasScore(m))out.reset.push(m)}return}
  if(m&&same(m,a,b))return;
  const fresh=Object.assign(EKM.newMatch(T.sp,{ev:T.ev,name:g.name,div:T.div,fin:g.rn==="Final",a,b}),{kt:T.id,kg:g.k});
  /* a match of the same event, division and teams that is in no fixture yet (e.g. played before the fixture existed) is linked;
     a match this game had with other teams then goes (asked about first if it was played) */
  const ex=(mts||[]).find(x=>x&&!x.kt&&!used.has(x.id)&&x.ev===T.ev&&(x.div||"")===(T.div||"")&&same(x,a,b));
  if(ex){used.add(ex.id);out.update.push(Object.assign({},ex,{kt:T.id,kg:g.k,name:ex.name||g.name}));if(m){out.remove.push(m);if(hasScore(m))out.reset.push(m)}return}
  if(m){const n=Object.assign(fresh,{id:m.id,c:m.c,rev:m.rev});(hasScore(m)?out.reset:out.update).push(n);return}
  out.create.push(Object.assign(fresh,mk(g)));
 });
 return out;
}
/* sync() until nothing is left to do: linking one round can make the next round's teams known (so an already-played draw is
   linked from first round to final in one save). write = matches to save (id "new…" = to be created), removed = ids to delete,
   reset = the matches as they were before, that had a result and are cleared */
function settle(T,mts){
 const before=new Map((mts||[]).filter(Boolean).map(m=>[m.id,JSON.stringify(m)])),reset=[];let cur=(mts||[]).filter(Boolean).slice(),n=0;
 for(let it=0;it<16;it++){
  const p=sync(T,cur);if(!p.create.length&&!p.update.length&&!p.reset.length&&!p.remove.length)break;
  p.reset.forEach(m=>{if(!reset.some(x=>x.id===m.id))reset.push(before.has(m.id)?JSON.parse(before.get(m.id)):m)});
  const gone=new Set(p.remove.map(m=>m.id)),put=m=>{const i=cur.findIndex(x=>x.id===m.id);if(i>=0)cur[i]=m;else cur.push(m)};
  cur=cur.filter(m=>!gone.has(m.id));p.update.forEach(put);p.reset.filter(m=>!gone.has(m.id)).forEach(put);p.create.forEach(m=>put(Object.assign(m,{id:"new"+(++n)})));
 }
 return{mts:cur,write:cur.filter(m=>!before.has(m.id)||before.get(m.id)!==JSON.stringify(m)),removed:[...before.keys()].filter(id=>!cur.some(m=>m.id===id)),reset};
}
/* "Build from the matches played": the first-round order worked out from one event and division's matches that are not in a
   fixture yet. Working back from the newest match, each team's earlier match is the last one it won before; a team with none
   started there (a bye fills the rest of its place). Matches that are not linked to a later one (e.g. two semi-finals before the
   final is played) are joined by the rounds still to come. A match named 3rd / third place switches on the third-place match. */
function infer(mts){
 const L=(mts||[]).filter(m=>m&&m.a&&m.b&&m.a!==m.b&&!m.kt).slice().sort((x,y)=>(x.c||0)-(y.c||0));
 const third=L.filter(m=>/\b3rd\b|third/i.test(m.name||"")),main=L.filter(m=>!third.includes(m)),used=new Set();
 if(!main.length)return{error:"There are no matches to work from yet."};
 const first=x=>x.kids?Math.min(x.m?x.m.c||0:Infinity,first(x.kids[0]),first(x.kids[1])):Infinity;   // when the earliest match in this part was played
 const node=(m,i)=>{const kids=[m.a,m.b].map(t=>{for(let j=i-1;j>=0;j--){const p=main[j];if(!used.has(p)&&winnerOf(p)===t){used.add(p);return node(p,j)}}return{t}});
  return{m,kids:kids.sort((x,y)=>first(x)-first(y))}};   // the part played first goes on top, so the matches are numbered in the order they were played
 let roots=[];for(let i=main.length-1;i>=0;i--){const m=main[i];if(used.has(m))continue;used.add(m);roots.unshift(node(m,i))}
 while(roots.length>1){const up=[];for(let k=0;k<roots.length;k+=2)up.push({kids:[roots[k],roots[k+1]||{t:""}]});roots=up}   // roots are in the order they were played
 const depth=x=>x.kids?1+Math.max(depth(x.kids[0]),depth(x.kids[1])):0,D=depth(roots[0]);
 if(D>6)return{error:"Too many rounds to work out."};
 const fill=(x,s)=>x.kids?fill(x.kids[0],s/2).concat(fill(x.kids[1],s/2)):[x.t||""].concat(Array(s-1).fill(""));
 const slots=fill(roots[0],Math.pow(2,D)),t=slots.filter(Boolean);
 if(new Set(t).size!==t.length)return{error:"These matches don't form a knockout draw (a team appears twice). Set the fixture up by hand."};
 if(t.length<2)return{error:"There are not enough teams to work from."};
 return{slots,third:third.length>0,used:main.length+third.length};
}
/* the placings a finished bracket gives: 1st champion, 2nd runner-up, 3rd the third-place winner (when there is that match) */
function placings(B){const o={};if(B.champion)o[B.champion]=1;if(B.runnerUp)o[B.runnerUp]=2;if(B.thirdPlace)o[B.thirdPlace]=3;return o}
const short=k=>k==="T"?"Third place":"";
return{TID,GK,pow2,seedPos,build,clean,resolve,sync,settle,infer,winnerOf,hasScore,roundName,gameName,placings,teamsOf,same,short};
});
