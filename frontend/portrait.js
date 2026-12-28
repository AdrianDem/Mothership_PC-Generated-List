Object.assign(words,{
  portraitCreate:"Конструктор портрета|Portrait creator",
  portraitRandom:"Случайная внешность|Randomize appearance",
  portraitPreview:"Предпросмотр портрета|Portrait preview",
  portraitShuffleVariants:"Новый вариант тех же параметров|New variant with the same settings",
  portraitFaceVariant:"Вариант лица|Face variant",portraitHairVariant:"Вариант причёски|Hair variant",
  portraitAgeSlider:"Возраст на портрете (10–100)|Portrait age (10–100)",portraitGear:"Одежда из инвентаря|Clothing from inventory",
  portraitCustomOutfit:"Выбрать вручную|Choose manually",
  portraitLoading:"Загружаем портрет…|Loading portrait…",
  portraitError:"Не удалось создать портрет.|Could not create the portrait."
});

// Keep option indices stable so exported characters can be edited again.
const portraitFields={
  face:{name:"Форма лица|Face shape",options:["Овальное|Oval","Угловатое|Angular","Круглое|Round","Узкое|Narrow"]},
  skin:{name:"Тон кожи|Skin tone",options:["Фарфор|Porcelain","Песок|Sand","Олива|Olive","Медь|Copper","Каштан|Chestnut","Эбен|Ebony","Холодный сплав|Cool alloy","Тёплый сплав|Warm alloy","Исходный|Original"],
    colors:["#f3c6b7","#dca782","#bb9a68","#ae7250","#815239","#57392f","#a4bdc9","#b8aaa4"]},
  hair:{name:"Причёска|Hair style",options:["Короткая|Cropped","Зачёс набок|Side swept","Каре|Bob","Кудри|Curls","Ирокез|Mohawk","Без волос|Bald"]},
  hairColor:{name:"Цвет волос|Hair color",options:["Чёрный|Black","Каштановый|Brown","Рыжий|Auburn","Пшеничный|Blond","Седой|Silver","Бирюзовый|Teal","Лиловый|Violet","Исходный|Original"],
    colors:["#292d38","#573823","#9f4f37","#d2ad62","#c5c6ce","#4ca095","#936cae"]},
  eyes:{name:"Разрез глаз|Eye shape",options:["Прямой|Straight","Прищур|Narrow","Округлый|Round","Миндалевидный|Almond"]},
  eyeColor:{name:"Цвет глаз|Eye color",options:["Карий|Brown","Серый|Gray","Синий|Blue","Зелёный|Green","Янтарный|Amber","Неоновый|Neon"],
    colors:["#70452e","#6e808c","#507fbd","#457e65","#b28036","#65dbc3"]},
  nose:{name:"Нос|Nose",options:["Прямой|Straight","Широкий|Broad","Курносый|Upturned"]},
  mouth:{name:"Выражение|Expression",options:["Спокойное|Neutral","Суровое|Stern","Улыбка|Smile"]},
  beard:{name:"Растительность на лице|Facial hair",options:["Без бороды|Clean-shaven","Щетина|Stubble","Усы|Mustache","Борода|Beard"]},
  detail:{name:"Особая примета|Detail",options:["Без примет|None","Шрам|Scar","Веснушки|Freckles","Визор|Visor","Швы андроида|Android seams","Окуляр|Ocular implant"]},
  outfit:{name:"Одежда|Outfit",options:["Рабочий комбинезон|Work coveralls","Защитный костюм|Protective suit","Лабораторный халат|Lab coat","Бронежилет|Armored vest"],
    colors:["#495f49","#9c5836","#aab8bc","#4b556b"]},
  backdrop:{name:"Фон|Background",options:["Станция|Station","Тревога|Alert","Лаборатория|Lab","Пустота|Void","Ангар|Hangar"],
    colors:["#264950","#653945","#345465","#302e4d","#514d37"]}
};

