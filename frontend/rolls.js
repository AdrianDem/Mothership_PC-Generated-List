Object.assign(words,{
  rollTypes:"Типы бросков|Roll types", statRoll:"Проверка характеристики|Stat check",
  saveRoll:"Спасбросок|Save", damageRoll:"Бросок урона|Damage roll", woundRoll:"Бросок ранения|Wound roll",
  otherRoll:"Прочие броски|Other rolls", restRoll:"Испытание отдыха|Rest save", deathRoll:"Испытание смерти|Death save",
  blunt:"Тупая травма|Blunt force", bleeding:"Кровотечение|Bleeding", gunshot:"Огнестрельное ранение|Gunshot",
  fire:"Огонь и взрывы|Fire & explosives", massive:"Увечье и массивная травма|Gore & massive",
  flesh:"Поверхностная рана|Flesh wound", minor:"Лёгкое ранение|Minor injury", major:"Тяжёлое ранение|Major injury",
  lethal:"Угроза смерти|Lethal injury", fatal:"Смертельная травма|Fatal injury",
  deathDelay:"Испытание смерти через 1d10 раундов.|Make a Death Save after 1d10 rounds.",
  deathNow:"Немедленно пройдите испытание смерти.|Make a Death Save immediately.",
  deathCertain:"Гибель без испытания смерти.|Fatal without a Death Save.",
  deathBlind:"Сделайте закрытый бросок. Откройте результат, когда кто-то проверит признаки жизни.|Roll in secret. Reveal when someone checks vital signs.",
  concealed:"Результат скрыт.|Result concealed.", reveal:"Открыть результат|Reveal result",
  deathOut:"Потеря сознания|Unconscious", deathDying:"При смерти|Dying", deathComa:"Кома|Comatose",
  wakeAfter:"Пробуждение через {0} мин. Максимум здоровья снижается на {1}.|Wake in {0} min. Reduce maximum Health by {1}.",
  diesAfter:"Без помощи смерть через {0} раунд(а).|Without aid, death in {0} round(s).",
  comaNote:"Для пробуждения необходимы исключительные меры.|Extraordinary intervention is needed to wake.",
  markDead:"Отметить гибель на листе|Mark deceased on sheet",
  restBased:"Порог отдыха равен самому низкому спасброску.|Rest uses the lowest save.",
  restChange:"Изменение стресса|Stress change", unarmed:"Без оружия|Unarmed", revolver:"Револьвер|Revolver",
  frag:"Осколочная граната|Frag grenade", rollWeapon:"Оружие или формула|Weapon or formula",
  damageFormula:"Формула урона|Damage formula", customFormula:"Своя формула|Custom formula",
  chooseRollCharacter:"Выбрать персонажа|Select character", noRollCharacter:"Свободные броски|Standalone rolls",
  pickRollResult:"Выберите персонажа из списка.|Select a character from the list.",
  moreRollResults:"Уточните имя, чтобы увидеть нужного персонажа.|Narrow the name to find the character you want.",
  rollSelected:"Выбрать|Select", dicePool:"Набор кубиков|Dice pool",
  throwPool:"Бросить набор|Roll pool", emptyPool:"Укажите количество хотя бы для одного типа кубиков.|Enter a quantity for at least one die type.",
  tooManyDice:"В одном броске можно использовать до 100 кубиков.|A roll can contain up to 100 dice.",
  standardExample:"Типовой бросок|Standard roll"
});

