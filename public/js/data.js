/* EKAGRA UTSAV’26 - CONTENT DATA. Edit this file to change events, schedule, teams, superpowers, lots and rulebook links. Full guide: docs/CONTENT-GUIDE.md */

/* ===== EDIT HERE ===== */
const CATS=[                          // rb = Canva rulebook link for that category
 {n:"Kalakrithi",c:"a0",rb:"https://canva.link/78ylay5cx2n5qb5"},
 {n:"Alankara",c:"a1",rb:"https://canva.link/5s6g04caz238a0n"},
 {n:"Akshara",c:"a2",sec:[
  {n:"Carré Noir",rb:"https://canva.link/m0owsi9cjehoh25"},
  {n:"साहित्य",rb:"https://canva.link/fs9n56bwrilhipm"},
  {n:"வாகை சூடவா",rb:"https://canva.link/ci8hqqizbr4ufmm"}]},
 {n:"Simhastra",c:"a3",rb:"https://canva.link/rcx52jt0od7vnrv"},
 {n:"UTSAV’26",c:"a4"},
 {n:"Alterverse",c:"a5",rb:"https://canva.link/wt07qs843cs0jd0"},
 {n:"Imperium Royale",c:"a4",rb:"https://canva.link/olemo52vfhxebuu"}];
// Teams in seniority order (logo classes t0-t7). sh:"…" = short name for tight spaces; bn:"…" = name banner in assets/img/teams (LIVE scoreboards); with:"Team" = this team’s marks are counted under that team: it has its own Lots, but no separate line in scores
// rc = the batch colour (r,g,b) that tints its row on STANDINGS · Teams
const TEAMS=[{n:"Gregorians",c:"t0",a:"rgba(80,200,60,.28)",bn:"banner-gregorians.webp",rc:"80,200,60"},{n:"Centaurians",c:"t1",a:"rgba(201,138,61,.28)",bn:"banner-centaurians.webp",rc:"201,138,61"},{n:"Zephyrians",c:"t2",a:"rgba(214,63,181,.28)",bn:"banner-zephyrians.webp",rc:"214,63,181"},{n:"Kyros",c:"t3",a:"rgba(61,125,214,.3)",bn:"banner-kyros.webp",rc:"61,125,214"},{n:"Valerians",c:"t4",a:"rgba(194,58,30,.3)",bn:"banner-valerians.webp",rc:"194,58,30"},{n:"Azcardians",c:"t5",a:"rgba(200,30,30,.26)",bn:"banner-azcardians.webp",rc:"178,184,194"},{n:"Super Giants of Saveetha",c:"t6",a:"rgba(224,184,74,.25)",sh:"SOS",bn:"banner-super-giants-of-saveetha.webp",rc:"238,238,238"},{n:"Invincibles",c:"t7",a:"rgba(230,230,230,.2)",bn:"banner-invincibles.webp",with:"Super Giants of Saveetha",rc:"238,238,238"}];
/* A batch that plays as two teams in one sport and division. In Men's volleyball SOS plays as SOS 1 and SOS 2 (INV) (the Invincibles, counted
   under SOS): in its fixture and matches (score site) these two replace Super Giants of Saveetha. t: each team's name → the batch whose logo it
   shows. Placings and points always go to the batch (in), Super Giants of Saveetha, whichever of the two wins. */
const SQUADS={volleyball:{div:"Men",in:"Super Giants of Saveetha",t:{"SOS 1":"Super Giants of Saveetha","SOS 2 (INV)":"Invincibles"}}};
// Superpowers. team = name of the team that holds it (exactly as in TEAMS), rules = description text. Fill these in later.
// The Royal Deck (micropowers), shown under the superpowers in this order: each suit and its five cards (art in assets/img/deck/<k>.webp and <k>-1…5.webp)
/* Google Analytics 4 Measurement ID for visitor stats ("G-XXXXXXXXXX", from GA: Admin > Data streams). Empty = no tracking. See js/analytics.js. */
const GA_ID="";
/* THE ROYAL DECK on the Powers tab. false = hidden from visitors; change to true to reveal it. */
const DECK_ON=true;
/* The gold NEW tag on the POWERS button: each visitor sees it until they open that tab once. false removes it for everyone. */
const DECK_NEW=true;
/* \n in a card name = where the line breaks on the card */
const DECK=[
 {k:"king",n:"KING",t:"The Curse",cards:["TWIST OF\nFATE","THE FALLEN KING","DOUBLE TROUBLE","TIME TRAP","COLOR LOCK"]},
 {k:"ace",n:"ACE",t:"The Triumph",cards:["IMPERIAL\nINTEL","THE FINAL SHUFFLE","HALF-A-JACKPOT","THE EXECUTIONER","VEIL OF IMMUNITY"]},
 {k:"joker",n:"JOKER",t:"The Gambit",cards:["ROYAL\nBET","ALL IN\nOR FOLD","THE TRUMP CARD","ROYAL\nFACE-OFF","TAX\nCOLLECTOR"]}
];
/* Royal Deck cards already played: stamped USED on the main site (the card art stays). Add a card's name (as in DECK, line breaks as spaces) once it is used. */
const DECK_USED=["TWIST OF FATE","DOUBLE TROUBLE","THE FINAL SHUFFLE","THE EXECUTIONER","ROYAL BET","ALL IN OR FOLD","THE TRUMP CARD"];

