function makeReedSkiff(refit=false){
    // Original Moon-Gauze fan rig by Claude. Stern, side lashings and relief finishing by Codex.
  const y=shipyard();const {face,box,ball,column,hoop,rod}=y;
  const M=Math,S=M.sin,C=M.cos,PI=M.PI;
  const hull=refit?'#7ad6c4':'#86bfae',gold=refit?'#f4cf72':'#d4b25e',wood='#5b4636',jade=refit?'#fff6e0':'#e9f0e4',ink=refit?'#10304f':'#21404b',gray='#8e949d',dark='#5d636c',glow='#7be6cf',cream='#f2efe4';
  const U=[-1,-.97,-.8,-.45,0,.45,.8,.97,1],V=[1,.58,.22,.04,0,.04,.22,.58,1],Z=[-2.35,-1.8,-1.1,-.4,.4,1.1,1.8,2.35];
  const ring=z=>{const t=M.abs(z)/2.35,w=M.max(.14,1.06*(1-t*t*t)),top=.52+(z>0?.38:.2)*t*t*t,bot=-.42+.34*t*t;return U.map((u,k)=>[u*w,bot+(top-bot)*V[k],z])};
  for(let i=0;i<7;i++){const A=ring(Z[i]),B=ring(Z[i+1]);
  for(let k=0;k<8;k++)face([A[k],A[k+1],B[k+1],B[k]],k%7?hull:'#5f9d8d');
  [0,8].forEach(k=>rod(A[k],B[k],.045,gold,0,.045,4));
  const a=A[8][0]*.95,b=B[8][0]*.95;
  face([[-a,.48,Z[i]],[a,.48,Z[i]],[b,.48,Z[i+1]],[-b,.48,Z[i+1]]],'#8a6a4a')}
  // End caps enclose the keel; raised rail and lamp brackets follow the flare of the gunwale.
  for(const end of [-2.35,2.35])face(ring(end),ink);
  for(const side of [-1,1]){
    const rail=Z.map(z=>ring(z)[side<0?0:8]);
    for(let j=0;j<rail.length;j++){
      const [x,b,z]=rail[j];
      const high=[x,b+.15,z];
      rod([x,b,z],high,.035,wood,0,.03,5);
      if(j){const [a,h,d]=rail[j-1];rod([a,h+.15,d],high,.039,gold);}
    }
  }
  rod([-.60,.56,-1.68],[-.81,.51,-1.72],.083,wood);
  rod([.54,.49,-1.89],[.6,.75,-2.05],.067,gold);
  rod([0,.8,2.25],[0,1.4,2.7],.07,gold,0,.05,5);ball(0,1.45,2.72,.1,.1,.1,gold,4,6,1);
  rod([0,.65,-2.25],[0,1.0,-2.55],.07,gold,0,.05,5);
  rod([.6,.75,-2.05],[1.15,-.1,-2.85],.05,wood,0,.045,5);ball(1.18,-.15,-2.9,.07,.04,.3,wood,3,6);
  // wupeng canopy
  const arc=z=>[0,1,2,3,4,5,6].map(k=>{const a=PI*k/6;return[-.72*C(a),.5+.62*S(a),z]});
  const CZ=[-.8,-.6,-.4,-.2,-.05];
  for(let i=0;i<4;i++){const A=arc(CZ[i]),B=arc(CZ[i+1]);for(let k=0;k<6;k++)face([A[k],A[k+1],B[k+1],B[k]],(k+i)%2?'#2c3f47':'#3f5a63')}
  // mast
  column(0,.48,.39,.09,.055,4.8,wood,8);
  ball(0,5.3,.39,.09,.09,.09,gold,4,6,1);hoop(0,5.48,.39,.17,.035,0,'#f6e7a8',1,16);
  // fan sail
  const cl=v=>M.min(1,M.max(0,v));
  const hw=yy=>.95+.7*cl((yy-1.4)/3.3);
  const zf=(x,yy)=>{const u=x/hw(yy),s=cl((yy-1.4)/3.3);return .33+.14*(1-u*u)*(.5+.5*s)};
  const P=(x,yy)=>[x,yy,zf(x,yy)-.081];
  const R=[];
  for(let j=0;j<=6;j++){const row=[];for(let i=0;i<=12;i++){const u=(i-6)/6,yy=1.4+.25*u*u+(3.3-.6*u*u)*j/6,x=u*hw(yy);row.push([x,yy,zf(x,yy)])}R.push(row)}
  for(let j=0;j<6;j++)for(let i=0;i<12;i++)face([R[j][i],R[j][i+1],R[j+1][i+1],R[j+1][i]],j%2?ink:jade,2);
  for(let j=0;j<=6;j++)for(let i=0;i<12;i++)rod(R[j][i],R[j][i+1],j%6?.032:.045,refit?gold:wood,2,j%6?.032:.045,4);
  if(refit)for(let j=0;j<6;j++){rod(R[j][0],R[j+1][0],.045,gold,2,.045,4);rod(R[j][12],R[j+1][12],.045,gold,2,.045,4)}
  // moon crescent
  const o=[],n=[];
  for(let k=0;k<=20;k++){const t=k/20,a=(70+220*t)*PI/180,r=.78-.3*S(PI*t);o.push(P(.78*C(a),3.35+.78*S(a)));n.push(P(r*C(a),3.35+r*S(a)))}
  for(let k=0;k<20;k++)face(k===0?[o[0],o[1],n[1]]:k===19?[o[19],o[20],n[19]]:[o[k],o[k+1],n[k+1],n[k]],refit?'#fff096':'#efb639',2);
  // ripples
  const wave=(yy,col)=>{for(let i=0;i<12;i++){const x0=-.8+i*.1334,x1=x0+.1334,a=yy+.06*S(x0*5),b=yy+.06*S(x1*5);face([P(x0,a),P(x1,b),P(x1,b+.05),P(x0,a+.05)],col,2)}};
  wave(1.75,'#3f8a8f');wave(2.28,'#e1c470');if(refit)wave(2.82,'#e1c470');
  const stars=[[-1,4.15],[.95,4.0],[.6,4.4],[-.5,4.45]];
  stars.forEach(([x,yy])=>face([P(x-.09,yy),P(x,yy+.13),P(x+.09,yy),P(x,yy-.13)],'#f0d98a',2));
  rod(R[0][0],[-.85,.55,-.6],.03,'#3b2f2a',0,.03,4);rod(R[0][12],[.85,.55,-.6],.03,'#3b2f2a',0,.03,4);
  // cat
  column(0,.48,-1.35,.46,.42,.1,'#e9e1c8',12);
  ball(0,.88,-1.35,.34,.4,.3,gray,5,8);
  [-1,1].forEach(s=>box(s*.12,1.0,-1.62,.06,.22,.05,dark));
  ball(0,1.31,-1.35,.401,.316,.364,gray,6,9);
  for(const side of [-1,1]){
    for(let j=0;j<3;j++)rod([side*.31,1.40-j*.079,-1.55],[side*.16,1.42-j*.079,-1.68],.025,dark);
    const x=side*.373;
    face([[x+.17,1.59,-1.61],[x-.17,1.59,-1.61],[x+side*.073,1.96,-1.43]],dark);
    face([[x+.135,1.62,-1.632],[x-.135,1.62,-1.632],[x+side*.074,1.91,-1.47]],gray);
  }
  hoop(0,1.098,-1.35,.322,.063,PI/2,'#259597',0,16);
  [-1,1].forEach(s=>{
  rod([s*.3,1.58,-1.5],[s*.52,1.15,-1.9],.055,glow,0,.05,4);
  rod([s*.52,1.15,-1.9],[s*.46,.75,-2.1],.05,glow,0,.04,4)});
  column(0,1.5,-1.35,.52,.07,.26,'#d8c48c',16);
  hoop(0,1.5,-1.35,.52,.03,PI/2,'#a98f56',0,20);
  hoop(0,1.6,-1.35,.37,.04,PI/2,glow,1,18);
  rod([0,.62,-1.62],[.2,.58,-1.95],.09,gray,0,.08,5);
  rod([.2,.58,-1.95],[.45,.68,-2.15],.08,gray,0,.07,5);
  rod([.45,.68,-2.15],[.5,.95,-2.2],.07,gray,0,.05,5);
  ball(.5,1.0,-2.2,.07,.08,.07,cream,3,6);
  // rabbit paper lantern
  column(-.8,.47,-1.72,.1,.08,.47,wood,6);
  ball(-.8,1.32,-1.72,.34,.4,.34,'#ffd48a',5,8,1);
  hoop(-.8,.94,-1.72,.17,.03,PI/2,gold,0,12);hoop(-.8,1.7,-1.72,.17,.03,PI/2,gold,0,12);
  hoop(-.8,1.32,-1.72,.37,.022,0,gold,0,14);
  [-1,1].forEach(s=>rod([-.8+s*.1,1.7,-1.72],[-.8+s*.17,2.2,-1.7],.075,cream,0,.04,5));
  for(const s of [-1,1])ball(-.8+s*.117,1.32,-2.04,.028,.04,.032,ink,3,5);
  if(refit){rod([-.8,.92,-1.72],[-.8,.62,-1.72],.04,gold,0,.04,4);ball(-.8,.54,-1.72,.07,.09,.07,gold,3,6)}
  return y.pack();
}
