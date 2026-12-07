export function filterOptions(options,query) {
  const search=String(query).trim().toLocaleLowerCase();
  return options.filter(option=>option.label.toLocaleLowerCase().includes(search));
}
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=name=>`<span aria-hidden="true" class="icon" style="--icon:url('assets/icon-${name}.svg')"></span>`;
let activeDrop=null,sequence=0;

export function openSelectDrop(trigger,{label,options,multiple=false,minWidth=0,onSelect}) {
  const wasOpen=activeDrop?.trigger===trigger;
  activeDrop?.close(false);
  if(wasOpen)return;
  const drop=document.createElement('div'),id='reactor-options-'+(++sequence);
  drop.className='reactor-select-drop';drop.popover='auto';drop.dataset.component='Reactor / Select drop';drop.dataset.selectType=multiple?'Multi':'Single';drop.dataset.selectPattern='Base text';
  drop.innerHTML=`<div class="select-drop-search">${icon('search')}<input type="text" autocomplete="off" aria-label="Поиск: ${esc(label)}"></div><div class="select-drop-summary reactor-helper" data-component="Reactor / Helper" hidden></div><div class="select-drop-options" id="${id}" role="listbox" aria-label="${esc(label)}" ${multiple?'aria-multiselectable="true"':''}></div>`;
  document.body.append(drop);
  trigger.setAttribute('aria-expanded','true');trigger.setAttribute('aria-controls',id);
  const search=drop.querySelector('input'),body=drop.querySelector('.select-drop-options'),summary=drop.querySelector('.select-drop-summary');
  const controller=new AbortController();let current=options,visible=[],index=-1;
  const place=()=>{const r=trigger.getBoundingClientRect();drop.style.width=Math.min(Math.max(r.width,minWidth),innerWidth-32)+'px';const h=drop.offsetHeight;drop.style.left=Math.max(16,Math.min(r.left,innerWidth-drop.offsetWidth-16))+'px';drop.style.top=Math.max(16,Math.min(r.bottom+4+h<=innerHeight-16?r.bottom+4:r.top-h-4,innerHeight-h-16))+'px';};
  const close=(focus=true)=>{if(drop.matches(':popover-open'))drop.hidePopover();controller.abort();drop.remove();trigger.setAttribute('aria-expanded','false');if(activeDrop?.drop===drop)activeDrop=null;if(focus&&trigger.isConnected)trigger.focus();};
  const paint=()=>{
    visible=filterOptions(current,search.value);index=-1;trigger.removeAttribute('aria-activedescendant');
    body.innerHTML=visible.map((option,i)=>`<button type="button" class="select-drop-option" role="option" id="${id}-${i}" data-option-index="${i}" data-component="Reactor / Select drop / ${multiple?'Checkbox':'Radio'} / Base text" aria-selected="${!!option.selected}" ${option.disabled?'disabled aria-disabled="true"':''}><span aria-hidden="true" class="select-drop-mark ${multiple?'multi':'single'} ${option.selected?'selected':''}"></span><span>${esc(option.label)}</span></button>`).join('')||'<div class="select-drop-empty reactor-helper" data-component="Reactor / Helper">Ничего не найдено</div>';
    summary.hidden=!search.value.trim();summary.textContent=`Найдено: ${visible.length}`;place();
  };
  const choose=i=>{const option=visible[i];if(!option||option.disabled)return;if(!multiple)close(false);const updated=onSelect(option.value);if(multiple){if(Array.isArray(updated))current=updated;paint();search.focus();}else if(trigger.isConnected)trigger.focus();};
  const activate=next=>{const enabled=visible.map((o,i)=>o.disabled?-1:i).filter(i=>i>=0);if(!enabled.length)return;index=enabled[(enabled.indexOf(index)+next+enabled.length)%enabled.length];body.querySelectorAll('[role=option]').forEach((el,i)=>el.classList.toggle('keyboard-active',i===index));const item=body.querySelector(`[data-option-index="${index}"]`);search.setAttribute('aria-activedescendant',item.id);item.scrollIntoView({block:'nearest'});};
  search.addEventListener('input',paint);
  body.addEventListener('click',e=>{const option=e.target.closest('[data-option-index]');if(option)choose(+option.dataset.optionIndex);});
  drop.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();activate(e.key==='ArrowDown'?1:-1);}else if(e.key==='Enter'){e.preventDefault();if(e.target.dataset.optionIndex)choose(+e.target.dataset.optionIndex);else choose(index>=0?index:visible.findIndex(o=>!o.disabled));}});
  drop.addEventListener('toggle',e=>{if(e.newState==='closed'){controller.abort();drop.remove();trigger.setAttribute('aria-expanded','false');if(activeDrop?.drop===drop)activeDrop=null;}});
  window.addEventListener('resize',place,{signal:controller.signal});window.addEventListener('scroll',place,{capture:true,signal:controller.signal});
  activeDrop={trigger,drop,close};drop.showPopover();paint();search.focus();
}

export function enhanceComboboxes(scope) {
  activeDrop?.close(false);
  for(const select of scope.querySelectorAll('select')) {
    const width=select.getBoundingClientRect().width,wrapper=document.createElement('div');
    wrapper.className='reactor-combobox';wrapper.dataset.component='Reactor / Combobox';wrapper.style.width=width+'px';
    const trigger=document.createElement('button');trigger.type='button';trigger.className='select-trigger';
    trigger.setAttribute('role','combobox');trigger.setAttribute('aria-label',select.getAttribute('aria-label')||'Выбор значения');trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');trigger.disabled=select.disabled;
    for(const attr of ['aria-invalid','aria-required','aria-describedby'])if(select.hasAttribute(attr))trigger.setAttribute(attr,select.getAttribute(attr));
    if(select.classList.contains('invalid'))trigger.classList.add('invalid');
    trigger.innerHTML=`<span class="combobox-value">${esc(select.selectedOptions[0]?.textContent||'Выберите значение')}</span>${icon('down')}`;
    select.before(wrapper);wrapper.append(select,trigger);select.hidden=true;
    trigger.addEventListener('click',()=>openSelectDrop(trigger,{label:trigger.getAttribute('aria-label'),options:[...select.options].map(option=>({value:option.value,label:option.textContent,selected:option.selected,disabled:option.disabled})),onSelect:value=>{select.value=value;select.dispatchEvent(new Event('change',{bubbles:true}));const current=select.id?document.getElementById(select.id):select.dataset.bind?document.querySelector(`select[data-bind="${select.dataset.bind}"]`):null;current?.parentElement.querySelector('[role=combobox]')?.focus();}}));
    trigger.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();trigger.click();}});
  }
}
