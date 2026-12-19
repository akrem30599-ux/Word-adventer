/* REFACTOR_V131 game · HEARTS_COMPLETE_V136 · HOME_EXACT_V137: streak-3 heart, first-3-stars heart,
   Friday golden free lesson, 3 perfect lessons = bonus heart above cap (max 6). */

"use strict";
function tierOf(i){return TIERS.findIndex(t=>i>=t.from&&i<=t.to);}
const app=document.getElementById("app");
app.addEventListener("click",event=>{
 const sp=event.target.closest("[data-speak]");
 if(sp){speak(sp.dataset.speak,parseFloat(sp.dataset.rate));return;}
 if(event.target.closest("#exitRound")){
  try{if("speechSynthesis" in window)speechSynthesis.cancel();}catch(e){}
  showHome();
 }
});
let save={unlocked:1,stars:{}},saveRecovered=false,saveCorrupt=false;
(function loadSave(){
 const readKey=k=>{try{const raw=localStorage.getItem(k);
   if(raw===null)return{state:"empty"};
   const parsed=JSON.parse(raw);
   const migrated=migrateSave(parsed);
   return migrated?{state:"ok",save:migrated}:{state:"corrupt"};
  }catch(e){return{state:"corrupt"};}};
 const main=readKey("wordAdventure");
 if(main.state==="ok"){save=main.save;return;}
 if(main.state==="empty")return; // brand-new player
 const backup=readKey("wordAdventureBackup");
 if(backup.state==="ok"){
  save=backup.save;saveRecovered=true;
  try{localStorage.setItem("wordAdventure",JSON.stringify(save));}catch(e){}
  return;
 }
 // both corrupt: keep the raw keys untouched, warn the player, never silently zero
 saveCorrupt=true;
})();
let saveWarned=false;
function persist(){
 save.schemaVersion=CONFIG.SCHEMA_VERSION;save.version=CONFIG.SCHEMA_VERSION;
 try{
  const prev=localStorage.getItem("wordAdventure");
  if(prev)localStorage.setItem("wordAdventureBackup",prev);
  localStorage.setItem("wordAdventure",JSON.stringify(save));
 }catch(e){
  if(!saveWarned){saveWarned=true;
   const d=document.createElement("div");
   d.textContent="⚠️ تعذّر حفظ التقدم على هذا الجهاز. تحقق من مساحة التخزين أو إعدادات المتصفح.";
   d.style.cssText="position:fixed;bottom:14px;right:14px;left:14px;background:#7a1020;color:#fff;padding:12px;border-radius:14px;font-weight:800;text-align:center;z-index:99";
   document.body.appendChild(d);setTimeout(()=>d.remove(),6000);
  }
 }
}
let enVoice=null;
function pickVoice(){try{const vs=speechSynthesis.getVoices();enVoice=vs.find(v=>/^en[-_]US/i.test(v.lang))||vs.find(v=>/^en/i.test(v.lang))||null;}catch(e){}}
if("speechSynthesis" in window){pickVoice();speechSynthesis.onvoiceschanged=pickVoice;}
function speak(text,rate){
 try{
  if(!("speechSynthesis" in window))return;
  speechSynthesis.cancel();speechSynthesis.resume();
  const u=new SpeechSynthesisUtterance(text);
  u.lang="en-US";u.rate=rate||.75;u.pitch=1.05;
  if(enVoice)u.voice=enVoice;
  const fw=document.querySelector(".buddy .foxwrap");
  if(fw){fw.classList.add("fox-talk-anim");const off=()=>fw.classList.remove("fox-talk-anim");u.onend=off;u.onerror=off;setTimeout(off,5000);}
  speechSynthesis.speak(u);
 }catch(e){}
}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));}
function wordPic(w,cls){const src=WORDIMG[w.en];return src?`<img loading="lazy" decoding="async" class="${cls||"wordimg"}" src="${src}" alt="">`:`<span class="emo">${w.emo}</span>`;}
let stageIdx=0,round=0,qIdx=0,mistakes=0,totalSteps=0,doneSteps=0,mistakeWords=new Set(),reviewQueue=[];
let activePronunciationRecognition=null;
function stopPronunciationRecognition(){
 const rec=activePronunciationRecognition;
 activePronunciationRecognition=null;
 if(rec){
  try{rec.onresult=null;rec.onerror=null;rec.onend=null;rec.stop();}catch(e){}
 }
}
let screenGen=0,inReview=false;
function later(fn,ms){const g=screenGen;setTimeout(()=>{if(g===screenGen)fn();},ms);}

function progressHTML(label){
 const pct=totalSteps?Math.round(doneSteps/totalSteps*100):0;
 return `<div class="topbar"><span>${esc(label)}</span><span>⭐ ${Object.values(save.stars).reduce((a,b)=>a+b,0)}</span><button class="exit-round" id="exitRound" type="button">الخريطة</button></div>
 <div class="bar"><i style="width:${pct}%"></i></div>`;
}

function reminderCardHTML(){
 const r=save.reminder||{on:false,hour:19};
 const playedToday=save.learnStreak&&save.learnStreak.date===todayStr();
 const due=r.on&&!playedToday&&new Date().getHours()>=r.hour;
 return `<div class="missions">
  ${save.freezeMsg?`<p>🧊 استخدمنا تجميدًا لإنقاذ سلسلتك! سلسلتك الآن 🔥 ${save.learnStreak?save.learnStreak.count:0} يوم.</p>`:""}
  ${due?`<p>🦊 فوكس يذكّرك: لم تلعب اليوم بعد! مرحلة واحدة تحافظ على سلسلتك 🔥</p>`:""}
  <p>⏰ التذكير اليومي ${r.on?`مفعّل الساعة ${r.hour}:00`:"غير مفعّل"}
  <button class="mini" id="remToggle">${r.on?"إيقاف":"تفعيل"}</button>
  ${r.on?`<select id="remHour" aria-label="ساعة التذكير">${[8,12,16,19,21].map(h=>`<option value="${h}" ${h===r.hour?"selected":""}>${h}:00</option>`).join("")}</select>`:""}
  </p></div>`;
}
function bindReminder(){
 const t=document.getElementById("remToggle");
 if(t)t.onclick=async()=>{
  save.reminder=save.reminder||{on:false,hour:19};
  save.reminder.on=!save.reminder.on;persist();
  if(save.reminder.on&&"Notification" in window&&Notification.permission==="default"){
   try{await Notification.requestPermission();}catch(e){}
  }
  showHome();
 };
 const sel=document.getElementById("remHour");
 if(sel)sel.onchange=()=>{save.reminder.hour=Number(sel.value);persist();showHome();};
 if(save.freezeMsg){save.freezeMsg=false;persist();}
 // in-app + system notification once per day when due
 const r=save.reminder;
 if(r&&r.on&&!(save.learnStreak&&save.learnStreak.date===todayStr())
    &&new Date().getHours()>=r.hour&&r.lastNotified!==todayStr()){
  r.lastNotified=todayStr();persist();
  if("Notification" in window&&Notification.permission==="granted"&&navigator.serviceWorker){
   navigator.serviceWorker.ready.then(reg=>reg.showNotification("مغامرة الكلمات 🦊",{body:"فوكس ينتظرك! العب مرحلة اليوم وحافظ على سلسلتك 🔥",icon:"icon.svg"})).catch(()=>{});
  }
 }
}


