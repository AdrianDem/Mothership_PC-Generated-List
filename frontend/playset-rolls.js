Object.assign(words,{
  playsetRolls:"Броски плейсета|Playset rolls",
  playsetRollUnsupported:"Для этого плейсета доступны обычные кости. Есть готовые броски для PDF «Пока бегут Быки», редакция 6.|Use the regular dice for this playset. Preset rolls are available for the revision 6 PDF of While the Bulls Run.",
  bullsOrigin:"Происхождение и класс|Origin and class",bullsBattery:"Стартовая социальная батарея|Starting Social Battery",
  bullsDebt:"Текущий долг|Current Debt",bullsBurnout:"Выгорание социальной батареи|Social Battery burnout",
  bullsLegs:"Число плеч маршрута|Number of route legs",bullsLegsTravelled:"Пройдено плеч|Legs travelled",
  bullsComponent:"Критический урон по узлу|Critical component damage",bullsBreakdown:"Неисправность автомобиля|Vehicle malfunction",
  bullsLida:"Таблица поломок «Лиды»|Lida breakdown table",bullsFormula:"Формула|Formula"
});

const bullsOriginResults=[
  "Варчиф → Рейдер|Warchief → Raider","Оружейник → Ганмастер|Gunsmith → Gunmaster",
  "Механик → Гризманки|Mechanic → Grease Monkey","Органик → Штурмовой хирург|Tribe Organic → Assault Surgeon",
  "Техномансер → Визард|Technomancer → Wizard","Кэшмонгер → Решала|Cashmonger → Fixer",
  "Спидхантер → Перехватчик|Speedhunter → Interceptor","Король дорог → Воин дорог|Road King → Road Warrior",
  "Рейнджер → Сталкер|Ranger → Stalker","Навигатор → Штурмовой следопыт|Navigator → Assault Pathfinder"
];

const bullsBurnoutResults=[
  "Обнулите Долг. Текущий запас батареи становится равен 1.|Clear Debt and set the current Battery to 1.",
  "Запас остаётся на 0. В Долг нельзя уходить до конца боя.|The Battery stays at 0. You cannot go into Debt for the rest of the fight.",
  "Общение и торговля с NPC идут с помехой.|Communication and trade with NPCs have Disadvantage.",
  "Наёмные кланмены действуют сами до конца боя. Их боевые способности недоступны.|Hired clansmen act independently for the rest of the fight. Their combat abilities are unavailable.",
  "Если персонаж скрывается, враги проверяют обнаружение с преимуществом.|If you are in stealth, enemies check to detect you with Advantage.",
  "Ближайший союзник или кланмен теряет 1d5 единиц батареи.|The nearest ally or clansman loses 1d5 Battery.",
  "Помеха на проверки Рассудка и обнаружения засад до конца сцены.|Disadvantage on Sanity and ambush detection checks for the rest of the scene.",
  "В следующий ход персонаж не получает бонусы от команд, целеуказания и умений союзников.|Next turn, you gain no bonuses from orders, target designation, or allied abilities.",
  "+1 Стресс. Следующая стрелковая атака или проверка вождения с помехой.|Gain 1 Stress. The next ranged attack or driving check has Disadvantage.",
  "У отряда помеха на инициативу в следующем раунде.|The crew has Disadvantage on initiative next round.",
  "Положительные эффекты союзников не действуют на персонажа 1d5 ходов.|Beneficial effects from allies do not affect you for 1d5 turns.",
  "В следующий ход персонаж совершает максимально рискованное действие.|On your next turn, take the riskiest available action.",
  "Персонаж автоматически выходит из скрытности.|You immediately leave stealth.",
  "Персонаж пропускает следующий ход.|You take no actions on your next turn.",
  "Проверки скрытности и дипломатии проваливаются. Персонаж получает 1d5 Стресса.|Stealth and diplomacy checks automatically fail. Gain 1d5 Stress.",
  "Персонаж выбрасывает предмет. Какой именно, решает мастер.|You throw away an item chosen by the Game Master.",
  "Один наёмный кланмен с низкой лояльностью отказывается воевать до привала.|One hired clansman with low loyalty refuses to fight until camp.",
  "Персонаж получает 1d5 урона мимо брони и падает ничком.|Take 1d5 damage that ignores armor and fall prone.",
  "На 1d5 ходов персонаж атакует ближайшую цель, если не пройдёт проверку Рассудка с помехой.|For 1d5 turns, attack the nearest target unless you pass a Sanity check with Disadvantage.",
  "Персонаж теряет сознание до конца боя или до помощи специалиста. Сделайте бросок паники Mothership 1e.|Fall unconscious until the fight ends or a specialist revives you. Make a Mothership 1e Panic roll."
];