Object.assign(items,{
  revolver:["Револьвер|Revolver","weapon",750,"Урон 1d10+1. Огнестрельное ранение.|1d10+1 damage. Gunshot wound.",6],
  frag:["Осколочная граната|Frag grenade","weapon",400,"Урон 3d10. Ранение от взрыва.|3d10 damage. Fire & explosives wound.",1]
});
const damageByItem={revolver:"1d10+1",frag:"3d10",knife:"1d5",cutter:"1d100",crowbar:"1d5"};
const woundTypes=["blunt","bleeding","gunshot","fire","massive"];
const woundEffects=[
  ["Сбивает с ног.|Fall prone.","Выпускаете предмет из рук.|Drop what you are holding.","Касательное попадание сбивает с ног.|A grazing shot drops you to the ground.","Опалённые волосы, +1d5 стресса.|Singed hair and +1d5 Stress.","Тошнота. Следующее действие с помехой.|Nausea imposes Disadvantage on the next action."],
  ["Сбито дыхание. Помеха, пока не отдышитесь.|Disadvantage until your breathing settles.","Союзники на ближней дистанции получают 1 стресс.|Allies at Close range take 1 Stress.","Кровотечение +1.|Increase Bleeding by 1.","Заметный шрам. Минимальный стресс +1.|A conspicuous scar raises minimum Stress by 1.","Заметный шрам. Минимальный стресс +1.|A conspicuous scar raises minimum Stress by 1."],
  ["Повреждена лодыжка. Проверки скорости с помехой.|An ankle injury gives Speed checks Disadvantage.","Кровь мешает видеть. Помеха, пока не протрёте глаза.|Disadvantage until you clear blood from your eyes.","Перелом ребра.|A rib is fractured.","Ожог. Следующее действие с помехой.|A burn imposes Disadvantage on the next action.","Повреждён палец.|A digit is badly injured."],
  ["Сотрясение. Умственные задачи с помехой.|A concussion imposes Disadvantage on mental tasks.","Глубокая рана. Кровотечение +1.|A deep cut increases Bleeding by 1.","Перелом конечности.|A limb is fractured.","Осколочная рана или обширный ожог.|Shrapnel injury or a wide burn.","Тяжёлое повреждение глаз.|Severe eye injuries."],
  ["Перелом ноги или стопы. Проверки скорости с помехой.|A leg or foot fracture gives Speed checks Disadvantage.","Тяжёлый порез. Кровотечение +2.|A serious cut increases Bleeding by 2.","Внутреннее кровотечение +2.|Internal injury increases Bleeding by 2.","Обширные ожоги. Сила −1d10.|Extensive burns lower Strength by 1d10.","Сильное повреждение тканей. Сила −1d10.|Tissue loss lowers Strength by 1d10."],
  ["Перелом руки или кисти. Работа руками с помехой.|An arm or hand fracture imposes Disadvantage on manual tasks.","Потеря пальцев. Кровотечение +3.|Lost digits increase Bleeding by 3.","Пулю нужно извлечь хирургически.|A trapped bullet needs surgery.","Сильный ожог. Тело −2d10.|A severe burn lowers Body by 2d10.","Паралич ниже пояса.|Loss of movement below the waist."],
  ["Перелом ключицы. Проверки силы с помехой.|A collarbone fracture gives Strength checks Disadvantage.","Потеря кисти или стопы. Кровотечение +4.|Loss of a hand or foot increases Bleeding by 4.","Попадание в шею.|The shot hits the neck.","Нужна пересадка кожи. Тело −2d10.|Skin grafts are needed and Body drops by 2d10.","Потеря конечности. Кровотечение +5.|Limb loss increases Bleeding by 5."],
  ["Перелом позвоночника. Все броски с помехой.|A broken back imposes Disadvantage on every roll.","Потеря конечности. Кровотечение +5.|Limb loss increases Bleeding by 5.","Сильная потеря крови. Кровотечение +4.|Severe blood loss increases Bleeding by 4.","Горит конечность, 2d10 урона за раунд.|A burning limb deals 2d10 damage per round.","Сквозная травма. Кровотечение +6.|Impaling injury increases Bleeding by 6."],
  ["Перелом черепа. Все броски с помехой.|A skull fracture imposes Disadvantage on every roll.","Повреждена артерия. Кровотечение +6.|A severed artery increases Bleeding by 6.","Пробита грудная клетка. Кровотечение +5.|An open chest wound increases Bleeding by 5.","Горит всё тело, 3d10 урона за раунд.|Flames engulf the body for 3d10 damage per round.","Тяжёлая рана живота. Кровотечение +7.|A severe abdominal wound increases Bleeding by 7."],
  ["Перелом шеи или позвоночника.|The neck or spine breaks.","Повреждение горла или сердца.|The throat or heart is cut.","Попадание в голову.|The shot strikes the head.","Персонаж в эпицентре огненного взрыва.|The character is engulfed by the blast.","Разрушение головы.|The head is destroyed."]
];

