const $ = selector => document.querySelector(selector);
let language = "ru";
try { if (localStorage.getItem("flight-ledger-lang") === "en") language = "en"; } catch {}
const bi = pair => {
  const [ru,en]=pair.split("|");
  return language==="en"?(en||ru):ru;
};
const t = key => Object.hasOwn(words,key) ? bi(words[key]) : key;
const pick = arr => arr[Math.floor(Math.random()*arr.length)];
const die = sides => 1+Math.floor(Math.random()*sides);
const d100 = () => die(100)-1;
const two = () => die(10)+die(10);
const clamp = (n,min,max) => Math.min(max,Math.max(min,n));
const str = (v,max=40000) => typeof v === "string" ? v.slice(0,max) : "";
const n = (value,min=0,max=999999999) => clamp(Math.floor(Number(value)||0),min,max);
const stressFloor = character => Math.min(character.stress,character.minStress);
const own = (obj,key) => typeof key === "string" && Object.hasOwn(obj,key);
const characterGenders={female:"genderFemale",male:"genderMale",nonbinary:"genderNonbinary"};
const pronounPresets={male:"Он / его|He / him",female:"Она / её|She / her",nonbinary:"Они / их|They / them"};
const normalizePronounPreset=value=>own(pronounPresets,value)?value:"";
const characterPronouns=c=>normalizePronounPreset(c.pronounPreset)?bi(pronounPresets[c.pronounPreset]):c.pronouns||"";
const normalizeGender=value=>own(characterGenders,value)?value:"";
function normalizeAge(value) {
  if(typeof value==="string")value=value.trim()?Number(value):null;
  return Number.isInteger(value)&&value>=0&&value<=999?value:null;
}
const characterGenderLabel=character=>own(characterGenders,character.gender)?t(characterGenders[character.gender]):"";
const classKeys = Object.keys(classes);
const statuses = ["active","retired","dead"];
const uuid = () => crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16).padStart(8,"0")).join("-");
const newItem = (key="",qty=1) => ({id:uuid(),key,name:"",desc:"",qty,ammo:items[key]?.[4]||0,price:items[key]?.[2]??0});
const itemName = item => item.name || (own(items,item.key) ? bi(items[item.key][0]) : t("unnamed"));
const nameOf = c => c.name || (c.generatedName ? bi(c.generatedName) : t("unnamed"));
const characterClassName=c=>c.playset?.characterClass||bi(classes[c.role].name);
const givenNames={
  female:["Ада|Ada","Ника|Nika","Мина|Mina","Инес|Ines","Кира|Kira","Лина|Lina","Дара|Dara","Мира|Mira",
    "Лус|Luz","Эрика|Erika","Анна|Anna","Мэй|Mei","Амина|Amina","Селин|Celine","Рина|Rina","Фара|Farah","Элла|Ella","Юна|Yuna"],
  male:["Исак|Isak","Лео|Leo","Эмиль|Emil","Иво|Ivo","Найл|Niall","Марко|Marco","Виктор|Viktor","Андре|Andre",
    "Томас|Thomas","Матео|Mateo","Омар|Omar","Адам|Adam","Ахмед|Ahmed","Кэн|Ken","Диего|Diego","Орэн|Oren","Лиам|Liam","Антон|Anton"],
  nonbinary:["Рэй|Ray","Сэм|Sam","Морган|Morgan","Ноа|Noa","Юн|Jun","Эллис|Ellis","Алекс|Alex","Робин|Robin","Арин|Arin",
    "Кай|Kai","Рен|Ren","Джей|Jay","Ким|Kim","Эйвери|Avery","Лин|Lin","Скай|Sky"]
};
const familyNames=["Чен|Chen","Рейес|Reyes","Восс|Voss","Чо|Cho","Сото|Soto","Накамура|Nakamura","Окафор|Okafor","Вега|Vega",
  "Новак|Novak","Бек|Beck","Сингх|Singh","Хаддад|Haddad","Мартен|Martin","Квон|Kwon","Дюран|Durand","Сильва|Silva",
  "Волков|Volkov","Ибраим|Ibrahim","Коваль|Koval","Росси|Rossi","Грей|Gray","Салазар|Salazar","Парк|Park","Сато|Sato"];
function generateName(previous="",gender="") {
  const given=givenNames[gender]??givenNames.nonbinary;
  const [ruFirst,enFirst]=pick(given).split("|");
  const matchesPrevious=pair=>`${language==="ru"?ruFirst:enFirst} ${bi(pair)}`===previous;
  const [ruLast,enLast]=pick(familyNames.filter(pair=>!matchesPrevious(pair))).split("|");
  return `${ruFirst} ${ruLast}|${enFirst} ${enLast}`;
}

