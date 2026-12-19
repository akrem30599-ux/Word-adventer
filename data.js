/* REFACTOR_V131 data */
"use strict";
const CONFIG={MAX_HEARTS:5,HEART_PRICE:20,HEART_REGEN_MIN:30,FREEZE_PRICE:50,MAX_FREEZES:2,SCHEMA_VERSION:2,EXPORT_REMIND_PLAY_DAYS:7,WEEKLY_REWARDS:[50,30,20],WEEKLY_REWARD_CAP:50,STORY_XP:20};
const STAGES=[
 {name:"الحيوانات",emo:"🦁",words:[
  {ar:"قطة",en:"Cat",emo:"🐱"},{ar:"كلب",en:"Dog",emo:"🐶"},{ar:"طائر",en:"Bird",emo:"🐦"},
  {ar:"سمكة",en:"Fish",emo:"🐟"},{ar:"أسد",en:"Lion",emo:"🦁"}]},
 {name:"الطعام",emo:"🍎",words:[
  {ar:"تفاحة",en:"Apple",emo:"🍎"},{ar:"موزة",en:"Banana",emo:"🍌"},{ar:"خبز",en:"Bread",emo:"🍞"},
  {ar:"حليب",en:"Milk",emo:"🥛"},{ar:"بيضة",en:"Egg",emo:"🥚"}]},
 {name:"الألوان",emo:"🎨",words:[
  {ar:"أحمر",en:"Red",emo:"🔴"},{ar:"أزرق",en:"Blue",emo:"🔵"},{ar:"أخضر",en:"Green",emo:"🟢"},
  {ar:"أصفر",en:"Yellow",emo:"🟡"},{ar:"أسود",en:"Black",emo:"⚫"}]},
 {name:"المدرسة",emo:"🎒",words:[
  {ar:"كتاب",en:"Book",emo:"📚"},{ar:"قلم",en:"Pen",emo:"🖊️"},{ar:"حقيبة",en:"Bag",emo:"🎒"},
  {ar:"مدرسة",en:"School",emo:"🏫"},{ar:"معلّمة",en:"Teacher",emo:"👩‍🏫"}]},
 {name:"البيت",emo:"🏠",words:[
  {ar:"بيت",en:"House",emo:"🏠"},{ar:"باب",en:"Door",emo:"🚪"},{ar:"مفتاح",en:"Key",emo:"🔑"},
  {ar:"سرير",en:"Bed",emo:"🛏️"},{ar:"كرسي",en:"Chair",emo:"🪑"}]},
 {name:"الطبيعة",emo:"🌳",words:[
  {ar:"شمس",en:"Sun",emo:"☀️"},{ar:"قمر",en:"Moon",emo:"🌙"},{ar:"نجمة",en:"Star",emo:"⭐"},
  {ar:"شجرة",en:"Tree",emo:"🌳"},{ar:"زهرة",en:"Flower",emo:"🌸"}]},
 {name:"العائلة",emo:"👨‍👩‍👧",words:[
  {ar:"أب",en:"Father",emo:"👨"},{ar:"أم",en:"Mother",emo:"👩"},{ar:"أخ",en:"Brother",emo:"👦"},
  {ar:"أخت",en:"Sister",emo:"👧"},{ar:"طفل",en:"Baby",emo:"👶"}]},
 {name:"الجسم",emo:"🧍",words:[
  {ar:"عين",en:"Eye",emo:"👁️"},{ar:"يد",en:"Hand",emo:"✋"},{ar:"قدم",en:"Foot",emo:"🦶"},
  {ar:"شعر",en:"Hair",emo:"💇"},{ar:"قلب",en:"Heart",emo:"❤️"}]},
 {name:"المواصلات",emo:"🚗",words:[
  {ar:"سيارة",en:"Car",emo:"🚗"},{ar:"حافلة",en:"Bus",emo:"🚌"},{ar:"قطار",en:"Train",emo:"🚆"},
  {ar:"طائرة",en:"Plane",emo:"✈️"},{ar:"دراجة",en:"Bike",emo:"🚲"}]},
 {name:"المهن",emo:"👩‍⚕️",words:[
  {ar:"طبيب",en:"Doctor",emo:"🧑‍⚕️"},{ar:"مزارع",en:"Farmer",emo:"🧑‍🌾"},{ar:"طبّاخ",en:"Cook",emo:"🧑‍🍳"},
  {ar:"شرطي",en:"Police",emo:"👮"},{ar:"فنّان",en:"Artist",emo:"🧑‍🎨"}]},
 {name:"الأفعال",emo:"🏃",tier:1,words:[
  {ar:"يركض",en:"Run",emo:"🏃"},{ar:"يقفز",en:"Jump",emo:"🤾"},{ar:"يسبح",en:"Swim",emo:"🏊"},
  {ar:"يقرأ",en:"Read",emo:"📖"},{ar:"يكتب",en:"Write",emo:"✍️"}]},
 {name:"الصفات",emo:"🐘",tier:1,words:[
  {ar:"كبير",en:"Big",emo:"🐘"},{ar:"صغير",en:"Small",emo:"🐜"},{ar:"سريع",en:"Fast",emo:"⚡"},
  {ar:"بطيء",en:"Slow",emo:"🐢"},{ar:"سعيد",en:"Happy",emo:"😊"}]},
 {name:"الطقس",emo:"🌧️",tier:1,words:[
  {ar:"مطر",en:"Rain",emo:"🌧️"},{ar:"ثلج",en:"Snow",emo:"❄️"},{ar:"رياح",en:"Wind",emo:"💨"},
  {ar:"سحابة",en:"Cloud",emo:"☁️"},{ar:"عاصفة",en:"Storm",emo:"⛈️"}]},
 {name:"في المدينة",emo:"🌉",tier:1,words:[
  {ar:"شارع",en:"Street",emo:"🛣️"},{ar:"جسر",en:"Bridge",emo:"🌉"},{ar:"سوق",en:"Market",emo:"🏪"},
  {ar:"مستشفى",en:"Hospital",emo:"🏥"},{ar:"حديقة",en:"Park",emo:"🏞️"}]},
 {name:"الوقت",emo:"⏰",tier:1,words:[
  {ar:"صباح",en:"Morning",emo:"🌅"},{ar:"ليل",en:"Night",emo:"🌃"},{ar:"أسبوع",en:"Week",emo:"📅"},
  {ar:"شهر",en:"Month",emo:"🗓️"},{ar:"سنة",en:"Year",emo:"🎂"}]},
 {name:"السفر",emo:"✈️",tier:1,words:[
  {ar:"تذكرة",en:"Ticket",emo:"🎫"},{ar:"فندق",en:"Hotel",emo:"🏨"},{ar:"خريطة",en:"Map",emo:"🗺️"},
  {ar:"كاميرا",en:"Camera",emo:"📷"},{ar:"جواز سفر",en:"Passport",emo:"🛂"}]},
 {name:"المشاعر",emo:"🤩",tier:2,words:[
  {ar:"فخور",en:"Proud",emo:"🦚"},{ar:"متوتر",en:"Nervous",emo:"😬"},{ar:"متحمس",en:"Excited",emo:"🤩"},
  {ar:"هادئ",en:"Calm",emo:"🧘"},{ar:"شجاع",en:"Brave",emo:"🦁"}]},
 {name:"العلوم",emo:"🧪",tier:2,words:[
  {ar:"طاقة",en:"Energy",emo:"⚡"},{ar:"جاذبية",en:"Gravity",emo:"🌍"},{ar:"تجربة",en:"Experiment",emo:"🧪"},
  {ar:"كوكب",en:"Planet",emo:"🪐"},{ar:"أكسجين",en:"Oxygen",emo:"💨"}]},
 {name:"البيئة",emo:"🌲",tier:2,words:[
  {ar:"غابة",en:"Forest",emo:"🌲"},{ar:"نهر",en:"River",emo:"🏞️"},{ar:"صحراء",en:"Desert",emo:"🏜️"},
  {ar:"جزيرة",en:"Island",emo:"🏝️"},{ar:"محيط",en:"Ocean",emo:"🌊"}]},
 {name:"العمل",emo:"💼",tier:2,words:[
  {ar:"اجتماع",en:"Meeting",emo:"🤝"},{ar:"مشروع",en:"Project",emo:"📊"},{ar:"راتب",en:"Salary",emo:"💰"},
  {ar:"زبون",en:"Customer",emo:"🛍️"},{ar:"نجاح",en:"Success",emo:"🏆"}]},
 {name:"التقنية",emo:"💻",tier:2,words:[
  {ar:"حاسوب",en:"Computer",emo:"💻"},{ar:"إنترنت",en:"Internet",emo:"🌐"},{ar:"كلمة سر",en:"Password",emo:"🔐"},
  {ar:"شاشة",en:"Screen",emo:"🖥️"},{ar:"بطارية",en:"Battery",emo:"🔋"}]},
 {name:"الأفكار",emo:"🧠",tier:2,words:[
  {ar:"حرية",en:"Freedom",emo:"🕊️"},{ar:"معرفة",en:"Knowledge",emo:"🧠"},{ar:"مستقبل",en:"Future",emo:"🔮"},
  {ar:"قرار",en:"Decision",emo:"🎯"},{ar:"تحدٍّ",en:"Challenge",emo:"🧗"}]}
];
const TIERS=[{name:"🌱 مستوى المبتدئ",from:0,to:9},{name:"🌿 مستوى المتوسط",from:10,to:15},{name:"🌳 مستوى المتقدم",from:16,to:21}];
const WORLDS=[{name:"عالم الاكتشاف",from:0,to:4},{name:"عالم المعرفة",from:5,to:9},
 {name:"عالم التوسّع",from:10,to:12},{name:"عالم المدينة والسفر",from:13,to:15},
 {name:"عالم الأفكار والمشاعر",from:16,to:18},{name:"عالم العلم والعمل",from:19,to:21}];