const woundSeverity = value => value===0?"flesh":value<=4?"minor":value<=6?"major":value<=8?"lethal":"fatal";
const woundFollowup = (type,value) => value===9?(type==="massive"?"deathCertain":"deathNow"):value>=7?"deathDelay":"";
function makeWound(type,mode) {
  const {selected,rolls}=pairRoll(()=>die(10)%10,mode,value=>-value);
  return {label:type,result:String(selected),mode,target:null,detail:rolls.join(" / "),outcome:woundSeverity(selected)};
}
function woundDescription(row) {
  const value=Number(row.result), column=woundTypes.indexOf(row.label);
  if(column<0 || !Number.isInteger(value) || value<0 || value>9) return "";
  const followup=woundFollowup(row.label,value);
  return bi(woundEffects[value][column])+(followup?" "+t(followup):"");
}
const fillMessage=(key,...values)=>t(key).replace(/\{(\d+)\}/g,(_,i)=>values[i]);
function makeDeath(value) {
  const outcome=value===0?"deathOut":value<=2?"deathDying":value<=4?"deathComa":"dead";
  const terms=outcome==="deathOut"?[two(),die(5)]:outcome==="deathDying"?[die(5)]:[];
  return {label:"deathRoll",result:String(value),mode:"normal",target:null,detail:"",outcome,terms};
}
function deathDescription(row) {
  if(row.outcome==="deathOut"&&row.terms?.length===2)return fillMessage("wakeAfter",...row.terms);
  if(row.outcome==="deathDying"&&row.terms?.length===1)return fillMessage("diesAfter",...row.terms);
  return row.outcome==="deathComa"?t("comaNote"):"";
}
const restTarget=c=>Math.min(...attributes.slice(4).map(key=>c.stats[key]));
function stressAfter(row,c) {
  if(row.outcome==="failure"||row.outcome==="criticalFailure")return Math.min(STRESS_LIMIT,c.stress+1);
  if(row.label==="restRoll")return Math.max(stressFloor(c),c.stress-Number(row.result)%10);
  return c.stress;
}
function damageValue(formula,strength,mode,modifier=0) {
  let roll;
  if(formula==="str/10")roll={result:Math.floor(strength/10),detail:strength+" / 10",mode,target:null};
  else if(/^\d{1,5}$/.test(formula))roll={result:Number(formula),detail:"",mode,target:null};
  else roll=diceExpression(formula,mode);
  if(!roll)return null;
  const detail=[roll.detail,modifier?t("flatModifier")+" "+formulaModifier(modifier):""].filter(Boolean).join(" · ");
  return {...roll,detail,result:String(Math.max(0,Number(roll.result)+modifier))};
}
function rollDescription(row) {
  return row.label==="deathRoll"?deathDescription(row):woundDescription(row)||playsetRollDescription(row);
}
function rollMenu() {
  const types=["statRoll","saveRoll","damageRoll","woundRoll","panic","otherRoll"];
  const custom=(current?.userSkills??[]).map((x,i)=>x.target?`<button type="button" data-action="userSkillRoll" data-value="${i}">${esc(userSkillLabel(x))}</button>`:"").join("");
  return `<div class="roll-grid">${types.map(key=>button(key,"rollType",key)).join("")}${custom}</div>`;
}
const rollMode=()=>`<label>${t("modifier")}<select name="mode">${modeOptions("normal")}</select></label>`;
const rollCharacterHeading=c=>c?`<p class="muted">${esc(nameOf(c))}</p>`:"";
function updateDiceHistory() {
  if(mainView!=="dice")return;
  $("#free-history").innerHTML=panel("history",history(current?.history||freeRolls));
}
const hiddenDeath=new Map();
async function recordRoll(row, character, applyStress=false, effects=null) {
  row.rolledAt??=Date.now();
  row.skill??="";
  if(character){
    await changeCharacter(record=>{
      if(applyStress)record.stress=stressAfter(row,record);
      if(effects){
        const {bullsStressGain,...changes}=effects.changes;
        if(bullsStressGain)record.stress=Math.min(STRESS_LIMIT,record.stress+bullsStressGain);
        Object.assign(record,changes);
      }
      record.history=[row,...record.history].slice(0,40);
    },false);
    if(mainView==="profile")renderProfile();
  } else freeRolls=[row,...freeRolls].slice(0,40);
  updateDiceHistory();
}
function displayRoll(row,extra="",controls="") {
  modalForm(t(row.label),resultBox(row)+extra+controls,()=>{},"","done");
}

