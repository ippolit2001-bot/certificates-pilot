export const catalog={categories:[{id:'standard',name:'Стандарт',active:true},{id:'comfort',name:'Комфорт',active:true},{id:'suite',name:'Люкс',active:true},{id:'archive',name:'Архивная категория',active:false}],rates:[{id:'flex',name:'Гибкий тариф',active:true},{id:'breakfast',name:'С завтраком',active:true},{id:'early',name:'Раннее бронирование',active:true}]};
export const hotelToday=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow'}).format(new Date());
export const clone=x=>structuredClone(x);
export const freshTemplate=(today=hotelToday())=>({id:'',name:'',nights:1,status:'Active',categoryMode:'selected',categories:[],rateMode:'selected',rates:[],validity:'forever',duration:'',unit:'days',stay:[{start:today,end:''}],exclusions:[],price:'',currency:'RUB',capEnabled:false,cap:'',storefront:true,sales:[{start:today,end:''}],stock:0,stockTouched:false,muz:true,blank:'',numberStyle:{font:'Garamond',size:14,color:'#ffdb26',style:'Bold',align:'right'},priceStyle:{font:'Garamond',size:14,color:'#ffdb26',style:'Bold',align:'center'},blankFont:'Roboto Condensed',blankSize:24,blankColor:'#c7ac6e',blankAlign:'center',blankBold:false,showPrice:true,image:'',description:'',translations:{},instances:[],orders:[]});
export const decimal=v=>{const s=String(v??'').replace(/\s/g,'').replace(',','.');return /^\d+(\.\d+)?$/.test(s)?Number(s):NaN;};
const moneyOk=v=>Number.isFinite(decimal(v))&&decimal(v)>=.01&&decimal(v)<=9999999999;
const validDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
export const overlaps=ranges=>ranges.some((a,i)=>ranges.some((b,j)=>j>i&&a.start&&b.start&&a.start<=(b.end||'9999-12-31')&&b.start<=(a.end||'9999-12-31')));
const rangeError=(r,required,preventPast,today,originalStay=[])=>{
 if(required&&!r.length)return 'Добавьте хотя бы один период.';
 if(r.some(x=>!validDate(x.start)||(x.end&&!validDate(x.end))))return 'Укажите дату начала и корректные даты.';
 if(r.some(x=>x.openEnd===false&&!x.end))return 'Укажите дату окончания или выберите «Без даты окончания».';
 if(r.some(x=>x.end&&x.end<x.start))return 'Дата окончания должна быть не раньше даты начала.';
 if(preventPast&&r.some(x=>x.start<today&&!originalStay.some(old=>old.start===x.start)))return 'Новый период должен начинаться не раньше сегодняшнего дня.';
 if(required&&overlaps(r))return 'Периоды пересекаются. Измените даты.';
 return '';
};
export const exceptionOutside=t=>{const merged=[];for(const p of [...t.stay].filter(x=>validDate(x.start)).sort((a,b)=>a.start.localeCompare(b.start))){const end=p.end||'9999-12-31',last=merged.at(-1);if(last&&(last.end==='9999-12-31'||Date.parse(p.start)-Date.parse(last.end)<=86400000))last.end=last.end>end?last.end:end;else merged.push({start:p.start,end});}return t.exclusions.some(e=>e.start&&!merged.some(p=>p.start<=e.start&&p.end>=(e.end||'9999-12-31')));};
export function validateStep(t,step,{today=hotelToday(),editing=false,originalStay=[],items=catalog}={}){
 const e={};
 if(step===0){
  if(!t.name.trim()||[...t.name].length>255)e.name='Введите название от 1 до 255 символов.';
  if(!/^\d+$/.test(String(t.nights))||+t.nights<1||+t.nights>365)e.nights='Введите целое число от 1 до 365.';
  for(const [mode,key,label] of [['categoryMode','categories','категорию'],['rateMode','rates','тариф']])if(t[mode]==='selected'&&!items[key].some(x=>x.active&&t[key].includes(x.id)))e[key]=`Выберите хотя бы один активный ${label==='категорию'?'вариант категории':'тариф'} или переключитесь на «Все».`;
 }
 if(step===1){
  if(t.validity==='purchase'&&(!/^\d+$/.test(String(t.duration))||+t.duration<1||!['days','weeks','months'].includes(t.unit)))e.duration='Укажите положительную целую длительность и единицу времени.';
  for(const [key,required] of [['stay',true],['exclusions',false]]){const msg=rangeError(t[key],required,key==='stay',today,editing?originalStay:[]);if(msg)e[key]=msg;}
 }
 if(step===2){
  if(!moneyOk(t.price))e.price='Введите сумму от 0,01 до 9 999 999 999.';
  if(t.capEnabled&&!moneyOk(t.cap))e.cap='Введите сумму от 0,01 до 9 999 999 999.';
  if(!/^-?\d+$/.test(String(t.stock).trim())||!Number.isSafeInteger(Number(t.stock))||(t.stockTouched&&+t.stock<=0))e.stock=t.stockTouched?'Введите целое число больше 0.':'Укажите остаток.';
  const msg=rangeError(t.sales,true,false,today);if(msg)e.sales=msg;
 }
 if(step===3&&!t.blank)e.blank='Загрузите бланк сертификата. Без бланка сохранить шаблон нельзя.';
 return e;
}
export function saveTemplate(t,current=null){if(current?.status==='Deleted')throw Error('Шаблон уже удалён');const n=clone(t);if(current){if(!n.stockTouched)n.stock=current.stock;n.instances=clone(current.instances);n.orders=clone(current.orders);n.status=current.status;}n.id||=crypto.randomUUID();n.name=n.name.trim();n.nights=+n.nights;n.price=decimal(n.price);n.stock=+n.stock;n.stockTouched=false;n.cap=n.capEnabled?n.cap:'';delete n.stockEditing;delete n.originalStay;if(!n.translations.en)n.translations.en={name:n.name==='Подарочная ночь'?'A night to remember':'Gift certificate',description:`A gift certificate for ${n.nights} night${n.nights===1?'':'s'} at Northern Shore Hotel.`};return n;}
export const canDelete=t=>!t.instances.some(x=>x.status==='Active');
export function deleteTemplate(t){if(!canDelete(t))throw Error('Есть активные сертификаты');return {...clone(t),status:'Deleted'};}
export const setActive=(t,on)=>{if(t.status==='Deleted')throw Error('Шаблон уже удалён');return {...clone(t),status:on?'Active':'Inactive'};};
export const conditionsOf=t=>Object.fromEntries(['name','nights','categoryMode','categories','rateMode','rates','validity','duration','unit','stay','exclusions','price','currency','capEnabled','cap','blank','numberStyle','priceStyle','showPrice'].map(k=>[k,clone(t[k])]));
export function payOrder(t,id){const n=clone(t),o=n.orders.find(x=>x.id===id);if(!o||o.paid)return n;o.paid=true;n.stock-=o.qty;const conditions=clone(o.conditions||conditionsOf(t));const i=n.instances.find(x=>x.id===o.instanceId);if(i){i.status='Active';i.conditions||=conditions;}else n.instances.push({id:o.instanceId,status:'Active',conditions});return n;}
export function availability(t,today=hotelToday(),items=catalog){const reasons=[];if(t.status!=='Active')reasons.push(t.status==='Deleted'?'Шаблон удалён':'Шаблон деактивирован');if(!t.storefront)reasons.push('Источник «Витрина» выключен');if(!t.muz)reasons.push('МУЗ не подключён');if(+t.stock<=0)reasons.push('Нет доступных экземпляров');if(!t.sales.some(x=>x.start<=today&&(!x.end||today<=x.end)))reasons.push('Сейчас вне периода продажи');for(const [mode,key,label] of [['categoryMode','categories','категорий'],['rateMode','rates','тарифов']])if(!items[key].some(x=>x.active&&(t[mode]==='all'||t[key].includes(x.id))))reasons.push(`Нет доступных ${label}`);if(!t.blank)reasons.push('Не настроен бланк');return reasons;}
