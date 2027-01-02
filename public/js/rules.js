/* EKAGRA UTSAV’26 - scoring cards: how each event is marked, taken from the category rulebooks (Dec 2026).
   Used by the scoring site (/admin): picking an event loads its card. The card is saved with the event's scores,
   so the API and the public site work from exactly what the scorers saw.

   A card:  { mode, pts, div, aw, jp, src, note }
     mode  "place"    placings: pts[0] for 1st, pts[1] for 2nd, …   (one block per division in div)
           "marathon" like place, but a batch can hold several of the top 10 places, plus the 30-point bonus and attendance %
           "direct"   type the points each team gets (awards with no table, points entries)
           "none"     the event gives no points (ceremonies, preliminary rounds)
     div   [] or e.g. ["Men","Women"]: separate placings per division
     aw    special mentions: [{k: key, n: "Best Starter", pts: 30}]  (each goes to one team)
     jp    true if a jackpot may be placed on this event
     qf    (optional) qualifiers: [{k, n: "Minimum Rose (1,000 roses)", pts: 75}]: every batch ticked gets the points
     nomk  (optional) true: placings only, no live scores or marks rounds on the scoring site
     cx    (optional) parts scored by typing each batch's points, on top of the placings: [{k:"s1", n:"Surprise Event 1"}]
     race  (optional) true: each division is one race (Swimming: div = its races from SUB in data.js), placed and scored on its own
     src   where the numbers come from; note: anything the scorer should know (assumptions are marked "To confirm")

   To change a rule: edit it here and open a pull request. Events already saved pick up the new card the next time
   someone opens and saves them in the scoring site. */
