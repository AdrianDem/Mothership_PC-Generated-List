"use strict";

const STRESS_LIMIT = 20;

const words = {
  creditsRange:"Целое число от 0 до 999,999,999|A whole number from 0 to 999,999,999",
  stressCurrent:"Текущий стресс|Current Stress", stressLimit:"Предел стресса|Stress limit", panicDieResult:"Результат d20|d20 result",
crew:"Экипаж|Crew", dice:"Кости|Dice", reference:"Справочник|Reference", offline:"Локальный журнал персонажей|Local character ledger",
intro:"Создавайте персонажей Mothership 1e и ведите их между игровыми сессиями. Данные хранятся в этом браузере.|Create Mothership 1e characters and track them between sessions. Data is saved in this browser.",
new:"Создать персонажа|New character", random:"Быстрая генерация|Quick generate", import:"Импорт JSON|Import JSON", backup:"Резервная копия|Back up all", search:"Поиск по имени или классу|Search by name or class", all:"Все статусы|All statuses", active:"В строю|Active", retired:"В отставке|Retired", dead:"Погиб|Deceased", next:"Вперёд|Next", prev:"Назад|Previous",
empty:"Здесь появятся ваши персонажи|Your characters will appear here", nothing:"По этому запросу ничего не найдено|No matching characters", page:"Страница|Page", back:"К экипажу|Back to crew", name:"Имя|Name", role:"Класс|Class", create:"Создать|Create", reroll:"Перебросить|Reroll", cancel:"Отмена|Cancel", save:"Сохранить|Save", sheet:"Лист|Sheet", gear:"Снаряжение|Inventory", skills:"Навыки|Skills", journal:"Журнал|Journal",
strength:"Сила|Strength", speed:"Скорость|Speed", intellect:"Интеллект|Intellect", combat:"Бой|Combat", sanity:"Рассудок|Sanity", fear:"Страх|Fear", body:"Тело|Body", stats:"Характеристики|Stats", saves:"Испытания|Saves", health:"Здоровье|Health", wounds:"Раны|Wounds", stress:"Стресс|Stress", minStress:"Мин. стресс|Min. Stress", maxHealth:"Макс. здоровье|Max Health", maxWounds:"Макс. ран|Max Wounds", armor:"Пункты брони|Armor points", credits:"Кредиты|Credits", score:"Выжито сессий|Sessions survived", panic:"Проверка паники|Panic check", trauma:"Реакция на травму|Trauma response", status:"Статус|Status", pronouns:"Местоимения|Pronouns", player:"Игрок|Player",
edit:"Редактировать|Edit", portrait:"Загрузить портрет|Upload portrait", clearPortrait:"Убрать портрет|Remove portrait", export:"Экспорт JSON|Export JSON", print:"Печать / PDF|Print / PDF", duplicate:"Скопировать|Duplicate", remove:"Удалить|Delete", removeQuestion:"Удалить этого персонажа?|Delete this character?", details:"Данные персонажа|Character details", numbers:"Показатели|Vitals", notes:"Заметки|Notes", conditions:"Состояния|Conditions", training:"Изучаемые навыки и сроки|Skills in training and time remaining", trinket:"Безделушка|Trinket", patch:"Нашивка|Patch",
catalog:"Каталог|Catalog", addItem:"Добавить предмет|Add item", item:"Предмет|Item", quantity:"Количество|Quantity", ammo:"Боезапас / заряды|Ammo / charges", price:"Цена за единицу|Unit price", total:"Итого|Total", acquire:"Взять|Acquire", buy:"Купить|Buy", funds:"Недостаточно кредитов|Not enough credits", custom:"Свой предмет|Custom item", personalGear:"У персонажа|Carried items", noGear:"Инвентарь пуст|Inventory is empty", weapon:"Оружие|Weapon", equipment:"Экипировка|Equipment", supply:"Расходники|Supplies", damage:"Урон|Damage",
trained:"Знаток|Trained", expert:"Эксперт|Expert", master:"Мастер|Master", selectSkills:"Отметьте изученные навыки. В проверке применяется один подходящий бонус.|Select known skills. One applicable bonus is applied to a check.",
modifier:"Модификатор|Modifier", normal:"Обычный|Normal", advantage:"Преимущество|Advantage", disadvantage:"Помеха|Disadvantage", skillBonus:"Подходящий навык|Applicable skill", noSkill:"Без навыка|No skill", roll:"Бросить|Roll", target:"Порог|Target", success:"Успех|Success", failure:"Провал|Failure", criticalSuccess:"Критический успех|Critical success", criticalFailure:"Критический провал|Critical failure", panicClear:"Самообладание сохранено|Composure held", panicHit:"Примени эффект из таблицы паники|Apply the matching panic table effect", addStress:"Добавить 1 стресс|Add 1 Stress", overflow:"Стресс достиг 20. Уменьшите подходящий показатель вручную.|Stress is at 20. Reduce an appropriate stat or save manually.", expression:"Формула (например, 2d10+5)|Expression (e.g. 2d10+5)", invalidDice:"Введите формулу вида 2d10+5. Поддерживаются d5, d10, d20, d100 и другие кости до d1000.|Enter an expression like 2d10+5. Supports d5, d10, d20, d100, and other dice up to d1000.", history:"История бросков|Roll history", noRolls:"Бросков пока нет|No rolls yet", invalidFile:"Файл не удалось прочитать. Выберите JSON, экспортированный из Flight Ledger.|Could not read the file. Choose JSON exported by Flight Ledger.", fileError:"Не удалось прочитать изображение.|Could not read the image.", storageError:"Не удалось сохранить данные в браузере. Проверьте доступное место и настройки хранения.|Could not save in this browser. Check available space and storage settings.", loading:"Загрузка…|Loading…", saved:"Сохранено|Saved", imported:"Импортировано|Imported", unnamed:"Без имени|Unnamed", result:"Результат|Result", skillsHelp:"У навыка эксперта или мастера должен быть хотя бы один предшествующий навык. Схема связей есть на официальном листе.|Expert and Master skills require at least one prerequisite. See the official sheet for the skill tree.",
sources:"Источники|Sources", official:"Официальный профиль 1e (EN)|Official 1e profile (EN)", wiki:"Русскоязычная вики|Russian-language wiki", panicTable:"Таблица паники (RU)|Panic table (RU)", officialRules:"Руководство игрока (EN)|Player’s Survival Guide (EN)", refIntro:"Краткая памятка для игры. Полные таблицы и формулировки доступны в источниках.|Quick rules for play. Full tables and wording are available in the linked sources.",
checksRule:"Бросьте 1d100 (00–99) и сравните с показателем плюс один бонус навыка. Нужен результат ниже порога. 00 — критический успех, 90–99 — провал. Дубли делают результат критическим. Провал даёт стресс, а критический провал требует проверки паники.|Roll 1d100 (00–99) against the stat or save plus one skill bonus. Roll below the target. 00 always critically succeeds, and 90–99 always fails. Doubles make the result critical. Failed checks add Stress and critical failures trigger Panic.",
panicRule:"Бросьте 1d20. Если результат выше текущего стресса, персонаж держится. Иначе примените эффект из таблицы по выпавшему числу.|Roll 1d20. A result higher than current Stress holds off Panic. Otherwise look up the matching effect for the result.",
conditionsRule:"Здоровье, раны, пункты брони и боеприпасы можно обновлять прямо в листе. Последствия ран и стресс сверх 20 остаются за столом.|Update Health, Wounds, Armor Points, and ammo directly in the sheet. Resolve wound effects and Stress above 20 at the table.",
portraitHelp:"Изображение сжимается до 192 × 192 пикселей и хранится вместе с персонажем.|The image is resized to 192 × 192 pixels and stored with the character.",
randomHelp:"Приложение бросит кости для каждой характеристики и каждого спасброска, затем применит поправки класса.|The app rolls each Stat and Save, then applies class modifiers.",
manualHelp:"Введите итоговые значения с готового листа или бросьте кости сами и учтите поправки класса. Приложение их повторно не добавит.|Enter final values from a sheet, or roll your own dice and apply class modifiers. The app will not add the modifiers again.",
startingRollHelp:"Характеристики и спасброски получены бросками с поправками класса. Чтобы получить новые результаты, нажмите «Перебросить».|Stats and Saves include class modifiers. Select Reroll to roll new results.",
customStatsWarning:"Такое сочетание характеристик и спасбросков выходит за пределы стартовых бросков этого класса по Mothership 1e.|This combination of Stats and Saves is outside the possible starting rolls for this class in Mothership 1e.",
confirmCustomStats:"Использовать нестандартные значения|Use custom values"
};