const bullsBreakdownResults=[
  "Дополнительных последствий нет.|No additional effect.",
  "Управление заклинило. Машина едет прежним курсом на полной скорости.|Controls jam. Continue at full speed on the same heading.",
  "Машину закрутило. Водитель бросает по таблице схода с трассы.|The vehicle spins. The driver rolls on the run-off-road table.",
  "Манёвры в сторону попадания требуют проверки Подвески.|Maneuvers toward the impact side require a Suspension check.",
  "Экипаж получает 1d10 урона осколками.|The crew takes 1d10 shrapnel damage.",
  "Пожар в проекции попадания. Горючий груз может сдетонировать.|The impact area catches fire. Flammable cargo may detonate.",
  "Машина остановилась. Для запуска нужна проверка Скорости с учётом вождения.|The vehicle stops. Restarting requires a Speed check with the driving skill.",
  "Машина переворачивается. Бросьте 1d6 по правилам переворотов.|The vehicle flips. Roll 1d6 using the rollover rules.",
  "Сделайте ещё один 1d10 по таблице узлов противоположной проекции и примените второй критический урон.|Roll another 1d10 for the opposite side and apply a second critical hit.",
  "Снаряд прошёл насквозь. Дополнительных последствий нет.|The shot passes through with no additional effect."
];

const bullsLidaResults=[
  "Постоянно снизьте Мощность на 1.|Permanently reduce Power by 1.",
  "Постоянно снизьте Подвеску на 1.|Permanently reduce Suspension by 1.",
  "Ничего не сломалось.|Nothing broke.","Третья передача больше не работает.|Third gear no longer works.",
  "Манёвры влево и вправо идут с помехой.|Left and right maneuvers have Disadvantage.","Ничего не сломалось.|Nothing broke.",
  "Весь караван теряет 1d5 единиц социальной батареи.|The entire caravan loses 1d5 Social Battery.",
  "Из-за печки экипаж получает 1 урон огнём за каждое плечо поездки.|The heater deals 1 fire damage to the crew for each leg of the trip.",
  "Ничего не сломалось.|Nothing broke.","Машина загорается через 1d5 ходов следующего боя.|The vehicle catches fire after 1d5 turns in the next fight.",
  "Критический урон во фронтальную проекцию.|Apply front-side critical damage.","Поездка расходует вдвое больше топлива.|Double fuel use for the trip.",
  "Мотор глохнет через 1d5 ходов следующего боя. Примените критический урон в боковую проекцию.|The engine stops after 1d5 turns in the next fight. Apply side critical damage.",
  "Замените колесо на привале или езжайте на ободе.|Replace the wheel at camp or drive on the rim.","Мощность снижена вдвое до ремонта.|Halve Power until repaired.",
  "Случайный пассажир выпадает и получает одну тупую травму с помехой.|A random passenger falls out and takes one blunt wound with Disadvantage.",
  "Машина поедет после долива 4 литров масла.|Add 4 liters of engine oil before driving.","Работает только задняя передача.|Only reverse gear works."
];

const bullsRolls={
  bullsOrigin:{formula:"1d10",page:"5–6",outcomes:bullsOriginResults},
  bullsBattery:{formula:"2d10+25",page:"4"},
  bullsBurnout:{formula:"1d10",modifier:"bullsDebt",page:"4–5",outcomes:bullsBurnoutResults},
  bullsLegs:{formula:"1d3+2",page:"3"},
  bullsComponent:{formula:"1d10",page:"17",note:"Сверьте число с таблицей узлов поражённой проекции автомобиля.|Use the rolled number on the component table for the side that was hit."},
  bullsBreakdown:{formula:"1d10",page:"18",outcomes:bullsBreakdownResults},
  bullsLida:{formula:"1d10",modifier:"bullsLegsTravelled",page:"26",outcomes:bullsLidaResults}
};

function playsetRollDescription(row) {
  if(!own(bullsRolls,row.label))return "";
  const {outcomes,note}=bullsRolls[row.label];
  const result=Number(row.result);
  if(outcomes&&Number.isSafeInteger(result)&&result>=1)return bi(outcomes[Math.min(result,outcomes.length)-1]);
  return note?bi(note):"";
}

function renderPlaysetRolls() {
  const area=$("#playset-dice-section");
  if(!area)return;
  area.hidden=!activePlayset;
  area.innerHTML=!activePlayset?"":panel("playsetRolls",`<p>${esc(activePlayset.name)}</p>${activePlayset.id===bullsV6Fingerprint
    ?`<div class="roll-grid">${Object.keys(bullsRolls).map(key=>button(key,"playsetRoll",key)).join("")}</div>`
    :`<p class="muted">${t("playsetRollUnsupported")}</p>`}`);
}

function openPlaysetRoll(key) {
  if(activePlayset?.id!==bullsV6Fingerprint||!own(bullsRolls,key))return;
  const {formula,modifier,page}=bullsRolls[key];
  const character=current;
  modalForm(t(key),`<p class="muted">${t("bullsFormula")} · ${esc(formula)}${modifier?` + ${t(modifier)}`:""} · ${fillMessage("gmSourcePage",page)}</p>
    ${modifier?number(modifier,0,0,99999):""}<div id="playset-roll-result" aria-live="polite"></div>`,async(data,form)=>{
    const offset=modifier?n(data.get(modifier),0,99999):0;
    const row={...diceExpression(formula+(offset?`+${offset}`:""),"normal"),label:key};
    await recordRoll(row,character);
    form.querySelector("#playset-roll-result").innerHTML=resultBox(row);
    return false;
  },"","roll");
}
