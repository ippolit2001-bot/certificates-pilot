export function normalizeHex(value) {
  let hex=String(value??'').trim().replace(/^#/,'');
  if(/^[a-f\d]{3}$/i.test(hex)) hex=[...hex].map(c=>c+c).join('');
  return /^[a-f\d]{6}$/i.test(hex)?'#'+hex.toLowerCase():null;
}
export function rgbToHex(values) {
  if(values.length!==3||values.some(v=>!/^\d{1,3}$/.test(String(v))||+v>255)) return null;
  return '#'+values.map(v=>(+v).toString(16).padStart(2,'0')).join('');
}
const channels=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
export function hexToHsv(hex) {
  const [r,g,b]=channels(hex).map(v=>v/255),max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;
  let h=0;
  if(d) h=max===r?((g-b)/d)%6:max===g?(b-r)/d+2:(r-g)/d+4;
  return {h:(h*60+360)%360,s:max?d/max*100:0,v:max*100};
}
export function hsvToHex({h,s,v}) {
  h=((h%360)+360)%360;s=Math.max(0,Math.min(100,s))/100;v=Math.max(0,Math.min(100,v))/100;
  const c=v*s,x=c*(1-Math.abs((h/60)%2-1)),m=v-c;
  const rgb=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];
  return rgbToHex(rgb.map(n=>Math.round((n+m)*255)));
}

const icon=name=>`<span aria-hidden="true" class="icon" style="--icon:url('assets/icon-${name}.svg')"></span>`;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));