const skillPrerequisites={
  Psychology:["Linguistics","Zoology"],Pathology:["Zoology","Botany"],"Field Medicine":["Zoology"],
  Ecology:["Botany","Geology"],"Asteroid Mining":["Geology","Industrial Equipment"],
  "Mechanical Repair":["Industrial Equipment","Jury-Rigging"],Explosives:["Jury-Rigging","Chemistry","Military Training"],
  Pharmacology:["Chemistry"],Hacking:["Computers"],Piloting:["Zero-G"],Physics:["Mathematics"],
  Mysticism:["Art","Archaeology","Theology"],"Wilderness Survival":["Botany","Military Training"],
  Firearms:["Military Training","Rimwise"],"Hand-to-Hand Combat":["Military Training","Rimwise","Athletics"],
  Sophontology:["Psychology"],Exobiology:["Pathology"],Surgery:["Pathology","Field Medicine"],
  Planetology:["Ecology","Asteroid Mining"],Robotics:["Mechanical Repair"],Engineering:["Mechanical Repair"],
  Cybernetics:["Mechanical Repair"],"Artificial Intelligence":["Hacking"],Hyperspace:["Piloting","Physics","Mysticism"],
  Xenoesotericism:["Mysticism"],Command:["Piloting","Firearms"]
};
const startingSkillPattern={marine:[[0,1,0],[2,0,0]],android:[[0,1,0],[2,0,0]],teamster:[[1,1,0]],scientist:[[2,1,1]]};
function missingSkillPrerequisites(selected) {
  const known=new Set(selected);
  return selected.filter(key=>skillPrerequisites[key]&&!skillPrerequisites[key].some(parent=>known.has(parent)));
}
function matchesStartingSkills(role,selected) {
  const base=classes[role].base;
  if(!base.every(key=>selected.includes(key)))return false;
  const counts=[0,0,0];
  for(const key of selected)if(!base.includes(key))counts[skills[key].tier]++;
  return startingSkillPattern[role].some(pattern=>pattern.every((count,tier)=>count===counts[tier]));
}
function startingSkills(role) {
  const selected=[...classes[role].base];
  if(role==="scientist"){
    const master=pick(Object.keys(skills).filter(key=>skills[key].tier===2));
    const expert=pick(skillPrerequisites[master]);
    selected.push(pick(skillPrerequisites[expert]),expert,master);
  }
  if(role==="teamster") selected.push("Mechanical Repair");
  const available=Object.keys(skills).filter(key=>skills[key].tier===0&&!selected.includes(key));
  const count=role==="marine"||role==="android"?2:1;
  for(let i=0;i<count;i++)selected.push(available.splice(die(available.length)-1,1)[0]);
  return selected;
}

function startingStatBase(cls,key,adjustedStat) {
  return (coreStats.includes(key)?25:10)+(cls.mods[key]??0)+(key===adjustedStat?(cls.choice??0):0);
}

function startingStatIssues(role,stats) {
  const cls=classes[role];
  const options=(cls.choice?coreStats:[null]).map(adjusted=>attributes.filter(key=>{
    const roll=stats[key]-startingStatBase(cls,key,adjusted);
    return roll<2||roll>20;
  }));
  return options.reduce((best,issues)=>issues.length<best.length?issues:best);
}
function fitsStartingStats(role,stats) {
  return startingStatIssues(role,stats).length===0;
}

function draftCharacter(role, boost, custom=false) {
  const cls = classes[role];
  const stats = Object.fromEntries(attributes.map(key=>[key,custom?0:startingStatBase(cls,key,boost)+two()]));
  const health = custom ? 10 : 10+die(10);
  return {id:uuid(),updated:Date.now(),name:"",generatedName:"",portrait:"",age:null,gender:"",role,status:"active",stats,health,maxHealth:health,
    wounds:0,maxWounds:cls.wounds,stress:0,minStress:2,armor:custom ? 0 : items[cls.gear[0]][5],credits:custom ? 0 : two()*10,score:0,
    pronouns:"",honorific:"",implants:[],player:"",notes:"",conditions:"",training:"",trinket:"",patch:"",trinketPair:custom?"":pick(signature.trinket),
    patchPair:custom?"":pick(signature.patch),skills:custom ? [] : startingSkills(role),
    gear:custom ? [] : cls.gear.map(key => newItem(key,key==="stim"?5:key==="patchkit"?3:1)),history:[]};
}