const SP=[
 {n:"DOUBLE DHAMAKA",e:"Double the Jackpot",c:"s4",team:"",rules:[
  "When a team activates this power on a specific event, the jackpot points awarded for winning that event will be doubled.",
  "This power must be used in combination with the Jackpot power.",
  "The doubled jackpot is applicable only if the team wins the event.",
  "If the team loses, only the original jackpot points will be transferred to the opposing team, not the doubled amount."],
  ex:"If winning an event normally awards 50 points, activating Double Jackpot will increase the total reward to 150 points (50 regular points + 100 jackpot points)."},
 {n:"PLOT TWIST",e:"Swap the Theme",c:"s5",team:"",rules:[
  "This power allows a team to exchange its assigned theme with another team’s theme of their choice.",
  "The swap can only be initiated after the lot selection process is completed.",
  "Teams should inform the organising batch about the theme swap by 25th December, 2026.",
  "Once the exchange is decided, the new theme allocation must be immediately communicated to the organising batch for confirmation.",
  "Once executed and communicated, the theme exchange is final and cannot be reversed."],
  ex:"If your team is assigned Mythology and another team gets Cyberpunk, you can exchange your themes."},
 {n:"CHAOS DECREE",e:"Mend the Rules",c:"s2",team:"",rules:[
  "This power allows a team to propose one modification to an existing rule of a specific event.",
  "The proposed modification must be clearly stated and submitted to the organising committee before the event begins.",
  "The modification must not alter the fundamental objective of the event or compromise fairness and safety.",
  "The organising committee reserves the right to approve, reject or modify the proposed change.",
  "Once approved, the revised rule will apply to the specified event."]},
 {n:"FORTUNE’S FLIP",e:"Shift the Jackpot",c:"s1",team:"",rules:[
  "This power allows a team to save and relocate its jackpot if it loses the event on which it was initially placed.",
  "If the team loses the event, its jackpot points will not be transferred to the opposing team. Instead, the team can shift the jackpot to one upcoming event of its choice.",
  "The jackpot can be shifted only once and must be placed on an upcoming event.",
  "This power can be used only once per team."],
  ex:"If a team places its jackpot on Event 3 and loses, it can move the jackpot to Event 5 and attempt to win it there instead."},
 {n:"YIN YANG",e:"Change the Fixture",c:"s0",team:"",rules:[
  "This power allows a team to request a change in the existing fixture or match-up of a specific event.",
  "The team may propose swapping its assigned opponent or match position with another eligible team.",
  "The requested change is subject to fixture feasibility and approval by the organising committee.",
  "The power can only be activated before the commencement of the respective event.",
  "Once the revised fixture is approved, it becomes final and cannot be changed again using the same power."]},
 {n:"ENIGMA",e:"Hide your Scorecard",c:"s3",team:"",rules:[
  "This power allows a team to conceal its scorecard from all competing teams.",
  "The team’s scores and accumulated points will remain confidential throughout the period of activation.",
  "The organising committee will retain access to the actual scores for verification and record-keeping.",
  "The concealed scorecard will not be disclosed to other teams until the power expires or is officially revoked.",
  "This power does not alter, withhold or affect the actual points awarded to the team."]}];