export function openColorPicker(trigger,{title,value,onApply}) {
  document.querySelector('.reactor-color-picker')?.hidePopover();
  const original=normalizeHex(value)||'#000000';
  let pending=original,hsv=hexToHsv(original);
  const picker=document.createElement('div');
  picker.className='reactor-color-picker';picker.popover='auto';
  picker.dataset.component='Reactor / Color Picker';
  picker.setAttribute('role','dialog');picker.setAttribute('aria-label',title);
  picker.innerHTML=`<div class="picker-color-area">
    <div class="picker-plane" tabindex="0" role="slider" aria-label="Насыщенность и яркость" aria-valuemin="0" aria-valuemax="100"><span class="picker-marker"></span></div>
    <div class="picker-hue" tabindex="0" role="slider" aria-label="Цветовой тон" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="360"><span class="picker-marker"></span></div>
  </div><div class="picker-controls">
    <div class="picker-topbar"><div class="picker-samples"><span class="picker-sample picker-new" title="Новый цвет"></span><button type="button" class="picker-sample picker-original" aria-label="Вернуть исходный цвет" title="Исходный цвет"></button><button type="button" class="picker-icon" data-picker-reset aria-label="Сбросить изменения цвета">${icon('undo')}</button></div><div class="picker-tools"><button type="button" class="picker-icon" data-picker-help aria-label="Помощь по выбору цвета" aria-expanded="false">${icon('help')}</button><button type="button" class="picker-icon" data-picker-close aria-label="Закрыть выбор цвета">${icon('close')}</button></div></div>
    <label class="picker-group">HEX<span class="picker-input"><span aria-hidden="true">#</span><input type="text" autocomplete="off" spellcheck="false" maxlength="7" aria-label="HEX" aria-describedby="picker-error"></span></label>
    <div class="picker-group">RGB<div class="picker-rgb">${['R','G','B'].map(c=>`<label class="picker-input"><span aria-hidden="true">${c}</span><input type="text" inputmode="numeric" autocomplete="off" maxlength="3" aria-label="${c}" aria-describedby="picker-error"></label>`).join('')}</div></div>
    <div class="picker-actions"><button type="button" class="btn primary" data-picker-apply>Применить</button><button type="button" class="btn" data-picker-cancel>Отменить</button></div>
    <div id="picker-error" class="reactor-helper error" data-component="Reactor / Helper" data-helper-type="Danger" role="alert" hidden></div>
    <div class="picker-help reactor-helper" data-component="Reactor / Helper" data-helper-type="Normal" hidden>Выберите цвет на палитре или введите HEX либо RGB от 0 до 255. Нажмите «Применить», чтобы сохранить цвет.</div>
  </div>`;
  document.body.append(picker);
  const hexInput=picker.querySelector('[aria-label="HEX"]'),rgbInputs=['R','G','B'].map(c=>picker.querySelector(`[aria-label="${c}"]`));
  const plane=picker.querySelector('.picker-plane'),hue=picker.querySelector('.picker-hue'),apply=picker.querySelector('[data-picker-apply]'),error=picker.querySelector('#picker-error');
  picker.querySelector('.picker-original').style.background=original;
  const controller=new AbortController();
  const place=()=>{
    const r=trigger.getBoundingClientRect(),width=picker.offsetWidth,height=picker.offsetHeight;
    picker.style.left=clamp(r.left,16,Math.max(16,innerWidth-width-16))+'px';
    picker.style.top=clamp(r.bottom+8+height<=innerHeight-16?r.bottom+8:r.top-height-8,16,Math.max(16,innerHeight-height-16))+'px';
  };
  const invalid=(message,fields=[])=>{
    error.textContent=message;error.hidden=!message;apply.disabled=!!message;
    for(const input of [hexInput,...rgbInputs]){const bad=fields.includes(input);input.setAttribute('aria-invalid',String(bad));input.closest('.picker-input').classList.toggle('invalid',bad);}
    place();
  };
  const draw=(editing=null)=>{
    const rgb=channels(pending);
    if(editing!==hexInput)hexInput.value=pending.slice(1).toUpperCase();
    rgbInputs.forEach((input,i)=>{if(editing!==input)input.value=rgb[i];});
    picker.querySelector('.picker-new').style.background=pending;
    plane.style.backgroundColor=hsvToHex({h:hsv.h,s:100,v:100});
    plane.querySelector('.picker-marker').style.left=hsv.s+'%';
    plane.querySelector('.picker-marker').style.top=(100-hsv.v)+'%';
    plane.setAttribute('aria-valuenow',String(Math.round(hsv.s)));
    plane.setAttribute('aria-valuetext',`Насыщенность ${Math.round(hsv.s)}%, яркость ${Math.round(hsv.v)}%`);
    hue.querySelector('.picker-marker').style.background=hsvToHex({h:hsv.h,s:100,v:100});
    hue.querySelector('.picker-marker').style.top=(1-hsv.h/360)*100+'%';
    hue.setAttribute('aria-valuenow',String(Math.round(hsv.h)));
    invalid('');
  };
  const close=(focus=true)=>{picker.hidePopover();controller.abort();picker.remove();trigger.setAttribute('aria-expanded','false');if(focus&&trigger.isConnected)trigger.focus();};
  const reset=()=>{pending=original;hsv=hexToHsv(original);draw();};
  picker.querySelector('[data-picker-reset]').onclick=reset;
  picker.querySelector('.picker-original').onclick=reset;
  picker.querySelector('[data-picker-close]').onclick=()=>close();
  picker.querySelector('[data-picker-cancel]').onclick=()=>close();
  picker.querySelector('[data-picker-help]').onclick=e=>{const help=picker.querySelector('.picker-help');help.hidden=!help.hidden;e.currentTarget.setAttribute('aria-expanded',String(!help.hidden));place();};
  apply.onclick=()=>{const result=pending;close(false);onApply(result);};
  hexInput.addEventListener('input',()=>{const hex=normalizeHex(hexInput.value);if(!hex){invalid('Введите HEX из 3 или 6 шестнадцатеричных символов.',[hexInput]);return;}pending=hex;hsv=hexToHsv(hex);draw(hexInput);});
  rgbInputs.forEach(input=>input.addEventListener('input',()=>{const hex=rgbToHex(rgbInputs.map(i=>i.value));if(!hex){invalid('Введите целое число от 0 до 255.',rgbInputs.filter(i=>!/^\d{1,3}$/.test(i.value)||+i.value>255));return;}pending=hex;hsv=hexToHsv(hex);draw(input);}));
  const changeHsv=()=>{pending=hsvToHex(hsv);draw();};
  for(const control of [plane,hue]){
    const move=e=>{const r=control.getBoundingClientRect();if(control===hue)hsv.h=clamp(1-(e.clientY-r.top)/r.height,0,1)*360;else{hsv.s=clamp((e.clientX-r.left)/r.width,0,1)*100;hsv.v=clamp(1-(e.clientY-r.top)/r.height,0,1)*100;}changeHsv();};
    control.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();control.focus();control.setPointerCapture(e.pointerId);move(e);});
    control.addEventListener('pointermove',e=>{if(control.hasPointerCapture(e.pointerId))move(e);});
    control.addEventListener('pointerup',e=>{if(control.hasPointerCapture(e.pointerId))control.releasePointerCapture(e.pointerId);});
    control.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;e.preventDefault();const delta=e.shiftKey?10:1;if(control===hue)hsv.h=e.key==='Home'?0:e.key==='End'?360:clamp(hsv.h+(['ArrowUp','ArrowRight'].includes(e.key)?delta:-delta),0,360);else if(e.key==='Home'||e.key==='End')hsv.s=e.key==='Home'?0:100;else if(e.key==='ArrowLeft'||e.key==='ArrowRight')hsv.s=clamp(hsv.s+(e.key==='ArrowRight'?delta:-delta),0,100);else hsv.v=clamp(hsv.v+(e.key==='ArrowUp'?delta:-delta),0,100);changeHsv();});
  }
  picker.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close();}if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();if(!apply.disabled)apply.click();}});
  picker.addEventListener('toggle',e=>{if(e.newState==='closed'){controller.abort();picker.remove();trigger.setAttribute('aria-expanded','false');}});
  window.addEventListener('resize',place,{signal:controller.signal});
  window.addEventListener('scroll',place,{capture:true,signal:controller.signal});
  picker.showPopover();trigger.setAttribute('aria-expanded','true');draw();place();hexInput.focus();
}
