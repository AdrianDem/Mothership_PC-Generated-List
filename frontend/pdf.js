function characterPdfSections(c) {
  const values=(rows)=>rows.filter(([,value])=>value!==""&&value!==undefined).map(([key,value])=>t(key)+" · "+value);
  return [
    {title:t("details"),lines:values([["player",c.player],["honorific",c.honorific],["pronouns",characterPronouns(c)],["age",c.age??""],
      ["gender",characterGenderLabel(c)],["playset",c.playset?.name],["score",c.score]])},
    {title:t("stats"),grid:values(attributes.slice(0,4).map(key=>[key,c.stats[key]]))},
    {title:t("saves"),grid:values(attributes.slice(4).map(key=>[key,c.stats[key]]))},
    {title:t("numbers"),grid:values([["health",c.health+"/"+c.maxHealth],["wounds",c.wounds+"/"+c.maxWounds],
      ["stressCurrent",c.stress],["minStress",c.minStress],["stressLimit",STRESS_LIMIT],["armor",c.armor],["credits",formatCredits(c.credits)]])},
    {title:t("trauma"),lines:[bi(classes[c.role].trauma)]},
    {title:t("skills"),lines:[...userSkillLines(c),...playsetSkillLines(c),...c.skills.map(key=>bi(skills[key].name)+" +"+skills[key].bonus)]},
    {title:t("gear"),lines:c.gear.map(item=>{
      const formula=item.damageFormula||damageByItem[item.key];
      return itemName(item)+" ×"+item.qty+(item.ammo?" · "+t("ammo")+" "+item.ammo:"")+(formula?" · "+t("damage")+" "+formula:"")+
        (item.desc?"\n"+item.desc:"");
    })},
    {title:t("implants"),lines:(c.implants??[]).map(implantSheetLine)},
    {title:t("questPatches"),lines:(c.questPatches||[]).map(patch=>[patch.name,patch.desc].filter(Boolean).join(" · "))},
    {title:t("conditions"),lines:c.conditions?[c.conditions]:[]},
    {title:t("training"),lines:c.training?[c.training]:[]},
    {title:t("notes"),lines:[...values([["trinket",c.trinket||(c.trinketPair?bi(c.trinketPair):"")],
      ["patch",c.patch||(c.patchPair?bi(c.patchPair):"")]]),...(c.notes?[c.notes]:[])]}
  ];
}

