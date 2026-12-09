Object.assign(words,{
  chooseStarterItem:"Выбрать предмет|Choose an item",
  addStarterItem:"Добавить|Add",
  removeStarterItem:"Убрать предмет|Remove item",
  noStarterSignature:"Не выбрано|None"
});

function startingGearMarkup(c) {
  const grouped=new Map();
  for(const [key,[label,kind]] of Object.entries(items)){
    if(!grouped.has(kind))grouped.set(kind,[]);
    grouped.get(kind).push([key,bi(label)]);
  }
  const options=[...grouped].map(([kind,entries])=>
    `<optgroup label="${esc(t(kind))}">${entries.sort((a,b)=>a[1].localeCompare(b[1],language))
      .map(([key,label])=>option(key,label)).join("")}</optgroup>`).join("");
  return `<details class="starting-gear"><summary><strong>${t("basicGear")}</strong> <span class="muted" data-gear-count>${c.gear.length}</span></summary>
    <div class="starter-catalog">
      <label>${t("chooseStarterItem")}<select data-starter-catalog>${options}</select></label>
      <button type="button" data-starter-add>${t("addStarterItem")}</button>
    </div>
    <ul class="starter-items" data-starter-items></ul>
    <div class="grid">${["trinket","patch"].map(key=>`<label>${t(key)}<select name="starter-${key}">
      ${option("","noStarterSignature")}${option("custom","starterCustom",c[key]?"custom":"")}${signature[key].map((pair,index)=>
        option(String(index),bi(pair),String(signature[key].indexOf(c[key+"Pair"])))).join("")}
    </select></label>`).join("")}</div>
    <div class="grid">${["trinket","patch"].map(key=>`<div data-starter-custom="${key}" ${c[key]?"":"hidden"}>${input(key,c[key],"text","maxlength=240")}</div>`).join("")}</div></details>`;
}

function connectStartingGear(editor,c) {
  for(const select of editor.querySelectorAll("select[name^=starter-]")){
    const key=select.name.slice(8);
    const field=editor.querySelector(`[data-starter-custom="${key}"]`);
    select.addEventListener("change",()=>{field.hidden=select.value!=="custom";});
  }
  const catalog=editor.querySelector("[data-starter-catalog]");
  const list=editor.querySelector("[data-starter-items]");
  const summary=editor.querySelector("[data-gear-count]");
  const repaint=()=>{
    summary.textContent=c.gear.length;
    list.innerHTML=c.gear.map(item=>{
      const name=itemName(item);
      return `<li data-starter-id="${esc(item.id)}"><span>${esc(name)}</span><div class="starter-item-actions">
        <button type="button" data-starter-delta="-1" aria-label="${esc(name+" −1")}" ${item.qty<=1?"disabled":""}>−</button>
        <output aria-label="${t("quantity")}">${item.qty}</output>
        <button type="button" data-starter-delta="1" aria-label="${esc(name+" +1")}" ${item.qty>=999999999?"disabled":""}>+</button>
        <button type="button" data-starter-delta="0" aria-label="${esc(t("removeStarterItem")+" "+name)}">×</button></div></li>`;
    }).join("")||`<li class="muted">${t("noGear")}</li>`;
  };
  editor.querySelector("[data-starter-add]").onclick=()=>{
    if(!own(items,catalog.value))return;
    const item=c.gear.find(entry=>entry.key===catalog.value);
    if(item)item.qty=n(item.qty+1,1);
    else c.gear.push(newItem(catalog.value));
    repaint();
  };
  list.onclick=event=>{
    const control=event.target.closest("[data-starter-delta]");
    if(!control)return;
    const row=control.closest("[data-starter-id]");
    const item=c.gear.find(entry=>entry.id===row.dataset.starterId);
    if(!item)return;
    const delta=Number(control.dataset.starterDelta);
    if(delta)item.qty=n(item.qty+delta,1);
    else c.gear=c.gear.filter(entry=>entry.id!==item.id);
    repaint();
    const next=list.querySelector(`[data-starter-id="${item.id}"] [data-starter-delta="${delta}"]:enabled`);
    (next||catalog).focus({preventScroll:true});
  };
  repaint();
}

function assignStartingGear(character,gear,data) {
  character.gear=gear;
  character.armor=gear.reduce((rating,item)=>Math.max(rating,items[item.key]?.[5]||0),0);
  for(const key of ["trinket","patch"]){
    const selected=data.get("starter-"+key);
    character[key+"Pair"]=selected&&selected!=="custom"?signature[key][Number(selected)]||"":"";
    character[key]=selected==="custom"?str(data.get(key),240).trim():"";
  }
}
Object.assign(words,{
  guidedModeHelp:"Кости и поправки класса. Проверьте лист перед сохранением.|Roll and apply class modifiers. Review before saving.",
  manualModeHelp:"Перенесите лист или введите результаты своих бросков.|Copy a sheet or enter your own rolls.",
  quickModeHelp:"Создайте готового персонажа случайного класса.|Create a ready-to-play character with a random class.",
  startingStatsRule:"Сила, Скорость, Интеллект и Бой: по 2d10 + 25, затем поправки класса.|Strength, Speed, Intellect and Combat: 2d10 + 25 each, then class modifiers.",
  startingSavesRule:"Рассудок, Страх и Тело: по 2d10 + 10, затем поправки класса.|Sanity, Fear and Body: 2d10 + 10 each, then class modifiers.",
  startingStatsIssue:"Вне стартовых значений класса: {0}.|Outside the class’s starting ranges: {0}.",
  startingHealthRule:"Стартовое здоровье: 1d10 + 10 (11–20).|Starting Health: 1d10 + 10 (11–20).",
  startingWoundsRule:"Максимум ран этого класса: {0}.|This class’s starting maximum Wounds: {0}.",
  startingCreditsRule:"Стартовые кредиты: 2d10 × 10 (20–200).|Starting credits: 2d10 × 10 (20–200).",
  startingGearRule:"Можно оставить предложенный комплект или собрать его по договорённости с ведущим.|Keep the suggested loadout or customize it with your Game Master.",
  startingSkillsIssue:"Набор навыков не соответствует стартовому выбору этого класса.|The skill selection differs from this class’s starting allowance.",
  startingPrerequisitesIssue:"Нужен предшествующий навык: {0}.|Missing a prerequisite for: {0}.",
  startingOutliers:"Нестандартные стартовые параметры|Custom starting values",
  startingSkills_marine:"Военная подготовка и Атлетика. Дополнительно один навык эксперта или два навыка знатока.|Military Training and Athletics. Add one Expert or two Trained skills.",
  startingSkills_android:"Лингвистика, Компьютеры и Математика. Дополнительно один навык эксперта или два навыка знатока.|Linguistics, Computers and Mathematics. Add one Expert or two Trained skills.",
  startingSkills_teamster:"Промышленное оборудование и Невесомость. Дополнительно один навык знатока и один навык эксперта.|Industrial Equipment and Zero-G. Add one Trained and one Expert skill.",
  startingSkills_scientist:"Один навык мастера, цепочка из навыка эксперта и навыка знатока к нему, плюс ещё один навык знатока.|One Master skill, its Expert and Trained prerequisite chain, plus one more Trained skill.",
  starterCustom:"Своё|Custom"
});
