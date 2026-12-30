Object.assign(words,{
  knowledge:"База знаний|Knowledge base",
  knowledgeIntro:"Выберите раздел или найдите нужную команду и инструкцию. Поиск работает без интернета.|Choose a section or search for a command or instructions. Search works offline.",
  knowledgeBasics:"Базовая работа программы|App basics",knowledgeCrew:"Экипаж|Crew",knowledgeGm:"Гейм-мастер|Game Master",
  knowledgeSearch:"Поиск по базе знаний|Search the knowledge base",knowledgeClear:"Очистить поиск|Clear search",
  knowledgeExample:"Например: резервная копия, импланты, туман войны|Try: backup, implants, fog of war",
  knowledgeNoResults:"Ничего не найдено. Попробуйте другое название или более короткий запрос.|No results. Try another name or a shorter query.",
  knowledgeResultCount:"Найдено статей: {0}|Articles found: {0}",knowledgeSections:"Разделы базы знаний|Knowledge base sections",
  creationSource:"Официальный лист Mothership 1e и материалы издателя|Official Mothership 1e character sheet and downloads",
  tutorial:"Обучение|Tutorial", tutorialSkip:"Пропустить|Skip", tutorialProgress:"Шаг|Step", tutorialLocale:"Язык приложения|App language"
});

const tutorialPages=[
  ["Выберите режим|Choose a mode",
    "На вкладке «Дом» выберите «Игрок», чтобы вести экипаж, или «Гейм-мастер», чтобы открыть генераторы событий, локаций и персонажей ведущего. Режим можно изменить в любой момент.|On Home, choose Player to manage your crew or Game Master to open the event, location, and GM character generators. You can switch modes at any time."],
  ["Создайте персонажа|Create a character",
    "В «Экипаже» откройте «Пошаговое создание» для автоматических бросков и поправок класса. Выберите «Ручное создание», если переносите готовый лист или бросаете свои кости. Здесь же можно выбрать навыки и снаряжение и настроить портрет.|In Crew, choose Guided creation to roll Stats and Saves and apply class modifiers. Use Custom creation to copy an existing sheet or enter your own rolls. You can choose skills and equipment and create a portrait in either mode."],
  ["Играйте с листом и картой|Use your sheet and maps",
    "Откройте лист, чтобы менять здоровье, раны и стресс. Нажмите на характеристику или откройте «Кости» для броска. Результаты для выбранного персонажа сохраняются в его истории. В «Картах» можно создать план локации и передать его игрокам по коду.|Open a sheet to track Health, Wounds, and Stress. Select a Stat or open Dice to roll. Rolls for a selected character are saved to their history. In Maps, create a location map and share it with a code."],
  ["Сохраните копию и найдите подсказки|Back up and find help",
    "Листы сохраняются на устройстве. В «Экипаже» можно выгрузить резервную копию JSON, а с листа скачать PDF. Подробные инструкции есть в «Базе знаний». Это обучение можно снова открыть на вкладке «Дом».|Sheets are saved on this device. Export a JSON backup from Crew or download a PDF from a character sheet. See the Knowledge base for details. You can reopen this tutorial from Home."]
];

function renderTutorial(step=0) {
  const [title,description]=tutorialPages[step];
  const last=step===tutorialPages.length-1;
  modal.innerHTML=`<form method="dialog" aria-labelledby="tutorial-title"><h2 id="tutorial-title" tabindex="-1">${esc(bi(title))}</h2>
    ${step===0?`<div class="actions" role="group" aria-label="${esc(t("tutorialLocale"))}">
      ${["ru","en"].map(locale=>`<button type="button" value="${locale}" data-tutorial-locale aria-pressed="${language===locale}">${locale.toUpperCase()}</button>`).join("")}</div>`:""}
    <div class="muted">${t("tutorialProgress")} ${step+1} / ${tutorialPages.length}</div><p>${esc(bi(description))}</p>
    <div class="actions">${step>0?`<button type="button" data-tutorial-back>${t("prev")}</button>`:""}
      <button type="submit" class="primary">${t(last?"done":"next")}</button>
      ${last?button("knowledge","nav","knowledge","",'data-tutorial-guide'):`<button type="submit" formnovalidate data-tutorial-skip>${t("tutorialSkip")}</button>`}</div></form>`;
  if(!modal.open)modal.showModal();
  modal.querySelector("#tutorial-title").focus();
  const form=modal.querySelector("form");
  form.addEventListener("submit",event=>{
    if(last||event.submitter?.hasAttribute("data-tutorial-skip"))return;
    event.preventDefault();
    renderTutorial(step+1);
  });
  form.querySelector("[data-tutorial-back]")?.addEventListener("click",()=>renderTutorial(step-1));
  form.querySelector("[data-tutorial-guide]")?.addEventListener("click",()=>modal.close());
  for(const control of form.querySelectorAll("[data-tutorial-locale]"))control.addEventListener("click",()=>{
    language=control.value;
    try {localStorage.setItem("flight-ledger-lang",language);} catch {}
    render();
    renderTutorial(step);
    modal.querySelector(`[data-tutorial-locale][value="${language}"]`).focus();
  });
}

function showFirstRunTutorial() {
  try {
    const key="flight-ledger-tutorial-seen";
    if(localStorage.getItem(key))return;
    localStorage.setItem(key,"1");
  } catch {}
  renderTutorial();
}

