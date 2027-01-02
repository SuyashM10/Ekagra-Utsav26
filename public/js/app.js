/* EKAGRA UTSAV’26 - APPLICATION LOGIC (rendering, navigation, sheets, long-press zoom, embers). Reads the constants defined in data.js, so data.js must load first. */
/* ===== ENGINE ===== */
const $=s=>document.querySelector(s),slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const dt=s=>new Date(s+"T00:00:00"),f=(x,o)=>x.toLocaleDateString("en-IN",o);
const th=c=>`<div class="th ${CATS[c].c}"></div>`;
const nice=EK.nice;   // tidies ALL-CAPS names (defined in core.js)
const R=[];S0.forEach(([d,l])=>l.forEach(([n,c,g,tm])=>R.push({id:EK.id(c,"",n),n:nice(n),c,s:"",g:g||"",d,t:tm||""})));
L.forEach(([c,s,g,d,l])=>l.forEach(([n,t])=>R.push({id:EK.id(c,s,n),n:nice(n),c,s,g,d,t:t||""})));
AV.forEach(([n,d])=>R.push({id:EK.id(5,"",n),n:nice(n),c:5,s:"",g:"",d,t:""}));
const S=[...new Set(R.map(r=>r.d))].sort().map(d=>[d,R.filter(r=>r.d===d)]);
const GO=["Outdoor","Indoor","Esports","Dance"],ds=a=>a.map(x=>f(dt(x),{weekday:"short",day:"numeric",month:"short"})).join(" · ");
const G=(i,j)=>{const m={};R.filter(r=>(r.c===i||i===6&&r.c===4&&/^supergame$/i.test(r.n))&&(i!==2||String(r.s)===String(j))).forEach(r=>(m[r.g]=m[r.g]||{g:r.g,r:[]}).r.push(r));
 return Object.values(m).sort((a,b)=>GO.indexOf(a.g)-GO.indexOf(b.g)).map(x=>{const one=i!==3&&x.g!==""&&x.r.every(r=>r.d===x.r[0].d);
  return{g:x.g,d:one?ds([x.r[0].d]):"",e:x.r.map(r=>({id:r.id,n:r.n,d:one?"":ds([r.d]),t:r.t}))}})};