const attributes = ["strength","speed","intellect","combat","sanity","fear","body"];
const coreStats = attributes.slice(0,4);
const classes = {
marine: {name:"Морпех|Marine", trauma:"Если вы паникуете, союзники рядом проходят испытание страха.|When you panic, nearby allies make a Fear Save.", base:["Military Training","Athletics"], mods:{combat:10,body:10,fear:20}, wounds:3, gear:["fatigues","knife","stim"]},
android: {name:"Андроид|Android", trauma:"Союзники рядом проходят испытания страха с помехой.|Nearby allies make Fear Saves at Disadvantage.", base:["Linguistics","Computers","Mathematics"], mods:{intellect:20,fear:60}, choice:-10, wounds:3, gear:["uniform","toolkit","radio"]},
scientist: {name:"Учёный|Scientist", trauma:"Если вы проваливаете испытание рассудка, союзники рядом получают 1 стресс.|When you fail a Sanity Save, nearby allies gain 1 Stress.", base:[], mods:{intellect:10,sanity:30}, choice:5, wounds:2, gear:["fatigues","medkit","scanner"]},
teamster: {name:"Работяга|Teamster", trauma:"Раз за сессию вы можете пройти проверку паники с преимуществом.|Once per session, take Advantage on a Panic Check.", base:["Industrial Equipment","Zero-G"], mods:{strength:5,speed:5,intellect:5,combat:5,sanity:10,fear:10,body:10}, wounds:2, gear:["vacc","cutter","patchkit","toolkit"]}
};
const skillGroups = [
["Archaeology|Археология","Art|Искусство","Athletics|Атлетика","Botany|Ботаника","Chemistry|Химия","Computers|Компьютеры","Geology|Геология","Industrial Equipment|Промышленное оборудование","Jury-Rigging|Умелые руки","Linguistics|Лингвистика","Mathematics|Математика","Military Training|Военная подготовка","Rimwise|Знание окраин","Theology|Теология","Zero-G|Невесомость","Zoology|Зоология"],
["Asteroid Mining|Добыча на астероидах","Ecology|Экология","Explosives|Взрывчатка","Field Medicine|Полевая медицина","Firearms|Огнестрельное оружие","Hacking|Хакинг","Hand-to-Hand Combat|Рукопашный бой","Mechanical Repair|Ремонт","Mysticism|Мистицизм","Pathology|Патология","Pharmacology|Фармакология","Physics|Физика","Piloting|Пилотирование","Psychology|Психология","Wilderness Survival|Выживание"],
["Artificial Intelligence|Искусственный интеллект","Command|Командование","Cybernetics|Кибернетика","Engineering|Инженерное дело","Exobiology|Ксенобиология","Hyperspace|Гиперпространство","Planetology|Планетология","Robotics|Робототехника","Sophontology|Софонтология","Surgery|Хирургия","Xenoesotericism|Ксеноэзотерика"]
];
const skills = Object.fromEntries(skillGroups.flatMap((group, tier) => group.map(pair => {
  const [en, ru] = pair.split("|");
  return [en, {name:ru+"|"+en, tier, bonus:[10,15,20][tier]}];
})));
const items = {
  fatigues:["Рабочая одежда|Work clothes","armor",null,"ПБ 1.|AP 1.",0,1],
  uniform:["Униформа|Uniform","armor",null,"ПБ 1.|AP 1.",0,1],
  vacc:["Скафандр|Vaccsuit","armor",null,"ПБ 3. Защита для выхода в вакуум.|AP 3. Protection for work in vacuum.",0,3],
  knife:["Боевой нож|Combat knife","weapon",null,"Клинок ближнего боя.|A close-range blade."],
  stim:["Стимулятор|Stimpak","supply",null,"Медицинский стимулятор.|A medical stimulant."],
  toolkit:["Набор инструментов|Tool kit","equipment",null,"Ручные инструменты для обслуживания техники.|Hand tools for equipment maintenance."],
  radio:["Рация|Radio","equipment",null,"Связь с экипажем.|Crew communications."],
  medkit:["Аптечка|Medkit","equipment",null,"Набор для оказания первой помощи.|A kit for first aid."],
  scanner:["Сканер|Scanner","equipment",null,"Портативный датчик.|A portable sensor."],
  cutter:["Лазерный резак|Laser cutter","weapon",null,"Инструмент для резки металла.|A tool for cutting metal.",1],
  patchkit:["Набор заплаток|Patch kit","supply",null,"Герметизация небольших пробоин.|Seals small breaches."],
  crowbar:["Монтировка|Crowbar","equipment",25,"Рычаг для вскрытия и сдвигания предметов.|A lever for prying or moving objects."],
  binoculars:["Бинокль|Binoculars","equipment",150,"Приближает удалённые объекты в 20 раз.|Offers 20× magnification."],
  blanket:["Майларовое одеяло|Mylar blanket","equipment",10,"Компактное теплоотражающее покрывало.|A compact reflective thermal blanket."],
  camping:["Походный набор|Camping gear","equipment",1000,"Запас для ночёвки и ориентирования вне базы.|Supplies for shelter and navigation away from base."],
  drone:["Спасательный дрон|Rescue drone","equipment",10000,"Дистанционно управляемый дрон для спасработ.|A remote-controlled rescue drone."],
  jetpack:["Реактивный ранец|Jetpack","equipment",75000,"Даёт возможность летать. Полной заправки хватает на два часа.|Enables flight, with up to two hours on a full tank."],
  rebreather:["Ребризер|Rebreather","equipment",500,"Фильтрует воздух и обеспечивает до 20 минут дыхания под водой.|Filters air and supports up to 20 minutes underwater."],
  rations:["Сухпаёк (7 шт.)|Rations (7 pack)","supply",70,"Индивидуальный запас еды.|Personal food supply."],
  glow:["Химсвет (5 шт.)|Glowsticks (5 pack)","supply",5,"Одноразовые источники света.|Disposable lights."],
  rad:["Таблетки от радиации (5 шт.)|Radiation pills (5 pack)","supply",200,"Средство от радиоактивного облучения.|Medication for radiation exposure."]
};
const signature = {trinket:["Ключ от списанного шаттла|Key to a decommissioned shuttle","Неисправный датчик кислорода|Broken oxygen gauge","Кассета с шумом прибоя|Cassette of ocean sounds","Стекло от старого визора|Glass from an old visor"],patch:["Сборочная бригада 12|Assembly crew 12","Проверено в вакууме|Vacuum tested","Последняя смена|Last shift","Дальний рейс|Long haul"]};

