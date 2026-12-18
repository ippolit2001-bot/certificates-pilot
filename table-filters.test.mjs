import test from 'node:test';
import assert from 'node:assert/strict';
import {matchesTableFilters,hasActiveFilters} from './table-filters.mjs';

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

test('reset depends on the selected filters, independently of search',()=>{
  const state={status:'all',type:'all',validity:'all',query:'Ночь'};
  assert.equal(hasActiveFilters(state),false);
  for(const [key,value] of Object.entries({status:'Active',type:'night',validity:'purchase'})){
    assert.equal(hasActiveFilters({...state,[key]:value}),true);
  }
  assert.equal(hasActiveFilters({...state,status:'Inactive',type:'night'}),true);
});
test('template type and validity combine with status and search',()=>{
  const row={text:'Семейный отдых',status:'Active',type:'night',validity:'purchase'};
  const filters={query:'отдых',status:'Active',type:'night',validity:'purchase'};
  assert.equal(matchesTableFilters(row,filters),true);
  assert.equal(matchesTableFilters(row,{...filters,validity:'forever'}),false);
  assert.equal(matchesTableFilters(row,{...filters,type:'other'}),false);
  assert.equal(matchesTableFilters(row,{...filters,status:'Inactive'}),false);
});
