/* EKAGRA UTSAV’26 - live scores on the main site: the LIVE and STANDINGS tabs, the event card that opens from a schedule row,
   the LIVE badge on schedule rows, the superpower holders and the notice board on the schedule page. Data comes from /api/public, which the scoring site (/admin)
   keeps up to date; it is fetched every 10 s while the page is visible. Without it (e.g. opened as a file) the rest of the
   site works as before. Loads after app.js and uses its helpers: $, th, head, none, paint, st, day, f, dt. */
const LV=(()=>{
 const esc=EK.esc,fmt=EK.fmt,TI={};TEAMS.forEach((t,i)=>TI[t.n]=i);
 let D=null,status="loading",mode="teams",evcFn=null,openK="";const openT=new Set(),openE=new Set();   // openK = the open category in STANDINGS · Events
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
   return `<div class="kt${o?" o":""}"><button class="kth" data-t="${esc(x.n)}" aria-expanded="${o}"><span class="kn">${x.rank}</span>${logo(x.n,"sm")}<span class="ktn">${esc(x.n)}</span><strong>${fmt(x.total)}<small>PTS</small></strong><b aria-hidden="true">▾</b></button>${o?`<div class="ktb">${teamEvents(x)}</div>`:""}</div>`}).join("")+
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
 /* STANDINGS · Events: one section per category, opened one at a time (the list of every event was too long to scroll) */
 const SECS=[["ir",CATS[6].n,6],["cheer","Cheering",-1],["c3",CATS[3].n,3],["c0",CATS[0].n,0],["s2",CATS[2].sec[2].n,2],["s0",CATS[2].sec[0].n,2],["s1",CATS[2].sec[1].n,2],["c5",CATS[5].n,5],["c1",CATS[1].n,1],["other","Other points",4]];
 const isMar=e=>e.c===3&&/^marathon$/i.test(e.n.trim());
 /* Imperium Royale holds the whole-festival entries: Batch Money Collection, the Supergame, the Marathon, then the other UTSAV’26 events (Banner Reveal…) */
 function secOf(id){
  const e=EK.byId[id];if(e)return e.c===4||e.c===6||isMar(e)?"ir":e.c===2?"s"+e.s:"c"+e.c;
  const x=X(id);if(!x)return"other";
  if(x.award){if(x.cat===2){const i=CATS[2].sec.findIndex(s=>(x.name||"").startsWith(s.n));return i<0?"other":"s"+i}return CATS[x.cat]&&x.cat!==4?"c"+x.cat:"other"}
  const g=EK.xgrp(id,x);return g==="bmc"?"ir":g==="cheer"?"cheer":"other";
 }
 const irRank=id=>{const e=EK.byId[id],x=X(id);if(e)return/^supergame/i.test(e.n)?3:isMar(e)?4:5;const n=x&&x.name||"";return/elysium/i.test(n)?0:/ekagra/i.test(n)?1:2};
 const cheerI=`<div class="kci" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 10v4h3l6 4.5v-13L7 10zM16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/></svg></div>`;
 const shownE=id=>{const x=D.ev[id];return meta(id)&&(x.st!=="up"||x.rows.some(r=>r.has)||x.lines.length||x.adj.length)};
 function evCard(id){const e=meta(id),x=D.ev[id],o=openE.has(id);
  // inside its category a card needs no category line: awards drop the category from their name, Batch Money Collection shows no line
  const name=x.award?e.name.replace(/^[^·]*·\s*/,""):e.name,sub=x.award?"Overall award":e.name.startsWith(e.cat)?"":[e.cat,e.d&&dshort(e.d)].filter(Boolean).join(" · ");
  return `<div class="kc${o?" o":""}" id="k-${id}"><button class="kch" data-e="${id}" aria-expanded="${o}">${th(e.c)}<div><h3>${esc(name)}</h3>${sub?`<p>${esc(sub)}</p>`:""}</div>${x.award?"":chip(x)}<b class="kar" aria-hidden="true">▾</b></button>${winLine(x)}${o?detail(x):""}</div>`}
 /* Cheering: just the team, the points and the day they were given, newest first */
 function cheerTable(ids){
  const rows=[];ids.forEach(id=>{const x=D.ev[id],d=meta(id).d,t=Object.assign({},x.tp);x.adj.forEach(a=>t[a.n]=(t[a.n]||0)+a.pts);
   Object.keys(t).forEach(n=>{if(t[n])rows.push({d,n,p:t[n]})})});
  if(!rows.length)return none("No cheering points yet.");
  rows.sort((a,b)=>(b.d||"").localeCompare(a.d||"")||b.p-a.p);
  return `<div class="kct"><div class="kcr kchd"><span class="kcd">DATE</span><span>TEAM</span><span>POINTS</span></div>`+
   rows.map(r=>`<div class="kcr"><span class="kcd">${r.d?f(dt(r.d),{day:"numeric",month:"short"}).toUpperCase():"–"}</span>${logo(r.n,"sm")}<b>${esc(r.n)}</b><strong>${sgn(r.p)}</strong></div>`).join("")+`</div>`;
 }
 function eventsView(){
  const by={},w={live:0,done:1,up:2};Object.keys(D.ev||{}).filter(shownE).forEach(id=>{const k=secOf(id);(by[k]=by[k]||[]).push(id)});
  return SECS.filter(([k])=>k!=="other"||by.other).map(([k,n,c])=>{
   const l=(by[k]||[]).sort(k==="ir"?(a,b)=>irRank(a)-irRank(b)||chrono(a,b):(a,b)=>w[D.ev[a].st]-w[D.ev[b].st]||chrono(b,a));
   const o=openK===k,lv=l.filter(id=>D.ev[id].st==="live").length;
   const sub=!l.length?(k==="cheer"?"No cheering points yet":"No results yet"):k==="cheer"?l.length+" day"+(l.length===1?"":"s")+" of cheering":l.length+" result"+(l.length===1?"":"s")+(lv?` · ${lv} live`:"");
   return `<div class="kg${o?" o":""}" id="kg-${k}"><button class="kgh" data-k="${k}" aria-expanded="${o}">${c<0?cheerI:th(c)}<div><h3>${esc(n).toUpperCase()}</h3><p>${sub}</p></div>${lv?'<i class="kl">LIVE</i>':""}<b class="kar" aria-hidden="true">▾</b></button>`+
    (o?`<div class="kgb">${k==="cheer"?cheerTable(l):l.length?l.map(evCard).join(""):none("No results yet.")}</div>`:"")+`</div>`}).join("")+
   `<p class="hn">Tap a category to see its results, newest first.</p>`;
 }
 function renderStandings(){
  const el=$("#sgv");if(!el)return;
  document.querySelectorAll("#sgt button").forEach(b=>b.classList.toggle("a",b.dataset.m===mode));
  if(status!=="ok")return void(el.innerHTML=none(status==="loading"?"Loading standings…":"Standings will appear here once the first results are in."));
  el.innerHTML=mode==="teams"?teamsView():eventsView();
 }

 /* ---------- notice board (top of the schedule page): the 5 newest notices from the scoring site ---------- */
 function when(t){const d=new Date(t),k=d.toLocaleDateString("en-CA"),now=new Date(),td=now.toLocaleDateString("en-CA"),yd=new Date(now.getTime()-864e5).toLocaleDateString("en-CA");
  return(k===td?"Today":k===yd?"Yesterday":d.toLocaleDateString("en-IN",{day:"numeric",month:"short"}))+" · "+d.toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"}).toUpperCase()}
 function renderNotes(){
  const el=$("#nb");if(!el)return;const l=status==="ok"&&D&&Array.isArray(D.notes)?D.notes:[],td=new Date().toLocaleDateString("en-CA");
  const fresh=l.some(n=>new Date(n.at).toLocaleDateString("en-CA")===td);
  el.innerHTML=`<div class="nbh"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3.5h6l-1 5.5 3.5 3v2h-11v-2L10 9zM12 14v6.5"/></svg><h2>NOTICE BOARD</h2>${fresh?'<i class="nbd" title="New today"></i>':""}</div>`+
   (l.length?`<ul>${l.map(n=>`<li${n.imp?' class="imp"':""}><small>${n.imp?"<b>Important</b> · ":""}${esc(when(n.at))}</small><p>${esc(n.text)}</p></li>`).join("")}</ul>`:
    `<p class="nbe">${status==="loading"?"Loading notices…":"No notices right now. News and changes from the organisers will appear here."}</p>`);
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
   mode="events";openE.add(v);openK=secOf(v);goTab("standings");renderStandings();
   return void setTimeout(()=>{const k=document.getElementById("k-"+v);if(k)k.scrollIntoView({behavior:"smooth",block:"start"})},80)}
  const it=e.target.closest("#day .it[data-id],#lv .it[data-id]");if(it)return openEv(it.dataset.id);
  const ev=e.target.closest("#lv [data-ev]");if(ev){const id=ev.dataset.ev;if(EK.byId[id])return openEv(id);mode="events";openE.add(id);openK=secOf(id);goTab("standings");renderStandings();return void setTimeout(()=>{const k=document.getElementById("k-"+id);if(k)k.scrollIntoView({behavior:"smooth",block:"start"})},80)}
  const t=e.target.closest("#sgv [data-t]");if(t){openT.has(t.dataset.t)?openT.delete(t.dataset.t):openT.add(t.dataset.t);return renderStandings()}
  const k=e.target.closest("#sgv [data-k]");if(k){openK=openK===k.dataset.k?"":k.dataset.k;renderStandings();const g=openK&&document.getElementById("kg-"+openK);if(g)g.scrollIntoView({behavior:"smooth",block:"start"});return}
  const s=e.target.closest("#sgv [data-e]");if(s){openE.has(s.dataset.e)?openE.delete(s.dataset.e):openE.add(s.dataset.e);return renderStandings()}
  const m=e.target.closest("#sgt [data-m]");if(m){mode=m.dataset.m;renderStandings()}
 });
 document.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches&&e.target.matches(".it[data-id]")){e.preventDefault();openEv(e.target.dataset.id)}});

 /* ---------- data ---------- */
 function render(){
  renderLive();renderStandings();renderNotes();day();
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
   j.notes=Array.isArray(j.notes)?j.notes:[];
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
