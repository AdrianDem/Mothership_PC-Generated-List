Object.assign(words,{
  gmEnemyImport:"Импорт из плейсета|Import from playset",gmImportSelected:"Добавить выбранные|Add selected",
  gmImportNeedsPdf:"Сначала загрузите PDF в разделе «Плейсеты».|Import a PDF in Playsets first.",
  gmImportUnsupported:"Для этого PDF нет проверенного набора шаблонов. Сейчас доступен импорт из «Пока бегут Быки», редакция 6.|There is no verified template set for this PDF. Import is available for While the Bulls Run, revision 6.",
  gmImportBulls:"Кланмены из главы 5. ХП указаны за одну рану.|Clansmen from Chapter 5. HP is shown per wound.",
  gmImportAlready:"Уже в бестиарии|Already in the bestiary",gmImported:"Добавлено шаблонов|Templates added",
  gmImportChooseHome:"Выберите плейсет на вкладке «Дом».|Select the playset in Home."
});

const bullsV6Fingerprint="5656061c93d5528e098a92c19ff8efd86ba9d262ab374dc828346bf829b84288";
// Chapter 5's roster, checked against the individual profiles on pages 21–24.
const bullsV6Roster=[
  ["fixer","Фиксер|Fixer",21,17,35,40,2,15,"Money Shot"],
  ["tech-warrior","Техновоин|Tech Warrior",22,17,35,45,2,15,"Пистолет-пулемёт|Submachine gun"],
  ["war-mechanic","Вар-механик|War Mechanic",22,17,35,45,2,15,"Ружьё|Shotgun"],
  ["powdermonkey","Паудерманки|Powdermonkey",22,18,45,45,2,40,"40-мм гранатомёт|40 mm grenade launcher"],
  ["corpseman","Мясник|Corpseman",22,23,40,40,3,20,"Обрез ружья, мачете|Sawed-off shotgun, machete"],
  ["scrapper","Скрапер|Scrapper",23,18,30,50,2,10,"Пистолет|Pistol"],
  ["warboy","Варбой|Warboy",23,24,50,45,3,15,"Автомат, топор|Automatic rifle, axe"],
  ["berserker","Берсерк|Berserker",23,22,65,15,3,45,"Двустволка, абордажный топор|Double-barrel shotgun, boarding axe"],
  ["hunter","Охотник|Hunter",24,19,55,45,2,15,"Крупнокалиберная винтовка, охотничий нож|Large-caliber rifle, hunting knife"],
  ["wheeler","Гоняла|Wheeler",24,18,35,50,2,10,"Тяжёлый пистолет|Heavy pistol"]
];

function bestiaryPlaysetTemplates(id,name="Пока бегут Быки") {
  if(id!==bullsV6Fingerprint)return [];
  return bullsV6Roster.map(([key,title,page,cost,combat,instinct,wounds,health,weapon])=>{
    const stats={combat,instinct,wounds,health};
    return {id:`bulls-v6-${key}`,title,human:false,playset:{id,name},source:{playset:"Пока бегут Быки",page,cost},
      ranges:enemyStats.map(stat=>Object.hasOwn(stats,stat)?[stats[stat],stats[stat]]:null),pools:["",`1 | ${weapon}`,"",""]};
  });
}

async function importBestiaryPlayset() {
  const rows=await readPlaysets();
  if(!rows.length){
    modal.innerHTML=`<h2>${t("gmEnemyImport")}</h2><p>${t("gmImportNeedsPdf")}</p>
      <div class="actions">${button("playsets","gmEnemyPlaysets","","primary")}${button("done","close")}</div>`;
    if(!modal.open)modal.showModal();
    return;
  }
  rows.sort((a,b)=>a.name.localeCompare(b.name,language));
  const first=rows.find(row=>row.id===activePlayset?.id)??rows.find(row=>row.id===bullsV6Fingerprint)??rows[0];
  const choices=rows.map(row=>`<option value="${esc(row.id)}" ${row.id===first.id?"selected":""}>${esc(row.name)}</option>`).join("");
  modalForm(t("gmEnemyImport"),`<label>${t("playset")}<select name="sourcePlayset">${choices}</select></label>
    <div id="bestiary-import-preview" aria-live="polite"></div>`,data=>{
    const playset=rows.find(row=>row.id===data.get("sourcePlayset"));
    if(!playset)return;
    const chosen=new Set(data.getAll("enemyTemplate"));
    const current=readGmList(enemyTemplateKey);
    const existing=new Set(current.map(template=>template.id));
    const additions=bestiaryPlaysetTemplates(playset.id,playset.name).filter(template=>chosen.has(template.id)&&!existing.has(template.id));
    if(!additions.length)return;
    if(saveEnemyTemplates([...current,...additions])===false)return false;
    notify("gmImported",String(additions.length)+(activePlayset?.id===playset.id?"":`. ${t("gmImportChooseHome")}`));
  },"","gmImportSelected");
  const form=modal.querySelector("form"), select=form.elements.sourcePlayset, preview=form.querySelector("#bestiary-import-preview");
  const submit=form.querySelector('[type="submit"]');
  const syncSubmit=()=>{submit.disabled=!preview.querySelector('input:checked:not(:disabled)');};
  const renderPreview=()=>{
    const templates=bestiaryPlaysetTemplates(select.value);
    const existing=new Set(readGmList(enemyTemplateKey).map(template=>template.id));
    preview.innerHTML=templates.length?`<p class="muted">${t("gmImportBulls")}</p><div class="list">${templates.map(template=>{
      const saved=existing.has(template.id);
      const weapon=bi(parseGmWeights(template.pools[1])[0].text);
      return `<article><label class="check"><input type="checkbox" name="enemyTemplate" value="${esc(template.id)}" ${saved?"disabled":"checked"}>
        <strong>${esc(enemyTitle(template))}</strong></label><p class="muted">${esc(bestiaryStats(template))}</p>
        <p class="muted">${esc(weapon)} · ${t("gmScrapCost")} ${template.source.cost}</p>
        ${saved?`<small>${t("gmImportAlready")}</small>`:""}</article>`;
      }).join("")}</div>`:`<p class="muted">${t("gmImportUnsupported")}</p>`;
    syncSubmit();
  };
  select.addEventListener("change",renderPreview);
  preview.addEventListener("change",syncSubmit);
  renderPreview();
}