const SCARVES=[{id:'green',name:'أخضر',price:0},{id:'blue',name:'أزرق',price:40},{id:'red',name:'أحمر',price:40},{id:'purple',name:'بنفسجي',price:60},{id:'gold',name:'ذهبي',price:100},{id:'rainbow',name:'قوس قزح',price:180}];
const STORY_DICT={fox:"ثعلب",sees:"يرى",a:"أداة نكرة",the:"الـ التعريف",is:"يكون",happy:"سعيد",loves:"يحب",they:"هم",play:"يلعبون",in:"في",i:"أنا",big:"كبير",we:"نحن",today:"اليوم",see:"يرى",city:"مدينة",love:"يحب",cat:"قطة",house:"بيت",train:"قطار",park:"حديقة",sun:"شمس",fast:"سريع"};
const STORIES=[
 {title:"فوكس والقطة",emo:"🦊",sentences:[
   {en:"Fox sees a cat.",ar:"يرى فوكس قطة."},
   {en:"The cat is happy.",ar:"القطة سعيدة."},
   {en:"Fox loves the cat.",ar:"فوكس يحب القطة."},
   {en:"They play in the house.",ar:"يلعبان في البيت."}],
  questions:[
   {q:"ماذا رأى فوكس؟",opts:["قطة","كلب","سمكة"],a:0},
   {q:"أين لعبا؟",opts:["في المدرسة","في البيت","في السوق"],a:1}]},
 {title:"رحلة إلى المدينة",emo:"🏙️",sentences:[
   {en:"I see a big city.",ar:"أرى مدينة كبيرة."},
   {en:"The train is fast.",ar:"القطار سريع."},
   {en:"We love the park.",ar:"نحب الحديقة."},
   {en:"The sun is happy today.",ar:"الشمس سعيدة اليوم."}],
  questions:[
   {q:"كيف كان القطار؟",opts:["بطيئًا","سريعًا","صغيرًا"],a:1},
   {q:"ماذا نحب؟",opts:["الحديقة","السوق","الجسر"],a:0}]},
];
const FOX_MOOD_MAP={idle:"idle",happy:"thumbs",cheer:"celebrate",think:"think",sad:"sad",surprised:"surprised",victory:"star",proud:"star",determined:"angry",sleep:"sad",encouraging:"thumbs",explaining:"wave",wave:"wave",run:"run",angry:"angry",star:"star",thumbs:"thumbs",celebrate:"celebrate"};
const FOX_RIG_MOODS=["idle","happy","cheer"];

