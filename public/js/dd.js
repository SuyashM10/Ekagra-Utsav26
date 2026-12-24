/* EKAGRA dropdowns, on the main site and the scoring site.
   Every <select> is shown as a themed button that opens a themed list (each site's stylesheet styles .ddb, .ddp and the rest).
   The <select> stays in the page, hidden, and keeps the value: the sites' own code reads it, sets it and listens to it as before.
   Choosing an item selects it in the <select> and sends the usual input and change events.
   Left alone: a <select> with data-native, multiple or size > 1.
   Optional, on the <select>: data-cap="Select event" (a small caption above the value on the button).
   On an <option>: data-ph (a placeholder: shown on the button while chosen, not listed; an empty-valued option ending in "…" is one too), data-sub="…" (a second line), data-tag="LIVE" (a badge).
   Selects added later (every re-render) are picked up by themselves. */
(function(){
 "use strict";
 if(window.EKDD||typeof HTMLSelectElement==="undefined")return;
 const D=document,P=HTMLSelectElement.prototype,VAL=Object.getOwnPropertyDescriptor(P,"value"),IDX=Object.getOwnPropertyDescriptor(P,"selectedIndex");
 const BTN=new WeakMap();   // select -> its button
 let open=null,uid=0,typed="",typedAt=0;   // open: {sel, btn, pop, ul, items:[{li, opt}], act, sig}
 const RM=()=>window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const skip=s=>s.hasAttribute("data-native")||s.multiple||s.size>1;
 const txt=o=>o?o.textContent.replace(/\s+/g," ").trim():"";
 const isPh=o=>o.hasAttribute("data-ph")||o.value===""&&/(…|\.\.\.)$/.test(txt(o));   // "Choose a team…": a prompt, not a choice
 const nameOf=s=>{const a=s.getAttribute("aria-label");if(a)return a;const l=s.closest("label");if(!l)return "";
  const c=l.cloneNode(true);c.querySelectorAll("select,button,small").forEach(x=>x.remove());return c.textContent.replace(/\s+/g," ").trim()};
 const sig=s=>s.id+"|"+[...s.attributes].filter(a=>a.name.startsWith("data-")).map(a=>a.name+"="+a.value).join("&")+"|"+(s.getAttribute("aria-label")||"");

 /* the button shows what the select holds */
 function sync(s){
  const b=BTN.get(s);if(!b)return;const o=s.options[IDX.get.call(s)],cap=s.getAttribute("data-cap")||"",n=nameOf(s);
  b.querySelector(".ddc").textContent=cap;b.querySelector(".ddv").textContent=txt(o);
  b.classList.toggle("ph",!o||isPh(o));b.disabled=s.disabled;
  b.setAttribute("aria-label",(n||cap?(n||cap)+": ":"")+txt(o));
  if(open&&open.sel===s)paint();
 }
 function enhance(s){
  if(BTN.has(s)||skip(s)||!s.parentNode)return;
  const b=D.createElement("button");b.type="button";b.className="ddb";b.setAttribute("aria-haspopup","listbox");b.setAttribute("aria-expanded","false");
  b.innerHTML=`<span class="ddt"><small class="ddc"></small><span class="ddv"></span></span><i class="ddi" aria-hidden="true"></i>`;
  s.parentNode.insertBefore(b,s);   // before it: a <label> around both then belongs to the button, so tapping the label opens the list
  s.classList.add("ddx");s.tabIndex=-1;s.setAttribute("aria-hidden","true");BTN.set(s,b);b._dd=s;
  // the sites set .value and .selectedIndex in code: the button follows
  Object.defineProperty(s,"value",{configurable:true,get(){return VAL.get.call(this)},set(v){VAL.set.call(this,v);sync(this)}});
  Object.defineProperty(s,"selectedIndex",{configurable:true,get(){return IDX.get.call(this)},set(v){IDX.set.call(this,v);sync(this)}});
  s.focus=()=>b.focus();
  sync(s);
 }
 const scan=root=>{if(root.tagName==="SELECT")enhance(root);else if(root.querySelectorAll)root.querySelectorAll("select").forEach(enhance)};

 /* the list */
 function paint(){
  const o=open,s=o.sel,cur=IDX.get.call(s),keep=o.ul?o.ul.scrollTop:null,act=o.items&&o.items[o.act]?o.items[o.act].opt:null;
  let h="",i=0;const items=[];
  const add=(opt,grp)=>{if(opt.hidden||isPh(opt))return;
   const id=`ddo${o.n}-${i++}`,sub=opt.getAttribute("data-sub"),tag=opt.getAttribute("data-tag"),sel=opt.index===cur,dis=opt.disabled||!!(grp&&grp.disabled);
   h+=`<li id="${id}" class="ddo${sel?" sel":""}${dis?" dis":""}" role="option" aria-selected="${sel}"${dis?' aria-disabled="true"':""}><span class="ddn"><span class="ddm">${esc(txt(opt))}${tag?`<i class="ddg${/live/i.test(tag)?" live":""}">${esc(tag)}</i>`:""}</span>${sub?`<small>${esc(sub)}</small>`:""}</span><svg class="ddk" viewBox="0 0 16 12" aria-hidden="true"><path d="M1.5 6.5 6 10.5 14.5 1.5"/></svg></li>`;
   items.push({opt,dis})};
  [...s.children].forEach(c=>{if(c.tagName==="OPTGROUP"){const l=[...c.children].filter(x=>x.tagName==="OPTION"&&!x.hidden&&!isPh(x));if(!l.length)return;h+=`<li class="ddgh" role="presentation">${esc(c.label)}</li>`;l.forEach(x=>add(x,c))}else if(c.tagName==="OPTION")add(c)});
  o.ul.innerHTML=h||`<li class="ddgh" role="presentation">Nothing to choose</li>`;
  o.items=items.map((x,k)=>Object.assign(x,{li:o.ul.querySelector("#ddo"+o.n+"-"+k)}));
  let a=act?o.items.findIndex(x=>x.opt===act):-1;if(a<0)a=o.items.findIndex(x=>x.opt.index===cur&&!x.dis);if(a<0)a=o.items.findIndex(x=>!x.dis);
  setAct(a,keep===null);if(keep!==null)o.ul.scrollTop=keep;
 }
 function setAct(a,scroll){
  const o=open;if(!o)return;if(o.items[o.act]&&o.items[o.act].li)o.items[o.act].li.classList.remove("act");o.act=a;
  const it=o.items[a];if(!it){o.ul.removeAttribute("aria-activedescendant");return}
  it.li.classList.add("act");o.ul.setAttribute("aria-activedescendant",it.li.id);
  if(scroll){const u=o.ul,t=it.li.offsetTop,b=t+it.li.offsetHeight;if(t<u.scrollTop)u.scrollTop=t-8;else if(b>u.scrollTop+u.clientHeight)u.scrollTop=b-u.clientHeight+8}
 }
 function place(){
  const o=open;if(!o)return;const r=o.btn.getBoundingClientRect(),vw=D.documentElement.clientWidth,vh=window.innerHeight,p=o.pop;
  if(r.bottom<0||r.top>vh||!r.width)return close(false);   // its button went off the screen
  const w=Math.min(vw-16,Math.max(r.width,260));
  p.style.width=w+"px";p.style.left=Math.round(Math.min(Math.max(8,r.left),vw-8-w))+"px";p.style.maxHeight="none";
  const full=p.scrollHeight,below=vh-r.bottom-14,above=r.top-14,down=below>=Math.min(full,240)||below>=above,hgt=Math.max(Math.min(full,down?below:above,440),Math.min(full,140));
  p.style.maxHeight=hgt+"px";p.style.top=Math.round(down?r.bottom+6:r.top-6-hgt)+"px";p.classList.toggle("up",!down);
 }
 function show(s){
  close(false);const b=BTN.get(s);if(!b||b.disabled)return;
  const n=++uid,name=nameOf(s)||s.getAttribute("data-cap")||"",pop=D.createElement("div");
  pop.className="ddp";pop.innerHTML=`${name?`<p class="ddh" id="ddh${n}">${esc(name)}</p>`:""}<ul class="ddl" role="listbox" tabindex="-1"${name?` aria-labelledby="ddh${n}"`:""}></ul>`;
  D.body.appendChild(pop);open={sel:s,btn:b,pop,ul:pop.querySelector("ul"),items:[],act:-1,n,sig:sig(s)};
  b.setAttribute("aria-expanded","true");b.classList.add("on");paint();place();
  const it=open.items[open.act];if(it)open.ul.scrollTop=Math.max(0,it.li.offsetTop-open.ul.clientHeight/2+it.li.offsetHeight/2);
  open.ul.focus({preventScroll:true});
  if(RM())pop.classList.add("in");else requestAnimationFrame(()=>pop.classList.add("in"));
 }
 function close(focus){
  if(!open)return;const o=open;open=null;o.btn.setAttribute("aria-expanded","false");o.btn.classList.remove("on");
  o.pop.classList.remove("in");o.pop.classList.add("out");setTimeout(()=>o.pop.remove(),RM()?0:130);
  if(focus)refocus(o);
 }
 const refocus=o=>{let b=o.btn;if(!b.isConnected){const s=[...D.querySelectorAll("select")].find(x=>sig(x)===o.sig);b=s&&BTN.get(s)}if(b)b.focus({preventScroll:true})};
 function choose(a){
  const o=open;if(!o)return;const it=o.items[a];if(!it||it.dis)return;const s=o.sel,before=IDX.get.call(s);
  IDX.set.call(s,it.opt.index);close(false);sync(s);
  if(IDX.get.call(s)!==before){s.dispatchEvent(new Event("input",{bubbles:true}));s.dispatchEvent(new Event("change",{bubbles:true}))}
  refocus(o);
 }
 const step=(d,from)=>{const o=open,L=o.items.length;let a=from;for(let k=0;k<L;k++){a+=d;if(a<0||a>=L)return from;if(!o.items[a].dis)return a}return from};

 /* events */
 D.addEventListener("click",e=>{
  const b=e.target.closest&&e.target.closest(".ddb");
  if(b&&b._dd){e.preventDefault();if(open&&open.btn===b)return close(true);show(b._dd);if(open&&e.detail===0)open.pop.classList.add("hl");return}   // detail 0: Enter or Space
  if(open&&open.pop.contains(e.target)){const li=e.target.closest(".ddo");if(li){const a=open.items.findIndex(x=>x.li===li);if(a>=0)choose(a)}}
 });
 D.addEventListener("pointerdown",e=>{if(open&&!open.pop.contains(e.target)&&!open.btn.contains(e.target))close(false)},true);
 D.addEventListener("pointermove",e=>{if(!open||e.pointerType!=="mouse")return;const li=e.target.closest&&e.target.closest(".ddp .ddo");if(li){open.pop.classList.add("hl");const a=open.items.findIndex(x=>x.li===li);if(a>=0&&a!==open.act&&!open.items[a].dis)setAct(a,false)}});
 D.addEventListener("keydown",e=>{
  const b=e.target.closest&&e.target.closest(".ddb");
  if(b&&b._dd&&!open&&(e.key==="ArrowDown"||e.key==="ArrowUp")){e.preventDefault();show(b._dd);if(open)open.pop.classList.add("hl");return}
  if(!open||!open.pop.contains(e.target))return;const o=open,k=e.key;if(k!=="Escape"&&k!=="Tab")o.pop.classList.add("hl");
  if(k==="ArrowDown"||k==="ArrowUp"){e.preventDefault();return setAct(step(k==="ArrowDown"?1:-1,o.act),true)}
  if(k==="Home"||k==="End"){e.preventDefault();return setAct(k==="Home"?step(1,-1):step(-1,o.items.length),true)}
  if(k==="PageDown"||k==="PageUp"){e.preventDefault();let a=o.act;for(let i=0;i<6;i++)a=step(k==="PageDown"?1:-1,a);return setAct(a,true)}
  if(k==="Enter"||k===" "){e.preventDefault();return choose(o.act)}
  if(k==="Escape"){e.preventDefault();e.stopPropagation();return close(true)}
  if(k==="Tab"){e.preventDefault();return close(true)}
  if(k.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey){const t=Date.now();typed=(t-typedAt<700?typed:"")+k.toLowerCase();typedAt=t;
   const L=o.items.length,from=typed.length>1?Math.max(o.act,0):o.act+1;   // a new letter: the next item starting with it; more letters: keep matching from here
   for(let i=0;i<L;i++){const a=(from+i)%L,it=o.items[a];if(!it.dis&&txt(it.opt).toLowerCase().startsWith(typed))return setAct(a,true)}}
 },true);
 addEventListener("resize",()=>place());
 addEventListener("scroll",e=>{if(open&&!(e.target&&e.target.nodeType===1&&open.pop.contains(e.target)))place()},true);
 addEventListener("blur",()=>close(false));
 D.addEventListener("visibilitychange",()=>{if(D.hidden)close(false)});

 /* new selects (every re-render); changed options or disabled; an open list whose select was drawn again follows the new one */
 new MutationObserver(ms=>{
  for(const m of ms){
   const el=m.target.nodeType===1?m.target:m.target.parentElement;if(!el)continue;
   if(m.type==="attributes"){if(el.tagName==="SELECT")sync(el);continue}
   const s=el.closest("select");if(s){sync(s);continue}
   m.addedNodes.forEach(x=>{if(x.nodeType===1)scan(x)});
  }
  if(open&&!open.sel.isConnected){const l=[...D.querySelectorAll("select")].filter(x=>sig(x)===open.sig&&BTN.get(x));
   if(l.length===1){const o=open;o.btn=BTN.get(l[0]);o.sel=l[0];o.btn.setAttribute("aria-expanded","true");o.btn.classList.add("on");paint();place()}else close(false)}
 }).observe(D.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["disabled"]});
 scan(D.body||D.documentElement);
 window.EKDD={sync,close:()=>close(false)};
})();