$("#range").textContent=S.length+" festival days · "+f(dt(S[0][0]),{day:"numeric",month:"short"})+" – "+f(dt(S[S.length-1][0]),{day:"numeric",month:"short",year:"numeric"});
const today=new Date().toLocaleDateString("en-CA");let sel=S.findIndex(x=>x[0]>=today);if(sel<0)sel=S.length-1;
function days(){$("#days").innerHTML=S.map(([d],i)=>{const x=dt(d),td=d===today;return `<button class="dy${i===sel?" a":""}${td?" td":""}${d<today?" past":""}" data-d="${i}"${td?' aria-label="Today, '+f(x,{day:"numeric",month:"long"})+'"':""}><span>${td?"TODAY":f(x,{weekday:"short"}).toUpperCase()}</span><b>${f(x,{day:"numeric"})}</b><span>${f(x,{month:"short"}).toUpperCase()}</span></button>`}).join("")}
/* the strip opens on the chosen day (today, or the next festival day): it is scrolled to the middle once the strip can be seen */
function centerDay(){const c=$("#days"),b=c&&c.querySelector(".dy.a");if(!b||!c.clientWidth)return false;c.scrollLeft=Math.max(0,b.offsetLeft-c.offsetLeft-(c.clientWidth-b.offsetWidth)/2);return true}
const sub=r=>r.c===2?CATS[2].sec[r.s].n:r.c===3?r.g:r.c===5?"Alterverse · Submission date":r.c===4?"":CATS[r.c].n;
/* schedule rows open the event card (live.js); LV adds the LIVE badge and any time set in the scoring site */
const lv=()=>typeof LV!=="undefined"?LV:null;   // checked at call time: live.js loads after this file
/* the events inside an event (Athletics, Swimming: SUB in data.js), listed under its schedule row */
const subsRow=r=>{const g=r.c===3&&SUB[r.n];return g?`<div class="ssb">${g.map(([h,l])=>`${h?`<b>${h.toUpperCase()}</b>`:""}<ul>${l.map(x=>`<li>${x}</li>`).join("")}</ul>`).join("")}</div>`:""};
const ttn=id=>{const t=lv()&&id&&lv().ttl(id);return t?`<span class="ttn"> · ${EK.esc(t)}</span>`:""};   // a surprise event's own name, after its schedule name
const rows=l=>l.map(r=>{const t=(lv()&&lv().time(r.id))||r.t;return `<div class="it" data-id="${r.id}" role="button" tabindex="0">${th(r.c)}<div><h3>${r.n}${ttn(r.id)}</h3>${sub(r)||(lv()&&lv().isLive(r.id))?`<p>${sub(r)}${lv()?lv().badge(r.id):""}</p>`:""}${subsRow(r)}</div>${t?`<div class="tm">${EK.esc(t)}</div>`:""}<i class="ka" aria-hidden="true">›</i></div>`}).join("");
function day(){const [d,l]=S[sel];$("#day").innerHTML=`<div class="dh">${f(dt(d),{weekday:"long",day:"numeric",month:"long",year:"numeric"}).toUpperCase()}</div>`+rows(l)}
$("#days").onclick=e=>{const b=e.target.closest("[data-d]");if(b){sel=+b.dataset.d;days();day()}};
$("#grid").innerHTML=ORDER.map(i=>`<button class="cd ${CATS[i].c}" data-c="${i}"><i><h3>${CATS[i].n.toUpperCase()}</h3></i></button>`).join("");
$("#pgrid").innerHTML=SP.map((p,i)=>`<button class="cd ${p.c}" data-p="${i}"><i><h3>${p.n}</h3><p>${p.e}</p></i></button>`).join("");
$("#tgrid").innerHTML=TEAMS.map((m,i)=>`<button class="tt" data-t="${i}" style="--ac:${m.a}" aria-label="${m.n} lots"><div class="tl ${m.c}"></div><h3>${(m.sh||m.n).toUpperCase()}</h3></button>`).join("");   // three to a row (style.css)
/* Lots tab → JACKPOTS: tapping the bar shows the teams' name banners two to a row; tapping a banner opens that team's jackpot events (JP in data.js) under its row */
const JPO=["Simhastra","Akshara","Kalakrithi","Alankara","Alterverse"];
const jpBn=m=>m.bn?`<img class="jbn" src="assets/img/teams/${m.bn}" alt="${m.n}" loading="lazy" decoding="async">`:`<span class="jbn jbx">${m.n.toUpperCase()}</span>`;
const jpList=m=>{const d=JP[m.n]||{},ks=[...JPO,...Object.keys(d).filter(k=>!JPO.includes(k))].filter(k=>d[k]&&d[k].length);
 return ks.length?ks.map(k=>{const i=CATS.findIndex(c=>c.n===k);
  return `<div class="jr">${i>=0?th(i):""}<b>${k.toUpperCase()}</b><div class="je">${d[k].map(x=>Array.isArray(x)?`<p><small>${x[0]}</small>${x[1]}</p>`:`<p>${x}</p>`).join("")}</div></div>`}).join(""):`<p class="jtba">To be announced</p>`};
const jpT=[...JPROWS.flat().map(n=>TEAMS.find(t=>t.n===n)).filter(Boolean),...TEAMS.filter(t=>!JPROWS.flat().includes(t.n))].filter(t=>!t.with);   // banner order: JPROWS in data.js; not the Invincibles (counted under SOS)
let jg="";for(let r=0;r<jpT.length;r+=2){const pr=jpT.slice(r,r+2),one=pr.length===1;   // a row of two banners (a last one alone: centred), then that row's (hidden) lists, which span the row
 jg+=pr.map((m,k)=>`<button class="jth${one?" one":""}" aria-expanded="false" aria-controls="jt${r+k}" aria-label="${m.n} jackpots">${jpBn(m)}</button>`).join("")+
  pr.map((m,k)=>`<div class="jtp${k?" r":""}${one?" c":""}" id="jt${r+k}" hidden>${jpList(m)}</div>`).join("")}
/* two views (index.html): the jackpots won so far (live.js fills #jpw from the results) and the jackpots each batch chose */
$("#jpc").innerHTML=`<p class="jhn">Tap a batch to see its jackpots</p><div class="jg">${jg}</div>`;
$("#jp").onclick=e=>{const h=e.target.closest(".jph");if(h){const o=h.getAttribute("aria-expanded")!=="true";h.setAttribute("aria-expanded",String(o));$("#jpl").hidden=!o;return}
 const v=e.target.closest("[data-jv]");if(v){const w=v.dataset.jv==="won";document.querySelectorAll("#jp [data-jv]").forEach(b=>b.setAttribute("aria-pressed",String(b===v)));$("#jpw").hidden=!w;$("#jpc").hidden=w;return}
 const b=e.target.closest(".jth");if(!b)return;const was=b.getAttribute("aria-expanded")==="true";   // one team open at a time
 document.querySelectorAll("#jpl .jth").forEach(x=>{x.setAttribute("aria-expanded","false");document.getElementById(x.getAttribute("aria-controls")).hidden=true});
 if(!was){const p=document.getElementById(b.getAttribute("aria-controls"));b.setAttribute("aria-expanded","true");p.hidden=false;setTimeout(()=>p.scrollIntoView({block:"nearest",behavior:"smooth"}),50)}};
