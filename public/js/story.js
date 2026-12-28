/* EKAGRA UTSAV’26 - share as story: draws a 1080 × 1920 picture (Instagram story size) of a result or of the standings, in the
   site's style, from what the main site already shows (so Enigma and categories kept off the main site stay hidden).
   live.js builds the spec and shows the picture with Share / Download:
     STORY.make({label, title, sub, art, lead:{label, items:[{tag, n}]}, rows:[{tag, n, sub, right}], note}) -> Promise<Blob> (JPEG)
   n: a team's name ("" = hidden by Enigma). art: an image path (the category's symbol), or "". */
const STORY=(()=>{
 const W=1080,H=1920,GOLD="#e0b872",GOLD1="#b8924a",TX="#f1e4cf",MUT="#a3917f",BG="#070405";
 const FONT={cz:"Cinzel, 'Times New Roman', serif",nm:"Marcellus, 'Noto Serif Devanagari', 'Noto Serif Tamil', Georgia, serif",nu:"'Josefin Sans', system-ui, sans-serif"};
 const slug=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
 const team=n=>TEAMS.find(t=>t.n===n);
 const cache={};
 function img(src){if(!src)return Promise.resolve(null);if(!cache[src])cache[src]=new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=src});return cache[src]}
 const logoSrc=n=>team(n)?"assets/img/teams/team-"+slug(n)+".webp":"";
 async function fonts(){if(!document.fonts||!document.fonts.load)return;
  try{await Promise.race([Promise.all(["900 64px Cinzel","700 34px Cinzel","60px Marcellus","600 30px 'Josefin Sans'"].map(f=>document.fonts.load(f))),new Promise(r=>setTimeout(r,2500))])}catch(e){}}
 /* text with letter spacing, drawn one character at a time (canvas letterSpacing is not everywhere yet) */
 function spaced(c,t,x,y,sp,align){t=String(t);const ws=[...t].map(ch=>c.measureText(ch).width),w=ws.reduce((a,b)=>a+b,0)+sp*Math.max(0,ws.length-1);
  let p=align==="center"?x-w/2:align==="right"?x-w:x;const a=c.textAlign;c.textAlign="left";[...t].forEach((ch,i)=>{c.fillText(ch,p,y);p+=ws[i]+sp});c.textAlign=a;return w}
 function fit(c,t,max,font,size,min){let s=size;c.font=font.replace("$",s);while(c.measureText(t).width>max&&s>min){s-=2;c.font=font.replace("$",s)}return s}
 function wrap(c,t,max,lines){const w=String(t).split(/\s+/),out=[];let cur="";
  w.forEach(x=>{const tr=cur?cur+" "+x:x;if(c.measureText(tr).width<=max||!cur)cur=tr;else{out.push(cur);cur=x}});if(cur)out.push(cur);
  if(out.length>lines){const keep=out.slice(0,lines);let l=keep[lines-1]+" "+out.slice(lines).join(" ");while(c.measureText(l+"…").width>max&&l.length>1)l=l.slice(0,-1);keep[lines-1]=l.trim()+"…";return keep}return out}
 const goldFill=(c,y0,y1)=>{const g=c.createLinearGradient(0,y0,0,y1);g.addColorStop(0,"#fff1c4");g.addColorStop(.45,"#e8c47c");g.addColorStop(1,"#9c7130");return g};
 function diamond(c,x,y,r,fill){c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r,y);c.lineTo(x,y+r);c.lineTo(x-r,y);c.closePath();if(fill){c.fillStyle=fill;c.fill()}else c.stroke()}
 function rule(c,y,w){c.strokeStyle="rgba(224,184,114,.55)";c.lineWidth=2;c.beginPath();c.moveTo(W/2-w/2,y);c.lineTo(W/2-18,y);c.moveTo(W/2+18,y);c.lineTo(W/2+w/2,y);c.stroke();diamond(c,W/2,y,9,GOLD)}
 /* the crown of the champion card (live.js CROWN), 48 × 30 units */
 const CR=new Path2D("M5 22 3 7l11 8.5L24 3.5 34 15.5 45 7l-2 15z");
 function crown(c,cx,bottom,w){const s=w/48;c.save();c.translate(cx-24*s,bottom-30*s);c.scale(s,s);c.shadowColor="rgba(240,200,120,.55)";c.shadowBlur=18/s;
  c.fillStyle=goldFill(c,0,30);c.strokeStyle="#5c3e12";c.lineWidth=.8;c.fill(CR);c.stroke(CR);c.beginPath();c.roundRect?c.roundRect(5,21.5,38,6.5,1.2):c.rect(5,21.5,38,6.5);c.fill();c.stroke();
  [[3,6.2,2.3],[24,2.9,2.5],[45,6.2,2.3]].forEach(([x,y,r])=>{c.beginPath();c.arc(x,y,r,0,7);c.fill();c.stroke()});c.shadowBlur=0;
  c.fillStyle="#c0182a";c.beginPath();c.ellipse(24,24.75,2.6,2,0,0,7);c.fill();c.beginPath();c.arc(24,15,1.7,0,7);c.fill();c.fillStyle="#2f7d5b";[14.5,33.5].forEach(x=>{c.beginPath();c.arc(x,24.75,1.5,0,7);c.fill()});c.restore()}
 /* a team's round logo with a gold ring (initials when there is no picture; a padlock-grey disc when hidden by Enigma) */
 function logo(c,im,n,cx,cy,r,glow){
  c.save();if(glow){c.shadowColor="rgba(224,184,114,.55)";c.shadowBlur=r*.5}
  c.beginPath();c.arc(cx,cy,r+r*.08,0,7);c.fillStyle="#140b08";c.fill();c.shadowBlur=0;
  c.beginPath();c.arc(cx,cy,r,0,7);c.closePath();c.save();c.clip();
  if(im){const s=Math.max(2*r/im.width,2*r/im.height);c.drawImage(im,cx-im.width*s/2,cy-im.height*s/2,im.width*s,im.height*s)}
  else{c.fillStyle=n?"#3a1c22":"#241a1c";c.fillRect(cx-r,cy-r,2*r,2*r);c.fillStyle=n?GOLD:MUT;c.font=`700 ${Math.round(r*.62)}px ${FONT.cz}`;c.textAlign="center";c.textBaseline="middle";
   c.fillText(n?(team(n)&&team(n).sh||n).replace(/[^A-Za-z]/g,"").slice(0,2).toUpperCase():"?",cx,cy+2);c.textBaseline="alphabetic"}
  c.restore();c.lineWidth=Math.max(2,r*.06);c.strokeStyle=GOLD;c.beginPath();c.arc(cx,cy,r,0,7);c.stroke();c.restore()}
 const shn=n=>n?(team(n)&&team(n).sh&&n.length>18?team(n).sh:n):"Hidden";
 async function make(s){
  await fonts();
  const names=[...new Set([...(s.lead?s.lead.items.map(i=>i.n):[]),...s.rows.map(r=>r.n)].filter(Boolean))];
  const [bg,art,...lg]=await Promise.all([img("assets/img/home/home-splash.webp"),img(s.art),...names.map(n=>img(logoSrc(n)))]);const L={};names.forEach((n,i)=>L[n]=lg[i]);
  const cv=document.createElement("canvas");cv.width=W;cv.height=H;const c=cv.getContext("2d");
  c.fillStyle=BG;c.fillRect(0,0,W,H);
  if(bg){const sc=Math.max(W/bg.width,H/bg.height);c.globalAlpha=.32;c.drawImage(bg,(W-bg.width*sc)/2,(H-bg.height*sc)/2,bg.width*sc,bg.height*sc);c.globalAlpha=1}
  {const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,"rgba(7,4,5,.55)");g.addColorStop(.3,"rgba(7,4,5,.82)");g.addColorStop(1,"rgba(7,4,5,.94)");c.fillStyle=g;c.fillRect(0,0,W,H);
   const r=c.createRadialGradient(W/2,560,40,W/2,560,760);r.addColorStop(0,"rgba(140,16,32,.38)");r.addColorStop(1,"rgba(140,16,32,0)");c.fillStyle=r;c.fillRect(0,0,W,H)}
  // the frame
  c.strokeStyle=GOLD1;c.lineWidth=4;c.strokeRect(38,38,W-76,H-76);c.strokeStyle="rgba(224,184,114,.45)";c.lineWidth=1.5;c.strokeRect(54,54,W-108,H-108);
  [[54,54],[W-54,54],[54,H-54],[W-54,H-54]].forEach(([x,y])=>diamond(c,x,y,12,GOLD));
  // EKAGRA · UTSAV’26
  c.textAlign="center";c.font=`900 66px ${FONT.cz}`;c.fillStyle=goldFill(c,96,160);spaced(c,"EKAGRA",W/2,158,20,"center");
  c.font=`600 28px ${FONT.nu}`;c.fillStyle=MUT;spaced(c,"UTSAV’26",W/2,204,14,"center");rule(c,240,520);
  c.font=`700 34px ${FONT.cz}`;c.fillStyle=GOLD;spaced(c,s.label,W/2,312,10,"center");
  let y=340;
  if(art){const r=74,cy=y+r+14;c.save();c.shadowColor="rgba(192,24,42,.7)";c.shadowBlur=40;c.beginPath();c.arc(W/2,cy,r,0,7);c.fillStyle="#0c0708";c.fill();c.restore();
   c.save();c.beginPath();c.arc(W/2,cy,r,0,7);c.clip();const sc=Math.max(2*r/art.width,2*r/art.height)*1.05;c.drawImage(art,W/2-art.width*sc/2,cy-art.height*sc*.42,art.width*sc,art.height*sc);c.restore();
   c.strokeStyle=GOLD;c.lineWidth=3;c.beginPath();c.arc(W/2,cy,r,0,7);c.stroke();y=cy+r+22}
  // the title (two lines at most) and its line
  c.fillStyle=TX;let ts=fit(c,s.title,900,`$px ${FONT.nm}`,84,60);const tl=wrap(c,s.title,900,2);if(tl.length>1){ts=Math.min(ts,72);c.font=`${ts}px ${FONT.nm}`}
  tl.forEach((l,i)=>{c.fillText(l,W/2,y+ts*.9+i*ts*1.12)});y+=ts*.9+(tl.length-1)*ts*1.12+18;
  if(s.sub){c.font=`600 28px ${FONT.nu}`;c.fillStyle=MUT;spaced(c,s.sub.toUpperCase(),W/2,y+30,5,"center");y+=48}
  y+=26;
  // the winner(s) or the leader: crown on the logo
  if(s.lead&&s.lead.items.length){
   const it=s.lead.items.slice(0,3),n=it.length,R=n===1?132:n===2?98:80,colW=n===1?W:Math.min(400,(W-160)/n);
   c.font=`600 26px ${FONT.nu}`;c.fillStyle=GOLD;spaced(c,s.lead.label,W/2,y+26,12,"center");y+=46;
   const cy=y+R*1.62+(it.some(x=>x.tag)?38:0);   // room for MEN / WOMEN (or the title) above the crown
   it.forEach((x,i)=>{const cx=W/2+(i-(n-1)/2)*colW;
    if(x.tag){c.font=`600 ${n===1?26:22}px ${FONT.nu}`;c.fillStyle=MUT;const tg=x.tag.toUpperCase();fit(c,tg,colW-30,`600 $px ${FONT.nu}`,n===1?26:22,16);spaced(c,tg,cx,y+20,4,"center")}
    if(x.n)crown(c,cx,cy-R*.86,R*1.05);logo(c,L[x.n],x.n,cx,cy,R,true);
    c.fillStyle=TX;const sz=fit(c,shn(x.n),colW-24,`$px ${FONT.nm}`,n===1?62:44,28);c.fillText(shn(x.n),cx,cy+R+sz+14)});
   y=cy+R+(n===1?62:44)+50}
  // the points list
  const foot=H-186;
  if(s.rows.length){
   c.font=`700 26px ${FONT.cz}`;c.fillStyle=GOLD;spaced(c,s.rowsLabel||"POINTS",W/2,y+28,8,"center");y+=48;
   const rh=Math.max(78,Math.min(104,(foot-y-10)/Math.min(s.rows.length,7))),max=Math.max(1,Math.floor((foot-y-10)/rh)),rows=s.rows.slice(0,Math.min(7,max));
   rows.forEach((r,i)=>{const ry=y+i*rh,mid=ry+rh/2;
    c.fillStyle=i%2?"rgba(255,255,255,.025)":"rgba(140,16,32,.16)";c.fillRect(110,ry+4,W-220,rh-8);
    c.textAlign="left";c.font=`700 30px ${FONT.cz}`;c.fillStyle=GOLD;c.fillText(r.tag||"",132,mid+11);
    logo(c,L[r.n],r.n,262,mid,rh*.34,false);
    c.fillStyle=r.n?TX:MUT;fit(c,shn(r.n),470,`$px ${FONT.nm}`,40,26);c.fillText(shn(r.n),318,r.sub?mid+2:mid+14);
    if(r.sub){c.font=`600 21px ${FONT.nu}`;c.fillStyle=MUT;let t=r.sub;while(c.measureText(t).width>470&&t.length>3)t=t.slice(0,-2);if(t!==r.sub)t=t.replace(/.$/,"…");c.fillText(t,318,mid+34)}
    const word=/^[A-Z]/.test(r.right||"");   // a word (HIDDEN: the Enigma team's points) is drawn smaller than a number
    c.textAlign="right";c.font=`700 ${word?26:40}px ${FONT.cz}`;c.fillStyle=goldFill(c,mid-24,mid+16);c.fillText(r.right||"",W-130,mid+(word?10:14));c.textAlign="center"});
   if(s.rows.length>rows.length){c.font=`600 22px ${FONT.nu}`;c.fillStyle=MUT;c.fillText("+ "+(s.rows.length-rows.length)+" more on ekagra-utsav26.vercel.app",W/2,y+rows.length*rh+30)}
  }
  if(s.note){c.font=`600 22px ${FONT.nu}`;c.fillStyle=MUT;c.fillText(s.note,W/2,foot+6)}
  // the footer
  rule(c,H-158,420);c.font=`600 34px ${FONT.nu}`;c.fillStyle=GOLD;spaced(c,"@ekagra.26",W/2,H-104,3,"center");
  c.font=`500 22px ${FONT.nu}`;c.fillStyle=MUT;spaced(c,"ekagra-utsav26.vercel.app",W/2,H-72,2,"center");
  return new Promise((ok,no)=>cv.toBlob(b=>b?ok(b):no(new Error("The picture could not be made.")),"image/jpeg",.92));
 }
 return{make};
})();