// Lots per team: LOTS["Team name"]={"Group":[["Event name","Theme","optional note"], ...], ...}  (groups show in the order written; team name must match TEAMS)
const LOTS={
 "Gregorians":{
  "Kalakrithi":[
   ["Monochrome Muse", "A World in Your Eyes"],
   ["The Living Canvas", "The Art of Illusion"],
   ["Inkfluence", "Certificate Designing"],
   ["Couture Cuticles", "Royal Flush", "Poker cards"],
   ["Hennaissance", "Flowers Mandala"],
   ["Bling & Beyond", "Victorian Royalty", "Ortho wire"],
   ["Suits & Strokes", "Two Sides of Fate"],
   ["Twist It Up", "Spider Lily"],
   ["Regal Creations", "Cleopatra"],
   ["Rangotsav", "Pallava Dynasty"],
   ["Tiny Treasures", "Grand Staircase (Harry Potter)"],
   ["Relics of Power & Maison de Beauté", "Magical Wand", "Voldemort / Harry Potter"],
   ["Sculptopia", "The Impossible Object"],
   ["Chromatic Dreams", "Indian Mythology Reimagined"],
   ["Canvas in a Curve", "The Persistence of Memory", "Salvador Dalí"],
   ["Reflectra", "Eternal Garden"],
   ["Couture Creations", "Yarn"],
   ["Faces in Art", "Dark Carnival"],
   ["Tangled Tales", "Beyond the Sand Dunes"],
   ["Fame & Frame", "Aavesham"],
   ["Cooking Palette", "Fusion Feastia"]
  ],
  "Alankara":[
   ["Kavya Nritta", "Shiva Tandavam"],
   ["Samvada", "Shikhandi and Bhishma"],
   ["Raganza", "Nadha Brahmam", "Shared with Supergiants of Saveetha"],
   ["Ace the Mic", "Hope & Despair"],
   ["House of Harmony", "Longing"],
   ["Anantya", "Amorette", "Romeo and Juliet"],
   ["Aattam Paattam Kondattam", "Kannu Rendum Ranga Rattinam", "Prop: Dabba"],
   ["Equinox", "Dancing with My Shadow"],
   ["Arcadia", "Rubik’s Cube"],
   ["Runway Reign", "Afro Futurism + Biotech"],
   ["Navarasa", "Thriller"],
   ["Electric Mayhem", "Notting Hill Carnival", "Artist: Yo Yo Honey Singh"],
   ["Vilambara Idaivelli", "Fake 6 Pack"],
   ["Mic Drop, Channel Hop", "Jodi No. 1"],
   ["Miss Fit", "Nicki Minaj", "Song: Lovely (Happy New Year) 0:26–1:56"]
  ],
  "Alterverse":[
   ["Cineverse", "Creed"],
   ["Glamora", "Extraterrestrial / Alien Universe"],
   ["Recruitment Reel", "Full-Time Stalker"],
   ["Unhinged Adzap", "Invisible Umbrella"],
   ["Rolling In", "Modern Family"],
   ["Fake Tutorial", "Make Someone Fall in Love with You Without Talking to Them"],
   ["Re:Meme", "Vallavanukku Pullum Aayudham"],
   ["K-Pop Takeover", "HyunA – Not Cool"],
   ["Chef’s Kiss", "Oriental Odyssey", "Asian cuisine"]
  ],
  "Simhastra":[
   ["Pump It Up", "Fans"]
  ]
 },
 "Centaurians":{
  "Kalakrithi":[
   ["Monochrome Muse", "Pieces of Me"],
   ["The Living Canvas", "Half Human, Half Nature"],
   ["Inkfluence", "Magazine Cover"],
   ["Couture Cuticles", "Celestial Dreams", "Space"],
   ["Hennaissance", "Peacock"],
   ["Bling & Beyond", "Ancient Civilisation", "Egyptian, Greek, Roman · Coffee-filter paper"],
   ["Suits & Strokes", "A Moment Frozen in Time"],
   ["Twist It Up", "Lavender"],
   ["Regal Creations", "Jester"],
   ["Rangotsav", "Mughal Empire"],
   ["Tiny Treasures", "Up"],
   ["Relics of Power & Maison de Beauté", "Sword", "Jack Sparrow / Mulan"],
   ["Sculptopia", "The Art of Illusion"],
   ["Chromatic Dreams", "Art of Being Human"],
   ["Canvas in a Curve", "The Lady in Red"],
   ["Reflectra", "Cosmic Reflections"],
   ["Couture Creations", "Straw"],
   ["Faces in Art", "Illuminati"],
   ["Tangled Tales", "Beyond the Galaxies"],
   ["Fame & Frame", "Lilo & Stitch"],
   ["Cooking Palette", "Street Food Elevated"]
  ],
  "Alankara":[
   ["Kavya Nritta", "Sundara Kandam"],
   ["Samvada", "Rama and Lakshmana"],
   ["Raganza", "Vakratunda Vaibhavam", "Shared with Kyros"],
   ["Ace the Mic", "Pride & Prejudice"],
   ["House of Harmony", "Infatuation"],
   ["Anantya", "A La Mode", "Sita and Ram from Sita Ramam"],
   ["Aattam Paattam Kondattam", "Mamadurai", "Prop: Parai / folk drum"],
   ["Equinox", "Two Sides of Justice"],
   ["Arcadia", "Roulette"],
   ["Runway Reign", "London Punk + Goth"],
   ["Navarasa", "Drama"],
   ["Electric Mayhem", "EDC", "Artist: A. R. Rahman"],
   ["Vilambara Idaivelli", "Remote Control"],
   ["Mic Drop, Channel Hop", "Bigg Boss"],
   ["Miss Fit", "Tyla", "Song: Aa Re Pritam Pyare (Rowdy Rathore) 0:00–1:30"]
  ],
  "Alterverse":[
   ["Cineverse", "We Live in Time"],
   ["Glamora", "Dark Fantasy"],
   ["Recruitment Reel", "Professional Daydreamer"],
   ["Unhinged Adzap", "Hotspot Detector"],
   ["Rolling In", "The Office"],
   ["Fake Tutorial", "Escape a Conversation with Your Ex"],
   ["Re:Meme", "Modhal Rathari"],
   ["K-Pop Takeover", "LE SSERAFIM – Iconic by Mistake"],
   ["Chef’s Kiss", "Flameless Fantasia", "Cooking without fire"]
  ],
  "Simhastra":[
   ["Pump It Up", "Wings"]
  ]
 },
 "Zephyrians":{
  "Kalakrithi":[
   ["Monochrome Muse", "Parallel Worlds"],
   ["The Living Canvas", "Faces of the Future"],
   ["Inkfluence", "Business Card"],
   ["Couture Cuticles", "Steampunk & Mechanical"],
   ["Hennaissance", "Mangoes"],
   ["Bling & Beyond", "Futuristic", "Aluminium mesh"],
   ["Suits & Strokes", "The Twisted Deck"],
   ["Twist It Up", "Tulip"],
   ["Regal Creations", "Queen Charlotte"],
   ["Rangotsav", "Maratha Empire"],
   ["Tiny Treasures", "Alice in Wonderland"],
   ["Relics of Power & Maison de Beauté", "Trident", "Aquaman / Poseidon"],
   ["Sculptopia", "Mythical Creature"],
   ["Chromatic Dreams", "Worlds Beyond Reality"],
   ["Canvas in a Curve", "The Great Wave", "Hokusai"],
   ["Reflectra", "Shattered Symmetry"],
   ["Couture Creations", "Wrappers"],
   ["Faces in Art", "Casino"],
   ["Tangled Tales", "Fairy World"],
   ["Fame & Frame", "Spirited Away"],
   ["Cooking Palette", "Midnight Snack Craze"]
  ],
  "Alankara":[
   ["Kavya Nritta", "Kaliya Mardanam"],
   ["Samvada", "Mohini and Bhasmasura"],
   ["Raganza", "Krishna Leela", "Shared with Valerians"],
   ["Ace the Mic", "Rise & Fall"],
   ["House of Harmony", "First Love"],
   ["Anantya", "Afsana", "Salim and Anarkali"],
   ["Aattam Paattam Kondattam", "Madura Palapalakkuthu", "Prop: Lungi"],
   ["Equinox", "Mirror, Mirror"],
   ["Arcadia", "Ludo"],
   ["Runway Reign", "90’s America + Desert Nomad"],
   ["Navarasa", "Social Awareness"],
   ["Electric Mayhem", "Coachella", "Artist: Anirudh Ravichander"],
   ["Vilambara Idaivelli", "Matrimony Company"],
   ["Mic Drop, Channel Hop", "Crorepati"],
   ["Miss Fit", "Megan Thee Stallion", "Song: Adhi Dhaan Surprisu (Robin Hood) 0:19–2:02"]
  ],
  "Alterverse":[
   ["Cineverse", "Transformers"],
   ["Glamora", "Mythical Creatures"],
   ["Recruitment Reel", "Pro Delulu"],
   ["Unhinged Adzap", "The Excuse Me Button"],
   ["Rolling In", "How I Met Your Mother"],
   ["Fake Tutorial", "Look Busy Without Actually Doing Anything"],
   ["Re:Meme", "Kanna Laddu Thinna Aasaiya"],
   ["K-Pop Takeover", "ITZY – Wanna Be Me"],
   ["Chef’s Kiss", "Ocean’s Bounty", "Seafood"]
  ],
  "Simhastra":[
   ["Pump It Up", "Fringe Baton"]
  ]
 },
 "Kyros":{
  "Kalakrithi":[
   ["Monochrome Muse", "Fragile Yet Powerful"],
   ["The Living Canvas", "The Circle of Life"],
   ["Inkfluence", "Restaurant Menu"],
   ["Couture Cuticles", "Beneath the Blue", "Underwater"],
   ["Hennaissance", "Butterflies"],
   ["Bling & Beyond", "Traditional", "Quilling"],
   ["Suits & Strokes", "The Beautifully Cursed"],
   ["Twist It Up", "Daisy"],
   ["Regal Creations", "Maleficent"],
   ["Rangotsav", "Gupta Empire"],
   ["Tiny Treasures", "The Little Mermaid", "Ariel’s secret grotto"],
   ["Relics of Power & Maison de Beauté", "Battle Axe", "God of War / Skurge"],
   ["Sculptopia", "Melting Reality"],
   ["Chromatic Dreams", "Beauty in Chaos"],
   ["Canvas in a Curve", "The Starry Night", "Van Gogh"],
   ["Reflectra", "Future Reflections"],
   ["Couture Creations", "CDs"],
   ["Faces in Art", "Coco (Movie)"],
   ["Tangled Tales", "Celestial Dreams"],
   ["Fame & Frame", "Magadheera"],
   ["Cooking Palette", "Secret Heirloom / Heritage Dish"]
  ],
  "Alankara":[
   ["Kavya Nritta", "Samudra Manthan"],
   ["Samvada", "Rati and Manmadha"],
   ["Raganza", "Vakratunda Vaibhavam", "Shared with Centaurians"],
   ["Ace the Mic", "Rebellion & Freedom"],
   ["House of Harmony", "Moving On"],
   ["Anantya", "Mangalyam", "Radha and Krishna"],
   ["Aattam Paattam Kondattam", "Thalapathy Kacheri", "Prop: Sunglasses"],
   ["Equinox", "Fire and Ice"],
   ["Arcadia", "Playing Cards"],
   ["Runway Reign", "Seoul + Aquatic Futuristic"],
   ["Navarasa", "Mystery"],
   ["Electric Mayhem", "Afro Nation", "Artist: Hanumankind"],
   ["Vilambara Idaivelli", "Hair Wig"],
   ["Mic Drop, Channel Hop", "VJ Sidhu"],
   ["Miss Fit", "Doja Cat", "Song: Aa Ante Amalapuram (Aarya) 0:00–1:30"]
  ],
  "Alterverse":[
   ["Cineverse", "La La Land"],
   ["Glamora", "Surrealism"],
   ["Recruitment Reel", "Chief Gossip Officer"],
   ["Unhinged Adzap", "The Human Mute Button"],
   ["Rolling In", "Austin & Ally"],
   ["Fake Tutorial", "Make Your Parents Believe You Are Studying"],
   ["Re:Meme", "Siva Manasula Sakthi"],
   ["K-Pop Takeover", "Stray Kids – This and That"],
   ["Chef’s Kiss", "The Little Gourmet", "Lunch for a school kid"]
  ],
  "Simhastra":[
   ["Pump It Up", "Ribbon Streamers"]
  ]
 },
 "Valerians":{
  "Kalakrithi":[
   ["Monochrome Muse", "Echoes of Silence"],
   ["The Living Canvas", "Beauty of Imperfections"],
   ["Inkfluence", "Bookmark"],
   ["Couture Cuticles", "Chrome Future", "Futuristic"],
   ["Hennaissance", "Kolam"],
   ["Bling & Beyond", "Fairy", "Shrink plastic"],
   ["Suits & Strokes", "Legends Never Die"],
   ["Twist It Up", "Lily"],
   ["Regal Creations", "Evil Queen"],
   ["Rangotsav", "Sikh Empire"],
   ["Tiny Treasures", "Tangled"],
   ["Relics of Power & Maison de Beauté", "Sorcerer’s Staff", "Maleficent / Gandalf"],
   ["Sculptopia", "Pocket-sized Monuments"],
   ["Chromatic Dreams", "Dreams That Don’t Make Sense"],
   ["Canvas in a Curve", "The Royal Suit"],
   ["Reflectra", "Crystal Reflections"],
   ["Couture Creations", "Petals / Leaves"],
   ["Faces in Art", "Pharaoh"],
   ["Tangled Tales", "Arctic Wonderland"],
   ["Fame & Frame", "Avengers: Doomsday"],
   ["Cooking Palette", "Regional Street Cart Showdown"]
  ],
  "Alankara":[
   ["Kavya Nritta", "Draupadi’s Vastraharan"],
   ["Samvada", "Shiva and Kali"],
   ["Raganza", "Krishna Leela", "Shared with Zephyrians"],
   ["Ace the Mic", "Love & Heartbreak"],
   ["House of Harmony", "Heartbreak"],
   ["Anantya", "Vintage Vow", "Ambikapathi and Amaravathy"],
   ["Aattam Paattam Kondattam", "Nakku Mukka", "Prop: Any ball"],
   ["Equinox", "Parallel Universe"],
   ["Arcadia", "Chess / Domino Effect"],
   ["Runway Reign", "Milan + Survival"],
   ["Navarasa", "Family"],
   ["Electric Mayhem", "Sziget Festival", "Artist: DIVINE"],
   ["Vilambara Idaivelli", "Lie Detector"],
   ["Mic Drop, Channel Hop", "Rasi Palan"],
   ["Miss Fit", "SZA", "Song: Kalasala (Osthi) 0:21–1:51"]
  ],
  "Alterverse":[
   ["Cineverse", "How to Lose a Guy in 10 Days"],
   ["Glamora", "Seven Deadly Sins"],
   ["Recruitment Reel", "Professional Overthinker"],
   ["Unhinged Adzap", "Memory Deleter"],
   ["Rolling In", "Friends"],
   ["Fake Tutorial", "Survive a Group Project Without Contributing"],
   ["Re:Meme", "Inime Ippadithaan"],
   ["K-Pop Takeover", "TWICE – I Can’t Stop Me"],
   ["Chef’s Kiss", "Whisk and Wonder", "Baking"]
  ],
  "Simhastra":[
   ["Pump It Up", "Hula Hoops"]
  ]
 },
 "Azcardians":{
  "Kalakrithi":[
   ["Monochrome Muse", "Nature Takes Over"],
   ["The Living Canvas", "Phoenix: Death and Rebirth"],
   ["Inkfluence", "Wedding Invite"],
   ["Couture Cuticles", "A Thousand and One Nights", "Folklore"],
   ["Hennaissance", "Elephant"],
   ["Bling & Beyond", "Mythical Creatures", "Mermaid, siren, etc. · Seashells"],
   ["Suits & Strokes", "Arcane: The Fate Cards"],
   ["Twist It Up", "Sunflower"],
   ["Regal Creations", "Glinda the Good Witch"],
   ["Rangotsav", "Vijayanagara Empire"],
   ["Tiny Treasures", "Tinker Bell"],
   ["Relics of Power & Maison de Beauté", "War Hammer", "Thor / Harley Quinn"],
   ["Sculptopia", "Things with Faces"],
   ["Chromatic Dreams", "Portals to the Unknown"],
   ["Canvas in a Curve", "The Birth of Venus"],
   ["Reflectra", "Heritage in Reflection"],
   ["Couture Creations", "Cards"],
   ["Faces in Art", "Masquerade Ball"],
   ["Tangled Tales", "Whimsical Cottage"],
   ["Fame & Frame", "96"],
   ["Cooking Palette", "Breakfast for Dinner", "Brinner remix"]
  ],
  "Alankara":[
   ["Kavya Nritta", "Rukmini Kalyanam"],
   ["Samvada", "Krishna and Balarama"],
   ["House of Harmony", "Attraction"],
   ["Navarasa", "Dark Comedy"]
  ],
  "Alterverse":[
   ["Cineverse", "Fight Club"],
   ["Glamora", "Avant-Garde Extravaganza"],
   ["Recruitment Reel", "Professional Third Wheel"],
   ["Unhinged Adzap", "Auto Head Nodder"],
   ["Rolling In", "Suits"],
   ["Fake Tutorial", "Get Rich Without Working"],
   ["Re:Meme", "All in All Azhagu Raja"],
   ["K-Pop Takeover", "ATEEZ – Bad"],
   ["Chef’s Kiss", "Virundhu Vaibhavam", "Saiva virundhu"]
  ]
 },
 "Super Giants of Saveetha":{
  "Kalakrithi":[
   ["Monochrome Muse", "The Cage We Build"],
   ["The Living Canvas", "The Mask We Wear"],
   ["Inkfluence", "Inspirational Quote"],
   ["Couture Cuticles", "Garden in Bloom", "Flowery"],
   ["Hennaissance", "Lotus"],
   ["Bling & Beyond", "Gothic", "Lace / threads"],
   ["Suits & Strokes", "A World of Wonders"],
   ["Twist It Up", "Rose"],
   ["Regal Creations", "Queen of Hearts"],
   ["Rangotsav", "Rajput Kingdom"],
   ["Tiny Treasures", "Inside Out"],
   ["Relics of Power & Maison de Beauté", "Royal Spear", "Ares / Leonidas"],
   ["Sculptopia", "Hybrid Creature"],
   ["Chromatic Dreams", "The Kingdom of Cards"],
   ["Canvas in a Curve", "Water Lilies", "Claude Monet"],
   ["Reflectra", "Ocean in Motion"],
   ["Couture Creations", "Tissue"],
   ["Faces in Art", "Medusa"],
   ["Tangled Tales", "Below the Sea"],
   ["Fame & Frame", "Enthiran"],
   ["Cooking Palette", "Time Travel Decades"]
  ],
  "Alankara":[
   ["Kavya Nritta", "Narasimha Avataram"],
   ["Samvada", "Ardhanarishvara"],
   ["Raganza", "Nadha Brahmam", "Shared with Gregorians"],
   ["Ace the Mic", "Power & Glory"],
   ["House of Harmony", "Passion"],
   ["Aattam Paattam Kondattam", "Hey Vetri Velaa", "Prop: Kuthu waist sash / colourful cloth"],
   ["Equinox", "Two Minutes Before Goodbye"],
   ["Arcadia", "Snakes and Ladders"],
   ["Navarasa", "Horror"],
   ["Electric Mayhem", "Tomorrowland", "Artist: Diljit Dosanjh"],
   ["Vilambara Idaivelli", "Stocking"],
   ["Mic Drop, Channel Hop", "Koffee with Karan"]
  ],
  "Alterverse":[
   ["Cineverse", "F1: The Movie"],
   ["Glamora", "SFX Makeup Universe"],
   ["Recruitment Reel", "Minister of Excuses"],
   ["Unhinged Adzap", "Fake Competition Injector"],
   ["Rolling In", "Brooklyn Nine-Nine"],
   ["Fake Tutorial", "Pretend You Understand a Boring Conversation"],
   ["Re:Meme", "Settai"],
   ["K-Pop Takeover", "BTS – Butter"],
   ["Chef’s Kiss", "La Dolce Cucina", "Italian cuisine"]
  ]
 },
 "Invincibles":{
  "Kalakrithi":[
   ["Monochrome Muse", "Dream World"],
   ["The Living Canvas", "Ocean Wonders"],
   ["Inkfluence", "Royal Letter Writing"],
   ["Couture Cuticles", "Micro Masterpieces", "Miniature world"],
   ["Hennaissance", "Leaves"],
   ["Bling & Beyond", "Celestial", "Glass"],
   ["Suits & Strokes", "Rise from the Ashes"],
   ["Twist It Up", "Hyacinth"],
   ["Regal Creations", "The White Queen"],
   ["Rangotsav", "Chola Dynasty"],
   ["Tiny Treasures", "Smurfs"],
   ["Relics of Power & Maison de Beauté", "Bow and Arrow", "Katniss / Merida"],
   ["Sculptopia", "The Human Condition"],
   ["Chromatic Dreams", "Future in Ruins"],
   ["Canvas in a Curve", "Sunflowers", "Van Gogh"],
   ["Reflectra", "The Royal Mirror"],
   ["Couture Creations", "Pencil Shavings"],
   ["Faces in Art", "The Game Master"],
   ["Tangled Tales", "Enchanted Botanicals"],
   ["Fame & Frame", "PK"],
   ["Cooking Palette", "The ₹300 Budget Challenge"]
  ]
 }
};
// Jackpots (Lots tab → JACKPOTS dropdown): JP["Team name"]={"Category":[...]}. Categories always show in the order Simhastra, Akshara, Kalakrithi, Alankara, Alterverse.
// Simhastra items are ["Boys" or "Girls", "Event"]; other items are just the event name. Teams in TEAMS but not here show “To be announced”.
const JP={
 "Gregorians":{"Simhastra":[["Boys","Cricket"],["Girls","Basketball"]],"Akshara":["கருத்துக் கச்சேரி"],"Kalakrithi":["Monochrome Muse"],"Alankara":["Ace the Mic"],"Alterverse":["Unhinged Adzap"]},
 "Centaurians":{"Simhastra":[["Boys","Tennis (Singles)"],["Girls","Badminton (Singles)"]],"Akshara":["செந்தமிழ்ச் செல்வன்"],"Kalakrithi":["Fame & Frame"],"Alankara":["Kavya Nritta"],"Alterverse":["Short Film Trailer"]},
 "Zephyrians":{"Simhastra":[["Boys","Throwball"],["Girls","Pickleball"]],"Akshara":["கவியருவி"],"Kalakrithi":["Monochrome Muse"],"Alankara":["Aattam Paattam Kondattam"],"Alterverse":["Recruitment Reel"]},
 "Kyros":{"Simhastra":[["Boys","Table Tennis (Doubles)"],["Girls","Football"]],"Akshara":["Out of the Deck"],"Kalakrithi":["Petal Palette"],"Alankara":["Miss Fit"],"Alterverse":["Glamoura"]},
 "Valerians":{"Simhastra":[["Boys","Badminton (Singles)"],["Girls","Kho-Kho"]],"Akshara":["The Devil’s Advocate"],"Kalakrithi":["Relics of Power"],"Alankara":["Aattam Paattam Kondattam"],"Alterverse":["Dance Reel"]},
 "Super Giants of Saveetha":{"Simhastra":[["Boys","Volleyball"],["Girls","Basketball"]],"Akshara":["கண்ணில் படும்… கருத்தில் பிடி!"],"Kalakrithi":["Cooking Palette"],"Alankara":["Vilambara Idaivelli"]},
 "Azcardians":{"Simhastra":[["Boys","Kabaddi"]]}   // the others still to be announced
};
// The JACKPOTS banners, two to a row, in this order (a team left out here goes at the end)
const JPROWS=[["Gregorians","Centaurians"],["Zephyrians","Kyros"],["Valerians","Super Giants of Saveetha"],["Azcardians","Invincibles"]];
const ORDER=[6,3,0,2,1,5];            // order of cards on the Events tab (6 = Imperium Royale, first)
const O=n=>[n,3,"Outdoor"],I=n=>[n,3,"Indoor"],Q=n=>[n,3,"Esports"];
// Simhastra + festival-wide items: [date YYYY-MM-DD, [[name, category (3 Simhastra, 4 festival-wide, 6 Imperium Royale), group, time, results date], ...]]
// results date: only for an event whose points come on a later day than it starts (the Queen's Gambit: roses from 31 Dec, results 4 Jan)
const S0=[
["2026-12-10",[["Banner Reveal",4]]],
["2026-12-19",[["Supergame",4,"","3 – 8 PM"]]],
["2026-12-20",[O("Marathon"),O("Cricket (M/W)"),O("Tennikoit")]],
["2026-12-24",[O("Basketball (M/W)")]],
["2026-12-25",[O("Kabbadi (M/W)"),Q("PUBG: BATTLEGROUND"),Q("EA SPORTS FC 26 (FIFA)"),Q("ROCKET LEAGUE"),Q("WWE 2K26"),O("Iron-man/woman")]],
["2026-12-26",[O("Throwball (M/W)"),O("Football (M/W)")]],
["2026-12-27",[I("Pickleball"),I("Table Tennis"),I("Badminton"),I("Chess"),I("Carrom")]],
["2026-12-28",[O("Volleyball (M/W)"),["Battle Dance",3,"Dance"]]],
["2026-12-29",[O("Kho-Kho (M/W)")]],
["2026-12-30",[O("Tennis"),O("Swimming")]],
["2026-12-31",[O("Cheerleading"),["The Queen’s Gambit",6,"","Results 4 Jan","2027-01-04"]]],
["2027-01-01",[O("Athletics"),O("Dodgeball")]],
["2027-01-03",[["DJ Night",4]]],
["2027-01-04",[["CARDIVAL",6,"","12:00 – 4:00 PM"]]],
["2027-01-05",[["Buffer",4]]]];
// Sub-event lists shown under an event (schedule, Events tab, event card): SUB["Event name"]=[["Heading or empty",["item",...]],...]
// Each item gets its own 1st–3rd in the scoring site, one per division: "– Men & Women" or "(Men’s & Women’s)" = two, "– Men" / "(Men only)" = men, no division = one.
// Results are saved under the item's text: change an item's wording only before its results are entered.
const SUB={
"Swimming":[["",["25-metre stroke event (Men only)","25-metre freestyle (Women’s only)","50-metre freestyle (Men only)","2 × 50-metre relay (Men only)","2 × 25-metre relay (Women’s only)","4 × 25-metre mixed relay"]]],
"Athletics":[["Track events",["1500m – Men","800m – Women","400m – Men & Women","200m – Men & Women","100m – Men & Women","4 × 100m Relay – Men & Women","4 × 100m Mixed Relay"]],["Field events",["Long Jump – Men & Women","Shot Put – Men & Women","Discus Throw – Men & Women","Javelin Throw – Men & Women"]]]};
// Timed lists: [category 0 Kalakrithi / 1 Alankara / 2 Akshara, section (Akshara: 0 Carré Noir, 1 साहित्य, 2 வாகை சூடவா), group, date, [[name, time], ...]]
const L=[
[0,"","Day 1","2027-01-02",[["Palette of Flavours","8:30 AM – 12:30 PM"],["Shutter Symphony","10:30 AM – 3:30 PM"],["Monochrome Muse","12:30 – 1:30 PM"],["The Living Canvas","1:00 – 2:00 PM"],["Inkfluence","2:10 – 2:40 PM"],["Coutre Cuticles","2:20 – 2:50 PM"],["Hennaissance","3:00 – 4:00 PM"],["Bling & Beyond","3:10 – 4:10 PM"],["Suits & Strokes","4:20 – 5:05 PM"],["Twist it up","4:30 – 5:00 PM"],["Regal Creations","5:15 – 6:00 PM"],["Surprise Event 1","5:40 – 6:10 PM"]]],
[0,"","Day 2","2027-01-03",[["Rangotsav","8:00 – 9:30 AM"],["Tiny Treasures","8:00 – 9:00 AM"],["Relics of Power","8:50 – 10:20 AM"],["Sculptopia","10:30 – 11:15 AM"],["Chromatic Dreams","11:05 – 11:50 AM"],["Canvas in a Curve","12:00 – 12:40 PM"],["Reflectra","12:30 – 1:15 PM"],["Surprise Event 2","1:25 – 1:55 PM"],["Couture Creations","2:05 – 2:45 PM"],["Faces in Art","3:15 – 4:00 PM"]]],
[0,"","Day 3","2027-01-04",[["Tangled Tales","3:00 – 3:40 PM"],["Petal Palette","3:00 – 3:30 PM"],["Crochella","3:50 – 4:20 PM"],["Maison De Beauté","3:50 – 4:50 PM"],["Surprise Event 3","5:00 – 5:30 PM"],["Fame & Frame","5:00 – 5:45 PM"],["Surprise Event 4","5:55 – 6:25 PM"],["Kagami","5:55 – 6:30 PM"]]],
[1,"","Day 1","2027-01-06",[["INAUGURATION","8:30 – 9:30 AM"],["KAVYA NRITTA","9:45 – 10:35 AM"],["SAMVADA","10:35 – 11:05 AM"],["THE PASURAM CHALLENGE","11:05 – 11:35 AM"],["RAGANZA","11:35 AM – 12:00 PM"],["ACE THE MIC","12:15 – 12:50 PM"],["HOUSE OF HARMONY","12:50 – 1:40 PM"],["FULL HOUSE OF SOUNDS","1:45 – 2:30 PM"],["ANANTYA","2:40 – 4:45 PM"],["ALTER EGO","4:55 – 5:20 PM"],["AATTAM PAATTAM KONDATTAM","5:30 – 6:20 PM"],["RUNWAY REIGN","6:30 – 9:00 PM"]]],
[1,"","Day 2","2027-01-07",[["BEATNIK","8:30 – 9:00 AM"],["ACE OF STRINGS","9:45 – 10:15 AM"],["DECK OF BEATS","10:15 – 10:40 AM"],["NAVARASA","10:50 AM – 12:05 PM"],["ELECTRIC MAYHEM","12:15 – 12:50 PM"],["VILAMBARA IDAIVELLI","1:00 – 1:35 PM"],["MIC DROP, CHANNEL HOP","1:45 – 2:20 PM"],["EQUINOX","2:30 – 2:50 PM"],["ARACADIA","3:00 – 3:50 PM"],["MISS FIT","4:00 – 4:40 PM"],["CLOSING CEREMONY","5:00 – 6:30 PM"]]],
[2,0,"Day 1","2026-12-30",[["CLASH OF ACES (Prelims)","9:00 – 10:15 AM"],["IN A HEARTBEAT","10:15 – 10:25 AM"],["CLASH OF ACES (Semi)","10:25 – 10:45 AM"],["THE DEVIL’S ADVOCATE","10:45 – 11:10 AM"],["WRITTEN IN CARDS","11:10 – 11:50 AM"],["CLASH OF ACES (Finals)","11:50 AM – 12:10 PM"],["SURPRISE EVENT I"]]],
[2,0,"Day 2","2026-12-31",[["JACK OF ALL TALES","8:30 – 9:15 AM"],["OUT OF THE DECK","9:15 – 10:00 AM"],["SURPRISE EVENT II","10:15 – 11:00 AM"],["SUITS AND QUERIES","11:00 – 11:15 AM"],["POKER FACE","11:20 – 11:25 AM"],["THE POST-CREDITS DRAW","11:30 AM – 12:30 PM"]]],
[2,1,"दिन 1","2026-12-30",[["अजब प्रेम की ग़ज़ब कहानी","1:30 – 2:00 PM"],["शब्द कोश","1:30 – 1:50 PM"],["पहचान कौन?","2:00 – 2:20 PM"],["जोड़िये और बताइए","2:30 – 2:45 PM"],["सरप्राइज़ इवेंट 1","2:45 – 3:00 PM"]]],
[2,1,"दिन 2","2026-12-31",[["के.बी.सी","1:30 – 2:00 PM"],["किल दिल","2:05 – 2:20 PM"],["परिवर्तन","2:25 – 2:40 PM"],["सरप्राइज़ इवेंट 2","2:45 – 3:00 PM"]]],
[2,2,"நாள் – 1","2026-12-30",[["நடுவுல கொஞ்சம் பக்கத்த காணோம்"],["கவியருவி"],["செந்தமிழ்ச் செல்வன்"],["நா நழுவுதே!"],["எல்லாம் புதிது"],["கண்ணில் படும்… கருத்தில் பிடி!"],["புதுசா இருக்கே – 1"],["கண்டுபிடி பார்க்கலாம்"],["புதுசா இருக்கே – 2"],["புதுசா இருக்கே – 3"]]],
[2,2,"நாள் – 2","2026-12-31",[["கருத்துக் கச்சேரி"],["கருத்துக் கச்சேரி – இறுதிச்சுற்று"],["செய்தி வாசித்தல்"],["தெருக்கூத்து"],["சினிமா சரவெடி"],["அடுத்த வரி என்ன?"],["Surprise Event"]]]];   // Surprise Event: added 31 Dec, each batch's points typed in   // organisers (30 Dec): கண்ணில் படும்…, கண்டுபிடி பார்க்கலாம் and புதுசா இருக்கே – 3 were held on Day 1; கருத்துக் கச்சேரி and செய்தி வாசித்தல் are on Day 2
/* English names of the வாகை சூடவா (Tamil literature) events: shown after the Tamil name on the main site ("கவியருவி · Kaviyaruvi").
   The scoring site can change one for an event (its English name box). */