const guide = [
  ["basics","Начало работы|Getting started",[
    "При первом запуске откроется короткое обучение. Его можно пропустить или пройти заново через «Дом → Обучение».|A short tutorial opens on first launch. You can skip it or replay it from Home → Tutorial.",
    "На вкладке «Дом» выберите «Игрок» или «Гейм-мастер». Режим запоминается. В режиме игрока доступны экипаж, кости и карты. Режим гейм-мастера открывает генераторы и листы персонажей ведущего. Переключиться можно и в «Настройках».|On Home, choose Player or Game Master. Your choice is saved. Player mode includes Crew, Dice, and Maps. Game Master mode unlocks generators and the GM's character sheets. You can also switch in Settings.",
    "На узком экране откройте «Меню» для перехода между разделами или смены языка RU / EN. Панель закрывается после выбора раздела. На Android её также можно закрыть системной кнопкой «Назад».|On narrow screens, open Menu to navigate or switch between RU and EN. The drawer closes after you choose a section. On Android, the system Back button also closes it.",
    "Для работы с листами, портретами, костями и картами аккаунт и интернет не нужны. Интернет понадобится для проверки обновлений и открытия внешних источников.|Sheets, portraits, dice, and maps work without an account or internet access. You need internet access to check for updates or open external references."
  ]],
  ["basics","Что находится в главном меню|What each main tab does",[
    "«Дом» открывает обучение и переключает режим. «Экипаж» хранит листы и позволяет создать, открыть или перенести персонажа. «Кости» нужны для бросков с выбранным персонажем или отдельно от листа. «Карты» открывают план, сетку, инструменты рисования и жетоны.|Home opens the tutorial and switches modes. Crew holds character sheets and lets you create, open, or transfer a character. Dice handles rolls with a selected character or independently. Maps contains plans, the grid, drawing tools, and tokens.",
    "«Справочник» помогает быстро сверить игровые термины и правила. «База знаний» объясняет работу приложения. «Настройки» управляют оформлением, обновлениями и папкой копий. В режиме «Гейм-мастер» отдельная вкладка открывает таблицы, лут, бестиарий и нашивки.|Reference helps you look up game terms and rules. The Knowledge base explains how to use the app. Settings manages appearance, updates, and the backup folder. Game Master mode adds a tab for tables, loot, the bestiary, and quest patches."
  ]],
  ["crew","Создание персонажа|Creating a character",[
    "«Пошаговое создание». Выберите класс и нажмите «Вперёд». Приложение бросит кости для каждого показателя, применит поправки класса и предложит навыки и комплект. Если у класса есть поправка к одной характеристике, выберите её на первом шаге. Чтобы изменить выпавшие характеристики и спасброски, нажмите «Перебросить».|Guided creation. Pick a class and select Next. The app rolls each score, applies class modifiers, and suggests skills and gear. If your class adjusts one Stat of your choice, select it on the first step. Use Reroll to roll new Stats and Saves.",
    "«Ручное создание». Впишите итоговые числа из готового листа или бросьте кости сами и внесите результаты с учётом класса. Приложение вводит характеристики и спасброски с нуля и не добавляет классовые поправки повторно. Если сочетание введённых чисел недостижимо на старте для этого класса, подтвердите «Использовать нестандартные значения». Это позволяет перенести опытного персонажа или использовать правила вашей группы.|Custom creation. Enter final values from a sheet, or roll your own dice and enter the class-adjusted results. Stats and Saves start at zero and the app does not apply class modifiers again. If the combination could not be rolled at creation for that class, confirm Use custom values. This lets you move over an experienced character or use your group's house rules.",
    "Распределять общий запас очков в Mothership 1e не нужно. Для Силы, Скорости, Интеллекта и Боя бросьте по 2d10 + 25 (27–45 до поправок). Для Рассудка, Страха и Тела бросьте по 2d10 + 10 (12–30 до поправок). Складывайте числа на двух десятигранниках. После бросков примените поправки класса.|Mothership 1e has no shared pool of points to allocate. Roll 2d10 + 25 separately for Strength, Speed, Intellect, and Combat (27–45 before modifiers). Roll 2d10 + 10 separately for Sanity, Fear, and Body (12–30 before modifiers). Add the two dice together and then apply class modifiers.",
    "Потолок зависит от класса и показателя. Например, у Морпеха Бой может достигнуть 55. У Андроида Интеллект может достигнуть 65, если штраф −10 назначен другой характеристике, а Страх может быть от 72 до 90. Поэтому 80 в Страхе Андроида допустимо, но 80 во всех характеристиках выходят за пределы стартовых бросков.|The maximum depends on the class and score. For example, a Marine can reach 55 Combat. An Android can reach 65 Intellect if the −10 penalty goes to another Stat, and can start with a Fear Save between 72 and 90. A Fear Save of 80 is valid for an Android, but 80 in every Stat is outside the starting rolls.",
    "В форме создания блоки «Статус», «Характеристики», «Спасброски», «Стартовые навыки» и «Снаряжение» показывают стартовые правила. Перед сохранением приложение перечислит нестандартные значения и навыки без обязательных предшественников.|Character setup groups Status, Stats, Saves, Starting skills and Inventory with their starting rules. Before saving, the app lists custom values and skills with missing prerequisites.",
    "В «Стартовых навыках» отметьте нужные навыки. В «Стартовом комплекте» выберите предмет и нажмите «Добавить». Кнопками «−» и «+» меняйте количество, а «×» убирает позицию. Здесь же можно выбрать нашивку и безделушку или вписать свои. Кредиты при этом не списываются.|In Starting skills, select the skills you want. In Starter inventory, pick an item and select Add. Use − and + to change quantity or × to remove the item. Choose or enter your own patch and trinket in the same section. Starting gear does not spend credits.",
    "В ручном и пошаговом режимах пустое поле «Текущий стресс» сохраняется как 0. Минимальный стресс вводится отдельно. «Перебросить» в пошаговом режиме обновляет характеристики и сохраняет имя, стресс, выбранные навыки, комплект и портрет.|In custom and guided creation, leaving Current Stress blank saves it as 0. Minimum Stress is a separate field. Reroll in guided creation refreshes stats while keeping the name, Stress, selected skills, gear, and portrait.",
    "«Быстрая генерация» создаёт лист со случайными именем и классом. Начальный текущий стресс равен 0. Изменить параметры и снаряжение можно в готовом листе.|Quick creation generates a sheet with a random name and class. Current Stress starts at 0. You can change the stats and gear on the completed sheet."
  ],"https://www.tuesdayknightgames.com/pages/mothership-resources-downloads"],
  ["crew","Плейсеты PDF при создании персонажа|PDF playsets during character creation",[
    "Откройте «Плейсеты» в боковом меню и нажмите «Загрузить PDF плейсета». Библиотека доступна игроку и гейм-мастеру. В ней можно переименовать плейсет, скачать исходный PDF или удалить его.|Open Playsets in the sidebar and select Import playset PDF. Both players and Game Masters can use the library to rename a playset, download the original PDF, or remove it.",
    "На вкладке «Дом» выберите «Набор шаблонов». По умолчанию выбран «Классический Mothership». Выбор применяется к пошаговому, ручному и быстрому созданию. В ручном режиме можно вписать класс из плейсета и перенести значения из PDF. Пошаговое и быстрое создание выполняют стартовые броски Mothership 1e.|Choose a Template set in Home. Classic Mothership is selected by default. Your selection applies to guided, manual, and quick creation. Manual creation lets you enter a playset class and copy values from the PDF. Guided and quick creation use Mothership 1e starting rolls.",
    "При выборе классического Mothership в списке остаются классические персонажи. При выборе плейсета классические персонажи и персонажи выбранного плейсета показаны в двух группах. Тот же выбор действует в «Костях» и разделах Гейм-мастера. На карте он также определяет, кого можно добавить как жетон.|Classic Mothership shows the classic crew. Selecting a playset shows classic characters and characters from that playset in two groups. Dice and the Game Master sections use the same selection. This also determines which characters and opponents you can place on maps.",
    "Название плейсета сохраняется в листе и в экспорте персонажа. Сам PDF хранится в локальной библиотеке. Чтобы пользоваться PDF на другом устройстве, отправьте файл игроку, и он сможет загрузить его у себя.|The playset name is saved on the sheet and in character exports. The PDF itself stays in the local library. To use it on a different device, send the file to the player so they can import it locally."
  ]],
  ["crew","Быстрая генерация, имя, возраст и пол|Quick creation, name, age, and gender",[
    "«Быстрая генерация» использует основу, выбранную в «Экипаже». Приложение выбирает класс, делает стартовые броски и подбирает имя, возраст, пол, обращение и портрет. Для обращения выбирается Mr., Ms. или Mx. по сгенерированному полу. Затем всё можно изменить на листе через «Редактировать» или «Конструктор портрета».|Quick creation uses the source selected in Crew. The app chooses a class, makes the starting rolls, and generates a name, age, gender, title, and portrait. It assigns Mr., Ms., or Mx. based on the generated gender. You can make changes using Edit or Portrait creator on the sheet.",
    "В пошаговом и ручном режиме можно задать имя самостоятельно или нажать «Сгенерировать имя». Если поменять пол после генерации, приложение обновит сгенерированное имя. Введённое вручную имя сохранится. В списке «Обращение или звание» есть Mr., Ms., Dr., Lt., Cpt. и другие варианты. Для произвольного текста выберите «Своё обращение или звание». Местоимения можно выбрать из списка, вписать самостоятельно или оставить пустыми. При быстрой генерации приложение подставляет стандартный вариант по выбранному полу. Его можно изменить на листе.|In Guided and Custom creation, enter a name yourself or select Generate name. Changing gender refreshes a generated name and preserves a manually entered one. Title or rank lists presets such as Mr., Ms., Dr., Lt., and Cpt. Select Custom title or rank to enter your own. For pronouns, choose a preset, enter your own, or leave the field blank. Quick creation sets the default for the generated gender. You can change it on the sheet."
  ]],
  ["crew","Экипаж, лист и портрет|Crew, sheets, and portraits",[
    "В «Экипаже» ищите по имени или классу и при необходимости применяйте фильтр статуса. Нажмите на строку, чтобы открыть лист. Правый клик или «⋯» открывает действия «Редактировать», «Удалить» и импорт JSON. Удаление запрашивает подтверждение.|In Crew, search by name or class and use the status filter if needed. Select a row to open the sheet. Right-click or choose ⋯ for Edit, Delete, and JSON import. Deleting a character asks for confirmation.",
    "Кнопки «−» и «+» на листе меняют здоровье, раны, броню и текущий стресс. Текущий стресс можно вручную снизить до 0. Подпись «Мин. стресс» показывает отдельное значение, которое учитывается при испытании отдыха. Через «Редактировать» можно изменить пределы, характеристики, имя, кредиты и статус, а также скопировать лист.|Use − and + on the sheet to track Health, Wounds, Armor, and current Stress. Current Stress can be lowered manually to 0. Min. Stress is a separate value used by Rest Saves. Edit lets you change limits, stats, name, credits, and status or duplicate the sheet.",
    "На листе есть действия «Нанести урон», «Восстановить здоровье», «Отметить сессию» и «Проверка паники». Нажмите прямо на характеристику или спасбросок, чтобы сделать проверку. Реакция на травму и записанные состояния видны на листе.|The sheet has Apply damage, Restore Health, Log a session, and Panic check actions. Select a stat or save to roll it directly. The sheet also shows the Trauma Response and recorded conditions.",
    "Укажите возраст и пол при создании или в «Конструкторе портрета». Конструктор подбирает основу взрослого портрета по этим полям. Возраст влияет на выбор возрастной группы, а черты, причёску, одежду и фон можно настроить отдельно. «Случайная внешность» подбирает новый вариант с учётом указанных данных.|Set age and gender during setup or in Portrait creator. The editor uses those fields to choose an adult portrait base. Age selects an age group, and you can customize features, hair, outfit, and background separately. Randomize appearance generates a new look using the selected details.",
    "Сохранённый портрет можно изменить через «Конструктор портрета». Для своей картинки нажмите «Загрузить портрет». Команда «Убрать портрет» находится в редактировании листа.|Reopen Portrait creator to edit a saved portrait. Select Upload portrait to use your own image. Remove portrait is available in the character editor."
  ]],
  ["crew","Снаряжение, навыки и журнал|Gear, skills, and journal",[
    "Во вкладке «Снаряжение» поищите предмет в каталоге. «Взять» добавляет его сразу, а «Купить» списывает цену из кредитов. Можно добавить свой предмет, изменить количество и боезапас, указать цену, заметку и формулу урона. Снаряжение с формулой появляется в меню броска урона.|In Gear, search the catalog. Acquire adds an item directly, while Buy deducts its price from your credits. You can add custom items, change quantity or charges, and enter a price, note, and damage formula. Gear with a formula appears in the damage roll menu.",
    "Во вкладке «Навыки» отмечайте изученные навыки уровней «Знаток», «Эксперт» и «Мастер». При проверке выбирается один подходящий бонус. В «Журнале» можно записать заметки, состояния и обучение, указать нашивку и безделушку. Для этих полей нажмите «Сохранить».|In Skills, mark learned skills in the Trained, Expert, and Master tiers. A check uses one applicable skill bonus. In Journal, you can enter notes, conditions, training, a patch, and a trinket. Select Save for these fields.",
    "История новых бросков хранит дату и местное время, результат, режим и применённый навык. Для проверки записи откройте «Журнал» персонажа или выберите его в «Костях». В старых записях видны только данные, которые были сохранены. Журнал хранит до 40 последних бросков персонажа.|New roll entries show the date and local time, result, mode, and any skill used. To review a character's rolls, open their Journal or select them in Dice. Older entries show the details that were originally stored. The journal keeps the character's latest 40 rolls."
  ]],
  ["basics","Кости и наборы кубиков|Dice and dice pools",[
    "На вкладке «Кости» нажмите «Выбрать персонажа» и введите имя или класс. При одном совпадении нажмите Enter или «Выбрать». Если результатов несколько, выделите нужного персонажа. Чтобы бросать отдельно от листов, выберите «Свободные броски». Такие результаты доступны в текущем сеансе.|In Dice, select Select character and enter a name or class. If there is one match, press Enter or Select. If there are multiple matches, select the character you want. Choose Standalone rolls to roll without a sheet. Those results are available during the current session.",
    "Для быстрого броска нажмите кнопку с формулой. Для смешанного броска раскройте «Набор кубиков», укажите количество для каждого нужного типа и нажмите «Бросить набор». Можно также ввести формулу вручную, например 2d10+3d6+2. За раз можно бросить до 100 кубиков.|Select a formula button for a quick roll. For a mixed roll, open Dice pool, enter the quantity for each die type, and select Roll pool. You can also type a formula such as 2d10+3d6+2. A roll can contain up to 100 dice.",
    "«Модификатор» задаёт обычный бросок, преимущество или помеху. С преимуществом или помехой весь набор бросается дважды. Для свободных формул приложение берёт соответственно большую или меньшую сумму.|Modifier sets a Normal, Advantage, or Disadvantage roll. With Advantage or Disadvantage, the entire pool is rolled twice. For free-form dice rolls, the higher or lower total is used, respectively."
  ]],
  ["basics","Броски плейсета|Playset rolls",[
    "Выберите плейсет на вкладке «Дом» и откройте «Кости». Для «Пока бегут Быки», редакция 6, доступны происхождение и класс, социальная батарея, выгорание, длина зоны, критический урон и поломки. Для выгорания введите текущий Долг, а для поломок «Лиды» — число пройденных плеч. Результат и исход таблицы сохраняются в историю бросков.|Choose a playset in Home, then open Dice. Revision 6 of While the Bulls Run includes origin and class, Social Battery, burnout, zone length, critical damage, and breakdown rolls. Enter current Debt for burnout and legs travelled for Lida breakdowns. The total and table outcome are available in roll history."
  ]],
  ["crew","Проверки, урон и паника|Checks, damage, and panic",[
    "В наборе кубиков поправка ±N применяется один раз к сумме. Оружие хранит свою формулу урона и особые эффекты. В атаке и уроне можно указать собственную поправку и режим броска.|In a dice pool, the modifier applies once to the total. Weapons store their own damage formula and special effects. Attack and damage dialogs let you choose a situational modifier and roll mode.",
    "Для «Проверки характеристики» или «Спасброска» выберите показатель, подходящий навык и режим броска. Если персонаж не выбран, введите порог вручную. Результат показывает исход и применённый порог.|For a Stat check or Save, choose the stat, any applicable skill, and the roll mode. Enter a target manually if no character is selected. The result shows the outcome and target that was used.",
    "В «Броске урона» выберите оружие, безоружную атаку или свою формулу. «Бросок ранения» предлагает пять типов травм. Чтобы изменить здоровье и счётчик ран персонажа, используйте «Нанести урон» на его листе.|In Damage roll, choose a weapon, an unarmed attack, or a custom formula. Wound roll offers five injury types. To update a character's Health and Wounds, use Apply damage on their sheet.",
    "«Проверка паники» использует текущий стресс. В «Прочих бросках» находятся «Испытание отдыха» и «Испытание смерти». Испытание отдыха учитывает минимальный стресс. Результат испытания смерти скрыт до нажатия «Открыть результат».|Panic check uses current Stress. Other rolls contains Rest and Death saves. A Rest Save takes minimum Stress into account. A Death Save remains concealed until you select Reveal result."
  ]],
  ["basics","Карты, жетоны и обмен|Maps, tokens, and sharing",[
    "В «Картах» нажмите «Новая карта». В поле «Тип карты» выберите пустую сетку или готовую локацию, например космопорт, бар или тоннели. Задайте от 4 до 80 клеток по каждой стороне. «Загрузить план» добавляет картинку под сеткой. В «Настройках карты» можно поменять размеры, название или удалить карту.|In Maps, select New map. Under Map type, choose a blank grid or a location such as a spaceport, bar, or tunnels. Set each side to 4–80 cells. Upload map image places a picture beneath the grid. Use Map settings to resize, rename, or delete the map.",
    "Добавьте «Свободный жетон» со своим именем, цветом и картинкой или «Жетон персонажа» с его портретом. В режиме «Двигать жетоны» выберите жетон и клетку, перетащите его или воспользуйтесь стрелками. Выбранный жетон можно убрать. Масштаб меняется кнопками «−», «+» и «Подогнать».|Add a Custom token with a name, color, and image, or a Character token with their portrait. In Move tokens mode, select a token and a cell, drag it, or use the arrow keys. You can remove a selected token. Use −, +, and Fit board to change the zoom.",
    "В «Картах» включите «Показывать маршрут». Жетон оставляет след от перетаскивания, кликов по клеткам и движения стрелками. «Очистить маршрут» стирает след выбранного жетона.|In Maps, enable Show route. The route follows dragging, selecting cells, and moving with the arrow keys. Clear route clears the selected token’s trail.",
    "Откройте «Код карты» и скопируйте код или скачайте TXT. Получатель открывает «Загрузить карту по коду» и вставляет код либо выбирает TXT. Код передаёт снимок карты, сетку, фон и жетоны. Чтобы поделиться последующими изменениями, отправьте новый код.|Open Map code and copy the code or download it as a TXT file. The recipient chooses Load map from code and pastes it or loads the TXT. The code captures the map, grid, background, and tokens. Send a new code to share later changes."
  ]],
  ["gm","Гейм-мастер и таблицы|Game Master and tables",[
    "В панели гейм-мастера нажмите «Бросить» на таблице контрактов, локаций, встреч, происшествий, сигналов и улик, находок, персонажей и подрядчиков или питомцев. «Посмотреть таблицу» показывает диапазоны. «Собрать сцену» объединяет четыре броска на контракт, место, встречу и осложнение. Результаты остаются в отдельной истории гейм-мастера.|In the Game Master panel, roll on tables for contracts, locations, encounters, incidents, signals and clues, salvage, characters and contractors, or pets. View table shows all ranges. Build a scene combines four rolls for a contract, location, encounter, and complication. Results stay in the separate Game Master history.",
    "В «Своих таблицах» нажмите «Добавить таблицу». Укажите название и кость. В каждой строке запишите число или диапазон и текст результата, разделяя поля вертикальной чертой. Второй язык необязателен. Заполните все значения без пропусков и пересечений. Для d100 (00–99) начните с 00. Свои таблицы можно редактировать и удалять.|In Custom tables, choose Add table. Enter a name and die. Each line contains a number or range and its outcome, separated by a vertical bar. A second language is optional. Cover the full range without gaps or overlaps. Start at 00 for d100 (00–99). You can edit or delete custom tables."
  ]],
  ["gm","Бестиарий и шаблоны врагов|Bestiary and enemy templates",[
    "В «Бестиарии» задайте диапазоны характеристик врага, а для званий, оружия, брони и снаряжения добавьте варианты с весами. В «Картах» нажмите «Добавить врага», выберите шаблон и кликните по клетке. Каждый клик создаёт отдельного врага. Боевые характеристики видны гейм-мастеру.|In Bestiary, set enemy stat ranges, then add weighted outcomes for ranks, weapons, armor and gear. In Maps, choose Add enemy, pick a template, and click a cell. Each click creates an independent enemy. The Game Master can see its combat stats.",
    "Чтобы получить шаблоны из «Пока бегут Быки», загрузите PDF редакции 6 в «Плейсеты», откройте «Бестиарий → Импорт из плейсета» и отметьте нужные карточки кланменов. Импорт сохраняет Бой, Инстинкт, число ран, ХП на рану, оружие, цену и номер страницы плейсета. Уже добавленные карточки отмечены в предпросмотре. Для просмотра импортированных карточек выберите плейсет на вкладке «Дом».|To import templates from While the Bulls Run, add the revision 6 PDF in Playsets, open Bestiary → Import from playset, and select the clansmen you need. The import keeps Combat, Instinct, Wounds, HP per wound, weapons, cost, and the source page. Previously added templates are marked in the preview. Select their playset in Home to see them in Bestiary.",
    "На вкладке «Дом» выберите классический Mothership или плейсет. При выборе плейсета бестиарий покажет классические шаблоны и шаблоны этого плейсета отдельными группами. Новый шаблон добавляется в выбранный набор.|Choose Classic Mothership or a playset in Home. Selecting a playset shows the classic templates and that playset’s templates in two groups. New templates are added to the selected set.",
    "Например, у бойца можно указать Силу 45–65 и задать звания с весами 80 для рядового, 15 для сержанта и 5 для лейтенанта. Для оружия, брони и снаряжения создайте отдельные списки. Остановить расстановку можно кнопкой над картой.|For example, set a trooper’s Strength to 45–65 and enter ranks as 80 Private, 15 Sergeant, and 5 Lieutenant. Create separate lists for weapons, armor, and gear. Use the button above the map to finish placing enemies."
  ]],
  ["gm","Лут, кредиты и болезни|Loot, credits, and illnesses",[
    "На вкладке «Дом» выберите набор, затем откройте «Лут и события». При выборе плейсета общие таблицы и таблицы плейсета отображаются отдельно. Новые таблицы сохраняются в выбранном наборе. Веса 60, 25, 10, 4 и 1 дают соответствующие проценты. Строка с весом и пустым названием означает, что ничего не найдено. Для денег введите минимум и максимум, а для вымышленной болезни выберите причину заражения.|Choose a set in Home, then open Loot and events. Selecting a playset shows classic and playset tables separately. New tables are saved to the selected set. Weights of 60, 25, 10, 4 and 1 give matching percentages. A weighted row with a blank name produces no loot. Enter a minimum and maximum for credits, or choose an exposure for fictional illness."
  ]],
  ["gm","Ландшафт, питомцы и персонажи ведущего|Terrain, pets, and GM characters",[
    "В панели гейм-мастера откройте «Сгенерировать ландшафт». Выберите локацию, например космопорт, городские тоннели, бар, корабль экипажа, офис или подводный бункер, и задайте размеры сетки. Можно сразу поставить случайного питомца. На готовой карте ведите кистью с зажатой кнопкой, перетащите от начала до конца прямой линии или залейте соседние клетки одного типа. Радиус 0 рисует по одной клетке за раз.|From the Game Master panel, choose Generate landscape. Pick a location such as a spaceport, tunnels, bar, crew ship, office, or underwater bunker, and set the grid size. You can place a random pet at the same time. On the generated map, drag with the brush, drag from one endpoint to the other for a straight line, or fill adjacent cells of the same type. Radius 0 paints one cell at a time.",
    "В «Картах» в режиме гейм-мастера нажмите «Добавить питомца». Выберите органического, синтетического, авторского или случайного питомца. По желанию измените имя, изображение, здоровье, ранения и инстинкты. Нажмите на жетон, чтобы посмотреть характеристики. Они передаются вместе с кодом карты.|While in Game Master mode, choose Add a pet in Maps. Pick an organic, synthetic, original, or random pet. You can customize its name, portrait, Health, Wounds and Instincts. Select its token to see its stats. These are included in the map code.",
    "«Сгенерировать персонажа» создаёт отдельный лист для отыгрыша. Укажите класс и имя или оставьте выбор генератору. Снаряжение, навыки и зацепка сохраняются в листе. Ищите его в «Экипаже» по пометке «Персонаж гейм-мастера». В режиме игрока эти листы скрыты.|Generate a character creates a sheet for the Game Master to play. Choose the class and name or let the app decide. Gear, skills, and a roleplaying hook are saved with the sheet. Look for the Game Master character label in Crew. Player mode hides these sheets."
  ]],
  ["crew","Варианты портрета и импланты|Portrait variants and implants",[
    "В конструкторе портрета можно отдельно выбрать варианты лица и причёски или перебросить только эти варианты. Ползунок меняет возраст на портрете, а одежду можно выбрать вручную или применить её вид из инвентаря.|The portrait creator lets you choose face and hairstyle variants independently or reroll just those variants. Change the portrait’s age with the slider. Choose the outfit manually or use the look of a clothing item from inventory.",
    "На вкладке «Импланты» укажите тип, сторону, описание и числовые поправки. Включённые эффекты суммируются для указанных проверок или урона. Киберглаза и киберруки видны на созданном портрете, а на загруженном отображаются значки.|In Implants, enter the type, side, description, and numeric modifiers. Enabled modifiers stack for the selected checks or damage. Cybernetic eyes and arms appear on generated portraits. Uploaded portraits show markers."
  ]],
  ["basics","Оформление|Appearance",[
    "В «Настройки → Оформление» выберите тёмную, светлую, системную или свою тему. Откройте «Настроить оформление», чтобы изменить цвет фона, карточек и акцента. В предпросмотре можно проверить результат или вернуть цвета по умолчанию.|In Settings → Appearance, choose Dark, Light, System, or Custom. Open Customize appearance to change background, card, and accent colors. Use the preview to check the result or reset the colors.",
    "Через «Выбрать картинку» загрузите фон до 32 МБ в поддерживаемом устройством формате. Настройте видимость изображения. «Пипетка с картинки» берёт цвет из предпросмотра, а «Подобрать цвета» предлагает палитру. На поддерживаемых устройствах доступна и «Пипетка с экрана». Нажмите «Сохранить», чтобы применить изменения.|Use Choose image to load a wallpaper up to 32 MB in a format your device supports. Adjust image visibility. Pick from image samples a preview color, and Match colors to image suggests a palette. Pick from screen is available on supported devices. Select Save to apply changes."
  ]],
  ["gm","Нашивки за квесты|Quest patches",[
    "Выберите набор на вкладке «Дом» и создайте нашивку в разделе «Нашивки за квесты» в режиме Гейм-мастера. У плейсета свой раздел нашивок рядом с классическими. Чтобы выдать нашивку, выберите персонажей или передайте игроку код. На листе игрок может вставить код или загрузить TXT. Клик по миниатюре открывает изображение.|Choose a set in Home and create a patch in Quest patches in Game Master mode. Playset patches appear separately alongside the classic set. Award a patch by selecting characters or sharing its code. Players can paste the code or load the TXT file from their sheet. Click a thumbnail to open the image."
  ]],
  ["gm","Туман войны и видимость жетонов|Fog of war and token visibility",[
    "На карте включите туман войны и откройте исследованные клетки. Выбранный жетон можно скрыть отдельно. Код карты содержит открытые участки и видимые жетоны. После изменений отправьте новый код.|Enable fog of war and reveal explored cells. Hide individual tokens separately. The map code contains revealed areas and visible tokens. Share a new code after making changes."
  ]],
  ["basics","Автосохранение, JSON и PDF|Autosave, JSON, and PDF",[
    "Рабочие листы хранятся на устройстве. Счётчики, навыки и результаты бросков сохраняются сразу. Для окон редактирования и записей журнала нажмите «Сохранить». В браузерной версии данные привязаны к текущему профилю браузера.|Working sheets are stored on your device. Counters, skills, and rolls save immediately. Select Save in editors and for journal notes. Browser data is tied to the current browser profile.",
    "«Экспорт JSON» на листе сохраняет одного персонажа. «Резервная копия» в «Экипаже» сохраняет персонажей, доступных в текущем режиме. Для переноса откройте «Импорт JSON» на другом устройстве. Карты передаются отдельно по коду.|Export JSON on a sheet saves one character. Back up all in Crew saves the characters visible in the current mode. On another device, use Import JSON. Transfer maps separately with a map code.",
    "В настольном приложении откройте «Настройки → Сохранение персонажей → Выбрать папку» для автоматических JSON-копий. «Скопировать все листы» записывает копии сразу. Папка выбирается отдельно от локальной базы приложения. На Android и в браузере используйте ручную «Резервную копию».|On desktop, go to Settings → Character storage → Choose folder to enable automatic JSON copies. Copy all sheets writes copies immediately. This folder is separate from the app's local database. On Android and in the browser, use Back up all manually.",
    "«Скачать PDF» сохраняет готовый лист с портретом для чтения и передачи. «Печать / PDF» открывает печать, если её поддерживает устройство. Для восстановления и редактирования листа используйте JSON.|Download PDF saves a finished sheet with its portrait for reading and sharing. Print / PDF opens printing where supported by your device. Use JSON to restore and edit a sheet."
  ]],
  ["basics","Обновления и справочник|Updates and reference",[
    "Откройте «Настройки → Обновления → Проверить обновления». Выберите стабильную версию или ЗБТ. В приложении нажмите «Скачать», дождитесь проверки и нажмите «Установить». В браузере скачайте новый HTML-файл и откройте его. При запуске приложение проверяет наличие нового стабильного релиза.|Open Settings → Updates → Check for updates. Select a stable release or beta. In the app, choose Download, wait for verification, then choose Install. In a browser, download and open the new HTML file. The app checks for a newer stable release at startup.",
    "Установщик Windows предлагает папку C:\\LogovoChertil\\Flight Ledger и создаёт ярлык на рабочем столе. На последнем экране можно запустить приложение. Папка установки и папка для JSON-копий настраиваются отдельно.|The Windows installer suggests C:\\LogovoChertil\\Flight Ledger and creates a desktop shortcut. You can launch the app from the finish page. The install location and JSON-copy folder are configured separately.",
    "В «Справочнике» собраны краткие подсказки по проверкам, панике и состояниям, а также ссылки на материалы 1e и русскоязычную вики.|Reference contains quick notes on checks, Panic, and conditions, plus links to 1e resources and the Russian-language wiki."
  ]]
];

