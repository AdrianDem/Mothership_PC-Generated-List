const bullsSkills = [
 ["Рейдер|Raider","6–7","Сходка (1 Легендарность, машина с экипажем); Поддержка (1 Легендарность, 10 скрапа или боеприпасов)|Rally (1 Legend, crewed car); Support (1 Legend, 10 scrap or ammo)","","Никакого нах милосердия!; Газ в пол, нах!; Не время течь!; Валим по-злому!; Собрались, нах!; Вызов; Запугивание; Боевой клич; Я хочу его скальп!; Шевелись!|No mercy!; Floor it!; No time to bleed!; Go hard!; Regroup!; Challenge; Intimidation; Battle cry; I want their scalp!; Move!"],
 ["Ганмастер|Gunmaster","7–8","Набивка лент (подготовка боезапаса без затрат)|Belt loading (prepare ammo at no cost)","Военный трофей; Мастер разборки|War trophy; Dismantling expert","Я их не из воздуха беру!; Моя цель!; На, держи!; Целеуказание!; Критическая уязвимость|I don’t make these out of thin air!; My target!; Catch!; Target designation!; Critical vulnerability"],
 ["Гризманки|Grease Monkey","8","Полевая доводка (+1 ко всем трём параметрам машины)|Field tuning (+1 to all three vehicle stats)","Золотые руки|Golden hands","Эй, аккуратней с ней!; Эй, смотри!; Подлатать!; Да ты задолбал!|Easy with her!; Hey, look!; Patch it up!; Enough already!"],
 ["Штурмовой хирург|Assault Surgeon","8–9","Полевая хирургия (1 медснабжение за лечение 1 раны); Это теперь моё! (извлечение органов)|Field surgery (1 medical supply to heal 1 wound); Mine now! (organ recovery)","Двойная эффективность; Медицинский трофей|Double efficiency; Medical trophy","Кто выживет — того я вылечу!; Мы тебя обязательно запомним!; И не такое у людей отрывало!; Просто заткни её пальцем!|Survive and I’ll heal you!; We’ll remember you!; I’ve seen worse!; Plug it with your finger!"],
 ["Визард|Wizard","9–10","Собрать дрон (1 техснабжение за базовый дрон); Радиопиратство (1 техснабжение для снижения риска)|Build a drone (1 tech supply for a basic drone); Radio piracy (1 tech supply to reduce risk)","Техно-трофей|Tech trophy","Помехи; Дроны!; Администрирование|Jamming; Drones!; Administration"],
 ["Решала|Fixer","10","Жёлтая ракета (вызвать торговца); Криптоторги (Интеллект, выигрыш или потеря 3d10 × 1000)|Yellow flare (summon a trader); Crypto trading (Intellect, gain or lose 3d10 × 1000)","Деловая жилка|Business sense","Снайпер 5 000; FPV-дрон 7 500; Пехота 25 000; Дрон РЭР/РЭБ 125 000; Подкрепление 175 000; Ганшип 250 000; Тяжёлый мех 500 000|Sniper 5,000; FPV drone 7,500; Infantry 25,000; EW drone 125,000; Reinforcements 175,000; Gunship 250,000; Heavy mech 500,000"],
 ["Перехватчик|Interceptor","10–11","Подкинуть! (удвоить добычу скраперов); Тюнинг (10 скрапа за +1 ко всем параметрам машины)|Give a lift! (double scrapper loot); Tuning (10 scrap for +1 to all vehicle stats)","Рэди, стэди, гоу!; Мани-шифт|Ready, steady, go!; Money Shift","Трамплин; 180 / 360; Подрезать; PIT-манёвр; Газ, газ, газ!|Ramp; 180 / 360; Cut off; PIT maneuver; Gas, gas, gas!"],
 ["Воин дорог|Road Warrior","11–12","Завтра будет хуже (2d5 ХП и 5 патронов с флешеттами); Пустынный рок (восстановление отряда)|Tomorrow will be worse (2d5 HP and 5 flechette rounds); Desert rock (party recovery)","Злая езда; Бывало и хуже|Mean driving; Seen worse","Это просто царапина!; Напролом!; Абордаж!; Хитрый выстрел; Дисциплина огня|Just a scratch!; Break through!; Board!; Trick shot; Fire discipline"],
 ["Сталкер|Stalker","12","Дозорный (защита от ночной засады); Что-нибудь на ужин (добыча еды)|Sentry (prevent night ambush); Something for dinner (forage)","Зоркий глаз; Нюх на опасность|Eagle eye; Danger sense","Вдогонку!; Тактический перекат; Коварная атака; Куда ты стреляешь?!; Дымовая граната со светомузыкой|Parting shot!; Tactical roll; Sneak attack; Watch your fire!; Smoke and flash grenade"],
 ["Штурмовой следопыт|Assault Pathfinder","12–13","Пересчёт маршрута (сократить или улучшить путь); Я знаю, где это! (объезд к точке интереса)|Recalculate route (shorten or improve route); I know the place! (detour to a point of interest)","Нет, мы не потерялись!; А я знаю короткую дорогу!|We’re not lost!; I know a shortcut!","Я знаю, где у них слепая зона!; В объезд, парни!; Не туда заехали!; Срезаем угол!; Коридор огня|I know their blind spot!; Detour!; Wrong turn!; Cut the corner!; Fire corridor"]
];
const bullsCamp=["Дрон снабжения|Supply drone","Радиоперехват|Radio intercept","Подлатать её|Patch her up","Собрать патронов|Make ammo","Лечение|Healing","Поиск скрапа|Scavenge scrap","Помощник|Helper","Горланит песни|Sing loudly","Добыть еду|Forage","Аварийный ремонт|Emergency repair"];
const isBulls=p=>p?.id===bullsV6Fingerprint;
const bullsClass=name=>bullsSkills.find(([pair])=>pair.split("|").some(s=>s.toLowerCase()===name?.trim().toLowerCase()));
function abilityLines(row){
  if(!row)return [];
  return ["Лагерные навыки|Camp skills","Пассивные способности|Passive abilities","Команды и способности|Commands and abilities"].flatMap((label,i)=>row[i+2]?[bi(label)+" · "+bi(row[i+2])]:[]);
}
function playsetSkillLines(c){
  return isBulls(c.playset)?abilityLines(bullsClass(c.playset.characterClass)):[];
}
function skillCard(row){
  return '<strong>'+esc(bi(row[0]))+' · PDF '+row[1]+'</strong>'+abilityLines(row).map(line=>'<p>'+esc(line)+'</p>').join("");
}
function skillLibrary(p){
  if(!isBulls(p))return "";
  return '<details><summary>'+bi("Навыки плейсета|Playset skills")+'</summary>'+bullsSkills.map(row=>'<details><summary>'+esc(bi(row[0]))+'</summary>'+skillCard(row)+'</details>').join("")+'<details><summary>'+bi("Кланмены · PDF 21–24|Clansmen · PDF 21–24")+'</summary>'+bullsV6Roster.map((row,i)=>'<p>'+esc(bi(row[1]))+' · '+esc(bi(bullsCamp[i]))+'</p>').join("")+'</details></details>';
}
function classPreview(name){
  const row=bullsClass(name);
  return row?skillCard(row):bi("Выберите класс плейсета для просмотра его навыков.|Choose a playset class to see its skills.");
}
function playsetClassField(c){
  const p=c.playset;
  if(!isBulls(p))return input("playsetClass",p.characterClass,"text",'maxlength="120"');
  return input("playsetClass",p.characterClass,"text",'maxlength="120" list="bulls-classes" autocomplete="off"')+'<datalist id="bulls-classes">'+bullsSkills.map(([pair])=>'<option value="'+esc(bi(pair))+'"></option>').join("")+'</datalist>';
}
function classSkillsPanel(c,editing=false){
  if(!isBulls(c.playset))return "";
  const name=c.playset.characterClass;
  const select=editing?"":'<label>'+t("playsetClass")+'<select id="sheet-bulls-class"><option value="">'+esc(bullsClass(name)?"—":name||"—")+'</option>'+bullsSkills.map(row=>'<option '+(row===bullsClass(name)?"selected":"")+'>'+esc(bi(row[0]))+'</option>').join("")+'</select></label>';
  return '<section class="panel"><strong>'+bi("Навыки плейсета|Playset skills")+'</strong>'+select+'<div data-class-preview>'+classPreview(name)+'</div></section>';
}
document.addEventListener("input",event=>{
  if(event.target.name!=="playsetClass")return;
  const area=event.target.form?.querySelector("[data-class-preview]");
  if(area)area.innerHTML=classPreview(event.target.value);
});
