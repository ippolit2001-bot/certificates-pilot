import test from 'node:test';
import assert from 'node:assert/strict';
import { freshTemplate, validateStep, saveTemplate, canDelete, deleteTemplate, setActive, payOrder, availability, catalog, overlaps, exceptionOutside, conditionsOf } from './domain.mjs';
const valid = () => ({...freshTemplate('2026-12-03'), name:'Подарочная ночь', categories:['standard'], rates:['flex'], price:'10000', blank:'sample'});
test('wizard rejects blank names, fractional nights and missing independent selections',()=>{
 const t=valid();t.name='   ';t.nights=1.5;t.categories=[];assert.deepEqual(Object.keys(validateStep(t,0)).sort(),['categories','name','nights']);
 t.name='А'.repeat(255);t.nights=365;t.categoryMode='all';assert.deepEqual(validateStep(t,0),{});t.name+='А';assert.ok(validateStep(t,0).name);
});
test('inclusive date ranges overlap at shared boundary; out-of-range exception only warns',()=>{
 assert.equal(overlaps([{start:'2026-12-03',end:'2026-12-10'},{start:'2026-12-10',end:''}]),true);
 const t=valid();t.exclusions=[{start:'2027-01-01',end:'2027-01-02'}];t.stay=[{start:'2026-12-03',end:'2026-12-31'}];assert.deepEqual(validateStep(t,1,{today:'2026-12-03'}),{});
 t.stay.push({start:'2026-12-31',end:''});assert.ok(validateStep(t,1,{today:'2026-12-03'}).stay);
});
test('price boundaries, cap currency and clearing a saved disabled cap',()=>{
 const t=valid();t.price='0,01';assert.deepEqual(validateStep(t,2),{});t.price='10000000000';assert.ok(validateStep(t,2).price);
 t.price='100';t.capEnabled=true;t.cap='80';t.currency='USD';assert.equal(saveTemplate(t).cap,'80');t.capEnabled=false;assert.equal(saveTemplate(t).cap,'');
});
test('zero stock can be saved initially; manual replacement must be positive',()=>{
 const t=valid();assert.deepEqual(validateStep(t,2),{});t.stockTouched=true;assert.ok(validateStep(t,2).stock);t.stock=8;assert.deepEqual(validateStep(t,2),{});t.stock='';assert.ok(validateStep(t,2).stock);
});
test('blank remains required when storefront is disabled',()=>{const t=valid();t.storefront=false;t.blank='';assert.ok(validateStep(t,3).blank);});
test('delete blocks only Active instances and preserves history with soft delete',()=>{
 const t=valid();t.instances=[{status:'Active'}];assert.equal(canDelete(t),false);assert.throws(()=>deleteTemplate(t));t.instances=[{status:'Redeemed'},{status:'Draft'}];const d=deleteTemplate(t);assert.equal(d.status,'Deleted');assert.deepEqual(d.instances,t.instances);
});
test('late payment survives deletion and deactivation, decrements once and can oversell',()=>{
 for(const status of ['Deleted','Inactive']){const t={...valid(),status,stock:0,instances:[{id:'draft',status:'Draft'}],orders:[{id:'O1',paid:false,qty:1,instanceId:'draft'}]};const paid=payOrder(t,'O1');assert.equal(paid.stock,-1);assert.equal(paid.instances[0].status,'Active');assert.equal(paid.status,status);assert.deepEqual(payOrder(paid,'O1'),paid);}
});
test('reactivation does not grant sales with zero stock; All includes new active catalog entries',()=>{
 const t={...valid(),stock:0};assert.ok(availability(setActive(t,false),'2026-12-03',catalog).includes('Шаблон деактивирован'));assert.ok(availability(setActive(t,true),'2026-12-03',catalog).includes('Нет доступных экземпляров'));
 t.stock=2;t.categoryMode='all';t.rateMode='all';assert.deepEqual(availability(t,'2026-12-03',{categories:[{id:'new',active:true}],rates:[{id:'new',active:true}]}),[]);t.categoryMode='selected';assert.ok(availability(t,'2026-12-03',{categories:[],rates:catalog.rates}).length);
});
test('payment issues the order snapshot even if template price and nights were edited',()=>{
 const t={...valid(),price:20000,nights:3,stock:5,instances:[{id:'D1',status:'Draft'}],orders:[{id:'O2',paid:false,qty:1,instanceId:'D1',conditions:{price:10000,nights:1,currency:'RUB',name:'Исходные условия'}}]};
 const paid=payOrder(t,'O2');assert.equal(paid.instances[0].conditions.price,10000);assert.equal(paid.instances[0].conditions.nights,1);assert.equal(paid.price,20000);
});
test('a finite period with an empty end does not silently become unlimited',()=>{const t=valid();t.stay=[{start:'2026-12-03',end:'',openEnd:false}];assert.ok(validateStep(t,1,{today:'2026-12-03'}).stay);});
test('editing preserves old stay starts but rejects a newly entered past start',()=>{const t=valid();t.stay=[{start:'2026-11-01',end:''}];assert.ok(validateStep(t,1,{editing:true,today:'2026-12-03'}).stay);assert.deepEqual(validateStep(t,1,{editing:true,today:'2026-12-03',originalStay:[{start:'2026-11-01',end:''}]}),{});});
test('saving other fields does not overwrite sales and orders received during editing',()=>{const d=valid(),current=valid();d.id=current.id='t';d.stock=5;current.stock=1;current.instances=[{id:'paid',status:'Active'}];current.orders=[{id:'paid-order',paid:true}];const saved=saveTemplate(d,current);assert.equal(saved.stock,1);assert.deepEqual(saved.instances,current.instances);assert.deepEqual(saved.orders,current.orders);d.stock=8;d.stockTouched=true;assert.equal(saveTemplate(d,current).stock,8);});
test('deleted templates cannot be reactivated or overwritten by an old editing draft',()=>{const t={...valid(),status:'Deleted'};assert.throws(()=>setActive(t,true));assert.throws(()=>saveTemplate(valid(),t));});
test('manually replaced stock rejects exponent notation',()=>{const t=valid();t.stockTouched=true;t.stock='1e2';assert.ok(validateStep(t,2).stock);});
test('an exception covered by adjacent allowed ranges produces no false warning',()=>{const t=valid();t.stay=[{start:'2026-12-03',end:'2026-12-10'},{start:'2026-12-11',end:'2026-12-20'}];t.exclusions=[{start:'2026-12-09',end:'2026-12-12'}];assert.equal(exceptionOutside(t),false);});
test('issued certificate snapshot includes independent text styles and price visibility',()=>{const t=valid();t.numberStyle={font:'Garamond',size:14,color:'#ffdb26',style:'Bold',align:'right'};t.priceStyle={font:'Open Sans',size:20,color:'#ffffff',style:'Italic',align:'center'};t.showPrice=false;assert.deepEqual(conditionsOf(t).numberStyle,t.numberStyle);assert.deepEqual(conditionsOf(t).priceStyle,t.priceStyle);assert.equal(conditionsOf(t).showPrice,false);});