const knowledgeCategories={basics:"knowledgeBasics",crew:"knowledgeCrew",gm:"knowledgeGm"};
const knowledgeAliases={
  basics:"старт интерфейс программа help обучение settings настройки",
  crew:"персонаж character sheets лист игрок профиль игрока",
  gm:"гм мастер ведущий варден warden gm ведущего"
};
const knowledgeTopicAliases={
  "Автосохранение, JSON и PDF":"бэкап backup восстановление сохранение листа резервные копии экспорт импорт",
  "Быстрая генерация, имя, возраст и пол":"генератор генерация персонажа имя женский мужской",
  "Варианты портрета и импланты":"киберглаз киберрука протез внешность фото cybernetic",
  "Карты, жетоны и обмен":"карта маршрут перемещение траектория токен token grid",
  "Лут, кредиты и болезни":"находки деньги кредит случайные предметы суммы loot",
  "Туман войны и видимость жетонов":"скрытие врага видимость fog"
};
let knowledgeCategory="basics",knowledgeQuery="";

const knowledgeNormalize=value=>value.toLowerCase().replace(/ё/g,"е").normalize("NFKC");
function knowledgeTopics(query) {
  const tokens=knowledgeNormalize(query).match(/[\p{L}\p{N}]+/gu)??[];
  if(!tokens.length)return guide.filter(([category])=>category===knowledgeCategory);
  return guide.map(entry=>{
    const [category,title,paragraphs]=entry;
    const topic=title.split("|")[0];
    const headings=knowledgeNormalize(title+" "+(knowledgeTopicAliases[topic]??""));
    const text=knowledgeNormalize(paragraphs.join(" ")+" "+knowledgeAliases[category]+" "+words[knowledgeCategories[category]]);
    let score=0;
    for(const token of tokens){
      if(headings.includes(token))score+=3;
      else if(text.includes(token))score++;
      else return null;
    }
    return {entry,score};
  }).filter(Boolean).sort((a,b)=>b.score-a.score).map(row=>row.entry);
}

