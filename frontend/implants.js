Object.assign(words,{
  implants:"Импланты|Implants",implantNew:"Добавить имплант|Add implant",implantEdit:"Настроить имплант|Edit implant",
  implantKind:"Тип импланта|Implant type",implantSide:"Сторона|Side",implantEye:"Киберглаз|Cybernetic eye",
  implantArm:"Киберрука|Cybernetic arm",implantOther:"Другой имплант|Other implant",
  implantLeft:"Левая|Left",implantRight:"Правая|Right",implantBoth:"Обе|Both",
  implantActive:"Учитывать при бросках|Apply to rolls",implantBonuses:"Поправки к броскам|Roll modifiers",
  implantEmpty:"Имплантов пока нет.|No implants installed.",implantHelp:"Укажите поправки для нужных проверок или урона. Поправки включённых имплантов суммируются.|Enter modifiers for applicable checks or damage. Enabled implant modifiers stack."
});
const implantKinds={eye:"implantEye",arm:"implantArm",other:"implantOther"};
const implantSides={left:"implantLeft",right:"implantRight",both:"implantBoth"};
const implantChecks=[...attributes,"restRoll","damageRoll"];
const implantLimit=50;
function normalizeImplants(list) {
  if(!Array.isArray(list))return [];
  const used=new Set();
  return list.slice(0,implantLimit).flatMap(item=>{
    if(!item||!own(implantKinds,item.kind)||!own(implantSides,item.side))return [];
    let id=str(item.id,64);
    if(!/^[a-z0-9-]{16,64}$/i.test(id)||used.has(id))id=uuid();
    used.add(id);
    return [{id,name:str(item.name,100).trim(),desc:str(item.desc,2400),kind:item.kind,side:item.side,active:item.active!==false,
      bonuses:Object.fromEntries(implantChecks.map(key=>[key,n(item.bonuses?.[key],-99,99)]))}];
  });
}
function implantName(item){return item.name||t(implantKinds[item.kind]);}
function implantsForRoll(c,key) {
  return (c?.implants??[]).filter(item=>item.active!==false&&item.bonuses?.[key]);
}
function implantRollBonus(c,key) {
  return implantsForRoll(c,key).reduce((total,item)=>total+item.bonuses[key],0);
}
function implantRollDetail(c,key) {
  return implantsForRoll(c,key).map(item=>implantName(item)+" "+formulaModifier(item.bonuses[key])).join(", ");
}
function implantSummary(item) {
  return implantChecks.filter(key=>item.bonuses?.[key]).map(key=>
    t(key)+" "+formulaModifier(item.bonuses[key])).join(" · ");
}
function implantSheetLine(item) {
  return [implantName(item),item.kind==="other"?"":t(implantSides[item.side]),
    item.active?implantSummary(item):"",item.desc].filter(Boolean).join(" · ");
}
function renderImplants(c) {
  const cards=(c.implants??[]).map(item=>`<article><div class="title-line"><div><h3>${esc(implantName(item))}</h3>
    <p class="muted">${t(implantKinds[item.kind])}${item.kind==="other"?"":" · "+t(implantSides[item.side])}</p></div>
    ${button("edit","implantEdit",item.id)}</div>
    ${item.desc?`<p class="implant-description">${esc(item.desc)}</p>`:""}
    ${item.active&&implantSummary(item)?`<p>${esc(implantSummary(item))}</p>`:""}</article>`).join("");
  main.insertAdjacentHTML("beforeend",panel("implants",`<p>${t("implantHelp")}</p>
    ${button("implantNew","implantEdit","","primary", (c.implants??[]).length>=implantLimit?"disabled":"")}
    <div class="list">${cards||`<p class="muted">${t("implantEmpty")}</p>`}</div>`));
}
function editImplant(id) {
  const item=current.implants?.find(value=>value.id===id);
  if(!item&&(current.implants??[]).length>=implantLimit)return;
  modalForm(t(item?"implantEdit":"implantNew"),input("name",item?.name??"","text","maxlength=100")+
    `<div class="grid"><label>${t("implantKind")}<select name="kind">${Object.entries(implantKinds).map(([key,label])=>option(key,label,item?.kind??"eye")).join("")}</select></label>
    <label>${t("implantSide")}<select name="side">${Object.entries(implantSides).map(([key,label])=>option(key,label,item?.side??"both")).join("")}</select></label></div>
    ${textarea("desc",item?.desc??"")}<label class="check"><input type="checkbox" name="active" ${item?.active!==false?"checked":""}>${t("implantActive")}</label>
    <fieldset><legend>${t("implantBonuses")}</legend><div class="grid">${implantChecks.map(key=>number(key,item?.bonuses?.[key]??0,-99,99)).join("")}</div></fieldset>`,
    async data=>{
      const [next]=normalizeImplants([{id:item?.id??uuid(),name:data.get("name"),desc:data.get("desc"),
        kind:data.get("kind"),side:data.get("side"),active:data.has("active"),bonuses:Object.fromEntries(implantChecks.map(key=>[key,data.get(key)]))}]);
      if(!next)return;
      await changeCharacter(async record=>{
        const values=record.implants??[];
        record.implants=item?values.map(value=>value.id===id?next:value):[...values,next];
        await refreshGeneratedPortrait(record);
      });
    },item?button("remove","implantRemove",id,"danger"):"");
}
function removeImplant(id) {
  const item=current.implants?.find(value=>value.id===id);
  if(!item)return;
  modalForm(t("remove"),`<p>${esc(implantName(item))}</p>`,async()=>{
    await changeCharacter(async record=>{
      record.implants=(record.implants??[]).filter(value=>value.id!==id);
      await refreshGeneratedPortrait(record);
    });
  },"","remove","danger");
}
function hasVisibleImplant(c,kind,side) {
  return (c.implants??[]).some(item=>item.kind===kind&&(item.side===side||item.side==="both"));
}