function rollCheck(key,weapon) {
  const c=current, panic=key==="panic", rest=key==="restRoll";
  const choices=key==="statRoll"?attributes.slice(0,4):key==="saveRoll"?attributes.slice(4):null;
  const selector=choices?`<fieldset class="roll-options"><legend>${t(key)}</legend>
    ${choices.map((stat,i)=>`<label class="roll-option"><input type="radio" name="checkKey" value="${stat}" ${i===0?"checked":""}>
      <span>${t(stat)}${c?` <b>${(c.stats[stat]+implantRollBonus(c,stat))}</b>`:""}</span></label>`).join("")}</fieldset>`:"";
  const rating=c?(panic?c.stress:rest?restTarget(c)+implantRollBonus(c,key):c.stats[key]===undefined?undefined:c.stats[key]+implantRollBonus(c,key)):null;
  const manual=!c?number(panic?"stress":"target",panic?2:30,0,panic?STRESS_LIMIT:999):"";
  const skillSelect=c&&!panic&&!rest?`<label>${t("skillBonus")}<select name="skill">${option("","noSkill")}
    ${c.skills.map(id=>option(id,bi(skills[id].name)+" +"+skills[id].bonus)).join("")}${(c.userSkills??[]).map((x,i)=>x.target?"":'<option value="custom-'+i+'">'+esc(userSkillLabel(x))+'</option>').join("")}</select></label>`:"";
  modalForm(weapon?t("weaponAttack")+" · "+itemName(weapon):t(key),rollCharacterHeading(c)+selector+manual+
    (weapon?weaponNotes(weapon)+number("flatModifier",0,-99999,99999):"")+
    (rating!==undefined&&rating!==null?`<p>${t(panic?"stress":"target")} · ${rating}</p>`:"")+
    (c&&!panic&&c.implants?.length?`<p class="muted" id="implant-check-detail"></p>`:"")+
    (rest?`<p class="muted">${t("restBased")}</p>`:"")+skillSelect+rollMode(),async data=>{
    const checkedKey=data.get("checkKey")||key;
    const base=choices&&c?c.stats[checkedKey]+implantRollBonus(c,checkedKey):rating;
    const skillKey=data.get("skill");
    const skill=own(skills,skillKey)?skillKey:"";
    const custom=c?.userSkills?.find((x,i)=>!x.target&&skillKey==="custom-"+i);
    const effects=bullsEffect(c,checkedKey,data);
    if(!effects)return false;
    const target=(custom?.value??0)+effects.bonus+(c?base:n(data.get(panic?"stress":"target"),0,panic?STRESS_LIMIT:999))+(skills[skill]?.bonus||0)+Number(data.get("flatModifier")||0);
    const row=makeCheck(checkedKey,target,effects.mode);
    row.skill=skill;
    if(custom){row.customSkill=userSkillLabel(custom);row.detail+=" · "+row.customSkill;}
    row.detail=[weapon?itemName(weapon):"",row.detail,!panic?implantRollDetail(c,checkedKey):""].filter(Boolean).join(" · ");
    finishBulls(c,row,effects);
    const failed=["failure","criticalFailure"].includes(row.outcome);
    const extra=rest&&c?`<p>${t("restChange")} · ${stressAfter(row,c)-c.stress}</p>`:
      (c&&failed?`<p>${t(c.stress<STRESS_LIMIT?"addStress":"overflow")}</p>`:"");
    await recordRoll(row,c,!panic,effects);
    const controls=(row.outcome==="criticalFailure"?button("panic","check","panic","primary"):"")+
      (row.outcome==="panicHit"?`<p><a target="_blank" rel="noopener" href="https://www.mothershiprpg.ru/rules/panic.html">${t("panicTable")}</a></p>`:"");
    displayRoll(row,extra,controls);
    return false;
  },"","roll");
  mountBullsEffects(c,key);
  const implantHint=$("#implant-check-detail");
  if(implantHint){
    const show=()=>{
      const detail=implantRollDetail(c,modal.querySelector("[name=checkKey]:checked")?.value||key);
      implantHint.textContent=detail?`${t("implants")} · ${detail}`:"";
      implantHint.hidden=!detail;
    };
    modal.querySelector("form").addEventListener("change",show);
    show();
  }
}
function getDamageOptions(c) {
  const gear=c?.gear.flatMap(item=>{
    const formula=item.damageFormula||damageByItem[item.key];
    return formula?[{id:item.id,key:item.key,name:itemName(item),formula,item}]:[];
  })||[];
  const presets=["revolver","frag"].filter(key=>!gear.some(item=>item.key===key))
    .map(key=>({id:key,name:t(key)+" · "+t("standardExample"),formula:damageByItem[key]}));
  return [...gear,...presets,{id:"unarmed",name:t("unarmed"),formula:"str/10"}];
}
function damageRoll(weaponId="") {
  const c=current, variants=getDamageOptions(c);
  modalForm(t("damageRoll"),rollCharacterHeading(c)+`<label>${t("rollWeapon")}<select name="weapon">
    ${variants.map(v=>option(v.id,v.name+" ("+(v.formula==="str/10"?t("strength")+"/10":v.formula)+")",weaponId)).join("")}
    ${option("custom","customFormula")}</select></label>
    <div id="damage-weapon-notes"></div>${implantRollBonus(c,"damageRoll")?`<p>${t("implants")} · ${esc(implantRollDetail(c,"damageRoll"))}</p>`:""}${number("flatModifier",0,-99999,99999)}
    <div id="custom-damage" hidden>${input("damageFormula","1d10","text","maxlength=40")}</div>
    ${c?"":`<div id="unarmed-strength" hidden>${number("strength",30,0,999)}</div>`}`+rollMode(),async data=>{
    const choice=data.get("weapon"), selected=variants.find(v=>v.id===choice);
    const formula=choice==="custom"?String(data.get("damageFormula")).trim():selected.formula;
    const effects=bullsEffect(c,"damageRoll",data);
    if(!effects)return false;
    const row=damageValue(formula,c?.stats.strength??n(data.get("strength"),0,999),effects.mode,effects.bonus+Number(data.get("flatModifier"))+implantRollBonus(c,"damageRoll"));
    if(!row){formError("invalidDice");return false;}
    row.detail=[row.detail,implantRollDetail(c,"damageRoll")].filter(Boolean).join(" · ");
    row.label=choice==="unarmed"?"unarmed":selected?.name||"damageRoll";
    finishBulls(c,row,effects);
    await recordRoll(row,c,false,effects);
    displayRoll(row);
    return false;
  },"","roll");
  mountBullsEffects(c,"damageRoll");
  const picker=modal.querySelector("[name=weapon]");
  const update=()=>{
    $("#custom-damage").hidden=picker.value!=="custom";
    if(!c)$("#unarmed-strength").hidden=picker.value!=="unarmed";
    $("#damage-weapon-notes").innerHTML=weaponNotes(variants.find(value=>value.id===picker.value)?.item);
  };
  picker.addEventListener("change",update);
  update();
}
function woundRoll() {
  const c=current;
  modalForm(t("woundRoll"),`<label>${t("woundRoll")}<select name="wound">${woundTypes.map(key=>option(key)).join("")}</select></label>`+rollMode(),
    async data=>{
      const row=makeWound(data.get("wound"),data.get("mode"));
      await recordRoll(row,c);
      const followup=woundFollowup(row.label,Number(row.result));
      displayRoll(row,"",followup==="deathNow"?button("deathRoll","rollType","deathRoll"):"");
      return false;
    },"","roll");
}
function deathRoll() {
  const c=current;
  const id=c?.id??null;
  if(hiddenDeath.has(id)){concealDeath(c);return;}
  modalForm(t("deathRoll"),`<p>${t("deathBlind")}</p>`,()=>{
    hiddenDeath.set(id,{...makeDeath(die(10)%10),rolledAt:Date.now()});
    concealDeath(c);
    return false;
  },"","roll");
}
function concealDeath(c) {
  const id=c?.id??null, row=hiddenDeath.get(id);
  modalForm(t("deathRoll"),`<p>${t("concealed")}</p>`,async()=>{
    await recordRoll(row,c);
    hiddenDeath.delete(id);
    const mark=c&&row.outcome==="dead"?button("markDead","markDead","","danger"):"";
    displayRoll(row,"",mark);
    return false;
  },"","reveal");
}
function routeRoll(type) {
  if(type==="damageRoll") damageRoll();
  else if(type==="woundRoll") woundRoll();
  else if(type==="deathRoll") deathRoll();
  else if(type==="otherRoll") modalForm(t(type),`<div class="roll-grid">${button("restRoll","rollType","restRoll")}${button("deathRoll","rollType","deathRoll")}</div>`,()=>{},"","done");
  else rollCheck(type);
}