const RULES=(()=>{
 const P={gen:[50,30,20],sport:[50,30],sport3:[50,30,20],hindi:[30,20,10],k70:[70,50,30],k100:[100,75,50],pof:[100,70,40],alk100:[100,70,50],
  tam100:[100,50,20],debate:[70,50],imperium:[70,50,30],marathon:[50,40,30,20,20,20,20,10,10,10]};
 const norm=s=>String(s).toLowerCase().replace(/[^a-z0-9ऀ-ॿ஀-௿]+/g," ").trim();
 const aw=list=>list.map(([n,pts],i)=>({k:"a"+(i+1),n,pts}));
 const card=(o)=>Object.assign({mode:"place",pts:P.gen,div:[],aw:[],jp:true,src:"",note:""},o);
 const MW=["Men","Women"];
 /* organisers (26 Dec 2026): each indoor game is placed separately for men, women, singles, doubles and mixed */
 const S5=["Men’s singles","Men’s doubles","Women’s singles","Women’s doubles","Mixed doubles"];
 const INDOOR={"table tennis":S5,"badminton":S5,"carrom":S5,"pickleball":["Men’s doubles","Women’s doubles","Mixed doubles"],"chess":["Men’s singles","Women’s singles"]};
 const NOJP_SPORTS=["swimming","athletics","dodgeball","chess","carrom","pubg battleground","ea sports fc 26 fifa","rocket league","wwe 2k26","marathon","iron man woman"];
 const SPECIAL20={"cricket m w":1,"basketball m w":1,"volleyball m w":1,"kabbadi m w":1,"kho kho m w":1,"throwball m w":1};   // throwball added by the organisers, 26 Dec

 function kalakrithi(n){
  const src="Kalakrithi rulebook";
  if(n==="palette of flavours")return card({pts:P.pof,src:src+" · Palette of Flavours points breakdown",
   aw:aw([["Best Starter",30],["Best Main Course",30],["Best Dessert",30],["Best Beverage",30],["Best Theme Presentation",30],["Best Cook (individual)",50]]),
   // organisers (2 Jan 2027): its two surprise events are marked per batch (custom points), in place of one 25-point winner each
   cx:[{k:"s1",n:"Surprise Event 1"},{k:"s2",n:"Surprise Event 2"}]});
  if(["reflectra","relics of power","tiny treasures"].includes(n))return card({pts:P.k70,src:src+" · Special category event"});
  if(n==="rangotsav")return card({pts:P.k100,jp:false,src:src+" · Special event",note:"No jackpot or any team power may be used on Rangotsav."});
  return card({src:src+" · General events"});
 }
 function alankara(n){
  const src="Alankara rulebook";
  if(n==="inauguration"||n==="closing ceremony")return card({mode:"none",pts:[],jp:false,src,note:"Ceremony: no points."});
  if(n==="runway reign")return card({pts:P.alk100,jp:false,src:src+" · Runway Reign (Vogue) and special titles",
   aw:aw([["Mr. Met Gala",15],["Ms. Met Gala",15],["Best Element",25],["Best Show Stopper Couple",20],["Best Prop",20],["Best Attitude",10],["Best Stage Set-up",10],["Best Portfolio",10]])});
  if(n==="anantya")return card({pts:P.alk100,jp:false,src:src+" · Anantya (Wedding Bells) and special titles",aw:aw([["Best Bride",10],["Best Groom",10],["Best Stage Set-up",10]])});
  const titles={"aattam paattam kondattam":[["Best Male Dancer",10],["Best Female Dancer",10]],"aracadia":[["Best Male Dancer",10],["Best Female Dancer",10]],
   "electric mayhem":[["Best Artist",10],["Best Concert Set-up",10]],"navarasa":[["Best Director",10],["Best Director of Photography",10],["Best Music",10],["Best Actor",10]]};
  const jp=!["beatnik","full house of sounds"].includes(n);
  return card({jp,src:src+" · General"+(titles[n]?" and special titles":""),aw:titles[n]?aw(titles[n]):[]});
 }
 function carre(n){
  const src="Carré Noir rulebook";
  if(n==="clash of aces prelims"||n==="clash of aces semi")return card({mode:"none",pts:[],jp:false,src,note:"A round of the debate: points are given on CLASH OF ACES (Finals)."});
  if(n==="clash of aces finals")return card({pts:P.debate,src:src+" · Points for Debate and Best Debater",aw:aw([["Best Debater (male)",20],["Best Debater (female)",20]])});
  if(/^surprise event/.test(n))return card({pts:P.hindi,src:"Carré Noir: 30 / 20 / 10 for the surprise events (organisers’ update, 30 Dec)"});
  return card({src:src+" · All other events (including surprise events)"});
 }
 function tamil(n){
  const src="வாகை சூடவா rulebook";
  if(n===norm("கருத்துக் கச்சேரி"))return card({mode:"none",pts:[],jp:false,src,note:"A round of the debate: points are given on கருத்துக் கச்சேரி – இறுதிச்சுற்று (final)."});
  if(n===norm("கருத்துக் கச்சேரி – இறுதிச்சுற்று"))return card({pts:P.tam100,nomk:true,src:src+" · Points system",note:"Top three batches only (no marks rounds). A jackpot placed on கருத்துக் கச்சேரி is recorded here, on the final."});
  if(n===norm("தெருக்கூத்து"))return card({pts:P.tam100,src:src+" · Points system"});
  if(n==="surprise event")return card({mode:"direct",pts:[],jp:false,src:"வாகை சூடவா · organisers (31 Dec 2026): custom points",note:"Type each batch’s points for this surprise event (minus for deductions)."});
  if(n.startsWith(norm("புதுசா இருக்கே")))return card({pts:P.hindi,src:"வாகை சூடவா: 30 / 20 / 10 for the surprise events (organisers’ update, 30 Dec)"});
  return card({src:src+" · Points system (general)"});
 }
 function simhastra(n,raw,g){
  const src="Simhastra rulebook";
  const jp=!NOJP_SPORTS.includes(n);
  // organisers’ update (Dec 2026): the Marathon is scored as one final score per batch, typed in (no top-10 placings)
  if(n==="marathon")return card({mode:"direct",pts:[],jp:false,src:"Simhastra · organisers’ update (Dec 2026): Marathon final scores",note:"Type each batch’s final Marathon score."});
  // organisers’ update (Dec 2026): sports and the indoor games give 1st 50 and 2nd 30; cheerleading, swimming, athletics and
  // Iron-man / Iron-woman give 50 / 30 / 20
  const three=["cheerleading","swimming","athletics","iron man woman"].includes(n);
  const o={pts:three?P.sport3:P.sport,jp,src:"Simhastra · organisers’ update (Dec 2026): "+(three?"1st 50, 2nd 30, 3rd 20":"1st 50, 2nd 30")};
  if(/\(m\/w\)/i.test(raw))o.div=MW;
  if(n==="iron man woman")o.div=["Iron-man","Iron-woman"];
  if(g==="Indoor"&&INDOOR[n]){o.div=INDOOR[n];o.note="Each category is placed separately: 1st 50, 2nd 30."+(jp?" Jackpot only on singles or doubles, never on mixed doubles.":"")}
  // organisers (31 Dec 2026): athletics has no overall placing either; each of its events (track and field) is placed on its own, 30 / 20 / 10
  if(n==="athletics"){const R=typeof EK!=="undefined"&&EK.subs&&EK.subs("Athletics");o.div=R?R.flatMap(g=>g.l.map(x=>x.k)):MW;o.race=true;o.nomk=true;o.pts=P.hindi;
   o.src="Simhastra · organisers’ update (31 Dec 2026): each event 1st 30, 2nd 20, 3rd 10; Best Male and Best Female Athlete 20 each";o.note="No overall placing: choose the 1st, 2nd and 3rd of each event and Save. Each event counts on the main site (shown as completed) as soon as it is saved, while Athletics is still upcoming or live.";}
  // organisers (30 Dec 2026): swimming has no overall placing; every race is placed on its own and each gives 1st 30, 2nd 20, 3rd 10
  if(n==="swimming"){const R=typeof EK!=="undefined"&&EK.subs&&EK.subs("Swimming");o.div=R?R.flatMap(g=>g.l.map(x=>x.k)):MW;o.race=true;o.nomk=true;o.pts=P.hindi;
   o.src="Simhastra · organisers’ update (30 Dec 2026): each race 1st 30, 2nd 20, 3rd 10";o.note="No overall placing: choose the 1st, 2nd and 3rd of each race and Save. Each race counts on the main site as soon as it is saved, whatever the status.";}
  if(n==="athletics")o.aw=aw([["Best Male Athlete",20],["Best Female Athlete",20]]);
  if(SPECIAL20[n])o.aw=aw([["Best Player (Men)",20],["Best Player (Women)",20]]);   // organisers: the special award is Best Player, one for men and one for women
  if(n==="football m w")o.aw=aw([["Golden Glove (Men)",10],["Golden Glove (Women)",10],["Golden Boot (Men)",10],["Golden Boot (Women)",10]]);   // organisers: one each for men and for women
  if(n==="cheerleading")o.aw=aw([["Best Mascot",20],["Best Formation",20],["Best Chant",20]]);
  if(n==="battle dance")o.note="−2 points for every dancer short of 35: add it in Adjust scores.";
  // organisers (30 Dec 2026): tennis is placed separately for men's singles, women's singles and mixed doubles (the matches' categories)
  if(n==="tennis"){o.div=["Men’s singles","Women’s singles","Mixed doubles"];o.note="Each category is placed separately: 1st 50, 2nd 30. Jackpot only on singles, never on mixed doubles."}
  if(o.div&&o.div.length&&!o.note)o.note="Men and women are placed separately.";
  return card(o);
 }
 /* Imperium Royale events of their own rulebooks (category 6) */
 function imperium(n){
  if(n==="cardival")return card({pts:[150,125,100],jp:false,src:"CARDIVAL rulebook · Points Allocation (4 Jan 2027, 12–4 PM)",
   note:"Placed by the most food and game tokens collected together. Setup from 11 AM; up to 8 participants per batch; menus, games and prices due by 28 Dec."});
  if(n==="the queen s gambit")return card({pts:[],jp:false,aw:[{k:"mr",n:"Mr. Rose",pts:150},{k:"ms",n:"Ms. Rose",pts:150}],qf:[{k:"min",n:"Minimum Rose (1,000 roses)",pts:75}],
   src:"The Queen’s Gambit rulebook (31 Dec – results 4 Jan)",note:"Minimum Rose: 75 points to every batch that buys at least 1,000 roses. Mr. Rose and Ms. Rose: 150 points each to the batch whose nominee gets the most roses (at least 500 each). Roses ₹40."});
  return card({jp:false,src:"Imperium Royale rulebook"});
 }
 function utsav(n){
  if(n==="supergame")return card({pts:P.imperium,jp:false,src:"Imperium Royale rulebook · Overall rankings",
   note:"To confirm: the Supergame is Imperium Royale. Round points don’t count. −3 points per participant short of 60 in round 1: add it in Adjust scores."});
  if(n==="banner reveal")return card({mode:"direct",pts:[],jp:false,src:"No points table in the rulebooks",note:"Type the points each team was awarded."});
  return card({mode:"none",pts:[],jp:false,src:"No points in the rulebooks"});
 }

 /* card for an event from data.js (EK.byId entry) */
 function cardFor(e){
  const n=norm(e.n);
  if(e.c===0)return kalakrithi(n);
  if(e.c===1)return alankara(n);
  if(e.c===2)return e.s===0?carre(n):e.s===1?card({pts:P.hindi,jp:false,src:"साहित्य: 30 / 20 / 10 for every event (organisers’ update)",note:"No jackpot: jackpots are for English or Tamil literature."}):tamil(n);
  if(e.c===3)return simhastra(n,e.n,e.g);
  if(e.c===4)return utsav(n);
  if(e.c===5)return card({src:"Alterverse rulebook"});
  if(e.c===6)return imperium(n);
  return card({});
 }
 /* points entries made in the scoring site (money collection, cheering…) */
 const directCard=()=>card({mode:"direct",pts:[],jp:false,src:"Points entry",note:"Type the points each team gets (minus for deductions)."});

 /* awards that belong to a whole category or day, not to one event: always in the event list */
 const AWARDS=[
  {id:"acarrenoir",c:2,name:"Carré Noir · Overall English Literature winner",card:card({mode:"place",pts:[],jp:false,src:"Carré Noir rulebook · Awards",aw:aw([["Overall English Literature winner",20]]),
   note:"Judged on participant diversity across events, code of conduct and sportsmanship, and event victories."})},
  {id:"avaagai",c:2,name:"வாகை சூடவா · Best Speaker and Best Competitor",card:card({mode:"place",pts:[],jp:false,src:"வாகை சூடவா rulebook · Points system",aw:aw([["Best Speaker (சிறந்த பேச்சாளர்)",20],["Best Competitor (சிறந்த போட்டியாளர்)",20]])})},
  {id:"aalankaramusic",c:1,name:"Alankara · Music: Best Vocalist",card:card({mode:"place",pts:[],jp:false,src:"Alankara rulebook · Special titles",aw:aw([["Best Vocalist (Day 1)",10],["Best Vocalist (Day 2)",10]])})},
  {id:"asimindoor",c:3,name:"Simhastra · Indoor events special award",card:card({mode:"place",pts:[],jp:false,src:"Simhastra rulebook · Special awards",aw:aw([["Special award (indoor events)",20]])})},
 ];
 const awardById={};AWARDS.forEach(a=>awardById[a.id]=a);
 return{cardFor,directCard,AWARDS,awardById,norm};
})();
