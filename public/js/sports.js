/* EKAGRA UTSAV’26 - match scoreboards for the Simhastra sports (score site: entry; main site: LIVE tab and event cards).
   A match is two teams with a score kept the way the sport keeps it, or, for a race, a list of entries with a time or distance.
   Defaults follow the Simhastra rulebook; each match stores its own numbers (overs, set points, games), so they can be changed.
   Not here: e-sports, the marathon and the indoor games (scored on the event's card only); Cheerleading and Battle Dance use marks.
   Used in the browser (EKM) and by the API (require). */
(function(root,factory){if(typeof module==="object"&&module.exports)module.exports=factory();else root.EKM=factory()})(this,function(){
"use strict";
const ATH=["100 m · Men","100 m · Women","200 m · Men","200 m · Women","400 m · Men","400 m · Women","800 m · Women","1500 m · Men",
 "4 × 100 m relay · Men","4 × 100 m relay · Women","4 × 100 m mixed relay","Long jump · Men","Long jump · Women","Shot put · Men","Shot put · Women",
 "Discus throw · Men","Discus throw · Women","Javelin throw · Men","Javelin throw · Women"];
const SWIM=["25 m stroke · Men","25 m freestyle · Women","50 m freestyle · Men","2 × 50 m relay · Men","2 × 50 m relay · Women","4 × 25 m mixed relay"];
/* k: cricket | pts (a running score) | sets | tennis | race.  per/perF: periods for regular matches / finals.  F = the final's value */
const SPORTS={
 cricket:{n:"Cricket",k:"cricket"},
 basketball:{n:"Basketball",k:"pts",unit:"Points",btn:[1,2,3],per:["1st half","2nd half"],perF:["Q1","Q2","Q3","Q4"]},
 football:{n:"Football",k:"pts",unit:"Goals",btn:[1],per:["1st half","2nd half"],pens:1},
 kabaddi:{n:"Kabaddi",k:"pts",unit:"Points",btn:[1,2,3],per:["1st half","2nd half"]},
 khokho:{n:"Kho-Kho",k:"pts",unit:"Points",btn:[1,2],per:["1st half","2nd half"],perF:["Innings 1 · 1st half","Innings 1 · 2nd half","Innings 2 · 1st half","Innings 2 · 2nd half"]},
 dodgeball:{n:"Dodgeball",k:"pts",unit:"Eliminations",btn:[1],per:["1st half","2nd half"],perF:["Q1","Q2","Q3","Q4"]},
 volleyball:{n:"Volleyball",k:"sets",to:21,bo:1,toF:15,boF:3},
 throwball:{n:"Throwball",k:"sets",to:21,bo:1,toF:21,boF:1},
 tennikoit:{n:"Tennikoit",k:"sets",to:21,bo:1,toF:21,boF:3},
 tennis:{n:"Tennis",k:"tennis",first:3,firstF:4,divs:["Men’s singles","Women’s singles","Mixed doubles"]},
 athletics:{n:"Athletics",k:"race",races:ATH},
 swimming:{n:"Swimming",k:"race",races:SWIM},
 ironman:{n:"Iron-man/woman",k:"race",races:["Iron-man","Iron-woman"]},
};
/* the sport of a Simhastra event, from its name in data.js ("" = no match scoreboard) */
function sportOf(name){
 const n=String(name||"").toLowerCase().trim();
 return /^cricket/.test(n)?"cricket":/^basketball/.test(n)?"basketball":/^football/.test(n)?"football":/^kab+a?d+i/.test(n)?"kabaddi":
  /^kho/.test(n)?"khokho":/^dodgeball/.test(n)?"dodgeball":/^volleyball/.test(n)?"volleyball":/^throwball/.test(n)?"throwball":
  /^tennikoit/.test(n)?"tennikoit":/^tennis$/.test(n)?"tennis":/^athletics/.test(n)?"athletics":/^swimming/.test(n)?"swimming":/^iron/.test(n)?"ironman":"";
}
const isFinal=name=>/final/i.test(name||"")&&!/semi|quarter|pre/i.test(name||"");
const distance=name=>/jump|put|throw|discus|javelin/i.test(name||"");
/* a new match with the rulebook's defaults; div = "Men"/"Women"/…, fin = the final */
function newMatch(sp,o){
 const S=SPORTS[sp],m={sp,ev:o.ev,name:o.name||"",div:o.div||"",fin:!!o.fin,st:"up",note:""};
 if(S.k==="race"){m.sc={unit:distance(m.name)?"m":"time",r:[]};return m}
 m.a=o.a||"";m.b=o.b||"";
 if(S.k==="cricket")m.sc={ov:/^w|girl/i.test(m.div)?(m.fin?5:3):(m.fin?8:6),bat:"a",i:0,inn:[{r:0,w:0,b:0},{r:0,w:0,b:0}]};
 if(S.k==="pts")m.sc={a:0,b:0,per:((m.fin&&S.perF)||S.per)[0],pa:null,pb:null};
 if(S.k==="sets")m.sc={to:m.fin?S.toF:S.to,bo:m.fin?S.boF:S.bo,s:[[0,0]]};
 if(S.k==="tennis")m.sc={first:m.fin?S.firstF:S.first,g:[0,0],p:[0,0]};
 return m;
}
const periods=m=>{const S=SPORTS[m.sp];return(m.fin&&S.perF)||S.per||[]};

/* ---------- cleaning (the API stores only what this returns) ---------- */
const obj=v=>v&&typeof v==="object"&&!Array.isArray(v)?v:{};
const str=(v,n)=>String(v==null?"":v).replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,n);
const int=(v,lo,hi,d)=>{const x=Math.round(+v);return Number.isFinite(x)?Math.min(hi,Math.max(lo,x)):d};
function clean(m){
 m=obj(m);const S=SPORTS[m.sp];if(!S)return null;
 const o={sp:m.sp,ev:str(m.ev,12),name:str(m.name,60),div:str(m.div,30),fin:!!m.fin,st:["up","live","done"].includes(m.st)?m.st:"up",note:str(m.note,120)};
 if(!/^e[0-9a-z]{1,10}$/.test(o.ev))return null;
 const s=obj(m.sc);
 if(S.k==="race"){o.sc={unit:s.unit==="m"?"m":"time",r:(Array.isArray(s.r)?s.r:[]).slice(0,60).map(x=>({n:str(obj(x).n,60),p:str(obj(x).p,60),v:str(obj(x).v,20)})).filter(x=>x.n)};return o}
 o.a=str(m.a,60);o.b=str(m.b,60);
 if(S.k==="cricket"){const inn=Array.isArray(s.inn)?s.inn:[];
  o.sc={ov:int(s.ov,1,50,6),bat:s.bat==="b"?"b":"a",i:s.i===1?1:0,inn:[0,1].map(i=>{const x=obj(inn[i]);return{r:int(x.r,0,9999,0),w:int(x.w,0,10,0),b:int(x.b,0,600,0)}})}}
 if(S.k==="pts")o.sc={a:int(s.a,-999,9999,0),b:int(s.b,-999,9999,0),per:str(s.per,40),pa:s.pa==null||s.pa===""?null:int(s.pa,0,99,0),pb:s.pb==null||s.pb===""?null:int(s.pb,0,99,0)};
 if(S.k==="sets"){const l=(Array.isArray(s.s)?s.s:[]).slice(0,7).map(x=>Array.isArray(x)?[int(x[0],0,99,0),int(x[1],0,99,0)]:[0,0]);
  o.sc={to:int(s.to,1,99,21),bo:[1,3,5].includes(+s.bo)?+s.bo:1,s:l.length?l:[[0,0]]}}
 if(S.k==="tennis"){const g=Array.isArray(s.g)?s.g:[],p=Array.isArray(s.p)?s.p:[];o.sc={first:int(s.first,1,9,3),g:[int(g[0],0,20,0),int(g[1],0,20,0)],p:[int(p[0],0,3,0),int(p[1],0,3,0)]}}
 return o;
}

/* ---------- reading a score ---------- */
const ovs=b=>Math.floor(b/6)+(b%6?"."+(b%6):"");
const plural=(n,w)=>n+" "+w+(n===1?"":"s");
const setWin=(x,to)=>(x[0]>=to||x[1]>=to)&&Math.abs(x[0]-x[1])>=2?(x[0]>x[1]?0:1):-1;
function setsWon(sc){const w=[0,0];sc.s.forEach(x=>{const k=setWin(x,sc.to);if(k>=0)w[k]++});return w}
function parseV(v,unit){   // "12.84" s, "1:05.32" = 65.32 s; distances in metres
 const t=String(v||"").trim();if(!t)return null;
 if(unit==="m"){const x=parseFloat(t);return Number.isFinite(x)?x:null}
 if(!/^\d+(:\d{1,2}){0,2}(\.\d+)?$/.test(t))return null;
 return t.split(":").reduce((a,p)=>a*60+parseFloat(p),0);
}
/* everything a scoreboard shows: sides (two teams), innings (cricket), sets, rows (race), text (result or state), win ("a"/"b") */
function info(m){
 const S=SPORTS[m.sp]||{},sc=m.sc||{},N=k=>m[k]||(k==="a"?"Team A":"Team B"),o={k:S.k,win:"",text:""};
 if(m.h)return Object.assign(o,{hidden:true,text:"Score hidden (Enigma)"});
 if(S.k==="cricket"){
  const first=sc.bat==="b"?"b":"a",second=first==="a"?"b":"a",max=sc.ov*6,[I1,I2]=sc.inn,over=x=>x.w>=10||x.b>=max;
  o.inn=[{t:first,n:N(first),r:I1.r,w:I1.w,ov:ovs(I1.b),done:over(I1)||sc.i===1},{t:second,n:N(second),r:I2.r,w:I2.w,ov:ovs(I2.b),done:over(I2),on:sc.i===1}];
  o.sides=[{t:"a",s:sc.inn[first==="a"?0:1]},{t:"b",s:sc.inn[first==="a"?1:0]}].map(x=>({n:N(x.t),main:x.s.r+"/"+x.s.w}));
  if(sc.i===1){const need=I1.r+1-I2.r,left=max-I2.b;
   if(I2.r>I1.r){o.win=second;o.text=N(second)+" won by "+plural(10-I2.w,"wicket")}
   else if(over(I2)||m.st==="done"){if(I2.r===I1.r)o.text="Match tied";else{o.win=first;o.text=N(first)+" won by "+plural(I1.r-I2.r,"run")}}
   else o.text=N(second)+" need "+plural(need,"run")+" from "+plural(left,"ball");}
  else if(over(I1))o.text="Innings break · "+N(second)+" need "+plural(I1.r+1,"run")+" to win";
  else if(m.st!=="up")o.text=N(first)+" batting · "+ovs(I1.b)+" of "+sc.ov+" overs";
  return o;
 }
 if(S.k==="race"){
  const r=(sc.r||[]).map(x=>Object.assign({},x,{val:x.h?null:parseV(x.v,sc.unit)}));
  const ok=r.filter(x=>x.val!=null).sort((a,b)=>sc.unit==="m"?b.val-a.val:a.val-b.val);
  ok.forEach((x,i)=>x.rank=i&&ok[i-1].val===x.val?ok[i-1].rank:i+1);
  o.rows=ok.concat(r.filter(x=>x.val==null));o.unit=sc.unit;
  if(ok.length)o.text=(m.st==="done"?"Winner: ":"Leading: ")+ok.filter(x=>x.rank===1).map(x=>x.n+(x.p?" ("+x.p+")":"")).join(", ");
  return o;
 }
 if(S.k==="pts"){
  o.sides=[{n:N("a"),main:String(sc.a)},{n:N("b"),main:String(sc.b)}];o.mid=sc.per||"";o.unit=S.unit;
  const pens=sc.pa!=null&&sc.pb!=null;if(pens)o.pens=sc.pa+" – "+sc.pb;
  if(m.st==="done"){const d=sc.a-sc.b||(pens?sc.pa-sc.pb:0);
   if(d)o.win=d>0?"a":"b";o.text=d?N(o.win)+" won "+(sc.a!==sc.b?Math.max(sc.a,sc.b)+" – "+Math.min(sc.a,sc.b):"on penalties "+Math.max(sc.pa,sc.pb)+" – "+Math.min(sc.pa,sc.pb)):"Draw";}
  return o;
 }
 if(S.k==="sets"){
  const w=setsWon(sc),need=Math.ceil(sc.bo/2),cur=sc.s[sc.s.length-1];
  o.sets=sc.s.map(x=>x.slice());o.bo=sc.bo;o.setsWon=w;
  o.sides=sc.bo>1?[{n:N("a"),main:String(w[0]),sub:String(cur[0])},{n:N("b"),main:String(w[1]),sub:String(cur[1])}]:[{n:N("a"),main:String(cur[0])},{n:N("b"),main:String(cur[1])}];
  if(w[0]>=need||w[1]>=need){o.win=w[0]>w[1]?"a":"b";o.text=N(o.win)+" won "+(sc.bo>1?Math.max(...w)+" – "+Math.min(...w)+" ("+sc.s.filter(x=>x[0]||x[1]).map(x=>x[0]+"–"+x[1]).join(", ")+")":Math.max(...cur)+" – "+Math.min(...cur))}
  else if(m.st!=="up"&&sc.bo>1)o.text="Set "+sc.s.length+" · "+cur[0]+" – "+cur[1];
  o.mid=sc.bo>1?"SETS":"";
  return o;
 }
 if(S.k==="tennis"){
  const L=["0","15","30","40"];
  o.sides=[{n:N("a"),main:String(sc.g[0]),sub:L[sc.p[0]]},{n:N("b"),main:String(sc.g[1]),sub:L[sc.p[1]]}];o.mid="GAMES";
  if(sc.g[0]>=sc.first||sc.g[1]>=sc.first){o.win=sc.g[0]>sc.g[1]?"a":"b";o.text=N(o.win)+" won "+Math.max(...sc.g)+" – "+Math.min(...sc.g)+" (games)"}
  else if(m.st!=="up")o.text="Games "+sc.g[0]+" – "+sc.g[1]+" · "+(sc.p[0]===3&&sc.p[1]===3?"Deciding point":L[sc.p[0]]+" – "+L[sc.p[1]]);
  return o;
 }
 return o;
}
/* one line for lists: "Centaurians 156/4 · Valerians 142/8" or "Centaurians 34 – 28 Valerians" */
function line(m){
 const i=info(m),S=SPORTS[m.sp]||{};
 if(i.hidden)return(m.a&&m.b?m.a+" vs "+m.b+" · ":"")+i.text;
 if(S.k==="race")return i.rows.length?i.text:"";
 if(m.st==="up")return(m.a||"Team A")+" vs "+(m.b||"Team B");
 if(S.k==="cricket")return i.inn.filter(x=>x.done||x.on).map(x=>x.n+" "+x.r+"/"+x.w+" ("+x.ov+" ov)").join(" · ")||(m.a+" vs "+m.b);
 return i.sides[0].n+" "+i.sides[0].main+" – "+i.sides[1].main+" "+i.sides[1].n+(i.pens?" (pens "+i.pens+")":"");
}
return{SPORTS,ATH,SWIM,sportOf,isFinal,newMatch,periods,clean,info,line,ovs,setWin,setsWon,parseV};
});