function buildCharacterPdf(c) {
  const width=595,height=842,margin=44,bodyWidth=width-2*margin;
  const pages=[], used=new Set();
  const metrics=pdfFont.metrics;
  const supported=char=>Object.hasOwn(metrics,char.codePointAt(0))?char:"\uFFFD";
  const clean=value=>Array.from(String(value),supported).join("");
  const sizeOf=(value,size)=>Array.from(value).reduce((total,letter)=>total+metrics[letter.codePointAt(0)][1]*size/1000,0);
  const hex=value=>value.toString(16).padStart(4,"0");
  const accent="0.22 0.35 0.29", ink="0.12 0.16 0.17", muted="0.30 0.36 0.37", pale="0.94 0.96 0.94";
  let page,y;
  function textAt(value,size,x,top,color=ink) {
    const encoded=Array.from(clean(value),char=>{
      const code=char.codePointAt(0);used.add(code);return hex(code);
    }).join("");
    page.push(`BT /F1 ${size} Tf ${color} rg 1 0 0 1 ${x} ${height-top} Tm <${encoded}> Tj ET\n`);
  }
  function rect(x,top,w,h,color) {page.push(`${color} rg ${x} ${height-top-h} ${w} ${h} re f\n`);}
  function wrap(value,size,limit) {
    const lines=[];
    for(const paragraph of String(value).split(/\r?\n/)){
      let line="", measure=0;
      for(const token of clean(paragraph.replace(/\t/g,"    ")).split(/ +/)){
        const wordWidth=sizeOf(token,size),space=line?sizeOf(" ",size):0;
        if(measure+space+wordWidth>limit && line){lines.push(line);line="";measure=0;}
        if(wordWidth>limit){
          for(const char of token){
            const charWidth=sizeOf(char,size);
            if(measure+charWidth>limit&&line){lines.push(line);line="";measure=0;}
            line+=char;measure+=charWidth;
          }
        } else {
          if(line){line+=" ";measure+=sizeOf(" ",size);}
          line+=token;measure+=wordWidth;
        }
      }
      lines.push(line);
    }
    return lines;
  }
  function newPage() {
    page=[];pages.push(page);
    rect(0,0,width,8,accent);
    textAt("FLIGHT LEDGER / MOTHERSHIP 1E",9,margin,38,accent);
    textAt(String(pages.length),9,width-margin-16,807,muted);
    y=65;
  }
  function room(amount) {if(y+amount>775)newPage();}
  newPage();
  const portrait=/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(c.portrait||"")?atob(c.portrait.split(",")[1]):"";
  let portraitSize=null;
  if(portrait){
    for(let i=2;i+8<portrait.length;){
      const marker=portrait.charCodeAt(i+1);
      const length=portrait.charCodeAt(i+2)*256+portrait.charCodeAt(i+3);
      if(portrait.charCodeAt(i)!==255||length<2)break;
      if([192,193,194].includes(marker)){
        const number=offset=>portrait.charCodeAt(i+offset)*256+portrait.charCodeAt(i+offset+1);
        portraitSize=[number(7),number(5)];
        if(portraitSize.every(value=>value>0))page.push(`q 52 0 0 52 ${width-margin-52} ${height-113} cm /Portrait Do Q\n`);
        else portraitSize=null;
        break;
      }
      i+=length+2;
    }
  }
  const headerWidth=bodyWidth-(portraitSize?65:0);
  for(const line of wrap(nameOf(c),26,headerWidth)){room(32);textAt(line,26,margin,y+18);y+=32;}
  textAt(characterClassName(c)+" · "+t(c.status),11,margin,y,muted);
  y=Math.max(y+27,123);
  for(const section of characterPdfSections(c)){
    const lines=section.lines?.filter(Boolean);
    if(!section.grid?.length&&!lines?.length)continue;
    room(47);
    rect(margin,y-12,bodyWidth,18,pale);
    textAt(section.title,11,margin+8,y+1,accent);
    y+=20;
    if(section.grid){
      const cell=bodyWidth/2;
      for(let index=0;index<section.grid.length;index+=2){
        room(19);
        section.grid.slice(index,index+2).forEach((value,i)=>textAt(value,10,margin+8+cell*i,y));
        y+=16;
      }
    } else {
      for(const value of lines){
        for(const line of wrap(value,10,bodyWidth-16)){
          room(16);
          textAt(line,10,margin+8,y);
          y+=15;
        }
      }
    }
    y+=15;
  }
  const objects=[null];
  const add=body=>objects.push(body)-1;
  const stream=(dictionary,data)=>`<< ${dictionary} /Length ${data.length} >>\nstream\n${data}\nendstream`;
  const catalog=add(""), pagesRef=add("");
  const fontData=atob(pdfFont.font);
  const fontFile=add(stream("/Length1 "+fontData.length,fontData));
  const descriptor=add(`<< /Type /FontDescriptor /FontName /DejaVuSans /Flags 32 /FontBBox [${pdfFont.box.join(" ")}]
    /ItalicAngle 0 /Ascent 928 /Descent -236 /CapHeight 730 /StemV 80 /FontFile2 ${fontFile} 0 R >>`);
  const codes=[...used].sort((a,b)=>a-b);
  const cidMap=new Uint8Array((codes.at(-1)+1)*2);
  for(const code of codes){
    const glyph=metrics[code][0];
    cidMap[code*2]=glyph>>8;
    cidMap[code*2+1]=glyph&255;
  }
  const asBinary=data=>{
    const pieces=[];
    for(let i=0;i<data.length;i+=16000)pieces.push(String.fromCharCode(...data.subarray(i,i+16000)));
    return pieces.join("");
  };
  const cidRef=add(stream("",asBinary(cidMap)));
  const widths=codes.map(code=>code+" ["+metrics[code][1]+"]").join(" ");
  const cidFont=add(`<< /Type /Font /Subtype /CIDFontType2 /BaseFont /DejaVuSans
    /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /CIDToGIDMap ${cidRef} 0 R
    /FontDescriptor ${descriptor} 0 R /DW 600 /W [${widths}] >>`);
  const unicode=add(stream("",`/CIDInit /ProcSet findresource begin
12 dict begin
begincmap
/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def
/CMapName /Unicode def
/CMapType 2 def
1 begincodespacerange
<0000> <FFFF>
endcodespacerange
1 beginbfrange
<0000> <FFFF> <0000>
endbfrange
endcmap
CMapName currentdict /CMap defineresource pop
end
end`));
  const font=add(`<< /Type /Font /Subtype /Type0 /BaseFont /DejaVuSans /Encoding /Identity-H /DescendantFonts [${cidFont} 0 R] /ToUnicode ${unicode} 0 R >>`);
  const image=portraitSize?add(stream(`/Type /XObject /Subtype /Image /Width ${portraitSize[0]} /Height ${portraitSize[1]}
    /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`,portrait)):null;
  const refs=pages.map(lines=>{
    const content=add(stream("",lines.join("")));
    return add(`<< /Type /Page /Parent ${pagesRef} 0 R /MediaBox [0 0 ${width} ${height}]
      /Resources << /Font << /F1 ${font} 0 R >> ${image?`/XObject << /Portrait ${image} 0 R >>`:""} >> /Contents ${content} 0 R >>`);
  });
  objects[catalog]=`<< /Type /Catalog /Pages ${pagesRef} 0 R >>`;
  objects[pagesRef]=`<< /Type /Pages /Count ${refs.length} /Kids [${refs.map(ref=>ref+" 0 R").join(" ")}] >>`;
  const chunks=["%PDF-1.7\n%\xE2\xE3\xCF\xD3\n"];
  let offset=chunks[0].length;
  const index=["0000000000 65535 f \n"];
  for(let id=1;id<objects.length;id++){
    index.push(String(offset).padStart(10,"0")+" 00000 n \n");
    const object=`${id} 0 obj\n${objects[id]}\nendobj\n`;
    chunks.push(object);offset+=object.length;
  }
  chunks.push(`xref\n0 ${objects.length}\n${index.join("")}trailer\n<< /Size ${objects.length} /Root ${catalog} 0 R >>\nstartxref\n${offset}\n%%EOF\n`);
  return Uint8Array.from(chunks.join(""),char=>char.charCodeAt(0));
}
