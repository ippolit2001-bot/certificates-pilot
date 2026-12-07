import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeHex,rgbToHex,hexToHsv,hsvToHex} from './color-picker.mjs';

test('HEX entry normalizes case and shorthand without accepting invalid CSS',()=>{
  assert.equal(normalizeHex(' #aBc '),'#aabbcc');
  assert.equal(normalizeHex('FFDB26'),'#ffdb26');
  for(const value of ['','12','12345g','red','#ffffff00','<style>']) assert.equal(normalizeHex(value),null);
});
test('RGB entry accepts byte boundaries and rejects fractional or missing channels',()=>{
  assert.equal(rgbToHex(['0','128','255']),'#0080ff');
  for(const rgb of [['','0','0'],['256','0','0'],['-1','0','0'],['1.5','0','0'],['1e2','0','0']]) assert.equal(rgbToHex(rgb),null);
});
test('hue and saturation coordinates produce expected primary and grayscale colors',()=>{
  assert.deepEqual(hexToHsv('#00ff00'),{h:120,s:100,v:100});
  assert.equal(hsvToHex({h:240,s:100,v:100}),'#0000ff');
  assert.equal(hsvToHex({h:360,s:100,v:100}),'#ff0000');
  assert.equal(hsvToHex({h:170,s:0,v:50}),'#808080');
  assert.equal(hsvToHex({h:60,s:100,v:0}),'#000000');
});
test('opening existing certificate colors does not change them through HSV conversion',()=>{
  for(const hex of ['#ffdb26','#512da8','#67d3f5','#000000','#ffffff']) assert.equal(hsvToHex(hexToHsv(hex)),hex);
});
