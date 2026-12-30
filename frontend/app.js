Object.assign(words,{
  honorificCustom:"Своё обращение или звание|Custom title or rank",honorificUnspecified:"Не указано|Not specified",
  honorificTitles:"Обращения|Titles",honorificRanks:"Звания|Ranks",
  pronounsCustom:"Другие местоимения|Custom pronouns",pronounsUnspecified:"Не указаны|Not specified",
  done:"Готово|Done", generateName:"Сгенерировать имя|Generate name", downloadPdf:"Скачать PDF|Download PDF", pdfError:"Не удалось сохранить PDF.|Could not save the PDF.",
  setup:"Параметры персонажа|Character setup", skillsDefault:"Стартовые навыки|Starting skills",
  join:"Загрузить карту по коду|Load map from code", share:"Код карты|Map code",
  pasteCode:"Вставьте код карты|Paste a map code", copyCode:"Скопировать код|Copy code", downloadCode:"Скачать код в TXT|Download code as TXT", mapCodeFile:"Загрузить код из TXT|Load code from TXT",
  failedCopy:"Выделите код и скопируйте вручную.|Select and copy the code manually.", copied:"Код скопирован|Code copied",
  shareHelp:"Код содержит план, сетку и жетоны. Игроки увидят снимок карты на момент создания кода. Для обновления отправьте новый код.|The code contains the image, grid, and tokens. Players see a snapshot from when you made the code. Send a new code to share updates.",
  wrongCode:"Проверьте, что код скопирован целиком.|Make sure the entire code was copied.",
  crewActions:"Действия персонажа|Character actions", crewImport:"Импортировать JSON|Import JSON"
});

function modalForm(title,content,onSubmit,extra="",submit="save",submitClass="primary") {
  modal.innerHTML=`<form><h2>${esc(title)}</h2>${content}<div id="form-error" class="muted" role="status" hidden></div>
    <div class="actions"><button type="submit" class="${submitClass}">${t(submit)}</button>${button("cancel","close")}${extra}</div></form>`;
  if(!modal.open) modal.showModal();
  modal.querySelector("form").onsubmit=async event=>{
    event.preventDefault();
    const form=event.currentTarget, submitter=event.submitter;
    if(submitter?.disabled) return;
    if(submitter) submitter.disabled=true;
    try {
      const result=await onSubmit(new FormData(form),form);
      if(result!==false && form.isConnected) modal.close();
    } catch(error) { report(error); }
    finally { if(submitter) submitter.disabled=false; }
  };
}
function formError(key) {
  const box=$("#form-error");
  box.hidden=false;
  box.textContent=t(key);
}
function nameField(value) {
  return `<div class="name-field">${input("name",value,"text","maxlength=120")}
    ${button("generateName","generateName")}</div>`;
}
function demographicFields(c) {
  return input("age",c.age,"number",'min="0" max="999" step="1"')
    +`<label>${t("gender")}<select name="gender">${option("","genderUnspecified",c.gender)}
      ${Object.entries(characterGenders).map(([key,label])=>option(key,label,c.gender)).join("")}</select></label>`;
}
const honorificGroups={
  honorificTitles:["Mr.","Ms.","Mrs.","Miss","Mx.","Dr.","Prof."],
  honorificRanks:["Pvt.","Cpl.","Sgt.","Lt.","Cpt.","Maj.","Col.","Cmdr."]
};
const honorificOptions=Object.values(honorificGroups).flat();
const quickHonorifics={male:"Mr.",female:"Ms.",nonbinary:"Mx."};

function readCharacterIdentity(c,data) {
  const honorific=data.get("honorificChoice");
  c.honorific=honorificOptions.includes(honorific)?honorific:
    honorific==="custom"?str(String(data.get("honorific")??"").trim(),240):"";
  const choice=data.get("pronounChoice");
  c.pronounPreset=normalizePronounPreset(choice);
  c.pronouns=c.pronounPreset?bi(pronounPresets[c.pronounPreset]):
    choice==="custom"?str(String(data.get("pronouns")??"").trim(),240):"";
}

function characterIdentityFields(c) {
  const honorific=c.honorific??"";
  const titleChoice=honorificOptions.includes(honorific)?honorific:honorific?"custom":"";
  const pronounChoice=normalizePronounPreset(c.pronounPreset)||(c.pronouns?"custom":"");
  const select=(name,label,empty,custom,choice,options,value)=>`<label>${t(label)}<select name="${name}Choice" aria-controls="custom-${name}">
      ${option("",empty,choice)}${options}${option("custom",custom,choice)}</select></label>
    <label id="custom-${name}" ${choice==="custom"?"":"hidden"}>${t(custom)}
      <input name="${name==="pronoun"?"pronouns":name}" value="${esc(choice==="custom"?value:"")}" maxlength="240" ${choice==="custom"?"":"disabled"}></label>`;
  const titles=Object.entries(honorificGroups).map(([label,entries])=>
    `<optgroup label="${esc(t(label))}">${entries.map(entry=>option(entry,entry,titleChoice)).join("")}</optgroup>`).join("");
  return select("honorific","honorific","honorificUnspecified","honorificCustom",titleChoice,titles,honorific)+
    select("pronoun","pronouns","pronounsUnspecified","pronounsCustom",pronounChoice,
      bilingualOptions(Object.entries(pronounPresets),pronounChoice),c.pronouns);
}

function connectIdentityFields(form) {
  for(const name of ["honorific","pronoun"]){
    const choice=form.elements[name+"Choice"];
    const custom=form.querySelector("#custom-"+name);
    const field=custom.querySelector("input");
    choice.addEventListener("change",()=>{
      const enabled=choice.value==="custom";
      custom.hidden=!enabled;
      field.disabled=!enabled;
      if(enabled)field.focus();
    });
  }
}

function readDemographics(c,data) {
  c.age=normalizeAge(data.get("age"));
  c.gender=normalizeGender(data.get("gender"));
}
function readCreationName(character,form) {
  const field=form.elements.name;
  character.generatedName=field.dataset.autoName??"";
  character.name=character.generatedName?"":field.value.trim();
}

