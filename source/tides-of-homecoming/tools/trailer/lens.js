// Runs inside rigBay in the isolated director build. The shipping renderer
// has no pass, texture allocation or camera controls from this file.
const lensProgram = program(horizonVertex, filmShader);
const lensMap = texture(g.LINEAR_MIPMAP_LINEAR);
let sensorWidth = 0, sensorHeight = 0;
function filmPass(camera, light, view) {
  const settings = view.shot;
  if (!settings) return;
  const w = g.drawingBufferWidth, h = g.drawingBufferHeight;
  g.disable(g.DEPTH_TEST);
  g.bindVertexArray(null);
  g.useProgram(lensProgram);
  g.activeTexture(g.TEXTURE7);
  g.bindTexture(g.TEXTURE_2D, lensMap);
  if (w !== sensorWidth || h !== sensorHeight) {
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null);
    sensorWidth=w;
    sensorHeight=h;
  }
  g.copyTexSubImage2D(g.TEXTURE_2D, 0, 0, 0, 0, 0, w, h);
  g.generateMipmap(g.TEXTURE_2D);
  const u = uniformCache.get(lensProgram);
  const [x,y,z] = camera.screen(...camera.eye.map((v,i)=>v+light.sun[i]*500));
  g.uniform1i(u.frame, 7);
  g.uniform2f(u.texel, 1/w, 1/h);
  g.uniform3f(u.lightPoint, x/W, 1-y/H, z>0 ? 1 : 0);
  g.uniform4f(u.optics, settings.focus, settings.iris, settings.glow, settings.exposure);
  g.uniform2f(u.mood, light.night, settings.flash);
  g.drawArrays(g.TRIANGLES,0,3);
  g.activeTexture(g.TEXTURE0);
}