/* sheet: card -> options -> list / rulebook */
let st=[];const paint=()=>{$("#sheet").innerHTML=st[st.length-1]();$("#sheet").scrollTop=0;$("#sh").classList.add("on")};
const op=(a,i,s,t)=>`<button class="op" data-a="${a}" data-i="${i}" data-s="${s}">${t}<span>›</span></button>`;
const head=(i,t,bk)=>`<div class="sh-h">${bk?`<button class="x bk" data-a="bk" aria-label="Back">‹</button>`:""}${th(i)}<h2>${t}</h2><button class="x" data-a="cl" aria-label="Close">×</button></div>`;
const lk=(u,t)=>`<a class="op" href="${u}" target="_blank" rel="noopener">${t}<span>↗</span></a>`;
const subl=(i,n)=>{const s=i===3&&SUB[n];return s?`<div class="sb">`+s.map(([h,l])=>(h?`<div class="sbh">${h}</div>`:"")+`<ul>${l.map(x=>`<li>${x}</li>`).join("")}</ul>`).join("")+`</div>`:""};
const none=t=>`<div class="em">${t}</div>`;
const V={
 menu:i=>{const c=CATS[i];return head(i,c.n.toUpperCase())+(c.sec?`<div class="sub">CHOOSE A SECTION</div>`+c.sec.map((s,j)=>op("sec",i,j,s.n)).join(""):(c.only?"":op("list",i,"","LIST OF EVENTS"))+lk(c.rb,"RULEBOOK"))},
 sec:(i,j)=>head(i,CATS[i].sec[j].n,1)+op("list",i,j,"LIST OF EVENTS")+lk(CATS[i].sec[j].rb,"RULEBOOK"),
 list:(i,j)=>{const c=CATS[i],g=G(i,j);
  return head(i,j!==""?c.sec[j].n:c.n.toUpperCase(),1)+`<div class="sub">LIST OF EVENTS</div>`+(i===5?`<div class="ch"><span>EVENT</span><span>SUBMISSION DATE</span></div>`:"")+(g.length?g.map(x=>(x.g?`<div class="sub">${x.g.toUpperCase()}${x.d?" · "+x.d:""}</div>`:"")+x.e.map(e=>`<div class="ln"><span>${e.n}${ttn(e.id)}</span>${e.d||e.t?`<small>${[e.d,e.t].filter(Boolean).join(" · ")}</small>`:""}</div>`+subl(i,e.n)).join("")).join(""):none("Events will be announced here soon."))}
};
$("#grid").onclick=e=>{const b=e.target.closest("[data-c]");if(!b)return;const i=+b.dataset.c;st=[()=>V.menu(i)];paint()};
const SPV=i=>{const p=SP[i],pt=lv()&&lv().power(p.n)!==undefined?lv().power(p.n):p.team,ti=TEAMS.findIndex(m=>m.n===pt);   // holder set in the scoring site wins over data.js
 return `<div class="sh-h"><div class="th ${p.c}"></div><h2>${p.n}</h2><button class="x" data-a="cl" aria-label="Close">×</button></div><div class="sub">POWER</div><div class="ln"><span>${p.e}</span></div><div class="sub">ALLOTTED TO</div>`+(ti>=0?(TEAMS[ti].bn?`<div class="ta"><img class="tab" src="assets/img/teams/${TEAMS[ti].bn}" alt="${TEAMS[ti].n}" decoding="async"></div>`:`<div class="ta"><div class="tl ${TEAMS[ti].c}"></div><span>${TEAMS[ti].n}</span></div>`):none("Not allotted yet."))+`<div class="sub">RULES</div>`+(p.rules&&p.rules.length?`<ul class="rul">${p.rules.map(x=>`<li>${x}</li>`).join("")}</ul>`:none("Rules will be announced soon."))+(p.ex?`<div class="sub">EXAMPLE</div><p class="rt">${p.ex}</p>`:"")};