const EN_NAMES={"கருத்துக் கச்சேரி":"Karuthu Kacheri","நடுவுல கொஞ்சம் பக்கத்த காணோம்":"Naduvula Konjam Pakkatha Kaanom","கவியருவி":"Kaviyaruvi",
 "செந்தமிழ்ச் செல்வன்":"Sentamizh Selvan","நா நழுவுதே!":"Naa Naluvudhe","எல்லாம் புதிது":"Ellam Pudhidhu","கண்ணில் படும்… கருத்தில் பிடி!":"Kannil Padum… Karuthil Pidi",
 "செய்தி வாசித்தல்":"Seithi Vaasithal","புதுசா இருக்கே – 1":"Pudhusa Iruke 1","கண்டுபிடி பார்க்கலாம்":"Kandupudi Paarkalam","புதுசா இருக்கே – 2":"Pudhusa Iruke 2",
 "புதுசா இருக்கே – 3":"Pudhusa Iruke 3","கருத்துக் கச்சேரி – இறுதிச்சுற்று":"Karuthu Kacheri – Final","தெருக்கூத்து":"Therukoothu","சினிமா சரவெடி":"Cinema Saravedi",
 "அடுத்த வரி என்ன?":"Adutha Vari Enna?"};
// Alterverse (online): [name, date]
const AV=[["Dance Reel","2026-12-19"],["Funny Reel","2026-12-20"],["Cineverse","2026-12-21"],["Comic Panel","2026-12-22"],["Glamoura","2026-12-23"],["Recruitment Reel","2026-12-24"],["Unhinged Adzap","2026-12-25"],["Re:Meme","2026-12-26"],["Fake Tutorials","2026-12-27"],["Rolling In","2026-12-27"],["K-Pop TAKEOVER","2026-12-28"],["Chef’s Kiss","2026-12-29"],["Short Film Trailer","2026-12-30"]];
