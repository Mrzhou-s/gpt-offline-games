// Alternate box-art lens in a 16:9 oversampled frame.
function photo(id, env, car, d, a,b) {
 for(const k of [a,b]){k[3]+=env==='port'?5:4;k[4]*=env==='port'?.64:.71;k[6]-=.12}
 return {id,start:0,end:1,env,car,d,rate:.62,fx:'race',cam:'rig',a,b}
}
module.exports=[
 photo('midnight','port',5,1417,[5.25,6.3,.66,28,2.22,.44,.97,6],[3.7,6.9,.49,30,2.28,.51,.96,3]),
 photo('spark','port',5,1975,[4.6,5.85,.82,29,1.95,.6,1.1,5],[3.38,6.5,.64,31,1.95,.73,1.1,3]),
 photo('city','port',5,692,[3.8,6.1,.68,28,1.89,.42,.98,5],[3.64,6.62,.51,28,2,.68,1.16,4]),
 photo('blue','coast',3,625,[4.3,6.5,1.08,31,2.16,.65,1.11,2],[3.4,6.79,.56,32,2.09,.35,1.18,3]),
 photo('gold','maple',4,339,[4.6,6.3,.75,30,1.87,.58,1.08,5],[3.41,6.3,.51,31,1.9,.45,1.05,2]),
];