const GC={"Kalakrithi":"#e8604f","Alankara":"#e0b872","Alterverse":"#e29a52","Simhastra":"#d3b25f"};
const TV=i=>{const m=TEAMS[i],d=LOTS[m.n]||{},ks=Object.keys(d).filter(k=>d[k].length);
 return `<div class="lsx"><div class="sh-h"><div class="tl sm ${m.c}"></div><h2>${m.n.toUpperCase()}</h2><button class="x" data-a="cl" aria-label="Close">×</button></div>`+(ks.length?`<p class="hn">Tap a title to open its lots</p>`+ks.map(k=>`<div class="ac" style="--gc:${GC[k]||"#e0b872"}"><button class="ah" aria-expanded="false"><span>${k.toUpperCase()}</span><i>${d[k].length}</i><b aria-hidden="true">▾</b></button><div class="ap" hidden>${d[k].map(([e,h,n])=>`<div class="lt"><b>${e}</b><span>${h}</span>${n?`<em>${n}</em>`:""}</div>`).join("")}</div></div>`).join(""):none("Lots will be revealed here soon."))+`</div>`};   // .lsx: the compact lots pop-up (style.css)
$("#sheet").addEventListener("click",e=>{const h=e.target.closest(".ah");if(!h)return;const was=h.getAttribute("aria-expanded")==="true";
 document.querySelectorAll("#sheet .ah").forEach(x=>{x.setAttribute("aria-expanded","false");x.nextElementSibling.hidden=true});
 if(!was){h.setAttribute("aria-expanded","true");h.nextElementSibling.hidden=false;setTimeout(()=>h.scrollIntoView({block:"nearest",behavior:"smooth"}),50)}});
$("#pgrid").onclick=e=>{const b=e.target.closest("[data-p]");if(b){st=[()=>SPV(+b.dataset.p)];paint()}};
/* The Royal Deck: the three suits; the tapped one opens its five cards in a panel under the row, pointing at it */
let deckOpen=-1;
const deckHTML=()=>DECK.map((d,i)=>`<button class="cd dk-${d.k}" data-dk="${i}" aria-expanded="${deckOpen===i}" aria-controls="dkp"><i><h3>${d.n}</h3><p>${d.t}</p></i></button>`).join("")+
 (deckOpen<0?"":`<div class="kcp p${deckOpen} dkp" id="dkp" role="region" aria-label="${DECK[deckOpen].n}: ${DECK[deckOpen].t}"><div class="dkg">${DECK[deckOpen].cards.map((n,j)=>{const u=deckUsed(n);return `<div class="cd dk-${DECK[deckOpen].k}-${j+1}${u?" used":""}"${u?` aria-label="${n.replace(/\n/g," ")}: used"`:""}><i><h3>${n}</h3></i>${u?`<b class="dku" aria-hidden="true">USED</b>`:""}</div>`}).join("")}</div></div>`);
const deckUsed=n=>typeof DECK_USED!=="undefined"&&DECK_USED.some(u=>u.replace(/\s+/g," ").trim().toUpperCase()===n.replace(/\s+/g," ").trim().toUpperCase());   // played already (data.js DECK_USED): stamped USED
if(DECK_ON){$(".rdh").hidden=false;$("#deck").hidden=false;$("#deck").innerHTML=deckHTML()}   // DECK_ON (data.js) keeps the whole section hidden until it is revealed
/* the 15 card pictures load once POWERS is opened (or the deck touched), so a suit's five cards show at once when it is tapped */
let deckPre=false;const preDeck=()=>{if(deckPre||!DECK_ON)return;deckPre=true;DECK.forEach(d=>d.cards.forEach((n,j)=>{const im=new Image();im.decoding="async";im.src=`assets/img/deck/${d.k}-${j+1}.webp`}))};
{const pb=$('nav button[data-v="powers"]');if(pb)pb.addEventListener("click",preDeck);$("#deck").addEventListener("pointerdown",preDeck)}
$("#deck").onclick=e=>{const b=e.target.closest("[data-dk]");if(!b)return;const i=+b.dataset.dk;
 deckOpen=deckOpen===i?-1:i;$("#deck").innerHTML=deckHTML();const p=document.getElementById("dkp");if(p)p.scrollIntoView({behavior:"smooth",block:"nearest"})};
