window.SCMLayoutEditorModule=function(ctx){
"use strict";
const {s,app,call,toast,errorText,e,ownerPage,screen}=ctx;
const LAYOUT_GROUPS=[
{id:"global.topActions",page:"عام",title:"الأزرار العلوية",columns:3,samples:[["themes","اختيار المظهر"],["help","المساعدة"],["owner-dashboard","لوحة المالك"]]},
{id:"global.bottomNav",page:"عام",title:"شريط التنقل السفلي",columns:3,samples:[["home","الرئيسية"],["library","المكتبة"],["search","البحث"],["favorites","المفضلة"]]},
{id:"home.shortcuts",page:"الرئيسية",title:"اختصارات الوصول السريع",columns:1,samples:[["academic","المكتبة الأكاديمية"],["search","البحث المتقدم"],["latest","أحدث الإضافات"]]},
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
  const id=kind==="owner.sections"?"layout-owner-sections":"layout-help-sections";
  let container=app.querySelector("#"+id);
  if(container)return container;
  const nodes=Array.from(app.querySelectorAll(":scope > .section"));
  if(!nodes.length)return null;
  container=document.createElement("div");container.id=id;container.className="layout-sections";
  app.insertBefore(container,nodes[0]);nodes.forEach(node=>container.appendChild(node));
  return container;
}
function layoutGroupInfo(id){
  let container=null,nodes=[];
  const sections=Array.from(app.querySelectorAll(".section"));
  if(id==="global.topActions"){container=app.querySelector(".top-actions");nodes=container?Array.from(container.children).filter(x=>x.classList.contains("top-action")):[];}
  else if(id==="global.bottomNav"){container=app.querySelector(".navbar");nodes=container?Array.from(container.children).filter(x=>x.tagName==="BUTTON"):[];}
  else if(id==="home.shortcuts"&&s.view==="home"){container=sections[1]?.querySelector(".grid");nodes=container?Array.from(container.children).filter(x=>x.classList.contains("entry")):[];}
  else if(id==="home.latest"&&s.view==="home"){container=sections[sections.length-1]?.querySelector(".list");nodes=container?Array.from(container.children):[];}
  else if(id==="library.entries"&&s.view==="library"){container=sections[0]?.querySelector(".grid");nodes=container?Array.from(container.children).filter(x=>x.classList.contains("entry")):[];}
  else if(id==="library.filters"&&s.view==="academic"){container=app.querySelector(".filterbox");nodes=container?Array.from(container.children).filter(x=>x.matches(".field,.filters2")):[];}
  else if(id==="library.categories"&&s.view==="academic"){container=app.querySelector("#category-area .category-grid");nodes=container?Array.from(container.children):[];}
  else if(id==="library.results"&&s.view==="list"&&!["نتائج البحث","المفضلة","ملفاتي الأخيرة"].includes(s.title)){container=app.querySelector(".section .list");nodes=container?Array.from(container.children):[];}
  else if(id==="search.filters"&&s.view==="search"){container=app.querySelector(".filterbox");nodes=container?Array.from(container.children).filter(x=>x.matches(".field,.filters2")):[];}
  else if(id==="search.results"&&s.view==="search"){container=app.querySelector("#live-search-results .list");nodes=container?Array.from(container.children):[];}
  else if(id==="search.results"&&s.view==="list"&&s.title==="نتائج البحث"){container=app.querySelector(".section .list");nodes=container?Array.from(container.children):[];}
  else if(id==="favorites.items"&&s.view==="list"&&s.title==="المفضلة"){container=app.querySelector(".section .list");nodes=container?Array.from(container.children):[];}
  else if(id==="recent.items"&&s.view==="list"&&s.title==="ملفاتي الأخيرة"){container=app.querySelector(".section .list");nodes=container?Array.from(container.children):[];}
  else if(id==="content.actions"&&s.view==="detail"){container=app.querySelector(".detail .share-row");nodes=container?Array.from(container.children).filter(x=>x.tagName==="BUTTON"):[];}
  else if(id==="content.attachments"&&s.view==="detail"){container=app.querySelector("#content-attachments");nodes=container?Array.from(container.children).filter(x=>x.matches(".attachment,button")):[];}
  else if(id==="appearance.options"&&s.view==="themes"){container=app.querySelector(".form-grid");nodes=container?Array.from(container.children).filter(x=>x.classList.contains("form-field")):[];}
  else if(id==="appearance.themes"&&s.view==="themes"){container=app.querySelector(".theme-grid");nodes=container?Array.from(container.children):[];}
  else if(id==="help.sections"&&s.view==="help"){container=layoutSectionContainer(id);nodes=container?Array.from(container.children):[];}
  else if(id==="owner.sections"&&s.view==="owner"){container=layoutSectionContainer(id);nodes=container?Array.from(container.children):[];}
  return {container,nodes};
}
function layoutSamples(group){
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
function layoutGroupConfig(id,source){
  const group=LAYOUT_GROUPS.find(x=>x.id===id);
  const raw=source?.groups?.[id]||{};
  const info=layoutGroupInfo(id);
  const items=info.nodes.length?info.nodes.map((node,i)=>({key:layoutNodeKey(node,i)})):layoutSamples(group||{id,samples:[]});
  const keys=items.map(x=>x.key);
  const order=(Array.isArray(raw.order)?raw.order:[]).filter(x=>keys.includes(x));
  keys.forEach(key=>{if(!order.includes(key))order.push(key);});
  return {columns:Math.max(1,Math.min(3,Number(raw.columns||group?.columns||1))),order,spans:raw.spans&&typeof raw.spans==="object"?{...raw.spans}:{}};
}
function applyLayoutSettingsToScreen(source){
  const settings=source||layoutSavedSettings();
  if(!settings||!settings.groups)return;
  for(const group of LAYOUT_GROUPS){
    const info=layoutGroupInfo(group.id);
    if(!info.container||!info.nodes.length)continue;
    const config=settings.groups[group.id]||{};
    const base=layoutOriginalOrders.get(info.container)||info.nodes.slice();
    if(!layoutOriginalOrders.has(info.container))layoutOriginalOrders.set(info.container,base);
    const order=Array.isArray(config.order)?config.order:[];
    const map=new Map(base.map((node,i)=>[layoutNodeKey(node,i),node]));
    const arranged=order.map(key=>map.get(key)).filter(Boolean);
    base.forEach(node=>{if(!arranged.includes(node))arranged.push(node);});
    arranged.forEach(node=>info.container.appendChild(node));
    const columns=Math.max(1,Math.min(3,Number(config.columns||group.columns||1)));
    info.container.style.display="grid";
    info.container.style.gridTemplateColumns="repeat("+columns+",minmax(0,1fr))";
    info.container.style.alignItems="stretch";
    if(group.id==="library.filters"||group.id==="search.filters"){
      info.container.querySelectorAll(":scope > button").forEach(node=>node.style.gridColumn="1 / -1");
      info.container.querySelectorAll(":scope > .filters2").forEach(node=>{node.style.display="grid";node.style.gridTemplateColumns="repeat("+Math.min(2,columns)+",minmax(0,1fr))";});
    }
    arranged.forEach((node,i)=>{
      const key=layoutNodeKey(node,i),span=Math.max(1,Math.min(columns,Number(config.spans?.[key]||1)));
      node.style.gridColumn=span>1?"span "+span:"";
      node.style.minWidth="0";
    });
  }
}
function layoutCurrentSettings(){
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
  const options=LAYOUT_GROUPS.map(x=>'<option value="'+e(x.id)+'" '+(x.id===group.id?'selected':'')+'>'+e(x.page+' — '+x.title)+'</option>').join('');
  const copyOptions=LAYOUT_GROUPS.filter(x=>x.id!==group.id).map(x=>'<option value="'+e(x.id)+'">'+e(x.page+' — '+x.title)+'</option>').join('');
  const rows=items.map((item,i)=>'<div class="layout-editor-item" draggable="true" data-layout-item="'+e(item.key)+'"><span class="layout-editor-grip" aria-hidden="true">⠿</span><span class="layout-editor-item-label">'+e(item.label)+'</span><label class="layout-editor-span">العرض<select data-layout-span="'+e(item.key)+'">'+[1,2,3].map(n=>'<option value="'+n+'" '+(Number(config.spans?.[item.key]||1)===n?'selected':'')+'>'+n+'</option>').join('')+'</select></label><span class="layout-editor-move"><button type="button" data-layout-move="-1" data-key="'+e(item.key)+'" '+(i===0?'disabled':'')+'>↑</button><button type="button" data-layout-move="1" data-key="'+e(item.key)+'" '+(i===items.length-1?'disabled':'')+'>↓</button></span></div>').join('');
  const note=data.info.nodes.length?'التعديلات تظهر مباشرة على هذه الصفحة.':'يمكن تعديل الأعمدة والنسق العام هنا؛ افتح الصفحة المقابلة لمعاينة ترتيب عناصرها الفعلية.';
  overlay.innerHTML='<div class="layout-editor-panel" role="dialog" aria-modal="true" aria-label="تنسيق جميع الصفحات"><div class="layout-editor-head"><div><h2>تنسيق جميع الصفحات</h2><p>تغيير الأعمدة والعرض والترتيب دون تغيير وظائف الأزرار أو معرفاتها.</p></div><button type="button" class="layout-editor-close" data-layout-action="close">×</button></div><div class="layout-editor-controls"><label>الصفحة والمجموعة<select id="layout-group-select">'+options+'</select></label><label>عدد الأعمدة<select id="layout-columns">'+[1,2,3].map(n=>'<option value="'+n+'" '+(config.columns===n?'selected':'')+'>'+n+' أعمدة</option>').join('')+'</select></label></div><div class="layout-preview-heading"><b>معاينة العناصر</b><span>'+e(note)+'</span></div><div class="layout-editor-preview" style="grid-template-columns:repeat('+config.columns+',minmax(0,1fr))">'+(rows||'<p class="muted">لا توجد عناصر في هذه المجموعة بعد.</p>')+'</div><div class="layout-editor-footer"><label>نسخ تخطيط من مجموعة أخرى<select id="layout-copy-source"><option value="">اختر مجموعة</option>'+copyOptions+'</select></label><div class="layout-editor-buttons"><button type="button" class="btn soft" data-layout-action="copy">نسخ التخطيط</button><button type="button" class="btn soft" data-layout-action="reset-group">استعادة المجموعة</button><button type="button" class="btn danger" data-layout-action="reset-all">استعادة التصميم الافتراضي</button><button type="button" class="btn primary" data-layout-action="save">حفظ التخطيط</button></div></div></div>';
  overlay.querySelector("#layout-group-select").addEventListener("change",ev=>{layoutEditorState.active=ev.target.value;renderLayoutEditor();});
  overlay.querySelector("#layout-columns").addEventListener("change",ev=>{const cfg=layoutCurrentSettings();cfg.columns=Number(ev.target.value);layoutEditorState.draft.groups[group.id]=cfg;applyLayoutSettingsToScreen(layoutEditorState.draft);renderLayoutEditor();});
  overlay.querySelectorAll("[data-layout-span]").forEach(el=>el.addEventListener("change",ev=>{const cfg=layoutCurrentSettings();cfg.spans[ev.target.dataset.layoutSpan]=Number(ev.target.value);layoutEditorState.draft.groups[group.id]=cfg;applyLayoutSettingsToScreen(layoutEditorState.draft);}));
  overlay.querySelectorAll("[data-layout-move]").forEach(el=>el.addEventListener("click",()=>moveLayoutItem(el.dataset.key,Number(el.dataset.layoutMove))));
  overlay.querySelectorAll("[data-layout-action]").forEach(el=>el.addEventListener("click",()=>layoutEditorAction(el.dataset.layoutAction)));
  overlay.querySelectorAll("[data-layout-item]").forEach(el=>{
    el.addEventListener("dragstart",ev=>{layoutEditorState.dragKey=el.dataset.layoutItem;ev.dataTransfer?.setData("text/plain",layoutEditorState.dragKey);});
    el.addEventListener("dragover",ev=>ev.preventDefault());
    el.addEventListener("drop",ev=>{ev.preventDefault();const from=layoutEditorState.dragKey||ev.dataTransfer?.getData("text/plain");const to=el.dataset.layoutItem;if(from&&to&&from!==to)moveLayoutItem(from,to);});
  });
}
function moveLayoutItem(key,target){
  const group=LAYOUT_GROUPS.find(x=>x.id===layoutEditorState.active);if(!group)return;
  const cfg=layoutCurrentSettings(),order=cfg.order.slice(),from=order.indexOf(key);
  let to=typeof target==="number"?from+target:order.indexOf(target);
  if(from<0||to<0||to>=order.length)return;
  const moved=order.splice(from,1)[0];order.splice(to,0,moved);cfg.order=order;layoutEditorState.draft.groups[group.id]=cfg;
  applyLayoutSettingsToScreen(layoutEditorState.draft);renderLayoutEditor();
}
function layoutEditorAction(action){
  const group=LAYOUT_GROUPS.find(x=>x.id===layoutEditorState.active);if(!group)return;
  if(action==="close"){closeLayoutEditor(true);return;}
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
  const state=layoutEditorState;state.overlay.remove();layoutEditorState=null;
  if(discard)applyLayoutSettingsToScreen(state.saved);
}
async function openLayoutEditor(){
  if(!s.boot?.capabilities?.manage_app_ui){toast("محرر التخطيط متاح لمالك المكتبة فقط.");return;}
  try{
    const cfg=await call("GET","owner/app-settings");
    s.ownerAppSettings=cfg;s.boot.layout_settings=cfg.layout_settings||layoutBaseSettings();
    const saved=cfg.layout_settings||s.boot.layout_settings||layoutBaseSettings();
    const overlay=document.createElement("div");overlay.className="layout-editor-overlay";document.body.appendChild(overlay);
    layoutEditorState={overlay,saved:JSON.parse(JSON.stringify(saved)),draft:JSON.parse(JSON.stringify(saved)),active:"global.topActions",dragKey:""};
    applyLayoutSettingsToScreen(layoutEditorState.draft);renderLayoutEditor();
  }catch(err){toast(errorText(err));}
}
async function saveLayoutEditor(){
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
    closeLayoutEditor(false);applyLayoutSettingsToScreen(state.saved);toast("تم حفظ تخطيط الواجهة لجميع المستخدمين.");
  }catch(err){if(btn){btn.disabled=false;btn.textContent="حفظ التخطيط";}toast(errorText(err));}
}


document.addEventListener("click",function(ev){
  const button=ev.target.closest('[data-a="open-layout-editor"]');
  if(!button)return;
  ev.preventDefault();
  ev.stopImmediatePropagation();
  openLayoutEditor();
},true);

};