function normalize(v) {
  if (!v || typeof v !== "object" || !own(classes,v.role) || !v.stats || typeof v.stats !== "object") throw Error("record");
  const c = {id:uuid(),updated:Date.now(),role:v.role,status:statuses.includes(v.status)?v.status:"active"};
  if(v.controller==="gm")c.controller="gm";
  const playset=normalizePlayset(v.playset);
  if(playset)c.playset=playset;
  if(isBulls(playset)){
    if(Number.isFinite(v.bullsCharge))c.bullsCharge=n(v.bullsCharge,-9999,9999);
    c.bullsLegend=n(v.bullsLegend,0,9999);
    c.bullsLocked=v.bullsLocked===true;
    c.bullsOngoing=bullsOngoing.filter(id=>Array.isArray(v.bullsOngoing)&&v.bullsOngoing.includes(id));
  }
  for (const key of ["name","player","pronouns","honorific","generatedName","trinket","patch","trinketPair","patchPair"]) c[key]=str(v[key],240);
  for (const key of ["notes","conditions","training"]) c[key]=str(v[key]);
  c.age=normalizeAge(v.age);
  c.gender=normalizeGender(v.gender);
  c.pronounPreset=normalizePronounPreset(v.pronounPreset);
  c.portrait = /^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(v.portrait||"") ? str(v.portrait,250000) : "";
  const appearance=c.portrait&&normalizeAppearance(v.appearance);
  if(appearance)c.appearance=appearance;
  c.stats=Object.fromEntries(attributes.map(key=>[key,n(v.stats[key],0,999)]));
  c.maxHealth=n(v.maxHealth,1,999);
  c.health=n(v.health,0,c.maxHealth);
  c.maxWounds=n(v.maxWounds,0,999);
  c.wounds=n(v.wounds,0,c.maxWounds);
  c.minStress=n(v.minStress??2,0,STRESS_LIMIT);
  c.stress=n(v.stress??c.minStress,0,STRESS_LIMIT);
  for (const key of ["armor","credits","score"]) c[key]=n(v[key]);
  c.implants=normalizeImplants(v.implants);
  c.questPatches=normalizeQuestPatches(v.questPatches);
  c.userSkills=normalizeUserSkills(v.userSkills);
  c.skills=Array.isArray(v.skills) ? [...new Set(v.skills.filter(key=>own(skills,key)))] : [];
  c.gear=Array.isArray(v.gear) ? v.gear.filter(item=>item&&typeof item==="object").map(item=>({
    id:uuid(),key:own(items,item.key)?item.key:"",name:str(item.name,240),desc:str(item.desc,4000),
    qty:n(item.qty,1),price:n(item.price),ammo:n(item.ammo),damageFormula:str(item.damageFormula,40),...weaponDetails(item)
  })) : [];
  c.history=Array.isArray(v.history) ? v.history.slice(0,40).filter(row=>row&&typeof row==="object").map(row=>({
    label:str(row.label,200), mode:str(row.mode,24), result:str(row.result,64), detail:str(row.detail,2000), target:Number.isFinite(row.target)?row.target:null,
    outcome:str(row.outcome,32),terms:Array.isArray(row.terms)?row.terms.slice(0,2).map(value=>n(value,1,20)):[],
    rolledAt:validRollTime(row.rolledAt)?row.rolledAt:null,
    customSkill:str(row.customSkill,150),
    skill:row.skill===""||own(skills,row.skill)?row.skill:null
  })) : [];
  return c;
}

const validRollTime=value=>Number.isSafeInteger(value)&&value>0&&value<=8640000000000000;

const db = new Promise((resolve,reject) => {
  try {
    const req=indexedDB.open("flight-ledger-1e",1);
    req.onupgradeneeded=()=>{
      req.result.createObjectStore("crew",{keyPath:"id"});
      const listing=req.result.createObjectStore("listing",{keyPath:"id"});
      listing.createIndex("recent",["updated","id"]);
    };
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
    req.onblocked=()=>reject(new Error("blocked"));
  } catch (error) { reject(error); }
});