function showKnowledgeTopics() {
  const results=$("#knowledge-results");
  if(!results)return;
  const searching=/[\p{L}\p{N}]/u.test(knowledgeQuery);
  const items=knowledgeTopics(knowledgeQuery);
  $("#knowledge-status").textContent=searching?(items.length?fillMessage("knowledgeResultCount",items.length):t("knowledgeNoResults")):"";
  for(const tab of main.querySelectorAll("[data-knowledge-category]")){
    tab.setAttribute("aria-pressed",String(!searching&&knowledgeCategory===tab.dataset.knowledgeCategory));
  }
  results.innerHTML=(searching?"":`<h2>${t(knowledgeCategories[knowledgeCategory])}</h2>`)+
    items.map(([category,title,paragraphs,source],index)=>`<details class="panel" ${index===0?"open":""}>
    <summary>${esc(bi(title))}${searching?` <small class="muted knowledge-topic-category">· ${t(knowledgeCategories[category])}</small>`:""}</summary>
    <div>${paragraphs.map(paragraph=>`<p>${esc(bi(paragraph))}</p>`).join("")}
    ${source?`<a href="${esc(source)}" target="_blank" rel="noopener noreferrer">${esc(t("creationSource"))}</a>`:""}</div></details>`).join("");
}

function renderKnowledge() {
  main.innerHTML=`<section class="hero"><h1>${t("knowledge")}</h1><p>${t("knowledgeIntro")}</p></section>
    <section class="panel knowledge-index"><div class="knowledge-search-row">
      <label>${t("knowledgeSearch")}<input type="search" id="knowledge-query" value="${esc(knowledgeQuery)}"
        placeholder="${esc(t("knowledgeExample"))}" autocomplete="off"></label>
      <button type="button" id="knowledge-clear">${t("knowledgeClear")}</button></div>
      <div class="tabs" role="group" aria-label="${t("knowledgeSections")}">${Object.entries(knowledgeCategories).map(([key,label])=>
        `<button type="button" data-knowledge-category="${key}" aria-pressed="false">${t(label)}</button>`).join("")}</div></section>
    <p id="knowledge-status" role="status"></p><div class="guide" id="knowledge-results"></div>`;
  const field=$("#knowledge-query"),clear=$("#knowledge-clear");
  const search=()=>{
    knowledgeQuery=field.value.trim();
    clear.hidden=!knowledgeQuery;
    showKnowledgeTopics();
  };
  field.addEventListener("input",search);
  clear.addEventListener("click",()=>{field.value="";search();field.focus();});
  for(const tab of main.querySelectorAll("[data-knowledge-category]")){
    tab.addEventListener("click",()=>{
      knowledgeCategory=tab.dataset.knowledgeCategory;
      field.value="";
      search();
    });
  }
  search();
}