function connectCreationName(form,character) {
  const field=form.elements.name,gender=form.elements.gender;
  if(character?.generatedName)field.dataset.autoName=character.generatedName;
  field.addEventListener("input",()=>{delete field.dataset.autoName;});
  gender?.addEventListener("change",()=>{
    if(!field.dataset.autoName)return;
    const pair=generateName(field.value,gender.value);
    field.dataset.autoName=pair;
    field.value=bi(pair);
  });
}

async function createQuickCharacter(playset) {
  const c=draftCharacter(pick(classKeys),pick(coreStats));
  if(playset)c.playset={...playset,characterClass:isBulls(playset)?bi(pick(bullsSkills)[0]):playset.characterClass};
  c.gender=pick(Object.keys(characterGenders));
  c.honorific=quickHonorifics[c.gender];
  c.age=19+die(41);
  c.generatedName=generateName("",c.gender);
  c.pronounPreset=c.gender;
  c.pronouns=characterPronouns(c);
  c.appearance=randomAppearance(c);
  try{await refreshGeneratedPortrait(c);}
  catch{delete c.appearance;notify("portraitError");}
  await openNew(c);
}

function stressFields(c,current=c.stress) {
  return number("minStress",c.minStress,0,STRESS_LIMIT)
    +input("stressCurrent",current,"number",`min="0" max="${STRESS_LIMIT}" step="1"`);
}
function readStressFields(record,data) {
  record.minStress=n(data.get("minStress"),0,STRESS_LIMIT);
  record.stress=n(data.get("stressCurrent"),0,STRESS_LIMIT);
}
function readCredits(data) {
  return n(String(data.get("credits")).replace(/,/g,""));
}
function formatCreditField(field) {
  const before=field.value;
  if(!/^[0-9,   ]*$/u.test(before))return;
  const digits=before.replace(/[^0-9]/g,"");
  if(digits.length>9)return;
  const formatted=digits ? formatCredits(Number(digits)) : "";
  if(formatted===before)return;
  const trailingDigits=before.slice(field.selectionStart).replace(/[^0-9]/g,"").length;
  let index=formatted.length;
  for(let left=trailingDigits;left>0&&index>0;) {
    if(formatted[--index]!==",")left--;
  }
  if(formatted[index-1]===",")index--;
  field.value=formatted;
  field.setSelectionRange(index,index);
}
let draft=null;
let draftBoost;
let readDraftPortrait;
function setupCharacter(custom=false,playset=null) {
  const role=classKeys[0], stat=attributes[0];
  const options=`<label>${t(playset?"playsetBaseClass":"role")}<select name="role" id="create-role">${classOptions(role)}</select></label>
    <label id="boost-label" hidden>${t("classAdjust")}<select name="boost">${coreStats.map(key=>option(key,key,stat)).join("")}</select></label>`;
  modalForm(t(custom?"manual":"guided"),`${playset?`<p>${t("playset")} · <strong dir="auto">${esc(playset.name)}</strong></p>`:""}${nameField("")}${options}
    <p class="muted">${t(custom?"manualHelp":"randomHelp")}</p>`,(data,form)=>{
    draftBoost=data.get("boost");
    draft=draftCharacter(data.get("role"),draftBoost,custom);
    if(playset)draft.playset={...playset};
    readCreationName(draft,form);
    reviewCharacter(draft,custom);
    return false;
  },"","next");
  connectCreationName(modal.querySelector("form"));
  $("#create-role").addEventListener("change",event=>{
    $("#boost-label").hidden=custom||!classes[event.target.value].choice;
  });
}
function readManualStats(data) {
  return Object.fromEntries(attributes.map(key=>[key,n(data.get(key),0,999)]));
}
function creationIssues(character,data,custom) {
  if(custom&&character.playset)return [];
  const {role}=character;
  const values=custom?startingStatIssues(role,readManualStats(data)):[];
  const issues=values.length?[fillMessage("startingStatsIssue",values.map(t).join(", "))]:[];
  const health=Number(data.get("maxHealth")), credits=readCredits(data);
  if(health<11||health>20)issues.push(t("startingHealthRule"));
  if(Number(data.get("maxWounds"))!==classes[role].wounds)issues.push(fillMessage("startingWoundsRule",classes[role].wounds));
  if(credits<20||credits>200||credits%10)issues.push(t("startingCreditsRule"));
  const selected=data.getAll("startingSkill");
  if(!matchesStartingSkills(role,selected))issues.push(t("startingSkillsIssue"));
  const missing=missingSkillPrerequisites(selected);
  if(missing.length)issues.push(fillMessage("startingPrerequisitesIssue",missing.map(key=>bi(skills[key].name)).join(", ")));
  return issues;
}
function reviewCharacter(c,custom,currentStress="") {
  const manualPlayset=custom&&c.playset;
  const group=(key,content)=>`<fieldset class="creation-section"><legend>${t(key)}</legend>${content}</fieldset>`;
  const scoreFields=keys=>`<div class="grid">${keys.map(key=>custom?number(key,c.stats[key],0,999):input(key,c.stats[key],"number","readonly")).join("")}</div>`;
  const note=text=>text?`<p class="muted">${text}</p>`:"";
  const pdf=c.playset?`<div class="actions"><strong dir="auto">${esc(c.playset.name)}</strong>${button("playsetSavePdf","playsetSave",c.playset.id)}</div>`:"";
  const formBody=`${pdf}${note(manualPlayset?t("playsetManualHelp"):bi(classes[c.role].name)+" · "+bi(classes[c.role].trauma))}
    ${group("details",`${nameField(c.name||(c.generatedName?bi(c.generatedName):""))}<div class="grid">${manualPlayset||isBulls(c.playset)?playsetClassField(c):""}${characterIdentityFields(c)}${demographicFields(c)}</div>
      <label class="portrait-toggle"><input type="checkbox" name="makePortrait" aria-controls="creation-portrait" ${c.appearance?"checked":""}>${t("portraitCreate")}</label>
      <div id="creation-portrait" hidden></div>`)}
    ${group("status",`${note(manualPlayset?"":t("startingHealthRule")+" "+fillMessage("startingWoundsRule",classes[c.role].wounds))}
      <div class="grid">${number("maxHealth",c.maxHealth,1,999)}${number("maxWounds",c.maxWounds,0,999)}${stressFields(c,currentStress)}</div>`)}
    ${group("stats",`${note(manualPlayset?"":t(custom?"manualHelp":"startingRollHelp")+" "+t("startingStatsRule"))}${scoreFields(coreStats)}`)}
    ${group("saves",`${note(manualPlayset?"":t("startingSavesRule"))}${scoreFields(attributes.slice(4))}`)}
    ${classSkillsPanel(c,true)}${userSkillsPanel(c,true)}<details class="starting-skills"><summary><strong>${t("skillsDefault")}</strong> <span class="muted" data-skill-count>${c.skills.length}</span></summary>
    ${note((manualPlayset?"":t("startingSkills_"+c.role)+" ")+t("skillsHelp"))}${skillChecklist(c,true)}</details>
    ${group("gear",`${note(manualPlayset?"":t("startingCreditsRule")+" "+t("startingGearRule"))}${creditInput(c.credits)}${startingGearMarkup(c)}`)}
    <div id="custom-stats-warning" hidden><p><strong>${t("startingOutliers")}</strong></p><ul id="custom-stats-help"></ul>
      <label class="portrait-toggle"><input type="checkbox" name="confirmCustomStats" aria-describedby="custom-stats-help">${t("confirmCustomStats")}</label></div>`;
  modalForm(t("setup"),formBody,async (data,form)=>{
    if(creationIssues(c,data,custom).length&&!data.has("confirmCustomStats")){formError("startingOutliers");return false;}
    try {Object.assign(c,readDraftPortrait());}
    catch {formError("portraitError");return false;}
    readCreationName(c,form);
    readDemographics(c,data);
    readCharacterIdentity(c,data);
    if(manualPlayset||isBulls(c.playset))c.playset.characterClass=normalizePlaysetName(data.get("playsetClass"));
    c.userSkills=readUserSkills(data);
    c.skills=data.getAll("startingSkill");
    assignStartingGear(c,c.gear,data);
    if(custom) c.stats=readManualStats(data);
    c.maxHealth=n(data.get("maxHealth"),1,999); c.health=c.maxHealth;
    c.maxWounds=n(data.get("maxWounds"),0,999); c.credits=readCredits(data);
    readStressFields(c,data);
    if(!c.name&&!c.generatedName)c.generatedName=generateName("",c.gender);
    await openNew(c);
  },custom?"":button("reroll","reroll","","",`data-role="${c.role}"`),"create");
  const form=modal.querySelector("form");

  connectCreationName(form,c);
  connectIdentityFields(form);
  readDraftPortrait=connectCreationPortrait(form,c);
  connectStartingGear(form.querySelector(".starting-gear"),c);
  const warning=form.querySelector("#custom-stats-warning");
  const confirm=form.elements.confirmCustomStats;
  const refreshIssues=()=>{
    const data=new FormData(form), issues=creationIssues(c,data,custom);
    warning.hidden=issues.length===0;
    confirm.required=issues.length>0;
    warning.querySelector("ul").innerHTML=issues.map(issue=>`<li>${esc(issue)}</li>`).join("");
    form.querySelector("[data-skill-count]").textContent=data.getAll("startingSkill").length;
    if(!issues.length)confirm.checked=false;
  };
  form.addEventListener("input",event=>{
    if(attributes.includes(event.target.name)||["credits","maxHealth","maxWounds","startingSkill"].includes(event.target.name)) {
      confirm.checked=false;
      refreshIssues();
    }
  });
  refreshIssues();
  for(const field of modal.querySelectorAll('input[type="number"][required], input[name="credits"]')) {
    field.addEventListener("focus",()=>{
      if(field.value!=="0")return;
      // An untouched zero still counts as zero when submitting from this field.
      field.required=false;
      field.value="";
    });
    field.addEventListener("blur",()=>{
      if(field.required)return;
      if(field.value===""&&!field.validity.badInput)field.value="0";
      field.required=true;
    });
  }
}
async function openNew(record) {
  if(isBulls(record.playset))record.bullsCharge??=25+die(10)+die(10);
  await persist(record,false);
  current=record; mainView="profile";tab="sheet";catalogQuery="";crewPages.clear();
  render({top:true});
}
async function persist(record,repaint=true) {
  record.updated=Date.now();
  await writeRecords([record]);
  current=record;
  if(repaint&&mainView==="profile") renderProfile();
}
let characterWrites=Promise.resolve();
function changeCharacter(change,repaint=true) {
  const id=current.id;
  const task=characterWrites.then(async()=>{
    const active=current?.id===id;
    const source=active?current:await readRecord("crew",id);
    if(!source)return;
    const record=structuredClone(source);
    await change(record);
    record.updated=Date.now();
    await writeRecords([record]);
    if(current?.id===id){
      current=record;
      if(repaint&&mainView==="profile")renderProfile();
    }
  });
  characterWrites=task.catch(()=>{});
  return task;
}
function editDetails() {
  const c=current;
  modalForm(t("details"),`<div class="grid">${input("name",c.name||nameOf(c),"text","maxlength=120")}
    ${c.playset?playsetClassField(c):""}
    ${characterIdentityFields(c)}${input("player",c.player)}${demographicFields(c)}
    <label>${t("status")}<select name="status">${statuses.map(key=>option(key,key,c.status)).join("")}</select></label>
    ${number("maxHealth",c.maxHealth,1,999)}${number("maxWounds",c.maxWounds,0,999)}
    ${stressFields(c)}${number("score",c.score)}
    ${number("armor",c.armor)}${creditInput(c.credits)}</div><div class="grid">${attributes.map(key=>number(key,c.stats[key],0,999)).join("")}</div>
    <p class="muted">${t("portraitHelp")}</p><div class="actions">${button("portrait","portrait")}${c.portrait?button("clearPortrait","clearPortrait"):""}</div>`,
    async data=>{
      await changeCharacter(async record=>{
        for(const key of ["name","player"]) {
          const value=String(data.get(key)).trim();
          if(key!=="name"||value!==nameOf(c)) record[key]=str(value,120);
        }
        record.status=data.get("status");
        readDemographics(record,data);
        readCharacterIdentity(record,data);
        if(record.playset)record.playset.characterClass=normalizePlaysetName(data.get("playsetClass"));
        if(record.age!==c.age||record.gender!==c.gender)await refreshGeneratedPortrait(record);
        record.maxHealth=n(data.get("maxHealth"),1,999);record.health=Math.min(record.health,record.maxHealth);
        record.maxWounds=n(data.get("maxWounds"),0,999);record.wounds=Math.min(record.wounds,record.maxWounds);
        readStressFields(record,data);
        record.credits=readCredits(data);
        for(const key of ["score","armor"])record[key]=n(data.get(key));
        for(const key of attributes)record.stats[key]=n(data.get(key),0,999);
      });
    },button("duplicate","duplicate")+button("remove","delete","","danger"));
  connectIdentityFields(modal.querySelector("form"));
}
function confirmCharacterDeletion(c) {
  modalForm(t("removeQuestion"),`<p><strong dir="auto">${esc(nameOf(c))}</strong></p>`,()=>{
    const task=characterWrites.then(async()=>{
      await writeRecords([],c.id);
      if(current?.id===c.id) {
        current=null;
        if(mainView==="profile") {
          mainView="crew";crewPages.clear();render({top:true});
          return;
        }
      }
      if(mainView==="crew") {
        crewPages.clear();
        await loadCrew();
      }
    });
    characterWrites=task.catch(()=>{});
    return task;
  },"","remove","danger");
  modal.querySelector('[data-action="close"]').focus();
}
function editItem(id) {
  const item=current.gear.find(value=>value.id===id)||newItem();
  const existing=Boolean(id);
  modalForm(t("item"),`${input("name",existing?itemName(item):"","text","required maxlength=120")}
    <div class="grid">${inventoryNumber("quantity",item.qty)}${inventoryNumber("ammo",item.ammo)}${inventoryNumber("price",item.price)}</div>
    ${input("damageFormula",item.damageFormula||damageByItem[item.key]||"","text","maxlength=40")}
    ${damageBuilderMarkup()}${weaponFields(item)}
    <label>${t("notes")}<textarea name="desc" maxlength="4000">${esc(item.desc)}</textarea></label>`,
    async data=>{
      const damageFormula=String(data.get("damageFormula")).trim();
      if(damageFormula&&!damageValue(damageFormula,30,"normal")){formError("invalidDice");return false;}
      const weaponMagazine=readInventoryNumber(data,"weaponMagazine"),weaponLoaded=readInventoryNumber(data,"weaponLoaded");
      if(weaponLoaded>weaponMagazine){formError("wrongMagazine");return false;}
      const weapon=weaponDetails({...Object.fromEntries(data),weaponMagazine,weaponLoaded});
      await changeCharacter(record=>{
      const updated={...item,...weapon,damageFormula,name:String(data.get("name")).trim(),desc:String(data.get("desc")).trim(),qty:Math.max(1,readInventoryNumber(data,"quantity")),
        ammo:readInventoryNumber(data,"ammo"),price:readInventoryNumber(data,"price")};
      if(item.key&&updated.name===itemName(item)) updated.name=item.name;
      record.gear=existing?record.gear.map(value=>value.id===id?updated:value):[...record.gear,updated];
    });},existing?button("remove","deleteItem",id,"danger"):"");
  connectDamageBuilder(modal.querySelector("form"));
}
function moveVitals(operation) {
  modalForm(t(operation),number("amount",1,1,9999),async data=>{
    await changeCharacter(record=>{
      const amount=n(data.get("amount"),1,9999);
      if(operation==="heal") {record.health=Math.min(record.maxHealth,record.health+amount);return;}
      let result=record.health-amount;
      while(result<0&&record.wounds<record.maxWounds) {
        record.wounds++;
        result+=record.maxHealth;
      }
      record.health=Math.max(0,result);
      if(record.wounds>=record.maxWounds)record.health=0;
    });
  });
}
function download(name,value,mime) {
  const url=URL.createObjectURL(new Blob([value],{type:mime}));
  const link=document.createElement("a");
  link.href=url; link.download=name; link.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function backup(records) {
  download("flight-ledger-"+(records.length===1?"character":"backup")+".json",
    characterBackup(records),"application/json");
}
function printCharacter() {
  const c=current;
  const line=(key,value)=>value!==""?`<p><b>${t(key)}</b> · ${esc(value)}</p>`:"";
  $("#print-sheet").innerHTML=`<h1>${esc(nameOf(c))}</h1><p>${esc(characterClassName(c))} · ${t(c.status)} · Mothership 1e</p>
  ${line("playset",c.playset?.name??"")}${line("player",c.player)}${line("honorific",c.honorific)}${line("pronouns",characterPronouns(c))}${line("age",c.age??"")}${line("gender",characterGenderLabel(c))}<h2>${t("stats")} / ${t("saves")}</h2><div class="print-grid">
  ${attributes.map(key=>line(key,c.stats[key])).join("")}</div><h2>${t("numbers")}</h2><div class="print-grid">
  ${line("health",c.health+"/"+c.maxHealth)}${line("wounds",c.wounds+"/"+c.maxWounds)}${line("stress",c.stress+" / "+t("minStress")+" "+c.minStress)}
  ${line("armor",c.armor)}${line("credits",formatCredits(c.credits))}${line("score",c.score)}</div><h2>${t("trauma")}</h2><p>${bi(classes[c.role].trauma)}</p>
  <h2>${t("skills")}</h2>${[...userSkillLines(c),...playsetSkillLines(c)].map(line=>`<p>${esc(line)}</p>`).join("")}<p>${c.skills.map(key=>bi(skills[key].name)+" +"+skills[key].bonus).join(", ")}</p><h2>${t("gear")}</h2>
  ${c.gear.map(item=>`<p>${esc(itemName(item))} ×${item.qty}${item.ammo?" · "+t("ammo")+" "+item.ammo:""}</p>`).join("")}
  ${(c.implants??[]).map(item=>line("implants",implantSheetLine(item))).join("")}
  ${(c.questPatches||[]).map(patch=>line("questPatches",[patch.name,patch.desc].filter(Boolean).join(" · "))).join("")}
  ${line("conditions",c.conditions)}${line("training",c.training)}${line("trinket",c.trinket||(c.trinketPair?bi(c.trinketPair):""))}
  ${line("patch",c.patch||(c.patchPair?bi(c.patchPair):""))}${line("notes",c.notes)}`;
  window.print();
}

async function makeMapCode(board) {
  const source=new Blob([JSON.stringify({format:"flight-ledger-map",version:1,board})]);
  const compressed=typeof CompressionStream!=="undefined";
  const payload=new Uint8Array(await (compressed?
    new Response(source.stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer():source.arrayBuffer()));
  const pieces=[];
  for(let i=0;i<payload.length;i+=16000)pieces.push(String.fromCharCode(...payload.subarray(i,i+16000)));
  return (compressed?"FLM1G.":"FLM1J.")+btoa(pieces.join("")).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");
}
async function decodeMapCode(input) {
  const match=/^FLM1([GJ])\.([\w-]+)$/.exec(input.trim().replace(/\s/g,""));
  if(!match||match[2].length>16000000)throw Error("code");
  const encoded=atob(match[2].replace(/-/g,"+").replace(/_/g,"/"));
  const bytes=Uint8Array.from(encoded,char=>char.charCodeAt(0));
  const stream=new Blob([bytes]).stream();
  const decoded=match[1]==="G"?stream.pipeThrough(new DecompressionStream("gzip")):stream;
  const reader=decoded.getReader(), chunks=[];
  let size=0;
  try {
    for(let result=await reader.read();!result.done;result=await reader.read()) {
      size+=result.value.byteLength;
      if(size>24000000)throw Error("size");
      chunks.push(result.value);
    }
  } finally { await reader.cancel(); }
  const parsed=JSON.parse(await new Blob(chunks).text());
  if(parsed.format!=="flight-ledger-map"||parsed.version!==1)throw Error("format");
  return normalizeMap(parsed.board);
}
let activeMapCode="";
async function shareCode() {
  activeMapCode=await makeMapCode(await playerMapSnapshot(map));
  modalForm(t("share"),`<p>${t("shareHelp")} ${map.fog||map.tokens.some(token=>token.hidden)?t("fogPlayerCode"):""}</p><textarea id="map-code" aria-label="${t("share")}" rows="5" spellcheck="false" readonly>${activeMapCode}</textarea>
    <div class="actions">${button("copyCode","copyCode","","primary")}${button("downloadCode","downloadCode")}</div>`,()=>{},"","done");
}
function joinCode() {
  modalForm(t("join"),`<label>${t("pasteCode")}<textarea name="mapCode" rows="6" spellcheck="false" required></textarea></label>`,
    async data=>{
      let board;
      try { board=await decodeMapCode(data.get("mapCode")); }
      catch {formError("wrongCode");return false;}
      selectedToken="";mapZoom=1;brush="";
      await updateMap(board,true);
      notify("imported","1");
    },button("mapCodeFile","mapCodeFile"),"import");
}

const picker=$("#picker");
let fileTask=null;
function chooseFile(accept,task) {
  picker.accept=accept;picker.value="";fileTask=task;picker.click();
}
async function imageData(file,max,square=false) {
  if(!/^image\/(png|jpeg|gif|webp|avif)$/i.test(file.type)) throw Error("type");
  const source=URL.createObjectURL(file);
  try {
    const image=new Image();
    image.src=source;
    await image.decode();
    const edge=square?Math.min(image.naturalWidth,image.naturalHeight):Math.max(image.naturalWidth,image.naturalHeight);
    const scale=Math.min(1,max/edge);
    const canvas=document.createElement("canvas");
    const width=square?edge:image.naturalWidth,height=square?edge:image.naturalHeight;
    canvas.width=Math.max(1,Math.round(width*scale)); canvas.height=Math.max(1,Math.round(height*scale));
    const ctx=canvas.getContext("2d",{alpha:false});
    ctx.fillStyle="#151f20";ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(image,(image.naturalWidth-width)/2,(image.naturalHeight-height)/2,width,height,0,0,canvas.width,canvas.height);
    return canvas.toDataURL("image/jpeg",.84);
  } finally {URL.revokeObjectURL(source);}
}

picker.addEventListener("change",async()=>{
  const file=picker.files[0], task=fileTask;
  fileTask=null;
  if(!file||!task)return;
  try{await task(file);}catch(error){report(error);}
});
async function importCharacters(file) {
  let records;
  try {
    const data=JSON.parse(await file.text());
    if(data.format!=="flight-ledger"||data.version!==1||!Array.isArray(data.characters))throw Error("format");
    records=data.characters.map(normalize);
  } catch {notify("invalidFile");return;}
  await writeRecords(records);
  crewPages.clear(); render();notify("imported",String(records.length));
}

const crewMenu=$("#crew-menu");
let crewMenuTrigger=null;

function closeCrewMenu(restoreFocus=false) {
  if(crewMenu.hidden)return;
  crewMenu.hidden=true;
  crewMenuTrigger.setAttribute("aria-expanded","false");
  if(restoreFocus&&crewMenuTrigger.isConnected)crewMenuTrigger.focus({preventScroll:true});
  crewMenuTrigger=null;
}

function showCrewMenu(trigger,point) {
  closeCrewMenu();
  crewMenuTrigger=trigger;
  trigger.setAttribute("aria-expanded","true");
  crewMenu.setAttribute("aria-label",trigger.getAttribute("aria-label"));
  const {value}=trigger.dataset;
  const menuItem='role="menuitem" tabindex="-1"';
  crewMenu.innerHTML=button("edit","editCrew",value,"",menuItem)+
    button("remove","deleteCrew",value,"danger",menuItem)+button("crewImport","import","","",menuItem);
  crewMenu.style.left=crewMenu.style.top="0px";
  crewMenu.hidden=false;
  const anchor=trigger.getBoundingClientRect();
  const {width,height}=crewMenu.getBoundingClientRect();
  crewMenu.style.left=`${clamp(point?.x??anchor.right-width,8,Math.max(8,document.documentElement.clientWidth-width-8))}px`;
  crewMenu.style.top=`${clamp(point?.y??anchor.bottom+4,8,Math.max(8,window.innerHeight-height-8))}px`;
  crewMenu.querySelector("button").focus({preventScroll:true});
}

main.addEventListener("contextmenu",event=>{
  const trigger=event.target.closest(".crew-row")?.querySelector(".crew-menu-trigger");
  if(!trigger||modal.open)return;
  event.preventDefault();
  const point=event.clientX||event.clientY?{x:event.clientX,y:event.clientY}:undefined;
  showCrewMenu(trigger,point);
});
document.addEventListener("pointerdown",event=>{
  if(!crewMenu.contains(event.target)&&!crewMenuTrigger?.contains(event.target))closeCrewMenu();
});
document.addEventListener("focusin",event=>{
  if(!crewMenu.contains(event.target)&&event.target!==crewMenuTrigger)closeCrewMenu();
});
window.addEventListener("resize",()=>closeCrewMenu(true));
document.addEventListener("wheel",event=>{
  if(!crewMenu.contains(event.target))closeCrewMenu();
},{passive:true});
document.addEventListener("keydown",event=>{
  if(crewMenu.hidden)return;
  if(event.key==="Escape"||event.key==="Tab") {
    if(event.key==="Escape")event.preventDefault();
    closeCrewMenu(true);
    return;
  }
  const items=Array.from(crewMenu.querySelectorAll("button"));
  const index=items.indexOf(document.activeElement);
  const keys={ArrowDown:(index+1)%items.length,ArrowUp:(index+items.length-1)%items.length,Home:0,End:items.length-1};
  if(!Object.hasOwn(keys,event.key))return;
  event.preventDefault();
  items[keys[event.key]].focus();
});

let pending=false;
async function handleAction(event) {
  const el=event.target.closest("[data-action]");
  if(!el||pending)return;
  const {action,value}=el.dataset;
  if(crewMenu.contains(el))closeCrewMenu(true);
  pending=true;
  try {
    switch(action) {
      case "newDraftSkill":{
        const list=modal.querySelector("[data-user-list]");
        list.insertAdjacentHTML("beforeend",userSkillFields(presetUserSkill(value),true));
        list.lastElementChild.querySelector("input").focus();
        break;
      }
      case "dropDraftSkill":el.closest("[data-user-row]").remove();break;
      case "newUserSkill":editUserSkill(null,presetUserSkill(value));break;
      case "editUserSkill":editUserSkill(Number(value),current.userSkills[value]);break;
      case "removeUserSkill":modalForm(t("remove"),esc(current.userSkills[value].name),async()=>{await changeCharacter(c=>c.userSkills.splice(Number(value),1));},"","remove");break;
      case "userSkillRoll":rollUserSkill(current.userSkills[value]);break;
      case "nav": setMobileMenu(false);mainView=value;if(value==="crew")crewPages.clear();render({top:true});break;
      case "locale": setMobileMenu(false);language=value;try{localStorage.setItem("flight-ledger-lang",language);}catch{}render();break;
      case "checkUpdates": await checkUpdates();break;
      case "dismissUpdateNotice": $("#update-notice").hidden=true;break;
      case "theme": selectTheme(value);break;
      case "editPalette": await editPalette();break;
      case "resetPalette": resetPalettePreview();break;
      case "pickWallpaper": choosePaletteWallpaper();break;
      case "removeWallpaper": removePaletteWallpaper();break;
      case "wallpaperPipette": await pickWallpaperColor();break;
      case "wallpaperScreenPipette": await pickWallpaperColor(true);break;
      case "wallpaperAutoPalette": await matchWallpaperPalette();break;
      case "appMode": changeAppMode(value);break;
      case "gmRoll":
      case "gmScene":
      case "gmTerrain":
      case "gmCharacter":
      case "gmMapPet":
      case "gmViewTable":
      case "gmEditTable":
      case "gmRemoveTable": if(appMode==="gm")handleGmAction(action,value);break;
      case "characterFolder": await changeCharacterFolder(true);break;
      case "clearCharacterFolder": await changeCharacterFolder(false);break;
      case "copyAllCharacters": await copyAllCharacters();break;
      case "new": setupCharacter(false,activePlayset);break;
      case "custom": setupCharacter(true,activePlayset);break;
      case "quick": await createQuickCharacter(activePlayset);break;
      case "playsetImport": choosePlaysetFile();break;
      case "playsetRename": await editPlayset(value);break;
      case "playsetRemove": await editPlayset(value,true);break;
      case "playsetSave": await downloadPlayset(value);break;
      case "reroll": {
        const form=modal.querySelector("form");
        if(!form.elements.age.reportValidity()||!form.elements.minStress.reportValidity()||!form.elements.stressCurrent.reportValidity())break;
        const previous=new FormData(form);
        let portrait;
        try {portrait=readDraftPortrait();}
        catch {formError("portraitError");break;}
        const {gear,playset}=draft;
        draft=draftCharacter(el.dataset.role,draftBoost);
        if(playset)draft.playset={...playset,characterClass:previous.get("playsetClass")??playset.characterClass};
        readCreationName(draft,form);
        readDemographics(draft,previous);
        readCharacterIdentity(draft,previous);
        draft.userSkills=readUserSkills(previous);
        draft.skills=previous.getAll("startingSkill");
        assignStartingGear(draft,gear,previous);
        Object.assign(draft,portrait);
        readStressFields(draft,previous);
        reviewCharacter(draft,false,previous.get("stressCurrent"));break;
      }
      case "generateName": {
        const form=modal.querySelector("form"),field=form.elements.name;
        const pair=generateName(field.value,form.elements.gender?.value);
        field.value=bi(pair);
        field.dataset.autoName=pair;
        break;
      }
      case "close": modal.close();break;
      case "tutorial": renderTutorial();break;
      case "crewMenu":
        if(crewMenuTrigger===el)closeCrewMenu(true);
        else showCrewMenu(el);
        break;
      case "editCrew":
      case "open": {
        const c=await readRecord("crew",value);
        if(c&&visibleCrewMember(c)){
          current=c;mainView="profile";tab="sheet";catalogQuery="";render({top:true});
          if(action==="editCrew")editDetails();
        }
        break;
      }
      case "prev": {
        const group=crewPages.get(value);
        if(group?.starts.length>1){group.starts.pop();await loadCrew();}
        break;
      }
      case "next": {
        const group=crewPages.get(value);
        if(group?.next){group.starts.push(group.next);await loadCrew();}
        break;
      }
      case "tab": tab=value;renderProfile();break;
      case "check": rollCheck(value);break;
      case "weaponAttack": {
        const weapon=current?.gear.find(item=>item.id===value);
        if(weapon)rollCheck("combat",weapon);
        break;
      }
      case "weaponDamage": if(current?.gear.some(item=>item.id===value))damageRoll(value);break;
      case "gmSection": if(appMode==="gm"){gmSection=value;renderGm();}break;
      case "gmEnemyImport": if(appMode==="gm")await importBestiaryPlayset();break;
      case "gmEnemyPlaysets": if(appMode==="gm"){modal.close();mainView="playsets";render({top:true});}break;
      case "gmEnemyEdit": if(appMode==="gm")editEnemyTemplate(value);break;
      case "gmEnemyRemove": if(appMode==="gm")removeEnemyTemplate(value);break;
      case "gmChooseEnemy": if(appMode==="gm"&&map)chooseMapEnemy();break;
      case "gmStopEnemy": enemyPlacement=null;drawMap();break;
      case "gmLootEdit": if(appMode==="gm")editLootTable(value);break;
      case "gmLootRemove": if(appMode==="gm")removeLootTable(value);break;
      case "gmLootRoll": if(appMode==="gm")rollGmLoot(value);break;
      case "gmMoney": if(appMode==="gm")gmMoneyDialog();break;
      case "gmDisease": if(appMode==="gm")gmDiseaseDialog();break;
      case "gmAddCatalogItem": if(appMode==="gm")addGmCatalogRow(value);break;
      case "questPatchViewImage": viewQuestPatchImage(el);break;
      case "implantEdit": if(mainView==="profile"&&current)editImplant(value);break;
      case "implantRemove": if(mainView==="profile"&&current)removeImplant(value);break;
      case "questPatchCreate": if(appMode==="gm")editQuestPatch();break;
      case "questPatchAward": if(appMode==="gm")await selectPatchRecipients(value);break;
      case "questPatchShare": if(appMode==="gm")await shareQuestPatch(value);break;
      case "questPatchImport": if(mainView==="profile"&&current)importQuestPatch();break;
      case "rollType": routeRoll(value);break;
      case "playsetRoll": if(mainView==="dice")openPlaysetRoll(value);break;
      case "rollCharacter": await pickRollCharacter();break;
      case "markDead":
        await changeCharacter(c=>{c.status="dead";c.health=0;});
        updateDiceHistory();
        modal.close();break;
      case "impact": moveVitals(value);break;
      case "edit": editDetails();break;
      case "count": {
        const [key,delta]=value.split(":");
        await changeCharacter(c=>{
          const limits={health:[0,c.maxHealth],wounds:[0,c.maxWounds],stress:[0,STRESS_LIMIT]};
          c[key]=n(c[key]+Number(delta),...(limits[key]||[0,999999999]));
        });
        document.querySelector('[data-action="count"][data-value="'+value+'"]')?.focus({preventScroll:true});break;
      }
      case "portrait": {
        const id=current.id;
        chooseFile("image/png,image/jpeg,image/gif,image/webp,image/avif",async file=>{
          let picture;
          try{picture=await imageData(file,192,true);}catch{notify("fileError");return;}
          if(current?.id===id){await changeCharacter(c=>{c.portrait=picture;delete c.appearance;});notify("saved");}
        });break;
      }
      case "editPortrait": editPortrait();break;
      case "clearPortrait": await changeCharacter(c=>{c.portrait="";delete c.appearance;});modal.close();break;
      case "duplicate": {const c=structuredClone(current);c.id=uuid();c.name=nameOf(c)+" ("+t("copy")+")";await openNew(c);modal.close();break;}
      case "delete": confirmCharacterDeletion(current);break;
      case "deleteCrew": {
        const c=await readRecord("listing",value);
        if(c)confirmCharacterDeletion(c);
        break;
      }
      case "item": editItem(value);break;
      case "deleteItem": await changeCharacter(c=>{c.gear=c.gear.filter(item=>item.id!==value);});modal.close();break;
      case "ammo": {
        const [id,delta]=value.split(":");
        await changeCharacter(c=>{const item=c.gear.find(item=>item.id===id);if(item)item.ammo=n(item.ammo+Number(delta));});
        document.querySelector('[data-action="ammo"][data-value="'+value+'"]')?.focus({preventScroll:true});break;
      }
      case "acquire":
      case "buy": {
        const item=newItem(value);
        if(action==="buy"&&item.price>current.credits){notify("funds");break;}
        await changeCharacter(c=>{if(action==="buy")c.credits-=item.price;c.gear.push(item);});break;
      }
      case "preset": $("#dice-form [name=expression]").value=value;$("#dice-form").requestSubmit();break;
      case "import": chooseFile(".json,application/json",importCharacters);break;
      case "export": backup([current]);break;
      case "backup": backup((await readBackup()).filter(visibleCrewMember));break;
      case "print": printCharacter();break;
      case "pdf": {
        try {
          const filename=nameOf(current).replace(/[<>:"/\\|?*\x00-\x1f]/g,"_").slice(0,90)||"character";
          download(filename+".pdf",buildCharacterPdf(current),"application/pdf");
        } catch(error){console.error(error);notify("pdfError");}
        break;
      }
      case "mapNew": mapSettings(false);break;
      case "mapSettings": mapSettings(true);break;
      case "mapDelete": if(confirm(t("mapDelete"))){await mapWrite(map,true);map=null;selectedToken="";modal.close();await refreshMaps();}break;
      case "mapToken": await mapToken();break;
      case "mapCrew": await mapToken(true);break;
      case "mapSelect": selectedToken=value;drawMap();break;
      case "mapRemoveToken": {
        const board=structuredClone(map);board.tokens=board.tokens.filter(token=>token.id!==selectedToken);
        selectedToken="";await updateMap(board);break;
      }
      case "brush": if(!fogBrush(value)||appMode==="gm"){brush=value;enemyPlacement=null;drawMap();}break;
      case "mapShowRoute": mapShowRoute=!mapShowRoute;drawMap();break;
      case "mapClearRoute": if(map){mapRoutes.delete(routeKey(map,selectedToken));renderMapRoute();}break;
      case "mapPaintMode": if(["brush","line","fill"].includes(value)){mapPaintMode=value;drawMap();}break;
      case "mapFog": if(map&&appMode==="gm"){
        brush=value==="close"?"fogReveal":"";
        await updateMap({...map,fog:value==="open"?allFogCells(map):{}});
        break;
      }else break;
      case "mapTokenVisibility": if(map&&appMode==="gm"){
        await updateMap({...map,tokens:map.tokens.map(token=>token.id===value?{...token,hidden:!token.hidden}:token)});
        break;
      }else break;
      case "mapZoom": mapZoom=value==="fit"?1:clamp(mapZoom+Number(value)*.25,.5,3);drawMap();break;
      case "mapImage": {
        const boardId=map.id;
        chooseFile("image/png,image/jpeg,image/gif,image/webp,image/avif",async file=>{
          let image;try{image=await imageData(file,2048);}catch{notify("mapImageError");return;}
          if(map?.id===boardId)await updateMap({...map,image});
        });break;
      }
      case "mapClear": await updateMap({...map,image:""});break;
      case "mapExport": await shareCode();break;
      case "mapImport": joinCode();break;
      case "mapCodeFile":
        chooseFile(".txt,text/plain",async file=>{
          const field=modal.querySelector("[name=mapCode]");
          if(field){field.value=await file.text();modal.querySelector("form").requestSubmit();}
        });break;
      case "copyCode": {
        const code=$("#map-code");code.focus();code.select();
        try {
          if(!navigator.clipboard)throw Error("clipboard");
          await navigator.clipboard.writeText(activeMapCode);
          notify("copied");
        } catch {
          code.focus();code.select();
          if(document.execCommand("copy"))notify("copied");else formError("failedCopy");
        }
        break;
      }
      case "downloadCode": download("flight-ledger-map.txt",activeMapCode,"text/plain");break;
    }
  } catch(error){report(error);}
  finally{pending=false;}
}
document.addEventListener("click",handleAction);
document.addEventListener("change",async event=>{
  const el=event.target;
  try {
    if(el.id==="crew-filter"){statusFilter=el.value;crewPages.clear();await loadCrew();}
    if(el.id==="map-picker"){const id=el.value;const chosen=await mapIO("maps","get",id);
      if($("#map-picker")?.value===id){map=chosen;selectedToken="";enemyPlacement=null;mapZoom=1;drawMap();}}
    if(el.id==="sheet-bulls-class" && isBulls(current?.playset)){
      const name=el.value;
      await changeCharacter(c=>{c.playset.characterClass=name;});
    }
    if(el.dataset.skill && current) {
      const key=el.dataset.skill, checked=el.checked;
      await changeCharacter(c=>{const list=new Set(c.skills);if(checked)list.add(key);else list.delete(key);c.skills=[...list];},false);
    }
  } catch(error){report(error);}
});
document.addEventListener("input",event=>{
  const el=event.target;
  if(el.name==="credits"||el.hasAttribute("data-inventory-number"))formatCreditField(el);
  if(el.form?.id==="dice-pool-form")$("#dice-pool-preview").textContent=poolFormula(new FormData(el.form));
  if(el.id==="crew-search"){
    search=el.value;crewPages.clear();listRequest++;
    clearTimeout(searchTimer);searchTimer=setTimeout(loadCrew,140);
  }
  if(el.id==="catalog-search"){catalogQuery=el.value;renderCatalog();}
  if(el.id==="token-query"){
    const query=el.value.trim().toLowerCase();
    readPage(null,query,"",activePlaysetIds()).then(({rows})=>{
      const select=$("#token-crew");
      if(select&&el.isConnected&&el.value.trim().toLowerCase()===query)
        select.innerHTML=rows.map(c=>option(c.id,nameOf(c))).join("");
    }).catch(report);
  }
});
main.addEventListener("submit",async event=>{
  event.preventDefault();
  const form=event.target,data=new FormData(form);
  if(form.id==="dice-pool-form"){
    const groups=poolDice.map(sides=>({sides,count:Number(data.get("d"+sides))}));
    const total=groups.reduce((sum,{count})=>sum+count,0);
    const message=$("#dice-pool-error");
    message.hidden=total>0&&total<=100;
    if(!message.hidden){message.textContent=t(total?"tooManyDice":"emptyPool");return;}
    const formulaForm=$("#dice-form");
    formulaForm.elements.expression.value=poolFormula(data);
    formulaForm.requestSubmit();
    return;
  }
  if(form.id==="dice-form"){
    diceMode=data.get("mode");diceForm=data.get("expression");
    const row=diceExpression(diceForm,diceMode);
    if(!row){$("#dice-result").textContent=t("invalidDice");return;}
    try {
      await recordRoll(row,current);
      $("#dice-result").innerHTML=resultBox(row);
    } catch(error){report(error);}
    return;
  }
  if(form.id==="journal-form"){
    try {
      await changeCharacter(c=>{
        for(const key of ["notes","conditions","training"])c[key]=String(data.get(key));
        for(const key of ["trinket","patch"]){
          const pair=c[key+"Pair"], value=String(data.get(key));
          if(value!== (c[key]||(pair?bi(pair):""))) {c[key]=value;c[key+"Pair"]="";}
        }
      });
      notify("saved");
    }catch(error){report(error);}
  }
});
render();
showFirstRunTutorial();
void checkStartupUpdate();
