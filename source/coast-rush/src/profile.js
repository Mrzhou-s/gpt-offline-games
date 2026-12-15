// Separate records by route length. Never overwrite v1: its timing data is still
// valid for the short courses. A player in the middle of a tour can resume it.
const blank=()=>({cup:null,best:[null,null,null],ghosts:[null,null,null],titles:0});
function parse(s){try{return JSON.parse(s)}catch{return null}}
function progress(data){
 if(!Array.isArray(data?.best)||data.best.length!==3||!Array.isArray(data?.ghosts)||data.ghosts.length!==3)return blank();
 const {best,ghosts,cup,titles}=data;
 return {best,ghosts,cup:cup?.points?.length===8&&[1,2].includes(cup.next)?cup:null,titles:titles||0};
}
export function loadProfile(defaults,stored,legacy){
 const current=parse(stored),old=parse(legacy);
 if(Array.isArray(current?.books)&&[2,3].includes(current.books.length)){
  const settings={...defaults,...current.settings,book:[1,2].includes(current.settings?.book)?current.settings.book:0};
  return {settings,books:[0,1,2].map(i=>progress(current.books[i]))};
 }
 const classic=progress(old);
 return {settings:{...defaults,...old?.settings,book:classic.cup?1:0},books:[blank(),classic,blank()]};
}