function normalizeAppearance(value) {
  if(!value||typeof value!=="object")return null;
  const fields=Object.entries(portraitFields);
  if(!fields.every(([key,field])=>Number.isInteger(value[key])&&value[key]>=0&&value[key]<field.options.length))return null;
  const appearance=Object.fromEntries(fields.map(([key])=>[key,value[key]]));
  for(const key of ["faceVariant","hairVariant"]){
    if(Number.isInteger(value[key])&&value[key]>=0&&value[key]<10)appearance[key]=value[key];
  }
  if(value.faceCatalog===2)appearance.faceCatalog=2;
  return appearance;
}

function randomAppearance({role,gender}) {
  const appearance=Object.fromEntries(Object.entries(portraitFields).map(([key,field])=>
    [key,Math.floor(Math.random()*field.options.length)]));
  if(role==="android")appearance.detail=4;
  else {
    appearance.skin=Math.random()<.78?8:appearance.skin%6;
    if(appearance.detail>=3)appearance.detail=0;
  }
  if(Math.random()<.72)appearance.hairColor=7;
  if(gender==="female")appearance.beard=0;
  appearance.faceCatalog=2;
  appearance.faceVariant=die(10)-1;
  appearance.hairVariant=die(10)-1;
  return appearance;
}

function portraitEditorMarkup(character) {
  return `<div class="portrait-editor" data-portrait-editor>
    <figure><canvas width="192" height="192" role="img" aria-label="${t("portraitPreview")}"></canvas>
      <span class="muted" role="status">${t("portraitLoading")}</span>
      <button type="button" data-portrait-random disabled>${t("portraitRandom")}</button>
      <button type="button" data-portrait-shuffle disabled>${t("portraitShuffleVariants")}</button></figure>
    <fieldset class="portrait-fields" disabled aria-label="${t("portraitCreate")}">${["faceVariant","hairVariant"].map(key=>`<label>${t(key==="faceVariant"?"portraitFaceVariant":"portraitHairVariant")}
        <select data-portrait-field="${key}">${Array.from({length:10},(_,i)=>option(String(i),String(i+1))).join("")}</select></label>`).join("")}
      <label>${t("portraitAgeSlider")} <output data-portrait-age-label></output><input type="range" min="10" max="100" step="1" data-portrait-age value="30"></label>
      ${(character.gear??[]).some(item=>items[item.key]?.[1]==="armor")?`<label>${t("portraitGear")}<select data-portrait-gear>
        ${option("","portraitCustomOutfit")}${character.gear.filter(item=>items[item.key]?.[1]==="armor").map(item=>option(item.id,itemName(item))).join("")}
      </select></label>`:""}${Object.entries(portraitFields).map(([key,field])=>
      `<label>${bi(field.name)}<select data-portrait-field="${key}">${field.options.map((label,i)=>
        `<option value="${i}">${bi(label)}</option>`).join("")}</select></label>`).join("")}</fieldset></div>`;
}

