/* EKAGRA UTSAV’26 - live scores on the main site: the LIVE and STANDINGS tabs, the event card that opens from a schedule row,
   the LIVE badge on schedule rows, the superpower holders and the notice board on the schedule page. Data comes from /api/public, which the scoring site (/admin)
   keeps up to date; it is fetched every 10 s while the page is visible. Without it (e.g. opened as a file) the rest of the
   site works as before. Loads after app.js and uses its helpers: $, th, head, none, paint, st, day, f, dt. */
const LV=(()=>{
 const esc=EK.esc,fmt=EK.fmt,TI={};TEAMS.forEach((t,i)=>TI[t.n]=i);Object.keys(EK.SQ).forEach(k=>{if(TI[k]===undefined&&TI[EK.SQ[k]]!==undefined)TI[k]=TI[EK.SQ[k]]});   // "SOS 1": the SOS logo
 let D=null,status="loading",mode="teams",evcFn=null,openK="";const openT=new Set(),openE=new Set(),openL=new Set();let pinL="";   // pinL = the event whose matches were asked for from its schedule card: shown on the LIVE tab even when nothing in it is live   // openL = live events opened on the LIVE tab   // openK = the open category in STANDINGS · Events
 const X=id=>D&&D.ev&&D.ev[id]||null;
 const XN={bmc:"Batch Money Collection",cheer:"Cheering",ace:"Ace of the Day",deck:"The Royal Deck",sur:"Surprise Event",mis:"Misconduct"};   // points entries typed in the scoring site
 /* an event from data.js, a points entry or award card from the scoring site, or "" = adjustments not tied to an event */
 /* what follows an event's schedule name: its English name (Tamil events: the scoring site's, else data.js) and a surprise event's own name for the day */
 const ttl=id=>{const e=EK.byId[id];if(!e)return"";const x=X(id);return[x&&x.en||EK.en(e),EK.surEv(e)&&x&&x.ttl||""].filter(Boolean).join(" · ")};
 const meta=id=>{const e=EK.byId[id];if(e)return{name:EK.nice(e.n)+(ttl(id)?" · "+ttl(id):""),cat:EK.cat(e),c:e.c,d:e.d,rd:e.rd,o:e.o};
  if(id==="")return{name:"Adjustments",cat:"Not tied to an event",c:4,d:"",o:-3};
  const x=X(id);if(x&&x.award)return{name:x.name||"Awards",cat:(CATS[x.cat]||CATS[4]).n+" · Overall awards",c:CATS[x.cat]?x.cat:4,d:"",o:-2};
  if(!(x&&x.custom)&&!/^x(bmc|cheer|ace|deck|sur|mis)/.test(id))return null;
  const g=EK.xgrp(id,x),d=g==="bmc"?"":x?x.date||"":g==="cheer"||g==="ace"||g==="deck"||g==="sur"?(id.match(/^x[a-z]+(\d{4})(\d\d)(\d\d)$/)||[]).slice(1).join("-"):"";
  return{name:g==="deck"?"The Royal Deck"+(deckName(id)?" · "+deckName(id):""):g==="mis"?misName(id)||"Misconduct":x&&x.name||XN[g]||"Points",cat:XN[g]||"Other points",c:4,d,o:-1}};   // The Royal Deck first, then the entry's own name
 const nmOf=id=>{const m=meta(id);return m?m.name:"Event"};
 const chrono=(a,b)=>{const A=meta(a),B=meta(b);return(A.rd||A.d||"").localeCompare(B.rd||B.d||"")||A.o-B.o};   // rd: results on a later day
 const dshort=d=>d?f(dt(d),{day:"numeric",month:"short"}):"";
 const dspan=e=>e.d?dshort(e.d)+(e.rd?" – "+dshort(e.rd):""):"";   // "31 Dec – 4 Jan" for an event with a later results date
 const logo=(n,c)=>`<div class="tl ${TI[n]!==undefined?TEAMS[TI[n]].c:"kx"} ${c||""}"></div>`;
 const lockI=`<svg class="klk" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`;
 const sgn=v=>(v>0?"+":"")+fmt(v);
 const artOf=id=>{const g=/^x/.test(id)&&EK.xgrp(id,X(id));return g==="cheer"?"ach":g==="ace"?"aace":g==="deck"?"adeck":g==="sur"?"asur":CATS[(meta(id)||{c:4}).c].c};   // cheering, Ace of the Day, The Royal Deck and Surprise Event have their own emblems
 const thA=id=>`<div class="th ${artOf(id)}"></div>`;
 /* the placing(s) each team got in an event: from its placings, or for an event scored in points (e.g. Banner Reveal) from the points */
 const titlesOnly=x=>!x.res.length&&x.lines.length>0&&x.lines.every(l=>l.kind==="award"||l.kind==="qual");   // marked by titles and qualifiers only
 const raceS=d=>String(d).replace(/(\d+)-metre/g,"$1m").replace(/\s+event\b/i,"");   // "25-metre stroke event · Men" -> "25m stroke · Men"
 function positions(x,id,pl){   // pl: write "2nd place" instead of "2nd"
  const out={},put=(n,t)=>(out[n]=out[n]||[]).push(t),P=p=>EK.ord(p)+(pl?" place":"");
  if(x.res.length){x.res.slice().sort((a,b)=>a.p-b.p).forEach(r=>{if(r.n)put(r.n,P(r.p)+(r.d?" ("+(x.race?raceS(r.d):r.d)+")":""))});return out}
  if(!EK.byId[id]||titlesOnly(x))return out;   // events scored in points (Banner Reveal, the Marathon) are placed by their points; points entries (Batch Money Collection, Cheering) and awards have no placing
  if(x.rk){Object.keys(x.rk).forEach(n=>put(n,P(x.rk[n])));return out}   // Enigma on: the placings the server worked out from everyone's points
  if(D&&D.hidden)return out;   // (an older reply without them: a placing worked out without the hidden team's points could be wrong)
  const l=Object.keys(x.tp).filter(n=>x.tp[n]).sort((a,b)=>x.tp[b]-x.tp[a]);
  l.forEach((n,i)=>{const r=i&&x.tp[l[i-1]]===x.tp[n]?out[l[i-1]][0]:P(i+1);put(n,r)});
  return out;
 }

 /* ---------- overall table: every team, ranked by points (Enigma holder last, without numbers) ---------- */
 /* a batch's points of today and how many places it moved since yesterday (x.g, x.mv): an event counts on its date in the
    schedule; Cheering, Ace of the Day, The Royal Deck and surprise events on their own date; special awards on the day saved; Batch Money
    Collection never; adjustments on their event's day, else the day added (as the scoring site's "Standings at the end of a day") */
 const istD=t=>t?new Date(t).toLocaleDateString("en-CA",{timeZone:"Asia/Kolkata"}):"";
 function dayOfEntry(v){const id=v.id;if(!id)return"";const e=EK.byId[id];if(e)return e.rd||e.d||"";const x=D.ev&&D.ev[id];
  if(/^x/.test(id))return EK.xgrp(id,x)==="bmc"?"0":(x&&x.date)||istD(v.at);return istD(v.at)}
 function gainToday(t){const td=istD(Date.now());let g=0;(t.ev||[]).forEach(v=>{if(v.id&&dayOfEntry(v)===td)g+=v.pts||0});
  const xa=D.xadj&&D.xadj[t.n];if(xa&&xa[td])g+=xa[td];return Math.round(g*100)/100}
 function table(){
  const t=(D&&D.teams||[]).map(x=>Object.assign({},x)),seen=new Set(t.map(x=>x.n));
  TEAMS.forEach(m=>{if(!m.with&&!seen.has(m.n))t.push({n:m.n,total:0,ev:[]})});
  const shown=t.filter(x=>!x.h).sort((a,b)=>b.total-a.total||TI[a.n]-TI[b.n]);
  shown.forEach((x,i)=>x.rank=i&&shown[i-1].total===x.total?shown[i-1].rank:i+1);
  // momentum: only on a day with points; places compared with the end of yesterday
  shown.forEach(x=>{x.g=gainToday(x)});
  if(shown.some(x=>x.g)){const y=shown.slice().sort((a,b)=>(b.total-b.g)-(a.total-a.g)||TI[a.n]-TI[b.n]),ry={};
   y.forEach((x,i)=>ry[x.n]=i&&(y[i-1].total-y[i-1].g)===(x.total-x.g)?ry[y[i-1].n]:i+1);shown.forEach(x=>x.mv=ry[x.n]-x.rank)}
  return shown.concat(t.filter(x=>x.h));
 }
 const rowsOf=(x,list)=>list.map(r=>`<div class="kr"><span class="kn">${r.rank||"–"}</span>${logo(r.n,"sm")}<b>${esc(r.n)}</b><strong>${r.h?lockI:r.has?fmt(r.total):"–"}</strong></div>`).join("");
 const totals=x=>x.rows.length?rowsOf(x,x.rows):none("Teams will be announced.");

 /* ---------- LIVE tab ---------- */
 function board(x,i){
  const p=x.rows.filter(r=>r.sc&&r.sc[i]!=="x");if(!p.length)return none("Teams will be announced.");
  const val=r=>r.h?lockI:typeof r.sc[i]==="number"?fmt(r.sc[i]):"–",key=r=>r.h?-2e9:typeof r.sc[i]==="number"?r.sc[i]:-1e9;
  if(p.length===2){const[a,b]=p;return `<div class="kvs"><div>${logo(a.n,"sm")}<b>${esc(a.n)}</b><strong>${val(a)}</strong></div><i>VS</i><div>${logo(b.n,"sm")}<b>${esc(b.n)}</b><strong>${val(b)}</strong></div></div>`}
  return p.slice().sort((a,b)=>key(b)-key(a)).map(r=>`<div class="kr">${logo(r.n,"sm")}<b>${esc(r.n)}</b><strong>${val(r)}</strong></div>`).join("");
 }
 function liveBody(e){   // an event live with marks (rounds), not matches
  const x=X(e.id);if(!x)return none("Scores will appear here.");
  const lr=x.rounds.map((r,i)=>[r,i]).filter(([r])=>r.live);
  let h=lr.map(([r,i])=>`<div class="sub">${esc(r.name||"Round "+(i+1)).toUpperCase()}${r.time?" · "+esc(EK.t12(r.time)):""}</div>`+board(x,i)).join("");
  if(!lr.length||x.rounds.length>1)h+=`<div class="sub">${lr.length?"EVENT TOTAL":"SCORES"}</div>`+totals(x);
  return h;
 }
 /* ---------- match scores (sports.js), typed in the scoring site ---------- */
 const MT=()=>D&&Array.isArray(D.mt)?D.mt:[];
 const liveM=id=>MT().some(m=>m.ev===id&&m.st==="live");
 const mtTitle=m=>[m.div,m.name].filter(Boolean).join(" · ");
 const mChip=m=>m.st==="live"?`<i class="kl">LIVE</i>`:m.st==="done"?`<i class="kd">FINAL</i>`:"";
 /* one row for every sport: [banner A, score A] VS [banner B, score B] (cricket: runs/wickets and overs). Short names (sh in data.js) in the result line */
 const SH={},BN={};TEAMS.forEach(t=>{if(t.sh)SH[t.n]=t.sh;if(t.bn)BN[t.n]=t.bn});const shn=n=>SH[n]||n;
 /* the team's name banner (bn in data.js), or its name in a banner-shaped box */
 const banner=n=>BN[n]?`<img class="k3b" src="assets/img/teams/${esc(BN[n])}" alt="${esc(n)}" loading="lazy" decoding="async">`:`<span class="k3b k3n">${esc(shn(n))}</span>`;
 function mBoard(m){
  const S_=EKM.SPORTS[m.sp]||{},K=S_.k,ms=Object.assign({},m,{a:shn(m.a),b:shn(m.b)}),i=EKM.info(ms);
  if(i.hidden)return `<p class="kmr kmx">${lockI} Score hidden (Enigma)</p>`;
  let A,B;   // [score, small line]
  if(K==="cricket"){const f=t=>{const k=i.inn.findIndex(x=>x.t===t),x=i.inn[k];return x.done||x.on||x.r||x.w||x.ov!=="0"?[x.r+"/"+x.w,x.ov+" ov"]:["–",k?"yet to bat":""]};A=f("a");B=f("b")}
  else if(i.sides){const u=v=>K==="sets"&&m.sc.bo>1?(v==="1"?"set":"sets"):"";A=[i.sides[0].main,u(i.sides[0].main)];B=[i.sides[1].main,u(i.sides[1].main)]}
  else return"";
  const lose=i.win==="a"?"b":i.win==="b"?"a":"";   // once a match is won, the losing batch's score shows in white (the winner's stays gold)
  const side=(t,x)=>`<div class="k3c${t===lose?" lose":""}">${banner(m[t]||"")}<div class="k3s"><strong>${esc(x[0])}</strong>${x[1]?`<small>${esc(x[1])}</small>`:""}</div></div>`;
  const extra=i.pens?"PENALTIES "+i.pens:"";
  /* a match played over several sets (volleyball final…): every set's score, the one being played marked NOW, and the result in sets */
  const multi=K==="sets"&&m.sc.bo>1&&i.sets&&i.sets.length;
  const sets=multi?`<div class="kset">${i.sets.map((x,j)=>{const now=m.st==="live"&&j===i.sets.length-1&&EKM.setWin(x,m.sc.to)<0,w=x[0]>x[1]?0:x[1]>x[0]?1:-1;
   return `<span class="${now?"now":""}"><small>SET ${j+1}${now?" · NOW":""}</small><b><em class="${w===0&&!now?"w":""}">${x[0]}</em> – <em class="${w===1&&!now?"w":""}">${x[1]}</em></b></span>`}).join("")}</div>`:"";
  const res=K==="pts"&&m.st==="live"&&m.sc&&m.sc.per?m.sc.per:multi&&i.win?`${i.win==="a"?ms.a:ms.b} won ${m.fin?"the final ":""}${Math.max(...i.setsWon)}–${Math.min(...i.setsWon)} in sets`
   :i.text&&!(K==="cricket"&&/ batting · /.test(i.text))&&(m.st==="done"||K==="cricket"||(K!=="pts"&&i.win))?i.text:"";   // overs already show beside the score
  return `<div class="k3">${side("a",A)}<i>VS</i>${side("b",B)}</div>`+sets+(extra?`<p class="kst">${esc(extra)}</p>`:"")+(res?`<p class="kmr">${esc(res).toUpperCase()}</p>`:"")+(m.note?`<p class="kst">${esc(m.note)}</p>`:"");
 }
 /* a match in a LIVE section: no LIVE tag (the section has it); men's matches tinted blue, women's pink */
 const gcl=m=>{const d=m.div||"";return/women|girl|iron-woman/i.test(d)?" gw":/\bmen\b|boys|iron-man/i.test(d)?" gm":""};
 const mItem=m=>`<div class="kmi${gcl(m)}"><div class="kmh"><b>${esc(mtTitle(m))}</b>${m.st==="done"?'<i class="kd">FINAL</i>':""}</div>${mBoard(m)}</div>`;
 /* a finished match in a LIVE section: two short lines (its name and FINAL, then the score with the winner in gold) instead of
    the big card; in a knockout fixture it opens its place there */
 function mRow(m){
  const S_=EKM.SPORTS[m.sp]||{},ms=Object.assign({},m,{a:shn(m.a),b:shn(m.b)}),i=EKM.info(ms),fx=m.kt&&KT().some(t=>t.id===m.kt),T=fx?"button":"div";
  let sc;
  if(i.hidden)sc=`<span>${lockI} Score hidden</span>`;
  else if(i.sides&&S_.k!=="cricket"){const one=k=>{const t=k?"b":"a",x=i.sides[k];return `<span class="${i.win===t?"w":""}">${k?`<b>${esc(x.main)}</b> ${esc(x.n)}`:`${esc(x.n)} <b>${esc(x.main)}</b>`}</span>`};
   sc=`${one(0)}<em>–</em>${one(1)}${i.pens?`<small>pens ${esc(i.pens)}</small>`:""}${S_.k==="sets"&&m.sc.bo>1&&i.sets.length?`<small>${esc(i.sets.map(x=>x[0]+"–"+x[1]).join(", "))}</small>`:""}`}
  else sc=`<span>${esc(EKM.line(ms))}</span>`;
  return `<${T} class="kmc${gcl(m)}"${fx?` data-fxgo="${esc(m.kt)}|${esc(m.kg)}" aria-label="${esc(mtTitle(m)+": "+(i.text||EKM.line(ms)))}. Open in fixtures"`:""}><span class="kmct"><small>${esc(mtTitle(m))}</small><i class="kd">FINAL</i></span><span class="kmcs">${sc}</span>${fx?'<b class="ka" aria-hidden="true">›</b>':""}</${T}>`;
 }
 const lvDiv={};   // LIVE: the division shown in an opened event ("" = all)
 /* LIVE: one section per live event, earliest start first; tapping it shows its matches, the newest on top (a final above its semi-finals) */
 /* an event's time and venue: its own (scoring site), else its live day's (Live days › Time and venue), else the schedule's time */
 const dayV=(id,f)=>{const k=EK.dayFor(id),v=k&&D&&D.ldv&&D.ldv[k];return v&&v[f]||""};
 const tmOf=(e,x)=>(x&&x.time)||dayV(e.id,"time")||e.t||"",vnOf=(e,x)=>(x&&x.venue)||dayV(e.id,"venue")||"";
 const start=(e,x)=>{const t=tmOf(e,x),m=/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?/i.exec(t);if(!m)return 1e4;
  let h=+m[1];const ap=(m[3]||(/PM/i.test(t)?"PM":/AM/i.test(t)?"AM":"")).toUpperCase();if(ap==="PM"&&h<12)h+=12;if(ap==="AM"&&h===12)h=0;return h*60+(+m[2]||0)};
 /* the lines under an event's name on LIVE: category · group · date, then time · venue (from the scoring site, else the schedule) */
 /* each piece stays whole (a line breaks only between pieces, the dot stays at the end of a line); a long venue may wrap */
 const pcs=l=>l.filter(v=>v&&v.t).map((v,i,a)=>`<span${v.w?' class="kvw"':""}>${esc(v.t)}${i<a.length-1?" ·":""}</span>`).join(" ");
 const subL=(e,x,more)=>{const a=pcs([...(e.c===4?[]:EK.cat(e).split(" · ").map(t=>({t}))),{t:dspan(e)},{t:more}]),b=pcs([{t:tmOf(e,x)},{t:vnOf(e,x),w:1}]);
  return `<p>${a}</p>${b?`<p class="kwv">${b}</p>`:""}`};
 function liveSec(e){
  const x=X(e.id),ms=MT().filter(m=>m.ev===e.id&&m.st!=="up").sort((a,b)=>(b.c||b.at)-(a.c||a.at)),o=openL.has(e.id),n=ms.filter(m=>m.st==="live").length;
  const done=!!(x&&x.st==="done"),on=!done&&(n>0||(x&&x.st==="live")),fin=!on&&!done&&ms.length&&MT().filter(m=>m.ev===e.id).every(m=>m.st==="done");
  const tag=done?`<i class="kd kdone">COMPLETED</i>`:on?`<i class="kl">LIVE</i>`:fin?`<i class="kd kfin">FINAL</i>`:"";   // marked Completed in the scoring site: no LIVE tag any more
  return `<div class="klv${o?" o":""}" id="kl-${e.id}"><button class="klh" data-lv="${e.id}" aria-expanded="${o}">${th(e.c)}<div><h3>${esc(nmOf(e.id))}</h3>${subL(e,x,n>1?`${n} live matches`:"")}</div>${tag}<b class="kar" aria-hidden="true">▾</b></button>${done||x&&x.race&&x.res.length?`<div class="klw">${winLine(x,e.id)}</div>`:""}`+
   (o?`<div class="klb">${ms.length?liveMatches(e,ms):done?pointsOnly(x,e.id):!on&&MT().some(m=>m.ev===e.id)?none("The match scores will show here once the matches begin."):liveBody(e)}<div class="kmf">${done?shareBtn(e.id):""}<button class="kmo" data-evd="${e.id}">EVENT DETAILS<span>›</span></button></div></div>`:"")+`</div>`;
 }
 /* an opened event's matches: All / Men / Women (when there are several divisions and a few matches), one Open fixture link,
    the matches being played as big cards, then the finished ones as short rows, newest first */
 function liveMatches(e,ms){
  const D_=[...new Set(ms.map(m=>m.div||""))].filter(Boolean),dv=D_.includes(lvDiv[e.id])?lvDiv[e.id]:"",sh=ms.filter(m=>!dv||(m.div||"")===dv);
  const lv=sh.filter(m=>m.st==="live"),dn=sh.filter(m=>m.st==="done"),fxT=KT().filter(t=>t.ev===e.id);
  const chips=D_.length>1&&ms.length>3?`<div class="kdvf" role="group" aria-label="Division">${["",...D_].map(d=>{const k=ms.filter(m=>(!d||(m.div||"")===d)&&m.st==="live").length;
   return `<button data-lvdiv="${esc(e.id)}|${esc(d)}" class="${dv===d?"a":""}" aria-pressed="${dv===d}">${d?esc(d).toUpperCase():"ALL"}${k?` <i class="kl">${k} LIVE</i>`:""}</button>`}).join("")}</div>`:"";
  const fx=fxT.length?`<button class="kfx kfxe" data-fxgo="${esc((fxT.find(t=>(t.div||"")===dv)||fxT[0]).id)}|">OPEN FIXTURE<span aria-hidden="true">›</span></button>`:"";
  return chips+fx+(sh.length?lv.map(mItem).join("")+(dn.length?(lv.length?`<p class="kmg">FINISHED · ${dn.length}</p>`:"")+dn.map(mRow).join(""):""):none("No matches in this division yet."));
 }
 /* an event tagged Upcoming in the scoring site: its name, when and where, and the tag; tapping it opens the event card */
 function upRow(e){
  const x=X(e.id);
  return `<div class="klv"><button class="klh" data-evd="${e.id}">${th(e.c)}<div><h3>${esc(nmOf(e.id))}</h3>${subL(e,x)}</div><i class="kd ku">UPCOMING</i><i class="ka" aria-hidden="true">›</i></button></div>`;
 }
 function latest(){
  const l=Object.keys(D.ev||{}).filter(id=>D.ev[id].st==="done"&&meta(id)&&!isMisE(id)).map(id=>({id,at:D.ev[id].at}))   // misconduct: only in each team's breakdown
   .concat(MT().filter(m=>m.st==="done"&&EK.byId[m.ev]).map(m=>({m,id:m.ev,at:m.at}))).sort((a,b)=>b.at-a.at).slice(0,4);
  if(!l.length)return"";
  return `<div class="sub ksub">LATEST RESULTS</div>`+l.map(({id,m})=>{
   if(m){const i=EKM.info(m);return `<button class="it kbt klr" data-ev="${id}">${thA(id)}<div><h3>${esc(nmOf(id))} · ${esc(mtTitle(m))}</h3><p>${esc(i.hidden?"Score hidden":i.text||EKM.line(m))}</p></div><i class="ka" aria-hidden="true">›</i></button>`}
   const x=D.ev[id],p=x.race||x.winner.length||!EK.byId[id]?null:positions(x,id),w=x.race?[]:p?Object.keys(p).filter(n=>p[n][0]==="1st"):x.winner;   // Swimming: no single winner, the points instead
   // no winner to name (cheering, surprise events, points by hand): who got the points, the most first
   const t=Object.assign({},x.tp);(x.adj||[]).forEach(a=>t[a.n]=(t[a.n]||0)+a.pts);const gl=Object.keys(t).filter(n=>t[n]).sort((a,b)=>t[b]-t[a]);
   const got=gl.slice(0,3).map(n=>esc(shn(n))+" "+sgn(t[n])).join(" · ")+(gl.length>3?` · +${gl.length-3} more`:"");
   return `<button class="it kbt klr" data-ev="${id}">${thA(id)}<div><h3>${esc(nmOf(id))}</h3><p>${w.length?"Winner · "+w.map(n=>n?esc(n):"hidden").join(", "):got||"Completed"}</p></div><i class="ka" aria-hidden="true">›</i></button>`}).join("");
 }
 function renderLive(){
  const el=$("#lv");if(!el)return;
  if(status!=="ok")return void(el.innerHTML=status==="loading"?skel(3,"Loading live scores"):none("Live scores will appear here once the events begin."));
  const fd=inShownDay();   // events shown inside their day
  const ids=new Set(EK.order.filter(e=>X(e.id)&&X(e.id).st==="live"&&!fd.has(e.id)).map(e=>e.id));MT().forEach(m=>{if(m.st==="live"&&EK.byId[m.ev])ids.add(m.ev)});
  const pin=pinL&&EK.byId[pinL]&&!ids.has(pinL)?EK.byId[pinL]:null;   // asked for from the schedule: first in the list
  const live=[...ids].map(id=>EK.byId[id]).sort((a,b)=>a.d.localeCompare(b.d)||start(a,X(a.id))-start(b,X(b.id))||a.o-b.o);
  const secs=[...live.map(e=>({d:e.d,s:start(e,X(e.id)),o:e.o,h:()=>liveSec(e)})),...liveDays().map(x=>({d:x.d,s:dayStart(x),o:-1,h:()=>daySec(x)}))]
   .sort((a,b)=>a.d.localeCompare(b.d)||a.s-b.s||a.o-b.o);   // live events and live days together, earliest first
  if(pin)secs.unshift({h:()=>liveSec(pin)});
  const today=EK.ist(Date.now()),doneT=EK.order.filter(e=>{const x=X(e.id);return x&&x.st==="done"&&!x.nolv&&x.dn&&EK.ist(x.dn)===today&&!ids.has(e.id)&&e!==pin&&!fd.has(e.id)})
   .sort((a,b)=>X(b.id).dn-X(a.id).dn);   // completed today: stay on LIVE, tagged COMPLETED, newest first, until the day ends
  const soon=EK.order.filter(e=>!ids.has(e.id)&&e!==pin&&!fd.has(e.id)&&X(e.id)&&X(e.id).soon).sort((a,b)=>a.d.localeCompare(b.d)||start(a,X(a.id))-start(b,X(b.id))||a.o-b.o);   // tagged Upcoming in the scoring site
  paintSw();
  if(lvv==="fixtures")return renderFixtures(el);
  if(lvv==="standings")return void(el.innerHTML=`<div class="sub ksub kst0">OVERALL STANDINGS</div><div class="km">${table().map(x=>`<div class="kr"><span class="kn">${x.h?"":x.rank}</span>${logo(x.n,"sm")}<b>${esc(x.n)}</b><strong>${x.h?lockI:fmt(x.total)+"<small>PTS</small>"}</strong></div>`).join("")}</div>`+
   `<button class="op" data-go="standings">FULL STANDINGS<span>›</span></button>`);
  el.innerHTML=(secs.length||doneT.length||soon.length?`<div class="klist">${secs.map(s=>s.h()).join("")}${doneT.map(liveSec).join("")}${soon.map(upRow).join("")}</div>`:none("Nothing is live right now."))+latest();
  fitWins(el);celScan(el);
 }

 /* ---------- STANDINGS tab ---------- */
 function teamEvents(x){   // where a team's points came from: the points added last on top
  if(!x.ev.length)return none("No points yet.");
  return x.ev.filter(v=>meta(v.id)).sort((a,b)=>(b.at||0)-(a.at||0)||chrono(b.id,a.id)).map(v=>{const e=meta(v.id),ev=X(v.id),done=ev&&(ev.st==="done"||ev.award);
   const sn=artOf(v.id)==="asur"&&surName(v.id);   // a surprise event with a name of its own: shown, with "Surprise Event" under it
   const dk=artOf(v.id)==="adeck"?deckName(v.id):"";   // The Royal Deck: its own name under it
   const ms=isMisE(v.id);   // misconduct: MISCONDUCT, with its heading (if any) under it
   const sub=EK.byId[v.id]&&isMar(EK.byId[v.id])?"":[sn?"Surprise Event":"",dk,ms?misName(v.id):"",dspan(e),...(done?positions(ev,v.id,true)[x.n]||[]:[])].filter(Boolean).join(" · ");   // the Marathon shows just its name
   const awl=ev&&done?ev.lines.filter(l=>l.n===x.n&&l.kind==="award"):[],pts=Math.round((v.pts-awl.reduce((s,l)=>s+l.pts,0))*100)/100;   // special awards get their own entry
   const extra=ev?(done?ev.lines.filter(l=>l.n===x.n&&l.kind!=="place"&&l.kind!=="direct"&&l.kind!=="award").map(l=>[l.label,l.pts]):[]).concat(ev.adj.filter(a=>a.n===x.n).map(a=>[a.note||"Adjustment",a.pts]))
    :(v.lines||[]).map(l=>[l.label.replace(/^Adjustment: /,""),l.pts]);
   const main=pts||extra.length||!awl.length?`<div class="ke">${thA(v.id)}<div class="ken"><span>${esc(artOf(v.id)==="ach"?"Cheering":artOf(v.id)==="aace"?"Ace of the Day":artOf(v.id)==="adeck"?"The Royal Deck":artOf(v.id)==="asur"?sn||"Surprise Event":ms?"MISCONDUCT":e.name)}</span>${sub?`<small>${esc(sub)}</small>`:""}${extra.map(([l,p])=>`<em>${sgn(p)} · ${esc(l)}</em>`).join("")}</div><strong>${sgn(pts)}</strong></div>`:"";
   return main+awl.map(l=>`<div class="ke kesp">${thA(v.id)}<div class="ken"><span>Special Award</span><small>${esc(e.name+(/^special award$/i.test(l.label)?"":" · "+l.label))}</small></div><strong>${sgn(l.pts)}</strong></div>`).join("")}).join("");
 }
 function teamsView(){
  return table().map(x=>{
   if(x.h)return `<div class="kt"${(TEAMS.find(t=>t.n===x.n)||{}).rc?` style="--tc:${TEAMS.find(t=>t.n===x.n).rc}"`:""}><div class="kth"><span class="kn"></span>${logo(x.n,"sm")}<span class="ktn">${esc(x.n)}<small>Enigma: scorecard hidden</small></span><strong>${lockI}</strong></div></div>`;
   const o=openT.has(x.n),rc=(TEAMS.find(t=>t.n===x.n)||{}).rc;
   return `<div class="kt${o?" o":""}"${rc?` style="--tc:${rc}"`:""}><button class="kth" data-t="${esc(x.n)}" aria-expanded="${o}"><span class="kn">${x.rank}${x.mv?`<i class="${x.mv>0?"kup":"kdn"}" aria-label="${x.mv>0?"up":"down"} ${Math.abs(x.mv)} since yesterday">${x.mv>0?"▲":"▼"}${Math.abs(x.mv)}</i>`:""}</span>${logo(x.n,"sm")}<span class="ktn">${esc(x.n)}${x.g?`<small class="ktg${x.g<0?" neg":""}">${x.g>0?"+":"−"}${fmt(Math.abs(x.g))} today</small>`:""}</span><strong>${fmt(x.total)}<small>PTS</small></strong><b aria-hidden="true">▾</b></button>${o?`<div class="ktb">${teamEvents(x)}</div>`:""}</div>`}).join("")+
   `<div class="kmf kshw"><button class="kmo kshr" data-shr="std">${SHI}SHARE STANDINGS</button></div><p class="hn kfn"><span>Event points count once the event is completed.</span><span>Tap a team to see where its points came from, the newest first.</span></p>`;
 }
 const who=n=>n?`${logo(n,"sm")}<b>${esc(n)}</b>`:`<b>${lockI} Hidden</b>`;
 /* STANDINGS · Events card: only the points from this event. Each team shows its placing, and any special mention,
    jackpot or adjustment, as a note under its name (the separate result and marks lists said the same thing again).
    While Enigma is on (D.hidden), the hidden team still shows its placing, special awards and jackpots by name, with a padlock
    where its points would be (the server sends them without points: pts null, h 1) */
 const enig=()=>!!(D&&D.hidden);
 const hidPts=`<strong class="kph">${lockI}<small>HIDDEN</small></strong>`;
 /* the Enigma team among the others (sorted by points): just before the first team with a lower best placing, else last */
 function withHidden(names,x,pos){
  const H=enig()&&D.hidden;if(!H||names.includes(H)||!(pos[H]||x.lines.some(l=>l.h&&l.n===H)))return names;
  const best=n=>Math.min(...(pos[n]||[]).map(p=>parseInt(p,10)||1e9),1e9),b=best(H),i=names.findIndex(n=>best(n)>b);
  return i<0?names.concat(H):names.slice(0,i).concat(H,names.slice(i));
 }
 function pointsOnly(x,id){
  const tot=Object.assign({},x.tp),pos=positions(x,id),note={},add=(n,t)=>(note[n]=note[n]||[]).push(t);
  const awl=x.lines.filter(l=>l.kind==="award");   // special awards: their own list under the placings
  awl.forEach(l=>{if(!l.h)tot[l.n]=Math.round(((tot[l.n]||0)-l.pts)*100)/100});
  x.lines.forEach(l=>{if(l.kind!=="place"&&l.kind!=="direct"&&l.kind!=="award")add(l.n,l.label+(l.h?"":" "+sgn(l.pts)))});
  x.adj.forEach(a=>{tot[a.n]=(tot[a.n]||0)+a.pts;add(a.n,(a.note||"Adjustment")+" "+sgn(a.pts))});
  const names=withHidden(Object.keys(tot).filter(n=>tot[n]||note[n]).sort((a,b)=>tot[b]-tot[a]),x,pos),H=enig()&&D.hidden;
  if(!names.length&&!awl.length)return none(x.st==="live"?"Live now: the scores are on the LIVE tab.":"No points yet.");
  return (names.length?`<div class="sub">POINTS</div><div class="km">`+
   names.map(n=>{const t=[...(pos[n]||[]),...(note[n]||[])].join(" · ");return `<div class="kr kpt">${logo(n,"sm")}<div class="kpn"><b>${esc(n)}</b>${t?`<small>${esc(t)}</small>`:""}</div>${n===H?hidPts:`<strong>${sgn(tot[n])}<small>PTS</small></strong>`}</div>`}).join("")+`</div>`:"")+
   (awl.length?`<div class="sub ksp">${titlesOnly(x)?"TITLE":"SPECIAL AWARD"}${awl.length>1?"S":""}</div><div class="km">`+awl.map(l=>`<div class="kr kpt">${logo(l.n,"sm")}<div class="kpn"><b>${esc(l.n)}</b><small>${esc(l.label)}</small></div>${l.h?hidPts:`<strong>${sgn(l.pts)}<small>PTS</small></strong>`}</div>`).join("")+`</div>`:"")+
   (x.st==="done"||x.award?"":`<p class="hn">Points count in the standings once the event is completed.</p>`);
 }
 const chip=x=>x.st==="live"?`<i class="kl">LIVE</i>`:x.st==="done"?`<i class="kd">FINAL</i>`:"";
 /* the winner under a closed card; points entries (Batch Money Collection…) show nothing until opened.
    An event the Enigma team won names it too (Enigma hides points, not placings) */
 function winners(x,id){
  let w=x.res.filter(r=>r.p===1).map(r=>[r.d,r.n]);
  if(!w.length&&EK.byId[id]){const p=positions(x,id);w=Object.keys(p).filter(n=>p[n][0]==="1st").map(n=>["",n])}
  if(!w.length&&EK.byId[id]&&titlesOnly(x)&&x.aw.length)w=x.aw.map(a=>[a.name,a.n]);   // Mr. Rose · Ms. Rose (before Enigma's top scorer: the titles are the result)
  if(!w.length&&EK.byId[id]&&enig()&&Array.isArray(x.top))w=x.top.map(n=>["",n]);
  if(!w.length&&x.award&&x.aw.length===1)w=[["",x.aw[0].n]];
  return w;
 }
 /* a result completed in the last 6 hours, with every winner known, gets the crown-and-confetti reveal once on each phone
    (two at most per visit: any more just get the gold sweep, so it stays special) */
 const celKey=(id,w)=>id+":"+w.map(([,n])=>n).join("|");
 /* Swimming (x.race: each division is a race): RESULTS BY RACE, a dropdown of the races and the chosen race's 1st, 2nd, 3rd */
 const raceSel={};
 const raceHas=(x,d)=>x.res.some(r=>r.d===d);
 const raceCur=(x,id)=>{const R=x.div||[];return R.includes(raceSel[id])?raceSel[id]:R.find(d=>raceHas(x,d))||R[0]||""};
 /* placings as rows: 1st / 2nd / 3rd, logo, name, points (a padlock for the Enigma team; nothing when pts is undefined) */
 const podRows=l=>`<div class="km">`+l.map(r=>`<div class="kr kpt"><span class="kn">${r.p?EK.ord(r.p):""}</span>${logo(r.n,"sm")}<div class="kpn"><b>${esc(r.n)}</b>${r.t?`<small>${esc(r.t)}</small>`:""}</div>${r.h?`<strong class="kph">${lockI}<small>HIDDEN</small></strong>`:r.pts===undefined?"":`<strong>${sgn(r.pts)}<small>PTS</small></strong>`}</div>`).join("")+`</div>`;
 const racePod=(x,d)=>{const l=x.res.filter(r=>r.d===d).sort((a,b)=>a.p-b.p);
  return l.length?podRows(l):`<p class="krn">Results will show here soon.</p>`};
 function raceBox(x,id){
  const R=x.div||[],d=raceCur(x,id),n=R.filter(r=>raceHas(x,r)).length;
  const w1=r=>x.res.filter(q=>q.d===r&&q.p===1).map(q=>q.n?shn(q.n):"Hidden").join(", ");   // a race's winner, under its name in the list
  const w=/^athletics/i.test((EK.byId[id]||{}).n||"")?"EVENT":"RACE";   // athletics: its events; swimming: its races
  return `<div class="krc" data-rc="${id}"><select data-race="${id}" data-cap="RESULTS BY ${w} · ${n} OF ${R.length}" aria-label="Choose ${w==="EVENT"?"an event":"a race"}">${R.map(r=>`<option value="${esc(r)}"${r===d?" selected":""}${raceHas(x,r)?` data-sub="${esc("Winner · "+w1(r))}" data-tag="COMPLETED"`:` data-tag="SOON"`}>${esc(r)}</option>`).join("")}</select><div class="krp">${racePod(x,d)}</div></div>`;
 }
 function winLine(x,id){
  if(x.race)return raceBox(x,id);
  const w=winners(x,id);
  if(w.some(([,n])=>!n))return"";
  const cel=x.st==="done"&&w.length&&x.dn&&Date.now()-x.dn<216e5&&!celSeen(celKey(id,w))?` data-cel="${esc(celKey(id,w))}"`:"";
  const nm=n=>n?`${logo(n,"sm")}<b>${esc(shn(n))}</b>`:who(n),many=w.length>1;   // two winners (men / women…): side by side on one line (fitWins sizes it)
  return w.length?`<div class="kw${w.length>2?" kwm kwg":many?" kwm":""}"${cel}><span>${x.st==="done"||x.award?"WINNER":"LEADING"}</span>${many?`<div class="kwl">${w.map(([d,n])=>`<div class="kwr">${d?`<i>${esc(d)}</i>`:""}${nm(n)}</div>`).join("")}</div>`:w.map(([d,n])=>(d?`<i>${esc(d)}</i>`:"")+nm(n)).join("")}</div>`:"";
 }
 const isMar=e=>e.c===3&&/^marathon$/i.test(e.n.trim());
 /* Imperium Royale holds the whole-festival entries: Batch Money Collection, the Supergame, then the other UTSAV’26 events (Banner Reveal…).
    The Marathon is a Simhastra event and sits with the other sports */
 function secOf(id){
  const e=EK.byId[id];if(e)return e.c===4||e.c===6?"ir":e.c===2?"s"+e.s:"c"+e.c;
  const x=X(id);if(!x)return"other";
  if(x.award){if(x.cat===2){const i=CATS[2].sec.findIndex(s=>(x.name||"").startsWith(s.n));return i<0?"other":"s"+i}return CATS[x.cat]&&x.cat!==4?"c"+x.cat:"other"}
  const g=EK.xgrp(id,x);return g==="bmc"?"ir":g==="cheer"?"cheer":g==="ace"?"ace":g==="deck"?"deck":g==="sur"?"sur":g==="mis"?"mis":"other";
 }
 const irRank=id=>{const e=EK.byId[id],x=X(id);if(e)return/^supergame/i.test(e.n)?3:5;const n=x&&x.name||"";return/elysium/i.test(n)?0:/ekagra/i.test(n)?1:2};
 const shownE=id=>{const x=D.ev[id];return meta(id)&&(x.st!=="up"||x.rows.some(r=>r.has)||x.lines.length||x.adj.length)};
 function evCard(id){const e=meta(id),x=D.ev[id],o=openE.has(id);
  // inside its category a card needs no category line: awards drop the category from their name, Batch Money Collection shows no line
  const name=x.award?e.name.replace(/^[^·]*·\s*/,""):e.name,sub=x.award?"Overall award":e.name.startsWith(e.cat)||EK.byId[id]&&isMar(EK.byId[id])?"":[e.c===4?"":e.cat,dspan(e)].filter(Boolean).join(" · ");
  return `<div class="kc${o?" o":""}" id="k-${id}"><button class="kch" data-e="${id}" aria-expanded="${o}">${th(e.c)}<div><h3>${esc(name)}</h3>${sub?`<p>${esc(sub)}</p>`:""}</div>${x.award?"":chip(x)}<b class="kar" aria-hidden="true">▾</b></button>${winLine(x,id)}${o?pointsOnly(x,id)+(x.st==="done"||x.award?`<div class="kmf">${shareBtn(id)}</div>`:""):""}</div>`}
 /* Cheering, Ace of the Day and The Royal Deck: just the team, the points and the day they were given, newest first */
 /* a surprise event's own name; "" for the ones first saved by day ("Surprise Event (25 Dec)"), which show as "Surprise Event" with their date */
 const surName=id=>{const n=(X(id)&&X(id).name||"").trim();return n&&!/^surprise event\s*(\(\s*\d{1,2}\s+[a-z]{3,9}\.?\s*\))?$/i.test(n)?n:""};   // only the plain day names ("Surprise Event", "Surprise Event (25 Dec)") are not repeated: "Surprise Event (E-Sports)" shows
 /* The Royal Deck: each entry's own name ("" for the plain day name "The Royal Deck (27 Dec)") */
 /* Misconduct: each entry's own heading ("" for a plain "Misconduct") */
 const isMisE=id=>/^x/.test(id)&&EK.xgrp(id,X(id))==="mis";   // a misconduct entry: seen only in the teams' breakdowns
 const misName=id=>{const n=(X(id)&&X(id).name||"").trim();return n&&!/^misconduct\s*(\(\s*\d{1,2}\s+[a-z]{3,9}\.?\s*\))?$/i.test(n)?n:""};
 const deckName=id=>{const n=(X(id)&&X(id).name||"").trim();return n&&!/^the royal deck\s*(\(\s*\d{1,2}\s+[a-z]{3,9}\.?\s*\))?$/i.test(n)?n:""};
 /* STANDINGS · Events › Surprise Event: one block per surprise event, newest first: its name and date, then each batch's points */
 function surTable(ids,deck){   // deck: The Royal Deck (true) or Misconduct ("mis"), the same, each entry under its own name
  const at=id=>/^xsurn/.test(id)?parseInt(id.slice(5),36)||0:/^xdeckn/.test(id)?parseInt(id.slice(6),36)||0:/^xmisn/.test(id)?parseInt(id.slice(5),36)||0:0;
  const l=ids.map(id=>{const x=D.ev[id],t=Object.assign({},x.tp);x.adj.forEach(a=>t[a.n]=(t[a.n]||0)+a.pts);
   return{id,d:meta(id).d,nm:deck==="mis"?misName(id)||"Misconduct":deck?deckName(id)||"The Royal Deck":surName(id)||"Surprise Event",r:Object.keys(t).filter(n=>t[n]).map(n=>({n,p:t[n]})).sort((a,b)=>b.p-a.p)}}).filter(g=>g.r.length);
  if(!l.length)return none(deck==="mis"?"No misconduct entries yet.":deck?"No Royal Deck points yet.":"No Surprise Event points yet.");
  l.sort((a,b)=>(b.d||"").localeCompare(a.d||"")||at(b.id)-at(a.id));
  return l.map(g=>`<div class="kct ksv"><div class="kcr ksh"><b>${esc(g.nm)}</b>${g.d?`<span class="kcd">${f(dt(g.d),{day:"numeric",month:"short"}).toUpperCase()}</span>`:""}</div>`+
   g.r.map(r=>`<div class="kcr">${logo(r.n,"sm")}<b>${esc(r.n)}</b><strong>${sgn(r.p)}</strong></div>`).join("")+`</div>`).join("");
 }
 function cheerTable(ids,empty){
  const rows=[];ids.forEach(id=>{const x=D.ev[id],d=meta(id).d,t=Object.assign({},x.tp);x.adj.forEach(a=>t[a.n]=(t[a.n]||0)+a.pts);
   Object.keys(t).forEach(n=>{if(t[n])rows.push({d,n,p:t[n]})})});
  if(!rows.length)return none(empty||"No cheering points yet.");
  rows.sort((a,b)=>(b.d||"").localeCompare(a.d||"")||b.p-a.p);
  return `<div class="kct"><div class="kcr kchd"><span class="kcd">DATE</span><span>TEAM</span><span>POINTS</span></div>`+
   rows.map(r=>`<div class="kcr"><span class="kcd">${r.d?f(dt(r.d),{day:"numeric",month:"short"}).toUpperCase():"–"}</span>${logo(r.n,"sm")}<b>${esc(r.n)}</b><strong>${sgn(r.p)}</strong></div>`).join("")+`</div>`;
 }
 /* STANDINGS · Events: Cheering and Surprise Event as sections on top, then the other categories as cards, three to a row;
    tapping a card opens its results in a panel under its row (one at a time), pointing at the card */
 const GRID=[["cheer","Cheering","a8",""],["ace","Ace of the Day","a7",""],["sur","Surprise Event","a9",""],["ir",CATS[6].n,"a4",""],["c3",CATS[3].n,"a3",""],["c0",CATS[0].n,"a0",""],["s2",CATS[2].sec[2].n,"a2",""],["s0",CATS[2].sec[0].n,"a2",""],["s1",CATS[2].sec[1].n,"a2",""],["c5",CATS[5].n,"a5",""],["c1",CATS[1].n,"a1",""],["deck","The Royal Deck","a10",""]];   // The Royal Deck completes the last row
 function eventsView(){
  const by={},w={live:0,done:1,up:2};Object.keys(D.ev||{}).filter(shownE).forEach(id=>{const k=secOf(id);(by[k]=by[k]||[]).push(id)});
  const list=k=>(by[k]||[]).sort(k==="ir"?(a,b)=>irRank(a)-irRank(b)||chrono(a,b):(a,b)=>w[D.ev[a].st]-w[D.ev[b].st]||chrono(b,a));
  const subOf=(k,l)=>{const lv=l.filter(id=>D.ev[id].st==="live").length;return !l.length?(k==="cheer"?"No cheering points yet":k==="ace"?"No Ace of the Day points yet":k==="deck"?"No Royal Deck points yet":k==="sur"?"No Surprise Event points yet":"No results yet"):k==="cheer"?l.length+" day"+(l.length===1?"":"s")+" of cheering":k==="sur"?l.length+" surprise event"+(l.length===1?"":"s"):k==="deck"||k==="mis"?l.length+(l.length===1?" entry":" entries"):k==="ace"?l.length+" day"+(l.length===1?"":"s"):l.length+" result"+(l.length===1?"":"s")+(lv?` · ${lv} live`:"")};
  const body=(k,l)=>k==="cheer"?cheerTable(l):k==="ace"?cheerTable(l,"No Ace of the Day points yet."):k==="deck"?surTable(l,true):k==="mis"?surTable(l,"mis"):k==="sur"?surTable(l):l.length?l.map(evCard).join(""):none("No results yet.");
  const sec=([k,n,c])=>{const l=list(k),o=openK===k,lv=l.filter(id=>D.ev[id].st==="live").length;
   return `<div class="kg${o?" o":""}${k==="cheer"||k==="sur"?" hl":""}" id="kg-${k}"><button class="kgh" data-k="${k}" aria-expanded="${o}">${c<0?`<div class="th ${k==="sur"?"asur":"ach"}"></div>`:th(c)}<div><h3>${esc(n).toUpperCase()}</h3><p>${subOf(k,l)}</p></div>${lv?'<i class="kl">LIVE</i>':""}<b class="kar" aria-hidden="true">▾</b></button>`+
    (o?`<div class="kgb">${body(k,l)}</div>`:"")+`</div>`};
  let cards="";
  for(let r=0;r<GRID.length;r+=3){const row=GRID.slice(r,r+3);
   cards+=row.map(([k,n,art,tag])=>{const l=list(k),o=openK===k,lv=l.filter(id=>D.ev[id].st==="live").length;
    return `<button class="cd ${art} kcc" id="kc-${k}" data-k="${k}" aria-expanded="${o}" aria-controls="kp-${k}">${lv?'<b class="kl">LIVE</b>':""}<i><h3>${esc(n).toUpperCase()}</h3>${tag?`<p>${tag}</p>`:""}</i></button>`}).join("");
   const at=row.findIndex(([k])=>k===openK);
   if(at>=0){const [k,n]=row[at],l=list(k);cards+=`<div class="kcp p${at}" id="kp-${k}" role="region" aria-label="${esc(n)}"><div class="kcpt"><h3>${esc(n).toUpperCase()}</h3><p>${subOf(k,l)}</p></div>${body(k,l)}</div>`}
  }
  return `<div class="kcg">${cards}</div>`+(by.other?sec(["other","Other points",4]):"")+
   `<p class="hn">Tap a category to see its results, newest first.</p>`;
 }
 function renderStandings(){
  const el=$("#sgv");if(!el)return;
  document.querySelectorAll("#sgt button").forEach(b=>b.classList.toggle("a",b.dataset.m===mode));
  if(status!=="ok")return void(el.innerHTML=status==="loading"?skel(mode==="teams"?7:4,"Loading standings",mode==="teams"):none("Standings will appear here once the first results are in."));
  el.innerHTML=mode==="teams"?teamsView():eventsView();fitWins(el);celScan(el);
 }
 /* the men and women winners share one line, never wrapping: it is drawn a step smaller until it fits (--kf, down to 0.7; the
    text and logos stop at a readable size, the gaps shrink most). Still too wide (a very narrow phone): the WINNER label goes
    (the FINAL tag says it); then, only if needed, the names are cut short with … */
 function fitWins(root){
  // all the lines shown together get the same size and the same label, so the cards look alike
  const over=el=>el.scrollWidth>el.clientWidth+1,L=[...(root||document).querySelectorAll(".kw.kwm:not(.kwg)")].filter(el=>el.offsetParent),set=(c,v)=>L.forEach(el=>el.style.setProperty("--kf",v)),cls=(c,on)=>L.forEach(el=>el.classList.toggle(c,on));
  if(!L.length)return;cls("kwn",false);cls("kwx",false);let s=1;set(0,"1");
  while(L.some(over)&&s>.7){s=Math.round((s-.03)*100)/100;set(0,String(s))}
  if(L.some(over))cls("kwn",true);L.forEach(el=>el.classList.toggle("kwx",over(el)));
 }
 {let rt=0;addEventListener("resize",()=>{clearTimeout(rt);rt=setTimeout(()=>{fitWins($("#sgv"));fitWins($("#lv"))},120)});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{fitWins($("#sgv"));fitWins($("#lv"))});}   // the names' font changes their width

 /* ---------- loading: outlines of what is coming, shimmering, until the scores arrive ---------- */
 const skel=(n,lab,tm)=>`<div class="skl" role="status" aria-label="${lab}…">${Array.from({length:n},(_,i)=>`<div class="skr${tm?" skt":""}"><i class="skc"></i><div class="skx"><b style="width:${[62,48,70,55,66,44,58][i%7]}%"></b>${tm?"":`<b class="s2" style="width:${[38,52,30,44][i%4]}%"></b>`}</div>${tm?`<b class="skn"></b>`:""}</div>`).join("")}</div>`;

 /* ---------- share as story: a 1080 × 1920 picture of a result or of the standings (story.js), shown with Share / Download ---------- */
 const SHI=`<svg class="kshi" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M7.5 7.5 12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>`;
 const shareBtn=id=>typeof STORY!=="undefined"?`<button class="kmo kshr" data-shr="${esc(id)}">${SHI}SHARE RESULT</button>`:"";
 const SYM={a0:"kalakrithi-heart",a1:"alankara-diamond",a2:"literature-quadra",a3:"simhastra-club",a4:"spade-main",a5:"alterverse-jack",ach:"cheering-card",aace:"ace-card",adeck:"royal-deck-card",asur:"surprise-card"};
 const artSrc=id=>{const k=artOf(id);return SYM[k]?"assets/img/symbols/symbol-"+SYM[k]+".webp":""};
 const dtxt=d=>d?f(dt(d),{day:"numeric",month:"short",year:"numeric"}):"";
 function evSpec(id){
  const e=meta(id),x=D.ev[id],w=winners(x,id),pos=positions(x,id),t=Object.assign({},x.tp),why={};
  (x.adj||[]).forEach(a=>{t[a.n]=Math.round(((t[a.n]||0)+a.pts)*100)/100;(why[a.n]=why[a.n]||[]).push(a.note||"Adjustment")});
  x.lines.forEach(l=>{if(l.kind!=="place"&&l.kind!=="direct")(why[l.n]=why[l.n]||[]).push(l.label)});
  const names=withHidden(Object.keys(t).filter(n=>t[n]).sort((a,b)=>t[b]-t[a]),x,pos),H=enig()&&D.hidden;   // the Enigma team: its placing, no points
  const ord=p=>(/^\d+\w+/.exec(p||"")||[""])[0].toUpperCase(),dv=(pos[names[0]]||[]).some(p=>/\(/.test(p))||names.some(n=>(pos[n]||[]).length>1);   // with men and women, the divisions go on the line under the name
  const rows=names.map(n=>({tag:ord((pos[n]||[])[0]),n,sub:[...(dv?pos[n]||[]:[]),...(why[n]||[])].join(" · "),right:n===H?"HIDDEN":sgn(t[n])}));
  const name=x.award?e.name.replace(/^[^·]*·\s*/,""):e.name;
  return{label:x.award?"OVERALL AWARD":x.st==="done"?"FINAL RESULT":"RESULTS SO FAR",title:name,sub:[x.award?e.cat.replace(/ · Overall awards$/,""):e.c===4?"":e.cat,EK.byId[id]?dspan(e):e.d?dtxt(e.d):""].filter(Boolean).join(" · "),art:artSrc(id),
   lead:w.length&&w.length<=3&&!w.some(([,n])=>!n)?{label:w.length>1?"WINNERS":"WINNER",items:w.map(([d,n])=>({tag:d||"",n}))}:null,rows,file:"EKAGRA "+name+" result"};   // more than 3 winners (indoor categories): the list says who won what
 }
 function stdSpec(){
  const l=table(),top=l[0],now=new Date();
  return{label:"STANDINGS",title:"The race for UTSAV’26",sub:"As of "+now.toLocaleDateString("en-IN",{day:"numeric",month:"short"})+" · "+now.toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"}).toUpperCase(),art:"",
   lead:top&&!top.h&&top.total>0?{label:"IN THE LEAD",items:[{tag:"",n:top.n}]}:null,rowsLabel:"OVERALL",
   rows:l.map(x=>x.h?{tag:"",n:"",sub:"Enigma: scorecard hidden",right:""}:{tag:String(x.rank),n:x.n,sub:[x.g?(x.g>0?"+":"")+fmt(x.g)+" today":"",x.mv?(x.mv>0?"▲ ":"▼ ")+Math.abs(x.mv)+(Math.abs(x.mv)>1?" places":" place"):""].filter(Boolean).join(" · "),right:fmt(x.total)}),
   file:"EKAGRA standings "+now.toLocaleDateString("en-IN",{day:"numeric",month:"short"})};
 }
 let shr=null;
 async function makeStory(k,btn){
  if(!D||btn.classList.contains("busy"))return;btn.classList.add("busy");const was=btn.innerHTML;btn.innerHTML=SHI+"MAKING THE PICTURE…";
  try{const s=k==="std"?stdSpec():evSpec(k),blob=await STORY.make(s),name=s.file.replace(/[^\w\s-]+/g,"").replace(/\s+/g," ").trim()+".jpg";
   if(shr)URL.revokeObjectURL(shr.url);const file=typeof File==="function"?new File([blob],name,{type:"image/jpeg"}):null;
   shr={url:URL.createObjectURL(blob),file,name,title:s.title,can:!!(file&&navigator.canShare&&navigator.canShare({files:[file]}))};
   st=[shareSheet];paint()}
  catch(e){st=[()=>`<div class="sh-h"><h2>SHARE</h2><button class="x" data-a="cl" aria-label="Close">×</button></div>`+none("The picture could not be made on this device. Try again, or take a screenshot.")];paint()}
  finally{btn.classList.remove("busy");btn.innerHTML=was}
 }
 const shareSheet=()=>`<div class="sh-h"><h2>SHARE</h2><button class="x" data-a="cl" aria-label="Close">×</button></div>
  <div class="shp"><img class="shim" src="${shr.url}" alt="Story picture: ${esc(shr.title)}"></div>
  ${shr.can?`<button class="op shgo" data-shgo>SHARE<span>↗</span></button>`:""}<a class="op" href="${shr.url}" download="${esc(shr.name)}">DOWNLOAD<span>↓</span></a>
  <p class="hn">${shr.can?"Post it to your Instagram story, or send it on WhatsApp.":"Download it, then post it to your Instagram story."}</p>`;

 /* ---------- the winner reveal: the crown drops onto the winner's logo and confetti bursts in its colours, once per phone ---------- */
 const CELK="ek-cel",RMQ=matchMedia("(prefers-reduced-motion: reduce)");
 const celAll=()=>{try{return JSON.parse(localStorage.getItem(CELK)||"[]")||[]}catch(e){return[]}};
 const celSeen=k=>celAll().includes(k);
 const celMark=k=>{try{localStorage.setItem(CELK,JSON.stringify([...celAll().filter(x=>x!==k),k].slice(-80)))}catch(e){}};
 const celQ=[];let celBusy=false,celN=0;const celObs=typeof IntersectionObserver==="function"?new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){celObs.unobserve(en.target);celQ.push(en.target);celRun()}}),{threshold:.7}):null;
 function celScan(root){if(!celObs)return;(root||document).querySelectorAll(".kw[data-cel]").forEach(el=>{if(!celSeen(el.dataset.cel))celObs.observe(el)})}
 function celRun(){
  if(celBusy)return;const el=celQ.shift();if(!el)return;const k=el.dataset.cel;
  if(!el.isConnected||!el.offsetParent||celSeen(k)){celRun();return}   // drawn again since (every update redraws): the new one is watched instead
  celMark(k);el.removeAttribute("data-cel");if(RMQ.matches||celN>=2){el.classList.add("kwcel");return celRun()}   // less motion, or two shown already: just the gold sweep
  celBusy=true;celN++;el.classList.add("kwcel");
  const L=[...el.querySelectorAll(".tl")],ov=document.createElement("div");ov.className="celo";ov.setAttribute("aria-hidden","true");document.body.appendChild(ov);
  L.forEach((lg,i)=>{const r=lg.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,name=(el.querySelectorAll(".tl+b")[i]||{}).textContent||"";
   const tm=TEAMS.find(t=>t.n===name||t.sh===name),rc=tm&&tm.rc?tm.rc:"224,184,114",cols=[`rgb(${rc})`,"#e0b872","#fff1c4",`rgb(${rc})`,"#c0182a"];
   const cw=Math.max(34,r.width*1.45),cr=document.createElement("div");cr.className="celc";cr.style.cssText=`left:${cx-cw/2}px;top:${r.top-cw*.62}px;width:${cw}px;height:${cw*30/48}px;animation-delay:${i*.18}s`;cr.innerHTML=CROWN.replace('class="fcr"','class="celcr"').replace(/fcr([gc])/g,"cel$1"+i);ov.appendChild(cr);
   for(let j=0;j<26;j++){const p=document.createElement("i"),a=-Math.PI/2+(Math.random()-.5)*Math.PI*1.25,d=50+Math.random()*90,dx=Math.cos(a)*d,dy=Math.sin(a)*d;
    p.className="celp"+(j%3?"":" r");p.style.cssText=`left:${cx}px;top:${cy}px;background:${cols[j%cols.length]}`;ov.appendChild(p);
    p.animate([{transform:"translate(-50%,-50%) scale(.6) rotate(0)",opacity:1},{transform:`translate(calc(-50% + ${dx*.7}px),calc(-50% + ${dy}px)) rotate(${Math.random()*360}deg)`,opacity:1,offset:.5},{transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy+70+Math.random()*50}px)) rotate(${Math.random()*720}deg)`,opacity:0}],{duration:1300+Math.random()*600,delay:180+i*180,easing:"cubic-bezier(.15,.7,.35,1)",fill:"both"})}});
  setTimeout(()=>{ov.remove();celBusy=false;setTimeout(celRun,500)},2600);
 }

 /* ---------- LOTS › JACKPOTS › Won so far: every jackpot won, from the results (the jackpot lines of each event), newest first,
    with a tally per batch. Own jackpot +50 (Double Dhamaka +100); a losing batch's jackpot goes to the winner (+50). ---------- */
 function renderJackpots(){
  const el=$("#jpw");if(!el)return;if(status!=="ok"){el.innerHTML=status==="loading"?skel(3,"Loading jackpots"):none("The jackpots won will show here.");return}
  const L=[];Object.keys(D.ev||{}).forEach(id=>{const x=D.ev[id];if(!meta(id))return;(x.lines||[]).forEach(l=>{if(l.kind!=="jackpot")return;
   const m=/^Jackpot(?: \((Double Dhamaka)\))?(?: from (.+?))?(?: · (.+))?$/.exec(l.label||"")||[];
   L.push({id,n:l.n,pts:l.pts,h:!!l.h,dd:!!m[1],from:m[2]||"",d:m[3]||"",at:x.dn||0})})});
  L.sort((a,b)=>b.at-a.at||chrono(b.id,a.id));
  const n=$("#jpwn");if(n)n.textContent=L.length?String(L.length):"";
  if(!L.length){el.innerHTML=none("No jackpot won yet. They show here as soon as an event with a jackpot is completed.");return}
  /* the batches two to a row, as their banners (as EACH BATCH'S PICKS): Gregorians, Centaurians, Zephyrians, Kyros, Valerians, SOS, Azcardians.
     Tapped (app.js opens one at a time), a batch shows how many jackpots it won, their points, and each one: the event, its category and date,
     and own / from … / Double Dhamaka */
  const G={};L.forEach(j=>{const k=j.n||"";(G[k]=G[k]||{n:k,l:[],p:0,h:0}).l.push(j);if(j.h)G[k].h=1;else G[k].p+=j.pts});   // the Enigma team's jackpots: by name, no points
  const shortN=s=>s.split(", ").map(n=>n==="Super Giants of Saveetha"?"SOS":n).join(", ");
  const evN=id=>{const e=EK.byId[id];return(e&&EK.en(e)||nmOf(id)).replace(/\s*\(M\/W\)$/,"")};   // a Tamil event by its English name, to keep the line short
  const sc=TEAMS.filter(t=>!t.with).map(t=>t.n),order=(typeof JPROWS!=="undefined"?JPROWS.flat():[]).filter(n=>sc.includes(n));sc.forEach(n=>{if(!order.includes(n))order.push(n)});   // the batches that score (the Invincibles count under SOS)
  const T=order.map(n=>TEAMS.find(t=>t.n===n)).filter(Boolean),bn=m=>typeof jpBn==="function"?jpBn(m):`<span class="jbn jbx">${esc(m.n.toUpperCase())}</span>`;
  const list=n=>{const g=G[n];if(!g)return`<p class="jwz">No jackpot won yet.</p>`;
   return `<div class="jgs"><b>${g.l.length} jackpot${g.l.length>1?"s":""} won</b><em>${g.h?lockI:"+"+fmt(g.p)}</em></div>`+g.l.map(j=>{const e=meta(j.id),dd=e.d?f(dt(e.d),{day:"numeric",month:"short"}):"";
    return `<button class="jgi" data-evd="${esc(j.id)}"><span><b>${esc(evN(j.id))}</b><small>${esc([j.d,dd].filter(Boolean).join(" · "))}</small></span><i class="${j.dd?"dd":j.from?"fr":""}">${j.dd?"Double Dhamaka":j.from?"from "+esc(shortN(j.from)):"own"}</i></button>`}).join("")};
  const ob=el.querySelector(".jth[aria-expanded=true]"),openId=ob?ob.getAttribute("aria-controls"):"";   // a refresh keeps the open batch open
  let h="";for(let r=0;r<T.length;r+=2){const pr=T.slice(r,r+2),one=pr.length===1;
   h+=pr.map((m,k)=>`<button class="jth${one?" one":""}" aria-expanded="false" aria-controls="jw${r+k}" aria-label="${esc(m.n)}: jackpots won">${bn(m)}</button>`).join("")+
    pr.map((m,k)=>`<div class="jtp${k?" r":""}${one?" c":""}" id="jw${r+k}" hidden>${list(m.n)}</div>`).join("")}
  el.innerHTML=`<p class="jhn">Tap a batch to see the jackpots it won</p><div class="jg">${h}</div>`;
  if(openId){const b=el.querySelector(`[aria-controls="${openId}"]`),p=document.getElementById(openId);if(b&&p){b.setAttribute("aria-expanded","true");p.hidden=false}}
 }

 /* ---------- notice board (top of the schedule page): the 5 newest notices from the scoring site ---------- */
 function when(t){const d=new Date(t),k=d.toLocaleDateString("en-CA"),now=new Date(),td=now.toLocaleDateString("en-CA"),yd=new Date(now.getTime()-864e5).toLocaleDateString("en-CA");
  return(k===td?"Today":k===yd?"Yesterday":d.toLocaleDateString("en-IN",{day:"numeric",month:"short"}))+" · "+d.toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"}).toUpperCase()}
 function renderNotes(){
  const el=$("#nb");if(!el)return;const l=status==="ok"&&D&&Array.isArray(D.notes)?D.notes:[],td=new Date().toLocaleDateString("en-CA");
  const fresh=l.some(n=>new Date(n.at).toLocaleDateString("en-CA")===td);
  el.hidden=!l.length;if(!l.length)return void(el.innerHTML="");   // nothing to say: no board at all (it comes back with the first notice)
  el.innerHTML=`<div class="nbh"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3.5h6l-1 5.5 3.5 3v2h-11v-2L10 9zM12 14v6.5"/></svg><h2>NOTICE BOARD</h2>${fresh?'<i class="nbd" title="New today"></i>':""}</div>`+
   (l.length?`<ul>${l.map(n=>`<li${n.imp?' class="imp"':""}><small>${n.imp?"<b>Important</b> · ":""}${esc(when(n.at))}</small><p>${esc(n.text)}</p></li>`).join("")}</ul>`:
    "");
 }

 /* ---------- event card (from a schedule row) ---------- */
 /* event card (schedule rows; brief = date, time, venue only). The festival-wide category (UTSAV'26) gets no category line.
    The full card has no status or results lines: FULL SCORES opens the event's points in the standings */
 function evc(id,brief){
  const e=EK.byId[id],x=X(id);if(!e)return head(4,"Event");
  const kc=e.c===4?"":`<p class="kcat">${esc(EK.cat(e))}</p>`;
  if(brief)return head(e.c,esc(nmOf(id)))+`<div class="kbr">${kc}`+
   `<div class="lt"><b>${e.c===5?"Submission date":e.rd?"Starts":"Date"}</b><span>${f(dt(e.d),{weekday:"long",day:"numeric",month:"long"})}</span></div>`+
   (e.rd?`<div class="lt"><b>Results</b><span>${f(dt(e.rd),{weekday:"long",day:"numeric",month:"long"})}</span></div>`:`<div class="lt"><b>Time</b><span>${esc(tmOf(e,x)||"To be announced")}</span></div>`)+
   `<div class="lt"><b>Venue</b><span>${esc(vnOf(e,x)||(e.c===5?"Online":"To be announced"))}</span></div></div>`;
  let h=head(e.c,esc(nmOf(id))).replace('class="sh-h"','class="sh-h kevh"')+`<div class="kev">${kc}`+
   `<div class="lt"><b>${e.c===5?"Submission date":e.rd?"Starts":"Date"}</b><span>${f(dt(e.d),{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</span></div>`+
   (e.rd?`<div class="lt"><b>Results</b><span>${f(dt(e.rd),{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</span></div>`:`<div class="lt"><b>Time</b><span>${esc(tmOf(e,x)||"To be announced")}</span></div>`)+
   `<div class="lt"><b>Venue</b><span>${esc(vnOf(e,x)||(e.c===5?"Online":"To be announced"))}</span></div>`;
  const sb=EK.subs(e.n);
  if(sb)h+=sb.map(g=>`<div class="sub">${esc((g.g||"Events").toUpperCase())}</div>`+g.l.map(s=>{const q=x&&x.race?x.res.filter(p=>p.d===s.k).sort((a,b)=>a.p-b.p):null;   // Swimming: each race's own placings
   const r=q?q.map(p=>({n:p.n,h:p.h&&!p.n})):x&&x.sub&&(x.sub[s.k]||s.o&&x.sub[s.o]),t=r&&r.some(p=>p.n||p.h)?r.map((p,i)=>p.n||p.h?EK.ord(q?q[i].p:i+1)+" "+(p.h?"Hidden":p.n):"").filter(Boolean).join(" · "):"";
   return `<div class="ksr"><b>${esc(s.k)}</b>${t?`<small>${esc(t)}</small>`:""}</div>`}).join("")).join("");
  const ms=MT().filter(m=>m.ev===id),nl=ms.filter(m=>m.st==="live").length;   // the matches themselves are on the LIVE tab
  if(ms.length)h+=`<div class="sub">MATCHES</div><button class="op kgo" data-golive="${id}"><span class="kgt">VIEW ${ms.length} MATCH${ms.length===1?"":"ES"} ON LIVE${nl?`<i class="kl">${nl} LIVE</i>`:""}</span><span>›</span></button>`;
  if(x&&(x.res.length||x.lines.length||x.adj.length||x.rows.some(r=>r.has)))h+=`<button class="op" data-go="${id}">FULL SCORES<span>›</span></button>`;
  return h+`</div>`;
 }
 const openEv=(id,brief)=>{evcFn=()=>evc(id,brief);st=[evcFn];paint()};
 function goTab(v){const b=document.querySelector(`nav button[data-v="${v}"]`);if(b)b.click()}

 /* LIVE days (switched on in the scoring site): one section for a whole day of Akshara, Kalakrithi or Alankara, or for Indoor events,
    Athletics or Esports. Opened, it lists that day's events with their times (no LIVE tag on each); tapping one shows its details */
 /* A day shows while it is switched on, and also once one of its events is live or completed today (until the day ends): its
    completed events stay inside it (name and winner; tapped, the top three) instead of as separate cards. Events with matches
    (their live scores) keep their own section. */
 const doneTd=id=>{const x=X(id);return!!(x&&x.st==="done"&&!x.nolv&&x.dn&&EK.ist(x.dn)===EK.ist(Date.now()))};
 const inDay=id=>!MT().some(m=>m.ev===id);
 const onDays=()=>D?EK.days.filter(x=>EK.dayOn(D.ld,x.k)):[];
 const liveDays=()=>D?EK.days.filter(x=>EK.dayOn(D.ld,x.k)||x.ids.some(id=>inDay(id)&&(doneTd(id)||X(id)&&X(id).st==="live"))):[];
 const inShownDay=()=>new Set(liveDays().flatMap(x=>x.ids.filter(inDay)));
 const openDR=new Set();   // completed events opened inside a day (their top three)
 function dayWin(x,id){if(x.race)return/^athletics/i.test((EK.byId[id]||{}).n||"")?"Results by event":"Results by race";const w=winners(x,id).filter(([,n])=>n);return w.length?(w.length>1?"Winners · ":"Winner · ")+w.map(([,n])=>shn(n)).join(", "):"Completed"}
 function dayPod(x,id){
  if(x.race){const a=x.lines.filter(l=>l.kind==="award");return raceBox(x,id)+(a.length?`<div class="kdh">SPECIAL AWARDS</div>`+podRows(a.map(l=>({n:l.n,t:l.label,pts:l.h?undefined:l.pts,h:l.h}))):"")}   // swimming, athletics: pick an event; then the special awards
  if(x.res.length){const ds=[...new Set(x.res.map(r=>r.d))];return ds.map(d=>(d&&ds.length>1?`<div class="kdh">${esc((x.race?raceS(d):d).toUpperCase())}</div>`:"")+podRows(x.res.filter(r=>r.d===d).sort((a,b)=>a.p-b.p))).join("")}
  const w=winners(x,id).filter(([,n])=>n);if(w.length)return podRows(w.map(([d,n])=>({n,t:d})));
  const t=Object.keys(x.tp).filter(n=>x.tp[n]).sort((a,b)=>x.tp[b]-x.tp[a]).slice(0,3);   // points only: the three with the most
  return t.length?podRows(t.map((n,i)=>({p:i+1,n,pts:x.tp[n]}))):`<p class="krn">No points from this event.</p>`;
 }
 const dayKey=()=>onDays().map(x=>x.k).join();
 const dayStart=x=>Math.min(...x.ids.map(id=>start(EK.byId[id],X(id))));
 function daySec(x){
  const k="d:"+x.k,o=openL.has(k),dv=D&&D.ldv&&D.ldv[x.k]||{};
  const tm=id=>dv.time?(X(id)&&X(id).time)||"":tmOf(EK.byId[id],X(id));   // the day's own time is on top, so a row shows only an event's different one
  const stOf=id=>X(id)&&X(id).st||"";
  const row=id=>{const s=stOf(id);
   if((s==="done"||s==="live"&&X(id).race&&X(id).res.length)&&inDay(id)){const op=openDR.has(id),y=X(id);   // completed (or athletics with results so far): its name and winner; tapped, the top three
    return `<div class="kdr${op?" o":""}"><button class="kdi kdd" data-dr="${id}" aria-expanded="${op}"><span>${esc(nmOf(id))}<em>${esc(dayWin(y,id))}</em></span><i aria-hidden="true">▾</i></button>`+
     (op?`<div class="kdp">${dayPod(y,id)}<div class="kmf">${shareBtn(id)}<button class="kmo" data-evd="${id}">EVENT DETAILS<span>›</span></button></div></div>`:"")+`</div>`}
   return `<button class="kdi" data-evd="${id}"><span>${esc(nmOf(id))}</span>${s==="live"?`<b class="kl">LIVE</b>`:tm(id)?`<small>${esc(tm(id))}</small>`:""}<i aria-hidden="true">›</i></button>`};
  const ath=x.k==="athletics"&&stOf(x.ids[0])!=="done"&&!(X(x.ids[0])&&X(x.ids[0]).res.length)&&typeof SUB!=="undefined"&&SUB[EK.byId[x.ids[0]].n];   // the list of its events until the first results
  const body=ath?ath.map(([h,l])=>(h?`<div class="kdh">${esc(h.toUpperCase())}</div>`:"")+l.map(v=>`<div class="kdi kds"><span>${esc(v)}</span></div>`).join("")).join("")+`<div class="kmf"><button class="kmo" data-evd="${x.ids[0]}">EVENT DETAILS<span>›</span></button></div>`
   :x.ids.map(row).join("");
  const nd=x.ids.filter(id=>stOf(id)==="done").length,on=EK.dayOn(D.ld,x.k)||x.ids.some(id=>stOf(id)==="live");
  const sub=[f(dt(x.d),{weekday:"short",day:"numeric",month:"short"}),ath?"Track and field events":x.ids.length+" event"+(x.ids.length===1?"":"s"),nd?nd+" completed":""].filter(Boolean).join(" · ");
  const tv=pcs([{t:dv.time||""},{t:dv.venue||"",w:1}]);   // the day's time · venue (Live days on the scoring site)
  return `<div class="klv kdv${o?" o":""}"><button class="klh" data-lv="${k}" aria-expanded="${o}">${th(x.c)}<div><h3>${esc(x.n+(x.day?" · "+x.day:""))}</h3><p>${esc(sub)}</p>${tv?`<p class="kwv">${tv}</p>`:""}</div>${on?`<i class="kl">LIVE</i>`:`<i class="kd kdone">COMPLETED</i>`}<b class="kar" aria-hidden="true">▾</b></button>`+
   (o?`<div class="klb kdb">${body}</div>`:"")+`</div>`;
 }
 /* ---------- KNOCKOUT FIXTURES (bracket.js): LIVE › Fixtures ----------
    Every fixture the scoring site switched on for the website, worked out from the matches each time new data arrives (every 10 s).
    Rounds run left to right (sideways on a phone; the round buttons jump), winners move on in gold, the eliminated are struck through,
    a match opens its details. A team that has just moved on glows once. */
 let lvv="matches",fxSel="",fxHL="",fxOpenK="",fxBack=null,fxShown="",fxBarH="";const fxPrev={};   // fxShown: the fixture drawn last (its sideways scroll is kept on refresh)
 const KT=()=>D&&Array.isArray(D.kt)?D.kt.filter(t=>t&&t.id&&Array.isArray(t.slots)&&t.slots.length>=2&&EKM.SPORTS[t.sp]&&EK.byId[t.ev]):[];
 const fxList=()=>KT().sort((a,b)=>EK.byId[a.ev].o-EK.byId[b.ev].o||(a.div||"").localeCompare(b.div||""));
 const fxName=t=>EKM.SPORTS[t.sp].n+(t.div?" · "+t.div:"");
 const fxEv=ev=>{const e=EK.byId[ev];return e?EK.nice(e.n).replace(/\s*\((M\/W|W\/M|B\/G|G\/B)\)\s*$/i,""):"Event"};   // "Basketball (M/W)" -> "Basketball": Men and Women are the buttons beside it
 const FXS={bye:"BYE",wait:"TBD",up:"UPCOMING",ready:"READY",live:"LIVE",tie:"TIE",done:"FINAL"};
 const flogo=(n,c)=>`<i class="tl ${TI[n]!==undefined?TEAMS[TI[n]].c:"kx"} ${c||"fl"}" aria-hidden="true"></i>`;
 const cupI=`<svg class="fcup" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v4a5 5 0 0 1-10 0V4z"/><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3"/><path d="M12 13v4M8.5 20h7M10 17h4v3h-4z"/></svg>`;
 const fxWhen=s=>s?[dshort(s.date),s.time].filter(Boolean).join(" · "):"";
 function paintSw(){document.querySelectorAll("#lvsw [data-lvv]").forEach(b=>{const on=b.dataset.lvv===lvv;b.classList.toggle("a",on);b.setAttribute("aria-pressed",String(on))})}
 /* the two sides' scores in bracket order (the match may list the teams the other way round) */
 function fxScores(g){const m=g.m;if(!m||m.st==="up")return[null,null];const i=EKM.info(m);if(!i.sides)return[null,null];const f=m.a!==g.A.t;return[i.sides[f?1:0].main,i.sides[f?0:1].main]}
 function fxRow(T,g,s,k,sc,adv){
  if(s.bye)return `<span class="fr fbye"><i class="fl fl0" aria-hidden="true"></i><em>BYE</em></span>`;
  if(!s.t)return `<span class="fr fwait"><i class="fl fl0" aria-hidden="true"></i><em>${esc(s.wait||"To be decided")}</em></span>`;
  const c=g.w===s.t?" win":g.l===s.t?" out":"";
  return `<span class="fr${c}${adv.has(g.k+k)?" adv":""}">${flogo(s.t)}<b>${esc(shn(s.t))}</b>${sc!=null?`<strong>${esc(sc)}</strong>`:""}</span>`;
 }
 function fxCard(T,g,adv){
  const [sa,sb]=fxScores(g),when=fxWhen(g.sch),who=s=>s.t||s.wait||"bye";
  const lab=[g.m&&g.m.name||g.name,g.no?"match "+g.no:"",who(g.A)+" versus "+who(g.B),FXS[g.st],sa!=null?sa+" to "+sb:"",g.w?g.w+" won, "+g.l+" eliminated":"",when].filter(Boolean).join(", ");
  return `<button class="fg ${g.st}${g.rn==="Final"?" fin":""}${fxHL===T.id+"|"+g.k?" hl":""}" data-fxg="${g.k}" id="fx-${T.id}-${g.k}" aria-label="${esc(lab)}"><span class="fgh"><b>${g.no?"MATCH "+g.no:""}</b><i class="fgs ${g.st}">${FXS[g.st]}</i></span>${fxRow(T,g,g.A,"A",sa,adv)}${fxRow(T,g,g.B,"B",sb,adv)}${when?`<span class="fgw">${esc(when)}</span>`:""}</button>`;
 }
 /* the champion's emblem: a gold crown resting on its logo, a laurel wreath round it, a few sparkles (all drawn here, no images) */
 const LAUREL=(()=>{const C=48,Y=40,R=37,f=v=>v.toFixed(1),pt=(d,r)=>[C+r*Math.cos(d*Math.PI/180),Y+r*Math.sin(d*Math.PI/180)];
  const[x1,y1]=pt(100,R),[x2,y2]=pt(222,R);let l=`<path class="fls" d="M${f(x1)} ${f(y1)}A${R} ${R} 0 0 1 ${f(x2)} ${f(y2)}"/>`;
  for(let i=0;i<7;i++){const d=106+i*18,s=1-i*.045;
   [[R+4.2,-32],[R-4.2,32]].forEach(([r,t])=>{const[x,y]=pt(d,r);l+=`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(5.6*s)}" ry="${f(2.2*s)}" transform="rotate(${f(d+90+t)} ${f(x)} ${f(y)})"/>`})}
  const[tx,ty]=pt(226,R+1);l+=`<ellipse cx="${f(tx)}" cy="${f(ty)}" rx="4.6" ry="1.9" transform="rotate(${f(226+90)} ${f(tx)} ${f(ty)})"/>`;   // the tip
  return `<svg class="flr" viewBox="0 0 96 80" aria-hidden="true"><g>${l}</g><g transform="matrix(-1 0 0 1 96 0)">${l}</g></svg>`})();
 const CROWN=`<svg class="fcr" viewBox="0 0 48 30" aria-hidden="true"><defs><linearGradient id="fcrg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1c4"/><stop offset=".45" stop-color="#e8c47c"/><stop offset="1" stop-color="#9c7130"/></linearGradient>
  <clipPath id="fcrc"><path d="M5 22 3 7l11 8.5L24 3.5 34 15.5 45 7l-2 15z"/><rect x="5" y="21.5" width="38" height="6.5" rx="1.2"/></clipPath></defs>
  <g fill="url(#fcrg)" stroke="#5c3e12" stroke-width=".8" stroke-linejoin="round"><path d="M5 22 3 7l11 8.5L24 3.5 34 15.5 45 7l-2 15z"/><rect x="5" y="21.5" width="38" height="6.5" rx="1.2"/><circle cx="3" cy="6.2" r="2.3"/><circle cx="24" cy="2.9" r="2.5"/><circle cx="45" cy="6.2" r="2.3"/></g>
  <g stroke="none"><ellipse cx="24" cy="24.75" rx="2.6" ry="2" fill="#c0182a"/><circle cx="14.5" cy="24.75" r="1.5" fill="#2f7d5b"/><circle cx="33.5" cy="24.75" r="1.5" fill="#2f7d5b"/><circle cx="24" cy="15" r="1.7" fill="#c0182a"/></g>
  <g clip-path="url(#fcrc)"><rect class="fcs" x="-8" y="0" width="7" height="30" fill="#fff" opacity=".42" transform="skewX(-20)"/></g></svg>`;
 const SPARK=c=>`<svg class="fsk ${c}" viewBox="0 0 10 10" aria-hidden="true"><path d="M5 0 6 4 10 5 6 6 5 10 4 6 0 5 4 4z"/></svg>`;
 const emblem=n=>`<div class="fcm">${LAUREL}${CROWN}${flogo(n,"fcl")}${SPARK("k1")}${SPARK("k2")}${SPARK("k3")}</div>`;
 function fxChamp(B){
  if(!B.champion)return `<div class="fch tbd">${cupI}<b>To be decided</b><small>Winner of the final</small></div>`;
  return `<div class="fch won">${emblem(B.champion)}<b>${esc(shn(B.champion))}</b><small>CHAMPION</small>${B.runnerUp?`<p>Runner-up · ${esc(shn(B.runnerUp))}</p>`:""}${B.thirdPlace?`<p>Third · ${esc(shn(B.thirdPlace))}</p>`:""}</div>`;
 }
 function renderFixtures(el){
  const L=fxList();
  if(!L.length)return void(el.innerHTML=none("No fixtures yet. Brackets appear here once the organisers publish them."));
  if(!L.some(t=>t.id===fxSel))fxSel=(L.find(t=>MT().some(m=>m.kt===t.id&&m.st==="live"))||L[0]).id;
  const T=L.find(t=>t.id===fxSel),B=EKB.resolve(T,MT()),evs=[...new Set(L.map(t=>t.ev))],divs=L.filter(t=>t.ev===T.ev);
  // who has just moved on (a later-round place that was empty or someone else on the last look): glows once
  const now={},adv=new Set(),old=fxPrev[T.id];B.games.forEach(g=>{if(g.r>0||g.k==="T")["A","B"].forEach(k=>{const s=g[k];now[g.k+k]=s&&s.t||"";if(old&&now[g.k+k]&&old[g.k+k]!==now[g.k+k])adv.add(g.k+k)})});fxPrev[T.id]=now;
  const nLive=B.games.filter(g=>g.st==="live").length,cols=B.rounds.map((rd,r)=>{
   const pairs=[];for(let i=0;i<rd.games.length;i+=2)pairs.push(rd.games.slice(i,i+2));
   const body=rd.games.length===1?`<div class="bp solo"><div class="bg">${fxCard(T,rd.games[0],adv)}</div></div>`:pairs.map(p=>`<div class="bp">${p.map(g=>`<div class="bg${g.st==="none"?" emp":""}">${g.st==="none"?"":fxCard(T,g,adv)}</div>`).join("")}</div>`).join("");
   return `<div class="brc${r===0?" first":""}" id="fxc-${r}"><h4>${esc(rd.name.toUpperCase())}</h4><div class="brb">${body}</div>${r===B.R-1&&B.third&&B.third.st!=="none"?`<div class="brt"><h4>THIRD PLACE</h4>${fxCard(T,B.third,adv)}</div>`:""}</div>`}).join("");
  const w=document.getElementById("fxw"),sl=w&&fxShown===T.id?w.scrollLeft:0;fxShown=T.id;
  // one line: Select event (the events that have a fixture, in the site's own list: js/dd.js) › the divisions of the chosen event (Men, Women)
  const evOpt=ev=>{const l=L.filter(t=>t.ev===ev),e=EK.byId[ev],lv=MT().some(m=>m.st==="live"&&l.some(t=>t.id===m.kt));
   const sub=[l.map(t=>t.div).filter(Boolean).join(" · "),e&&e.d?dshort(e.d):""].filter(Boolean).join(" · ");
   return `<option value="${ev}"${T.ev===ev?" selected":""}${sub?` data-sub="${esc(sub)}"`:""}${lv?` data-tag="LIVE"`:""}>${esc(fxEv(ev).toUpperCase())}</option>`};
  const bar=`<div class="fxsel"><select data-fxsel data-cap="Select event" aria-label="Select event">${evs.map(evOpt).join("")}</select></div>
   ${divs.some(t=>t.div)?`<svg class="fxar" viewBox="0 0 8 12" aria-hidden="true"><path d="M1.5 1 6.5 6 1.5 11" fill="none" stroke="currentColor" stroke-width="1.6"/></svg><div class="fxp fxd" role="group" aria-label="Division">${divs.map(t=>`<button data-fxt="${t.id}" class="${t.id===T.id?"a":""}" aria-pressed="${t.id===T.id}">${esc((t.div||"Open").toUpperCase())}</button>`).join("")}</div>`:""}`;
  const body=`<div class="fxh"><h3>${esc(fxName(T))}</h3><p>${B.teams.length} teams · knockout${nLive?` · <i class="kl">${nLive} LIVE</i>`:""}</p></div>
   <div class="fxj" role="group" aria-label="Jump to a round">${B.rounds.map((r,i)=>`<button data-fxr="${i}">${esc(r.name)}</button>`).join("")}<button data-fxr="c">Champion</button></div>
   <div class="fxw" id="fxw" tabindex="0" aria-label="${esc(fxName(T))} bracket"><div class="br" style="--n:${B.size/2}">${cols}<div class="brc last champ" id="fxc-c"><h4>CHAMPION</h4><div class="brb"><div class="bp solo"><div class="bg">${fxChamp(B)}</div></div></div></div></div></div>
   <p class="fxn">Tap a match for its details. The fixture updates by itself.</p>`;
  // the line on top is left alone when nothing in it changed, so the sport list is not closed by a refresh while it is open
  const ob=document.getElementById("fxbar"),ib=document.getElementById("fxbody");
  if(ob&&ib&&ob.parentNode===el&&fxBarH===bar)ib.innerHTML=body;
  else{el.innerHTML=`<div class="fxbar" id="fxbar">${bar}</div><div id="fxbody">${body}</div>`;fxBarH=bar}
  const w2=document.getElementById("fxw");if(w2&&sl)w2.scrollLeft=sl;
  if(fxOpenK)fxSheet();   // an open match updates too
 }
 /* a match's details: teams, number, status, date / time / venue, score, winner, where the winner goes */
 function fxSheet(){
  let s=document.getElementById("fxs");
  if(!s){document.body.insertAdjacentHTML("beforeend",`<div class="fxs" id="fxs" hidden><div class="fxsh" role="dialog" aria-modal="true" aria-labelledby="fxst"><button class="fxx" data-fxx aria-label="Close">×</button><div id="fxsb"></div></div></div>`);s=document.getElementById("fxs")}
  const [tid,k]=fxOpenK.split("|"),T=KT().find(t=>t.id===tid),B=T&&EKB.resolve(T,MT()),g=B&&B.byKey[k];
  if(!g){fxClose();return}
  const nx=g.k==="T"?null:g.r<B.R-1?B.rounds[g.r+1].games[Math.floor(g.i/2)]:null,dest=g.k==="T"?"third place":nx?nx.name+(nx.no?" (Match "+nx.no+")":""):"the title";
  const side=x=>x.t?`${flogo(x.t)}<b>${esc(x.t)}</b>`:`<i class="fl fl0" aria-hidden="true"></i><em>${esc(x.bye?"Bye":x.wait||"To be decided")}</em>`;
  const sch=g.sch||{},dd=(t,v)=>v?`<dt>${t}</dt><dd>${esc(v)}</dd>`:"";   // only what was set (the scoring site no longer asks for these)
  const res=g.st==="bye"?`<p class="fxr"><b>${esc(g.out.t||"")}</b> goes straight to ${esc(dest)} (bye).</p>`:
   g.w?`<p class="fxr">Winner: <b>${esc(g.w)}</b>${g.k==="T"?" (third place)":g.rn==="Final"?" (champion)":` · moves on to ${esc(dest)}`}</p><p class="fxr out">Eliminated: ${esc(g.l)}</p>`:
   g.st==="tie"?`<p class="fxr">Level: the organisers will declare who goes through.</p>`:g.st==="wait"?`<p class="fxr">The teams come from the earlier matches.</p>`:"";
  document.getElementById("fxsb").innerHTML=`<p class="fxk">${esc(fxName(T))}</p><h3 id="fxst">${esc(g.m&&g.m.name||g.name)}${g.no&&!/^match\b/i.test(g.m&&g.m.name||g.name)?` · Match ${g.no}`:""}</h3><i class="fgs ${g.st}">${FXS[g.st]}</i>
   ${g.m&&g.m.st!=="up"?`<div class="fxb">${mBoard(g.m)}</div>`:`<div class="fxt"><p>${side(g.A)}</p><small>VS</small><p>${side(g.B)}</p></div>`}
   ${res}${sch.date||sch.time||sch.venue?`<dl class="fxdl">${dd("Date",sch.date?f(dt(sch.date),{weekday:"short",day:"numeric",month:"short"}):"")}${dd("Time",sch.time)}${dd("Venue",sch.venue)}</dl>`:""}`;
  if(s.hidden){s.hidden=false;document.body.classList.add("fxon");const x=s.querySelector(".fxx");if(x)x.focus()}
 }
 function fxClose(){const s=document.getElementById("fxs");fxOpenK="";if(s&&!s.hidden){s.hidden=true;document.body.classList.remove("fxon");if(fxBack&&document.body.contains(fxBack))fxBack.focus()}fxBack=null}
 function fxGo(tid,k){   // from a match on LIVE or an event card: open its place in the bracket
  $("#sh").classList.remove("on");lvv="fixtures";fxSel=tid;fxHL=tid+"|"+k;goTab("live");renderLive();
  setTimeout(()=>{const c=document.getElementById("fx-"+tid+"-"+k);if(c){c.scrollIntoView({behavior:"smooth",block:"center",inline:"center"})}},80);
  setTimeout(()=>{fxHL="";const c=document.getElementById("fx-"+tid+"-"+k);if(c)c.classList.remove("hl")},3200);
 }
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&fxOpenK)fxClose()});
 // another event from the list: the same division if it has one (Men stays Men), else its first
 document.addEventListener("change",e=>{const s=e.target.closest&&e.target.closest("select[data-race]");if(!s||!D)return;const id=s.dataset.race,x=D.ev[id];if(!x)return;
  raceSel[id]=s.value;document.querySelectorAll(`.krc[data-rc="${id}"]`).forEach(b=>{b.querySelector(".krp").innerHTML=racePod(x,s.value);const o=b.querySelector("select");if(o!==s)o.value=s.value})});   // RESULTS BY RACE: the chosen race, wherever it shows
 document.addEventListener("change",e=>{const s=e.target.closest&&e.target.closest("#lv [data-fxsel]");if(!s)return;
  const l=fxList().filter(t=>t.ev===s.value),cu=KT().find(t=>t.id===fxSel);fxSel=((cu&&l.find(t=>t.div===cu.div))||l[0]||{}).id||fxSel;renderLive()});

 /* ---------- clicks ---------- */
 document.addEventListener("click",e=>{
  if(e.target.closest("[data-fxx]")||e.target.id==="fxs")return fxClose();
  const sr=e.target.closest("[data-shr]");if(sr)return void makeStory(sr.dataset.shr,sr);
  if(e.target.closest("[data-shgo]")&&shr&&shr.file){navigator.share({files:[shr.file],title:shr.title,text:"@ekagra.26"}).catch(()=>{});return}
  const sw=e.target.closest("#lvsw [data-lvv]");if(sw){lvv=sw.dataset.lvv;return renderLive()}
  const fgo=e.target.closest("[data-fxgo]");if(fgo){const [t,k]=fgo.dataset.fxgo.split("|");return fxGo(t,k)}
  const ft=e.target.closest("#lv [data-fxt]");if(ft){fxSel=ft.dataset.fxt;return renderLive()}
  const fr=e.target.closest("#lv [data-fxr]");if(fr){const c=document.getElementById("fxc-"+fr.dataset.fxr),w=document.getElementById("fxw");if(c&&w)w.scrollTo({left:c.offsetLeft-8,behavior:"smooth"});return}
  const fg=e.target.closest("#lv [data-fxg]");if(fg){fxBack=fg;fxOpenK=fxSel+"|"+fg.dataset.fxg;return fxSheet()}
  const gl=e.target.closest("[data-golive]");
  if(gl){const id=gl.dataset.golive;$("#sh").classList.remove("on");pinL=id;openL.add(id);lvv="matches";goTab("live");renderLive();
   return void setTimeout(()=>{const k=document.getElementById("kl-"+id);if(k)k.scrollIntoView({behavior:"smooth",block:"start"})},80)}
  const g=e.target.closest("[data-go]");
  if(g){const v=g.dataset.go;$("#sh").classList.remove("on");
   if(v==="standings")return goTab("standings");
   mode="events";openE.add(v);openK=secOf(v);goTab("standings");renderStandings();
   return void setTimeout(()=>{const k=document.getElementById("k-"+v);if(k)k.scrollIntoView({behavior:"smooth",block:"start"})},80)}
  const it=e.target.closest("#day .it[data-id],#lv .it[data-id]");if(it)return openEv(it.dataset.id);
  const ev=e.target.closest("#lv [data-ev]");if(ev){const id=ev.dataset.ev;if(EK.byId[id])return openEv(id);mode="events";openE.add(id);openK=secOf(id);goTab("standings");renderStandings();return void setTimeout(()=>{const k=document.getElementById("k-"+id);if(k)k.scrollIntoView({behavior:"smooth",block:"start"})},80)}
  const t=e.target.closest("#sgv [data-t]");if(t){openT.has(t.dataset.t)?openT.delete(t.dataset.t):openT.add(t.dataset.t);return renderStandings()}
  const k=e.target.closest("#sgv [data-k]");if(k){openK=openK===k.dataset.k?"":k.dataset.k;renderStandings();const g=openK&&(document.getElementById("kg-"+openK)||document.getElementById("kc-"+openK));if(g)g.scrollIntoView({behavior:"smooth",block:"start"});return}
  const evd=e.target.closest("#lv [data-evd], #jpw [data-evd]");if(evd)return openEv(evd.dataset.evd,1);
  const ldv=e.target.closest("#lv [data-lvdiv]");if(ldv){const [id,d]=ldv.dataset.lvdiv.split("|");lvDiv[id]=d;return renderLive()}
  const dr=e.target.closest("#lv [data-dr]");if(dr){const id=dr.dataset.dr;openDR.has(id)?openDR.delete(id):openDR.add(id);return renderLive()}   // a completed event in a day: its top three
  const lv=e.target.closest("#lv [data-lv]");if(lv){const id=lv.dataset.lv;openL.has(id)?openL.delete(id):openL.add(id);return renderLive()}
  const s=e.target.closest("#sgv [data-e]");if(s){openE.has(s.dataset.e)?openE.delete(s.dataset.e):openE.add(s.dataset.e);return renderStandings()}
  const m=e.target.closest("#sgt [data-m]");if(m){mode=m.dataset.m;renderStandings()}
 });
 document.getElementById("nav").addEventListener("click",e=>{const b=e.target.closest("button");if(b&&b.dataset.v!=="live"&&pinL){pinL="";renderLive()}
  requestAnimationFrame(()=>{fitWins($("#lv"));fitWins($("#sgv"))})});   // winner lines are fitted once their tab can be seen   // leaving LIVE: the event from the schedule goes back to showing only while live
 document.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches&&e.target.matches(".it[data-id]")){e.preventDefault();openEv(e.target.dataset.id)}});

 /* ---------- data ---------- */
 let lastDK="";
 function render(){
  lastDK=dayKey();renderLive();renderStandings();renderNotes();renderJackpots();day();
  const nb=document.querySelector('nav button[data-v="live"]');if(nb)nb.classList.toggle("kon",!!(D&&(Object.values(D.ev||{}).some(x=>x.st==="live")||MT().some(m=>m.st==="live")||onDays().length)));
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
   j.notes=Array.isArray(j.notes)?j.notes:[];j.mt=(Array.isArray(j.mt)?j.mt:[]).filter(m=>m&&EKM.SPORTS[m.sp]);
   Object.values(j.ev||{}).forEach(x=>{x.rows=x.rows||[];x.rounds=x.rounds||[];x.res=x.res||[];x.aw=x.aw||[];x.lines=x.lines||[];x.adj=x.adj||[];x.tp=x.tp||{};x.winner=x.winner||[]});
   D=dropOut(j);status="ok";if(changed||dayKey()!==lastDK)render()}   // also when a live day has run out at midnight
  catch(e){if(status!=="ok"){status="off";render()}}
 }
 Promise.resolve().then(()=>{render();load()});   // after LV exists: day() reads LV through app.js
 setInterval(()=>{if(!document.hidden)load()},10000);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)load()});

 return{
  badge:id=>X(id)&&X(id).st==="live"||liveM(id)?`<i class="kl">LIVE</i>`:"",
  isLive:id=>!!(X(id)&&X(id).st==="live"||liveM(id)),
  time:id=>X(id)&&X(id).time||dayV(id,"time")||"",
  ttl,
  power:n=>D&&D.powers&&Object.prototype.hasOwnProperty.call(D.powers,n)?D.powers[n]:undefined,
 };
})();
