// Keep native resolution unless multiple frames miss the 60 Hz budget.
// Trim secondary work first. The last step keeps at least 80% in each dimension.
export function frameBudget(){
 let level=0,n=0,time=0,late=0,good=0,skip=18;
 function clear(){n=time=late=0}
 return {
  reset(){level=good=0;skip=18;clear()},
  get level(){return level},
  get scale(){return [1,1,.91,.8][level]},
  tick(ms){
   if(ms<=0||ms>160){clear();skip=10;return}
   if(skip){skip--;return}
   n++;time+=Math.min(ms,58);late+=Number(ms>19.8);
   if(n<22||time<980)return;
   if(time/n>19.6||late>.28*n){
    level=Math.min(3,level+1);good=0;skip=14
   }else{
    good=time/n<17.35&&late<.04*n?good+1:0;
    if(level&&good>=7){level--;good=0;skip=14}
   }
   clear()
  }
 }
}