function connectPortraitEditor(editor,character) {
  const canvas=editor.querySelector("canvas");
  const controls=[...editor.querySelectorAll("[data-portrait-field]")];
  const fieldset=editor.querySelector("fieldset");
  const status=editor.querySelector("[role=status]");
  const randomize=editor.querySelector("[data-portrait-random]");
  const shuffle=editor.querySelector("[data-portrait-shuffle]");
  const slider=editor.querySelector("[data-portrait-age]");
  const ageField=editor.closest("form").elements.age;
  const hairColor=editor.querySelector('[data-portrait-field="hairColor"]');
  let appearance=normalizeAppearance(character.appearance)??randomAppearance(character);
  let images, priorGender=character.gender, beardEdited=Boolean(character.appearance);
  const repaint=()=>{
    for(const control of controls)control.value=appearance[control.dataset.portraitField]??0;
    hairColor.disabled=appearance.hair===5;
    slider.value=clamp(character.age??30,10,100);
    editor.querySelector("[data-portrait-age-label]").textContent=slider.value;
    drawPortrait(canvas,appearance,images,character);
  };
  editor.addEventListener("portrait-demographics",()=>{
    if(character.gender==="female"&&priorGender!=="female"&&!beardEdited)appearance.beard=0;
    priorGender=character.gender;
    if(images)repaint();
  });
  slider.addEventListener("input",()=>{
    ageField.value=slider.value;
    ageField.dispatchEvent(new Event("input",{bubbles:true}));
  });
  editor.querySelector("[data-portrait-gear]")?.addEventListener("change",({target})=>{
    const item=character.gear.find(entry=>entry.id===target.value);
    if(!item||!images)return;
    appearance.outfit=item.key==="vacc"?1:(items[item.key]?.[5]??1)>1?3:0;
    repaint();
  });
  editor.addEventListener("change",({target})=>{
    const key=target.dataset.portraitField;
    if(!key)return;
    if(key==="hair"&&appearance.faceVariant===undefined)appearance.faceVariant=0;
    if(key==="faceVariant"){
      appearance.faceCatalog=2;
      if(appearance.hairVariant===undefined)appearance.hairVariant=0;
    }
    if(key==="beard")beardEdited=true;
    appearance[key]=Number(target.value);
    repaint();
  });
  shuffle.onclick=()=>{
    appearance.faceCatalog=2;
    appearance.faceVariant=((appearance.faceVariant??0)+die(9))%10;
    appearance.hairVariant=((appearance.hairVariant??0)+die(9))%10;
    repaint();
  };
  randomize.onclick=()=>{
    beardEdited=false;
    appearance=randomAppearance(character);
    repaint();
  };
  preloadPortraits().then(assets=>{
    if(!editor.isConnected)return;
    images=assets;
    repaint();
    status.hidden=true;
    fieldset.disabled=false;
    randomize.disabled=false;
    shuffle.disabled=false;
  }).catch(()=>{
    images=undefined;
    status.textContent=t("portraitError");
  });
  return ()=>{
    if(!images)throw Error("Portrait assets unavailable");
    const portrait=canvas.toDataURL("image/jpeg",.9);
    if(!portrait.startsWith("data:image/jpeg;base64,"))throw Error("JPEG unavailable");
    return {portrait,appearance:{...appearance}};
  };
}

function editPortrait() {
  const character={...current};
  modalForm(t("portraitCreate"),`<div class="grid">${demographicFields(character)}</div>`+portraitEditorMarkup(character),async data=>{
    readDemographics(character,data);
    let updated;
    try {updated=readPortrait();}
    catch {formError("portraitError");return false;}
    await changeCharacter(record=>Object.assign(record,updated,{age:character.age,gender:character.gender}));
    notify("saved");
  });
  connectPortraitDemographics(modal.querySelector("form"),character);
  const readPortrait=connectPortraitEditor(modal.querySelector("[data-portrait-editor]"),character);
}

function connectPortraitDemographics(form,character) {
  const {age,gender}=form.elements;
  const update=()=>{
    if(!age.checkValidity())return;
    character.age=normalizeAge(age.value);
    character.gender=normalizeGender(gender.value);
    form.querySelector("[data-portrait-editor]")?.dispatchEvent(new Event("portrait-demographics"));
  };
  age.addEventListener("input",update);
  gender.addEventListener("change",update);
}

function connectCreationPortrait(form,character) {
  const toggle=form.elements.makePortrait;
  const panel=form.querySelector("#creation-portrait");
  let read;
  const update=()=>{
    panel.hidden=!toggle.checked;
    if(toggle.checked&&!read){
      panel.innerHTML=portraitEditorMarkup(character);
      read=connectPortraitEditor(panel.firstElementChild,character);
    }
  };
  connectPortraitDemographics(form,character);
  toggle.addEventListener("change",update);
  update();
  return ()=>toggle.checked?read():{portrait:"",appearance:undefined};
}


async function refreshGeneratedPortrait(character) {
  const appearance=normalizeAppearance(character.appearance);
  if(!appearance)return;
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=192;
  drawPortrait(canvas,appearance,await preloadPortraits(),character);
  character.portrait=canvas.toDataURL("image/jpeg",.9);
}
