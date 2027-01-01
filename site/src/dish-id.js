// The name by which the content editor knows a dish, a drink or a wine: course,
// Bulgarian name, portion (and for drinks the line under the name, because some
// share a name). If one of them changes here, choose the dish anew in the editor.
const bg=s=>String(s).split('|')[0];
export const dishId=(list,heading,[name,about,portion])=>[bg(heading),bg(name),...(list==='menu'?[]:[bg(about)]),portion].join(' / ');
