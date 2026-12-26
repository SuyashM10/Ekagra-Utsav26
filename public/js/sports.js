/* EKAGRA UTSAV’26 - match scores for the Simhastra team sports (score site: the overall score is typed in; main site: LIVE tab and event cards).
   A match is two teams with a score kept the way the sport keeps it: cricket runs/wickets/overs, points or goals, set scores, games.
   Defaults follow the Simhastra rulebook; each match stores its own numbers (overs, set points, games), so they can be changed.
   Not here: e-sports, the marathon, athletics, swimming, Iron-man/woman and the indoor games (scored on the event's card only);
   Cheerleading and Battle Dance use marks. Used in the browser (EKM) and by the API (require). */
(function(root,factory){if(typeof module==="object"&&module.exports)module.exports=factory();else root.EKM=factory()})(this,function(){
"use strict";
/* k: cricket | pts (one score per team) | sets | tennis.  F = the final's value */
const SPORTS={
 cricket:{n:"Cricket",k:"cricket"},
 basketball:{n:"Basketball",k:"pts",unit:"Points"},
 football:{n:"Football",k:"pts",unit:"Goals",pens:1},
 kabaddi:{n:"Kabaddi",k:"pts",unit:"Points"},
 khokho:{n:"Kho-Kho",k:"pts",unit:"Points"},
 dodgeball:{n:"Dodgeball",k:"pts",unit:"Eliminations"},
 volleyball:{n:"Volleyball",k:"sets",to:21,bo:1,toF:15,boF:3},
 throwball:{n:"Throwball",k:"sets",to:21,bo:1,toF:21,boF:3},   // organisers (Dec 2026): the final is best of 3 sets
 tennikoit:{n:"Tennikoit",k:"sets",to:21,bo:1,toF:21,boF:3},
 tennis:{n:"Tennis",k:"tennis",first:3,firstF:4,divs:["Men’s singles","Women’s singles","Mixed doubles"]},
};
/* the sport of a Simhastra event, from its name in data.js ("" = no match scores) */
function sportOf(name){
 const n=String(name||"").toLowerCase().trim();
 return /^cricket/.test(n)?"cricket":/^basketball/.test(n)?"basketball":/^football/.test(n)?"football":/^kab+a?d+i/.test(n)?"kabaddi":
  /^kho/.test(n)?"khokho":/^dodgeball/.test(n)?"dodgeball":/^volleyball/.test(n)?"volleyball":/^throwball/.test(n)?"throwball":
  /^tennikoit/.test(n)?"tennikoit":/^tennis$/.test(n)?"tennis":"";
}
const isFinal=name=>/final/i.test(name||"")&&!/semi|quarter|pre/i.test(name||"");
/* a new match with the rulebook's defaults; div = "Men"/"Women"/…, fin = the final */
function newMatch(sp,o){
 const S=SPORTS[sp],m={sp,ev:o.ev,name:o.name||"",div:o.div||"",fin:!!o.fin,st:"up",note:"",a:o.a||"",b:o.b||""};
 if(S.k==="cricket")m.sc={ov:/^w|girl/i.test(m.div)?(m.fin?5:3):(m.fin?8:6),bat:"a",i:0,inn:[{r:0,w:0,b:0},{r:0,w:0,b:0}]};
 if(S.k==="pts")m.sc={a:0,b:0,per:"",pa:null,pb:null};
 if(S.k==="sets"){const bo=m.fin?S.boF:S.bo;m.sc={to:m.fin?S.toF:S.to,bo,s:Array.from({length:bo},()=>[0,0])}}
 if(S.k==="tennis")m.sc={first:m.fin?S.firstF:S.first,g:[0,0],p:[0,0]};
 return m;
}

/* ---------- cleaning (the API stores only what this returns) ---------- */
const obj=v=>v&&typeof v==="object"&&!Array.isArray(v)?v:{};
const str=(v,n)=>String(v==null?"":v).replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,n);
const int=(v,lo,hi,d)=>{const x=Math.round(+v);return Number.isFinite(x)?Math.min(hi,Math.max(lo,x)):d};
function clean(m){
 m=obj(m);const S=SPORTS[m.sp];if(!S)return null;
 const o={sp:m.sp,ev:str(m.ev,12),name:str(m.name,60),div:str(m.div,30),fin:!!m.fin,st:["up","live","done"].includes(m.st)?m.st:"up",note:str(m.note,120),a:str(m.a,60),b:str(m.b,60)};
 if(!/^e[0-9a-z]{1,10}$/.test(o.ev))return null;
 if((m.w==="a"||m.w==="b")&&o.st==="done")o.w=m.w;   // the winner the organisers declared (a tie, a walkover): it beats the score; only on a final match
 if(/^t[0-9a-z]{4,30}$/.test(String(m.kt||""))&&/^(\d{1,2}-\d{1,3}|T)$/.test(String(m.kg||""))){o.kt=m.kt;o.kg=m.kg}   // a game of a knockout fixture (bracket.js)
 const s=obj(m.sc);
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
const by=(n,unit)=>"by "+plural(n,String(unit||"point").toLowerCase().replace(/s$/,""));   // the winning margin: "by 13 points", "by 1 goal"
const setWin=(x,to)=>(x[0]>=to||x[1]>=to)&&Math.abs(x[0]-x[1])>=2?(x[0]>x[1]?0:1):-1;
/* sets won: every set but the last is complete (the higher score took it); the last one counts once it is won (to its points, by 2) or the match is final */
function setsWon(sc,done){const L=sc.s.filter(x=>x[0]||x[1]),w=[0,0];
 L.forEach((x,j)=>{const k=j<L.length-1||done?(x[0]>x[1]?0:x[1]>x[0]?1:-1):setWin(x,sc.to);if(k>=0)w[k]++});return w}
/* everything a scoreboard shows: sides (two teams), innings (cricket), sets, text (result or state), win ("a"/"b") */
function info(m){
 const S=SPORTS[m.sp]||{},sc=m.sc||{},N=k=>m[k]||(k==="a"?"Team A":"Team B"),o={k:S.k,win:"",text:""};
 if(m.h)return Object.assign(o,{hidden:true,text:"Score hidden (Enigma)"});
 const r=info0(m,S,sc,N,o);
 if(m.st==="done"&&(m.w==="a"||m.w==="b")&&r.win!==m.w){r.win=m.w;r.text=N(m.w)+" won"+(r.text&&/draw|tied/i.test(r.text)?" ("+r.text.toLowerCase()+", decided by the organisers)":" (decided by the organisers)")}
 return r;
}
function info0(m,S,sc,N,o){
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
 if(S.k==="pts"){
  o.sides=[{n:N("a"),main:String(sc.a)},{n:N("b"),main:String(sc.b)}];o.mid="VS";o.unit=S.unit;
  const pens=sc.pa!=null&&sc.pb!=null&&(sc.pa||sc.pb);if(pens)o.pens=sc.pa+" – "+sc.pb;
  if(m.st==="done"){const d=sc.a-sc.b||(pens?sc.pa-sc.pb:0);
   if(d)o.win=d>0?"a":"b";o.text=d?N(o.win)+" won "+(sc.a!==sc.b?by(Math.abs(sc.a-sc.b),S.unit):"on penalties "+Math.max(sc.pa,sc.pb)+" – "+Math.min(sc.pa,sc.pb)):"Draw";}
  return o;
 }
 if(S.k==="sets"){
  const done=m.st==="done",L=sc.s.filter(x=>x[0]||x[1]),w=setsWon(sc,done),need=Math.ceil(sc.bo/2),cur=L[L.length-1]||[0,0];
  o.sets=L.map(x=>x.slice());o.bo=sc.bo;o.setsWon=w;o.mid=sc.bo>1?"SETS":"VS";
  o.sides=sc.bo>1?[{n:N("a"),main:String(w[0])},{n:N("b"),main:String(w[1])}]:[{n:N("a"),main:String(cur[0])},{n:N("b"),main:String(cur[1])}];
  if(w[0]>=need||w[1]>=need||(done&&w[0]!==w[1])){o.win=w[0]>w[1]?"a":"b";o.text=N(o.win)+" won "+(sc.bo>1?Math.max(...w)+" – "+Math.min(...w)+" ("+L.map(x=>x[0]+"–"+x[1]).join(", ")+")":by(Math.abs(cur[0]-cur[1]),"points"))}
  else if(m.st!=="up"&&sc.bo>1&&L.length)o.text="Set "+L.length+" · "+cur[0]+" – "+cur[1];
  return o;
 }
 if(S.k==="tennis"){
  o.sides=[{n:N("a"),main:String(sc.g[0])},{n:N("b"),main:String(sc.g[1])}];o.mid="GAMES";
  if(sc.g[0]>=sc.first||sc.g[1]>=sc.first||(m.st==="done"&&sc.g[0]!==sc.g[1])){o.win=sc.g[0]>sc.g[1]?"a":"b";o.text=N(o.win)+" won "+by(Math.abs(sc.g[0]-sc.g[1]),"games")}
  else if(m.st!=="up")o.text="Games "+sc.g[0]+" – "+sc.g[1];
  return o;
 }
 return o;
}
/* one line for lists: "Centaurians 156/4 (20 ov) · Valerians 142/8 (20 ov)" or "Centaurians 34 – 28 Valerians" */
function line(m){
 const i=info(m),S=SPORTS[m.sp]||{};
 if(i.hidden)return(m.a&&m.b?m.a+" vs "+m.b+" · ":"")+i.text;
 if(m.st==="up")return(m.a||"Team A")+" vs "+(m.b||"Team B");
 if(S.k==="cricket")return i.inn.filter(x=>x.done||x.on||x.r||x.w).map(x=>x.n+" "+x.r+"/"+x.w+" ("+x.ov+" ov)").join(" · ")||(m.a+" vs "+m.b);
 return i.sides[0].n+" "+i.sides[0].main+" – "+i.sides[1].main+" "+i.sides[1].n+(i.pens?" (pens "+i.pens+")":"")+(S.k==="sets"&&i.bo>1&&i.sets.length?" · "+i.sets.map(x=>x[0]+"–"+x[1]).join(", "):"")+(S.k==="pts"&&m.st==="live"&&m.sc&&m.sc.per?" · "+m.sc.per:"");
}
return{SPORTS,sportOf,isFinal,newMatch,clean,info,line,ovs,setWin,setsWon};
});
