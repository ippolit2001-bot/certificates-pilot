import test from 'node:test';
import assert from 'node:assert/strict';
import {filterOptions} from './combobox.mjs';
test('Select drop search ignores case and keeps disabled options and stable values',()=>{
  const options=[{value:'all',label:'Все тарифы'},{value:'1',label:'С завтраком'},{value:'2',label:'АРХИВНЫЙ тариф',disabled:true}];
  assert.deepEqual(filterOptions(options,' тариф ').map(x=>x.value),['all','2']);
  assert.deepEqual(filterOptions(options,'завтр').map(x=>x.value),['1']);
  assert.deepEqual(filterOptions(options,'несуществующий'),[]);
  assert.equal(filterOptions(options,'')[2].disabled,true);
});