async function pickRollCharacter() {
  const playsetIds=activePlaysetIds();
  const initial=await readPage(null,"","",playsetIds);
  modalForm(t("chooseRollCharacter"),`<label>${t("search")}<input type="search" id="roll-crew-query" autocomplete="off"></label>
    <label>${t("crew")}<select name="character" id="roll-crew-options" size="5"></select></label>
    <small id="roll-crew-status" class="muted" role="status" hidden></small>`,async ()=>{
    clearTimeout(timer);
    if(renderedQuery!==query()&&!await refresh(query()))return false;
    if(!select.value){
      if(select.options.length>1)formError("pickRollResult");
      return false;
    }
    const selected=await readRecord("crew",select.value);
    if(!selected||!visibleCrewMember(selected)||!matchesActivePlayset(selected.playset)){formError("nothing");return false;}
    current=selected;
    renderDice();
  },`<button type="button" id="unlinked-rolls">${t("noRollCharacter")}</button>`,"rollSelected");
  const queryInput=$("#roll-crew-query"),select=$("#roll-crew-options"),status=$("#roll-crew-status");
  const error=$("#form-error"),query=()=>normalizeCrewQuery(queryInput.value);
  let timer,revision=0,renderedQuery="";
  function showResults({rows,next},filter) {
    const exact=filter?rows.filter(c=>normalizeCrewQuery(nameOf(c))===filter):[];
    const selected=filter?(exact.length===1?exact[0].id:rows.length===1?rows[0].id:""):
      (rows.find(c=>c.id===current?.id)?.id??(rows.length===1?rows[0].id:""));
    select.innerHTML=`<option value="" disabled ${selected?"":"selected"}>${t(rows.length?"pickRollResult":"nothing")}</option>`+
      rows.map(c=>option(c.id,`${nameOf(c)} · ${characterClassName(c)}`,selected)).join("");
    select.disabled=!rows.length;
    status.textContent=next?t("moreRollResults"):"";
    status.hidden=!next;
    renderedQuery=filter;
  }
  async function refresh(filter) {
    const id=++revision;
    const found=await readPage(null,filter,"",playsetIds);
    if(id!==revision||!queryInput.isConnected||!modal.open||query()!==filter)return false;
    showResults(found,filter);
    return true;
  }
  showResults(initial,"");
  queryInput.addEventListener("input",()=>{
    clearTimeout(timer);
    revision++;
    error.hidden=true;
    select.disabled=true;
    renderedQuery=null;
    status.textContent=t("loading");
    status.hidden=false;
    timer=setTimeout(()=>refresh(query()).catch(report),140);
  });
  select.addEventListener("change",()=>{error.hidden=true;});
  $("#unlinked-rolls").onclick=()=>{clearTimeout(timer);current=null;renderDice();modal.close();};
}
