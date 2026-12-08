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
      ${option("","noStarterSignature")}${signature[key].map((pair,index)=>
        option(String(index),bi(pair),String(signature[key].indexOf(c[key+"Pair"])))).join("")}
    </select></label>`).join("")}</div></details>`;
}

function connectStartingGear(editor,c) {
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
    character[key+"Pair"]=selected?signature[key][Number(selected)]||"":"";
  }
}