/* FOX_CONTROLLER_V121: reusable hybrid Fox controller (multi-part SVG-ready).
   One mood -> expression pose + CSS animation class + sparkles mapping.
   Whole-image poses now; layered head/eyes/arms/tail parts plug into
   FoxAnim.apply later without touching game logic, saves or rewards. */;
const FOX_ANIM_MAP={
 idle:{pose:"idle",anim:"foxAlive",sparkles:false},
 happy:{pose:"thumbs",anim:"foxAliveJump",sparkles:true},
 cheer:{pose:"celebrate",anim:"foxAliveCelebrate",sparkles:true},
 think:{pose:"think",anim:"foxAliveThink",sparkles:false},
 sad:{pose:"sad",anim:"foxAliveSad",sparkles:false},
 surprised:{pose:"surprised",anim:"foxAlivePop",sparkles:false},
 victory:{pose:"star",anim:"foxAliveCelebrate",sparkles:true},
 proud:{pose:"star",anim:"foxAliveCelebrate",sparkles:true},
 determined:{pose:"angry",anim:"foxAliveShake",sparkles:false},
 sleep:{pose:"sad",anim:"foxAliveSad",sparkles:false},
 encouraging:{pose:"thumbs",anim:"foxAliveJump",sparkles:true},
 explaining:{pose:"wave",anim:"foxAliveWave",sparkles:false},
 wave:{pose:"wave",anim:"foxAliveWave",sparkles:false},
 run:{pose:"run",anim:"foxAliveRun",sparkles:false}
};
const STAGE_ICONS=["animals", "food", "colors", "school", "home", "nature", "family", "body", "transport", "jobs", "actions", "adjectives", "weather", "city", "time", "travel", "feelings", "science", "environment", "work", "technology", "ideas"];
const DEGREES=[
 {id:1,cefr:"A1.1",name:"الأساسيات",icon:"🌱",from:0,to:4,focus:"كلمات الحياة اليومية الأولى: تعرّف واستماع"},
 {id:2,cefr:"A1.2",name:"بناء الجمل",icon:"🌿",from:5,to:9,focus:"ربط الكلمات في جمل قصيرة واسترجاع المعنى"},
 {id:3,cefr:"A2.1",name:"التعبير اليومي",icon:"🌳",from:10,to:12,focus:"أفعال وصفات وطقس: استرجاع دون صور"},
 {id:4,cefr:"A2.2",name:"المواقف الحقيقية",icon:"🧭",from:13,to:15,focus:"مدينة ووقت وسفر: إنتاج وكتابة"},
 {id:5,cefr:"B1.1",name:"الأفكار والمشاعر",icon:"💡",from:16,to:18,focus:"مشاعر وعلوم وبيئة: فهم في سياق"},
 {id:6,cefr:"B1.2",name:"الإتقان",icon:"🏆",from:19,to:21,focus:"عمل وتقنية وأفكار: إنتاج واثق"}];