/* ---- Phase 2: sound, motion, combo, daily goal ---- */
let audioCtx=null,combo=0,maxCombo=0;
function tone(freq,dur,delay){
 if(save.muted)return;
 try{
  audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();
  if(audioCtx.state==="suspended")audioCtx.resume();
  const t=audioCtx.currentTime+(delay||0);
  const o=audioCtx.createOscillator(),g=audioCtx.createGain();
  o.type="sine";o.frequency.value=freq;
  g.gain.setValueAtTime(.18,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(g).connect(audioCtx.destination);o.start(t);o.stop(t+dur);
 }catch(e){}
}
function resultSound(ok){
 if(ok){tone(880,.14,.45);tone(1320,.18,.58);}       // after pronunciation starts
 else{tone(220,.2,.1);tone(165,.25,.28);
  if(navigator.vibrate&&!matchMedia("(prefers-reduced-motion: reduce)").matches)navigator.vibrate(60);}
}
function comboHTML(){
 return inStage&&combo>=3?`<div class="combo">🔥 كومبو ×${combo}${combo>=5?" — رائع!":""}</div>`:`<div class="combo"></div>`;
}
function refreshCombo(){document.querySelectorAll(".combo").forEach(el=>{el.outerHTML=comboHTML();});}
function dailyGoalCardHTML(){
 const goal=save.dailyGoal||0;
 const todayXP=(save.xpToday&&save.xpToday.date===todayStr())?save.xpToday.xp:0;
 if(!goal)return `<div class="missions"><p>🎯 اختر هدفك اليومي من XP:</p>
  <p>${[10,30,60].map(g=>`<button class="mini" data-goal="${g}">${g===10?"عادي":g===30?"جاد":"مكثّف"} · ${g} XP</button>`).join(" ")}</p></div>`;
 const pct=Math.min(100,Math.round(todayXP/goal*100));
 return `<div class="missions"><p>🎯 هدف اليوم: ${todayXP} / ${goal} XP ${todayXP>=goal?"✅ أحسنت!":""}
  <select id="goalSel" aria-label="تغيير الهدف اليومي">${[10,30,60].map(g=>`<option value="${g}" ${g===(save.dailyGoalNext||goal)?"selected":""}>${g} XP</option>`).join("")}</select>
  <button class="mini" id="muteBtn">${save.muted?"🔇 الصوت مكتوم":"🔊 الصوت يعمل"}</button></p>
  <div class="bar"><i style="width:${pct}%"></i></div>
  ${save.dailyGoalNext&&save.dailyGoalNext!==goal?`<p>سيصبح هدفك ${save.dailyGoalNext} XP من الغد.</p>`:""}</div>`;
}
function bindDailyGoal(){
 document.querySelectorAll("[data-goal]").forEach(b=>b.onclick=()=>{
  save.dailyGoal=Number(b.dataset.goal);persist();showHome();});
 const sel=document.getElementById("goalSel");
 if(sel)sel.onchange=()=>{save.dailyGoalNext=Number(sel.value);persist();showHome();};
 const mb=document.getElementById("muteBtn");
 if(mb)mb.onclick=()=>{save.muted=!save.muted;persist();showHome();};
}


/* ---- Phase 3.3: skill strength decay ---- */
function stageStrength(i){
 const st=save.stageStrength&&save.stageStrength[i];
 if(!st)return null;
 const days=Math.floor((Date.now()-st.last)/86400000);
 if(days<=3)return 100;
 return Math.max(0,100-(days-3)*10);
}
function markStageStrength(i){
 save.stageStrength=save.stageStrength||{};
 save.stageStrength[i]={last:Date.now()};persist();
}
function startStrengthen(i){
 if(!Number.isInteger(i)||!STAGES[i]||!(save.stars[i]>0)){showHome();return;}
 const pool=STAGES[i].words;
 startTest(pool,`تقوية مرحلة ${STAGES[i].name}`,(score,total)=>{
  const passed=score>=Math.ceil(total*0.6);
  if(passed)markStageStrength(i);
  return passed
   ?`<p>💪 أحسنت! استعدت قوة هذه المرحلة وأصبحت 100%.</p>`
   :`<p>بقيت قوة المهارة كما هي. تحتاج إلى ${Math.ceil(total*0.6)} إجابات صحيحة من ${total} لتقويتها. حاول مجددًا!</p>`;
 },pool.slice());
}


/* ---- Phase 4: backup, stats, stories, weekly challenge ---- */

function migrateSave(raw){
 if(!raw||typeof raw!=="object"||Array.isArray(raw))return null;
 const isObj=v=>v&&typeof v==="object"&&!Array.isArray(v);
 // reject structurally corrupt fields instead of silently keeping them
 for(const k of ["stars","wordStats","shop","learnStreak","hearts","activityLog","missions","reminder","stageStrength","srs","degrees","ielts"])
  if(raw[k]!==undefined&&!isObj(raw[k]))return null;
 if(raw.shop&&raw.shop.owned!==undefined&&!Array.isArray(raw.shop.owned))return null;
 if(raw.learnStreak&&(typeof raw.learnStreak.date!=="string"||typeof raw.learnStreak.count!=="number"))return null;
 if(raw.hearts&&typeof raw.hearts.count!=="number")return null;
 const out={...raw};
 out.stars=isObj(out.stars)?out.stars:{};
 const safeStars={};
 STAGES.forEach((_,i)=>{const v=Number(out.stars[i]);
  if(Number.isFinite(v)&&v>0)safeStars[i]=Math.max(1,Math.min(3,Math.floor(v)));});
 out.stars=safeStars;
 out.xp=Math.max(0,Number(out.xp)||0);
 out.gems=Math.max(0,Number(out.gems)||0);
 if(out.hearts)out.hearts={count:Math.max(0,Math.min(CONFIG.MAX_HEARTS+1,Math.floor(out.hearts.count))),
   lastRegen:Number(out.hearts.lastRegen)||Date.now()};
 // HEARTS_COMPLETE_V136 · HOME_EXACT_V137 fields: additive, old saves simply get safe defaults
 out.perfectLessons=Math.max(0,Math.min(2,Math.floor(Number(out.perfectLessons)||0)));
 out.heartStreak3RewardFor=Math.max(0,Math.floor(Number(out.heartStreak3RewardFor)||0));
 out.goldenFridayDate=(typeof out.goldenFridayDate==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(out.goldenFridayDate))?out.goldenFridayDate:undefined;
 if(out.learnStreak)out.learnStreak={date:out.learnStreak.date,
   count:Math.max(0,Math.floor(out.learnStreak.count))};
 out.freezes=Math.max(0,Math.min(CONFIG.MAX_FREEZES,Math.floor(Number(out.freezes)||0)));
 if(out.daily&&typeof out.daily==="object")out.daily={...out.daily,score:Math.max(0,Math.min(5,Number(out.daily.score)||0)),streak:Math.max(0,Math.floor(Number(out.daily.streak)||0))};
 if(out.tierTests&&typeof out.tierTests==="object"){const tt={};for(const k in out.tierTests)tt[k]=Math.max(0,Math.min(10,Number(out.tierTests[k])||0));out.tierTests=tt;}
 out.dailyGoalNext=[10,30,60].includes(Number(out.dailyGoalNext))?Number(out.dailyGoalNext):undefined;
 out.schemaVersion=CONFIG.SCHEMA_VERSION;
 out.version=CONFIG.SCHEMA_VERSION;
 return out;
}
function validateImport(data){
 if(!data||typeof data!=="object"||data.app!=="word-adventure")return null;
 const sv=data.schemaVersion!==undefined?data.schemaVersion:data.version;
 if(!Number.isInteger(sv)||sv<1||sv>CONFIG.SCHEMA_VERSION)return null;
 if(sv===2){
  if(!data.keys||typeof data.keys!=="object"||!data.keys.wordAdventure)return null;
  if(typeof data.exportedAt!=="string"||isNaN(Date.parse(data.exportedAt)))return null;
 }
 const raw=(data.keys&&data.keys.wordAdventure)||data.save;
 if(!raw||typeof raw!=="object")return null;
 return migrateSave(raw);
}

function exportProgress(){
 const data={app:"word-adventure",schemaVersion:CONFIG.SCHEMA_VERSION,
  exportedAt:new Date().toISOString(),
  keys:{wordAdventure:save,
        wordAdventureBackup:(()=>{try{return JSON.parse(localStorage.getItem("wordAdventureBackup")||"null");}catch(e){return null;}})()}};
 const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
 const a=document.createElement("a");
 a.href=URL.createObjectURL(blob);
 a.download="word-adventure-progress.json";
 a.click();URL.revokeObjectURL(a.href);
 save.lastExport=Date.now();save.lastExportPlayDays=save.playDays||0;persist();
}
/* Promise-based in-app dialogs; no native browser prompts. */
let activeAppDialog=null;
function openAppDialog(message,confirmMode){
 if(activeAppDialog)activeAppDialog.finish(false);
 const previous=document.activeElement,overlay=document.createElement("div");
 overlay.className="app-dialog-overlay";
 overlay.innerHTML=`<section class="app-dialog-card" role="dialog" aria-modal="true" aria-labelledby="appDialogMessage" dir="rtl"><p id="appDialogMessage" class="app-dialog-message"></p><div class="app-dialog-actions">${confirmMode?'<button type="button" class="btn ghost" data-dialog-cancel>إلغاء</button>':''}<button type="button" class="btn" data-dialog-ok>تأكيد</button></div></section>`;
 overlay.querySelector(".app-dialog-message").textContent=String(message??"");
 document.body.appendChild(overlay);
 const card=overlay.querySelector(".app-dialog-card"),ok=overlay.querySelector("[data-dialog-ok]"),cancel=overlay.querySelector("[data-dialog-cancel]");
 let settled=false,resolvePromise;
 const promise=new Promise(resolve=>{resolvePromise=resolve;});
 const finish=value=>{if(settled)return;settled=true;document.removeEventListener("keydown",onKey,true);overlay.remove();if(activeAppDialog?.overlay===overlay)activeAppDialog=null;if(previous?.isConnected&&typeof previous.focus==="function")previous.focus();resolvePromise(value);};
 const onKey=e=>{if(e.key==="Escape"){e.preventDefault();finish(false);return;}if(e.key==="Tab"){const f=[...card.querySelectorAll("button:not(:disabled)")];if(!f.length)return;const first=f[0],last=f[f.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}};
 activeAppDialog={overlay,finish};ok.addEventListener("click",()=>finish(true));if(cancel)cancel.addEventListener("click",()=>finish(false));document.addEventListener("keydown",onKey,true);(cancel||ok).focus();return promise;
}
function showDialog(message){return openAppDialog(message,false).then(()=>undefined);}
function showConfirm(message){return openAppDialog(message,true);}
function importProgress(file){
 const reader=new FileReader();
 reader.onload=async()=>{
  let imp=null;
  try{imp=validateImport(JSON.parse(reader.result));}catch(e){imp=null;}
  if(!imp){await showDialog("هذا الملف غير صالح أو من إصدار غير معروف، ولم يتغير تقدمك الحالي.");return;}
  const summary=`XP: ${imp.xp||0} · الجواهر: 💎 ${imp.gems||0} · السلسلة: ${imp.learnStreak?imp.learnStreak.count:0} يوم · مراحل منجزة: ${Object.keys(imp.stars||{}).length} · كلمات في الدفتر: ${Object.keys(imp.wordStats||{}).length}`;
  if(!await showConfirm(`استيراد هذا التقدم؟
${summary}
سيستبدل تقدمك الحالي.`))return;
  const prevSave=save,prevRaw=localStorage.getItem("wordAdventure");
  try{
   localStorage.setItem("wordAdventureBackup",JSON.stringify(prevSave));
   save=imp;persist();
   // verify what was written parses back identically
   const check=migrateSave(JSON.parse(localStorage.getItem("wordAdventure")));
   if(!check||check.xp!==imp.xp||check.gems!==imp.gems)throw new Error("verify");
   saveCorrupt=false;showHome();
   await showDialog("تم استيراد تقدمك بنجاح 🎉");
  }catch(e){
   save=prevSave;
   try{if(prevRaw!==null)localStorage.setItem("wordAdventure",prevRaw);}catch(e2){}
   await showDialog("فشلت الاستعادة، وتمت إعادة بياناتك السابقة كما كانت.");
  }
 };
 reader.readAsText(file);
}
function weekKey(){
 const d=new Date();const day=(d.getDay()+6)%7;
 d.setDate(d.getDate()-day);
 return d.toLocaleDateString("en-CA");
}
function seededRand(seed){let x=seed;return()=>{x=(x*1103515245+12345)%2147483648;return x/2147483648;};}
function weeklyBoard(wkArg){
 const wk=wkArg||weekKey();
 let seed=0;for(const c of wk)seed+=c.charCodeAt(0)*7;
 const rnd=seededRand(seed);
 const names=["سارة 🦉","يوسف 🐼","مريم 🦋","عمر 🐯","ليلى 🌸","خالد 🦁","نور ⭐","آدم 🚀","هبة 🌈"];
 const bots=names.map(name=>({name,xp:40+Math.floor(rnd()*260)}));
 const myWeekXP=Object.entries(save.activityLog||{})
  .filter(([date])=>date>=wk&&date<nextWeekKey(wk)).reduce((a,[,e])=>a+(typeof e==="number"?e:(e?e.xp||0:0)),0);
 const board=[...bots,{name:"أنت 🦊",xp:myWeekXP,me:true}].sort((a,b)=>b.xp-a.xp);
 return {wk,board,myWeekXP};
}

function nextWeekKey(wk){
 const d=new Date(wk+"T12:00:00");d.setDate(d.getDate()+7);
 return d.toLocaleDateString("en-CA");
}
function prevWeekKey(){
 const d=new Date(weekKey()+"T12:00:00");d.setDate(d.getDate()-7);
 return d.toLocaleDateString("en-CA");
}
function claimWeeklyReward(){
 const prev=prevWeekKey();
 if(save.weeklyReward&&save.weeklyReward.forWeek===prev)return null;
 const {board,myWeekXP}=weeklyBoard(prev);
 const rank=board.findIndex(b=>b.me)+1;
 const gems=myWeekXP>0&&rank<=3?Math.min(CONFIG.WEEKLY_REWARD_CAP,CONFIG.WEEKLY_REWARDS[rank-1]):0;
 save.weeklyReward={forWeek:prev,rank,xp:myWeekXP,gems};
 if(gems>0)save.gems=(save.gems||0)+gems;
 persist();
 return gems>0?save.weeklyReward:null;
}

function showProfile(){
 setActiveNav("navProfile");
 document.body.classList.remove("home-screen");
 stopPronunciationRecognition();screenGen++;inReview=false;inStage=false;document.body.classList.remove('in-stage');
 const log=save.activityLog||{};
 const days=[];for(let i=29;i>=0;i--){
  const d=new Date(Date.now()-i*86400000).toLocaleDateString("en-CA");
  const e=log[d];days.push({d,xp:typeof e==="number"?e:(e?e.xp||0:0),mistakes:e&&typeof e==="object"?e.mistakes||0:0});
 }
 const learned=completedWords();
 const mastered=learned.filter(w=>weakness(w.en)<0).length;
 const weakest=learned.filter(w=>weakness(w.en)>0).sort((a,b)=>weakness(b.en)-weakness(a.en)).slice(0,5);
 const rewardMsg=claimWeeklyReward(); if(rewardMsg)setTimeout(()=>foxReact("surprised","cheer",2200),400);
 const {wk,board}=weeklyBoard();
 const myRank=board.findIndex(b=>b.me)+1;
 const exportDue=(save.playDays||0)-(save.lastExportPlayDays||0)>=CONFIG.EXPORT_REMIND_PLAY_DAYS;
 app.innerHTML=`<div class="roundtag">👤 ملفي وإحصائياتي</div>
 ${buddyHTML(`أنت في المركز <b>${myRank}</b> في تحدي فوكس الأسبوعي 🦊 واصل لتتصدر!`,"proud")}
 ${rewardMsg?`<div class="missions"><p>🎁 مكافأة الأسبوع الماضي: المركز ${rewardMsg.rank} — حصلت على 💎 ${rewardMsg.gems} جوهرة!</p></div>`:""}
 <div class="missions"><p>🏆 <b>تحدي فوكس الأسبوعي</b> (أسبوع ${wk})</p>
 <p>منافسون افتراضيون للتحفيز، وترتيبك حسب XP الذي تكسبه فعليًا هذا الأسبوع.</p>
 ${board.map((b,i)=>`<p class="${b.me?"me-row":""}">${i+1}. ${b.name} — ✨ ${b.xp} XP</p>`).join("")}
 <p>المكافأة تُمنح مرة واحدة عند بداية أسبوع جديد: الأول 💎50 · الثاني 💎30 · الثالث 💎20 (سقف أسبوعي 💎50)</p></div>
 <div class="missions"><p>📊 <b>نشاط آخر 30 يومًا</b></p>
 <div class="actgrid">${days.map(x=>`<span class="actcell" title="${x.d}: ${x.xp} XP · ${x.mistakes} أخطاء" style="opacity:${x.xp?Math.min(1,.35+x.xp/60):.12}"></span>`).join("")}</div>
 <p>كلمات تعلمتها: ${learned.length} من 110 · متقنة: ${mastered}</p>
 <p>أخطاء آخر 30 يومًا: ${days.reduce((a,x)=>a+x.mistakes,0)} · أخطاء اليوم: ${days[days.length-1].mistakes}</p>
 ${weakest.length?`<p>أضعف كلماتك: ${weakest.map(w=>`${wordPic(w,"wordimg chip")} ${esc(w.ar)}`).join(" · ")}</p>`:""}
 </div>
 ${degreePathHTML()}
  ${ieltsHubHTML()}
 <div class="missions"><p>💾 <b>النسخ الاحتياطي</b>${exportDue?" — مرّ وقت على آخر تصدير، احمِ تقدمك!":""}</p>
 <p><button class="mini" id="expBtn">تصدير تقدمي ⬇️</button>
 <button class="mini" id="impBtn">استيراد تقدم ⬆️</button>
 <input type="file" id="impFile" accept="application/json" hidden></p></div>
 <button class="btn ghost" id="home">عودة إلى الخريطة 🗺️</button>`;
 document.getElementById("home").onclick=showHome;
 document.getElementById("expBtn").onclick=()=>{exportProgress();showProfile();};
 const impFile=document.getElementById("impFile");
 document.getElementById("impBtn").onclick=()=>impFile.click();
 impFile.onchange=()=>{if(impFile.files[0])importProgress(impFile.files[0]);};
}
/* ---- Stories ---- */
let storyIdx=0,storyQ=0,storyScore=0;
function showStories(){
 stopPronunciationRecognition();screenGen++;inReview=false;
 app.innerHTML=`<div class="roundtag">📖 قصص قصيرة</div>
 ${helperBuddyHTML("cat","اختر قصة واقرأها معي 🐱 اضغط أي كلمة إنجليزية لترى معناها وتسمع نطقها.")}
 <div class="challenges">${STORIES.map((st,i)=>`<button class="chal" data-story="${i}">${st.emo} ${st.title}<small>${st.sentences.length} جمل + سؤالان</small></button>`).join("")}</div>
 <button class="btn ghost" id="home">عودة إلى الخريطة 🗺️</button>`;
 document.getElementById("home").onclick=showHome;
 app.querySelectorAll("[data-story]").forEach(b=>b.onclick=()=>{storyIdx=+b.dataset.story;storyQ=0;storyScore=0;readStory();});
}
function readStory(){
 const st=STORIES[storyIdx];
 const allWords=STAGES.flatMap(x=>x.words);
 const meaning=en=>{const w=allWords.find(x=>x.en.toLowerCase()===en.toLowerCase());return w?w.ar:(STORY_DICT[en.toLowerCase()]||"");};
 app.innerHTML=`<div class="roundtag">${st.emo} ${st.title}</div>
 ${st.sentences.map(sen=>`<div class="story-line" dir="ltr">${sen.en.split(" ").map(word=>{
   const clean=word.replace(/[^A-Za-z]/g,"");
   return `<button class="sword" data-w="${esc(clean)}">${esc(word)}</button>`;}).join(" ")}
  <div class="story-ar" dir="rtl">${esc(sen.ar)}</div></div>`).join("")}
 <div class="feedback" id="fb">اضغط كلمة لمعناها ونطقها 👆</div>
 <button class="btn" id="toQ">أسئلة الفهم ❓</button>
 <button class="btn ghost" id="home">عودة إلى القصص 📖</button>`;
 document.getElementById("home").onclick=showStories;
 document.getElementById("toQ").onclick=storyQuestion;
 app.querySelectorAll(".sword").forEach(b=>b.onclick=()=>{
  const m=meaning(b.dataset.w);
  document.getElementById("fb").textContent=m?`${b.dataset.w} = ${m}`:b.dataset.w;
  speak(b.dataset.w);
 });
}
function storyQuestion(){
 const st=STORIES[storyIdx];
 if(storyQ>=st.questions.length){
  save.storyDone=save.storyDone||{};
  const alreadyRewarded=save.storyDone[storyIdx]===todayStr();
  if(!alreadyRewarded){save.storyDone[storyIdx]=todayStr();persist();
   completeActivity(Math.round(CONFIG.STORY_XP*storyScore/Math.max(1,st.questions.length)),'story');}
  app.innerHTML=`<div class="roundtag">📖 انتهت القصة</div>
  ${helperBuddyHTML("cat",`أجبت عن ${storyScore} من ${st.questions.length} أسئلة صحيحة 🐱${alreadyRewarded?" (مكافأة اليوم أُخذت، عد غدًا لمكافأة جديدة)":""}`)}
  <button class="btn" id="again">قصص أخرى 📖</button>
  <button class="btn ghost" id="home">عودة إلى الخريطة 🗺️</button>`;
  document.getElementById("again").onclick=showStories;
  document.getElementById("home").onclick=showHome;
  return;
 }
 const q=st.questions[storyQ];
 app.innerHTML=`<div class="roundtag">❓ سؤال ${storyQ+1} من ${st.questions.length}</div>
 ${helperBuddyHTML("cat","فكّر جيدًا في أحداث القصة! 🐱")}
 <p class="story-q">${esc(q.q)}</p>
 <div class="opts" style="grid-template-columns:1fr">${q.opts.map((o,i)=>`<button class="opt" data-i="${i}">${esc(o)}</button>`).join("")}</div>
 <div class="feedback" id="fb"></div>`;
 app.querySelectorAll(".opt").forEach(b=>b.onclick=()=>{
  const ok=+b.dataset.i===q.a;
  foxReact(ok?"happy":"sad","think",1100);
  b.classList.add(ok?"good":"bad");
  if(ok)storyScore++;
  document.getElementById("fb").textContent=ok?"صحيح! 🎉":`الصحيح: ${q.opts[q.a]}`;
  app.querySelectorAll(".opt").forEach(x=>x.disabled=true);
  later(()=>{storyQ++;storyQuestion();},1300);
 });
}


// Fox stage 3 interactions: entry wave, idle sleep, gem reaction
let foxIdleTimer=null,foxEntered=false,foxLastMood="cheer",foxReactTimer=null;
/* FOX_INTEGRATION_V119: unified new Fox everywhere (Akrem approved sheets).
   Central expression source; old ASSETS/SCARF_ASSETS kept as harmless fallback data.
   Scarf is baked orange in the art (recolor mixes with fur), so equipped scarf
   colors/purchases stay saved but do not recolor the new Fox yet. */
function foxNewSrc(mood){return FOX_NEW_IMG[FOX_MOOD_MAP[mood]||"idle"]||FOX_NEW_IMG.idle||"";}
/* FOX_RIG_V122: layered rig parts embedded (binary upload unsupported) */
function foxRigHTML(){return '<span class="foxrig" aria-hidden="true"><img class="fr-tail" alt="" draggable="false" src="'+(FOX_RIG_IMG.tail||"")+'"><img class="fr-base" alt="" draggable="false" src="'+(FOX_RIG_IMG.base||"")+'"><span class="fr-head"><span class="fr-tilt"><img decoding="async" alt="" draggable="false" src="'+(FOX_RIG_IMG.head||"")+'"><img class="fr-blink" alt="" draggable="false" src="'+(FOX_RIG_IMG.blink||"")+'"></span></span></span>';}
window.foxRigHTML=foxRigHTML;
function foxReact(mood,backTo,ms){
 foxSetMood(mood);
 clearTimeout(foxReactTimer);
 const back=backTo||foxLastMood;
 foxReactTimer=setTimeout(()=>foxSetMood(FOX_RIG_MOODS.includes(back)?"idle":back),ms||1400);
}
function foxSetMood(mood){
 if(mood!=="sleep")foxLastMood=mood;
 const imgs=document.querySelectorAll(".buddy .foximg,.shop-preview .foximg");
 if(!imgs.length)return;
 imgs.forEach(img=>window.FoxAnim.apply(img,mood));
}

/* FOX_ANIM_V120: blink, pause when hidden, win celebrate/star cycle */
(function(){
 const reduced=()=>{try{return matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(e){return false;}};
 setInterval(()=>{
  if(document.hidden||reduced())return;
  document.querySelectorAll("img.foxnew-img").forEach(img=>{
   if(img.src===FOX_NEW_IMG.idle&&!img.closest(".rig-on")){img.src=FOX_NEW_IMG.blink;setTimeout(()=>{if(img.src===FOX_NEW_IMG.blink)img.src=FOX_NEW_IMG.idle;},150);}
  });
 },3400);
 document.addEventListener("visibilitychange",()=>document.body.classList.toggle("fox-paused",document.hidden));
 let winFlip=false;
 setInterval(()=>{
  if(document.hidden||reduced())return;
  const img=document.querySelector(".win .buddy .foximg");
  if(!img)return;
  winFlip=!winFlip;
  img.src=winFlip?FOX_NEW_IMG.celebrate:FOX_NEW_IMG.star;
  img.className="foximg foxnew-img fox-"+(winFlip?"cheer":"victory");
  const w=img.closest(".foxwrap");if(w)w.classList.add("fox-celebrating");
 },950);
})();
function foxArmIdle(){
 clearTimeout(foxIdleTimer);
 foxIdleTimer=setTimeout(()=>foxSetMood("sleep"),60000);
}
["pointerdown","keydown"].forEach(ev=>document.addEventListener(ev,()=>{
 if(document.querySelector(".fox-sleep"))foxSetMood(foxLastMood);
 foxArmIdle();
},{passive:true}));

function setActiveNav(id){
 document.querySelectorAll(".bottomnav button").forEach(b=>{
  const active=b.id===id;b.classList.toggle("active",active);
  if(active)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");
 });
}
function stageIcon(i,locked){return `<span class="nodeicwrap${locked?" locked":""}"><img loading="lazy" decoding="async" class="nodeic" src="${STAGE_IMG[STAGE_ICONS[i]]}" alt="">${locked?'<span class="lockbadge">🔒</span>':""}</span>`;}

/* Coalesce every map-layout trigger into one animation frame. */
let mapPathFrame=0;
let mapEntryScrollPending=false;
const mapPathCache=new WeakMap();
function scheduleMapPathDraw(){
 if(mapPathFrame)return;
 mapPathFrame=requestAnimationFrame(()=>{
  mapPathFrame=0;
  drawMapPath();
 });
}
function drawMapPath(){
 if(!document.body.classList.contains("map-screen"))return;
 document.querySelectorAll(".worldsec .map").forEach(map=>{
  const svg=map.querySelector(".map-route");
  const nodes=[...map.querySelectorAll(".node")];
  if(!svg||!nodes.length||map.clientWidth===0)return;
  const rect=map.getBoundingClientRect();
  const width=map.clientWidth;
  const doneSignature=nodes.map(node=>node.classList.contains("done")?"1":"0").join("");
  const stateKey=`${width}|${Math.round(rect.height*100)/100}|${nodes.length}|${doneSignature}`;
  if(mapPathCache.get(map)===stateKey)return;
  const pts=nodes.map(node=>{
   const r=node.getBoundingClientRect();
   return{x:r.left-rect.left+r.width/2,y:r.top-rect.top+r.height/2,done:node.classList.contains("done")};
  });
  if(pts.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))return;
  const curve=list=>{
   if(list.length<2)return "";
   let d=`M ${list[0].x} ${list[0].y}`;
   for(let i=1;i<list.length;i++){
    const a=list[i-1],b=list[i],mid=(a.y+b.y)/2;
    d+=` C ${a.x} ${mid}, ${b.x} ${mid}, ${b.x} ${b.y}`;
   }
   return d;
  };
  const height=Math.max(map.clientHeight,map.scrollHeight,Math.ceil(pts[pts.length-1].y+24));
  svg.setAttribute("viewBox",`0 0 ${width} ${height}`);
  svg.setAttribute("width",String(width));
  svg.setAttribute("height",String(height));
  svg.setAttribute("preserveAspectRatio","none");
  svg.style.width=width+"px";
  svg.style.height=height+"px";
  svg.style.position="absolute";
  svg.style.inset="0 auto auto 0";
  svg.style.pointerEvents="none";
  svg.style.zIndex="0";
  const fullD=curve(pts);
  let doneCount=0;while(doneCount<pts.length&&pts[doneCount].done)doneCount++;
  const doneEnd=Math.min(pts.length,doneCount+(nodes[doneCount]?.classList.contains("current")?1:0));
  const doneD=curve(pts.slice(0,doneEnd));
  const layerMap={".road-shadow":fullD,".road-edge":fullD,".road-asphalt":fullD,".road-center":fullD,".road-highlight":fullD,".road-done-edge":doneD,".road-done-asphalt":doneD,".road-done-center":doneD,".road-done-highlight":doneD};
  for(const [selector,d] of Object.entries(layerMap)){const layer=svg.querySelector(selector);if(layer)layer.setAttribute("d",d);}
  mapPathCache.set(map,stateKey);
 });
 if(mapEntryScrollPending){
  mapEntryScrollPending=false;
  const current=document.querySelector("body.map-screen .node.current");
  if(current){
   const reduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
   current.scrollIntoView({block:"center",behavior:reduced?"auto":"smooth"});
  }
 }
}
let mapLayoutObserver=null;
const observedMapElements=new Set();
function observeMapLayout(){
 if(!("ResizeObserver" in window))return;
 if(!mapLayoutObserver)mapLayoutObserver=new ResizeObserver(()=>scheduleMapPathDraw());
 const liveMaps=new Set(document.querySelectorAll(".worldsec .map"));
 for(const map of observedMapElements){
  if(!liveMaps.has(map)){mapLayoutObserver.unobserve(map);observedMapElements.delete(map);}
 }
 for(const map of liveMaps){
  if(!observedMapElements.has(map)){mapLayoutObserver.observe(map);observedMapElements.add(map);}
 } 
}
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>scheduleMapPathDraw());
window.addEventListener("resize",scheduleMapPathDraw,{passive:true});
window.addEventListener("orientationchange",scheduleMapPathDraw,{passive:true});
if(window.visualViewport)window.visualViewport.addEventListener("resize",scheduleMapPathDraw,{passive:true});
const mapContentObserver=new MutationObserver(records=>{
 const changed=records.some(record=>{
  const target=record.target.nodeType===1?record.target:null;
  if(target&&target.closest(".map"))return true;
  const hasMapNode=nodes=>[...nodes].some(node=>node.nodeType===1&&
   (node.matches(".map,.worldsec")||node.querySelector(".map")));
  return hasMapNode(record.addedNodes)||hasMapNode(record.removedNodes);
 });
 if(changed){observeMapLayout();scheduleMapPathDraw();}
});
const mapApp=document.getElementById("app");
if(mapApp)mapContentObserver.observe(mapApp,{childList:true,subtree:true});

function showHome(){
 setTimeout(()=>{drawMapPath();window.scrollTo({top:0,left:0,behavior:"auto"});document.documentElement.scrollTop=0;document.body.scrollTop=0;const today=todayStr();
  if(save.lastGreetDay!==today){save.lastGreetDay=today;persist();foxPlay("happy");}
  else foxPlay("idle");},600);
 setActiveNav("navHome");
 document.body.classList.remove("map-screen");
 document.body.classList.add("home-screen");
 window.scrollTo(0,0);document.documentElement.scrollTop=0;document.body.scrollTop=0;
 foxArmIdle();
 if(!foxEntered){foxEntered=true;setTimeout(()=>foxReact("wave","wave",1800),350);}
 stopPronunciationRecognition();screenGen++;inReview=false;inStage=false;document.body.classList.remove('in-stage');
 ensureHearts();
 const total=Object.values(save.stars).reduce((a,b)=>a+b,0);
 const current=STAGES.findIndex((_,i)=>isUnlocked(i)&&(save.stars[i]||0)<2);
 const completed=Object.keys(save.stars).length;
 const msg=current===-1
  ?"أحسنت! أكملت مغامرتك 🏆 أنا فخور بك!"
  :`مرحبًا أيها المغامر! أنا فوكس، هيا نتعلم الإنجليزية معًا!`;
 const stageName=current>=0?STAGES[current].name:"كل المراحل مكتملة";
 const stageEmo=current>=0?STAGES[current].emo:"🏆";
 app.innerHTML=`
  <div class="home-dashboard adventure-home">
   <header class="adventure-brand" aria-label="مغامرة الكلمات Word Adventure">
    <span class="brand-crown" aria-hidden="true">👑</span>
    <div><strong>مغامرة الكلمات</strong><small>Word Adventure</small></div>
   </header>
   <div class="home-stats" aria-label="إحصائيات اللاعب">
    <div class="heart-stat-wrap">
     <button type="button" class="stat-chip stat-hearts home-heart-stat ${save.hearts.count===0?"empty":""}" id="homeHeartAction" aria-label="القلوب ${save.hearts.count} من ${CONFIG.MAX_HEARTS}">
      <span class="heart-main"><svg class="stat-icon" aria-hidden="true"><use href="#i-heart"/></svg><b id="homeHeartCount">${save.hearts.count}/${CONFIG.MAX_HEARTS}</b></span>
     </button>
     <small class="home-heart-timer" id="homeHeartTimer" ${save.hearts.count>=CONFIG.MAX_HEARTS?'hidden':""}>${homeHeartCountdownText()}</small>
    </div>
    <button type="button" class="stat-chip stat-streak home-streak-stat" id="homeStreakAction" aria-label="السلسلة ${save.learnStreak?.count||0} يوم، اضغط لعرض التجميد">
     <svg class="stat-icon" aria-hidden="true"><use href="#i-fire"/></svg><b>${save.learnStreak?.count||0}</b>
    </button>
    <span class="stat-chip stat-gems" aria-label="الجواهر ${save.gems||0}"><svg class="stat-icon" aria-hidden="true"><use href="#i-gem"/></svg><b>${save.gems||0}</b></span>
    <span class="stat-chip stat-xp" aria-label="نقاط الخبرة ${levelInfo().xp}"><svg class="stat-icon" aria-hidden="true"><use href="#i-xp"/></svg><b>${levelInfo().xp}<small>XP</small></b></span>
   </div>
   <section class="home-adventure-board" aria-label="عالم المغامرة">
   <section class="home-world-scene">
    <div class="world-sparkle sparkle-a" aria-hidden="true">✦</div><div class="world-sparkle sparkle-b" aria-hidden="true">✦</div>
    <div class="home-castle" aria-hidden="true">🏰</div>
    <div class="buddy home-buddy"><div id="foxNewHome" class="foxnew-home" role="button" tabindex="0" aria-label="فوكس، اضغط للتحية" title="اضغط على فوكس">${foxHTML("wave")}</div><div class="bubble" id="foxHomeBubble">${msg.replace("🦊","")}</div></div>
   </section>
   <section class="home-stage wood">
    <div class="ws-head"><span class="ws-globe" aria-hidden="true">🌍</span><h2>${esc(WORLDS.find(w=>current>=w.from&&current<=w.to)?.name||"العالم الأول")}</h2><span class="ws-num" aria-label="المرحلة"><b>${current>=0?current+1:"🏆"}</b></span></div>
    <div class="ws-body">
     <div class="ws-thumb stage-art" role="img" aria-label="${esc(stageName)}"><span class="ws-stage-art" aria-hidden="true">${stageEmo}</span><span class="ws-chip">${esc(stageName)}</span></div>
     <div class="ws-info">
      <div class="ws-row"><span class="ws-ic" aria-hidden="true">📖</span><div><small>الكلمات الجديدة</small><b>${current>=0?STAGES[current].words.length:"✔"}</b></div></div>
      <div class="ws-row"><span class="ws-ic" aria-hidden="true">⭐</span><div><small>النجوم الممكنة</small><b class="ws-stars">⭐⭐⭐</b></div></div>
      <div class="ws-status">${current>=0?"✔ متاح":"🏆 مكتمل"}</div>
     </div>
    </div>
    <button class="home-map-link" id="openFullMap"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="m3 8 8-4 10 4 8-4v20l-8 4-10-4-8 4Z" fill="#bde8ff" stroke="#438fbd" stroke-width="1.8" stroke-linejoin="round"/><path d="m11 4 0 20m10-16v20" stroke="#438fbd" stroke-width="1.6"/><path d="m7 17 5-5 4 3 5-6 5 4" fill="none" stroke="#27a982" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M22 7c-2 0-3.5 1.5-3.5 3.3 0 2.3 3.5 5.7 3.5 5.7s3.5-3.4 3.5-5.7C25.5 8.5 24 7 22 7Z" fill="#ff7b55" stroke="#fff" stroke-width="1"/></svg>استكشاف خريطة المراحل</button>
   </section>
   <button class="btn continue-btn home-main-cta" id="continueStage"><span class="play" aria-hidden="true">▶</span> ${current>=0?"ابدأ المغامرة":"راجع كلماتك"}</button>
   </section>
   ${(()=>{const due=srsDueWords().length;return due?`<section class="home-progress home-review"><div class="home-progress-head"><b>🧠 مراجعة اليوم</b><span>${due} كلمة مستحقة</span></div><button class="btn continue-btn" id="srsHome">راجع الآن قبل أن تنسى ←</button></section>`:"";})()}
   <section class="home-progress journey-progress">
    <div class="home-progress-head"><b>رحلتك الحالية · ⭐ ${total}</b><span>${completed} من ${STAGES.length} مرحلة</span></div>
    <div class="bar"><i style="width:${Math.round(completed/STAGES.length*100)}%"></i></div>
   </section>

   ${degreeCardHTML()}
  </div>`;
 /* Apply the original navigation images directly so the active center button
    cannot be replaced by the browser's default green button background. */
 const navArt=window.HOME137||{};
 [["navBook","nav-book"],["navTrain","nav-train"],["navHome","nav-home"],["navShop","nav-shop"],["navProfile","nav-profile"]].forEach(([id,key])=>{
  const el=document.getElementById(id);
  if(el&&navArt[key])el.style.setProperty("background-image",'url("'+navArt[key]+'")',"important");
 });
 if(window.homeHeartCountdown)clearInterval(window.homeHeartCountdown);
 const updateHomeHeart=()=>{
  const timer=document.getElementById("homeHeartTimer");
  const count=document.getElementById("homeHeartCount");
  const action=document.getElementById("homeHeartAction");
  if(!timer||!count||!action){clearInterval(window.homeHeartCountdown);window.homeHeartCountdown=null;return;}
  ensureHearts();
  count.textContent=save.hearts.count+"/"+CONFIG.MAX_HEARTS;
  action.classList.toggle("empty",save.hearts.count===0);
  timer.hidden=save.hearts.count>=CONFIG.MAX_HEARTS;
  timer.textContent=homeHeartCountdownText();
 };
 updateHomeHeart();
 window.homeHeartCountdown=setInterval(updateHomeHeart,1000);
 const cs=document.getElementById("continueStage");
 if(cs)cs.onclick=()=>{const i=STAGES.findIndex((_,j)=>isUnlocked(j)&&(save.stars[j]||0)<2);if(i<0)startReviewMatch();else startStage(i);};
 const srsBtn=document.getElementById("srsHome");if(srsBtn)srsBtn.onclick=startSRSReview;
 const heartAction=document.getElementById("homeHeartAction");
 if(heartAction)heartAction.onclick=()=>showHeartsScreen(current>=0?current:null);
 const streakAction=document.getElementById("homeStreakAction");
 if(streakAction)streakAction.onclick=()=>{
  const old=document.getElementById("freezeInfoOverlay");if(old)old.remove();
  const d=document.createElement("div");d.id="freezeInfoOverlay";d.className="overlay";
  d.innerHTML='<div class="overlay-card freeze-info-card"><button class="freeze-close" type="button" aria-label="إغلاق">×</button><div class="freeze-info-icon"><svg class="stat-icon" aria-hidden="true"><use href="#i-ice"/></svg></div><h2>تجميد السلسلة</h2><p>لديك <b>'+Number(save.freezes||0)+'</b> من وسائل التجميد. تحمي سلسلتك عند تفويت يوم تعلّم.</p><button class="btn" id="freezeGoShop">اذهب إلى المتجر</button></div>';
  document.body.appendChild(d);
  d.querySelector(".freeze-close").onclick=()=>d.remove();
  d.onclick=e=>{if(e.target===d)d.remove();};
  d.querySelector("#freezeGoShop").onclick=()=>{d.remove();showShop();};
 };
 document.getElementById("openFullMap").onclick=showMap;
 if(window.initFoxNewHome)initFoxNewHome();
 requestAnimationFrame(()=>{window.scrollTo(0,0);document.documentElement.scrollTop=0;document.body.scrollTop=0;});
}
function landscapeSVG(tier){return `<img loading="lazy" decoding="async" class="landscape" src="${LANDSCAPE_IMG[tier]||LANDSCAPE_IMG[0]}" alt="" aria-hidden="true">`;}
function showMap(){
 mapEntryScrollPending=true;
 setActiveNav("navHome");document.body.classList.remove("home-screen");document.body.classList.add("map-screen");
 window.scrollTo(0,0);document.documentElement.scrollTop=0;document.body.scrollTop=0;
 stopPronunciationRecognition();screenGen++;inReview=false;inStage=false;document.body.classList.remove('in-stage');
 ensureHearts();
 const heartCountForMap=save.hearts.count;
 const total=Object.values(save.stars).reduce((a,b)=>a+b,0),current=STAGES.findIndex((_,i)=>isUnlocked(i)&&(save.stars[i]||0)<2);
 let map="";
 WORLDS.forEach((w,wi)=>{
  const tier=TIERS.find(t=>t.from===w.from);
  let tierHead="";
  if(tier){const locked=!tierUnlocked(tierOf(w.from)),badge=save.tierTests&&save.tierTests[tierOf(w.from)]!==undefined?`🏅 اختبار المستوى: ${save.tierTests[tierOf(w.from)]}/10`:"";
   tierHead=`<div class="map-landscape tier-${tierOf(w.from)}">${landscapeSVG(tierOf(w.from))}<span class="tier-badge">${tier.name}${locked?" 🔒":""}${badge?`<small>${badge}</small>`:""}</span></div>${locked?`<p class="hintline">يُفتح بإنهاء المستوى السابق أو باجتياز اختبار تحديد المستوى.</p>`:""}`;}
  const wTotal=w.to-w.from+1,wDone=STAGES.slice(w.from,w.to+1).filter((_,k)=>(save.stars[w.from+k]||0)>=2).length,hues=[150,210,280,20,190,320,45];
  map+=`<div class="worldsec" style="--world-hue:${hues[wi%hues.length]}">${tierHead}<div class="world">${w.name} <span class="world-progress">· إتقان ${Math.round(wDone/wTotal*100)}%</span></div><div class="map">`;
  const MAP_STEP=parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--map-step"))||136;
  const count=w.to-w.from+1;let routeD="";
  for(let k=0;k<count;k++){
   const i=w.from+k,st=save.stars[i]||0,unlocked=isUnlocked(i),x=k%2===0?27:73,y=56+k*MAP_STEP;
   if(k===0)routeD=`M ${x} ${y}`;else routeD+=` C ${k%2===0?73:27} ${y-42}, ${x} ${y-42}, ${x} ${y}`;
   const icon=STAGE_ICONS[i]||"star";
   map+=`<div class="node-row ${k%2?"l":"r"}"><button class="node ${st>=2?"done":""} ${!unlocked?"locked":""} ${i===current?"current":""} ${i===current&&st===0?"no-stars":""}" data-stage="${i}" data-locked="${unlocked?"0":"1"}" aria-label="المرحلة ${esc(STAGES[i].name)}${unlocked?"":" مقفلة"}">${stageIcon(i,!unlocked)}<span class="node-name">${esc(STAGES[i].name)}</span>${unlocked&&st>0?`<span class="stars" role="img" aria-label="${st} من 3 نجوم">${'<svg class="star-earned" aria-hidden="true" focusable="false"><use href="#icon-star"></use></svg>'.repeat(st)}${'<svg class="star-empty" aria-hidden="true" focusable="false"><use href="#icon-star-empty"></use></svg>'.repeat(3-st)}</span>`:""}</button>${i===current&&(heartCountForMap>0||goldenFridayAvailable())?`<div class="current-guide"><img src="${foxNewSrc("happy")}" alt=""><span>ابدأ هنا!</span></div>`:""}${st>0&&(stageStrength(i)===null||stageStrength(i)<100)?`<button class="strengthen-btn" type="button" data-strengthen="${i}">💪 قوّها</button>`:""}</div>`;
  }
  const height=Math.max(160,count*MAP_STEP),roadId="road-"+wi;map+=`<svg class="map-route" data-road="${roadId}" viewBox="0 0 100 ${height}" preserveAspectRatio="none" aria-hidden="true" focusable="false"><defs><linearGradient id="${roadId}-asphalt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--road-asphalt-top)"/><stop offset=".48" stop-color="var(--road-asphalt-mid)"/><stop offset="1" stop-color="var(--road-asphalt-bottom)"/></linearGradient><linearGradient id="${roadId}-done" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--road-green-top)"/><stop offset=".5" stop-color="var(--road-green-mid)"/><stop offset="1" stop-color="var(--road-green-bottom)"/></linearGradient><filter id="${roadId}-shadow" x="-30%" y="-20%" width="160%" height="180%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="2" result="blur"/><feOffset in="blur" dx="0" dy="8" result="offset"/><feFlood flood-color="var(--road-shadow-color)" flood-opacity=".2" result="shadow-color"/><feComposite in="shadow-color" in2="offset" operator="in" result="shadow"/><feMerge><feMergeNode in="shadow"/></feMerge></filter></defs><path class="road-shadow" filter="url(#${roadId}-shadow)" d="${routeD}"/><path class="road-edge" d="${routeD}"/><path class="road-asphalt" stroke="url(#${roadId}-asphalt)" d="${routeD}"/><path class="road-center" d="${routeD}"/><path class="road-highlight" d="${routeD}"/><path class="road-done-edge" d=""/><path class="road-done-asphalt" stroke="url(#${roadId}-done)" d=""/><path class="road-done-center" d=""/><path class="road-done-highlight" d=""/></svg></div></div>`;
 });
 const heartCount=save.hearts?.count??CONFIG.MAX_HEARTS;
 map=`<div class="map-stats" aria-label="إحصائيات اللاعب"><span class="map-stat"><svg><use href="#i-star"/></svg> XP ${save.xp||0}</span><span class="map-stat"><svg><use href="#i-gem"/></svg> ${save.gems||0}</span><span class="map-stat"><svg><use href="#i-fire"/></svg> ${save.learnStreak?.count||0}</span><span class="map-stat map-hearts${heartCount===0?" is-empty":""}"><svg><use href="#i-heart"/></svg> ${heartCount}/${CONFIG.MAX_HEARTS}</span></div>`+map;
 app.innerHTML=`<div class="roundtag">خريطة المغامرة <span dir="ltr" style="unicode-bidi:isolate;display:inline-block">⭐ ${total} / ${STAGES.length*3}</span></div>${map}<button class="btn ghost" id="mapHome">العودة للرئيسية</button>
 <div class="map-sheet-backdrop" id="mapSheet" hidden><section class="map-sheet" role="dialog" aria-modal="true" aria-labelledby="mapSheetTitle"><div class="sheet-grip"></div><button class="sheet-close" id="mapSheetClose" aria-label="إغلاق">×</button><h2 id="mapSheetTitle"></h2><p class="sheet-subtitle">الكلمات الخمس في هذه المرحلة</p><div class="sheet-words" id="mapSheetWords"></div><button class="btn map-start" id="mapSheetStart">ابدأ المرحلة</button></section></div>
 <div class="map-fox-bubble" id="mapFoxBubble" hidden><img src="${foxNewSrc("happy")}" alt=""><span></span></div>`;
 const mapSheet=document.getElementById("mapSheet");
 let mapSheetTrigger=null;
 const closeMapSheet=()=>{mapSheet.hidden=true;document.body.classList.remove("map-sheet-open");if(mapSheetTrigger&&mapSheetTrigger.isConnected){mapSheetTrigger.setAttribute("aria-expanded","false");mapSheetTrigger.focus();}};
 app.querySelectorAll("[data-stage]").forEach(b=>b.onclick=()=>{const i=Number(b.dataset.stage);if(b.dataset.locked==="1"){const bubble=document.getElementById("mapFoxBubble");bubble.querySelector("span").textContent="أكمل المرحلة السابقة بنجمتين لفتح هذه المرحلة!";bubble.hidden=false;clearTimeout(window.mapFoxBubbleTimer);window.mapFoxBubbleTimer=setTimeout(()=>bubble.hidden=true,3200);return;}
  const stage=STAGES[i];mapSheetTrigger=b;b.setAttribute("aria-haspopup","dialog");b.setAttribute("aria-expanded","true");document.getElementById("mapSheetTitle").textContent=stage.name;document.getElementById("mapSheetWords").innerHTML=stage.words.map(w=>`<div class="sheet-word"><span>${esc(w.emo||"")}</span><b>${esc(w.ar)}</b><small>${esc(w.en)}</small></div>`).join("");mapSheet.dataset.stage=String(i);mapSheet.hidden=false;document.body.classList.add("map-sheet-open");document.getElementById("mapSheetStart").focus();});
 app.querySelectorAll("[data-strengthen]").forEach(b=>b.onclick=()=>startStrengthen(Number(b.dataset.strengthen)));
 document.getElementById("mapSheetClose").onclick=closeMapSheet;
 mapSheet.addEventListener("click",e=>{if(e.target===mapSheet)closeMapSheet();});
 mapSheet.querySelector(".map-sheet").addEventListener("keydown",e=>{if(e.key==="Escape"){e.preventDefault();closeMapSheet();return;}if(e.key==="Tab"){const focusables=[...mapSheet.querySelectorAll("button:not([disabled]),a[href],[tabindex]:not([tabindex='-1'])")];if(!focusables.length)return;const first=focusables[0],last=focusables[focusables.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
 document.getElementById("mapSheetStart").onclick=()=>{const i=Number(mapSheet.dataset.stage);ensureHearts();mapSheet.hidden=true;document.body.classList.remove("map-sheet-open");if(mapSheetTrigger)mapSheetTrigger.setAttribute("aria-expanded","false");if(isNewLesson(i)&&save.hearts.count===0&&!goldenFridayAvailable()){showHeartsEmpty(i);return;}startStage(i);};
 document.getElementById("mapHome").onclick=showHome;
 observeMapLayout();scheduleMapPathDraw();
}
/* ---- Phase 1: hearts ---- */
let inStage=false;document.body.classList.remove('in-stage');
function ensureHearts(){
 if(!save.hearts||typeof save.hearts.count!=="number")
  save.hearts={count:CONFIG.MAX_HEARTS,lastRegen:Date.now()};
 if(save.hearts.stage!==undefined)delete save.hearts.stage; // migrate per-stage hearts to shared
 if(typeof save.perfectLessons!=="number"||!(save.perfectLessons>=0))save.perfectLessons=0;
 if(save.perfectLessons>2)save.perfectLessons=2;
 if(typeof save.heartStreak3RewardFor!=="number"||!(save.heartStreak3RewardFor>=0))save.heartStreak3RewardFor=0;
 regenHearts();
}
function regenHearts(){
 if(!save.hearts)return;
 const step=CONFIG.HEART_REGEN_MIN*60000,now=Date.now();
 if(save.hearts.count>=CONFIG.MAX_HEARTS){save.hearts.lastRegen=now;return;}
 const gained=Math.floor((now-(save.hearts.lastRegen||now))/step);
 if(gained>0){
  save.hearts.count=Math.min(CONFIG.MAX_HEARTS,save.hearts.count+gained);
  save.hearts.lastRegen=save.hearts.count>=CONFIG.MAX_HEARTS?now:(save.hearts.lastRegen||now)+gained*step;
  persist();
 }
}
function homeHeartCountdownText(){
 if(!save.hearts||save.hearts.count>=CONFIG.MAX_HEARTS)return "";
 const step=CONFIG.HEART_REGEN_MIN*60000;
 const elapsed=Date.now()-(save.hearts.lastRegen||Date.now());
 const remaining=Math.max(0,step-(elapsed%step));
 const seconds=Math.ceil(remaining/1000);
 return String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");
}
function nextHeartIn(){
 if(!save.hearts||save.hearts.count>=CONFIG.MAX_HEARTS)return "";
 const ms=CONFIG.HEART_REGEN_MIN*60000-(Date.now()-(save.hearts.lastRegen||Date.now()));
 const m=Math.max(1,Math.ceil(ms/60000));
 return `قلب جديد بعد ${m} دقيقة`;
}
function heartsHTML(){
 ensureHearts();
 const n=save.hearts.count;
 return `<div class="hearts" aria-label="القلوب المتبقية ${n}"><span class="heart-icons">${"❤️".repeat(Math.min(n,CONFIG.MAX_HEARTS))}${n>CONFIG.MAX_HEARTS?"💛":""}${"🤍".repeat(Math.max(0,CONFIG.MAX_HEARTS-n))}</span>${n<CONFIG.MAX_HEARTS?`<span class="hearttimer" role="status">${nextHeartIn()}</span>`:""}</div>`;
}
function refreshHearts(){
 document.querySelectorAll(".hearts").forEach(el=>{el.outerHTML=heartsHTML();});
}
/* HEARTS_PER_LESSON_V128: one heart per NEW lesson, regen 1 per 30 minutes.
   Wrong answers no longer lose hearts; replay/review/training/tests/IELTS/stories are free. */
function isNewLesson(i){return !(save.stars&&save.stars[i]>0);}
/* HEARTS_COMPLETE_V136 · HOME_EXACT_V137 — the rest of Akrem's approved hearts system.
   Earned hearts may rise 1 above the cap (hard max MAX_HEARTS+1 = 6) so a
   one-time reward is never silently lost at a full bar; regen/buy/refill
   still stop at MAX_HEARTS. */
function heartToast(text){
 const stack=document.querySelectorAll(".heart-toast").length;
 const toast=document.createElement("div");
 toast.className="heart-toast";toast.textContent=text;
 toast.style.bottom=`calc(${100+stack*64}px + env(safe-area-inset-bottom))`;
 document.body.appendChild(toast);setTimeout(()=>toast.remove(),3600);
}
function grantEarnedHeart(reason){
 ensureHearts();
 const before=save.hearts.count;
 save.hearts.count=Math.min(CONFIG.MAX_HEARTS+1,save.hearts.count+1);
 if(save.hearts.count>before){persist();refreshHearts();}
 heartToast(reason);
 return save.hearts.count>before;
}
function isFridayToday(){return new Date().getDay()===5;}
function goldenFridayAvailable(){
 return isFridayToday()&&save.goldenFridayDate!==todayStr();
}
function streak3Progress(){
 const c=save.learnStreak&&save.learnStreak.count||0;
 return c===0?0:(c%3||3);
}
function consumeHeartForLesson(i){
 ensureHearts();
 if(!isNewLesson(i))return true;
 if(goldenFridayAvailable()){
  save.goldenFridayDate=todayStr();persist();
  heartToast("💛 قلب الجمعة الذهبي! هذا الدرس الجديد مجانًا اليوم");
  return true;
 }
 if(save.hearts.count<1)return false;
 if(save.hearts.count>=CONFIG.MAX_HEARTS)save.hearts.lastRegen=Date.now();
 save.hearts.count--;persist();refreshHearts();
 return true;
}
function loseHeart(){/* kept for compatibility: mistakes teach, they do not punish */return;}
function heartsFiveHTML(){
 ensureHearts();const n=save.hearts.count;let h="";
 for(let k=0;k<CONFIG.MAX_HEARTS;k++)h+=`<span class="${k<n?"":"off"}">❤️</span>`;
 if(n>CONFIG.MAX_HEARTS)h+=`<span class="bonus" title="قلب إضافي">💛</span>`;
 return `<div class="hearts-five" aria-label="القلوب ${n} من ${CONFIG.MAX_HEARTS}${n>CONFIG.MAX_HEARTS?" مع قلب إضافي":""}">${h}</div>`;
}
function heartChargePct(){
 ensureHearts();
 if(save.hearts.count>=CONFIG.MAX_HEARTS)return 100;
 const step=CONFIG.HEART_REGEN_MIN*60000;
 const frac=Math.min(1,Math.max(0,(Date.now()-(save.hearts.lastRegen||Date.now()))/step));
 return Math.round(((save.hearts.count+frac)/CONFIG.MAX_HEARTS)*100);
}
function freeHeartClaimable(){
 const today=todayStr();
 if(missionDone()&&save.heartMissionRewardDate!==today)return "mission";
 const streak=save.learnStreak&&save.learnStreak.count||0;
 if(streak>0&&streak%7===0&&save.heartStreakRewardFor!==streak)return "streak";
 return "";
}
function claimFreeHeart(){
 ensureHearts();
 const kind=freeHeartClaimable();
 if(!kind||save.hearts.count>=CONFIG.MAX_HEARTS)return false;
 if(kind==="mission")save.heartMissionRewardDate=todayStr();
 else save.heartStreakRewardFor=save.learnStreak.count;
 save.hearts.count++;persist();refreshHearts();return true;
}
function showHeartsScreen(nextStage=null){
 ensureHearts();
 const old=document.getElementById("heartsOverlay");if(old)old.remove();
 const d=document.createElement("div");d.id="heartsOverlay";d.className="overlay";
 const golden=goldenFridayAvailable();
 const canStart=Number.isInteger(nextStage)&&isNewLesson(nextStage)&&(save.hearts.count>0||golden);
 const missing=Math.max(0,CONFIG.MAX_HEARTS-save.hearts.count);
 const refillCost=missing*CONFIG.HEART_PRICE;
 const reviewDone=save.heartTrainingRewardDate===todayStr();
 const claimKind=freeHeartClaimable();
 const m=missionsToday();
 d.innerHTML=`<div class="overlay-card hearts-screen-card" role="dialog" aria-label="نظام القلوب" style="position:relative">
  <button class="hearts-close-x" id="hCloseX" aria-label="إغلاق">✕</button>
  <div class="hearts-hero" aria-hidden="true"><svg viewBox="0 0 200 190"><defs><linearGradient id="hg129" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8fab"/><stop offset=".55" stop-color="#ff4d7d"/><stop offset="1" stop-color="#e91e4f"/></linearGradient></defs><path d="M100 172 C40 128 14 96 14 58 C14 28 36 10 61 10 C79 10 94 20 100 34 C106 20 121 10 139 10 C164 10 186 28 186 58 C186 96 160 128 100 172Z" fill="url(#hg129)"/><path d="M100 128 C72 106 58 90 58 72 C58 56 69 47 82 47 C91 47 98 52 100 58 C102 52 109 47 118 47 C131 47 142 56 142 72 C142 90 128 106 100 128Z" fill="#ffc2d1" opacity=".9"/></svg></div>
  <h2 class="hearts-title">قلوب</h2>
  <p class="hearts-explain">تستخدم قلبًا واحدًا لكل درس جديد تتعلّمه،<br>ويُسترجع قلب كل نصف ساعة.<br>الخطأ لا ينقص قلبًا، والمراجعة والتدريب مجانًا دائمًا.</p>
  <div class="hearts-fresh">
   <h3>قلوبك الآن ${save.hearts.count} من ${CONFIG.MAX_HEARTS} ❤️${save.hearts.count>CONFIG.MAX_HEARTS?" + قلب إضافي 💛":""}</h3>
   ${heartsFiveHTML()}
   <div class="hearts-charge" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${heartChargePct()}"><div class="hearts-charge-fill" id="heartChargeFill" style="width:${heartChargePct()}%"></div></div>
   ${save.hearts.count<CONFIG.MAX_HEARTS?`<p>⚡ جارٍ الشحن · القلب التالي بعد <span class="hearts-countdown" id="heartScreenCountdown">${homeHeartCountdownText()}</span></p>`:`<p>⚡ الشحن ممتلئ، هيا نتعلم! 🎉</p>`}
  </div>
  <div class="hearts-options-card">
   <div class="hearts-options-head"><h3>اكسب قلوبًا أكثر</h3><span class="hearts-fox">${foxRigHTML()}</span></div>
  <div class="hearts-options">
   <div class="heart-option"><span>💎</span><span class="grow">اشحن قلبًا<small>أو املأ كل القلوب بـ ${refillCost} جوهرة</small></span>
    <button id="hBuy" ${missing>0&&(save.gems||0)>=CONFIG.HEART_PRICE?"":"disabled"}>+1 ❤️ · ${CONFIG.HEART_PRICE}💎</button>
    <button id="hRefill" ${missing>1&&(save.gems||0)>=refillCost?"":"disabled"}>املأ الكل</button></div>
   <div class="heart-option"><span>🧠</span><span class="grow">أكمل مراجعة اليوم<small>${reviewDone?"ربحت قلب اليوم ✓":"اربح +1 ❤️ مرة كل يوم"}</small></span>
    <button id="hReviewFree" ${reviewDone?"disabled":""}>راجع مجانًا</button></div>
   <div class="heart-option"><span>🎯</span><span class="grow">قلب مجاني من المهام أو السلسلة<small>مهام اليوم: إجابات ${Math.min(m.answers,10)}/10 · صعبة ${Math.min(m.hard,3)}/3 · أنشطة ${Math.min(m.activities,2)}/2 · سلسلتك ${save.learnStreak&&save.learnStreak.count||0} 🔥</small></span>
    <button id="hClaimFree" ${claimKind&&missing>0?"":"disabled"}>${claimKind?"استلم +1 ❤️":"غير جاهز"}</button></div>
   <div class="heart-option"><span>💛</span><span class="grow">قلب الجمعة الذهبي<small>${golden?"اليوم الجمعة! أول درس جديد لك اليوم مجانًا 🎉":isFridayToday()?"استخدمت درس الجمعة المجاني اليوم ✓":"كل جمعة: أول درس جديد مجانًا، دون قلب"}</small></span></div>
   <div class="heart-option"><span>🔥</span><span class="grow">سلسلة 3 أيام<small>تقدّمك ${streak3Progress()}/3 · أكمل 3 أيام متتالية واربح +1 ❤️، ويتكرر كل 3 أيام</small></span></div>
   <div class="heart-option"><span>⭐</span><span class="grow">ثلاث نجوم كاملة<small>أنهِ مرحلة بثلاث نجوم لأول مرة واربح +1 ❤️ (مرة واحدة لكل مرحلة) · لديك ${Object.values(save.stars||{}).filter(v=>v>=3).length} مرحلة بثلاث نجوم</small></span></div>
   <div class="heart-option"><span>🌟</span><span class="grow">تحدي الكمال<small>دروس جديدة كاملة دون أي خطأ: ${save.perfectLessons||0}/3 · عند 3 تربح قلبًا إضافيًا فوق الحد، حتى 6 💛</small></span></div>
  </div>
  </div>
  ${canStart?`<button class="btn" id="hStartLesson">${golden?"ابدأ الدرس مجانًا بقلب الجمعة الذهبي 💛":"ابدأ الدرس بقلب واحد ❤️"}</button>`:""}
  <button class="btn ghost" id="hClose">إغلاق</button>
 </div>`;
 document.body.appendChild(d);
 const cd=document.getElementById("heartScreenCountdown");
 const fill=document.getElementById("heartChargeFill");
 const tick=setInterval(()=>{ensureHearts();if(fill&&fill.isConnected){fill.style.width=heartChargePct()+"%";if(cd)cd.textContent=homeHeartCountdownText();}else clearInterval(tick);},1000);
 const close=()=>{clearInterval(tick);d.remove();};
 document.getElementById("hClose").onclick=close;
 const hx=document.getElementById("hCloseX");if(hx)hx.onclick=close;
 d.addEventListener("click",e=>{if(e.target===d)close();});
 const st=document.getElementById("hStartLesson");
 if(st)st.onclick=()=>{close();startStage(nextStage);};
 document.getElementById("hBuy").onclick=()=>{
   ensureHearts();
   if(save.hearts.count>=CONFIG.MAX_HEARTS||(save.gems||0)<CONFIG.HEART_PRICE)return;
   save.gems-=CONFIG.HEART_PRICE;save.hearts.count=Math.min(CONFIG.MAX_HEARTS,save.hearts.count+1);persist();refreshHearts();close();showHeartsScreen(nextStage);
 };
 document.getElementById("hRefill").onclick=()=>{
   ensureHearts();const miss=CONFIG.MAX_HEARTS-save.hearts.count,cost=miss*CONFIG.HEART_PRICE;
   if(miss<1||(save.gems||0)<cost)return;
   save.gems-=cost;save.hearts.count=CONFIG.MAX_HEARTS;save.hearts.lastRegen=Date.now();persist();refreshHearts();close();showHeartsScreen(nextStage);
 };
 document.getElementById("hReviewFree").onclick=()=>{close();startSRSReview();};
 document.getElementById("hClaimFree").onclick=()=>{if(claimFreeHeart()){close();showHeartsScreen(nextStage);}};
}
function showHeartsEmpty(nextStage=null){
 const old=document.getElementById("heartsOverlay");if(old)old.remove();
 const d=document.createElement("div");d.id="heartsOverlay";d.className="overlay";
 d.innerHTML=`<div class="overlay-card">
  <img decoding="async" class="foximg foxnew-img" src="${foxNewSrc("sad")}" alt="فوكس">
  <h2>نحتاج إلى قلب جديد ❤️</h2>
  <p>الدرس الجديد يحتاج قلبًا واحدًا، ويعود قلب تلقائيًا كل ${CONFIG.HEART_REGEN_MIN} دقيقة. المراجعة والتدريب وإعادة الدروس مجانًا دائمًا.</p>
  <p class="heart-regeneration" id="heartRegenCountdown" role="timer">${homeHeartCountdownText()}</p>
  <button class="btn" id="hRetry" disabled>انتظر عودة القلب ❤️</button>
  <button class="btn" id="hBuy" ${(save.gems||0)>=CONFIG.HEART_PRICE?"":"disabled"}>شراء قلب بـ 💎 ${CONFIG.HEART_PRICE}</button>
  <button class="btn ghost" id="hReviewFree">🧠 مراجعة اليوم مجانًا</button>
  <button class="btn ghost" id="hTrain">🏋️ تدرّب لتكسب قلبًا</button>
  <button class="btn ghost" id="hExit">العودة إلى الخريطة 🗺️</button>
 </div>`;
 document.body.appendChild(d);
 const countdown=document.getElementById("heartRegenCountdown");
 const heartTicker=setInterval(()=>{ensureHearts();if(countdown&&countdown.isConnected){countdown.textContent=save.hearts.count>0?"❤️ عاد قلب!":homeHeartCountdownText();if(save.hearts.count>0){const retry=document.getElementById("hRetry");if(retry){retry.disabled=false;retry.textContent="ابدأ المرحلة الآن ❤️";}clearInterval(heartTicker);}}else clearInterval(heartTicker);},1000);
 document.getElementById("hRetry").onclick=()=>{if(save.hearts.count<1)return;clearInterval(heartTicker);d.remove();if(Number.isInteger(nextStage))startStage(nextStage);else showMap();};
 document.getElementById("hBuy").onclick=()=>{
   if((save.gems||0)<CONFIG.HEART_PRICE)return;
   save.gems-=CONFIG.HEART_PRICE;save.hearts.count=Math.min(CONFIG.MAX_HEARTS,save.hearts.count+1);persist();refreshHearts();clearInterval(heartTicker);d.remove();
   if(Number.isInteger(nextStage)){startStage(nextStage);}else{showHome();}
 };
 document.getElementById("hReviewFree").onclick=()=>{clearInterval(heartTicker);d.remove();startSRSReview();};
 document.getElementById("hTrain").onclick=()=>{clearInterval(heartTicker);d.remove();showTraining();};
 document.getElementById("hExit").onclick=()=>{clearInterval(heartTicker);d.remove();inStage=false;document.body.classList.remove('in-stage');showMap();};
}

function startStage(i){ document.body.classList.remove('home-screen','map-screen'); foxReact('cheer','cheer',600); setTimeout(()=>{const im=document.querySelector('.buddy .foximg'); if(im)im.classList.add('fox-walk');},50);
 stopPronunciationRecognition();screenGen++;inReview=false;inStage=true;document.body.classList.add('in-stage');combo=0;maxCombo=0;
 ensureHearts();
 if(!consumeHeartForLesson(i)){inStage=false;document.body.classList.remove('in-stage');showHome();setTimeout(()=>showHeartsEmpty(i),50);return;}
 persist();
 stageIdx=i;round=0;qIdx=0;sentRoundIdx=0;mistakes=0;doneSteps=0;mistakeWords=new Set();
 totalSteps=5+5+5+2; // listen + build + connect + 2 sentences
 nextRound();
}
function words(){return STAGES[stageIdx].words;}
function tierUnlocked(t){
 if(t===0)return true;
 if(t===1)return save.placement==="intermediate"||save.placement==="advanced"||(save.stars[9]||0)>=2;
 return save.placement==="advanced"||(save.stars[15]||0)>=2;
}
function isUnlocked(i){
 const t=tierOf(i);
 if(!tierUnlocked(t))return false;
 if(i===TIERS[t].from)return true;
 return (save.stars[i-1]||0)>=2;
}
function replayHTML(en){return `<div class="replay"><button data-speak="${esc(en)}" data-rate="0.6">🐢 نطق بطيء</button><button data-speak="${esc(en)}" data-rate="1">🔊 نطق طبيعي</button></div>`;}

/* EDU_SRS_V123: spaced repetition (Leitner/SM-2 simplified) */
function srsState(en){save.srs=save.srs||{};return save.srs[en]||null;}
function srsDueWords(){const today=todayStr();const done=new Set(Object.keys(save.stars||{}).map(Number));
 const pool=STAGES.flatMap((st,i)=>done.has(i)?st.words:[]);
 return pool.filter(w=>{const r=srsState(w.en);return !r||!r.due||r.due<=today;})
  .sort((a,b)=>{const ra=srsState(a.en),rb=srsState(b.en);
   const da=ra&&ra.due?ra.due:"0000",db=rb&&rb.due?rb.due:"0000";
   return da<db?-1:da>db?1:weakness(b.en)-weakness(a.en);});}
function srsUpdate(en,ok){save.srs=save.srs||{};const today=todayStr();
 let r=save.srs[en]||{interval:0,ease:2.5,due:today,reps:0,mastery:0,last:""};
 if(ok){if(r.last===today&&r.reps>0){save.srs[en]=r;return r;}
  r.reps++;r.mastery=Math.min(5,r.mastery+1);r.ease=Math.min(2.8,(r.ease||2.5)+0.05);
  r.interval=r.reps===1?1:r.reps===2?3:Math.min(60,Math.max(4,Math.round((r.interval||3)*r.ease)));
 }else{r.reps=Math.max(0,r.reps-1);r.mastery=Math.max(0,r.mastery-1);
  r.ease=Math.max(1.3,(r.ease||2.5)-0.2);r.interval=0;}
 const d=new Date();d.setDate(d.getDate()+r.interval);
 r.due=d.toLocaleDateString("en-CA");r.last=today;save.srs[en]=r;return r;}
function srsLabel(en){const r=srsState(en);if(!r)return "جديدة 🌱";
 const stars="⭐".repeat(r.mastery)+"☆".repeat(5-r.mastery);
 return r.due<=todayStr()?stars+" · مستحقة اليوم 🔁":stars+" · مراجعة "+r.due;}

/* EDU_DEGREES_V126: graded learning degrees (CEFR-aligned ladder) */
function degreeWords(d){return STAGES.slice(d.from,d.to+1).flatMap(x=>x.words);}
function degreeProgress(d){
 const stages=d.to-d.from+1;
 const passed=STAGES.slice(d.from,d.to+1).filter((_,k)=>(save.stars[d.from+k]||0)>=2).length;
 const words=degreeWords(d);
 const mastery=words.reduce((a,w)=>a+((srsState(w.en)||{}).mastery||0),0)/(words.length*5);
 const pct=Math.round((passed/stages)*50+mastery*50);
 return {pct,passed,stages,masteryPct:Math.round(mastery*100),words:words.length,passedAll:passed===stages};
}
function degreeCertified(d){
 const cert=(save.degrees&&save.degrees.certified)||[];
 if(cert.includes(d.id))return true;
 const p=degreeProgress(d);
 return p.passedAll&&p.pct>=80;
}
function degreeSync(){
 save.degrees=save.degrees||{certified:[]};
 if(!Array.isArray(save.degrees.certified))save.degrees.certified=[];
 let changed=false;
 for(const d of DEGREES){
  if(!save.degrees.certified.includes(d.id)&&degreeCertified(d)){
   save.degrees.certified.push(d.id);save.gems=(save.gems||0)+20;changed=true;
  }
 }
 if(changed)persist();
 return save.degrees;
}
function currentDegree(){
 degreeSync();
 const placed=(save.degrees&&save.degrees.placementDegree)||1;
 const firstOpen=DEGREES.find(d=>!degreeCertified(d));
 if(!firstOpen)return DEGREES[DEGREES.length-1];
 const target=Math.max(firstOpen.id,Math.min(placed,DEGREES.length));
 return DEGREES.slice(target-1).find(d=>!degreeCertified(d))||DEGREES[DEGREES.length-1];
}
function degreeNextStep(d){
 const p=degreeProgress(d);
 if(degreeCertified(d))return "حصلت على شهادة هذه الدرجة 🎓";
 const nextStage=STAGES.findIndex((_,i)=>i>=d.from&&i<=d.to&&(save.stars[i]||0)<2);
 if(nextStage>=0)return `الخطوة التالية: أكمل مرحلة «${STAGES[nextStage].name}» بنجمتين على الأقل`;
 const due=srsDueWords().filter(w=>degreeWords(d).some(x=>x.en===w.en)).length;
 if(due)return `الخطوة التالية: راجع ${due} كلمة مستحقة لرفع تقدم الدرجة إلى 80٪`;
 return "الخطوة التالية: واصل المراجعة المتباعدة حتى يبلغ تقدمك 80٪";
}
function degreeCardHTML(){
 const d=currentDegree(),p=degreeProgress(d);
 const cert=degreeCertified(d);
 return `<section class="degree-card" id="degreeCard"><h3>${d.icon} الدرجة ${d.id}: ${d.name} <small>(${d.cefr})</small></h3>
 <p class="degree-focus">${d.focus}</p><div class="degree-bar"><i style="width:${p.pct}%"></i></div>
 <div class="degree-stats"><div><b>${p.pct}٪</b><small>التقدم</small></div><div><b>${p.passed}/${p.stages}</b><small>مراحل</small></div><div><b>${p.masteryPct}٪</b><small>إتقان</small></div><div><b>${p.words}</b><small>كلمة</small></div></div>
 <p class="degree-next">💡 ${cert?"🎓 شهادة الدرجة محققة (+20 💎)":degreeNextStep(d).replace("الخطوة التالية: ","")}</p></section>`;
}
function degreePathHTML(){
 degreeSync();const cur=currentDegree();
 return `<div class="missions"><p>🎓 <b>سلم الدرجات التعليمية</b></p>
 <p>تُمنح شهادة الدرجة (+20 💎) عند إكمال مراحلها بنجمتين وبلوغ تقدم 80٪ (مراحل + إتقان مراجعة).</p>
 ${DEGREES.map(d=>{const p=degreeProgress(d),cert=degreeCertified(d);
  const locked=!cert&&d.id>cur.id;
  return `<div class="degree-row ${d.id===cur.id?"current":""} ${locked?"locked":""}">
   <div><b>${d.icon} الدرجة ${d.id}: ${d.name} (${d.cefr})</b>
   <small>مراحل ${d.from+1}–${d.to+1} · ${p.words} كلمة · ${d.focus}</small>
   <small>${cert?"🎓 شهادة محققة":locked?"🔒 تُفتح بعد شهادة الدرجة السابقة":degreeNextStep(d)}</small></div>
   <div class="degree-badge">${cert?"🎓":p.pct+"٪"}</div></div>`;}).join("")}</div>`;
}
function degreeOfStage(i){return DEGREES.find(d=>i>=d.from&&i<=d.to)||DEGREES[0];}
function degreeQuestionMode(w){
 const m=(srsState(w.en)||{}).mastery||0;
 if(m>=4)return 3;
 if(m>=2)return 2;
 return srsIdx%2;
}
let srsQueue=[],srsIdx=0,srsRight=0;
function startSRSReview(){stopPronunciationRecognition();screenGen++;inReview=true;inStage=false;
 srsQueue=srsDueWords().slice(0,10);srsIdx=0;srsRight=0;
 if(!srsQueue.length){app.innerHTML=buddyHTML("لا كلمات مستحقة اليوم 🎉 ذاكرتك في موعدها، عد غدًا أو أكمل مرحلة جديدة 🦊","cheer")+
  `<button class="btn ghost" id="home">عودة إلى الخريطة 🗺️</button>`;
  document.getElementById("home").onclick=showHome;return;}
 srsQ();}
function srsQ(){if(srsIdx>=srsQueue.length){confetti();completeActivity(10,'srs');
  app.innerHTML=buddyHTML(`أنهيت مراجعة اليوم 🧠 أجبت ${srsRight} من ${srsQueue.length} · +10 XP. الكلمات الصواب ستعود بعد أيام، والخطأ سيعود قريبًا حتى تتقنه 🦊`,"celebrate")+
  `<button class="btn" id="home">عودة إلى الخريطة 🗺️</button>`;
  document.getElementById("home").onclick=showHome;return;}
 const w=srsQueue[srsIdx],type=degreeQuestionMode(w);
 const pool=STAGES.flatMap(x=>x.words).filter(x=>x.en!==w.en);
 const opts=shuffle([w,...shuffle(pool).slice(0,3)]);
 const prompt=type===0?`🔊 استمع واختر الصورة الصحيحة`:type===1?`ما معنى <b>${esc(w.en)}</b>؟`:type===2?`كيف نقول «${esc(w.ar)}» بالإنجليزية؟`:`✍️ اكتب بالإنجليزية: «${esc(w.ar)}»`;
 app.innerHTML=`<div class="topbar"><span>🧠 مراجعة متباعدة</span><span>${srsIdx+1} من ${srsQueue.length}</span></div>`+
  buddyHTML("استرجع من ذاكرتك قبل أن تنظر 🦊 هكذا تثبت الكلمة","think")+
  `<div class="roundtag">${prompt}</div>`+
  (type===0?`<button class="speaker" id="spk">🔊</button>`:"")+
  (type===3?`<input class="degree-write" id="degreeWrite" autocomplete="off" autocapitalize="off" placeholder="Type in English"><button class="btn" id="degreeCheck">تحقق ✓</button>`
   :`<div class="opts">${opts.map(o=>`<button class="opt" data-en="${esc(o.en)}">${type===2?esc(o.en):wordPic(o)+esc(o.ar)}</button>`).join("")}</div>`)+
  `<div class="feedback" id="fb"></div>
   <button class="btn ghost" id="home">عودة إلى الخريطة 🗺️</button>`;
 document.getElementById("home").onclick=showHome;
 const spk=document.getElementById("spk");if(spk){spk.onclick=()=>speak(w.en);later(()=>speak(w.en),300);}
 const dw=document.getElementById("degreeWrite");
 if(dw){const check=()=>{const fb=document.getElementById("fb");
   const ok=dw.value.trim().toLowerCase()===w.en.toLowerCase();
   dw.disabled=true;document.getElementById("degreeCheck").disabled=true;
   if(ok)srsRight++;fb.className="feedback "+(ok?"good":"bad");
   speak(w.en);recordWord(w.en,ok);
   fb.textContent=ok?`إنتاج ممتاز! ${w.en} = ${w.ar} 🎉`:`تذكّر: ${w.en} تعني ${w.ar} — ستعود إليك قريبًا`;
   srsIdx++;later(srsQ,1400);};
  document.getElementById("degreeCheck").onclick=check;
  dw.onkeydown=e=>{if(e.key==="Enter")check();};setTimeout(()=>dw.focus(),100);}

 app.querySelectorAll(".opt").forEach(b=>b.onclick=()=>{
  const fb=document.getElementById("fb");const ok=b.dataset.en===w.en;
  app.querySelectorAll(".opt").forEach(x=>x.disabled=true);
  b.classList.add(ok?"good":"bad");if(ok)srsRight++;
  fb.className="feedback "+(ok?"good":"bad");
  speak(w.en);recordWord(w.en,ok);
  fb.textContent=ok?`أحسنت! ${w.en} = ${w.ar} 🎉 ستعود بعد ${srsState(w.en)?.interval||1} يوم`:`تذكّر: ${w.en} تعني ${w.ar} — ستعود إليك قريبًا`;
  srsIdx++;later(srsQ,1400);});}

function recordWord(en,ok){ foxReact(ok?"happy":"sad",ok?"cheer":"cheer",ok?900:1600);
 resultSound(ok);
 if(!ok){activityEntry(todayStr()).mistakes++;}
 if(inStage){combo=ok?combo+1:0;maxCombo=Math.max(maxCombo,combo);refreshCombo();}
 const wasWeak=weakness(en)>0;
 save.wordStats=save.wordStats||{};
 const st=save.wordStats[en]=save.wordStats[en]||{wrong:0,correct:0};
 if(ok)st.correct++;else st.wrong++;
 srsUpdate(en,ok);
 const m=missionsToday();m.answers++;
 if(ok&&wasWeak&&inReview)m.hard++;
 touchLearnDay();persist();
}
function weakness(en){const st=(save.wordStats||{})[en];return st?st.wrong*2-st.correct:0;}
function levelInfo(){
 const xp=save.xp||0;let cur=LEVELS[0],next=null;
 for(const l of LEVELS){if(xp>=l.xp)cur=l;else{next=l;break;}}
 const pct=next?Math.round((xp-cur.xp)/(next.xp-cur.xp)*100):100;
 return {xp,cur,next,pct};
}

function activityEntry(date){
 save.activityLog=save.activityLog||{};
 let e=save.activityLog[date];
 if(typeof e==="number")e={xp:e,mistakes:0};
 if(!e||typeof e!=="object")e={xp:0,mistakes:0};
 e.xp=Number(e.xp)||0;e.mistakes=Number(e.mistakes)||0;
 save.activityLog[date]=e;
 const keys=Object.keys(save.activityLog).sort();
 while(keys.length>90)delete save.activityLog[keys.shift()];
 return e;
}

function addXP(n){
 const today=todayStr();
 if(save.dailyGoalNext&&(!save.xpToday||save.xpToday.date!==today)){save.dailyGoal=save.dailyGoalNext;save.dailyGoalNext=null;}
 if(!save.xpToday||save.xpToday.date!==today)save.xpToday={date:today,xp:0,goalCelebrated:false};
 save.xpToday.xp+=n;
 activityEntry(today).xp+=n;
 if(save.dailyGoal&&save.xpToday.xp>=save.dailyGoal&&!save.xpToday.goalCelebrated){
  save.xpToday.goalCelebrated=true;confetti();
 }
 persist();
 const before=levelInfo().cur.name;
 save.xp=(save.xp||0)+n;persist();
 if(levelInfo().cur.name!==before)setTimeout(confetti,400);
 return n;
}
function todayStr(){return new Date().toLocaleDateString("en-CA");}
function touchLearnDay(){
 const today=todayStr();
 if(save.learnStreak&&save.learnStreak.date===today)return;
 const y=new Date(Date.now()-864e5).toLocaleDateString("en-CA");
 const y2=new Date(Date.now()-2*864e5).toLocaleDateString("en-CA");
 let count=1;
 if(save.learnStreak&&save.learnStreak.date===y)count=(save.learnStreak.count||1)+1;
 else if(save.learnStreak&&save.learnStreak.date===y2&&(save.freezes||0)>0){
   save.freezes--;count=(save.learnStreak.count||1)+1;save.freezeMsg=true; // freeze saved the streak
 }
 save.learnStreak={date:today,count};save.playDays=(save.playDays||0)+1;
 if(count>0&&count%7===0)save.freezes=Math.min(CONFIG.MAX_FREEZES,(save.freezes||0)+1); // earn a freeze every 7 days
 persist();
 // HEARTS_COMPLETE_V136 · HOME_EXACT_V137: +1 heart once each time the streak reaches a multiple of 3
 if(count>0&&count%3===0&&save.heartStreak3RewardFor!==count){
  save.heartStreak3RewardFor=count;persist();
  grantEarnedHeart(`🔥 سلسلة ${count} أيام! ربحت قلبًا ❤️`);
 }
}
function missionsToday(){
 const today=todayStr();
 if(!save.missions||save.missions.date!==today)
   save.missions={date:today,answers:0,hard:0,activities:0,claimed:false};
 return save.missions;
}
function missionDone(){const m=missionsToday();return m.answers>=10&&m.hard>=3&&m.activities>=2;}
function completeActivity(xp,kind){
 touchLearnDay();missionsToday().activities++;
 let award=xp||0;
 const today=todayStr();
 if(kind&&award>0){
  if(!save.xpDaily||save.xpDaily.date!==today)save.xpDaily={date:today,counts:{}};
  const n=save.xpDaily.counts[kind]||0;
  save.xpDaily.counts[kind]=n+1;
  if(n===1)award=Math.ceil(award/2);
  else if(n>=2)award=Math.min(award,2);
 }
 // One bonus heart per day for completing a learning activity (not for simply opening training).
 if(kind&&kind!=="stage"&&save.heartTrainingRewardDate!==today){
  ensureHearts();
  if(save.hearts.count<CONFIG.MAX_HEARTS){
   save.hearts.count++;
   save.heartTrainingRewardDate=today;
   save.hearts.lastRegen=Date.now();
   const toast=document.createElement("div");
   toast.textContent="🎉 أحسنت! ربحت قلبًا بالتدريب";
   toast.style.cssText="position:fixed;z-index:1500;left:50%;bottom:calc(100px + env(safe-area-inset-bottom));transform:translateX(-50%);width:max-content;max-width:90%;padding:12px 16px;border-radius:16px;background:#e8fff0;color:#176b3c;font-weight:900;box-shadow:0 6px 22px #176b3c30;text-align:center";
   document.body.appendChild(toast);setTimeout(()=>toast.remove(),3200);
   refreshHearts();
  }
 }
 persist();
 if(award)addXP(award);
 return award;
}

/* Fox Lottie module (Step 1-2): animated mascot with static fallback */
let foxAnim=null,foxTapAt=0;
const foxReduced=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
function foxPlay(state){ /* V119: Lottie retired, CSS + new expressions */
 if(state==="happy")foxReact("happy",foxLastMood||"cheer",1400);
 else foxSetMood(foxLastMood||"cheer");
 return true;
}
document.addEventListener("click",e=>{
 if(e.target.closest(".foxwrap")&&Date.now()-foxTapAt>1000){foxTapAt=Date.now();foxReact("happy",foxLastMood||"cheer",1400);}
});
function foxHTML(mood){
 const acc=save.shop&&save.shop.equipped?SHOP.find(x=>x.id===save.shop.equipped):null;
 const cel=["victory","proud","cheer","happy"].includes(mood||"idle")?" fox-celebrating":"";
 const rig=FOX_RIG_MOODS.includes(mood||"idle");
 return `<span class="foxwrap${cel}${rig?" rig-on":""}"><span class="fox-sparkles" aria-hidden="true"><i>✦</i><i>✦</i><i>✦</i><i>✦</i></span><img decoding="async" class="foximg foxnew-img fox-${mood||"idle"}" src="${foxNewSrc(mood)}" alt="فوكس" draggable="false">${rig?foxRigHTML():""}${acc?`<span class="acc">${acc.ic}</span>`:""}</span>`;
}

/* HELPER_RIG_V153: هالة/رامي/لولو/روبو — real separated parts, blink+breathing+signature */
const HELPER_DEFS={
 owl:{name:"هالة البومة",back:[["wing","36.1% 55.7%"]],front:[],delay:"0s"},
 rabbit:{name:"رامي الأرنب",back:[["earl","37.1% 28.3%"],["earr","58.6% 28.3%"]],front:[],delay:"1.1s"},
 cat:{name:"لولو القطة",back:[["tail","83% 77.1%"]],front:[],delay:"2.2s"},
 robot:{name:"روبو",back:[],front:[["star","50% 21.9%"]],delay:"3.3s"}};
function helperRigHTML(id){const d=HELPER_DEFS[id],im=HELPER_IMG[id]||{};if(!im.base)return "";
 const layer=(p,cls,org)=>im[p]?`<img class="hlayer ${cls}" style="transform-origin:${org}" alt="" draggable="false" src="${im[p]}">`:"";
 return `<span class="helperrig helper-${id}" role="img" aria-label="${d.name}">`+
  d.back.map(([p,o])=>layer(p,"hpart h-"+p,o)).join("")+
  `<img class="hlayer" alt="" draggable="false" src="${im.base}">`+
  d.front.map(([p,o])=>layer(p,"hpart h-"+p,o)).join("")+
  (im.blink?`<img class="hlayer hblink" style="animation-delay:${d.delay}" alt="" draggable="false" src="${im.blink}">`:"")+`</span>`;}
function helperBuddyHTML(id,msg){const rig=helperRigHTML(id);
 if(!rig)return buddyHTML(msg,"think");
 return `<div class="buddy helper-buddy"><div>${rig}</div><div class="bubble"><b>${HELPER_DEFS[id].name}:</b> ${msg}</div></div>`;}
const EDU_HELPER={tpr:"rabbit",odd:"owl",cloze:"cat",shadow:"robot"};
const EDU_HELPER_MSG={tpr:"هيا بسرعة وبحماس! نفّذ الأمر 🏃",odd:"فكّر بهدوء… ثلاث كلمات من عائلة واحدة وواحدة مختلفة 🦉",cloze:"لنعش الجملة معًا ونكملها 📖",shadow:"ردّد خلفي بوضوح، ثم اختر ما سمعته 🤖"};
function buddyHTML(msg,mood){ foxLastMood=mood||"cheer"; foxArmIdle();
 return `<div class="buddy"><div>${foxHTML(mood||"cheer")}</div><div class="bubble">${msg}</div></div>`;
}
function nextRound(){
 qIdx=0;
 if(round===0)listenQ();
 else if(round===1)buildQ();
 else if(round===2)memoryRound();
 else if(round===3)sentenceRoundQ();
 else if(round===4&&mistakeWords.size){reviewQueue=[...mistakeWords];reviewQ();}
 else winStage();
}
/* ---- Round 1: listen & choose ---- */
function listenQ(){
 if(qIdx>=5){round=1;nextRound();return;}
 const w=words()[qIdx];
 const opts=shuffle([w,...shuffle(words().filter(x=>x!==w)).slice(0,3)]);
 app.innerHTML=progressHTML(`مرحلة ${STAGES[stageIdx].name} · السؤال ${qIdx+1} من 5`)+
 buddyHTML("ركّز يا بطل، أنا معك! 🦊","think")+`
 <div class="roundtag">${degreeOfStage(stageIdx).id>=3?"🔊 الجولة 1: استمع واختر الكلمة الإنجليزية":"🔊 الجولة 1: استمع واختر الصورة الصحيحة"}</div>${heartsHTML()}${comboHTML()}
 <button class="speaker" id="spk" aria-label="استمع إلى الكلمة">🔊</button>
 <p class="hintline">اضغط مكبر الصوت واستمع، ثم اختر الصورة</p>${replayHTML(w.en)}
 <div class="opts">${opts.map(o=>`<button class="opt" data-en="${esc(o.en)}" data-ar="${esc(o.ar)}">${degreeOfStage(stageIdx).id>=3?esc(o.en):wordPic(o)+esc(o.ar)}</button>`).join("")}</div>
 <div class="feedback" id="fb"></div>`;
 document.getElementById("spk").onclick=()=>{foxReact("think","cheer",1200);speak(w.en);};
 later(()=>speak(w.en),350);
 app.querySelectorAll(".opt").forEach(b=>b.onclick=()=>{
   const fb=document.getElementById("fb");
   if(b.dataset.en===w.en){
     b.classList.add("good");app.querySelectorAll(".opt").forEach(x=>x.disabled=true);fb.className="feedback good";
     fb.textContent=`أحسنت! ${w.ar} = ${w.en} 🎉`;speak(w.en);recordWord(w.en,true);
     doneSteps++;qIdx++;later(listenQ,1100);
   }else{
     b.classList.add("bad");b.disabled=true;mistakes++;mistakeWords.add(w.en);recordWord(w.en,false);loseHeart();
     fb.className="feedback bad";fb.textContent=`سمعتَ «${w.en}» وتعني ${w.ar} ${w.emo}، أما التي اخترتها فهي ${b.dataset.ar}. استمع مجددًا وحاول 💪`;
   }
 });
}
/* ---- Round 2: build the word ---- */
function buildQ(){
 if(qIdx>=5){round=2;nextRound();return;}
 const w=words()[qIdx];
 const letters=w.en.toUpperCase().split("");
 let tiles=shuffle(letters.map((ch,i)=>({ch,i})));
 if(tiles.map(t=>t.ch).join("")===letters.join("")&&letters.length>1)tiles=tiles.reverse();
 let pos=0;
 app.innerHTML=progressHTML(`مرحلة ${STAGES[stageIdx].name} · الكلمة ${qIdx+1} من 5`)+
 buddyHTML("هيا نرتّب الحروف معًا! 🦊","think")+`
 <div class="roundtag">🔤 الجولة 2: رتّب الحروف لتكوين الكلمة</div>${heartsHTML()}${comboHTML()}
 <div class="bigemo">${wordPic(w,"wordimg big")}</div>
 <div class="arword">${degreeOfStage(stageIdx).id>=5?"🎧 استمع وابنِ الكلمة":esc(w.ar)} <button class="opt" id="spk" style="padding:4px 12px;font-size:18px" aria-label="استمع إلى النطق">🔊</button></div>
 <div class="slots">${letters.map(()=>`<div class="slot"></div>`).join("")}</div>
 <div class="tiles">${tiles.map((t,i)=>`<button class="tile" data-ch="${t.ch}" data-i="${i}">${t.ch}</button>`).join("")}</div>
 <div class="feedback" id="fb"></div>`;
 document.getElementById("spk").onclick=()=>speak(w.en);
 const slots=app.querySelectorAll(".slot");
 app.querySelectorAll(".tile").forEach(b=>b.onclick=()=>{
   const fb=document.getElementById("fb");
   if(b.dataset.ch===letters[pos]){
     slots[pos].textContent=b.dataset.ch;slots[pos].classList.add("filled");
     b.classList.add("used");b.disabled=true;pos++;
     if(pos===letters.length){
       app.querySelectorAll(".tile").forEach(x=>x.disabled=true);
       fb.className="feedback good";fb.textContent=`رائع! ${w.en} 🎉`;speak(w.en);recordWord(w.en,true);
       doneSteps++;qIdx++;later(buildQ,1100);
     }
   }else{
     b.classList.add("bad");mistakes++;mistakeWords.add(w.en);recordWord(w.en,false);loseHeart();
     fb.className="feedback bad";fb.textContent=`الحرف رقم ${pos+1} في كلمة ${w.ar} ليس «${b.dataset.ch}». اسمع النطق وحاول مجددًا 💪`;
     later(()=>b.classList.remove("bad"),400);
   }
 });
}
/* ---- Round 3: connect with a line ---- */
function memoryRound(){
 const ws=words();
 const arList=shuffle(ws.map((w,i)=>({w,i})));
 const enList=shuffle(ws.map((w,i)=>({w,i})));
 let selected=null,matched=0;
 app.innerHTML=progressHTML(`مرحلة ${STAGES[stageIdx].name} · صِل 5 أزواج`)+
 buddyHTML("ابحث عن الكلمة المطابقة! 🦊","think")+`
 <div class="roundtag">🔗 الجولة 3: صِل الكلمة العربية بالإنجليزية بسهم</div>${heartsHTML()}${comboHTML()}
 <p class="hintline">اسحب من كلمة إلى معناها، أو اضغط الكلمة ثم اضغط معناها 👆</p>
 <div class="connect-wrap" id="cwrap">
  <svg class="connect-svg" id="csvg"></svg>
  <div class="connect-col">${arList.map(({w,i})=>`<button class="citem ar" data-pair="${i}" data-kind="ar">${wordPic(w,"wordimg chip")} ${esc(w.ar)}</button>`).join("")}</div>
  <div class="connect-col">${enList.map(({w,i})=>`<button class="citem en" data-pair="${i}" data-kind="en" dir="ltr">${esc(w.en)}</button>`).join("")}</div>
 </div>
 <div class="feedback" id="fb"></div>`;
 const wrap=document.getElementById("cwrap"),svg=document.getElementById("csvg");
 function center(el){const r=el.getBoundingClientRect(),wr=wrap.getBoundingClientRect();
  return {x:r.left-wr.left+r.width/2,y:r.top-wr.top+r.height/2};}
 function drawLine(a,b,color,dash){
  const p1=center(a),p2=center(b);
  const line=document.createElementNS("http://www.w3.org/2000/svg","line");
  line.setAttribute("x1",p1.x);line.setAttribute("y1",p1.y);
  line.setAttribute("x2",p2.x);line.setAttribute("y2",p2.y);
  line.setAttribute("stroke",color);line.setAttribute("stroke-width","5");
  line.setAttribute("stroke-linecap","round");
  if(dash)line.setAttribute("stroke-dasharray","8 7");
  svg.appendChild(line);return line;
 }
 let tempLine=null,dragFrom=null;
 function tryConnect(a,b){
  if(!a||!b||a===b||a.dataset.kind===b.dataset.kind)return;
  const fb=document.getElementById("fb");
  if(a.dataset.pair===b.dataset.pair){
   drawLine(a,b,"#58cc02");
   [a,b].forEach(el=>{el.classList.add("done");el.disabled=true;el.classList.remove("sel");});
   const w=ws[+a.dataset.pair];
   speak(w.en);recordWord(w.en,true);matched++;doneSteps++;
   fb.className="feedback good";fb.textContent=`أحسنت! ${w.ar} = ${w.en} 🎉 (${matched} من 5)`;
   if(matched===5){round=3;later(nextRound,1100);}
  }else{
   const line=drawLine(a,b,"#ff4b4b",true);
   [a,b].forEach(el=>el.classList.add("bad"));
   mistakes++;mistakeWords.add(ws[+a.dataset.pair].en);mistakeWords.add(ws[+b.dataset.pair].en);
   recordWord(ws[+a.dataset.pair].en,false);loseHeart();
   fb.className="feedback bad";fb.textContent="ليس هذا المعنى الصحيح، حاول مجددًا 💪";
   later(()=>{line.remove();[a,b].forEach(el=>el.classList.remove("bad","sel"));},800);
  }
  selected=null;
 }
 wrap.querySelectorAll(".citem").forEach(el=>{
  el.addEventListener("pointerdown",e=>{
   if(el.disabled)return;
   dragFrom=el;
   if(tempLine)tempLine.remove();
   tempLine=drawLine(el,el,"#1cb0f6",true);
  });
  el.addEventListener("click",()=>{
   if(el.disabled)return;
   if(el.dataset.kind==="en")speak(ws[+el.dataset.pair].en);
   if(!selected){selected=el;el.classList.add("sel");return;}
   if(selected===el){selected=null;el.classList.remove("sel");return;}
   const a=selected;selected=null;a.classList.remove("sel");
   tryConnect(a,el);
  });
 });
 wrap.addEventListener("pointermove",e=>{
  if(!dragFrom||!tempLine)return;
  const wr=wrap.getBoundingClientRect();
  tempLine.setAttribute("x2",e.clientX-wr.left);
  tempLine.setAttribute("y2",e.clientY-wr.top);
 });
 wrap.addEventListener("pointerup",e=>{
  if(tempLine){tempLine.remove();tempLine=null;}
  if(!dragFrom)return;
  const target=document.elementFromPoint(e.clientX,e.clientY);
  const item=target&&target.closest?target.closest(".citem"):null;
  const from=dragFrom;dragFrom=null;
  if(item&&item!==from&&!item.disabled){
   if(selected)selected.classList.remove("sel");selected=null;
   tryConnect(from,item);
  }
 });
}


/* ---- Phase 3.1: sentence building round ---- */
let sentRoundIdx=0;
function sentenceFramesForWord(w,stageIndex){
 const word=w.en.toLowerCase();
 if(stageIndex===10)return [
  {ar:`أستطيع أن ${w.ar}`,en:["I","can",word]},
  {ar:`أحب أن ${w.ar}`,en:["I","like","to",word]},
  {ar:`أريد أن ${w.ar}`,en:["I","want","to",word]}
 ];
 if(stageIndex===11||stageIndex===16)return [
  {ar:`أنا ${w.ar}`,en:["I","am",word]},
  {ar:`أشعر أنني ${w.ar}`,en:["I","feel",word]},
  {ar:`إنه ${w.ar}`,en:["It","is",word]}
 ];
 if(stageIndex===2){
  const colorAr=`ال${w.ar}`;
  return [
   {ar:`لوني المفضل هو ${colorAr}`,en:["My","favorite","color","is",word]},
   {ar:`أنا أحب ${colorAr}`,en:["I","like",word]},
   {ar:`هذا اللون هو ${colorAr}`,en:["This","color","is",word]}
  ];
 }
 return [
  {ar:`أحب ${w.ar}`,en:["I","like","the",word]},
  {ar:`أعرف ${w.ar}`,en:["I","know","the",word]},
  {ar:`أحتاج إلى ${w.ar}`,en:["I","need","the",word]}
 ];
}
function sentenceRoundQ(){
 if(sentRoundIdx>=2){round=4;nextRound();return;}
 const ws=words();
 const w=ws[(stageIdx+sentRoundIdx*2)%ws.length];
 const templates=sentenceFramesForWord(w,stageIdx);
 const tpl=templates[sentRoundIdx%templates.length];
 const distractors=shuffle(["happy","big","now","very"].filter(d=>!tpl.en.includes(d))).slice(0,2);
 const tiles=shuffle([...tpl.en,...distractors]);
 let chosen=[];
 app.innerHTML=progressHTML(`مرحلة ${STAGES[stageIdx].name} · جملة ${sentRoundIdx+1} من 2`)+`
 <div class="roundtag">🧩 الجولة 4: رتّب الكلمات لتكوين الجملة</div>${heartsHTML()}${comboHTML()}
 ${buddyHTML(`ترجم إلى الإنجليزية: <b>${esc(tpl.ar)}</b>`,"think")}
 <div class="sent-slots" id="slots" dir="ltr">${tpl.en.map(()=>`<span class="sent-slot"></span>`).join("")}</div>
 <div class="sent-tiles" dir="ltr">${tiles.map((t,i)=>`<button class="stile" data-t="${esc(t)}" data-i="${i}">${esc(t)}</button>`).join("")}</div>
 <button class="btn ghost" id="sentUndo">تراجع ↩️</button>
 <div class="feedback" id="fb"></div>`;
 const slotsEl=document.getElementById("slots");
 function renderSlots(){
  slotsEl.innerHTML=tpl.en.map((_,i)=>`<span class="sent-slot ${chosen[i]?"filled":""}">${chosen[i]?esc(chosen[i].t):""}</span>`).join("");
 }
 app.querySelectorAll(".stile").forEach(b=>b.onclick=()=>{
  if(b.disabled||chosen.length>=tpl.en.length)return;
  b.disabled=true;chosen.push({t:b.dataset.t,btn:b});renderSlots();
  if(chosen.length<tpl.en.length)return;
  const fb=document.getElementById("fb");
  const ok=chosen.map(c=>c.t).join(" ")===tpl.en.join(" ");
  if(ok){
   fb.className="feedback good";fb.textContent=`جملة صحيحة! ${tpl.en.join(" ")} 🎉`;
   speak(tpl.en.join(" "));recordWord(w.en,true);doneSteps++;
   sentRoundIdx++;later(sentenceRoundQ,1400);
  }else{
   fb.className="feedback bad";fb.textContent="الترتيب غير صحيح، حاول مجددًا 💪";
   mistakes++;mistakeWords.add(w.en);recordWord(w.en,false);loseHeart();
   later(()=>{chosen.forEach(c=>c.btn.disabled=false);chosen=[];renderSlots();},900);
  }
 });
 document.getElementById("sentUndo").onclick=()=>{
  const last=chosen.pop();if(last){last.btn.disabled=false;renderSlots();}
 };
}

/* ---- Review mistakes ---- */
function reviewQ(){
 inReview=true;
 if(!reviewQueue.length){winStage();return;}
 const en=reviewQueue[0];
 const w=words().find(x=>x.en===en)||STAGES.flatMap(s=>s.words).find(x=>x.en===en);
 const opts=shuffle([w,...shuffle(words().filter(x=>x!==w)).slice(0,2)]);
 app.innerHTML=progressHTML(`مراجعة · بقي ${reviewQueue.length} ${reviewQueue.length===1?"كلمة":"كلمات"}`)+
 helperBuddyHTML("owl",`لا بأس بالخطأ! 🦉 لنرسّخ هذه الكلمة معًا: <b>${esc(w.en)}</b> تعني <b>${esc(w.ar)}</b> ${w.emo}`)+`
 <div class="roundtag">📚 مراجعة: ما معنى ${esc(w.en)}؟</div>
 <button class="speaker" id="spk" aria-label="استمع إلى النطق مرة أخرى">🔊</button>
 <p class="hintline">اضغط لإعادة الاستماع إلى النطق</p>${replayHTML(w.en)}
 <div class="opts" style="grid-template-columns:1fr 1fr 1fr">${opts.map(o=>`<button class="opt" data-en="${esc(o.en)}">${wordPic(o)}${esc(o.ar)}</button>`).join("")}</div>
 <div class="feedback" id="fb"></div>`;
 document.getElementById("spk").onclick=()=>speak(w.en);
 later(()=>speak(w.en),300);
 app.querySelectorAll(".opt").forEach(b=>b.onclick=()=>{
   const fb=document.getElementById("fb");
   if(b.dataset.en===w.en){
     b.classList.add("good");app.querySelectorAll(".opt").forEach(x=>x.disabled=true);fb.className="feedback good";
     fb.textContent=`أحسنت! ${w.en} = ${w.ar} 🎉`;speak(w.en);recordWord(w.en,true);
     reviewQueue.shift();later(reviewQ,1100);
   }else{
     b.classList.add("bad");b.disabled=true;recordWord(w.en,false);
     fb.className="feedback bad";fb.textContent=`تذكّر: ${w.en} تعني ${w.ar} ${w.emo} — حاول مجددًا`;
   }
 });
}
/* ---- Mixed test challenge ---- */
let mixedQs=[],mixedIdx=0,mixedWrong=[],testTitle='🏆 اختبار مختلط',testPool=null,testOnEnd=null;
function completedWords(){
 const idx=Object.keys(save.stars).map(Number);
 const pool=(idx.length?idx:[0]).flatMap(i=>STAGES[i].words);
 return pool;
}
function smartPool(){
 const pool=completedWords();
 const weighted=[];
 pool.forEach(w=>{const n=1+Math.min(3,Math.max(0,weakness(w.en)));for(let i=0;i<n;i++)weighted.push(w);});
 return weighted;
}
function startMixed(){startTest(smartPool(),"🏆 اختبار مختلط 🧠",null);}
function startTest(pool,title,onEnd,exactQs){
 stopPronunciationRecognition();screenGen++;inReview=true;
 testTitle=title;testOnEnd=onEnd;
 // options pool is always unique; question selection is weighted but without repeats
 const uniq=[...new Map(pool.map(w=>[w.en,w])).values()];
 testPool=uniq;
 if(exactQs){mixedQs=shuffle(exactQs);}
 else{
  const weights=new Map();
  pool.forEach(w=>weights.set(w.en,(weights.get(w.en)||0)+1));
  const bag=uniq.slice();mixedQs=[];
  while(bag.length&&mixedQs.length<10){
   const total=bag.reduce((a,w)=>a+(weights.get(w.en)||1),0);
   let r=Math.random()*total,idx=0;
   while(idx<bag.length-1&&(r-=(weights.get(bag[idx].en)||1))>0)idx++;
   mixedQs.push(bag.splice(idx,1)[0]);
  }
  // fewer than 10 unique words: top up in a second shuffled pass, never adjacent repeats
  while(mixedQs.length<10){
   const pass=shuffle(uniq);
   if(pass.length>1&&pass[0].en===mixedQs[mixedQs.length-1].en)pass.push(pass.shift());
   mixedQs.push(...pass);
  }
  mixedQs=mixedQs.slice(0,10);
 }
 mixedIdx=0;mixedWrong=[];mixedQ();
}
function mixedQ(){
 if(mixedIdx>=mixedQs.length){mixedEnd();return;}
 const w=mixedQs[mixedIdx];
 const pool=(testPool||completedWords()).filter(x=>x.en!==w.en);
 const opts=shuffle([w,...shuffle(pool).slice(0,3)]);
 app.innerHTML=`<div class="topbar"><span>${testTitle} · السؤال ${mixedIdx+1} من ${mixedQs.length}</span><span>دون إظهار الإجابة 🤫</span><button class="exit-round" id="exitRound" type="button">الخريطة</button></div>
 <div class="bar"><i style="width:${Math.round(mixedIdx/mixedQs.length*100)}%"></i></div>`+
 buddyHTML(`ركّز يا بطل! 🦊 لن أخبرك إن كانت إجابتك صحيحة حتى نهاية الاختبار.`)+`
 <div class="roundtag">🔊 استمع واختر الصورة الصحيحة</div>
 <button class="speaker" id="spk" aria-label="استمع إلى الكلمة مرة أخرى">🔊</button>
 <p class="hintline">اضغط لإعادة الاستماع</p>${replayHTML(w.en)}
 <div class="opts">${opts.map(o=>`<button class="opt" data-en="${esc(o.en)}">${wordPic(o)}${esc(o.ar)}</button>`).join("")}</div>`;
 document.getElementById("spk").onclick=()=>speak(w.en);
 later(()=>speak(w.en),300);
 let answered=false;
 app.querySelectorAll(".opt").forEach(b=>b.onclick=()=>{
   if(answered)return;answered=true;
   app.querySelectorAll(".opt").forEach(x=>x.disabled=true);
   recordWord(w.en,b.dataset.en===w.en);if(b.dataset.en!==w.en)mixedWrong.push(w);
   mixedIdx++;mixedQ();
 });
}
function mixedEnd(){
 const score=mixedQs.length-mixedWrong.length;
 if(testTitle.includes("اختبار")&&testTitle.includes("مستوى")&&!testTitle.includes("تحديد")){
   const passed=score>=8;
   completeActivity(passed?40:10,'tierTest');
 }else if(testTitle.includes("اليومي"))completeActivity(15,"daily");
 else if(testTitle.includes("تحديد"))completeActivity(10,"placement");
 else if(testTitle.includes("تقوية"))completeActivity(10,"strengthen");
 else completeActivity(10,'mixed');
 const extra=testOnEnd?testOnEnd(score,mixedQs.length):"";
 if(score===mixedQs.length)confetti();
 app.innerHTML=`<div class="win"><div class="trophy">${score===mixedQs.length?"🏆":score>=mixedQs.length*0.7?"🌟":"💪"}</div>
 <div class="roundtag">نتيجتك في ${testTitle}: ${score} من ${mixedQs.length}</div>
 ${extra}
 ${mixedWrong.length?`<p>راجع هذه الكلمات:</p><div class="wordslearned">${mixedWrong.map(w=>`<span>${wordPic(w,"wordimg chip")} ${esc(w.ar)} = ${esc(w.en)}</span>`).join("")}</div>`
   :`<p>علامة كاملة! أنت تحفظ كلماتك جيدًا 🎉</p>`}
 <button class="btn" id="again">اختبار جديد 🏆</button>
 <button class="btn ghost" id="home">عودة إلى الخريطة 🗺️</button></div>`;
 document.getElementById("again").onclick=()=>startTest(testPool,testTitle,testOnEnd);
 document.getElementById("home").onclick=showHome;
}


/* ---- Word notebook ---- */
function showNotebook(){
 setActiveNav("navBook");
 document.body.classList.remove("home-screen");
 stopPronunciationRecognition();screenGen++;inReview=false;inStage=false;document.body.classList.remove('in-stage');
 const learnedStages=STAGES.map((st,i)=>({st,i})).filter(({i})=>(save.stars[i]||0)>0);
 const total=learnedStages.length*5;
 let body="";
 if(!learnedStages.length){
  body=buddyHTML("دفترك فارغ بعد 🦊 أنهِ أول مرحلة وستُحفظ كلماتها هنا مع معناها ونطقها.");
 }else{
  body=buddyHTML(`هذا دفترك 📒 فيه <b>${total} كلمة</b>. الكلمات بإطار أحمر تحتاج مراجعة أكثر — ستعود إليك في الاختبارات حتى تتقنها 🧠`);
  learnedStages.forEach(({st,i})=>{
   body+=`<div class="nb-stage">${st.emo} ${esc(st.name)}</div>`;
   st.words.forEach(w=>{
    const weak=weakness(w.en)>0;
    body+=`<div class="nb-row ${weak?"weak":""}">${wordPic(w,"wordimg nb")}
     <span class="w">${esc(w.en)} = ${esc(w.ar)}${weak?` <span class="weak-tag">تحتاج مراجعة</span>`:""}<small>${esc(st.name)} · ${srsLabel(w.en)}</small></span>
     <button data-speak="${esc(w.en)}" data-rate="0.6" aria-label="نطق بطيء">🐢</button>
     <button data-speak="${esc(w.en)}" data-rate="1" aria-label="نطق طبيعي">🔊</button></div>`;
   });
  });
 }
 app.innerHTML=`<div class="roundtag">📒 دفتر الكلمات</div>${body}
 <button class="btn ghost" id="home">عودة إلى الخريطة 🗺️</button>`;
 document.getElementById("home").onclick=showHome;
}


/* ---- Phase 2: listen & write, sentences, daily, achievements ---- */
function dailyLabel(){
 const today=todayStr();
 if(save.daily&&save.daily.date===today)return `أنجزته اليوم: ${save.daily.score}/5 · سلسلة ${save.daily.streak||1} 🔥`;
 return "5 أسئلة جديدة كل يوم";
}
function startDaily(){
 const today=todayStr();
 if(save.daily&&save.daily.date===today){
   stopPronunciationRecognition();screenGen++;
   app.innerHTML=buddyHTML(`أنجزت تحدي اليوم بنتيجة <b>${save.daily.score} من 5</b> 🔥 سلسلتك: ${save.daily.streak||1} يوم. عد غدًا لتحدٍّ جديد! 🦊`)+
   
`<button class="btn ghost" id="home">عودة إلى الخريطة 🗺️</button>`;
   document.getElementById("home").onclick=showHome;return;
 }
 const pool=smartPool();
 startTest(pool,"📅 التحدي اليومي",(score)=>{
   const y=new Date(Date.now()-864e5).toLocaleDateString("en-CA");
   const streak=save.daily&&save.daily.date===y?(save.daily.streak||1)+1:1;
   save.daily={date:today,score,streak};persist();
   return `<p>🔥 سلسلة التحدي اليومي: <b>${streak} ${streak===1?"يوم":"أيام"}</b> — عد غدًا للحفاظ عليها!</p>`;
 },shuffle(completedWords()).sort((a,b)=>weakness(b.en)-weakness(a.en)).slice(0,5));
}
let lwQs=[],lwIdx=0,lwScore=0;
function startListenWrite(){
 stopPronunciationRecognition();screenGen++;inReview=false;
 lwQs=shuffle(completedWords()).sort((a,b)=>weakness(b.en)-weakness(a.en)).slice(0,5);
 lwIdx=0;lwScore=0;lwQ();
}
function lwQ(){
 if(lwIdx>=lwQs.length){
   if(lwScore===lwQs.length)confetti();
   completeActivity(10,'write');
   app.innerHTML=`<div class="win"><div class="trophy">${lwScore===lwQs.length?"🏆":"✍️"}</div>
   <div class="roundtag">نتيجتك في اسمع واكتب: ${lwScore} من ${lwQs.length}</div>
   <button class="btn" id="again">العب مجددًا ✍️</button>
   <button class="btn ghost" id="home">عودة إلى الخريطة 🗺️</button></div>`;
   document.getElementById("again").onclick=startListenWrite;
   document.getElementById("home").onclick=showHome;return;
 }
 const w=lwQs[lwIdx];
 app.innerHTML=`<div class="topbar"><span>✍️ اسمع واكتب · ${lwIdx+1} من ${lwQs.length}</span><button class="exit-round" id="exitRound" type="button">الخريطة</button></div>
 ${buddyHTML("ركّز في الاستماع واكتب الكلمة! 🦊","think")}
 <div class="bar"><i style="width:${Math.round(lwIdx/lwQs.length*100)}%"></i></div>
 <div class="roundtag">اسمع الكلمة واكتبها بالإنجليزية</div>
 <div class="bigemo">${wordPic(w,"wordimg big")}</div><div class="arword">${esc(w.ar)}</div>
 <button class="speaker" id="spk" aria-label="استمع إلى الكلمة">🔊</button>
 ${replayHTML(w.en)}
 <input class="typein" id="answer" placeholder="Type the word..." autocomplete="off" autocapitalize="off" spellcheck="false">
 <button class="btn" id="check">تحقق ✓</button>
 <div class="feedback" id="fb"></div>`;
 document.getElementById("spk").onclick=()=>speak(w.en);
 later(()=>speak(w.en),300);
 const input=document.getElementById("answer");
 setTimeout(()=>input.focus(),350);
 let done=false;
 const check=()=>{
   if(done)return;
   const val=input.value.trim().toLowerCase();
   if(!val)return;
   done=true;
   const fb=document.getElementById("fb");
   const ok=val===w.en.toLowerCase();
   recordWord(w.en,ok);
   if(ok){lwScore++;fb.className="feedback good";fb.textContent=`صحيح! ${w.en} 🎉`;}
   else{fb.className="feedback bad";fb.textContent=`كتبتَ «${input.value.trim()}» والصحيح «${w.en}» — ${w.ar} ${w.emo}`;}
   speak(w.en);lwIdx++;later(lwQ,1600);
 };
 document.getElementById("check").onclick=check;
 input.addEventListener("keydown",e=>{if(e.key==="Enter")check();});
}
let sentQs=[],sentIdx=0,sentScore=0;
function startSentence(){
 stopPronunciationRecognition();screenGen++;inReview=false;
 sentQs=shuffle(completedWords()).slice(0,5);sentIdx=0;sentScore=0;sentQ();
}
function sentQ(){
 if(sentIdx>=sentQs.length){
   if(sentScore===sentQs.length)confetti();
   completeActivity(10,'sentence');
   app.innerHTML=`<div class="win"><div class="trophy">${sentScore===sentQs.length?"🏆":"🧩"}</div>
   <div class="roundtag">نتيجتك في أكمل الجملة: ${sentScore} من ${sentQs.length}</div>
   <button class="btn" id="again">العب مجددًا 🧩</button>
   <button class="btn ghost" id="home">عودة إلى الخريطة 🗺️</button></div>`;
   document.getElementById("again").onclick=startSentence;
   document.getElementById("home").onclick=showHome;return;
 }
 const w=sentQs[sentIdx];
 const wordStage=STAGES.findIndex(st=>st.words.some(x=>x.en===w.en));
 const tpl=sentenceFramesForWord(w,wordStage)[sentIdx%3];
 const phrase=tpl.en.join(" ");
 const opts=shuffle([w,...shuffle(completedWords().filter(x=>x.en!==w.en)).slice(0,2)]);
 app.innerHTML=`<div class="topbar"><span>🧩 أكمل الجملة · ${sentIdx+1} من ${sentQs.length}</span><button class="exit-round" id="exitRound" type="button">الخريطة</button></div>
 ${buddyHTML("أكمل الجملة واختر الكلمة المناسبة! 🦊","think")}
 <div class="bar"><i style="width:${Math.round(sentIdx/sentQs.length*100)}%"></i></div>
 <div class="bigemo">${wordPic(w,"wordimg big")}</div>
 <p class="hintline">الكلمة الناقصة تعني: <b>${esc(w.ar)}</b></p>
 <div class="sentence" dir="ltr">${esc(phrase).replace(w.en.toLowerCase(),'<span class="blank">؟</span>')}</div>
 ${replayHTML(w.en)}
 <div class="opts" style="grid-template-columns:1fr 1fr 1fr">${opts.map(o=>`<button class="opt" data-en="${esc(o.en)}" style="direction:ltr">${esc(o.en)}</button>`).join("")}</div>
 <div class="feedback" id="fb"></div>`;
 let done=false;
 app.querySelectorAll(".opt").forEach(b=>b.onclick=()=>{
   if(done)return;done=true;
   app.querySelectorAll(".opt").forEach(x=>x.disabled=true);
   const fb=document.getElementById("fb");
   const ok=b.dataset.en===w.en;
   recordWord(w.en,ok);
   b.classList.add(ok?"good":"bad");
   if(ok)sentScore++;
   fb.className="feedback "+(ok?"good":"bad");
   fb.textContent=ok?`أحسنت! ${phrase} 🎉`:`الصحيح «${w.en}» وتعني ${w.ar} ${w.emo}`;
   speak(phrase,0.85);
   sentIdx++;later(sentQ,1700);
 });
}
function achievements(){
 const learned=Object.keys(save.stars).length*5;
 const starsTotal=Object.values(save.stars).reduce((a,b)=>a+b,0);
 const worldDone=WORLDS.some(w=>STAGES.slice(w.from,w.to+1).every((_,k)=>(save.stars[w.from+k]||0)>=2));
 const tierPassed=save.tierTests&&Object.values(save.tierTests).some(v=>v>=8);
 return [
  {ic:"🌱",name:"الخطوة الأولى",desc:"أنهِ أول مرحلة",done:learned>=5},
  {ic:"📚",name:"عشرون كلمة",desc:"تعلّم 20 كلمة",done:learned>=20},
  {ic:"🎓",name:"خمسون كلمة",desc:"تعلّم 50 كلمة",done:learned>=50},
  {ic:"👑",name:"مئة كلمة",desc:"تعلّم 100 كلمة",done:learned>=100},
  {ic:"⭐",name:"جامع النجوم",desc:"اجمع 15 نجمة",done:starsTotal>=15},
  {ic:"🌟",name:"مرحلة مثالية",desc:"احصل على 3 نجوم في مرحلة",done:Object.values(save.stars).some(v=>v>=3)},
  {ic:"🗺️",name:"فاتح العوالم",desc:"أكمل عالمًا كاملًا بنجمتين لكل مرحلة",done:worldDone},
  {ic:"🏅",name:"ناجح في الاختبار",desc:"اجتز اختبار مستوى بنتيجة 8 أو أكثر",done:!!tierPassed},
  {ic:"🔥",name:"المثابر",desc:"سلسلة تحدي يومي من 3 أيام",done:!!(save.daily&&(save.daily.streak||0)>=3)}
 ];
}
function showAchievements(){
 stopPronunciationRecognition();screenGen++;inReview=false;inStage=false;document.body.classList.remove('in-stage');
 const list=achievements();
 app.innerHTML=`<div class="roundtag">🏅 إنجازاتي · ${list.filter(a=>a.done).length} من ${list.length}</div>`+
 buddyHTML("كل إنجاز خطوة في مغامرتك 🦊 واصل اللعب لفتحها كلها!","proud")+
 list.map(a=>`<div class="ach ${a.done?"":"locked"}"><span class="ic">${a.done?a.ic:"🔒"}</span>
  <span><b>${a.name}</b><small>${a.desc}</small></span></div>`).join("")+
 `<button class="btn ghost" id="home">عودة إلى الخريطة 🗺️</button>`;
 document.getElementById("home").onclick=showHome;
}


/* ---- Fox shop & speed challenge ---- */
function showShop(){
 setActiveNav("navShop");
 document.body.classList.remove("home-screen");
 stopPronunciationRecognition();screenGen++;inReview=false;inStage=false;document.body.classList.remove('in-stage');
 save.shop=save.shop||{owned:[],equipped:null};
 app.innerHTML=`<div class="roundtag">🛍️ متجر فوكس · جواهرك 💎 ${save.gems||0}</div>`+
 `<div class="shop-preview">${foxHTML("cheer")}</div>`+buddyHTML("اختر لي إكسسوارًا جديدًا! 🦊 الجواهر تُكسب من المهام اليومية والتعلّم، لا بالدفع.","happy")+
 `<div class="shopgrid">${SHOP.map(item=>{
   const owned=save.shop.owned.includes(item.id);
   const equipped=save.shop.equipped===item.id;
   return `<div class="shopitem ${equipped?"equipped":""}"><span class="ic">${item.ic}</span><b>${item.name}</b>
   ${item.consumable?`<button data-buy="${item.id}" ${(save.gems||0)>=item.price&&(save.freezes||0)<CONFIG.MAX_FREEZES?"":"disabled"}>${(save.freezes||0)>=CONFIG.MAX_FREEZES?"عندك الحد الأقصى 🧊🧊":`اشترِ بـ 💎 ${item.price} · عندك ${save.freezes||0} 🧊`}</button>`
     :equipped?`<button disabled>يلبسه فوكس الآن ✓</button>`
     :owned?`<button data-equip="${item.id}">البسه لفوكس</button>`
     :`<button data-buy="${item.id}" ${(save.gems||0)>=item.price?"":"disabled"}>اشترِ بـ 💎 ${item.price}</button>`}
   </div>`;}).join("")}</div>`+`<div class="missions"><p>🧣 <b>ألوان وشاح فوكس</b></p><div style="text-align:center">${foxHTML("cheer")}</div>${
 SCARVES.map(sc=>{const owned=sc.price===0||(save.scarfOwned||[]).includes(sc.id);
  const equipped=(save.scarf||"green")===sc.id;
  return `<button class="opt" data-scarf="${sc.id}">${equipped?"✅":owned?"🧣":"🔒"} وشاح ${sc.name}${owned?"":` — 💎 ${sc.price}`}</button>`;}).join("")
}</div>`+`
 <button class="btn ghost" id="home">عودة إلى الخريطة 🗺️</button>`;
 document.getElementById("home").onclick=showHome;
 app.querySelectorAll("[data-buy]").forEach(b=>b.onclick=()=>{
   const item=SHOP.find(x=>x.id===b.dataset.buy);
   if((save.gems||0)<item.price)return;
   save.gems-=item.price;
   if(item.consumable)save.freezes=Math.min(CONFIG.MAX_FREEZES,(save.freezes||0)+1);
   else{save.shop.owned.push(item.id);save.shop.equipped=item.id;}
   persist();confetti();showShop();
 });
 app.querySelectorAll("[data-equip]").forEach(b=>b.onclick=()=>{
   save.shop.equipped=b.dataset.equip;persist();showShop();
 });
 app.querySelectorAll("[data-scarf]").forEach(b=>b.onclick=async()=>{
  const sc=SCARVES.find(x=>x.id===b.dataset.scarf);
  save.scarfOwned=save.scarfOwned||[];
  const owned=sc.price===0||save.scarfOwned.includes(sc.id);
  if(!owned){
   if((save.gems||0)<sc.price){await showDialog("جواهرك لا تكفي بعد 💎");return;}
   if(!await showConfirm("شراء وتجهيز وشاح "+sc.name+"؟"))return;
   save.gems-=sc.price;save.scarfOwned.push(sc.id);
  }
  save.scarf=sc.id;persist();confetti();showShop();
 });

}
let speedScore=0,speedEnd=0,speedTimer=null;
function startSpeed(){
 stopPronunciationRecognition();screenGen++;inReview=false;speedScore=0;speedEnd=Date.now()+30000;
 speedQ();
}
function speedQ(){
 const left=Math.max(0,speedEnd-Date.now());
 if(left<=0){speedDone();return;}
 const pool=completedWords();
 const w=pool[Math.floor(Math.random()*pool.length)];
 const opts=shuffle([w,...shuffle(pool.filter(x=>x.en!==w.en)).slice(0,3)]);
 app.innerHTML=`<div class="topbar"><span>⚡ تحدي السرعة · النقاط: ${speedScore}</span><span>⏱️ ${Math.ceil(left/1000)} ث</span></div>
 ${buddyHTML("هيا! اختر بسرعة، أنا أشجعك! 🦊","cheer")}
 <div class="timerbar"><i style="width:${Math.round(left/300)}%"></i></div>
 <div class="roundtag">🔊 استمع واختر بسرعة!</div>
 <button class="speaker" id="spk" aria-label="استمع إلى الكلمة">🔊</button>
 <div class="opts">${opts.map(o=>`<button class="opt" data-en="${esc(o.en)}">${wordPic(o)}${esc(o.ar)}</button>`).join("")}</div>`;
 document.getElementById("spk").onclick=()=>speak(w.en,0.9);
 speak(w.en,0.9);
 let done=false;
 app.querySelectorAll(".opt").forEach(b=>b.onclick=()=>{
   if(done)return;done=true;
   const ok=b.dataset.en===w.en;
   recordWord(w.en,ok);
   if(ok)speedScore++;
   b.classList.add(ok?"good":"bad");
   later(speedQ,280);
 });
 clearTimeout(speedTimer);
 speedTimer=setTimeout(()=>{if(Date.now()>=speedEnd)speedDone();},left+50);
}
function speedDone(){
 clearTimeout(speedTimer);stopPronunciationRecognition();screenGen++;
 completeActivity(Math.min(speedScore,10),'speed');
 if(speedScore>=10)confetti();
 app.innerHTML=`<div class="win"><div class="trophy">${speedScore>=10?"⚡":"💪"}</div>
 <div class="roundtag">انتهى الوقت! أجبت عن ${speedScore} ${speedScore===1?"كلمة":"كلمات"} صحيحة</div>
 ${helperBuddyHTML("rabbit",speedScore>=10?"سرعة مذهلة يا بطل! 🐰⚡":"محاولة جميلة! تدرّب وستصبح أسرع 🐰")}<p>حصلت على نقاط خبرة حسب أدائك اليوم ✨</p>
 <button class="btn" id="again">تحدٍّ جديد ⚡</button>
 <button class="btn ghost" id="home">عودة إلى الخريطة 🗺️</button></div>`;
 document.getElementById("again").onclick=startSpeed;
 document.getElementById("home").onclick=showHome;
}


/* ---- Training hub ---- */

/* ---- Phase 3.2: pronunciation practice ---- */
function editDist(a,b){
 const dp=Array.from({length:a.length+1},(_,i)=>[i,...Array(b.length).fill(0)]);
 for(let j=0;j<=b.length;j++)dp[0][j]=j;
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)
  dp[i][j]=Math.min(dp[i-1][j]+1,dp[i][j-1]+1,dp[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
 return dp[a.length][b.length];
}
let pronQs=[],pronIdx=0,pronScore=0;
function startPronounce(){
 stopPronunciationRecognition();screenGen++;inReview=false;
 const pool=completedWords();
 pronQs=shuffle(pool).slice(0,5);pronIdx=0;pronScore=0;
 pronQ();
}
function pronQ(){
 stopPronunciationRecognition();
 if(pronIdx>=pronQs.length){
  completeActivity(10,'pronounce');
  app.innerHTML=`<div class="roundtag">🎤 انتهى تدريب النطق</div>
  ${helperBuddyHTML("robot",`نطقت ${pronScore} من ${pronQs.length} كلمات صحيحة 🤖`)}
  <button class="btn" id="again">تدريب جديد 🎤</button>
  <button class="btn ghost" id="home">عودة إلى الخريطة 🗺️</button>`;
  document.getElementById("again").onclick=startPronounce;
  document.getElementById("home").onclick=showHome;
  return;
 }
 const w=pronQs[pronIdx];
 app.innerHTML=`<div class="roundtag">🎤 انطق الكلمة (${pronIdx+1} من ${pronQs.length})</div>
 ${helperBuddyHTML("robot","استمع إلى الكلمة ثم انطقها بوضوح! 🤖")}
 <div class="bigemo">${wordPic(w,"wordimg big")}</div>
 <div class="arword">${esc(w.ar)}</div>
 <p class="hintline">اضغط الميكروفون وقل الكلمة بالإنجليزية. الصوت يعالجه متصفحك فقط.</p>
 <button class="speaker" id="mic" aria-label="ابدأ النطق">🎤 ابدأ النطق</button>
 <div class="feedback" id="fb"></div>
 <button class="btn ghost" id="skip">تخطَّ دون خصم ⏭️</button>
 <button class="btn ghost" id="home">عودة إلى الخريطة 🗺️</button>`;
 const mic=document.getElementById("mic");
 const fb=document.getElementById("fb");
 document.getElementById("home").onclick=showHome;
 document.getElementById("skip").onclick=()=>{
  stopPronunciationRecognition();screenGen++;pronIdx++;pronQ();
 };
 mic.onclick=()=>{
  if(activePronunciationRecognition)return;
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){fb.className="feedback bad";fb.textContent="النطق غير مدعوم على هذا المتصفح.";return;}
  const rec=new SR();
  const generation=screenGen;
  let gotResult=false,advanceScheduled=false;
  rec.lang="en-US";rec.interimResults=false;rec.maxAlternatives=3;
  activePronunciationRecognition=rec;
  mic.disabled=true;mic.textContent="🎧 أستمع إليك…";
  fb.className="feedback";fb.textContent="تكلّم الآن بوضوح.";
  rec.onresult=e=>{
   if(generation!==screenGen||document.getElementById("mic")!==mic||gotResult)return;
   gotResult=true;
   if(activePronunciationRecognition===rec)activePronunciationRecognition=null;
   try{rec.stop();}catch(e){}
   const said=[...e.results[0]].map(r=>r.transcript.toLowerCase().replace(/[^a-z ]/g," ").replace(/\s+/g," ").trim());
   const target=w.en.toLowerCase();
   const ok=said.some(t=>t===target||(target.length>4&&editDist(t,target)<=1));
   if(ok){
    pronScore++;recordWord(w.en,true);
    fb.className="feedback good";fb.textContent=`نطق صحيح! ${w.en} 🎉`;
    mic.disabled=true;mic.textContent="✓ أحسنت";
    advanceScheduled=true;
    later(()=>{pronIdx++;pronQ();},1300);
   }else{
    fb.className="feedback bad";
    fb.textContent=`سمعت «${said[0]||""}» والكلمة هي ${w.en}. استمع إليها وحاول مجددًا.`;
    mic.disabled=false;mic.textContent="🎤 أعد المحاولة";
    speak(w.en);
   }
  };
  rec.onerror=e=>{
   if(gotResult||generation!==screenGen||document.getElementById("mic")!==mic)return;
   if(activePronunciationRecognition===rec)activePronunciationRecognition=null;
   mic.disabled=false;mic.textContent="🎤 أعد المحاولة";
   fb.className="feedback bad";
   fb.textContent=e.error==="not-allowed"?"لم يُسمح باستخدام الميكروفون. فعّل الإذن من إعدادات المتصفح.":"لم أتمكن من السماع. حاول مجددًا.";
  };
  rec.onend=()=>{
   if(activePronunciationRecognition===rec)activePronunciationRecognition=null;
   if(generation===screenGen&&document.getElementById("mic")===mic&&!gotResult){
    mic.disabled=false;mic.textContent="🎤 أعد المحاولة";
    if(!fb.textContent||fb.textContent.includes("تكلّم الآن")){
     fb.className="feedback bad";fb.textContent="لم ألتقط الكلمة. اضغط وحاول مجددًا.";
    }
   }
  };
  try{rec.start();}
  catch(e){
   if(activePronunciationRecognition===rec)activePronunciationRecognition=null;
   mic.disabled=false;mic.textContent="🎤 أعد المحاولة";
   fb.className="feedback bad";fb.textContent="تعذر تشغيل الميكروفون. حاول مرة أخرى.";
  }
 };
}


/* EDU_CREATIVE_V124: TPR, odd-one-out, story cloze, shadowing */
let eduKind="",eduQueue=[],eduIdx=0,eduRight=0;
function startEduGame(kind){stopPronunciationRecognition();screenGen++;inReview=true;inStage=false;eduKind=kind;
 const due=srsDueWords();const rest=shuffle(completedWords()).filter(w=>!due.includes(w));
 eduQueue=[...due,...rest].slice(0,5);eduIdx=0;eduRight=0;eduQ();}
function eduEnd(){confetti();completeActivity(10,'edu-'+eduKind);
 app.innerHTML=helperBuddyHTML(EDU_HELPER[eduKind],`أنهيت ${EDU_TITLES[eduKind]} 🎉 أجبت ${eduRight} من ${eduQueue.length} · +10 XP. كل كلمة دخلت جدول مراجعتك المتباعدة 🧠`)++
 `<button class="btn" id="again">العب مجددًا</button><button class="btn ghost" id="home">عودة إلى الخريطة 🗺️</button>`;
 document.getElementById("home").onclick=showHome;
 document.getElementById("again").onclick=()=>startEduGame(eduKind);}
function eduAnswer(w,ok,fb){recordWord(w.en,ok);if(ok)eduRight++;
 fb.className="feedback "+(ok?"good":"bad");
 fb.textContent=ok?`أحسنت! ${w.en} = ${w.ar} 🎉`:`تذكّر: ${w.en} تعني ${w.ar} ${w.emo} — ستعود في مراجعتك`;
 speak(w.en);eduIdx++;later(eduQ,1400);}
function eduQ(){if(eduIdx>=eduQueue.length){eduEnd();return;}
 const w=eduQueue[eduIdx];
 const stageIdx=STAGES.findIndex(st=>st.words.some(x=>x.en===w.en));
 const pool=STAGES.flatMap(x=>x.words).filter(x=>x.en!==w.en);
 let prompt="",opts=[],speakText="";
 if(eduKind==="tpr"){const cmds=[`Touch the ${w.en}!`,`Point to the ${w.en}!`,`Find the ${w.en}!`];
  speakText=cmds[eduIdx%3];prompt=`🏃 نفّذ الأمر: <b>${esc(speakText)}</b>`;
  opts=shuffle([w,...shuffle(pool).slice(0,3)]);}
 else if(eduKind==="odd"){const same=shuffle(STAGES[stageIdx].words.filter(x=>x.en!==w.en)).slice(0,3);
  prompt=`🧩 ثلاث كلمات من «${esc(STAGES[stageIdx].name)}» وواحدة مختلفة. اضغط المختلفة!`;
  opts=shuffle([w,...same]);}
 else if(eduKind==="cloze"){const fr=sentenceFramesForWord(w,stageIdx)[eduIdx%3];
  const sent=fr.en.map(t=>t.toLowerCase()===w.en.toLowerCase()?"_____":t).join(" ");
  prompt=`📖 أكمل الجملة: <b dir="ltr">${esc(sent)}</b><br><small>${esc(fr.ar)}</small>`;
  opts=shuffle([w,...shuffle(pool).slice(0,3)]);}
 else{speakText=w.en;prompt=`🗣️ اسمع روبو وكرّر بصوتك: <b>${esc(w.en)}</b> = ${esc(w.ar)}`;
  opts=shuffle([w,...shuffle(pool).slice(0,3)]);}
 app.innerHTML=`<div class="topbar"><span>${EDU_TITLES[eduKind]}</span><span>${eduIdx+1} من ${eduQueue.length}</span></div>`+
  helperBuddyHTML(EDU_HELPER[eduKind],EDU_HELPER_MSG[eduKind])+
  `<div class="roundtag">${prompt}</div>`+
  (speakText?`<button class="speaker" id="spk">🔊</button>`:"")+
  `<div class="opts">${opts.map(o=>`<button class="opt" data-en="${esc(o.en)}">${eduKind==="cloze"?esc(o.en):wordPic(o)+esc(o.ar)}</button>`).join("")}</div>
   <div class="feedback" id="fb"></div>
   <button class="btn ghost" id="home">عودة إلى الخريطة 🗺️</button>`;
 document.getElementById("home").onclick=showHome;
 const spk=document.getElementById("spk");
 if(spk){spk.onclick=()=>speak(speakText);later(()=>speak(speakText),300);}
 app.querySelectorAll(".opt").forEach(b=>b.onclick=()=>{
  app.querySelectorAll(".opt").forEach(x=>x.disabled=true);
  const ok=b.dataset.en===w.en;b.classList.add(ok?"good":"bad");
  eduAnswer(w,ok,document.getElementById("fb"));});}

/* IELTS_TRACK_V127: original practice content, estimated band only (not official) */
let ieltsRun=null,ieltsTimer=null,ieltsRecorder=null,ieltsChunks=[];
function ieltsState(){
 if(!save.ielts||typeof save.ielts!=="object"||Array.isArray(save.ielts))save.ielts={};
 const s=save.ielts;
 if(!(s.target>=5&&s.target<=7.5))s.target=6.5;
 if(typeof s.date!=="string")s.date="";
 if(!s.results||typeof s.results!=="object")s.results={};
 if(!Array.isArray(s.history))s.history=[];
 return s;
}
function ieltsBandFromPct(p){return p<25?4:p<40?4.5:p<55?5:p<65?5.5:p<75?6:p<85?6.5:p<93?7:7.5;}
function ieltsReadiness(){
 const s=ieltsState(),d=currentDegree();
 const base={1:3.5,2:4,3:4.5,4:5,5:5.5,6:6}[d.id]||4;
 const words=STAGES.flatMap(x=>x.words);
 const mastery=words.reduce((a,w)=>a+((srsState(w.en)||{}).mastery||0),0)/(words.length*5);
 let est=base+mastery*0.5;
 const bands=Object.values(s.results).map(r=>Number(r.band)).filter(Number.isFinite);
 if(bands.length)est=(est+bands.reduce((a,b)=>a+b,0)/bands.length)/2;
 est=Math.max(3,Math.min(7.5,Math.round(est*2)/2));
 return {band:est,low:Math.max(0,est-0.5),high:Math.min(9,est+0.5),degree:d};
}
function ieltsDaysLeft(){const s=ieltsState();if(!s.date)return null;
 const diff=Math.ceil((new Date(s.date+"T00:00:00")-new Date(todayStr()+"T00:00:00"))/86400000);
 return Number.isFinite(diff)?diff:null;}
function ieltsHubHTML(){
 const s=ieltsState(),r=ieltsReadiness(),days=ieltsDaysLeft();
 const done=Object.keys(s.results).length;
 return `<section class="degree-card ielts-card" id="ieltsCard"><h3>🎓 مسار IELTS</h3>
 <p>جاهزية تقديرية: <b>Band ${r.low.toFixed(1)}–${r.high.toFixed(1)}</b> · هدفك <b>${s.target.toFixed(1)}</b>${days!==null?` · الامتحان بعد <b>${days}</b> يوم`:""} · مهارات مجرّبة ${done}/4</p>
 <p><small>تقدير تدريبي من درجتك وإتقانك ونتائجك المصغرة، وليس نتيجة رسمية.</small></p>
 <button class="btn" id="openIELTS">افتح مسار IELTS 🎯</button></section>`;
}
function bindIELTSHub(){const b=document.getElementById("openIELTS");if(b)b.onclick=showIELTS;}
function showIELTS(){
 stopPronunciationRecognition();screenGen++;inReview=false;inStage=false;
 const s=ieltsState(),r=ieltsReadiness(),days=ieltsDaysLeft();
 const skillBtn=(id,icon,name,format)=>{const res=s.results[id];
  return `<button class="chal" data-ielts="${id}">${icon} ${name}<small>${format}${res?` · آخر تقدير Band ${Number(res.band).toFixed(1)}`:""}</small></button>`;};
 app.innerHTML=`<div class="roundtag">🎓 مسار IELTS</div>
 ${buddyHTML("أهلًا بك في مسار IELTS 🦊 امتحان مصغر لكل مهارة بصيغة قريبة من الحقيقية، والنتيجة تقدير تدريبي لا رسمي.","think")}
 <section class="degree-card ielts-card"><h3>جاهزيتك التقديرية: Band ${r.low.toFixed(1)}–${r.high.toFixed(1)}</h3>
 <p>درجتك الحالية ${r.degree.id} (${r.degree.cefr}) · هدفك ${s.target.toFixed(1)}${days!==null?` · باقي ${days} يوم على امتحانك`:""}</p>
 <p><b>صيغة الامتحان الحقيقية:</b> استماع 4 أقسام/40 سؤالًا/30 دقيقة · قراءة 3 نصوص/40 سؤالًا/60 دقيقة · كتابة مهمتان/60 دقيقة · كلام 3 أجزاء/11–14 دقيقة · الدرجة Band 0–9.</p>
 <label>هدف Band <select id="ieltsTarget">${[5,5.5,6,6.5,7,7.5].map(v=>`<option value="${v}" ${v===s.target?"selected":""}>${v.toFixed(1)}</option>`).join("")}</select></label>
 <label>تاريخ الامتحان <input type="date" id="ieltsDate" value="${esc(s.date)}"></label>
 <button class="mini" id="ieltsSaveGoal">حفظ الهدف</button></section>
 <div class="challenges">
 ${skillBtn("listening","🎧","Listening استماع","مصغر: 3 مقاطع/12 سؤالًا")}
 ${skillBtn("reading","📖","Reading قراءة","مصغر: 3 نصوص/12 سؤالًا")}
 ${skillBtn("writing","✍️","Writing كتابة","Task 1 رسم + Task 2 مقال")}
 ${skillBtn("speaking","🗣️","Speaking كلام","Parts 1–3 مع مؤقت وتسجيل")}
 </div>
 <p><small>كل المحتوى تدريبي أصلي، وليس من امتحانات IELTS الرسمية.</small></p>
 <button class="btn ghost" id="home">عودة إلى التدريب 🏋️</button>`;
 document.getElementById("home").onclick=showTraining;
 document.getElementById("ieltsSaveGoal").onclick=()=>{
  s.target=Number(document.getElementById("ieltsTarget").value)||6.5;
  s.date=document.getElementById("ieltsDate").value||"";persist();showIELTS();};
 app.querySelectorAll("[data-ielts]").forEach(b=>b.onclick=()=>startIELTS(b.dataset.ielts));
}
function startIELTS(skill){
 stopPronunciationRecognition();screenGen++;inReview=true;inStage=false;
 if(skill==="writing")return ieltsWriting(0);
 if(skill==="speaking")return ieltsSpeaking(0,[]);
 const sections=IELTS_BANK[skill];
 const flat=[];sections.forEach(sec=>sec.qs.forEach(q=>flat.push({sec,q})));
 ieltsRun={skill,flat,idx:0,score:0,missed:[]};
 ieltsQuestion();
}
function ieltsQuestion(){
 const run=ieltsRun;if(!run)return;
 if(run.idx>=run.flat.length)return ieltsFinish(run.skill,run.score,run.flat.length,run.missed);
 const {sec,q}=run.flat[run.idx];
 const isL=run.skill==="listening";
 app.innerHTML=`<div class="topbar"><span>${isL?"🎧 IELTS Listening":"📖 IELTS Reading"}</span><span>${run.idx+1} من ${run.flat.length}</span></div>
 <div class="roundtag">${esc(sec.title)}</div>
 ${isL?`<button class="btn" id="ieltsPlay">▶️ استمع للمقطع</button><p><small>في الامتحان الحقيقي تسمع مرة واحدة؛ هنا يمكنك الإعادة للتدريب.</small></p>`
      :`<div class="missions" dir="ltr" style="text-align:left"><p>${esc(sec.text)}</p></div>`}
 <div class="missions"><p dir="ltr" style="text-align:left"><b>${esc(q.q)}</b></p>
 ${q.opts?`<div class="opts">${q.opts.map((o,i)=>`<button class="opt" data-a="${i}">${esc(o)}</button>`).join("")}</div>`
         :`<p><input id="ieltsInput" dir="ltr" placeholder="Type your answer" style="font-size:18px;padding:10px;width:90%"></p><button class="btn" id="ieltsCheck">تحقق</button>`}
 <p class="feedback" id="ieltsFb"></p></div>
 <button class="btn ghost" id="ieltsQuit">خروج</button>`;
 document.getElementById("ieltsQuit").onclick=showIELTS;
 if(isL)document.getElementById("ieltsPlay").onclick=()=>speak(sec.audio,0.92);
 const answer=ok=>{
  if(ok)run.score++;else{run.missed.push(q);if(q.vocab)recordWord(q.vocab,false);}
  if(ok&&q.vocab)recordWord(q.vocab,true);
  const fb=document.getElementById("ieltsFb");
  fb.className="feedback "+(ok?"good":"bad");
  fb.textContent=(ok?"✅ صحيح! ":"❌ ليست الإجابة. ")+q.why;
  app.querySelectorAll(".opt,#ieltsCheck").forEach(x=>x.disabled=true);
  run.idx++;later(ieltsQuestion,1500);};
 app.querySelectorAll(".opt").forEach(b=>b.onclick=()=>answer(Number(b.dataset.a)===q.a));
 const chk=document.getElementById("ieltsCheck");
 if(chk)chk.onclick=()=>answer(q.input.includes(document.getElementById("ieltsInput").value.trim().toLowerCase()));
}
function ieltsWriting(taskIdx){
 const item=IELTS_BANK.writing[taskIdx]||IELTS_BANK.writing[1];
 let left=item.task===1?600:1200;
 const chart=item.chart?`<div dir="ltr">${item.chart.map(c=>`<p>${esc(c[0])} <span style="display:inline-block;height:14px;background:#22b573;width:${c[1]*3}px"></span> ${c[1]}%</p>`).join("")}</div>`:"";
 app.innerHTML=`<div class="roundtag">✍️ IELTS Writing Task ${item.task}</div>
 ${buddyHTML(item.task===1?"صف الرسم وقارن الأرقام، وابدأ بنظرة عامة Overview 🦊":"ناقش الرأيين واذكر رأيك بوضوح مع أمثلة 🦊","think")}
 <div class="missions"><p dir="ltr" style="text-align:left"><b>${esc(item.prompt)}</b></p>${chart}
 <p>⏱️ الوقت التدريبي: <b id="ieltsClock">${Math.floor(left/60)}:00</b> · الكلمات: <b id="ieltsWords">0</b></p>
 <textarea id="ieltsEssay" dir="ltr" rows="10" style="width:94%;font-size:17px;padding:10px" placeholder="Write here..."></textarea>
 <p><b>تقييم ذاتي حسب معايير IELTS:</b></p>
 ${[["إنجاز المهمة","Task Achievement/Response"],["الترابط","Coherence & Cohesion"],["المفردات","Lexical Resource"],["القواعد","Grammar Range & Accuracy"]].map((c,i)=>
  `<p>${c[0]} <small>(${c[1]})</small> <select class="ieltsRubric">${[5,5.5,6,6.5,7].map(v=>`<option value="${v}">${v.toFixed(1)}</option>`).join("")}</select></p>`).join("")}
 <button class="btn" id="ieltsSubmitWrite">إنهاء وتقدير Band</button>
 <div id="ieltsOutline"></div></div>
 <button class="btn ghost" id="ieltsQuit">خروج</button>`;
 document.getElementById("ieltsQuit").onclick=showIELTS;
 const ta=document.getElementById("ieltsEssay");
 ta.oninput=()=>{document.getElementById("ieltsWords").textContent=(ta.value.trim().match(/\S+/g)||[]).length;};
 clearInterval(ieltsTimer);const gen=screenGen;
 ieltsTimer=setInterval(()=>{if(gen!==screenGen){clearInterval(ieltsTimer);return;}
  left=Math.max(0,left-1);const el=document.getElementById("ieltsClock");
  if(el)el.textContent=Math.floor(left/60)+":"+String(left%60).padStart(2,"0");
  if(!left)clearInterval(ieltsTimer);},1000);
 document.getElementById("ieltsSubmitWrite").onclick=()=>{
  clearInterval(ieltsTimer);
  const words=(ta.value.trim().match(/\S+/g)||[]).length;
  const min=item.task===1?150:250;
  let band=[...app.querySelectorAll(".ieltsRubric")].reduce((a,x)=>a+Number(x.value),0)/4;
  if(words<min*0.6)band-=1;else if(words<min)band-=0.5;
  band=Math.max(3,Math.min(7.5,Math.round(band*2)/2));
  document.getElementById("ieltsOutline").innerHTML=
   `<p><b>مخطط نموذجي:</b></p>${item.outline.map(o=>`<p dir="ltr" style="text-align:left">• ${esc(o)}</p>`).join("")}
    <p>كتبت ${words} كلمة (الحد الأدنى ${min}).</p>
    <button class="btn" id="ieltsWriteResult">عرض النتيجة</button>`;
  document.getElementById("ieltsWriteResult").onclick=()=>
   ieltsFinish("writing",band,7.5,[{why:words<min?"عدد الكلمات أقل من الحد الأدنى، وهذا يخفض إنجاز المهمة.":"راجع الترابط بين الفقرات وتنوع الجمل."}],band);
 };
}
function ieltsSpeaking(idx,ratings){
 const prompts=IELTS_BANK.speaking;
 if(idx>=prompts.length){
  const band=ratings.length?Math.round((ratings.reduce((a,b)=>a+b,0)/ratings.length)*2)/2:5;
  return ieltsFinish("speaking",band,7.5,[{why:"ركّز على الطلاقة دون توقف طويل، ونوّع المفردات والجمل."}],band);}
 let p=prompts[idx];
 app.innerHTML=`<div class="topbar"><span>🗣️ IELTS Speaking Part ${p.part}</span><span>${idx+1} من ${prompts.length}</span></div>
 ${buddyHTML(p.part===2?"عندك دقيقة تحضير، دوّن أفكارًا ثم تحدث دقيقتين 🦊":"أجب بجمل كاملة ووسّع إجابتك بمثال 🦊","happy")}
 <div class="missions"><p dir="ltr" style="text-align:left"><b>${esc(p.prompt)}</b></p>
 <p>⏱️ <b id="ieltsClock">جاهز</b></p>
 <p><button class="mini" id="ieltsPrep">ابدأ المؤقت</button>
 <button class="mini" id="ieltsRec">🎙️ سجّل صوتك</button></p>
 <audio id="ieltsAudio" controls style="display:none;width:100%"></audio>
 <p><b>تقييم ذاتي:</b></p>
 ${[["الطلاقة والترابط","Fluency"],["المفردات","Lexical"],["القواعد","Grammar"],["النطق","Pronunciation"]].map(c=>
  `<p>${c[0]} <small>(${c[1]})</small> <select class="ieltsRubric">${[5,5.5,6,6.5,7].map(v=>`<option value="${v}">${v.toFixed(1)}</option>`).join("")}</select></p>`).join("")}
 <button class="btn" id="ieltsNextSpeak">التالي</button></div>
 <button class="btn ghost" id="ieltsQuit">خروج</button>`;
 document.getElementById("ieltsQuit").onclick=showIELTS;
 document.getElementById("ieltsPrep").onclick=()=>{
  let left=p.prep||60;clearInterval(ieltsTimer);const gen=screenGen;
  const tick=()=>{const el=document.getElementById("ieltsClock");
   if(el)el.textContent=(p.prep?"تحضير ":"تحدث ")+Math.floor(left/60)+":"+String(left%60).padStart(2,"0");};
  tick();ieltsTimer=setInterval(()=>{if(gen!==screenGen){clearInterval(ieltsTimer);return;}
   left--;if(left<0){if(p.prep&&left===-1){left=p.speak||120;p={...p,prep:0};}else{clearInterval(ieltsTimer);left=0;}}
   tick();},1000);};
 document.getElementById("ieltsRec").onclick=async()=>{
  const btn=document.getElementById("ieltsRec");
  try{
   if(ieltsRecorder&&ieltsRecorder.state==="recording"){ieltsRecorder.stop();btn.textContent="🎙️ سجّل صوتك";return;}
   const stream=await navigator.mediaDevices.getUserMedia({audio:true});
   ieltsChunks=[];ieltsRecorder=new MediaRecorder(stream);
   ieltsRecorder.ondataavailable=e=>ieltsChunks.push(e.data);
   ieltsRecorder.onstop=()=>{stream.getTracks().forEach(t=>t.stop());
    const a=document.getElementById("ieltsAudio");
    if(a){a.src=URL.createObjectURL(new Blob(ieltsChunks,{type:"audio/webm"}));a.style.display="block";}};
   ieltsRecorder.start();btn.textContent="⏹️ أوقف التسجيل";
  }catch(e){btn.textContent="🎙️ التسجيل غير متاح، تحدث بصوت عالٍ";}
 };
 document.getElementById("ieltsNextSpeak").onclick=()=>{
  clearInterval(ieltsTimer);
  const avg=[...app.querySelectorAll(".ieltsRubric")].reduce((a,x)=>a+Number(x.value),0)/4;
  ratings.push(avg);ieltsSpeaking(idx+1,ratings);};
}
function ieltsFinish(skill,score,total,missed,bandOverride){
 const band=bandOverride!==undefined?bandOverride:ieltsBandFromPct(total?score/total*100:0);
 const s=ieltsState();
 s.results[skill]={band,score,total,at:todayStr()};
 s.history.push({skill,band,at:todayStr()});if(s.history.length>30)s.history=s.history.slice(-30);
 persist();completeActivity(15,"ielts-"+skill);confetti();
 const names={listening:"🎧 Listening",reading:"📖 Reading",writing:"✍️ Writing",speaking:"🗣️ Speaking"};
 const next={listening:"الخطوة التالية: تدرب على الأرقام والتواريخ والتهجئة، فهي فخاخ شائعة.",
  reading:"الخطوة التالية: تدرب على True/False/Not Given وكلمات المرادفات.",
  writing:"الخطوة التالية: اكتب فقرة واحدة يوميًا بخطة قبل الكتابة.",
  speaking:"الخطوة التالية: سجّل إجابة دقيقتين يوميًا واسمعها."}[skill];
 app.innerHTML=`<div class="roundtag">${names[skill]} · النتيجة</div>
 ${buddyHTML(`أحسنت 🦊 تقديرك التدريبي في هذه المهارة Band ${band.toFixed(1)} تقريبًا.`,"celebrate")}
 <section class="degree-card ielts-card"><h3>Band تقديري: ${Math.max(0,band-0.5).toFixed(1)}–${Math.min(9,band+0.5).toFixed(1)}</h3>
 <p>${bandOverride!==undefined?"تقييم ذاتي بالمعايير":"النتيجة "+score+" من "+total} · هدفك ${s.target.toFixed(1)} · جاهزيتك العامة الآن Band ${ieltsReadiness().low.toFixed(1)}–${ieltsReadiness().high.toFixed(1)}</p>
 <p><b>نقاط للتحسين:</b></p>
 ${missed&&missed.length?missed.slice(0,5).map(m=>`<p>• ${esc(m.why||"راجع هذا النوع من الأسئلة.")}</p>`).join(""):"<p>• لا أخطاء مسجلة، ارفع الصعوبة في المرة القادمة.</p>"}
 <p>${next}</p><p><small>هذا تقدير تدريبي وليس نتيجة IELTS رسمية.</small></p></section>
 <button class="btn" id="ieltsBack">عودة إلى مسار IELTS 🎓</button>
 <button class="btn ghost" id="home">عودة إلى التدريب 🏋️</button>`;
 document.getElementById("ieltsBack").onclick=showIELTS;
 document.getElementById("home").onclick=showTraining;
}

function showTraining(){
 setActiveNav("navTrain");
 document.body.classList.remove("home-screen");
 stopPronunciationRecognition();screenGen++;inReview=false;inStage=false;document.body.classList.remove('in-stage');
 const anyDone=Object.keys(save.stars).length>0;
 app.innerHTML=`<div class="roundtag">🏋️ مركز التدريب</div>`+degreeCardHTML()+ieltsHubHTML()+
 buddyHTML(anyDone?"اختر تدريبك اليوم 🦊 كل تدريب يقوّي كلماتك الضعيفة أولًا 🧠":"أنهِ أول مرحلة على الخريطة لتفتح التدريبات 🦊","cheer")+
 `<div class="challenges">
  <button class="chal" id="tSRS" ${anyDone?"":"disabled"}>🧠 مراجعة متباعدة<small>${srsDueWords().length} كلمة مستحقة اليوم</small></button>
  <button class="chal" id="tTPR" ${anyDone?"":"disabled"}>🏃 اسمع ونفّذ<small>أوامر حركية TPR</small></button>
  <button class="chal" id="tOdd" ${anyDone?"":"disabled"}>🧩 الكلمة المختلفة<small>تجميع دلالي</small></button>
  <button class="chal" id="tCloze" ${anyDone?"":"disabled"}>📖 أكمل القصة<small>كلمة في سياق جملة</small></button>
  <button class="chal" id="tShadow" ${anyDone?"":"disabled"}>🗣️ صدى فوكس<small>اسمع وكرّر بصوتك</small></button>
  <button class="chal" id="tIELTS">🎓 مسار IELTS<small>امتحان مصغر للمهارات الأربع</small></button>
   <button class="chal" id="tMixed" ${anyDone?"":"disabled"}>🏆 اختبار مختلط<small>10 أسئلة ذكية</small></button>
  <button class="chal" id="tReview" ${anyDone?"":"disabled"}>🃏 مراجعة كلماتي<small>مطابقة البطاقات</small></button>
  <button class="chal" id="tWrite" ${anyDone?"":"disabled"}>✍️ اسمع واكتب<small>اكتب الكلمة بنفسك</small></button>
  <button class="chal" id="tSentence" ${anyDone?"":"disabled"}>🧩 أكمل الجملة<small>استعمل الكلمة في جملة</small></button>
  <button class="chal" id="tSpeed" ${anyDone?"":"disabled"}>⚡ تحدي السرعة<small>30 ثانية</small></button>
  <button class="chal" id="tStories">📖 قصص قصيرة<small>اقرأ وأجب</small></button>
  <button class="chal" id="tDaily" ${anyDone?"":"disabled"}>📅 التحدي اليومي<small>${dailyLabel()}</small></button>
  ${(window.SpeechRecognition||window.webkitSpeechRecognition)?`<button class="chal" id="tPron" ${anyDone?"":"disabled"}>🎤 تدريب النطق<small>قل الكلمة بصوتك</small></button>`:""}
 </div>
 <button class="btn ghost" id="home">عودة إلى الخريطة 🗺️</button>`;
 document.getElementById("home").onclick=showHome;
 const bind=(id,fn)=>{const el=document.getElementById(id);if(el)el.onclick=fn;};
 bindIELTSHub();bind("tIELTS",showIELTS);bind("tSRS",startSRSReview);bind("tTPR",()=>startEduGame("tpr"));bind("tOdd",()=>startEduGame("odd"));bind("tCloze",()=>startEduGame("cloze"));bind("tShadow",()=>startEduGame("shadow"));bind("tMixed",startMixed);bind("tReview",startReviewMatch);bind("tWrite",startListenWrite);
 bind("tSentence",startSentence);bind("tSpeed",startSpeed);bind("tDaily",startDaily);bind("tPron",startPronounce);bind("tStories",showStories);
}

/* ---- Placement & tier tests ---- */
function startPlacement(){
 const pool=[...shuffle(STAGES.slice(0,3).flatMap(x=>x.words)).slice(0,4),
             ...shuffle(STAGES.slice(10,13).flatMap(x=>x.words)).slice(0,4),
             ...shuffle(STAGES.slice(16,19).flatMap(x=>x.words)).slice(0,4)];
 // use test engine with exactly these 12 (pool trick: pass pool and slice handled by engine to 10 -> so custom)
 startTest(pool,"🎓 اختبار تحديد المستوى",(score,total)=>{
   const level=score>=9?"advanced":score>=6?"intermediate":"beginner";
   const rank={beginner:0,intermediate:1,advanced:2};
   if(!save.placement||rank[level]>rank[save.placement])save.placement=level;
   save.degrees=save.degrees||{certified:[]};
   const pd=level==="advanced"?5:level==="intermediate"?3:1;
   if(pd>(save.degrees.placementDegree||0))save.degrees.placementDegree=pd;
   persist();
   const names={beginner:"🌱 مستوى المبتدئ",intermediate:"🌿 مستوى المتوسط",advanced:"🌳 مستوى المتقدم"};
   return `<p>🦊 فوكس: مستواك المناسب هو <b>${names[level]}</b> — درجتك التعليمية: <b>الدرجة ${pd} (${DEGREES[pd-1].cefr}) ${DEGREES[pd-1].name}</b>${level!=="beginner"?" — فتحته لك على الخريطة! 🔓":" — ابدأ من أول الخريطة وستتقدم بسرعة!"}</p>`;
 },pool);
}
function startTierTest(t){
 const tier=TIERS[t];
 const pool=STAGES.slice(tier.from,tier.to+1).flatMap(x=>x.words);
 startTest(pool,`📝 اختبار ${tier.name}`,(score,total)=>{
   save.tierTests=save.tierTests||{};
   if(score>(save.tierTests[t]??-1))save.tierTests[t]=score;
   persist();
   return score>=8?`<p>🏅 نجحت في اختبار ${tier.name}! حصلت على شارة المستوى.</p>`
     :`<p>🦊 فوكس: تحتاج 8 من 10 للنجاح. راجع الكلمات أدناه وحاول مجددًا!</p>`;
 });
}

/* ---- Review match challenge ---- */
function startReviewMatch(){
 stopPronunciationRecognition();screenGen++;inReview=true;
 const picked=shuffle(completedWords()).sort((a,b)=>weakness(b.en)-weakness(a.en)).slice(0,5);
 const cards=shuffle(picked.flatMap((w,i)=>[
   {pair:i,kind:"ar",label:w.ar,emo:w.emo,en:w.en},
   {pair:i,kind:"en",label:w.en,emo:"",en:w.en}
 ]));
 let open=[],matched=0,lock=false;
 app.innerHTML=`<div class="topbar"><span>🃏 مراجعة كلماتي</span><span>${matched} من 5</span></div>`+
 buddyHTML(`طابق كلماتك القديمة حتى لا تنساها! 🦊`,"cheer")+`
 <div class="roundtag">🃏 طابق العربية مع الإنجليزية</div>${heartsHTML()}${comboHTML()}
 <div class="mem">${cards.map((c,i)=>`<button class="mcard ${c.kind}" data-i="${i}"><span class="q">؟</span></button>`).join("")}</div>
 <div class="feedback" id="fb"></div>
 <button class="btn ghost" id="home">عودة إلى الخريطة 🗺️</button>`;
 document.getElementById("home").onclick=showHome;
 const els=app.querySelectorAll(".mcard");
 els.forEach(el=>el.onclick=()=>{
   if(lock||el.classList.contains("open")||el.classList.contains("done"))return;
   const c=cards[+el.dataset.i];
   el.classList.add("open");
   el.innerHTML=(c.emo?(WORDIMG[c.en]?`<img loading="lazy" decoding="async" class="wordimg card" src="${WORDIMG[c.en]}" alt="">`:`<span class="emo">${c.emo}</span>`):"")+`<span>${esc(c.label)}</span>`;
   if(c.kind==="en")speak(c.en);
   open.push({el,c});
   if(open.length<2)return;
   lock=true;const[a,b]=open;open=[];
   if(a.c.pair===b.c.pair){
     later(()=>{a.el.classList.add("done");b.el.classList.add("done");speak(a.c.en);matched++;lock=false;
       const fb=document.getElementById("fb");fb.className="feedback good";
       fb.textContent=matched===5?"أنهيت المراجعة! ذاكرتك قوية 🎉 +10 XP":`تطابق! ${a.c.en} (${matched} من 5)`;
       if(matched===5){confetti();completeActivity(10,'review');}
     },450);
   }else{
     later(()=>{[a,b].forEach(x=>{x.el.classList.remove("open");x.el.innerHTML='<span class="q">؟</span>';});lock=false;},850);
   }
 });
}

/* ---- Win ---- */
function confetti(){
 const colors=["#31e6ff","#ff4fd8","#35e08a","#ffd23f","#ff5a6e"];
 for(let i=0;i<70;i++){
  const d=document.createElement("div");d.className="confetti";
  d.style.left=Math.random()*100+"vw";
  d.style.background=colors[i%colors.length];
  d.style.animationDuration=(1.6+Math.random()*1.6)+"s";
  d.style.animationDelay=(Math.random()*.5)+"s";
  document.body.appendChild(d);setTimeout(()=>d.remove(),3800);
 }
}
function winStage(){
 inStage=false;document.body.classList.remove('in-stage');ensureHearts();markStageStrength(stageIdx);persist();
 confetti();
 const firstTime=!(save.xpStages&&save.xpStages[stageIdx]);
 save.xpStages=save.xpStages||{};save.xpStages[stageIdx]=true;
 const starsNow=mistakes<=2?3:mistakes<=6?2:1;
 completeActivity((firstTime?20+(starsNow===3?10:0):5)+(maxCombo>=5?5:maxCombo>=3?2:0),'stage');
 const stars=mistakes<=2?3:mistakes<=6?2:1;
 const prevStars=save.stars[stageIdx]||0,wasNewLesson=!(prevStars>0);
 if(stars>prevStars)save.stars[stageIdx]=stars;
 persist();
 // HEARTS_COMPLETE_V136 · HOME_EXACT_V137 rewards (each anti-farm: once per stage / counter resets)
 const heartNotes=[];
 if(stars===3&&prevStars<3){
  grantEarnedHeart("⭐⭐⭐ ثلاث نجوم كاملة! ربحت قلبًا ❤️");
  heartNotes.push("⭐⭐⭐ ثلاث نجوم لأول مرة في هذه المرحلة: +1 ❤️");
 }
 if(wasNewLesson&&mistakes===0){
  save.perfectLessons=(save.perfectLessons||0)+1;
  if(save.perfectLessons>=3){
   save.perfectLessons=0;persist();
   grantEarnedHeart("🌟 تحدي الكمال! 3 دروس دون خطأ: قلب إضافي 💛");
   heartNotes.push("🌟 أكملت تحدي الكمال (3 دروس دون خطأ): قلب إضافي فوق الحد 💛");
  }else{
   persist();
   heartNotes.push(`🌟 درس كامل دون خطأ! تقدّم تحدي الكمال: ${save.perfectLessons}/3`);
  }
 }
 const last=stageIdx+1>=STAGES.length;
 const passed=(save.stars[stageIdx]||0)>=2;
 app.innerHTML=`<div class="win">
  <div class="trophy">🏆</div>
  <div class="roundtag">أنهيت مرحلة ${esc(STAGES[stageIdx].name)}!</div>
  ${buddyHTML("أحسنت يا بطل! 🎉","victory")}<div class="bigstars">${"⭐".repeat(stars).split("").map(x=>`<span>${x}</span>`).join("")}${"☆".repeat(3-stars)}</div>
  <p>تعلّمت 5 كلمات جديدة${mistakes?` · أخطاء: ${mistakes}`:" · دون أي خطأ! 🌟"}</p>
  ${heartNotes.map(n=>`<p class="heart-reward-note">${n}</p>`).join("")}
  <div class="wordslearned">${words().map(w=>`<span>${wordPic(w,"wordimg chip")} ${esc(w.ar)} = ${esc(w.en)}</span>`).join("")}</div>
  ${last&&passed?`<p>🎓 أكملت كل المراحل! أنت بطل الكلمات.</p>`
    :passed?`<button class="btn" id="next">المرحلة التالية: ${esc(STAGES[stageIdx+1].name)} ${STAGES[stageIdx+1].emo}</button>`
    :`<p>🦊 فوكس: تحتاج <b>نجمتين ⭐⭐</b> على الأقل لفتح المرحلة التالية. العب مرة أخرى وستنجح!</p><button class="btn" id="retry">العب المرحلة مجددًا 🔁</button>`}
  <button class="btn ghost" id="home">عودة إلى الخريطة 🗺️</button></div>`;
 const nx=document.getElementById("next");
 if(nx)nx.onclick=()=>startStage(stageIdx+1);
 const rt=document.getElementById("retry");
 if(rt)rt.onclick=()=>startStage(stageIdx);
 document.getElementById("home").onclick=showHome;
}
document.getElementById("navHome").onclick=showHome; /* NAV_FIX_V154 */
document.getElementById("navTrain").onclick=showTraining; /* NAV_FIX_V154 */
document.getElementById("navBook").onclick=showNotebook;
document.getElementById("navShop").onclick=showShop;
document.getElementById("navProfile").onclick=showProfile;
window.addEventListener("resize",()=>{if(document.body.classList.contains("map-screen"))drawMapPath();},{passive:true});

/* INSTANT_HOME_V157: packs arrive in background; patch visible images in place */
function waRefreshPackImages(){
 document.querySelectorAll("img.foxnew-img").forEach(img=>{
  const cur=img.getAttribute("src");if(cur&&cur!=="undefined")return;
  const m=(img.className.match(/fox-(\w+)/)||[])[1]||"idle";
  const src=(m==="hero"&&window.HOME137&&window.HOME137["fox-hero"])||foxNewSrc(m);
  if(src){img.src=src;img.style.visibility="visible";}
 });
 [[".fr-tail","tail"],[".fr-base","base"],[".fr-head img:not(.fr-blink)","head"],[".fr-blink","blink"]].forEach(([sel,key])=>{
  document.querySelectorAll(sel).forEach(img=>{const c=img.getAttribute("src");if((!c||c==="undefined")&&FOX_RIG_IMG[key])img.src=FOX_RIG_IMG[key];});
 });
 const navArt=window.HOME137||{};
 [["navBook","nav-book"],["navTrain","nav-train"],["navHome","nav-home"],["navShop","nav-shop"],["navProfile","nav-profile"]].forEach(([id,key])=>{
  const el=document.getElementById(id);
  if(el&&navArt[key])el.style.setProperty("background-image",'url("'+navArt[key]+'")',"important");
 });
}
document.addEventListener("wa-pack",waRefreshPackImages);

showHome();waRefreshPackImages();
if("serviceWorker" in navigator){navigator.serviceWorker.register("sw.js").catch(()=>{});}

window.FoxAnim={
 map:FOX_ANIM_MAP,
 reduced(){try{return matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(e){return false;}},
 pose(mood){return (FOX_ANIM_MAP[mood]||FOX_ANIM_MAP.idle).pose;},
 apply(img,mood){
  const cfg=FOX_ANIM_MAP[mood]||FOX_ANIM_MAP.idle;
  img.src=FOX_NEW_IMG[cfg.pose]||FOX_NEW_IMG.idle||"";
  img.className="foximg foxnew-img fox-"+mood;
  img.dataset.foxAnim=cfg.anim;
  const w=img.closest(".foxwrap");
  if(w){w.classList.toggle("fox-celebrating",!!cfg.sparkles);
   const rigOn=(mood==="idle");
   if(rigOn&&!w.querySelector(".foxrig"))w.insertAdjacentHTML("beforeend",foxRigHTML());
   w.classList.toggle("rig-on",rigOn);}
 },
 setMood(mood){document.querySelectorAll(".buddy .foximg,.shop-preview .foximg").forEach(img=>this.apply(img,mood));},
 blinkNow(){
  if(document.hidden||this.reduced())return;
  if(window.FoxAnim)window.FoxAnim.blinkNow();
 }
};

/* FOXNEW_HOME_V118: new vector-style Fox on home screen only.
   Expressions extracted from Akrem's approved sheets; shop/stages/map keep current fox.
   Scarf is baked orange in the art, so shop scarf colors do not show here yet. */
(function(){
 var IMG=window.FOX_NEW_IMG||{};
 var timer=0;
 function reduced(){try{return matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(e){return false;}}
 function setPose(box,name){if(box.dataset.fixedFox)return;var img=box.querySelector("img.foxnew-img");if(img&&IMG[name])img.src=IMG[name];box.classList.toggle("rig-on",name==="idle");}
 function speakFox(box,text){
   var bubble=document.getElementById("foxHomeBubble");
   if(bubble)bubble.textContent=text;
   box.classList.add("foxnew-talk");
   var done=function(){box.classList.remove("foxnew-talk");};
   try{
     if(!("speechSynthesis" in window)){setTimeout(done,2200);return;}
     speechSynthesis.cancel();speechSynthesis.resume();
     var u=new SpeechSynthesisUtterance(text);
     u.lang="ar-SA";u.rate=.95;u.pitch=1.1;
     var vs=speechSynthesis.getVoices(),v=vs.find(function(x){return /^ar/i.test(x.lang);});
     if(v)u.voice=v;
     u.onend=done;u.onerror=done;
     speechSynthesis.speak(u);
     setTimeout(done,6000);
   }catch(e){setTimeout(done,2200);}
 }
 function greet(box){
   clearTimeout(timer);
   setPose(box,"celebrate");
   if(!reduced()){box.classList.remove("foxnew-jump");void box.offsetWidth;box.classList.add("foxnew-jump");}
   speakFox(box,"مرحبًا أيها المغامر! أنا فوكس، هيا نتعلم الإنجليزية معًا!");
   timer=setTimeout(function(){box.classList.remove("foxnew-jump");setPose(box,"thumbs");
     timer=setTimeout(function(){setPose(box,"idle");},1600);},1900);
 }
 window.initFoxNewHome=function(){
   var box=document.getElementById("foxNewHome");
   if(!box||box.dataset.foxnewReady)return;
   box.dataset.foxnewReady="1";
   box.dataset.fixedFox="1";box.innerHTML='<img class="foxnew-img fox-hero" src="'+((window.HOME137&&window.HOME137["fox-hero"])||IMG.wave||IMG.idle||"")+'" alt="فوكس" draggable="false">';
   clearTimeout(timer);
   timer=setTimeout(function(){setPose(box,"idle");},2000);
   if(!box.dataset.foxCycle){box.dataset.foxCycle="1";var flip=false;
    setInterval(function(){
     if(document.hidden||reduced()||!document.body.contains(box)||box.classList.contains("foxnew-talk")||box.classList.contains("foxnew-jump"))return;
     var img=box.querySelector("img.foxnew-img");
     if(!img||img.src!==IMG.idle)return;
     flip=!flip;setPose(box,flip?"wave":"thumbs");
     setTimeout(function(){var i2=box.querySelector("img.foxnew-img");if(i2&&(i2.src===IMG.wave||i2.src===IMG.thumbs))setPose(box,"idle");},1700);
    },7000);}
   box.onclick=function(){greet(box);};
   box.onkeydown=function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();greet(box);}};
 };
 if(document.getElementById("foxNewHome"))window.initFoxNewHome();
})();
