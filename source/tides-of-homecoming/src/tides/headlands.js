// Stone in paper layers. The outline at sea level follows the collision
// radius; every higher layer tilts, breaks and weathers independently.
function carveHeadland(yard,port,wild){
  const {face,skin,rod,box,column,ball,at,ellipse}=yard,{r,top,x,z}=port;
  const rand=seedRandom(Math.imul(18731,round(x*7))+round(1733*z));
  const pick=colors=>colors[floor(rand()*colors.length)];
  const east=x>70&&z>50,north=z>421,autumn=x< -51&&z>90;
  const flank=north?['#425069','#59647c','#5e7085','#8d8594']:
    east?['#354b6c','#5e567a','#676792','#777198']:
    autumn?['#6a4347','#8f5148','#b66e4e','#ca7951']:
    ['#583c50','#734656','#98605a','#b07762'];
  const moss=north?['#6389a2','#7bbabe','#c0eae9']:
    east?['#176058','#267769','#69ab82']:autumn?['#888442','#b2ae49','#efb649']:['#417343','#6f9b3d','#a3c450'];
  const dark=north?'#243959':'#264857',surf=east?'#4ba7bf':'#65ab91';
  const n=wild?11:23;
  const taper=wild?.25+rand()*.29:.82;
  const lean=wild?(rand()-.5)*.44:0,rot=rand()*TAU;
  const pt=arrayOf(n,i=>{
    const a=(i+rand()*.41)*TAU/n;
    return [sin(a),cos(a),rand()-.5,rand()-.5,rand()-.5];
  });
  const ring=(u,v,distort,noise=0)=>pt.map(([a,b,p,q,s])=>{
    const d=r*(u+q*distort);
    return [d*a+lean*r*v*sin(rot),v*top+noise*(.44*a+.57*q+s),d*b+lean*r*v*cos(rot)];
  });
  const strip=(prev,next,colors)=>{
    for(let i=0;i<n;i++){
      let j=(i+1)%n;
      const a=prev[i],b=prev[j],c=next[i],d=next[j];
      const color=colors[floor((pt[i][4]+.5)*colors.length)]||colors[0];
      face([a,b,c],color,7);
      face([b,d,c],rand()>.62?color:pick(colors),7);
    }
  };
  const toe=ring(1.015,-1/top,.086);
  let prev=ring(.975,.22/top,.06,.31);
  strip(toe,prev,[dark,surf]);
  const levels=wild?[[.875,.185],[.83,.32],[.73,.39],[.77,.43],[lerp(.75,taper,.48),.66],[taper+.1,.87],[taper+.054,.941]]:
    [[.975,.23],[.937,.36],[.897,.47],[.917,.56],[.855,.82]];
  for(const [u,v] of levels){
    const next=ring(u,v,wild?.189:.077,min(1.69,top*.13));
    strip(prev,next,v<.24?[dark,flank[0],flank[1]]:v<.45&&v>.4?flank.slice(2):flank);
    prev=next;
  }
  const edge=ring(taper+.035,1-.29/top,.072,.19);
  const grass=ring(taper,1,.047);
  strip(prev,edge,[flank[1],flank[2],moss[0]]);
  skin(edge,grass,[moss[0],moss[1],moss[2]]);
  face(grass,moss[1]);
  const hillX=lean*r*sin(rot),hillZ=lean*r*cos(rot);
  // Split buttresses, tidal pools, wind-cut ledges. Warm grass curls over
  // the top; the same coast becomes a cool ink shadow at night.
  const trunk='#563238';
  function fan(x,y,z,size,blossom){
    const leaves=blossom?['#c04c75','#fa7092','#ffaf91']:
      north?['#15475e','#286568','#b4dece']:autumn?['#9f3927','#e44e28','#ffad29']:['#0e5147','#176450','#389254'];
    const side=rand()>.5?1:-1;
    const p0=[x,y-.23,z],p1=[x+.23*side*size,y+.86*size,z],p2=[x+.099*side*size,y+1.42*size,z+.27*size];
    rod(p0,p1,.123*size,trunk,0,.086*size,4);
    rod(p1,p2,.09*size,trunk,0,.05*size,4);
    for(let i=0;i<4;i++){
      const a=i*2.49,b=i===3?.14:.56+rand()*.42;
      const px=x+size*(side*.32+b*cos(a)),py=y+size*(1.05+.325*i),pz=z+size*b*sin(a);
      rod(i<2?p1:p2,[px,py,pz],.055*size,trunk,0,.027*size,3);
      const l=(1-i*.056)*size;
      const crown=ellipse(px,py,pz,l,l*.698,6,a);
      const ridge=ellipse(px+.11*l,py+.37*l,pz+.09*l,l*.68,.48*l,6,a);
      skin(ellipse(px,py-.2*l,pz,.34*l,.26*l,6,a),crown,leaves[0]);
      skin(crown,ridge,i%2?leaves[1]:leaves[2]);face(ridge,leaves[2]);
    }
  }
  for(let j=0;j<n;j++){
    const [a,b,p,q]=pt[j];
    const h=wild?(rand()*.55+.11)*top:(.21+rand()*.62)*top;
    const w=r*(wild?.105+rand()*.15:.059+rand()*.084);
    const u=r*a*(wild?.736:.88),v=r*b*(wild?.736:.88);
    const foot=ellipse(a*(r-w*.82),-.47,b*(r-w*.82),w,w*.78,5,j);
    const cap=ellipse(u,h,v,w*.78,w*.75,5,j);
    if(j%3!==1){
      skin(foot,cap,[flank[0],flank[1],flank[2],flank[1]],7);
      face(cap,wild&&q>0?moss[1]:flank[3]);
      if(w>1.25&&h>2.2&&q>0)fan(u,h,v,min(1.8,w*.58),east&&p>.095);
    }
    if(j%3===0||p>.061){
      const X=a*(r-.19),Z=b*(r-.19),s=.37+w*.31;
      column(X,-.29,Z,s,.67*s,.53+s*.39,pick([dark,flank[1],flank[2]]),5,7,j);
      if(rand()>.32)column(X,.2+s*.39,Z,s*.68,s*.52,s*.17,pick(moss),6,0,j);
    }
    const [gx,gy,gz]=grass[j];
    if(!wild||r>8&&j%2===1){
      const span=min(1.53,r*.13);
      const edgeX=gx+.014*r*a,edgeZ=gz+.014*r*b;
      const drop=min(.42+rand()**2*3.3,top*.72);
      face([[gx-span*b,top,gz+span*a],[gx+span*b,top,gz-span*a],[edgeX+drop*.31*a,gy-drop,edgeZ+drop*.31*b]],moss[0]);
      if(!wild&&j%3!==1){
        ball(gx*.936,gy+.22,gz*.936,span,.48*span,.76*span,pick(moss),3,5);
        if(j%2===0)for(let i=0;i<5;i++){
          const dx=(rand()-.5)*span,dz=(rand()-.5)*span;
          const tint=east?'#ff86ae':autumn?'#ff5e26':i%2?'#fff4b2':'#ffad35';
          column(gx*.936+dx,gy+.62,gz*.936+dz,.127,.159,.293,tint,4);
        }
      }
    }
  }
  if(wild){
    const pine=(!port.bar||rand()>.24);
    if(pine)fan(hillX,top,hillZ,clamp(.26*r,1.22,3.44),east||x<0&&rand()>.77);
    if(r>8.5){
      const count=2+floor(rand()*4);
      for(let i=0;i<count;i++){
        const b=TAU*i/count,Y=top-.23,h=(.7+rand()*.94)*min(r/8,1);
        const X=hillX+sin(b)*r*taper*.74,Z=hillZ+cos(b)*r*taper*.74;
        column(X,Y,Z,h*.51,.06*h,h*2.71,pick(moss),6);
      }
    }
  }
}