const LEVELS=[{xp:0,name:"🌱 مبتدئ"},{xp:100,name:"🧭 مستكشف الكلمات"},{xp:250,name:"⚡ متعلم نشيط"},{xp:500,name:"🏆 بطل المفردات"},{xp:900,name:"🎓 خبير الإنجليزية"},{xp:1500,name:"🦊 أسطورة فوكس"}];
const SHOP=[
 {id:"cap",ic:"🧢",name:"قبعة رياضية",price:30},
 {id:"scarf",ic:"🧣",name:"وشاح المغامرات",price:35},
 {id:"glasses",ic:"🕶️",name:"نظارة شمسية",price:40},
 {id:"phones",ic:"🎧",name:"سماعات الموسيقى",price:45},
 {id:"hat",ic:"🎩",name:"قبعة الساحر",price:50},
 {id:"bag",ic:"🎒",name:"حقيبة المغامرات",price:60},
 {id:"halo",ic:"🌟",name:"هالة النجوم",price:100},
 {id:"crown",ic:"👑",name:"تاج أسطورة فوكس",price:150},
 {id:"freeze",ic:"🧊",name:"حماية السلسلة (يوم واحد)",price:CONFIG.FREEZE_PRICE,consumable:true}
];
const EDU_TITLES={tpr:"🏃 اسمع ونفّذ",odd:"🧩 الكلمة المختلفة",cloze:"📖 أكمل القصة",shadow:"🗣️ صدى فوكس"};
const IELTS_BANK={
listening:[
 {title:"Section 1 · At the library",audio:"Good morning. The library opens at nine and closes at eight in the evening. Your book is due on Friday. A new library card costs five pounds. The reading room is number twelve, next to the stairs.",
  qs:[
   {q:"What time does the library close?",opts:["At six","At eight","At nine"],a:1,vocab:"library",why:"النص يقول closes at eight."},
   {q:"The book is due on ____.",input:["friday"],vocab:"book",why:"الإجابة Friday."},
   {q:"How much is a new card?",opts:["Two pounds","Five pounds","Ten pounds"],a:1,vocab:"card",why:"النص يقول five pounds."},
   {q:"The reading room is number ____.",input:["12","twelve"],vocab:"room",why:"الإجابة twelve."}]},
 {title:"Section 2 · A train journey",audio:"Attention please. The train to York leaves at nine thirty from platform four. A return ticket costs eighteen pounds. Please keep your ticket until the end of the journey. The cafe is in carriage three.",
  qs:[
   {q:"Where is the train going?",opts:["London","York","Oxford"],a:1,vocab:"train",why:"النص يقول train to York."},
   {q:"The train leaves from platform ____.",input:["4","four"],vocab:"platform",why:"الإجابة platform four."},
   {q:"How much is a return ticket?",opts:["Eight pounds","Eighteen pounds","Eighty pounds"],a:1,vocab:"ticket",why:"انتبه: eighteen لا eighty."},
   {q:"What time does the train leave?",opts:["9:13","9:30","10:30"],a:1,vocab:"time",why:"الإجابة nine thirty."}]},
 {title:"Section 3 · A plant experiment",audio:"In our experiment, young plants grew taller when they received sunlight every day. We watered them twice a week. After six weeks, the tallest plant was forty centimetres high. Plants in the dark room grew very slowly.",
  qs:[
   {q:"What helped the plants grow taller?",opts:["Darkness","Sunlight","Cold air"],a:1,vocab:"plant",why:"النص يقول sunlight every day."},
   {q:"How often did they water the plants?",opts:["Every day","Twice a week","Once a month"],a:1,vocab:"water",why:"الإجابة twice a week."},
   {q:"The experiment lasted ____ weeks.",input:["6","six"],vocab:"week",why:"الإجابة six weeks."},
   {q:"How tall was the tallest plant?",opts:["14 cm","40 cm","60 cm"],a:1,vocab:"tall",why:"انتبه: forty لا fourteen."}]}],
reading:[
 {title:"Passage 1 · Why bees matter",text:"Bees visit flowers to collect food. As they move from flower to flower, they carry pollen, which helps many plants make seeds and fruit. Farmers often keep bees near fields because good pollination can increase the size of a harvest. However, bees are harmed when people spray too many chemicals on crops.",
  qs:[
   {q:"Bees carry pollen between flowers.",opts:["True","False","Not Given"],a:0,vocab:"flower",why:"مذكور صراحة في النص."},
   {q:"All farmers keep bees near their fields.",opts:["True","False","Not Given"],a:1,vocab:"farm",why:"النص يقول often وليس all."},
   {q:"What is the best heading?",opts:["How to make honey","Bees help plants and farmers","Dangerous insects"],a:1,vocab:"bee",why:"الفقرة عن فائدة النحل للنبات والمزارعين."},
   {q:"What can harm bees?",opts:["Too many chemicals","Rain","Fruit"],a:0,vocab:"chemical",why:"الإجابة chemicals."}]},
 {title:"Passage 2 · Buses in the city",text:"Last year, the city added twenty electric buses. They are quieter than old buses and produce no smoke in the street. More people now travel by bus, especially students. The city plans to build covered bus stops so passengers can wait in the rain. Ticket prices will stay the same this year.",
  qs:[
   {q:"The new buses use electricity.",opts:["True","False","Not Given"],a:0,vocab:"bus",why:"النص يقول electric buses."},
   {q:"Ticket prices will rise this year.",opts:["True","False","Not Given"],a:1,vocab:"ticket",why:"النص يقول stay the same."},
   {q:"Who especially uses the bus more now?",opts:["Drivers","Students","Tourists"],a:1,vocab:"student",why:"الإجابة students."},
   {q:"What is the best heading?",opts:["A cleaner way to travel","How to drive a bus","The history of trains"],a:0,vocab:"city",why:"الفقرة عن حافلات أنظف في المدينة."}]},
 {title:"Passage 3 · Sleep and memory",text:"Students often study late at night before an exam. Research suggests that sleep helps the brain keep new information. In one study, students who slept well remembered more words the next day than students who stayed awake. Short naps may help, but a full night of sleep is usually better.",
  qs:[
   {q:"Sleep can help memory.",opts:["True","False","Not Given"],a:0,vocab:"sleep",why:"مذكور في النص."},
   {q:"Short naps are always better than a full night of sleep.",opts:["True","False","Not Given"],a:1,vocab:"night",why:"النص يقول العكس: usually better للنوم الكامل."},
   {q:"What did well-rested students remember?",opts:["Fewer words","More words","Only pictures"],a:1,vocab:"word",why:"الإجابة more words."},
   {q:"What is the best heading?",opts:["Why sleep helps learning","How to stay awake","Exams around the world"],a:0,vocab:"exam",why:"الفقرة تربط النوم بالتعلم."}]}],
writing:[
 {task:1,prompt:"The chart shows how students travel to school. Summarise the information by selecting and reporting the main features, and make comparisons where relevant. Write at least 150 words.",chart:[["Bus",45],["Walk",30],["Car",15],["Bicycle",10]],outline:["Paraphrase the task","Overview: bus is most common, bicycle least","Compare bus/walk with figures","Compare car/bicycle with figures"]},
 {task:2,prompt:"Some people believe children should learn a foreign language at primary school. Others think they should wait until secondary school. Discuss both views and give your own opinion. Write at least 250 words.",outline:["Introduction + your opinion","View 1: early learning, memory, confidence","View 2: focus on first language, time","Conclusion restating opinion"]},
 {task:2,prompt:"Many people now work from home. Do the advantages of this development outweigh the disadvantages? Write at least 250 words.",outline:["Introduction + position","Advantages: time, cost, flexibility","Disadvantages: isolation, teamwork","Conclusion"]}],
speaking:[
 {part:1,prompt:"Where do you live? Do you like your town or city? Why?"},
 {part:1,prompt:"What do you usually do in your free time?"},
 {part:1,prompt:"Do you prefer studying alone or with other people? Why?"},
 {part:2,prompt:"Describe a place you would like to visit. You should say: where it is, how you would travel there, what you would do there, and explain why you want to visit it.",prep:60,speak:120},
 {part:3,prompt:"Why do people enjoy travelling to new places?"},
 {part:3,prompt:"How has tourism changed in your country?"},
 {part:3,prompt:"Do you think online learning is better than classroom learning? Why?"},
 {part:1,prompt:"What kind of music do you like?"},
 {part:3,prompt:"How will technology change education in the future?"},
 {part:1,prompt:"Do you often use the internet for learning?"},
 {part:3,prompt:"Should governments spend more money on public transport?"},
 {part:2,prompt:"Describe a skill you would like to learn. You should say: what it is, how you would learn it, how long it would take, and explain why you want to learn it.",prep:60,speak:120}]};
const ASSETS={};
const WORDIMG={};
const SCARF_ASSETS={};
const FOX_NEW_IMG={};
const FOX_RIG_IMG={};
const STAGE_IMG={};
const LANDSCAPE_IMG={};
const HELPER_IMG={}; /* HELPER_RIG_V153 */
/* INSTANT_HOME_V157: expose image stores so the pack loader fills the same objects the game reads */
window.ASSETS=ASSETS;window.WORDIMG=WORDIMG;window.SCARF_ASSETS=SCARF_ASSETS;
window.FOX_NEW_IMG=FOX_NEW_IMG;window.FOX_RIG_IMG=FOX_RIG_IMG;window.STAGE_IMG=STAGE_IMG;
window.LANDSCAPE_IMG=LANDSCAPE_IMG;window.HELPER_IMG=HELPER_IMG;
