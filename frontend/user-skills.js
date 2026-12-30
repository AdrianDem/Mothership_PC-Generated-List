Object.assign(words,{
  userSkills:"Свои навыки|Custom skills",newUserSkill:"Создать свой навык|Create custom skill",
  userSkillName:"Название навыка|Skill name",userSkillValue:"Значение|Value",userSkillDesc:"Описание|Description",
  skillTarget:"Свой порог d100|Standalone d100 target",skillAdd:"Бонус к проверке|Check bonus",
  userSkillHelp:"Выберите готовое название или введите своё. Бонус прибавляется к характеристике. Для отдельной проверки укажите порог и бросайте из листа навыков.|Choose a preset or enter a name. A bonus adds to a stat. For a standalone check, set a target and roll from the skill sheet.",
  userSkillKind:"Тип проверки|Check type",userSkillMissing:"Укажите название навыка.|Enter a skill name."
});
const bullsPresets=["Лидерство|Leadership","Вождение|Driving","Инстинкт|Instinct","Мораль|Morale","Скрытность|Stealth","Дипломатия|Diplomacy"];
function normalizeUserSkills(list){
  if(!Array.isArray(list))return [];
  return list.filter(x=>x&&str(x.name,100).trim()).map(x=>({
    name:str(x.name,100).trim(),desc:str(x.desc,500).trim(),target:x.target===true,
    value:n(x.value,x.target===true?0:-999,x.target===true?100:999)
  }));
}
const userSkillLabel=x=>x.name+" · "+(x.target?"d100 < "+x.value:(x.value>=0?"+":"")+x.value);
const userSkillLines=c=>(c.userSkills??[]).map(x=>userSkillLabel(x)+(x.desc?" · "+x.desc:""));
function userSkillFields(x={},draft=false){
  return '<fieldset data-user-row>'+input("userSkillName",x.name,"text",'required pattern=".*\\S.*" maxlength="100"')+
    '<div class="grid"><label>'+t("userSkillKind")+'<select name="userSkillKind">'+option("bonus","skillAdd",x.target?"target":"bonus")+option("target","skillTarget",x.target?"target":"bonus")+'</select></label>'+
    number("userSkillValue",x.value??0,x.target?0:-999,x.target?100:999)+'</div>'+input("userSkillDesc",x.desc,"text",'maxlength="500"')+
    (draft?button("remove","dropDraftSkill"):"")+'</fieldset>';
}
function readUserSkills(data){
  const kinds=data.getAll("userSkillKind"),values=data.getAll("userSkillValue"),descs=data.getAll("userSkillDesc");
  return normalizeUserSkills(data.getAll("userSkillName").map((name,i)=>({name,value:values[i],desc:descs[i],target:kinds[i]==="target"})));
}
function userSkillsPanel(c,draft=false){
  const list=c.userSkills??[],action=draft?"newDraftSkill":"newUserSkill";
  const presets=isBulls(c.playset)?bullsPresets.map((pair,i)=>button(bi(pair),action,String(i))).join(""):"";
  return '<section class="panel"><h3>'+t("userSkills")+'</h3><p class="muted">'+t("userSkillHelp")+'</p><div class="actions">'+button("newUserSkill",action,"","primary")+presets+'</div><div data-user-list>'+
    list.map((x,i)=>draft?userSkillFields(x,true):'<article><strong>'+esc(userSkillLabel(x))+'</strong><p>'+esc(x.desc)+'</p><div class="actions">'+(x.target?button("roll","userSkillRoll",i):"")+button("edit","editUserSkill",i)+button("remove","removeUserSkill",i,"danger")+'</div></article>').join("")+'</div></section>';
}
function presetUserSkill(value){
  return value===""?{}:{name:bi(bullsPresets[value]),target:["0","2","3"].includes(value)};
}
function editUserSkill(index,x){
  modalForm(t(index===null?"newUserSkill":"edit"),userSkillFields(x),async data=>{
    const [item]=readUserSkills(data);
    if(!item){formError("userSkillMissing");return false;}
    await changeCharacter(c=>{
      c.userSkills??=[];
      if(index===null)c.userSkills.push(item);
      else c.userSkills[index]=item;
    });
  });
}
function rollUserSkill(x){
  const c=current;
  modalForm(x.name,'<p>'+esc(userSkillLabel(x))+'</p>'+rollMode(),async data=>{
    const effects=bullsEffect(c,"userCheck",data);
    const row=makeCheck("userSkills",x.value,effects.mode);
    row.customSkill=userSkillLabel(x);
    finishBulls(c,row,effects);
    row.detail=x.name+" · "+row.detail;
    await recordRoll(row,c,true,effects);
    displayRoll(row);
    return false;
  },"","roll");
  mountBullsEffects(c,"userCheck");
}
document.addEventListener("change",e=>{
  if(e.target.name!=="userSkillKind")return;
  const field=e.target.closest("fieldset").querySelector("[name=userSkillValue]");
  const target=e.target.value==="target";
  field.min=target?0:-999;
  field.max=target?100:999;
});