signature.trinket.push(
  "Жетон без номера|Unnumbered claim token","Слепок неизвестного ключа|Cast of an unknown key",
  "Пустая ампула с подписью|Signed empty vial","Кольцо из обмотки кабеля|Ring made from wire sleeving",
  "Тепловой снимок пустой койки|Thermal image of an empty bunk","Шахматный конь из реголита|Regolith chess knight",
  "Детский браслет с орбиты|Child's orbital wristband","Сувенирный билет на последний рейс|Souvenir ticket for the last flight",
  "Магнит с шахты № 6|Magnet from mine No. 6","Герметичный конверт из обсерватории|Sealed observatory envelope",
  "Бусина из манометра|Bead from a pressure gauge","Пломба списанного грузового отсека|Decommissioned cargo seal");
signature.patch.push(
  "Вернулись своим ходом|Made it back under our own power","Не открывать изнутри|Do not open from inside",
  "Трижды на орбите|Three times in orbit","Смена закончится на рассвете|Shift ends at dawn",
  "Экипаж спасательного буя|Rescue beacon crew","Станция на связи|Station on the line",
  "План Б на обратной стороне|Plan B on the reverse","Груз без получателя|Cargo without a consignee",
  "Ветераны холодного дока|Cold dock veterans","Синяя смена|Blue shift",
  "Карантин пройден|Cleared quarantine","Снаружи тише|Quieter outside");
