window.SCMLayoutEditorModule=function(ctx){
"use strict";
const {s,app,call,toast,errorText,e,ownerPage,screen}=ctx;
const LAYOUT_GROUPS=[
{id:"global.topActions",page:"عام",title:"الأزرار العلوية",columns:3,samples:[["profile","حسابي"],["help","المساعدة"],["themes","اختيار المظهر"],["owner-dashboard","لوحة المالك"]]},
{id:"global.bottomNav",page:"عام",title:"شريط التنقل السفلي",columns:3,samples:[["home","الرئيسية"],["library","المكتبة"],["search","البحث"],["favorites","المفضلة"]]},
{id:"home.shortcuts",page:"الرئيسية",title:"اختصارات الوصول السريع",columns:1,samples:[["academic","المكتبة الأكاديمية"],["search","البحث المتقدم"],["latest","أحدث الإضافات"]]},
{id:"home.sections",page:"الرئيسية",title:"أقسام الصفحة الرئيسية",columns:1,samples:[]},
{id:"home.featured",page:"الرئيسية",title:"المحتويات المميزة",columns:1,samples:[]},
{id:"home.popular",page:"الرئيسية",title:"الأكثر تصفحًا",columns:1,samples:[]},
{id:"home.recent",page:"الرئيسية",title:"متابعة التصفح",columns:1,samples:[]},
{id:"home.categories",page:"الرئيسية",title:"تصنيفات الصفحة الرئيسية",columns:2,samples:[]},
{id:"home.latest",page:"الرئيسية",title:"بطاقات أحدث الإضافات",columns:1,samples:[]},
{id:"library.entries",page:"المكتبة",title:"مداخل المكتبة",columns:1,samples:[["academic","المكتبة الأكاديمية"],["search","البحث المتقدم"],["favorites","المفضلة"],["recent","ملفاتي الأخيرة"],["help","المساعدة والدعم"]]},
{id:"library.filters",page:"المكتبة الأكاديمية",title:"مرشحات التصفح الأكاديمي",columns:1,samples:[["field-dept","القسم"],["fields-level-term","المستوى والفصل"],["field-course","المقرر"]]},
{id:"library.categories",page:"المكتبة الأكاديمية",title:"تصنيفات المكتبة",columns:2,samples:[]},
{id:"library.results",page:"المكتبة",title:"نتائج المحتوى",columns:1,samples:[]},
{id:"search.filters",page:"البحث",title:"حقول البحث والمرشحات",columns:1,samples:[["field-query","عبارة البحث"],["fields-sdept-slevel-sterm-search-sort","القسم والمستوى والفصل والفرز"],["field-scourse","المقرر"],["field-scat","التصنيف"]]},
{id:"search.results",page:"البحث",title:"نتائج البحث",columns:1,samples:[]},
{id:"favorites.items",page:"المفضلة",title:"عناصر المفضلة",columns:1,samples:[]},
{id:"recent.items",page:"آخر المشاهدات",title:"عناصر آخر المشاهدات",columns:1,samples:[]},
{id:"content.actions",page:"تفاصيل المحتوى",title:"أزرار إجراءات المحتوى",columns:2,samples:[["share-content","مشاركة الرابط"],["favorite","المفضلة"],["report-content","الإبلاغ عن مشكلة"]]},
{id:"content.attachments",page:"تفاصيل المحتوى",title:"المرفقات وأزرار الاستلام",columns:1,samples:[["attachment-file-0","المرفق الأول"],["attachment-file-1","المرفق الثاني"]]},
{id:"appearance.options",page:"المظهر",title:"إعدادات العرض",columns:2,samples:[["field-pref-appearance","نمط الإضاءة"],["field-pref-font","حجم الخط"],["field-pref-density","كثافة العرض"],["field-pref-start","صفحة البداية"]]},
{id:"appearance.themes",page:"المظهر",title:"بطاقات قوالب المظهر",columns:2,samples:[]},
{id:"help.sections",page:"المساعدة",title:"أقسام المساعدة والدعم",columns:1,samples:[]},
{id:"owner.sections",page:"لوحة المالك",title:"أقسام لوحة المالك",columns:1,samples:[]}
];
let layoutEditorState=null;
const layoutOriginalOrders=new WeakMap();
function layoutBaseSettings(){return {version:1,groups:{}};}
function layoutSavedSettings(){const value=s.ownerAppSettings?.layout_settings||s.boot?.layout_settings||layoutBaseSettings();return value&&typeof value==="object"?value:layoutBaseSettings();}
function layoutSlug(value){return String(value||"").toLowerCase().replace(/[^a-z0-9\u0600-\u06ff_-]/g,"").slice(0,80)||"item";}
function layoutNodeKey(node,index){
  if(node.dataset.layoutKey)return node.dataset.layoutKey;
  if(node.matches(".section")){const h=node.querySelector("h2,h3,h4");return "section-"+layoutSlug(h?.textContent||("section-"+index));}
  if(node.matches(".filters2")){const ids=Array.from(node.querySelectorAll("input,select,textarea")).map(x=>x.id||"field");return "fields-"+ids.map(layoutSlug).join("-");}
  if(node.matches(".field")){const control=node.querySelector("input,select,textarea");return "field-"+layoutSlug(control?.id||("field-"+index));}
  if(node.matches(".card")){const b=node.querySelector('[data-a="details"]');return String(b?.dataset.id||("card-"+index));}
  if(node.matches(".attachment")){const b=node.querySelector("[data-a]");return "attachment-"+layoutSlug(b?.dataset.file||("file-"+index));}
  const action=node.dataset.a||node.querySelector(":scope > [data-a]")?.dataset.a;
  const id=node.dataset.id||node.querySelector(":scope > [data-a]")?.dataset.id;
  if(action==="category"||action==="home-category")return layoutSlug(id||action);
  if(action)return layoutSlug(action);
  if(node.dataset.id)return "id-"+layoutSlug(node.dataset.id);
  if(node.id)return "id-"+layoutSlug(node.id);
  return "item-"+index;
}
function layoutNodeLabel(node,index){
  if(node.matches(".section"))return node.querySelector("h2,h3,h4")?.textContent?.trim()||("قسم "+(index+1));
  if(node.matches(".field"))return node.querySelector("label")?.textContent?.trim()||("حقل "+(index+1));
  if(node.matches(".filters2"))return Array.from(node.querySelectorAll("label")).map(x=>x.textContent.trim()).join(" / ")||"مجموعة حقول";
  if(node.matches(".card"))return node.querySelector("h3")?.textContent?.trim()||("محتوى "+(index+1));
  return (node.querySelector("strong")?.textContent||node.querySelector("h3,h4")?.textContent||node.textContent||"عنصر "+(index+1)).trim().replace(/\s+/g," ").slice(0,90);
}
function layoutSectionContainer(kind){
  const id=kind==="owner.sections"?"layout-owner-sections":kind==="home.sections"?"layout-home-sections":"layout-help-sections";
  let container=app.querySelector("#"+id);
  if(container)return container;
  const shell=app.querySelector(".page-shell");
  const target=kind==="owner.sections"?(shell?.querySelector(".owner-dashboard-page")||shell):shell;
  if(!target)return null;
  const nodes=Array.from(target.children).filter(x=>x.classList.contains("section"));
  if(!nodes.length)return null;
  container=document.createElement("div");container.id=id;container.className="layout-sections";
  target.insertBefore(container,nodes[0]);nodes.forEach(node=>container.appendChild(node));
  return container;
}function layoutGroupInfo(id){
  let container=null,nodes=[];
  const shell=app.querySelector(".page-shell");
  const sections=Array.from(shell?.querySelectorAll(".section")||[]);
  const sectionByHeading=title=>sections.find(section=>Array.from(section.querySelectorAll("h2,h3")).some(h=>String(h.textContent||"").trim()===title));
  if(id==="global.topActions"){container=app.querySelector(".top-actions");nodes=container?Array.from(container.children).filter(x=>x.classList.contains("top-action")):[];}
  else if(id==="global.bottomNav"){container=app.querySelector(".navbar");nodes=container?Array.from(container.children).filter(x=>x.tagName==="BUTTON"):[];}
  else if(id==="home.sections"&&s.view==="home"){container=layoutSectionContainer(id);nodes=container?Array.from(container.children):[];}
  else if(id==="home.shortcuts"&&s.view==="home"){container=sectionByHeading("الوصول السريع")?.querySelector(".grid");nodes=container?Array.from(container.children).filter(x=>x.classList.contains("entry")):[];}
  else if(id==="home.latest"&&s.view==="home"){container=sectionByHeading("أحدث الإضافات")?.querySelector(".list");nodes=container?Array.from(container.children):[];}
  else if(id==="home.featured"&&s.view==="home"){container=sectionByHeading("محتويات مميزة")?.querySelector(".list");nodes=container?Array.from(container.children):[];}
  else if(id==="home.popular"&&s.view==="home"){container=sectionByHeading("الأكثر تصفحًا")?.querySelector(".list");nodes=container?Array.from(container.children):[];}
  else if(id==="home.recent"&&s.view==="home"){container=sectionByHeading("متابعة التصفح")?.querySelector(".list");nodes=container?Array.from(container.children):[];}
  else if(id==="home.categories"&&s.view==="home"){container=sectionByHeading("تصنيفات المكتبة الفعلية")?.querySelector(".category-grid");nodes=container?Array.from(container.children):[];}
  else if(id==="library.entries"&&s.view==="library"){container=sections.find(x=>x.querySelector(".grid .entry"))?.querySelector(".grid");nodes=container?Array.from(container.children).filter(x=>x.classList.contains("entry")):[];}
  else if(id==="library.filters"&&s.view==="academic"){container=shell?.querySelector(".filterbox");nodes=container?Array.from(container.children).filter(x=>x.matches(".field,.filters2")):[];}
  else if(id==="library.categories"&&s.view==="academic"){container=shell?.querySelector("#category-area .category-grid");nodes=container?Array.from(container.children):[];}
  else if(id==="library.results"&&s.view==="list"&&s.title!=="نتائج البحث"&&s.title!=="المفضلة"&&s.title!=="ملفاتي الأخيرة"){container=shell?.querySelector(".section .list");nodes=container?Array.from(container.children):[];}
  else if(id==="search.filters"&&s.view==="search"){container=shell?.querySelector(".filterbox");nodes=container?Array.from(container.children).filter(x=>x.matches(".field,.filters2")):[];}
  else if(id==="search.results"&&s.view==="search"){container=shell?.querySelector("#live-search-results .list");nodes=container?Array.from(container.children):[];}
  else if(id==="search.results"&&s.view==="list"&&s.title==="نتائج البحث"){container=shell?.querySelector(".section .list");nodes=container?Array.from(container.children):[];}
  else if(id==="favorites.items"&&s.view==="list"&&s.title==="المفضلة"){container=shell?.querySelector(".section .list");nodes=container?Array.from(container.children):[];}
  else if(id==="recent.items"&&s.view==="list"&&s.title==="ملفاتي الأخيرة"){container=shell?.querySelector(".section .list");nodes=container?Array.from(container.children):[];}
  else if(id==="content.actions"&&s.view==="detail"){container=shell?.querySelector(".detail .share-row");nodes=container?Array.from(container.children).filter(x=>x.tagName==="BUTTON"):[];}
  else if(id==="content.attachments"&&s.view==="detail"){container=shell?.querySelector("#content-attachments");nodes=container?Array.from(container.children).filter(x=>x.matches(".attachment,button")):[];}
  else if(id==="appearance.options"&&s.view==="themes"){container=shell?.querySelector(".form-grid");nodes=container?Array.from(container.children).filter(x=>x.classList.contains("form-field")):[];}
  else if(id==="appearance.themes"&&s.view==="themes"){container=shell?.querySelector(".theme-grid");nodes=container?Array.from(container.children):[];}
  else if(id==="help.sections"&&s.view==="help"){container=layoutSectionContainer(id);nodes=container?Array.from(container.children):[];}
  else if(id==="owner.sections"&&s.view==="owner"){container=layoutSectionContainer(id);nodes=container?Array.from(container.children):[];}
  return {container,nodes};
}function layoutSamples(group){
  if(group.id==="home.latest"||group.id==="library.results"||group.id==="search.results"||group.id==="favorites.items"||group.id==="recent.items"){
    let source=group.id==="favorites.items"?s.favorites:group.id==="recent.items"?s.recent:(s.ownerSelectable?.length?s.ownerSelectable:s.latest);
    return (source||[]).slice(0,12).map((x,i)=>({key:String(x.id||("content-"+i)),label:String(x.title||x.course_title||("محتوى "+(i+1)))}));
  }
  if(group.id==="library.categories")return (cats||[]).map(x=>({key:String(x[0]),label:String(x[1])}));
  if(group.id==="appearance.themes")return enabledThemes().map(x=>({key:"theme-choose:"+layoutSlug(x.id),label:String(x.name)}));
  return (group.samples||[]).map(x=>({key:x[0],label:x[1]}));
}
function layoutGroupItems(group,config){
  const info=layoutGroupInfo(group.id);
  let items=info.nodes.length?info.nodes.map((node,i)=>({key:layoutNodeKey(node,i),label:layoutNodeLabel(node,i),node})):layoutSamples(group);
  const order=Array.isArray(config.order)?config.order:[];
  const map=new Map(items.map(x=>[x.key,x]));
  const ordered=order.map(key=>map.get(key)).filter(Boolean);
  items.forEach(item=>{if(!ordered.includes(item))ordered.push(item);});
  return {info,items:ordered};
}
function layoutOptionalNumber(value,min,max){
  if(value===null||value===undefined||value==="")return null;
  const n=Number(value);return Number.isFinite(n)?Math.max(min,Math.min(max,n)):null;
}
function layoutGroupConfig(id,source){
  const group=LAYOUT_GROUPS.find(x=>x.id===id);
  const raw=source?.groups?.[id]||{};
  const info=layoutGroupInfo(id);
  const items=info.nodes.length?info.nodes.map((node,i)=>({key:layoutNodeKey(node,i)})):layoutSamples(group||{id,samples:[]});
  const keys=items.map(x=>x.key);
  const order=(Array.isArray(raw.order)?raw.order:[]).filter(x=>keys.includes(x));
  keys.forEach(key=>{if(!order.includes(key))order.push(key);});
  if(id==="home.sections"&&keys.includes("home-hero")){const oldIndex=order.indexOf("home-hero");if(oldIndex>=0)order.splice(oldIndex,1);order.unshift("home-hero");}
  const hidden=Array.isArray(raw.hidden)?raw.hidden.filter(key=>keys.includes(key)):[];
  return {...raw,
    columns:Math.max(1,Math.min(5,Number(raw.columns||group?.columns||1))),
    order,
    spans:raw.spans&&typeof raw.spans==="object"?{...raw.spans}:{},
    hidden,
    gap:layoutOptionalNumber(raw.gap,0,28),
    fontSize:layoutOptionalNumber(raw.fontSize,11,22),
    padding:layoutOptionalNumber(raw.padding,4,24),
    radius:layoutOptionalNumber(raw.radius,4,28),
    cardStyle:["default","plain","outlined","raised"].includes(raw.cardStyle)?raw.cardStyle:"default",
    align:["start","center","end"].includes(raw.align)?raw.align:"start",
    backgroundColor:/^#[0-9a-f]{6}$/i.test(raw.backgroundColor||"")?raw.backgroundColor:"",
    textColor:/^#[0-9a-f]{6}$/i.test(raw.textColor||"")?raw.textColor:""
  };
}function applyLayoutSettingsToScreen(source,groupIds){
  const settings=source||layoutSavedSettings();
  if(!settings||!settings.groups)return;
  const allowed=Array.isArray(groupIds)?new Set(groupIds):null;
  for(const group of LAYOUT_GROUPS){
    if(allowed&&!allowed.has(group.id))continue;
    const info=layoutGroupInfo(group.id);
    if(!info.container||!info.nodes.length)continue;
    const config=layoutGroupConfig(group.id,settings);
    const base=layoutOriginalOrders.get(info.container)||info.nodes.slice();
    if(!layoutOriginalOrders.has(info.container))layoutOriginalOrders.set(info.container,base);
    const map=new Map(base.map((node,i)=>[layoutNodeKey(node,i),node]));
    const arranged=config.order.map(key=>map.get(key)).filter(Boolean);
    base.forEach(node=>{if(!arranged.includes(node))arranged.push(node);});
    arranged.forEach(node=>info.container.appendChild(node));
    const columns=Math.max(1,Math.min(5,Number(config.columns||group.columns||1)));
    info.container.style.display="grid";
    info.container.style.gridTemplateColumns="repeat("+columns+",minmax(0,1fr))";
    info.container.style.alignItems="stretch";
    info.container.style.gap=config.gap===null?"":config.gap+"px";
    if(group.id==="library.filters"||group.id==="search.filters"){
      info.container.querySelectorAll(":scope > button").forEach(node=>node.style.gridColumn="1 / -1");
      info.container.querySelectorAll(":scope > .filters2").forEach(node=>{node.style.display="grid";node.style.gridTemplateColumns="repeat("+Math.min(2,columns)+",minmax(0,1fr))";});
    }
    const hidden=new Set(config.hidden||[]);
    arranged.forEach((node,i)=>{
      const key=layoutNodeKey(node,i),span=Math.max(1,Math.min(columns,Number(config.spans?.[key]||1)));
      node.style.gridColumn=span>1?"span "+span:"";
      node.style.minWidth="0";
      node.style.display=hidden.has(key)?"none":"";
      node.style.fontSize=config.fontSize===null?"":config.fontSize+"px";
      node.style.padding=config.padding===null?"":config.padding+"px";
      node.style.borderRadius=config.radius===null?"":config.radius+"px";
      node.style.backgroundColor=config.backgroundColor||"";
      node.style.color=config.textColor||"";
      node.style.textAlign=config.align==="start"?"":config.align;
      node.style.boxShadow=config.cardStyle==="raised"?"0 6px 18px rgba(8,35,65,.14)":config.cardStyle==="plain"||config.cardStyle==="outlined"?"none":"";
      node.style.border=config.cardStyle==="outlined"?"1px solid var(--line,#d5e6f6)":"";
    });
  }
}function layoutCurrentSettings(){
  const source=layoutEditorState?.draft||layoutSavedSettings();
  const groups=source.groups&&typeof source.groups==="object"?source.groups:{};
  const id=layoutEditorState.active;
  const group=LAYOUT_GROUPS.find(x=>x.id===id);
  if(!group)return {columns:1,order:[],spans:{}};
  return layoutGroupConfig(id,{groups});
}
function renderLayoutEditor(){
  if(!layoutEditorState?.overlay)return;
  const overlay=layoutEditorState.overlay,group=LAYOUT_GROUPS.find(x=>x.id===layoutEditorState.active)||LAYOUT_GROUPS[0];
  const config=layoutCurrentSettings(),data=layoutGroupItems(group,config),items=data.items;
  const allowed=(layoutEditorState.allowedGroups||[group.id]).map(id=>LAYOUT_GROUPS.find(x=>x.id===id)).filter(Boolean);
  const options=allowed.map(x=>'<option value="'+e(x.id)+'" '+(x.id===group.id?'selected':'')+'>'+e(x.page+' — '+x.title)+'</option>').join('');
  const copyOptions=LAYOUT_GROUPS.filter(x=>x.id!==group.id).map(x=>'<option value="'+e(x.id)+'">'+e(x.page+' — '+x.title)+'</option>').join('');
  const hidden=new Set(config.hidden||[]);
  const rows=items.map((item,i)=>{
    const isHidden=hidden.has(item.key);
    return '<div class="layout-editor-item '+(isHidden?'is-hidden':'')+'" draggable="true" data-layout-item="'+e(item.key)+'"><span class="layout-editor-grip" aria-hidden="true">⠿</span><span class="layout-editor-item-label">'+e(item.label)+(isHidden?' — مخفي':'')+'</span><label class="layout-editor-span">العرض<select data-layout-span="'+e(item.key)+'">'+[1,2,3,4,5].map(n=>'<option value="'+n+'" '+(Number(config.spans?.[item.key]||1)===n?'selected':'')+'>'+n+'</option>').join('')+'</select></label><button type="button" class="layout-editor-toggle" data-layout-visibility="'+e(item.key)+'">'+(isHidden?'إظهار':'إخفاء')+'</button><span class="layout-editor-move"><button type="button" data-layout-move="-1" data-key="'+e(item.key)+'" '+(i===0?'disabled':'')+'>↑</button><button type="button" data-layout-move="1" data-key="'+e(item.key)+'" '+(i===items.length-1?'disabled':'')+'>↓</button></span></div>';
  }).join('');
  const selectOptions=(value,values)=>values.map(v=>'<option value="'+v[0]+'" '+(String(value??'')===String(v[0])?'selected':'')+'>'+v[1]+'</option>').join('');
  const note=data.info.nodes.length?'تظهر المعاينة على القائمة الحالية، وتُحفظ إعداداتها مستقلة عن بقية القوائم.':'يمكن ضبط خصائص المجموعة الآن، وستظهر على عناصرها عند فتح الصفحة المقابلة.';
  overlay.innerHTML='<div class="layout-editor-panel" role="dialog" aria-modal="true" aria-label="تنسيق القائمة"><div class="layout-editor-head"><div><h2>تنسيق القائمة</h2><p>تحكم في ترتيب العناصر وظهورها وحجمها ومظهرها، دون تغيير وظائفها.</p></div><button type="button" class="layout-editor-close" data-layout-action="close">×</button></div><div class="layout-editor-controls"><label>القائمة الحالية<select id="layout-group-select">'+options+'</select></label><label>عدد الأعمدة<select data-layout-setting="columns">'+selectOptions(config.columns,[[1,"عمود واحد"],[2,"عمودان"],[3,"ثلاثة أعمدة"],[4,"أربعة أعمدة"],[5,"خمسة أعمدة"]])+'</select></label></div><div class="layout-editor-appearance"><label>المسافة بين العناصر<select data-layout-setting="gap">'+selectOptions(config.gap,[["","افتراضي"],[0,"بلا مسافة"],[6,"6 بكسل"],[10,"10 بكسل"],[14,"14 بكسل"],[18,"18 بكسل"],[22,"22 بكسل"],[28,"28 بكسل"]])+'</select></label><label>حجم النص<select data-layout-setting="fontSize">'+selectOptions(config.fontSize,[["","افتراضي"],[11,"صغير جدًا"],[12,"صغير"],[14,"متوسط"],[16,"كبير"],[18,"كبير جدًا"],[20,"ضخم"],[22,"أكبر"]])+'</select></label><label>المسافة الداخلية<select data-layout-setting="padding">'+selectOptions(config.padding,[["","افتراضي"],[4,"ضيقة"],[8,"صغيرة"],[12,"متوسطة"],[16,"واسعة"],[20,"أوسع"],[24,"واسعة جدًا"]])+'</select></label><label>استدارة الحواف<select data-layout-setting="radius">'+selectOptions(config.radius,[["","افتراضي"],[4,"4 بكسل"],[8,"8 بكسل"],[12,"12 بكسل"],[16,"16 بكسل"],[20,"20 بكسل"],[24,"24 بكسل"],[28,"28 بكسل"]])+'</select></label><label>نمط البطاقات<select data-layout-setting="cardStyle">'+selectOptions(config.cardStyle,[["default","الافتراضي"],["plain","بسيط"],["outlined","بحدود"],["raised","بارز بظل"]])+'</select></label><label>محاذاة النص<select data-layout-setting="align">'+selectOptions(config.align,[["start","افتراضي"],["center","وسط"],["end","نهاية"]])+'</select></label><label>لون الخلفية<div class="layout-editor-color"><input type="color" data-layout-color="backgroundColor" value="'+e(config.backgroundColor||"#ffffff")+'"><button type="button" data-layout-clear-color="backgroundColor">إلغاء</button></div></label><label>لون النص<div class="layout-editor-color"><input type="color" data-layout-color="textColor" value="'+e(config.textColor||"#17324d")+'"><button type="button" data-layout-clear-color="textColor">إلغاء</button></div></label></div><div class="layout-preview-heading"><b>عناصر القائمة</b><span>'+e(note)+'</span></div><div class="layout-editor-preview" style="grid-template-columns:repeat('+config.columns+',minmax(0,1fr));gap:'+(config.gap===null?8:config.gap)+'px">'+(rows||'<p class="muted">لا توجد عناصر في هذه المجموعة بعد.</p>')+'</div><div class="layout-editor-footer"><label>نسخ تخطيط من مجموعة أخرى<select id="layout-copy-source"><option value="">اختر مجموعة</option>'+copyOptions+'</select></label><div class="layout-editor-buttons"><button type="button" class="btn soft" data-layout-action="copy">نسخ التخطيط</button><button type="button" class="btn soft" data-layout-action="reset-group">استعادة القائمة</button><button type="button" class="btn danger" data-layout-action="reset-all">استعادة التصميم الافتراضي</button><button type="button" class="btn primary" data-layout-action="save">حفظ التنسيق</button></div></div></div>';
  overlay.querySelector("#layout-group-select").addEventListener("change",ev=>{layoutEditorState.active=ev.target.value;renderLayoutEditor();});
  overlay.querySelectorAll("[data-layout-setting]").forEach(el=>el.addEventListener("change",ev=>{
    const field=ev.target.dataset.layoutSetting,cfg=layoutCurrentSettings(),raw=ev.target.value;
    const numeric=["columns","gap","fontSize","padding","radius"].includes(field);
    cfg[field]=raw===""?null:numeric?Number(raw):raw;
    layoutEditorState.draft.groups[group.id]=cfg;
    applyLayoutSettingsToScreen(layoutEditorState.draft);renderLayoutEditor();
  }));
  overlay.querySelectorAll("[data-layout-color]").forEach(el=>el.addEventListener("change",ev=>{
    const cfg=layoutCurrentSettings();cfg[ev.target.dataset.layoutColor]=ev.target.value;
    layoutEditorState.draft.groups[group.id]=cfg;applyLayoutSettingsToScreen(layoutEditorState.draft);
  }));
  overlay.querySelectorAll("[data-layout-clear-color]").forEach(el=>el.addEventListener("click",()=>{
    const cfg=layoutCurrentSettings();cfg[el.dataset.layoutClearColor]="";
    layoutEditorState.draft.groups[group.id]=cfg;applyLayoutSettingsToScreen(layoutEditorState.draft);renderLayoutEditor();
  }));
  overlay.querySelectorAll("[data-layout-span]").forEach(el=>el.addEventListener("change",ev=>{
    const cfg=layoutCurrentSettings();cfg.spans[ev.target.dataset.layoutSpan]=Number(ev.target.value);
    layoutEditorState.draft.groups[group.id]=cfg;applyLayoutSettingsToScreen(layoutEditorState.draft);
  }));
  overlay.querySelectorAll("[data-layout-visibility]").forEach(el=>el.addEventListener("click",()=>{
    const cfg=layoutCurrentSettings(),key=el.dataset.layoutVisibility,hidden=new Set(cfg.hidden||[]);
    if(hidden.has(key))hidden.delete(key);else hidden.add(key);
    cfg.hidden=Array.from(hidden);layoutEditorState.draft.groups[group.id]=cfg;
    applyLayoutSettingsToScreen(layoutEditorState.draft);renderLayoutEditor();
  }));
  overlay.querySelectorAll("[data-layout-move]").forEach(el=>el.addEventListener("click",ev=>{ev.preventDefault();ev.stopPropagation();moveLayoutItem(el.dataset.key,Number(el.dataset.layoutMove));}));
  overlay.querySelectorAll("[data-layout-action]").forEach(el=>{
    const run=ev=>{ev.preventDefault();ev.stopImmediatePropagation();layoutEditorAction(el.dataset.layoutAction);};
    el.addEventListener("click",run);
    if(el.dataset.layoutAction==="close")el.addEventListener("pointerup",run);
  });
  overlay.querySelectorAll("[data-layout-item]").forEach(el=>{
    el.addEventListener("dragstart",ev=>{layoutEditorState.dragKey=el.dataset.layoutItem;ev.dataTransfer?.setData("text/plain",layoutEditorState.dragKey);});
    el.addEventListener("dragover",ev=>ev.preventDefault());
    el.addEventListener("drop",ev=>{ev.preventDefault();const from=layoutEditorState.dragKey||ev.dataTransfer?.getData("text/plain");const to=el.dataset.layoutItem;if(from&&to&&from!==to)moveLayoutItem(from,to);});
  });
}function moveLayoutItem(key,target){
  const group=LAYOUT_GROUPS.find(x=>x.id===layoutEditorState.active);if(!group)return;
  const cfg=layoutCurrentSettings(),order=cfg.order.slice(),from=order.indexOf(key);
  let to=typeof target==="number"?from+target:order.indexOf(target);
  if(from<0||to<0||to>=order.length)return;
  const moved=order.splice(from,1)[0];order.splice(to,0,moved);cfg.order=order;layoutEditorState.draft.groups[group.id]=cfg;
  applyLayoutSettingsToScreen(layoutEditorState.draft);renderLayoutEditor();
}
function layoutEditorAction(action){
  if(action==="close"){closeLayoutEditor(true);return;}
  const group=LAYOUT_GROUPS.find(x=>x.id===layoutEditorState.active);if(!group)return;
  if(action==="reset-group"){delete layoutEditorState.draft.groups[group.id];applyLayoutSettingsToScreen(layoutEditorState.draft);renderLayoutEditor();return;}
  if(action==="reset-all"){layoutEditorState.draft=layoutBaseSettings();applyLayoutSettingsToScreen(layoutEditorState.draft);renderLayoutEditor();return;}
  if(action==="copy"){
    const source=layoutEditorState.overlay.querySelector("#layout-copy-source")?.value||"";
    if(!source){toast("اختر مجموعة لنسخ تخطيطها.");return;}
    const copied=layoutEditorState.draft.groups[source]||{columns:LAYOUT_GROUPS.find(x=>x.id===source)?.columns||1,order:[],spans:{}};
    layoutEditorState.draft.groups[group.id]=JSON.parse(JSON.stringify(copied));
    applyLayoutSettingsToScreen(layoutEditorState.draft);renderLayoutEditor();toast("تم نسخ إعدادات التخطيط إلى المجموعة المحددة.");
  }
  if(action==="save")saveLayoutEditor();
}
function closeLayoutEditor(discard){
  if(!layoutEditorState)return;
  const state=layoutEditorState;layoutEditorState=null;
  if(state.escapeHandler)document.removeEventListener("keydown",state.escapeHandler);
  if(state.overlay){state.overlay.style.display="none";state.overlay.remove();}
  if(discard){try{applyLayoutSettingsToScreen(state.saved,state.allowedGroups);}catch(err){console.warn("تعذر استعادة تنسيق الصفحة بعد إغلاق المحرر",err);}}
}
async function openLayoutEditor(groupIds){
  if(!s.boot?.capabilities?.manage_app_ui){toast("محرر التنسيق متاح لمالك المكتبة فقط.");return;}
  const allowed=(Array.isArray(groupIds)?groupIds:[]).filter(id=>LAYOUT_GROUPS.some(x=>x.id===id));
  if(!allowed.length){toast("لا توجد قائمة قابلة للتنسيق في هذه الصفحة.");return;}
  try{
    const cfg=await call("GET","owner/app-settings");
    s.ownerAppSettings=cfg;s.boot.layout_settings=cfg.layout_settings||layoutBaseSettings();
    const saved=cfg.layout_settings||s.boot.layout_settings||layoutBaseSettings();
    const overlay=document.createElement("div");overlay.className="layout-editor-overlay";document.body.appendChild(overlay);
    layoutEditorState={overlay,saved:JSON.parse(JSON.stringify(saved)),draft:JSON.parse(JSON.stringify(saved)),active:allowed[0],allowedGroups:allowed,dragKey:"",escapeHandler:null};
    overlay.addEventListener("click",ev=>{if(ev.target===overlay)closeLayoutEditor(true);});
    overlay.addEventListener("pointerup",ev=>{if(ev.target===overlay)closeLayoutEditor(true);});
    const escapeHandler=ev=>{if(ev.key==="Escape"&&layoutEditorState?.overlay===overlay){ev.preventDefault();closeLayoutEditor(true);}};
    layoutEditorState.escapeHandler=escapeHandler;
    document.addEventListener("keydown",escapeHandler);
    applyLayoutSettingsToScreen(layoutEditorState.draft,allowed);renderLayoutEditor();
  }catch(err){toast(errorText(err));}
}async function saveLayoutEditor(){
  if(!layoutEditorState)return;
  const state=layoutEditorState,btn=state.overlay.querySelector('[data-layout-action="save"]');
  if(btn){btn.disabled=true;btn.textContent="جارٍ الحفظ…";}
  try{
    const cfg=s.ownerAppSettings||{};
    const ui={...(cfg.ui_settings||{}),home_counts:cfg.home_counts||s.boot?.home_counts||{}};
    const payload={branding:cfg.branding||{},ui_settings:ui,footer:cfg.footer||{},promotions:cfg.promotions||[],featured_ids:cfg.featured_ids||[],layout_settings:state.draft};
    const result=await call("PUT","owner/app-settings",{},payload);
    if(!result?.saved)throw new Error("لم يؤكد الخادم حفظ التخطيط.");
    s.ownerAppSettings={...cfg,layout_settings:state.draft};
    s.boot.layout_settings=state.draft;
    state.saved=JSON.parse(JSON.stringify(state.draft));
    closeLayoutEditor(false);applyLayoutSettingsToScreen(state.saved,state.allowedGroups);toast("تم حفظ تخطيط الواجهة لجميع المستخدمين.");
  }catch(err){if(btn){btn.disabled=false;btn.textContent="حفظ التخطيط";}toast(errorText(err));}
}



function layoutPageGroupIds(title){
  if(!s.boot?.capabilities?.manage_app_ui||s.view==="owner"||s.view==="loading"||s.view==="welcome")return [];
  const common=["global.topActions","global.bottomNav"];
  let page=[];
  if(s.view==="home")page=["home.sections","home.shortcuts","home.featured","home.popular","home.recent","home.categories","home.latest"];
  else if(s.view==="library")page=["library.entries"];
  else if(s.view==="academic")page=["library.filters","library.categories"];
  else if(s.view==="search")page=["search.filters","search.results"];
  else if(s.view==="list"){
    const name=String(title||s.title||"");
    if(name==="نتائج البحث")page=["search.results"];
    else if(name==="المفضلة")page=["favorites.items"];
    else if(name==="ملفاتي الأخيرة")page=["recent.items"];
    else page=["library.results"];
  }else if(s.view==="detail")page=["content.actions","content.attachments"];
  else if(s.view==="themes")page=["appearance.options","appearance.themes"];
  else if(s.view==="help")page=["help.sections"];
  return page.concat(common).filter(id=>LAYOUT_GROUPS.some(x=>x.id===id));
}
function attachPageButton(title){
  const shell=app.querySelector(".page-shell");
  if(!shell)return;
  const old=shell.querySelector(".layout-page-tools");
  const groups=layoutPageGroupIds(title);
  if(!groups.length){old?.remove();return;}
  if(old)return;
  const tools=document.createElement("div");tools.className="layout-page-tools";
  const button=document.createElement("button");button.type="button";button.className="layout-page-format-btn";
  button.textContent="تنسيق القائمة";button.setAttribute("aria-label","تنسيق القائمة الحالية");
  button.addEventListener("click",()=>openLayoutEditor(groups));
  tools.appendChild(button);
  const back=shell.querySelector(".page-back");
  if(back)back.insertAdjacentElement("afterend",tools);else shell.insertBefore(tools,shell.firstChild);
}
window.SCMLayoutEditorOnScreen=function(title){
  applyLayoutSettingsToScreen();
  attachPageButton(title);
};


};
