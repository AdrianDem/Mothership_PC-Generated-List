const bullsOngoing=["stim","admin","fear","mercy","regroup"];
function bullsDefaults(c){
  const options=[...bullsOptions(c,"combat"),...bullsOptions(c,"damageRoll")];
  return '<details><summary>'+bi("Действующие эффекты|Ongoing effects")+'</summary><p class="muted">'+bi("Отметьте уже полученные эффекты. Они применяются к подходящим броскам, пока вы их не снимете. Таран отмечайте отдельно для каждого броска.|Select received effects. They apply to matching rolls until cleared. Mark ramming separately on each roll.")+'</p>'+
    options.filter(o=>bullsOngoing.includes(o.id)).map(o=>'<label class="check"><input type="checkbox" name="bullsOngoing" value="'+o.id+'" '+(c.bullsOngoing?.includes(o.id)?"checked":"")+'><span>'+esc(o.label)+'</span></label>').join("")+'</details>';
}
Object.assign(words,{
  bullsCharge:"Социальная батарея|Social Battery",bullsLegend:"Легендарность|Legend",
  bullsGear:"Текущая передача|Current gear",bullsArmor:"Броня цели|Target armor",bullsDR:"DR цели|Target DR",
  bullsBlocked:"До конца боя нельзя уходить в долг. Снимите ограничение в навыках после боя.|No borrowing until combat ends. Clear the restriction in Skills after combat."
});
function bullsResources(c){
  if(!isBulls(c?.playset))return "";
  return bullsDefaults(c)+'<div class="grid">'+number("bullsCharge",c.bullsCharge??"",-9999,9999)+
    (bullsClass(c.playset.characterClass)===bullsSkills[0]?number("bullsLegend",c.bullsLegend??0,0,9999):"")+'</div>'+
    (c.bullsLocked?'<label class="check"><input type="checkbox" name="bullsLocked" checked>'+bi("Запрет долга до конца боя|No debt until combat ends")+'</label>':"")+
    (c.bullsCharge==null?'<small>'+bi("Введите остаток батареи. Если поле пустое, при первой трате выпадет 25 + 2d10.|Enter remaining charge or roll 25 + 2d10 on first use.")+'</small>':"");
}
document.addEventListener("change",async e=>{
  const field=e.target;
  if(!field.closest("[data-bulls-resources]")||!isBulls(current?.playset)||!field.checkValidity())return;
  const key=field.name;
  if(key==="bullsOngoing"){
    const values=Array.from(field.closest("details").querySelectorAll("input:checked"),el=>el.value);
    try{await changeCharacter(c=>{c.bullsOngoing=values;},false);}catch(error){report(error);}
    return;
  }
  if(!["bullsCharge","bullsLegend","bullsLocked"].includes(key)||field.value==="")return;
  const value=key==="bullsLocked"?field.checked:Number(field.value);
  try{await changeCharacter(c=>{c[key]=value;},false);}catch(error){report(error);}
});
// A received order is paid by its issuer, never by the receiving character.
function bullsOptions(c,key){
  if(!isBulls(c?.playset)||key==="panic")return [];
  const role=bullsSkills.indexOf(bullsClass(c.playset.characterClass));
  const options=[];
  const add=(id,label,mode="",cost=false)=>options.push({id,label:bi(label),mode,cost});
  if(key==="damageRoll"){
    if(role===7){
      add("ram","Злая езда · таран или ответный таран [+]|Mean driving · ram or counter-ram [+]", "advantage");
      add("gear","Напролом! · после ранения, передача × 10 (1d5)|Break through! · after wounding, gear × 10 (1d5)","",true);
    }
    if(role===8)add("sneak","Коварная атака · игнорировать 3 брони и 3 DR (1d5)|Sneak attack · bypass 3 armor and 3 DR (1d5)","",true);
    add("mercy","Никакого нах милосердия! · урон [+]|No mercy! · damage [+]","advantage");
    add("convoy","Валим по-злому! · таран [+]|Go hard! · ram [+]","advantage");
    add("regroup","Собрались, нах! · исходящий урон [−]|Regroup! · outgoing damage [−]","disadvantage");
    return options;
  }
  if(key==="combat"){
    if(role===6)add("duel","Рэди, стэди, гоу! · встречная проверка от вплотную до средней, автоуспех|Ready, steady, go! · opposed, adjacent to medium, automatic success");
    if(role===7)add("trick","Хитрый выстрел · 20% крита при промахе (1d5)|Trick shot · 20% critical on miss (1d5)","",true);
    add("mark","Я хочу его скальп! · отмеченная цель [+]|I want their scalp! · marked target [+]","advantage");
    add("tracer","Целеуказание! · цель Ганмастера [+]|Target designation! · Gunmaster’s target [+]","advantage");
    add("drone","Дрон-разведчик · прямой огонь [+]|Scout drone · direct fire [+]","advantage");
    add("weak","Эй, смотри! · попадание по технике становится критическим|Hey, look! · hit on vehicle becomes critical");
    add("jam","Помехи · электронное наведение [−]|Jamming · electronic targeting [−]","disadvantage");
  }
  if(key==="combat"||key==="speed")add("stim","Мы тебя обязательно запомним! · стимулятор +15|We’ll remember you! · stimulant +15");
  if(role===5&&key==="intellect")add("trade","Криптоторги · изменить баланс на ±3d10 × 1000|Crypto trading · change balance by ±3d10 × 1000");
  if(role===6)add("ambush","Рэди, стэди, гоу! · проверка внезапности, опасен только критический провал|Ready, steady, go! · surprise only on critical failure");
  add("admin","Администрирование · связь и РЭР/РЭБ [+]|Administration · linked and using SIGINT/EW [+]","advantage");
  add("fear","Запугивание · провалена Мораль [−]|Intimidation · failed morale [−]","disadvantage");
  add("hide","Зоркий глаз · прячусь от Сталкера далеко или экстремально [−]|Eagle eye · hiding from a Stalker at far or extreme range [−]","disadvantage");
  return options;
}
function mountBullsEffects(c,key){
  if(!isBulls(c?.playset)||key==="panic")return;
  const form=modal.querySelector("form"),box=document.createElement("details");
  form.elements.mode.closest("label").after(box);
  const draw=()=>{
    const options=bullsOptions(c,form.elements.checkKey?.value||key);
    const active=options.filter(o=>c.bullsOngoing?.includes(o.id));
    if(active.length)box.open=true;
    box.innerHTML='<summary>'+bi("Эффекты плейсета|Playset effects")+'</summary><p class="muted">'+bi("Отметьте условия этого броска и уже действующие команды. Цена в скобках списывается с батареи.|Select conditions and orders already in effect for this roll. Costs in parentheses use your battery.")+'</p>'+
      options.map(({id,label})=>'<label class="check"><input type="checkbox" name="bullsEffect" value="'+id+'" '+(active.some(o=>o.id===id)?"checked":"")+'><span>'+esc(label)+'</span></label>'+
        (id==="gear"?number("bullsGear",1,1,99):id==="sneak"?number("bullsArmor",0,0,999)+number("bullsDR",0,0,999):"")).join("");
  };
  form.addEventListener("change",e=>{if(e.target.name==="checkKey")draw();});
  draw();
}
function bullsEffect(c,key,data){
  const selected=data.getAll("bullsEffect");
  const effects=bullsOptions(c,key).filter(e=>selected.includes(e.id));
  const has=id=>effects.some(e=>e.id===id);
  const modes=new Set([data.get("mode"),...effects.map(e=>e.mode)]);
  const mode=modes.has("advantage")===modes.has("disadvantage")?"normal":modes.has("advantage")?"advantage":"disadvantage";
  const notes=effects.map(e=>e.label);
  const changes={};
  let bonus=has("stim")?15:0;
  if(has("gear"))bonus+=10*n(data.get("bullsGear"),1,99);
  if(has("sneak")){
    const armor=Math.max(0,n(data.get("bullsArmor"))-3),dr=Math.max(0,n(data.get("bullsDR"))-3);
    bonus-=armor+dr;
    notes.push(t("bullsArmor")+" "+armor+", DR "+dr);
  }
  const cost=effects.filter(e=>e.cost).reduce(sum=>sum+die(5),0);
  if(cost){
    const charge=c.bullsCharge??(25+die(10)+die(10));
    if(c.bullsLocked&&charge<cost){formError("bullsBlocked");return null;}
    changes.bullsCharge=charge-cost;
    notes.push(t("bullsCharge")+" "+charge+" − "+cost+" = "+changes.bullsCharge);
    if(changes.bullsCharge<=0){
      const result=die(10)-changes.bullsCharge;
      notes.push(t("bullsBurnout")+" "+result+" · "+playsetRollDescription({label:"bullsBurnout",result}));
      if(result<=2)changes.bullsCharge=result===1?1:0;
      if(result===9)changes.bullsStressGain=1;
      if(result===2)changes.bullsLocked=true;
    }
  }
  return {mode,bonus,changes,notes,has};
}
function finishBulls(c,row,e){
  if(!isBulls(c?.playset))return;
  const failed=()=>["failure","criticalFailure"].includes(row.outcome);
  if(e.has("duel")&&failed())row.outcome="success";
  if(e.has("ambush"))e.notes.push(row.outcome==="criticalFailure"?bi("Застигнут врасплох|Surprised"):bi("Внезапности нет|Not surprised"));
  if(e.has("trick")&&failed()){
    const chance=die(100);
    e.notes.push("d100 ≤ 20 · "+chance);
    if(chance<=20)row.outcome="criticalSuccess";
  }
  if(e.has("weak")&&!failed())row.outcome="criticalSuccess";
  if(row.label==="combat"&&row.outcome==="criticalSuccess"&&bullsClass(c.playset.characterClass)===bullsSkills[0]){
    e.changes.bullsLegend=n((c.bullsLegend??0)+1,0,9999);
    e.notes.push(t("bullsLegend")+" → "+e.changes.bullsLegend);
  }
  if(e.has("trade")){
    const amount=(die(10)+die(10)+die(10))*1000*(failed()?-1:1);
    e.changes.credits=n(c.credits+amount);
    e.notes.push(t("credits")+" "+c.credits+" "+formulaModifier(amount)+" → "+e.changes.credits);
  }
  row.detail=[row.detail,...e.notes].filter(Boolean).join(" · ");
}
