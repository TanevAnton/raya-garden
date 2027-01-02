// The name by which the content editor knows a text of a page: a short sum of
// the text as it stands in the code, in its three languages. Written anew in
// the code, it is a new text, and what the team wrote for the old one no
// longer counts.
export const textId=v=>{
 let h=0x811c9dc5;
 for(let i=0;i<v.length;i++){h^=v.charCodeAt(i);h=Math.imul(h,0x01000193)}
 return (h>>>0).toString(36)
};
