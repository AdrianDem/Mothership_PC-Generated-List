function gmTable(id,title,results,zeroBased=false) {
  const width=zeroBased?10:1;
  const start=zeroBased?0:1;
  return {id,title,die:zeroBased?"d100-0":`d${results.length}`,
    entries:results.map((text,index)=>({min:start+index*width,max:start+(index+1)*width-1,text}))};
}

const gmTables=[
  gmTable("contract","Контракт|Contract",[
    "Заберите регистратор с судна, которое страховая уже списала. Заказчик оплачивает только неповреждённую пломбу.|Recover a recorder from a ship the insurer has written off. The client pays only if its seal is intact.",
    "Сопроводите инспектора на станцию, которая не принимает стыковки. Инспектор просит записывать переговоры.|Escort an inspector to a station that refuses docking. The inspector asks you to record all communications.",
    "Доставьте контейнер с самописцами до конца смены. Вес груза увеличивается после каждого запуска двигателей.|Deliver a case of loggers before the shift ends. The cargo gains weight every time the engines start.",
    "Найдите пропавшую ремонтную бригаду. Зарплатный терминал показывает, что она только что отработала смену.|Find a missing repair crew. Payroll shows that they just clocked out.",
    "Подтвердите личность единственного выжившего. Пассажирский список состоит из одного и того же имени.|Verify the identity of the sole survivor. Every passenger is listed under the same name.",
    "Выведите буксир из карантина. Местный диспетчер пообещал открыть шлюз лишь после вашего звонка.|Tow a ship out of quarantine. The controller promised to open the lock only after your call."
  ]),
  gmTable("location","Место действия|Location",[
    "Ледяное депо с одним отапливаемым отсеком и тремя занятыми койками.|An ice depot with one heated compartment and three occupied bunks.",
    "Кольцевая станция, где гравитация пропадает в одном и том же секторе каждые девять минут.|A ring station that loses gravity in the same sector every nine minutes.",
    "Пассажирский паром со служебным этажом, которого нет на плане эвакуации.|A passenger ferry with a service deck missing from its evacuation map.",
    "Карьер на тёмной стороне луны. Из выработки тянутся свежие воздушные шланги.|A quarry on the dark side of a moon. Fresh air hoses lead out of the mine.",
    "Теплица на старом спутнике. Ночью лампы освещают только пустые грядки.|A greenhouse on an old satellite. At night, its lamps light only the empty beds.",
    "Медицинский блок на платформе-заправщике. В регистратуре лежат записи на завтра.|A medical wing on a refuelling platform. Tomorrow's appointments are waiting at reception."
  ]),
  gmTable("encounter","Случайная встреча|Random encounter",[
    "У складского люка сидит докер. Он хочет выменять заряд батареи на схему вентиляции.|A dockworker by the cargo hatch offers a vent map for a battery charge.",
    "Под потолком проходит ремонтный дрон с чужим пропуском на зажиме.|A maintenance drone passes overhead with someone else's badge clipped to it.",
    "Двое эвакуированных спорят, кому принадлежит последняя капсула. У каждого есть ключ.|Two evacuees argue over the last pod. Both have a key.",
    "Из грузового лифта выходит холодильный техник. Он узнаёт одного персонажа по имени.|A refrigeration technician steps out of the freight lift and knows one character's name.",
    "На связи судно с тем же номером регистрации, что у корабля экипажа.|A ship on comms has the same registration number as the crew's ship.",
    "Дежурный робот собирает пустые шлемы и требует расписаться за каждый.|A duty robot collects empty helmets and insists on a signature for each one.",
    "В отсеке запирается уборочный аппарат. Он выводит на дисплей сообщения из журнала пропавшей смены.|A cleaning machine locks itself in a compartment and displays messages from the missing shift's log.",
    "За аварийной заслонкой кто-то стучит в такт шагам экипажа и замирает вместе с ним.|Someone behind an emergency shutter taps in time with the crew's footsteps and stops when they stop.",
    "Мимо иллюминатора проплывает спасательный пузырь. На его внутренней стенке видно имя станции.|An escape bubble drifts past the viewport. The station's name is written on its inner wall.",
    "В низком коридоре сидит неподвижная фигура. Её фонарь включается при каждом радиообмене.|A motionless figure sits in a low corridor. Its lamp switches on whenever anyone uses the radio."
  ],true),
  gmTable("incident","Авария или осложнение|Incident or complication",[
    "Герметичная дверь открывается только при снятом питании. От той же линии зависит связь.|A pressure door opens only with its power off. Communications share the circuit.",
    "Резерв воздуха ещё есть, но датчики начали показывать разные цифры.|There is air in reserve, but the gauges have begun to disagree.",
    "План эвакуации обновляется раньше, чем автоматика успевает переставить заслонки.|The evacuation map updates before the shutters have moved.",
    "Оплаченная стыковка заканчивается через десять минут. Диспетчер требует очистить причал.|Paid docking ends in ten minutes. Traffic control demands that you clear the berth.",
    "После перезапуска терминал принимает пароли сотрудников в обратном порядке смен.|After rebooting, the terminal accepts staff passwords in reverse shift order.",
    "Грузовой манипулятор заклинило. Его ручной пульт находится снаружи корпуса.|The cargo arm jams. Its manual controls are outside the hull."
  ]),
  gmTable("signal","Сигнал или улика|Signal or clue",[
    "Аварийный канал передаёт расписание включения света на неделю вперёд.|The distress channel is broadcasting next week's lighting schedule.",
    "Запись переговоров заканчивается просьбой назвать цвет скафандра следующего посетителя.|A recording ends by asking for the next visitor's suit colour.",
    "Камера показывает открытый отсек. На записи с соседней камеры его дверь запечатана.|One camera shows an open compartment. The next camera shows the same door sealed.",
    "Отметки контрольного обхода сделаны на несколько минут позже текущего корабельного времени.|The inspection stamps are a few minutes later than the current ship time.",
    "Тихий радиосигнал становится чётче, когда местную антенну отворачивают от источника.|A faint radio signal becomes clearer when the local antenna points away from its source.",
    "На обороте старой пломбы записан позывной ещё не прибывшего корабля.|A ship that has not arrived yet has its call sign written on the back of an old seal."
  ]),
  gmTable("salvage","Находка|Salvage",[
    "Действующий диагностический терминал. В журнале есть данные за день, которого нет в календаре станции.|A working diagnostic terminal with logs from a day missing from the station calendar.",
    "Набор заводских ключей с метками трёх уже закрытых доков.|A set of factory keys marked for three docks that have already closed.",
    "Портативная батарея с полным зарядом и мигающим индикатором чужой инвентаризации.|A fully charged portable battery blinking with another company's inventory code.",
    "Магнитная кассета с картой грузовых отсеков. Один отсек помечен как «жилой».|A magnetic cassette of cargo deck plans. One hold is labelled “occupied”.",
    "Коробка фильтров со свежей датой упаковки и печатью ликвидированной фирмы.|A box of filters with a fresh packing date and the stamp of a defunct company.",
    "Бумажный журнал с фамилиями смены и отдельным столбцом «вернулся другим».|A paper duty log with a separate column headed “came back different”."
  ]),
  gmTable("npc","НИП или наёмник|NPC or contractor",[
    "Монтажник готов провести экипаж через технические люки. Ему нужны записи о работе прежней бригады.|A rigger can lead the crew through service hatches and wants the previous shift's records.",
    "Курьер знает, кто заказал груз. Сначала он просит взять с него письменную расписку.|A courier knows who ordered the cargo and asks for a signed receipt first.",
    "Ремонтный андроид держит список обещаний на бумаге. Его наниматель исчез до оплаты.|A repair android keeps a paper list of promises. Its employer disappeared before paying.",
    "Бывший диспетчер помнит запасные частоты. На одной из них кто-то до сих пор отвечает его позывным.|A former controller remembers the backup channels. Someone still answers under their call sign.",
    "Врач готов помочь, если команда вернёт ящик с образцами из отключённой лаборатории.|A doctor will help if the crew retrieves a sample case from a shut-down lab.",
    "Оператор дронов ищет место на борту. В его договоре запрещено называть пункт назначения.|A drone operator wants a berth. Their contract forbids naming the destination."
  ]),
  gmTable("pet","Питомец или спутник|Pet or companion",[
    "Доковый кот ложится только рядом с разгерметизированными дверями.|A dock cat only lies down beside depressurised doors.",
    "Мягкий ремонтный робот таскает обрывок одеяла и прячется при звуке насоса.|A soft-bodied repair robot drags a scrap of blanket and hides when a pump starts.",
    "Белая птица отвечает свистом на трёхтоновые сигналы аварийного маяка.|A white bird whistles back at the emergency beacon's three-tone signal.",
    "Лабораторная улитка всегда ползёт к самой тёплой переборке.|A laboratory snail always crawls toward the warmest bulkhead.",
    "Карманный дрон следует за владельцем последнего просканированного пропуска.|A pocket drone follows whoever carries the last badge it scanned.",
    "Старый пёс отказывается проходить через обозначенные на карте выходы.|An old dog refuses to go through the exits marked on the map."
  ])
];
