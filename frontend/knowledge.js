Object.assign(words,{
  knowledge:"База знаний|Knowledge base",
  knowledgeIntro:"Как создать персонажа, играть с листом и поделиться картой. Справка доступна офлайн.|Learn how to create a character, play from the sheet, and share a map. This guide is available offline."
});

const guide = [
  ["Создание персонажа|Creating a character",[
    "Пошаговое создание подходит для нового персонажа по правилам 1e. Выберите класс и имя. Приложение бросит характеристики и спасброски, применит поправки класса и подберёт стартовые навыки и снаряжение. На следующем экране можно изменить числа и указать стресс. «Перебросить» меняет параметры класса и стартовое снаряжение, а введённый стресс сохраняется.|Guided creation is for a new character using the 1e rules. Choose a class and name. The app rolls stats and saves, applies class modifiers, and assigns starting skills and gear. Review the numbers and set Stress on the next screen. Reroll regenerates the starting stats and gear while preserving the Stress you entered.",
    "Ручное создание подходит для переноса готового листа или домашних правил. Выберите класс и впишите свои значения, в том числе текущий и минимальный стресс. Навыки и снаряжение можно добавить после сохранения. Кнопка «Сгенерировать имя» работает в обоих режимах.|Custom creation is for entering an existing sheet or using house rules. Choose a class and enter your own values, including current and minimum Stress. You can add skills and gear after saving. Generate name works in either mode.",
    "«Быстрая генерация» сразу создаёт персонажа со случайным классом, именем и стартовыми параметрами.|Quick generate immediately creates a character with a random class, name, and starting values."
  ]],
  ["Лист и сохранение|Character sheet and saving",[
    "В «Экипаже» нажмите правой кнопкой на строку персонажа или выберите «⋯». В меню можно открыть редактирование, удалить выбранного персонажа с подтверждением или импортировать лист из JSON.|In Crew, right-click a character or select ⋯. Use the menu to edit, confirm deletion of the selected character, or import a sheet from JSON.",
    "Откройте персонажа в разделе «Экипаж». Кнопками «−» и «+» меняйте здоровье, раны, стресс и броню. Крупное число на карточке стресса показывает текущее значение, а подпись ниже — минимум персонажа. Предел по правилам равен 20. Для изменения максимального здоровья, статуса и других полей откройте «Редактировать». Портрет можно загрузить прямо на листе.|Open a character in Crew. Use − and + to track Health, Wounds, Stress, and Armor. The large Stress number is the current value, and the caption below shows the character’s minimum. The rules cap Stress at 20. To change maximum Health, status, or other fields, choose Edit. You can upload a portrait directly from the sheet.",
    "Счётчики, отметки навыков и броски сохраняются сразу. Для полей в окне редактирования и записей в журнале нажмите «Сохранить».|Counters, skill selections, and rolls are saved immediately. Choose Save when editing profile fields or journal entries.",
    "В «Настройках» можно выбрать тему, настроить свои цвета и проверить обновления. В настольном приложении там же можно выбрать папку, где будут обновляться JSON-копии листов.|Open Settings to select a theme, customize its colors, or check for updates. On desktop, you can also choose a folder for automatic JSON copies of your character sheets.",
    "Для ведения игры на вкладке «Дом» выберите «ГМ» и откройте пульт ГМ. Можно бросить по одной таблице, собрать сцену из четырёх бросков или добавить свои диапазоны и результаты. История бросков ГМ хранится на этом устройстве.|To run a game, choose Warden on Home and open the Warden console. Roll one table, build a scene from four rolls, or add your own ranges and outcomes. Warden roll history stays on this device."
  ]],
  ["Снаряжение, навыки и журнал|Gear, skills, and journal",[
    "Во вкладке «Снаряжение» добавьте предмет из списка или создайте свой. Формулу урона можно вписать, например, как 2d10+1. Она появится в меню броска урона для этого персонажа.|In Gear, add an item from the catalog or create your own. Enter a damage formula such as 2d10+1. It will appear in that character’s damage roll menu.",
    "Отметьте изученные навыки во вкладке «Навыки», чтобы выбирать их бонусы при проверках. В «Журнале» можно записать заметки и состояния и посмотреть историю бросков.|Select learned skills in Skills so their bonuses can be applied to checks. Use Journal to save notes and conditions or review the roll history."
  ]],
  ["Броски|Dice rolls",[
    "В «Костях» выберите персонажа или оставьте свободные броски. Для проверок характеристики и спасбросков можно выбрать подходящий навык и указать преимущество или помеху. «Прочие броски» содержат испытания отдыха и смерти.|In Dice, choose a character or use standalone rolls. For stat checks and saves, select an applicable skill and set Advantage or Disadvantage. Other rolls contains Rest and Death saves.",
    "Для обычного броска введите формулу, например 2d10+5. Результаты, привязанные к персонажу, можно найти в журнале его листа.|For a free roll, enter an expression such as 2d10+5. Rolls made with a character selected appear in their journal."
  ]],
  ["Карты и жетоны|Maps and tokens",[
    "В «Картах» создайте локацию и задайте число рядов и столбцов. Рисуйте пол, стены и двери на сетке или загрузите план. Добавьте свободный жетон либо жетон персонажа с портретом. Для перемещения выберите жетон, затем нужную клетку.|In Maps, create a location and set its rows and columns. Draw floors, walls, and doors on the grid or upload a floor plan. Add a custom token or a character token with a portrait. To move it, select the token, then select its destination cell.",
    "«Код карты» сохраняет снимок плана, клеток и жетонов. Отправьте его игрокам. На другом устройстве они откроют «Загрузить карту по коду» и вставят код или выберут TXT. После изменений карты создайте новый код.|Map code captures a snapshot of the image, cells, and tokens. Share it with the players. On another device, they can choose Load map from code and paste it or pick the TXT file. Generate a new code after making changes."
  ]],
  ["Перенос данных и PDF|Backups and PDF",[
    "Персонажи хранятся на устройстве. «Экспорт JSON» на листе сохраняет одного персонажа, а «Резервная копия» в «Экипаже» сохраняет всех. На другом устройстве откройте «Импорт JSON».|Characters are stored on your device. Export JSON on a sheet exports one character. Back up all in Crew exports the entire roster. Use Import JSON on the other device.",
    "«Скачать PDF» сохраняет лист для чтения или печати. Для последующего редактирования и импорта используйте JSON. Карты переносятся по коду.|Download PDF saves a sheet for reading or printing. Use JSON for later editing and importing. Transfer maps with a map code."
  ]]
];

function renderKnowledge() {
  main.innerHTML = `<section class="hero"><h1>${t("knowledge")}</h1><p>${t("knowledgeIntro")}</p></section>
    <div class="guide">${guide.map(([title,paragraphs],index)=>`<details class="panel" ${index===0?"open":""}>
      <summary>${esc(bi(title))}</summary>
      <div>${paragraphs.map(paragraph=>`<p>${esc(bi(paragraph))}</p>`).join("")}</div>
    </details>`).join("")}</div>`;
}
