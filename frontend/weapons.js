Object.assign(words,{
  flatModifier:"Поправка ±N|Modifier ±N", damageBuilder:"Конструктор формулы|Formula builder",
  applyFormula:"Подставить формулу|Use formula", diceSides:"Тип кости|Die type", diceCount:"Кол-во костей|Die count",
  weaponClass:"Класс оружия|Weapon class", weaponPrimary:"Основное|Primary", weaponSecondary:"Дополнительное|Secondary",
  weaponType:"Категория оружия|Weapon category", weaponMagazine:"Ёмкость магазина|Magazine capacity",
  weaponLoaded:"Патроны в магазине|Rounds loaded", weaponSize:"Размер в инвентаре|Inventory size",
  weaponRange:"Дистанция|Range", weaponWound:"Тип ранения|Wound type", weaponSlots:"Слоты|Slots",
  weaponAttachments:"Установленные модули и эффекты|Attachments and effects",
  weaponSpecial:"Особые свойства|Special properties", weaponAttack:"Атака|Attack",
  wrongMagazine:"Патронов в магазине больше его ёмкости.|Rounds loaded exceed magazine capacity."
});

const weaponClasses=["weaponPrimary","weaponSecondary"];
function weaponDetails(item) {
  return {
    weaponClass:weaponClasses.includes(item.weaponClass)?item.weaponClass:"",
    weaponType:str(item.weaponType,80),weaponRange:str(item.weaponRange,80),weaponSize:str(item.weaponSize,80),
    weaponWound:str(item.weaponWound,80),weaponSlots:str(item.weaponSlots,160),
    weaponMagazine:n(item.weaponMagazine,0,999999999),
    weaponLoaded:n(item.weaponLoaded,0,n(item.weaponMagazine,0,999999999)),
    weaponAttachments:str(item.weaponAttachments,1500),weaponSpecial:str(item.weaponSpecial,1500)
  };
}
function inventoryNumber(key,value) {
  return input(key,formatCredits(value),"text",
    'data-inventory-number inputmode="numeric" pattern="[0-9]{1,3}(,[0-9]{3}){0,2}" required');
}
function readInventoryNumber(data,key) {
  return n(String(data.get(key)??"").replace(/,/g,""));
}
function formulaModifier(offset) {
  return offset>0?"+"+offset:offset<0?String(offset):"";
}
function poolFormula(data) {
  const groups=poolDice.flatMap(sides=>{
    const count=Number(data.get("d"+sides));
    return count>0?[`${count}d${sides}`]:[];
  });
  return groups.length?groups.join("+")+formulaModifier(Number(data.get("flatModifier"))):"";
}
function weaponFields(item) {
  const weapon=weaponDetails(item);
  return `<details class="weapon-fields" ${weapon.weaponClass||item.damageFormula?"open":""}><summary>${t("weapon")}</summary>
    <div class="grid"><label>${t("weaponClass")}<select name="weaponClass">${option("","noStarterSignature")}
    ${weaponClasses.map(key=>option(key,key,weapon.weaponClass)).join("")}</select></label>
    ${["weaponType","weaponSize","weaponRange","weaponWound","weaponSlots"].map(key=>input(key,weapon[key],"text","maxlength=160")).join("")}
    ${inventoryNumber("weaponMagazine",weapon.weaponMagazine)}${inventoryNumber("weaponLoaded",weapon.weaponLoaded)}</div>
    ${textarea("weaponSpecial",weapon.weaponSpecial)}${textarea("weaponAttachments",weapon.weaponAttachments)}</details>`;
}
function damageBuilderMarkup() {
  return `<details><summary>${t("damageBuilder")}</summary><div class="grid">
    ${number("diceCount",1,1,100)}<label>${t("diceSides")}<select name="diceSides">${poolDice.map(sides=>option(""+sides,"d"+sides,"10")).join("")}</select></label>
    ${number("flatModifier",0,-99999,99999)}</div><output data-formula-preview></output>
    <button type="button" data-apply-damage>${t("applyFormula")}</button></details>`;
}
function connectDamageBuilder(form) {
  const {diceCount,diceSides,flatModifier,damageFormula}=form.elements;
  const preview=form.querySelector("[data-formula-preview]");
  const formula=()=>`${diceCount.value}d${diceSides.value}${formulaModifier(Number(flatModifier.value))}`;
  const update=()=>{preview.textContent=formula();};
  for(const field of [diceCount,diceSides,flatModifier])field.addEventListener("input",update);
  form.querySelector("[data-apply-damage]").onclick=()=>{
    if(!diceCount.reportValidity()||!flatModifier.reportValidity())return;
    damageFormula.value=formula();damageFormula.focus();
  };
  update();
}
function weaponNotes(item) {
  if(!item)return "";
  return ["weaponClass","weaponType","weaponRange","weaponSize","weaponWound","weaponSlots",
    "weaponSpecial","weaponAttachments"].filter(key=>item[key]).map(key=>
    `<div><b>${t(key)}</b> · ${esc(key==="weaponClass"?t(item[key]):item[key])}</div>`).join("");
}
