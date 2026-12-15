// The same footprint in all roam passes, including the chase camera and
// reflections. The extra margin covers a whole blade between mesh vertices.
export const underTyres=`
 uniform vec4 roamCar;
 float flattening(vec2 point){
  vec2 delta=point-roamCar.xy;
  if(dot(delta,delta)>24.)return 0.;
  vec2 r=roamCar.wz, f=vec2(r.y,-r.x);
  vec2 edge=abs(vec2(dot(delta,r),dot(delta,f)))-vec2(1.80,3.12);
  return 1.-smoothstep(0.,.77,max(edge.x,edge.y));
 }`;
