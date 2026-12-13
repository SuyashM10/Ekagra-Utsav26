/* EKAGRA UTSAV’26 - scoring site (/admin). Organisers pick an event, set its status, venue and teams, enter marks per round,
   add bonus lines and save. Saving writes to /api/admin; the public site reads /api/public and shows the change within ~10 s.
   Needs data.js (events, teams, powers), core.js (EK: ids, names) and scoring.js (EKS: the rules) loaded first. */
(()=>{
const $=s=>document.querySelector(s),esc=EK.esc,TN=TEAMS.filter(t=>!t.with).map(t=>t.n);   // teams scored on their own (with:"…" in data.js = marks entered under that team)
const clone=o=>JSON.parse(JSON.stringify(o));
const nm=e=>EK.nice(e.n);
const dlabel=d=>new Date(d+"T00:00:00").toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short"});
const dlong=d=>new Date(d+"T00:00:00").toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long"});
const store={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}};
const isX=id=>/^x/.test(id);
const meta=(id,rec)=>{const e=EK.byId[id];if(e)return{name:nm(e),cat:EK.cat(e),d:e.d,t:e.t,c:e.c};rec=rec||S.ev[id]||{};return{name:rec.name||"New points entry",cat:"Other points (not on the schedule)",d:rec.date||"",t:"",c:4}};
const newId=()=>"x"+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const blank=()=>({st:"up",venue:"",time:"",teams:TN.map(n=>({n,time:""})),rounds:[{name:"Round 1",time:"",live:false,who:null,sc:{}}],manual:false,place:{},bonus:[]});

let KEY="",S={ev:{},cfg:{}},cur=null,dirty=false,saving=false,clearArm=0,conflictRec=undefined,cfgDraft=null,tab="scores";

/* ---------- talking to the API ---------- */
async function api(method,body){
 const r=await fetch("/api/admin",{method,cache:"no-store",headers:Object.assign({"x-admin-key":KEY},body?{"Content-Type":"application/json"}:{}),body:body?JSON.stringify(body):undefined});
 let j={};try{j=await r.json()}catch(e){}
 if(r.status===401){logout("Wrong passcode. Please enter it again.");const e=new Error("Wrong passcode");e.silent=1;throw e}
 if(!r.ok&&r.status!==409)throw new Error(j.error||("The server answered "+r.status+". Try again."));
 j.status=r.status;return j;
}
async function refresh(){const j=await api("GET");S={ev:j.ev||{},cfg:j.cfg||{}}}
function toast(msg,bad){const t=$("#toast");t.textContent=msg;t.className="on"+(bad?" bad":"");clearTimeout(toast.t);toast.t=setTimeout(()=>t.className="",bad?6000:3500)}

/* ---------- login ---------- */
$("#lf").onsubmit=async e=>{e.preventDefault();KEY=$("#pw").value.trim();$("#le").textContent="Checking…";
 try{await api("POST",{action:"check"});store.set("ek-admin-key",$("#rem").checked?KEY:null);$("#le").textContent="";start()}
 catch(err){if(!err.silent)$("#le").textContent=err.message}};
function logout(msg){KEY="";store.set("ek-admin-key",null);$("#app").hidden=true;$("#bar").hidden=true;$("#out").hidden=true;$("#login").hidden=false;$("#pw").value="";$("#le").textContent=msg||""}
$("#out").onclick=()=>{if(dirty&&!confirm("You have unsaved changes. Log out anyway?"))return;dirty=false;logout("")};
async function start(){
 $("#login").hidden=true;$("#app").hidden=false;$("#out").hidden=false;
 try{await refresh()}catch(e){if(!e.silent)toast(e.message,1);return}
 renderPicker();$("#evs").value=defaultEvent();openEvent($("#evs").value);showTab("scores");
}
{const k=store.get("ek-admin-key");if(k){KEY=k;$("#le").textContent="Opening…";api("POST",{action:"check"}).then(()=>{$("#le").textContent="";start()}).catch(e=>{if(!e.silent)$("#le").textContent=e.message})}}

/* ---------- tabs ---------- */
document.querySelector(".tabs").onclick=e=>{const b=e.target.closest("[data-tab]");if(b)showTab(b.dataset.tab)};
function showTab(t){tab=t;document.querySelectorAll(".tabs button").forEach(b=>b.classList.toggle("on",b.dataset.tab===t));
 ["scores","powers","settings"].forEach(x=>$("#t-"+x).hidden=x!==t);$("#bar").hidden=t!=="scores";
 if(t!=="scores"){cfgDraft=Object.assign(EKS.cleanCfg(S.cfg),{rev:S.cfg.rev||0});SP.forEach(p=>{if(!(p.n in cfgDraft.powers))cfgDraft.powers[p.n]=p.team||""});t==="powers"?renderPowers():renderSettings()}}

/* ---------- event picker ---------- */
const mark=id=>{const r=S.ev[id];return!r?"":r.st==="live"?"● ":r.st==="done"?"✓ ":"◦ "};
function renderPicker(){
 const v=$("#evs").value||(cur&&cur.id),g={};EK.order.forEach(e=>(g[e.d]=g[e.d]||[]).push(e));
 const xs=Object.keys(S.ev).filter(isX);if(cur&&isX(cur.id)&&!xs.includes(cur.id))xs.push(cur.id);
 const xrec=id=>S.ev[id]||(cur&&cur.id===id?cur.rec:{});
 xs.sort((a,b)=>(xrec(a).date||"").localeCompare(xrec(b).date||"")||(xrec(a).name||"").localeCompare(xrec(b).name||""));
 $("#evs").innerHTML=`<optgroup label="Other points (not on the schedule)">${xs.map(id=>`<option value="${id}">${mark(id)}${esc(xrec(id).name||"New points entry")}${xrec(id).date?" — "+dlabel(xrec(id).date):""}</option>`).join("")}<option value="__new">+ New points entry (money collection, cheering…)</option></optgroup>`+Object.keys(g).map(d=>`<optgroup label="${dlabel(d)}">${g[d].map(e=>`<option value="${e.id}">${mark(e.id)}${esc(nm(e))} — ${esc(EK.cat(e))}</option>`).join("")}</optgroup>`).join("");
 if(v)$("#evs").value=v;
}
function defaultEvent(){const live=EK.order.find(e=>S.ev[e.id]&&S.ev[e.id].st==="live");if(live)return live.id;
 const today=new Date().toLocaleDateString("en-CA");return(EK.order.find(e=>e.d>=today)||EK.order[0]).id}
$("#evs").onchange=()=>{const v=$("#evs").value;if(v!=="__new")return openEvent(v);
 if(dirty&&cur&&!confirm("You have unsaved changes for "+meta(cur.id,cur.rec).name+". Discard them?")){$("#evs").value=cur.id;return}
 const name=(prompt("Name of the points entry, e.g. Cheering (10 Dec) or Batch Money Collection for EKAGRA’26")||"").trim();
 if(!name){$("#evs").value=cur?cur.id:"";return}
 const r=blank();Object.assign(r,{custom:true,name:name.slice(0,80),date:new Date().toLocaleDateString("en-CA"),pm:"marks",st:"done",rounds:[{name:"Points",time:"",live:false,who:null,sc:{}}]});
 dirty=false;cur={id:newId(),rev:0,rec:r};conflictRec=undefined;clearArm=0;renderPicker();$("#evs").value=cur.id;setDirty(true);renderEvent();scrollTo({top:0})};

function openEvent(id){
 if(dirty&&cur&&cur.id!==id&&!confirm("You have unsaved changes for "+meta(cur.id,cur.rec).name+". Discard them?")){$("#evs").value=cur.id;return}
 if(!EK.byId[id]&&!S.ev[id])return;
 const saved=S.ev[id];
 cur={id,rev:saved?saved.rev||0:0,rec:saved?clone(saved):blank()};delete cur.rec.rev;delete cur.rec.at;
 {const r=cur.rec,keep=n=>TN.includes(n);   // drop lines for teams now counted under another team (saved before with:"…" was set)
  r.teams=r.teams.filter(t=>keep(t.n));r.rounds.forEach(x=>{if(Array.isArray(x.who))x.who=x.who.filter(keep);Object.keys(x.sc||{}).forEach(n=>{if(!keep(n))delete x.sc[n]})});Object.keys(r.place||{}).forEach(n=>{if(!keep(n))delete r.place[n]})}
 conflictRec=undefined;clearArm=0;setDirty(false);renderEvent();scrollTo({top:0});
}
function setDirty(v){dirty=v;const s=$("#bs"),saved=cur&&S.ev[cur.id];
 s.className=v?"dirty":"";s.textContent=v?"Unsaved changes":saved?"Saved "+new Date(saved.at).toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"}):"Nothing saved for this event yet"}
addEventListener("beforeunload",e=>{if(dirty){e.preventDefault();e.returnValue=""}});

/* ---------- event editor ---------- */
const hasTeam=n=>cur.rec.teams.some(t=>t.n===n);
const plays=(x,n)=>!Array.isArray(x.who)||x.who.includes(n);
const HINT={up:"Not started. Teams, venue and time can be set now.",live:"Shows on the LIVE tab. Tick ‘Live now’ on the round being played.",done:"Final. Its points now count in the tournament standings."};
function renderEvent(){
 const r=cur.rec,e=meta(cur.id,r),X=isX(cur.id);
 const banner=conflictRec!==undefined?`<div class="banner"><b>Someone else saved this event</b>${conflictRec&&conflictRec.at?" at "+new Date(conflictRec.at).toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"}):""} while you were editing.<br><button class="btn" data-act="cload">Load their version</button><button class="btn" data-act="cmine">Save mine over it</button></div>`:"";
 $("#ed").innerHTML=banner+`
 <div class="card"><div class="eh"><h2>${esc(e.name)}</h2><p>${esc(e.cat)}${!X&&e.d?" · "+dlong(e.d):""}${e.t?" · "+esc(e.t):""}</p></div>
  ${X?`<label>Name<input data-f="cname" value="${esc(r.name)}" maxlength="80" placeholder="e.g. Cheering (10 Dec)"></label><label>Date<input type="date" data-f="cdate" value="${esc(r.date)}"></label><p class="hint">Shown in STANDINGS like an event, but not on the schedule.</p>`:""}
  <div class="seg" role="group" aria-label="Event status">${[["up","Upcoming"],["live","Live now"],["done","Completed"]].map(([v,t])=>`<button data-act="st" data-v="${v}" class="${r.st===v?"on "+v:""}" aria-pressed="${r.st===v}">${t}</button>`).join("")}</div>
  <p class="hint">${HINT[r.st]}</p></div>
 ${X?"":`<div class="card"><h3>On the schedule card</h3>
  <label>Venue<input data-f="venue" value="${esc(r.venue)}" placeholder="${e.c===5?"Online":"e.g. Main Auditorium"}" maxlength="120"></label>
  <label>Time<input data-f="time" value="${esc(r.time)}" placeholder="${esc(e.t||"e.g. 10:00 AM – 1:00 PM")}" maxlength="60"></label>
  <p class="hint">Leave Time empty to keep the time printed in the schedule.</p></div>`}
 <div class="card"><h3>Teams taking part</h3>
  <div class="chips">${TN.map(n=>`<button data-act="team" data-n="${esc(n)}" class="chip ${hasTeam(n)?"on":""}" aria-pressed="${hasTeam(n)}">${esc(n)}</button>`).join("")}</div>
  ${X?"":r.teams.length?r.teams.map(t=>`<label class="row"><span>${esc(t.n)}</span><input type="time" data-f="ttime" data-n="${esc(t.n)}" value="${esc(t.time)}" aria-label="${esc(t.n)} time"></label>`).join("")+`<p class="hint">Times are optional, e.g. each team’s slot.</p>`:`<p class="hint">Tap the teams that take part.</p>`}</div>
 <div class="card"><h3>Rounds and marks</h3>
  ${r.rounds.map(roundHTML).join("")||`<p class="hint">No rounds yet.</p>`}
  <button class="btn" data-act="addr">+ Add round</button>
  <p class="hint">For a match, add a round per match and pick the two teams under ‘Who plays’.</p></div>
 <div class="card"><h3>Result</h3><div id="res" class="reswrap"></div>
  <label class="chk"><input type="checkbox" data-act="pm" ${r.pm==="marks"?"checked":""}> The marks entered are the points (no placing points)</label>
  <label class="chk"><input type="checkbox" data-act="manual" ${r.manual?"checked":""}> Set placings by hand (knockouts, or to break a tie)</label></div>
 <div class="card"><h3>Bonus points</h3><p class="hint">Jackpots, Double Dhamaka, transfers, penalties. Use a minus sign to take points away.</p>
  ${r.bonus.map(bonusHTML).join("")}
  <button class="btn" data-act="addb">+ Add bonus line</button></div>
 <div class="card danger"><h3>Start over</h3><button class="btn warn" data-act="clear">${clearArm?"Tap again to delete everything saved for this "+(X?"entry":"event"):X?"Delete this points entry":"Clear this event"}</button></div>`;
 renderResult();
}
function roundHTML(x,i){
 const r=cur.rec,on=r.teams.filter(t=>plays(x,t.n));
 return `<div class="rd ${x.live?"live":""}">
  <div class="rh"><input data-f="rname" data-r="${i}" value="${esc(x.name)}" placeholder="Round ${i+1}" aria-label="Round name" maxlength="60"><input type="time" data-f="rtime" data-r="${i}" value="${esc(x.time)}" aria-label="Round time"><button class="x" data-act="rdel" data-r="${i}" aria-label="Remove round">×</button></div>
  <label class="chk"><input type="checkbox" data-act="rlive" data-r="${i}" ${x.live?"checked":""}> Live now (shown on the LIVE tab)</label>
  ${r.teams.length?`<div class="who"><span>Who plays:</span>${r.teams.map(t=>`<button data-act="who" data-r="${i}" data-n="${esc(t.n)}" class="chip sm ${plays(x,t.n)?"on":""}" aria-pressed="${plays(x,t.n)}">${esc(t.n)}</button>`).join("")}</div>`:""}
  <div class="scs">${on.map(t=>`<label class="row"><span>${esc(t.n)}</span><input type="number" inputmode="decimal" step="any" data-f="sc" data-r="${i}" data-n="${esc(t.n)}" value="${x.sc&&x.sc[t.n]!=null?x.sc[t.n]:""}" placeholder="marks" aria-label="${esc(t.n)} marks"></label>`).join("")||`<p class="hint">${r.teams.length?"Pick who plays in this round.":"Choose the teams taking part first."}</p>`}</div></div>`;
}
const bonusHTML=(b,i)=>`<div class="bn"><select data-f="bn" data-b="${i}" aria-label="Team">${["",...TN].map(n=>`<option value="${esc(n)}" ${b.n===n?"selected":""}>${n?esc(n):"Team…"}</option>`).join("")}</select><input type="number" step="any" data-f="bp" data-b="${i}" value="${b.pts==null?"":b.pts}" placeholder="± points" aria-label="Points"><input data-f="bnote" data-b="${i}" value="${esc(b.note)}" list="notes" placeholder="Reason, e.g. Jackpot" maxlength="120" aria-label="Reason"><button class="x" data-act="bdel" data-b="${i}" aria-label="Remove bonus line">×</button></div>`;
function renderResult(){
 const box=$("#res");if(!box)return;const r=cur.rec,cfg=EKS.cfgOf(S.cfg),H=EKS.hiddenTeam(cfg),c=EKS.computeEvent(r,cfg);
 if(!r.teams.length){box.innerHTML=`<p class="hint">Choose the teams taking part.</p>`;return}
 const one=r.rounds.length===1;   // one round: its marks are the total, so no separate Total column
 const sel=x=>`<select data-f="place" data-n="${esc(x.n)}" aria-label="${esc(x.n)} placing"><option value="">–</option>${r.teams.map((_,i)=>`<option value="${i+1}" ${+r.place[x.n]===i+1?"selected":""}>${i+1}</option>`).join("")}</select>`;
 box.innerHTML=`<table class="res"><thead><tr><th>#</th><th>Team</th>${r.rounds.map((x,i)=>`<th>${esc(x.name||"R"+(i+1))}</th>`).join("")}${one?"":"<th>Total</th>"}<th>Points</th></tr></thead><tbody>${c.rows.map(x=>`<tr><td>${r.manual?sel(x):x.rank?EK.ord(x.rank):"–"}</td><td>${esc(x.n)}${x.n===H?'<span class="tag">hidden on site</span>':""}</td>${x.sc.map(v=>`<td>${v==="x"?'<span class="mut">—</span>':v==null?"":EK.fmt(v)}</td>`).join("")}${one?"":`<td><b>${x.has?EK.fmt(x.total):""}</b></td>`}<td>${EK.fmt(x.pts)}${x.bonus?`<small> (${x.bonus>0?"+":""}${EK.fmt(x.bonus)})</small>`:""}</td></tr>`).join("")}</tbody></table>
 <p class="hint">${r.pm==="marks"||cfg.mode==="marks"?"Points = the marks entered":"Points by placing: "+cfg.pts.slice(0,4).map((p,i)=>EK.ord(i+1)+" "+p).join(", ")} (+ bonus lines).${c.done?"":" They count in the standings once the event is marked Completed."}</p>`;
}

/* ---------- editing ---------- */
const ed=$("#ed");
ed.addEventListener("click",e=>{const b=e.target.closest("[data-act]");if(!b||b.tagName==="INPUT")return;act(b.dataset.act,b)});
ed.addEventListener("change",e=>{const t=e.target;if(t.matches("input[type=checkbox][data-act]"))act(t.dataset.act,t);else if(t.matches("select[data-f]"))field(t)});
ed.addEventListener("input",e=>{if(e.target.matches("input[data-f]"))field(e.target)});
function act(a,el){
 const r=cur.rec,i=+el.dataset.r,n=el.dataset.n;
 if(a==="cload"){cur.rec=conflictRec?clone(conflictRec):blank();cur.rev=conflictRec?conflictRec.rev:0;delete cur.rec.rev;delete cur.rec.at;if(conflictRec)S.ev[cur.id]=conflictRec;else delete S.ev[cur.id];conflictRec=undefined;setDirty(false);renderPicker();return renderEvent()}
 if(a==="cmine"){cur.rev=conflictRec?conflictRec.rev:0;conflictRec=undefined;renderEvent();return save()}
 if(a==="clear"){if(!clearArm){clearArm=setTimeout(()=>{clearArm=0;if(cur)renderEvent()},5000);return renderEvent()}clearTimeout(clearArm);clearArm=0;return clearEvent()}
 if(a==="st"){r.st=el.dataset.v;if(r.st==="done")r.rounds.forEach(x=>x.live=false)}
 else if(a==="team"){if(hasTeam(n)){r.teams=r.teams.filter(t=>t.n!==n);r.rounds.forEach(x=>{if(x.sc)delete x.sc[n];if(Array.isArray(x.who))x.who=x.who.filter(w=>w!==n)});delete r.place[n]}
  else{r.teams.push({n,time:""});r.teams.sort((a,b)=>TN.indexOf(a.n)-TN.indexOf(b.n))}}
 else if(a==="addr")r.rounds.push({name:"Round "+(r.rounds.length+1),time:"",live:false,who:null,sc:{}});
 else if(a==="rdel"){const x=r.rounds[i];if(x&&Object.keys(x.sc||{}).length&&!confirm("Remove "+(x.name||"this round")+" and its marks?"))return;r.rounds.splice(i,1)}
 else if(a==="rlive"){r.rounds[i].live=el.checked;if(el.checked&&r.st!=="live")r.st="live"}
 else if(a==="who"){const x=r.rounds[i],all=r.teams.map(t=>t.n);let w=Array.isArray(x.who)?x.who.slice():all.slice();
  if(w.includes(n)){w=w.filter(v=>v!==n);if(x.sc)delete x.sc[n]}else w.push(n);
  w=all.filter(v=>w.includes(v));x.who=w.length===all.length?null:w}
 else if(a==="pm"){r.pm=el.checked?"marks":"";setDirty(true);return renderResult()}
 else if(a==="manual"){r.manual=el.checked;if(r.manual&&!Object.keys(r.place).length)EKS.computeEvent(r,S.cfg).rows.forEach(x=>{if(x.rank)r.place[x.n]=x.rank});setDirty(true);return renderResult()}
 else if(a==="addb")r.bonus.push({n:"",pts:null,note:""});
 else if(a==="bdel")r.bonus.splice(+el.dataset.b,1);
 else return;
 setDirty(true);renderEvent();
}
function field(t){
 const r=cur.rec,f=t.dataset.f,v=t.value,i=+t.dataset.r,n=t.dataset.n,b=r.bonus[+t.dataset.b];
 if(f==="venue"||f==="time")r[f]=v;
 else if(f==="cname"){r.name=v;renderPicker()}else if(f==="cdate"){r.date=v;renderPicker()}
 else if(f==="ttime"){const x=r.teams.find(x=>x.n===n);if(x)x.time=v}
 else if(f==="rname")r.rounds[i].name=v;
 else if(f==="rtime")r.rounds[i].time=v;
 else if(f==="sc"){const x=r.rounds[i];x.sc=x.sc||{};if(v===""||!isFinite(+v))delete x.sc[n];else x.sc[n]=+v}
 else if(f==="place"){if(v)r.place[n]=+v;else delete r.place[n]}
 else if(f==="bn")b.n=v;else if(f==="bp")b.pts=v===""||!isFinite(+v)?null:+v;else if(f==="bnote")b.note=v;
 setDirty(true);renderResult();
}

/* ---------- saving ---------- */
$("#save").onclick=()=>save();
async function save(){
 if(!cur||saving)return;
 if(isX(cur.id)&&!(cur.rec.name||"").trim())return toast("Give this points entry a name.",1);
 const bad=cur.rec.bonus.find(b=>!b.n||b.pts==null);if(bad)return toast("Each bonus line needs a team and points (or remove it).",1);
 saving=true;$("#save").disabled=true;$("#bs").textContent="Saving…";
 try{const j=await api("POST",{action:"saveEvent",id:cur.id,rec:cur.rec,rev:cur.rev});
  if(j.status===409){conflictRec=j.rec||null;renderEvent();setDirty(true);return toast("Not saved: someone else changed this event. Choose what to keep.",1)}
  S.ev[cur.id]=j.rec;cur.rev=j.rec.rev;cur.rec=clone(j.rec);delete cur.rec.rev;delete cur.rec.at;
  setDirty(false);renderPicker();renderEvent();toast("Saved. The website shows it within about 10 seconds.");
 }catch(e){if(!e.silent){toast(e.message,1);setDirty(true)}}
 finally{saving=false;$("#save").disabled=false}
}
async function clearEvent(){
 try{const j=await api("POST",{action:"clearEvent",id:cur.id,rev:cur.rev});
  if(j.status===409){conflictRec=j.rec||null;renderEvent();return toast("Not cleared: someone else changed this event just now.",1)}
  delete S.ev[cur.id];dirty=false;
  if(isX(cur.id)){cur=null;renderPicker();$("#evs").value=defaultEvent();openEvent($("#evs").value);return toast("Points entry deleted.")}
  renderPicker();openEvent(cur.id);toast("Cleared. Nothing is saved for this event now.");
 }catch(e){if(!e.silent)toast(e.message,1)}
}
// pick up other organisers' saves while nothing is being edited here
setInterval(async()=>{if(!KEY||document.hidden||dirty||saving||tab!=="scores")return;
 try{const before=cur&&S.ev[cur.id]?S.ev[cur.id].rev:0;await refresh();renderPicker();const now=cur&&S.ev[cur.id]?S.ev[cur.id].rev:0;if(cur&&now!==before)openEvent(cur.id)}catch(e){}},20000);

/* ---------- superpowers and points rule ---------- */
function renderPowers(){const c=cfgDraft;
 $("#t-powers").innerHTML=`<div class="card"><h3>Superpowers</h3><p class="hint">The team chosen here appears under “Allotted to” on the website.</p>
 ${SP.map(p=>`<label class="row pw"><span>${esc(p.n)}<small>${esc(p.e)}</small></span><select data-pw="${esc(p.n)}"><option value="">Not allotted</option>${TN.map(n=>`<option value="${esc(n)}" ${c.powers[p.n]===n?"selected":""}>${esc(n)}</option>`).join("")}</select></label>${p.n==="ENIGMA"?`<label class="chk"><input type="checkbox" id="enig" ${c.enigma?"checked":""}> Enigma is active: hide ${esc(c.powers.ENIGMA||"the holder")}’s scores on the website</label>`:""}`).join("")}
 <button class="btn pri" data-cfg="save">Save superpowers</button></div>`}
function renderSettings(){const c=cfgDraft;
 $("#t-settings").innerHTML=`<div class="card"><h3>How teams earn tournament points</h3>
 <label class="chk"><input type="radio" name="mode" value="placing" ${c.mode!=="marks"?"checked":""}> By placing in each completed event</label>
 <div class="pts">${Array.from({length:8},(_,i)=>`<label>${EK.ord(i+1)}<input type="number" step="any" data-pt="${i}" value="${c.pts[i]==null?0:c.pts[i]}"></label>`).join("")}</div>
 <label class="chk"><input type="radio" name="mode" value="marks" ${c.mode==="marks"?"checked":""}> Add up each team’s total marks</label>
 <p class="hint">Bonus lines are added on top either way. Saving recalculates every event and the standings at once.</p>
 <button class="btn pri" data-cfg="save">Save points rule</button></div>
 <div class="card"><h3>Passcode</h3><p class="hint">To change it: Vercel → this project → Settings → Environment Variables → ADMIN_PASSCODE, then redeploy. Everyone using the old passcode is logged out.</p></div>`}
["#t-powers","#t-settings"].forEach(s=>{const el=$(s);
 el.addEventListener("change",e=>{const t=e.target,c=cfgDraft;
  if(t.dataset.pw!==undefined){c.powers[t.dataset.pw]=t.value;if(t.dataset.pw==="ENIGMA")renderPowers()}
  else if(t.id==="enig")c.enigma=t.checked;else if(t.name==="mode")c.mode=t.value;else if(t.dataset.pt!==undefined)c.pts[+t.dataset.pt]=t.value===""?0:+t.value});
 el.addEventListener("click",async e=>{if(!e.target.closest("[data-cfg]"))return;
  if(cfgDraft.enigma&&!cfgDraft.powers.ENIGMA)return toast("Choose who holds Enigma before switching it on.",1);
  try{const j=await api("POST",{action:"saveConfig",cfg:cfgDraft,rev:cfgDraft.rev});
   if(j.status===409){S.cfg=j.cfg||{};showTab(tab);return toast("Someone else changed these settings just now. They are reloaded: make your change again.",1)}
   S.cfg=j.cfg;showTab(tab);toast("Saved. The website updates within about 10 seconds.")}catch(err){if(!err.silent)toast(err.message,1)}});
});
})();
