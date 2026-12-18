// The end plate is painted and filmed separately at the output aspect.
// RGB masks keep the brush, the ruby seal and the type on separate timings.
function billMask() {
  const plate=surface(3840,1620);
  const c=plate.getContext('2d');
  c.scale(1.5,1.5);
  c.textAlign='center';
  c.textBaseline='middle';
  function letter(glyph,x,y,size,angle) {
    c.save();
    c.translate(x,y);c.rotate(angle);
    c.font=size+'px Brush';
    const m=c.measureText(glyph);
    c.fillText(glyph,(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,
      (m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
    c.restore();
  }
  function line(text,y,size,gap,weight) {
    c.font=weight+' '+size+'px Harbor';
    const advances=Array.from(text,ch=>c.measureText(ch).width+gap);
    let x=1280-(advances.reduce((a,b)=>a+b,0)-gap)*.5;
    for(let i=0;i<text.length;i++){
      c.fillText(text[i],x+(advances[i]-gap)*.5,y);
      x+=advances[i];
    }
  }
  c.fillStyle='#ff0000';
  letter('归',863,501,294,-.094);
  letter('潮',1144,488,328,.026);
  letter('航',1438,502,295,-.058);
  letter('记',1716,496,286,.057);
  c.fillStyle='#00ff00';
  c.beginPath();c.roundRect(1836,305,62,110,9);c.fill();
  c.globalCompositeOperation='destination-out';
  c.beginPath();c.roundRect(1842,311,50,98,5);c.strokeStyle='white';c.lineWidth=2;c.stroke();
  letter('双',1867,338,44,0);
  letter('境',1867,383,43,0);
  c.globalCompositeOperation='source-over';
  c.fillStyle='#0000ff';
  line('TIDES OF HOMECOMING',718,34,15,560);
  line('霞帆   CODEX              月纱   CLAUDE',930,28,5,540);
  c.strokeStyle='#0000ff';
  c.lineWidth=1.5;
  for(const sign of [-1,1]){
    c.beginPath();c.moveTo(1280+sign*373,718);c.lineTo(1280+sign*485,718);c.stroke();
    c.save();c.translate(1280+sign*490,718);c.rotate(PI*.25);c.fillRect(-4,-4,8,8);c.restore();
  }
  c.save();c.translate(1280,930);c.rotate(PI*.25);c.strokeRect(-6,-6,12,12);c.restore();
  return plate;
}
function makePlate(name){
  const plate=surface(W,H);
  const g=plate.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});
  if(!g)throw Error('WebGL 2 is required');
  const program=g.createProgram();
  for(const [kind,source] of [[g.VERTEX_SHADER,horizonVertex],[g.FRAGMENT_SHADER,titleShader]]){
    const shader=g.createShader(kind);
    g.shaderSource(shader,source);
    g.compileShader(shader);
    if(!g.getShaderParameter(shader,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(shader));
    g.attachShader(program,shader);
    g.deleteShader(shader);
  }
  g.linkProgram(program);
  if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program));
  g.useProgram(program);
  g.uniform1i(g.getUniformLocation(program,'droplet'),name==='drop'?1:0);
  function image(unit,name,source){
    g.activeTexture(g.TEXTURE0+unit);
    const texture=g.createTexture();
    g.bindTexture(g.TEXTURE_2D,texture);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
    g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,source);
    g.generateMipmap(g.TEXTURE_2D);
    g.uniform1i(g.getUniformLocation(program,name),unit);
  }
  image(0,'lettering',billMask());
  image(1,'whaleMap',pictures.whale);
  image(2,'dragonMap',pictures.dragon);
  image(3,'clouds',pictures.sky2);
  const time=g.getUniformLocation(program,'clock');
  return t=>{
    g.uniform1f(time,t);
    g.drawArrays(g.TRIANGLES,0,3);
    ctx.drawImage(plate,0,0);
  };
}
