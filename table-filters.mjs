export function matchesTableFilters(record,{query='',status='all',type='all',validity='all',sale='all'}={}) {
  return String(record.text??'').toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())
    && (status==='all'||record.status===status)
    && (type==='all'||record.type===type)
    && (validity==='all'||record.validity===validity)
    && (sale==='all'||(sale==='available'?record.available===true:record.available===false));
}

export function hasActiveFilters({status='all',type='all',validity='all'}={}) {
  return [status,type,validity].some(value=>value!=='all');
}
