/* EKAGRA UTSAV’26 - shared event index, used by the website (app.js, live.js) and the scoring site (/admin). Load after data.js.
   Every event gets a stable id made from its category, section and name exactly as written in data.js.
   Renaming an event (or moving it to another category) gives it a new id, so scores saved under the old name stop showing:
   rename only before its scores are entered, or enter them again afterwards. Moving an event to another DATE is safe. */
const EK=(()=>{
 const h=s=>{let x=0x811c9dc5;for(let i=0;i<s.length;i++){x^=s.charCodeAt(i);x=Math.imul(x,0x01000193)>>>0}return x.toString(36)};
 const id=(c,s,n)=>"e"+h(c+"|"+s+"|"+n);
 const ev=[];   // one entry per event: {id, n (name as in data.js), c (category), s (Akshara section), g (group), d (date), t (time), rd (results date, if later)}
 S0.forEach(([d,l])=>l.forEach(([n,c,g,tm,rd])=>ev.push({id:id(c,"",n),n,c,s:"",g:g||"",d,t:tm||"",rd:rd||""})));
 L.forEach(([c,s,g,d,l])=>l.forEach(([n,t])=>ev.push({id:id(c,s,n),n,c,s,g,d,t:t||""})));
 AV.forEach(([n,d])=>ev.push({id:id(5,"",n),n,c:5,s:"",g:"",d,t:""}));
 ev.forEach((e,i)=>e.i=i);
 const order=ev.slice().sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:a.i-b.i);   // chronological: date, then order in data.js
 order.forEach((e,i)=>e.o=i);
 const byId={};ev.forEach(e=>byId[e.id]=e);
 const cat=e=>e.c===2?CATS[2].n+" · "+CATS[2].sec[e.s].n:e.c===3?CATS[3].n+(e.g?" · "+e.g:""):CATS[e.c].n;
 const t12=v=>{const m=/^(\d{1,2}):(\d{2})$/.exec(v||"");if(!m)return v||"";let hh=+m[1];const ap=hh<12?"AM":"PM";hh=hh%12||12;return hh+":"+m[2]+" "+ap};
 /* nice(): names typed in ALL CAPS are shown in title case; acronyms in KEEP stay capitalised */
 const KEEP=["PUBG","WWE","EA","FC","DJ","KBC","FIFA","M","W","CARDIVAL"],SM=["of","the","in","a","an","and","on","to","for"];
 const nice=s=>s.split(" ").map((w,i)=>{if(/^[IVX]+$/.test(w)||!/^[A-Z][A-Z’,:!?.\-]*$/.test(w))return w;
  return w.split("-").map(p=>{const c=p.replace(/[^A-Z]/g,"");if(KEEP.includes(c))return p;const l=p.toLowerCase();return(i&&SM.includes(l))?l:l.replace(/[a-z]/,x=>x.toUpperCase())}).join("-")}).join(" ");
 const OUT=new Set(TEAMS.filter(t=>t.with).map(t=>t.n));
 /* SQUADS (data.js): a sport's extra teams ("SOS 1"). squad(n) = the batch whose logo and colour a name shows; batch(n) = the team its points go to */
 const SQ={};Object.values(typeof SQUADS==="object"?SQUADS:{}).forEach(o=>Object.assign(SQ,o&&o.t||{}));
 const squad=n=>SQ[n]||n,batch=n=>{const t=TEAMS.find(x=>x.n===squad(n));return t?t.with||t.n:n};   // teams whose marks are counted under another team (with:"…" in data.js): no line of their own in scores
 /* points entries typed in the scoring site (id "x…"): "bmc" = Batch Money Collection (no date), "cheer" = cheering for one day
    (id xcheerYYYYMMDD), "ace" = Ace of the Day for one day (id xaceYYYYMMDD), "deck" = The Royal Deck for one day (id xdeckYYYYMMDD),
    "sur" = a Surprise Event (id xsurn… with its own name, or
    xsurYYYYMMDD for the ones first saved by day), "" = any other entry. The id decides first (a surprise event can be named anything);
    entries saved before these had fixed ids are recognised by name. */
 const XG=[["xbmc","bmc"],["xcheer","cheer"],["xace","ace"],["xdeck","deck"],["xsur","sur"],["xmis","mis"]];   // mis: Misconduct (xmisn<time made>), each entry named
 const xgrp=(id,x)=>{const p=XG.find(([k])=>String(id).startsWith(k));if(p)return p[1];const n=x&&x.name||"";
  return/batch\s*money/i.test(n)?"bmc":/^cheer/i.test(n)?"cheer":/^ace of the day/i.test(n)?"ace":/^the royal deck/i.test(n)?"deck":/^surprise event/i.test(n)?"sur":/^misconduct/i.test(n)?"mis":""};
 /* events inside an event (SUB in data.js), one per division: [{g:heading, l:[{k:"100m · Men", n:"100m", d:"Men"}]}] */
 const SUBWAS={"2 × 25-metre relay · Women":"2 × 50-metre relay · Women"};   // renamed (30 Dec): o = the key results were saved under before
 const subs=n=>{const s=typeof SUB!=="undefined"&&SUB[n];if(!s)return null;
  const one=x=>{const t=x.replace(/\s+/g," ").trim(),both=/men(’s|'s)?\s*&\s*women/i.test(t),men=!both&&/\bmen\b/i.test(t.replace(/women/ig,"")),women=!both&&/women/i.test(t);
   const n=t.replace(/\s*[–-]\s*(men|women)(\s*&\s*women)?\s*$/i,"").replace(/\s*\((men|women)[^)]*\)\s*$/i,"").trim();
   return(both?["Men","Women"]:men?["Men"]:women?["Women"]:[""]).map(d=>{const k=d?n+" · "+d:n;return Object.assign({k,n,d},SUBWAS[k]?{o:SUBWAS[k]}:{})})};
  return s.map(([g,l])=>({g,l:l.flatMap(one)}))};
 /* LIVE days, switched on in the scoring site: a whole day of Akshara, Kalakrithi or Alankara (Day 1, 2… by date), or a Simhastra
    group (Indoor events, Athletics, Esports), shown on the LIVE tab as one section listing that day's events. k is saved in the settings. */
 const days=[];
 /* Akshara: one live day per literature section and date (Carré Noir · Day 1, साहित्य · Day 1, வாகை சூடவா · Day 1…), the earliest date first */
 {const sec=typeof CATS!=="undefined"&&CATS[2]&&CATS[2].sec||[],A=order.filter(e=>e.c===2),L=[];
  sec.forEach((s,si)=>{const l=A.filter(e=>String(e.s)===String(si));[...new Set(l.map(e=>e.d))].sort().forEach((d,i)=>L.push({k:"c2s"+si+"d"+(i+1),n:s.n,day:"Day "+(i+1),c:2,s:si,d,ids:l.filter(e=>e.d===d).map(e=>e.id)}))});
  L.sort((a,b)=>a.d.localeCompare(b.d)||a.s-b.s).forEach(x=>days.push(x))}
 [[0,"Kalakrithi"],[1,"Alankara"]].forEach(([c,n])=>[...new Set(order.filter(e=>e.c===c).map(e=>e.d))].sort().forEach((d,i)=>
  days.push({k:"c"+c+"d"+(i+1),n,day:"Day "+(i+1),c,d,ids:order.filter(e=>e.c===c&&e.d===d).map(e=>e.id)})));
 [["indoor","Indoor events",e=>e.c===3&&e.g==="Indoor"],["athletics","Athletics",e=>e.c===3&&/^athletics$/i.test(e.n)],["esports","Esports",e=>e.c===3&&e.g==="Esports"]].forEach(([k,n,f])=>{
  const l=order.filter(f);if(l.length)days.push({k,n,day:"",c:3,d:l[0].d,ids:l.map(e=>e.id)})});
 const dayK={};days.forEach(x=>x.ids.forEach(i=>{if(!dayK[i])dayK[i]=x.k}));const dayFor=i=>dayK[i]||"";   // an event's live day (key), if it has one
 const ist=t=>new Date(t).toLocaleDateString("en-CA",{timeZone:"Asia/Kolkata"});
 const dayOn=(ld,k,now)=>!!(ld&&ld[k]&&ist(ld[k])===ist(now||Date.now()));   // on until switched off, or until the day it was switched on is over (India time)
 const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const ord=n=>{const v=n%100;return n+(["th","st","nd","rd"][(v-20)%10]||["th","st","nd","rd"][v]||"th")};
 const fmt=v=>typeof v==="number"?String(Math.round(v*100)/100):"";
 /* a surprise event on the schedule (any category: SURPRISE EVENT I, सरप्राइज़ इवेंट 1, புதுசா இருக்கே – 1…): the scoring site can give it its own name for the day */
 const surEv=e=>!!e&&/surprise|सरप्राइज़|புதுசா இருக்கே/i.test(e.n);
 /* an event's English name (data.js EN_NAMES: the Tamil literature events), shown after its own name */
 const en=e=>!!e&&typeof EN_NAMES==="object"&&EN_NAMES[e.n]||"";
 /* the batches that picked an event for their jackpot (data.js JP). A pick also covers the event's final ("X" → "X – இறுதிச்சுற்று", "X (Finals)") */
 const pickKey=s=>String(s).toLowerCase().replace(/[’']/g,"").replace(/[^a-z0-9ऀ-ॿ஀-௿]+/g," ").trim();
 const picks=e=>{if(!e||typeof JP!=="object")return[];const k=pickKey(e.n);
  return Object.keys(JP).filter(t=>Object.values(JP[t]).some(l=>l.some(x=>{const p=pickKey(Array.isArray(x)?x[1]:x);return p&&(k===p||k.startsWith(p+" "))})))};
 return{id,ev,order,byId,cat,t12,esc,ord,fmt,nice,OUT,SQ,squad,batch,xgrp,subs,days,dayOn,dayFor,ist,surEv,picks,en};
})();
