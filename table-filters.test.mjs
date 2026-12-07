import test from 'node:test';
import assert from 'node:assert/strict';
import {matchesTableFilters} from './table-filters.mjs';

test('table search ignores case and surrounding whitespace',()=>{
  assert.equal(matchesTableFilters({text:'Подарочная ночь',status:'Active',available:true},{query:'  НОЧЬ  '}),true);
  assert.equal(matchesTableFilters({text:'C-10426',status:'Redeemed'},{query:'c-104'}),true);
  assert.equal(matchesTableFilters({text:'Подарочная ночь',status:'Active'},{query:'Лето'}),false);
});
test('status and sale filters intersect without confusing Active with available for sale',()=>{
  const record={text:'Подарочная ночь',status:'Active',available:false};
  assert.equal(matchesTableFilters(record,{status:'Active',sale:'hidden'}),true);
  assert.equal(matchesTableFilters(record,{status:'Inactive',sale:'hidden'}),false);
  assert.equal(matchesTableFilters(record,{status:'Active',sale:'available'}),false);
  assert.equal(matchesTableFilters(record,{query:'Подарочная',status:'Active',sale:'hidden'}),true);
  assert.equal(matchesTableFilters(record,{query:'Лето',status:'Active',sale:'hidden'}),false);
});
test('resetting filters shows records of every status including certificate instances',()=>{
  for(const status of ['Active','Inactive','Draft','Redeemed','Expired','Cancelled']) {
    assert.equal(matchesTableFilters({text:'C-10426',status},{query:'',status:'all',sale:'all'}),true);
  }
});
