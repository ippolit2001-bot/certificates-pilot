export function matchesTableFilters(record,{query='',status='all',sale='all'}={}) {
  return String(record.text??'').toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())
    && (status==='all'||record.status===status)
    && (sale==='all'||(sale==='available'?record.available===true:record.available===false));
}
