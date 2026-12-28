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
  return (node.querySelector("strong")?.textContent||n