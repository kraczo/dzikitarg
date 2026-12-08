// Fetch every page so sorting and searching never silently omit older records.
export async function adminList(entity, sort) {
  const rows=[];
  for(let offset=0;;offset+=500){
    const page=await entity.list(sort,500,offset);
    rows.push(...page);
    if(page.length<500)return rows;
  }
}
export function adminSortField(sort, nameField) {
  return sort.replace('name',nameField);
}

export function adminDate(value) {
  if (!value) return 'Brak danych';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Brak danych' : date.toLocaleString('pl-PL', {
    timeZone:'Europe/Warsaw',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'
  });
}
