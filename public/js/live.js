/* EKAGRA UTSAV’26 - live scores on the main site: the LIVE and STANDINGS tabs, the event card that opens from a schedule row,
   the LIVE badge on schedule rows and the superpower holders. Data comes from /api/public, which the scoring site (/admin)
   keeps up to date; it is fetched every 10 s while the page is visible. Without it (e.g. opened as a file) the rest of the
   site works as before. Loads after app.js and uses its helpers: $, th, head, none, paint, st, day, f, dt. */
const LV=(()=>{
 const esc=EK.esc,fmt=EK.fmt,TI={};TEAMS.forEach((t,i)=>TI[t.n]=i);
 let D=null,status="loading",mode="teams",evcFn=null;const openT=new Set(),openE=new Set();
 const X=id=>D&&D.ev&&D.ev[id]||null;
 /* an event from data.js, a points entry or award card from the scoring site, or "" = adjustments not tied to an event */
 const meta=id=>{const e=EK.byId[id];if(e)return{name:EK.nice(e.n),cat:EK.cat(e),c:e.c,d:e.d,o:e.o};
  if(id==="")return{name:"Adjustments",cat:"Not tied to an event",c:4,d:"",o:-3};
  const x=X(id);if(x&&x.award)return{name:x.name||"Awards",cat:(CATS[x.cat]||CATS[4]).n+" · Overall awards",c:CATS[x.cat]?x.cat:4,d:"",o:-2};
  if(!(x&&x.custom)&&!/^x(bmc|cheer)/.test(id))return null;
  const g=EK.xgrp(id,x),d=g==="bmc"?"":x?x.date||"":g==="cheer"?id.slice(6).replace(/(\d{4})(\d\d)(\d\d)/,"$1-$2-$3"):"";
  return{name:x&&x.name||(g==="bmc"?"Batch Money Collection":g==="cheer"?"Cheering":"Points"),cat:g==="bmc"?"Batch Money Collection":g==="cheer"?"Cheering":"Other points",c:4,d,o:-1}};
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
   return `<button class="it kbt" data-ev="${id}">${th(e.c)}<div><h3>${esc(nmOf(id))}</h3><p>${w.length?"Winner · "+w.map(n=>n?esc(n):"hidden").join(", "):"Points awarded"}</p></div><i class="ka" aria-hidden="true">›</i></button>`}).join("");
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
  return x.ev.filter(v=>meta(v.id)).sort((a,b)=>chrono(a.id,b.id)).map(v=>{const e=meta(v.id);
   return `<div class="ke"><div class="th ${CATS[e.c].c}"></div><div class="ken"><span>${esc(e.name)}</span><small>${esc([e.cat,dshort(e.d)].filter(Boolean).join(" · "))}</small>${(v.lines||[]).map(l=>`<em>${sgn(l.pts)} · ${esc(l.label)}</em>`).join("")}</div><strong>${sgn(v.pts)}</strong></div>`}).join("");
 }
 function teamsView(){
  return table().map(x=>{
   if(x.h)return `<div class="kt"><div class="kth"><span class="kn"></span>${logo(x.n,"sm")}<span class="ktn">${esc(x.n)}<small>Enigma: scorecard hidden</small></span><strong>${lockI}</strong></div></div>`;
   const o=openT.has(x.n);
   return `<div class="kt${o?" o":""}"><button class="kth" data-t="${esc(x.n)}" aria-expanded="${o}"><span class="kn">${x.rank}</span>${logo(x.n,"sm")}<span class="ktn">${esc(x.n)}<small>${x.ev.length} event${x.ev.length===1?"":"s"} scored</small></span><strong>${fmt(x.total)}<small>PTS</small></strong><b aria-hidden="true">▾</b></button>${o?`<div class="ktb">${teamEvents(x)}</div>`:""}</div>`}).join("")+
   `<p class="hn">Event points count once the event is completed; adjustments count at once. Tap a team to see where its points came from.</p>`;
 }
 const who=n=>n?`${logo(n,"sm")}<b>${esc(n)}</b>`:`<b>${lockI} Hidden</b>`;
 /* marks per round (live scores), when any were entered */
 function marksTable(x){
  if(!x.rows.some(r=>r.has||r.h))return"";
  const R=x.rounds,one=R.length===1;   // one round: its marks are the total, so no separate TOTAL column
  const head=`<tr><th>#</th><th>TEAM</th>${R.map((r,i)=>`<th>${esc(r.name||"R"+(i+1)).toUpperCase()}</th>`).join("")}${one?"":"<th>TOTAL</th>"}</tr>`;
  const body=x.rows.map(r=>r.h?`<tr class="kh"><td></td><td>${esc(r.n)}</td><td colspan="${R.length+(one?0:1)}">${lockI} Hidden</td></tr>`:
   `<tr${r.rank===1?' class="k1"':""}><td>${r.rank||"–"}</td><td>${esc(r.n)}</td>${r.sc.map(v=>`<td>${v==="x"?'<span class="kmu">—</span>':typeof v==="number"?fmt(v):""}</td>`).join("")}${one?"":`<td><b>${r.has?fmt(r.total):"–"}</b></td>`}</tr>`).join("");
  return `<div class="sub">MARKS</div><div class="ktw"><table class="ktab"><thead>${head}</thead><tbody>${body}</tbody></table></div>`;
 }
 /* the event's result: placings, special mentions, jackpots and other points, adjustments, points per team */
 function detail(x){
  let h="";const divs=[...new Set(x.res.map(r=>r.d))];
  if(x.res.length)h+=divs.map(d=>`<div class="sub">${d?"RESULT · "+esc(d).toUpperCase():"RESULT"}</div>`+x.res.filter(r=>r.d===d).sort((a,b)=>a.p-b.p).map(r=>`<div class="kr"><span class="kn">${EK.ord(r.p)}</span>${who(r.n)}<strong>${r.pts==null?"":sgn(r.pts)}</strong></div>`).join("")).join("");
  if(x.aw.length)h+=`<div class="sub">SPECIAL MENTIONS</div>`+x.aw.map(a=>`<div class="kr kaw"><span class="kan">${esc(a.name)}</span>${who(a.n)}<strong>${a.pts==null?"":sgn(a.pts)}</strong></div>`).join("");
  const other=x.lines.filter(l=>l.kind!=="place"&&l.kind!=="award");
  if(other.length)h+=`<div class="sub">${other.every(l=>l.kind==="jackpot")?"JACKPOT":"POINTS"}</div>`+other.map(l=>`<div class="kr kaw"><span class="kan">${esc(l.label)}</span>${who(l.n)}<strong>${sgn(l.pts)}</strong></div>`).join("");
  if(x.adj.length)h+=`<div class="sub">ADJUSTMENTS</div>`+x.adj.map(a=>`<div class="kr kaw"><span class="kan">${esc(a.note||"Adjustment")}</span>${who(a.n)}<strong>${sgn(a.pts)}</strong></div>`).join("");
  const tot={};Object.keys(x.tp).forEach(n=>tot[n]=x.tp[n]);x.adj.forEach(a=>tot[a.n]=(tot[a.n]||0)+a.pts);
  const names=Object.keys(tot).sort((a,b)=>tot[b]-tot[a]);
  if(names.length>1||(names.length&&(x.aw.length||other.length||x.adj.length)))h+=`<div class="sub">POINTS FROM THIS ${x.award?"AWARD":"EVENT"}</div><div class="km">`+names.map(n=>`<div class="kr">${logo(n,"sm")}<b>${esc(n)}</b><strong>${sgn(tot[n])}<small>PTS</small></strong></div>`).join("")+`</div>`+
   (x.st==="done"?"":`<p class="hn">Points count in the standings once the event is completed.</p>`);
  h+=marksTable(x);
  return h||none("No results yet.");
 }
 const chip=x=>x.st==="live"?`<i class="kl">LIVE</i>`:x.st==="done"?`<i class="kd">FINAL</i>`:"";
 function winLine(x){
  const firsts=x.res.filter(r=>r.p===1);
  if(firsts.length)return `<div class="kw"><span>${x.st==="done"?"WINNER":"LEADING"}</span>${firsts.map(r=>(r.d?`<i>${esc(r.d)}</i>`:"")+who(r.n)).join("")}</div>`;
  const top=Object.keys(x.tp).sort((a,b)=>x.tp[b]-x.tp[a]).slice(0,3);
  return top.length?`<div class="kw"><span>POINTS</span>${top.map(n=>`<b>${esc(n)} ${sgn(x.tp[n])}</b>`).join("<i>·</i>")}</div>`:"";
 }
 function eventsView(){
  const ids=Object.keys(D.ev||{}).filter(id=>{const x=D.ev[id];return meta(id)&&(x.st!=="up"||x.rows.some(r=>r.has)||x.lines.length||x.adj.length)});
  if(!ids.length)return none("Event results will appear here as events are scored.");
  const w={live:0,done:1,up:2};ids.sort((a,b)=>w[D.ev[a].st]-w[D.ev[b].st]||chrono(b,a));
  return ids.map(id=>{const e=meta(id),x=D.ev[id],o=openE.has(id);
   return `<div class="kc${o?" o":""}" id="k-${id}"><button class="kch" data-e="${id}" aria-expanded="${o}">${th(e.c)}<div><h3>${esc(e.name)}</h3><p>${esc(e.cat)}${e.d?" · "+dshort(e.d):""}</p></div>${x.award?"":chip(x)}<b class="kar" aria-hidden="true">▾</b></button>${winLine(x)}${o?detail(x):""}</div>`}).join("");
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
  if(x&&x.res.length)h+=[...new Set(x.res.map(r=>r.d))].map(d=>`<div class="sub">${x.st==="done"?"RESULT":"PLACINGS SO FAR"}${d?" · "+esc(d).toUpperCase():""}</div>`+x.res.filter(r=>r.d===d).sort((a,b)=>a.p-b.p).map(r=>`<div class="kr"><span class="kn">${EK.ord(r.p)}</span>${who(r.n)}<strong>${r.pts==null?"":sgn(r.pts)}</strong></div>`).join("")).join("");
  else if(x&&x.rows.some(r=>r.has))h+=`<div class="sub">SCORES SO FAR</div>`+totals(x);
  if(x&&(x.res.length||x.lines.length||x.adj.length||x.rows.some(r=>r.has)))h+=`<button class="op" data-go="${id}">FULL SCORES<span>›</span></button>`;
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
  const ev=e.target.closest("#lv [data-ev]");if(ev){const id=ev.dataset.ev;if(EK.byId[id])return openEv(id);mode="events";openE.add(id);goTab("standings");renderStandings();return void setTimeout(()=>{const k=document.getElementById("k-"+id);if(k)k.scrollIntoView({behavior:"smooth",block:"start"})},80)}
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
  Object.values(j.ev||{}).forEach(x=>{x.rows=(x.rows||[]).filter(r=>keep(r.n));x.winner=(x.winner||[]).filter(keep);
   x.res=(x.res||[]).filter(r=>keep(r.n));x.aw=(x.aw||[]).filter(a=>keep(a.n));x.lines=(x.lines||[]).filter(l=>keep(l.n));x.adj=(x.adj||[]).filter(a=>keep(a.n));
   Object.keys(x.tp||{}).forEach(n=>{if(!keep(n))delete x.tp[n]})});
  j.teams=(j.teams||[]).filter(t=>keep(t.n));return j;
 }
 async function load(){
  try{const r=await fetch("/api/public",{cache:"no-store"});if(!r.ok)throw new Error(r.status);
   const j=await r.json(),changed=!D||j.v!==D.v||status!=="ok";
   Object.values(j.ev||{}).forEach(x=>{x.rows=x.rows||[];x.rounds=x.rounds||[];x.res=x.res||[];x.aw=x.aw||[];x.lines=x.lines||[];x.adj=x.adj||[];x.tp=x.tp||{};x.winner=x.winner||[]});
   D=dropOut(j);status="ok";if(changed)render()}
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