$("#tgrid").onclick=e=>{const b=e.target.closest("[data-t]");if(b){st=[()=>TV(+b.dataset.t)];paint()}};
let lt=0,lx=0,ly=0,lf=0;const cardOf=e=>e.target.closest&&e.target.closest(".cd");
const zoom=c=>{const k=[...c.classList].find(x=>/^([as]\d|dk-[a-z]+(-\d)?)$/.test(x));   // category, power and Royal Deck art
$("#zm").innerHTML=`<div class="zc ${k}"></div><p>${c.querySelector("h3").textContent}</p><small>TAP ANYWHERE TO CLOSE</small>`;$("#zm").classList.add("on")};
document.addEventListener("pointerdown",e=>{lf=0;const c=cardOf(e);if(!c)return;lx=e.clientX;ly=e.clientY;clearTimeout(lt);lt=setTimeout(()=>{lf=1;zoom(c)},450)});
document.addEventListener("pointermove",e=>{if(lt&&Math.hypot(e.clientX-lx,e.clientY-ly)>10){clearTimeout(lt);lt=0}});
["pointerup","pointercancel"].forEach(v=>document.addEventListener(v,()=>{clearTimeout(lt);lt=0}));
document.addEventListener("click",e=>{if(lf){e.stopPropagation();e.preventDefault();lf=0}},true);
document.addEventListener("contextmenu",e=>{if(cardOf(e))e.preventDefault()});
$("#zm").onclick=()=>$("#zm").classList.remove("on");
const close=()=>$("#sh").classList.remove("on");
$("#sheet").onclick=e=>{const b=e.target.closest("[data-a]");if(!b)return;const a=b.dataset.a;
 if(a==="cl")return close();if(a==="bk"){st.pop();return paint()}
 st.push(()=>V[a](+b.dataset.i,b.dataset.s));paint()};
$("#sh").onclick=e=>{if(e.target.id==="sh")close()};addEventListener("keydown",e=>{if(e.key==="Escape"){close();$("#zm").classList.remove("on")}});
/* NEW tag on POWERS (DECK_NEW): this phone stops showing it once its visitor has opened that tab */
const NWK="ek-deck-new-seen";
if(DECK_ON&&DECK_NEW){let seen=false;try{seen=localStorage.getItem(NWK)==="1"}catch(e){}if(!seen)$('nav button[data-v="powers"]').classList.add("nw")}
$("#nav").onclick=e=>{const b=e.target.closest("button");if(!b)return;if(b.classList.contains("nw")){b.classList.remove("nw");try{localStorage.setItem(NWK,"1")}catch(e){}}document.querySelectorAll("nav button,.view").forEach(x=>x.classList.remove("a"));b.classList.add("a");$("#"+b.dataset.v).classList.add("a");scrollTo({top:0});if(b.dataset.v==="schedule"&&!dayDone)dayDone=centerDay()};
let dayDone=false;days();day();
let entered=0,entT=0;const enter=()=>{if(entered)return;entered=1;clearTimeout(entT);$("#intro").style.display="";$("#intro").classList.add("go");$("#app").classList.add("on");entT=setTimeout(()=>$("#intro").style.display="none",1500);boost=1;requestAnimationFrame(()=>{if(!dayDone)dayDone=centerDay()})};
$("#enter").onclick=enter;
/* the gate button (top left) goes back to the home page: the splash zooms back in */
const home=()=>{if(!entered)return;entered=0;clearTimeout(entT);close();const i=$("#intro");i.style.display="";void i.offsetWidth;i.classList.remove("go");$("#app").classList.remove("on");boost=0;setTimeout(()=>$("#enter").focus({preventScroll:true}),600)};
$("#home").onclick=home;
/* embers */
const cv=$("#fx"),cx=cv.getContext("2d");let boost=0,run=true;
const N=matchMedia("(prefers-reduced-motion:reduce)").matches?12:55;
function sz(){const d=Math.min(devicePixelRatio||1,2);cv.width=innerWidth*d;cv.height=innerHeight*d;cx.setTransform(d,0,0,d,0,0)}
sz();addEventListener("resize",sz);
const mk=i=>({x:Math.random()*innerWidth,y:i?Math.random()*innerHeight:innerHeight+10,r:Math.random()*1.7+.4,v:Math.random()*.7+.25,w:Math.random()*6,g:Math.random()<.3});
const ps=Array.from({length:N},()=>mk(1));
(function tick(){if(run){cx.clearRect(0,0,innerWidth,innerHeight);
 for(const p of ps){p.y-=p.v*(1+boost*2);p.w+=.02;p.x+=Math.sin(p.w)*.4;if(p.y<-10)Object.assign(p,mk());
  const a=Math.max(0,Math.min(1,p.y/innerHeight))*.85;
  cx.fillStyle=p.g?`rgba(224,184,114,${a})`:`rgba(235,80,40,${a})`;cx.shadowColor=p.g?"#e0b872":"#e04020";cx.shadowBlur=6;
  cx.beginPath();cx.arc(p.x,p.y,p.r,0,7);cx.fill()}boost*=.985}
 requestAnimationFrame(tick)})();
document.addEventListener("visibilitychange",()=>run=!document.hidden);
