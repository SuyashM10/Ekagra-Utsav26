/* EKAGRA UTSAV’26 - live scores on the main site: the LIVE and STANDINGS tabs, the event card that opens from a schedule row,
   the LIVE badge on schedule rows and the superpower holders. Data comes from /api/public, which the scoring site (/admin)
   keeps up to date; it is fetched every 10 s while the page is visible. Without it (e.g. opened as a file) the rest of the
   site works as before. Loads after app.js and uses its helpers: $, th, head, none, paint, st, day, f, dt. */
const LV=(()=>{
 const esc=EK.esc,fmt=EK.fmt,TI={};TEAMS.forEach((t,i)=>TI[t.n]=i);
 let D=null,status="loading",mode="teams",evcFn=null;const openT=new Set(),openE=new Set();
 const X=id=>D&&D.ev&&D.ev[id]||null;
 /* an event from data.js, or a points entry made in the scoring site (money collection, cheering…: not on the schedule) */
 const meta=id=>{const e=EK.byId[id];if(e)return{name:EK.nice(e.n),cat:EK.cat(e),c:e.c,d:e.d,o:e.o};
  const x=X(id);return x&&x.custom?{name:x.name||"Points",cat:"Other points",c:4,d:x.date||"",o:-1}:null};
 const nmOf=id=>{const m=meta(id);return m?m.name:"Event"};
 const chrono=(a,b)=>{const A=meta(a),B=meta(b);return(A.d||"").localeCompare(B.d||"")||A.o-B.o};
 const dshort=d=>d?f(dt(d),{day:"numeric",month:"short"}):"";
 const logo=(n,c)=>`<div class="tl ${TI[n]!==undefined?TEAMS[TI[n]].c:"kx"} ${c||""}"></div>`;
 const lockI=`<svg class="klk" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`;
 const sgn=v=>(v>0?"+":"")+fmt(v);

 /* ---------- overall table: every team, ranked by points (Enigma holder last, without numbers) ---------- */
 function table(){
  const t=(D&&D.teams||[]).map(x=>Object.assign({},x)),seen=new Set(t.map(x=>x.n));
  TEAMS.forEach(m=>{if(!m.with&&!seen.has(m.n))t.push({n:m.n,total:0,ev:[]})});
  const shown=t.filter(x=>!x.h).sort((a,b)=>b.total-a.total||TI[a.n]-TI[b.n]);
  shown.forEach((x,i)=>x.rank=i&&shown[i-1].total===x.total?shown[i-1].rank:i+1);
  return shown.concat(t.filter(x=>x.h));
 }
 const rowsOf=(x,list)=>list.map(r=>`<div class="kr"><span class="kn">${r.h?"":r.rank||"–"}</span>${logo(r.n,"sm")}<b>${esc(r.n)}</b><strong>${r.h?lockI:r.has?fmt(r.total):"–"}</strong></div>`).join("");
 const totals=x=>x.rows.length?rowsOf(x,x.rows):none("Teams will be announced.");

 /* ---------- LIVE tab ---------- */
 function board(x,i){
  const p=x.rows.filter(r=>r.sc&&r.sc[i]!=="x");if(!p.length)return none("Teams will be announced.");
  const val=r=>r.h?lockI:typeof r.sc[i]==="number"?fmt(r.sc[i]):"–",key=r=>r.h?-2e9:typeof r.sc[i]==="number"?r.sc[i]:-1e9;
  if(p.length===2){const[a,b]=p;return `<div class="kvs"><div>${logo(a.n,"sm")}<b>${esc(a.n)}</b><strong>${val(a)}</strong></div><i>VS</i><div>${logo(b.n,"sm")}<b>${esc(b.n)}</b><strong>${val(b)}</strong></div></div>`}
  return p.slice().sort((a,b)=>key(b)-key(a)).map(r=>`<div class="kr">${logo(r.n,"sm")}<b>${esc(r.n)}</b><strong>${val(r)}</strong></div>`).join("");
 }
 function liveCard(e){
  const x=X(e.id),lr=x.rounds.map((r,i)=>[r,i]).filter(([r])=>r.live),where=[x.venue,x.time||e.t].filter(Boolean).map(esc).join(" · ");
  let h=`<div class="kc"><button class="kch" data-ev="${e.id}">${th(e.c)}<div><h3>${esc(nmOf(e.id))}</h3><p>${esc(EK.cat(e))}${where?" · "+where:""}</p></div><i class="kl">LIVE</i></button>`;
  h+=lr.map(([r,i])=>`<div class="sub">${esc(r.name||"Round "+(i+1)).toUpperCase()}${r.time?" · "+esc(EK.t12(r.time)):""}</div>`+board(x,i)).join("");
  if(!lr.length||x.rounds.length>1)h+=`<div class="sub">${lr.length?"EVENT TOTAL":"SCORES"}</div>`+totals(x);
  return h+`</div>`;
 }
 function upNext(){
  const today=new Date().toLocaleDateString("en-CA"),next=EK.order.find(e=>e.d>=today);if(!next)return"";
  const list=EK.order.filter(e=>e.d===next.d&&!(X(e.id)&&X(e.id).st!=="up")).slice(0,6);if(!list.length)return"";
  return `<div class="sub ksub">${next.d===today?"LATER TODAY":"UP NEXT · "+f(dt(next.d),{weekday:"short",day:"numeric",month:"short"}).toUpperCase()}</div>`+
   list.map(e=>{const x=X(e.id),t=(x&&x.time)||e.t;return `<div class="it" data-id="${e.id}" role="button" tabindex="0">${th(e.c)}<div><h3>${esc(nmOf(e.id))}</h3><p>${esc(EK.cat(e))}${x&&x.venue?" · "+esc(x.venue):""}</p></div>${t?`<div class="tm">${esc(t)}</div>`:""}<i class="ka" aria-hidden="true">›</i></div>`}).join("");
 }
 function latest(){
  const ids=Object.keys(D.ev||{}).filter(id=>D.ev[id].st==="done"&&meta(id)).sort((a,b)=>D.ev[b].at-D.ev[a].at).slice(0,3);if(!ids.length)return"";
  return `<div class="sub ksub">LATEST RESULTS</div>`+ids.map(id=>{const e=meta(id),w=D.ev[id].winner;
   return `<button class="it kbt" data-ev="${id}">${th(e.c)}<div><h3>${esc(nmOf(id))}</h3><p>${w.length?"Winner · "+w.map(n=>n?esc(n):"hidden").join(", "):"Completed"}</p></div><i class="ka" aria-hidden="true">›</i></button>`}).join("");
 }
 function renderLive(){
  const el=$("#lv");if(!el)return;
  if(status!=="ok")return void(el.innerHTML=none(status==="loading"?"Loading live scores…":"Live scores will appear here once the events begin."));
  const live=EK.order.filter(e=>X(e.id)&&X(e.id).st==="live");
  el.innerHTML=(live.length?live.map(liveCard).join(""):none("Nothing is live right now.")+upNext())+
   `<div class="sub ksub">OVERALL STANDINGS</div><div class="km">${table().map(x=>`<div class="kr"><span class="kn">${x.h?"":x.rank}</span>${logo(x.n,"sm")}<b>${esc(x.n)}</b><strong>${x.h?lockI:fmt(x.total)+"<small>PTS</small>"}</strong></div>`).join("")}</div>`+
   `<button class="op" data-go="standings">FULL STANDINGS<span>›</span></button>`+latest();
 }

 /* ---------- STANDINGS tab ---------- */
 function teamEvents(x){
  if(!x.ev.length)return none("No points yet.");
  return x.ev.filter(v=>meta(v.id)).sort((a,b)=>chrono(a.id,b.id)).map(v=>{const e=meta(v.id),pm=D.ev[v.id]&&D.ev[v.id].pm==="marks";
   const bits=(pm?[e.cat,dshort(e.d)]:[v.rank?EK.ord(v.rank):"",v.marks!=null?fmt(v.marks)+" marks":""]).filter(Boolean).join(" · ")||e.cat;
   return `<div class="ke"><div class="th ${CATS[e.c].c}"></div><div class="ken"><span>${esc(nmOf(v.id))}</span><small>${esc(bits)}</small>${(v.notes||[]).map(b=>`<em>${sgn(b.pts)} · ${esc(b.note||"Bonus")}</em>`).join("")}</div><strong>${sgn(v.pts)}</strong></div>`}).join("");
 }
 function teamsView(){
  return table().map(x=>{
   if(x.h)return `<div class="kt"><div class="kth"><span class="kn"></span>${logo(x.n,"sm")}<span class="ktn">${esc(x.n)}<small>Enigma: scorecard hidden</small></span><strong>${lockI}</strong></div></div>`;
   const o=openT.has(x.n);
   return `<div class="kt${o?" o":""}"><button class="kth" data-t="${esc(x.n)}" aria-expanded="${o}"><span class="kn">${x.rank}</span>${logo(x.n,"sm")}<span class="ktn">${esc(x.n)}<small>${x.ev.length} event${x.ev.length===1?"":"s"} scored</small></span><strong>${fmt(x.total)}<small>PTS</small></strong><b aria-hidden="true">▾</b></button>${o?`<div class="ktb">${teamEvents(x)}</div>`:""}</div>`}).join("")+
   `<p class="hn">Points count once an event is completed. Tap a team to see its points in every event.</p>`;
 }
 function scoreTable(x){
  if(!x.rows.length)return none("Teams will be announced.");
  const done=x.st==="done",R=x.rounds;
  const one=R.length===1;   // one round: its marks are the total, so no separate TOTAL column
  const head=`<tr><th>#</th><th>TEAM</th>${R.map((r,i)=>`<th>${esc(r.name||"R"+(i+1)).toUpperCase()}</th>`).join("")}${one?"":"<th>TOTAL</th>"}${done?`<th>${x.pm==="marks"?"POINTS":"PTS"}</th>`:""}</tr>`;
  const body=x.rows.map(r=>r.h?`<tr class="kh"><td></td><td>${esc(r.n)}</td><td colspan="${R.length+(one?0:1)+(done?1:0)}">${lockI} Hidden</td></tr>`:
   `<tr${r.rank===1?' class="k1"':""}><td>${r.rank||"–"}</td><td>${esc(r.n)}</td>${r.sc.map(v=>`<td>${v==="x"?'<span class="kmu">—</span>':typeof v==="number"?fmt(v):""}</td>`).join("")}${one?"":`<td><b>${r.has?fmt(r.total):"–"}</b></td>`}${done?`<td>${fmt(r.pts)}</td>`:""}</tr>`).join("");
  return `<div class="ktw"><table class="ktab"><thead>${head}</thead><tbody>${body}</tbody></table></div>`+
   (x.bonus.length?`<div class="kbo">${x.bonus.map(b=>`<em>${sgn(b.pts)} · ${esc(b.n)} · ${esc(b.note||"Bonus")}</em>`).join("")}</div>`:"");
 }
 const chip=x=>x.st==="live"?`<i class="kl">LIVE</i>`:x.st==="done"?`<i class="kd">FINAL</i>`:"";
 const winLine=x=>x.winner.length&&x.rows.some(r=>r.has)?`<div class="kw"><span>${x.st==="done"?"WINNER":"LEADING"}</span>${x.winner.map(n=>n?`${logo(n,"sm")}<b>${esc(n)}</b>`:`<b>${lockI} Hidden</b>`).join("")}</div>`:"";
 function eventsView(){
  const ids=Object.keys(D.ev||{}).filter(id=>meta(id)&&(D.ev[id].st!=="up"||D.ev[id].rows.some(r=>r.has)));
  if(!ids.length)return none("Event results will appear here as events are scored.");
  const w={live:0,done:1,up:2};ids.sort((a,b)=>w[D.ev[a].st]-w[D.ev[b].st]||chrono(b,a));
  return ids.map(id=>{const e=meta(id),x=D.ev[id],o=openE.has(id);
   return `<div class="kc${o?" o":""}" id="k-${id}"><button class="kch" data-e="${id}" aria-expanded="${o}">${th(e.c)}<div><h3>${esc(e.name)}</h3><p>${esc(e.cat)}${e.d?" · "+dshort(e.d):""}</p></div>${chip(x)}<b class="kar" aria-hidden="true">▾</b></button>${x.pm==="marks"?"":winLine(x)}${o?scoreTable(x):""}</div>`}).join("");
 }
 function renderStandings(){
  const el=$("#sgv");if(!el)return;
  document.querySelectorAll("#sgt button").forEach(b=>b.classList.toggle("a",b.dataset.m===mode));
  if(status!=="ok")return void(el.innerHTML=none(status==="loading"?"Loading standings…":"Standings will appear here once the first results are in."));
  el.innerHTML=mode==="teams"?teamsView():eventsView();
 }

 /* ---------- event card (from a schedule row) ---------- */
 function evc(id){
  const e=EK.byId[id],x=X(id);if(!e)return head(4,"Event");
  let h=head(e.c,esc(nmOf(id)))+`<p class="kcat">${esc(EK.cat(e))}</p>`+
   `<div class="lt"><b>${e.c===5?"Submission date":"Date"}</b><span>${f(dt(e.d),{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</span></div>`+
   `<div class="lt"><b>Time</b><span>${esc((x&&x.time)||e.t||"To be announced")}</span></div>`+
   `<div class="lt"><b>Venue</b><span>${esc((x&&x.venue)||(e.c===5?"Online":"To be announced"))}</span></div>`;
  if(x&&x.st!=="up")h+=`<div class="lt"><b>Status</b><span>${x.st==="live"?'Live now <i class="kl">LIVE</i>':"Completed"}</span></div>`;
  if(x&&x.rows.some(r=>r.has))h+=`<div class="sub">${x.st==="done"?"RESULT":"SCORES SO FAR"}</div>`+totals(x)+`<button class="op" data-go="${id}">FULL SCORES<span>›</span></button>`;
  return h;
 }
 const openEv=id=>{evcFn=()=>evc(id);st=[evcFn];paint()};
 function goTab(v){const b=document.querySelector(`nav button[data-v="${v}"]`);if(b)b.click()}

 /* ---------- clicks ---------- */
 document.addEventListener("click",e=>{
  const g=e.target.closest("[data-go]");
  if(g){const v=g.dataset.go;$("#sh").classList.remove("on");
   if(v==="standings")return goTab("standings");
   mode="events";openE.add(v);goTab("standings");renderStandings();
   return void setTimeout(()=>{const k=document.getElementById("k-"+v);if(k)k.scrollIntoView({behavior:"smooth",block:"start"})},80)}
  const it=e.target.closest("#day .it[data-id],#lv .it[data-id]");if(it)return openEv(it.dataset.id);
  const ev=e.target.closest("#lv [data-ev]");if(ev)return openEv(ev.dataset.ev);
  const t=e.target.closest("#sgv [data-t]");if(t){openT.has(t.dataset.t)?openT.delete(t.dataset.t):openT.add(t.dataset.t);return renderStandings()}
  const s=e.target.closest("#sgv [data-e]");if(s){openE.has(s.dataset.e)?openE.delete(s.dataset.e):openE.add(s.dataset.e);return renderStandings()}
  const m=e.target.closest("#sgt [data-m]");if(m){mode=m.dataset.m;renderStandings()}
 });
 document.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches&&e.target.matches(".it[data-id]")){e.preventDefault();openEv(e.target.dataset.id)}});

 /* ---------- data ---------- */
 function render(){
  renderLive();renderStandings();day();
  const nb=document.querySelector('nav button[data-v="live"]');if(nb)nb.classList.toggle("kon",!!(D&&Object.values(D.ev||{}).some(x=>x.st==="live")));
  if(evcFn&&st.length===1&&st[0]===evcFn&&$("#sh").classList.contains("on"))paint();   // refresh an open event card
 }
 // teams counted under another team (with:"…" in data.js) get no line of their own, even in events saved before that was set
 function dropOut(j){
  if(!EK.OUT.size)return j;const keep=n=>!EK.OUT.has(n);
  Object.values(j.ev||{}).forEach(x=>{x.rows=(x.rows||[]).filter(r=>keep(r.n));x.winner=(x.winner||[]).filter(keep);x.bonus=(x.bonus||[]).filter(b=>keep(b.n))});
  j.teams=(j.teams||[]).filter(t=>keep(t.n));return j;
 }
 async function load(){
  try{const r=await fetch("/api/public",{cache:"no-store"});if(!r.ok)throw new Error(r.status);
   const j=await r.json(),changed=!D||j.v!==D.v||status!=="ok";D=dropOut(j);status="ok";if(changed)render()}
  catch(e){if(status!=="ok"){status="off";render()}}
 }
 Promise.resolve().then(()=>{render();load()});   // after LV exists: day() reads LV through app.js
 setInterval(()=>{if(!document.hidden)load()},10000);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)load()});

 return{
  badge:id=>X(id)&&X(id).st==="live"?`<i class="kl">LIVE</i>`:"",
  isLive:id=>!!(X(id)&&X(id).st==="live"),
  time:id=>X(id)&&X(id).time||"",
  power:n=>D&&D.powers&&Object.prototype.hasOwnProperty.call(D.powers,n)?D.powers[n]:undefined,
 };
})();