async function readRecord(store,key) {
  const base=await db;
  return new Promise((resolve,reject)=>{
    const req=base.transaction(store).objectStore(store).get(key);
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
}

async function writeRecords(records, deletedId) {
  const base=await db;
  await new Promise((resolve,reject)=>{
    const tx=base.transaction(["crew","listing"],"readwrite");
    tx.oncomplete=resolve;
    tx.onabort=()=>reject(tx.error);
    const full=tx.objectStore("crew"), listing=tx.objectStore("listing");
    if (deletedId) { full.delete(deletedId); listing.delete(deletedId); }
    for (const record of records) {
      full.put(record);
      const {id,updated,role,status,name,generatedName,score,controller,playset}=record;
      listing.put({id,updated,role,status,name,generatedName,score,controller,playset});
    }
  });
  if(deletedId||records.some(record=>record.playset))crewPlaysetRefs=null;
  await mirrorCharacterChanges(records,deletedId);
}

function characterBackup(records) {
  return JSON.stringify({format:"flight-ledger",version:1,characters:records});
}

const pageSize=24;
const visibleCrewMember=character=>character.controller!=="gm"||appMode==="gm";
const normalizeCrewQuery=value=>value.normalize("NFKC").toLowerCase().replace(/ё/g,"е").trim().replace(/\s+/gu," ");
async function readPage(start, search, status, playsetIds) {
  const terms=normalizeCrewQuery(search).split(" ").filter(Boolean);
  const base=await db;
  return new Promise((resolve,reject)=>{
    const range=start ? IDBKeyRange.upperBound(start,true) : null;
    const req=base.transaction("listing").objectStore("listing").index("recent").openCursor(range,"prev");
    const rows=[];
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{
      const cursor=req.result;
      if (!cursor) { resolve({rows,next:null}); return; }
      const c=cursor.value;
      if((playsetIds&&!playsetIds.includes(c.playset?.id??""))||!visibleCrewMember(c)||(status&&status!==c.status)){
        cursor.continue();
        return;
      }
      const haystack=terms.length?normalizeCrewQuery(`${c.name} ${c.generatedName} ${classes[c.role].name} ${c.playset?.name??""} ${c.playset?.characterClass??""}`):"";
      if (terms.every(term=>haystack.includes(term))) {
        if (rows.length===pageSize) { resolve({rows,next:[rows.at(-1).updated,rows.at(-1).id]}); return; }
        rows.push(c);
      }
      cursor.continue();
    };
  });
}

let crewPlaysetRefs;
function readCrewPlaysetRefs() {
  crewPlaysetRefs??=readAllRecords("listing").then(rows=>{
    const sources=new Map();
    for(const row of rows){
      const playset=normalizePlayset(row.playset);
      if(playset)sources.set(playset.id,playset);
    }
    return [...sources.values()];
  }).catch(error=>{crewPlaysetRefs=null;throw error;});
  return crewPlaysetRefs;
}

async function readAllRecords(store) {
  const base=await db;
  return new Promise((resolve,reject)=>{
    const req=base.transaction(store).objectStore(store).getAll();
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
}

const readBackup=()=>readAllRecords("crew");

function diceExpression(raw, mode) {
  const form=raw.trim().toLowerCase().replace(/\s/g,"").replace(/к/g,"d");
  if(form.length>120)return null;
  const match=/^((?:\d{0,3}d\d{1,4}\+)*\d{0,3}d\d{1,4})([+-]\d{1,5})?$/.exec(form);
  if (!match) return null;
  const groups=match[1].split("+").map(part=>{
    const [count,sides]=part.split("d");
    return {count:Number(count||1),sides:Number(sides)};
  });
  const offset=Number(match[2]||0);
  if(groups.some(({count,sides})=>count<1||sides<2||sides>1000)||
     groups.reduce((sum,{count})=>sum+count,0)>100)return null;
  const roll=()=>{
    let total=offset;
    const details=groups.map(({count,sides})=>{
      const faces=Array.from({length:count},()=>sides===100?d100():die(sides));
      total+=faces.reduce((sum,value)=>sum+value,0);
      const values=faces.join(" + ");
      return groups.length===1?values:`${count}d${sides} (${values})`;
    });
    const modifier=offset?` ${offset>0?"+":"−"} ${Math.abs(offset)}`:"";
    return {total,detail:details.join(" + ")+modifier+" = "+total};
  };
  const sets=mode==="normal"?[roll()]:[roll(),roll()];
  const ranked=sets.map(set=>set.total);
  const best=sets[mode==="disadvantage" ? ranked.indexOf(Math.min(...ranked)) : ranked.indexOf(Math.max(...ranked))];
  return {label:form,mode,result:String(best.total),detail:sets.map(set=>set.detail).join(" / "),target:null};
}

const checkRank=(value,target)=>{
  if(value===0) return 3;
  const crit=value%11===0;
  if(value>=90||value>=target) return crit?0:1;
  return crit?3:2;
};
const pairRoll=(roll,mode,rank)=>{
  const rolls=mode==="normal"?[roll()]:[roll(),roll()];
  const values=rolls.map(rank);
  const index=values.indexOf(mode==="disadvantage"?Math.min(...values):Math.max(...values));
  return {rolls, selected:rolls[index]};
};
function makeCheck(key, target, mode) {
  const panic=key==="panic";
  const {rolls,selected}=pairRoll(panic?()=>die(20):d100,mode,panic?v=>v:v=>checkRank(v,target)*100-v);
  const outcome=panic?(selected>target?"panicClear":"panicHit"):["criticalFailure","failure","success","criticalSuccess"][checkRank(selected,target)];
  const format=value=>String(value).padStart(2,"0");
  return {label:key, mode, result:format(selected), detail:rolls.map(format).join(" / "),target,outcome};
}
