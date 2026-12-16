// Play5Remote-App.html ? motor original, aislado por montaje.
(() => {
const activities = ['Reposo','Escuchando','Procesando','Hablando'];
const saved={"palettes":[{"base":"#323ba8","energy":"#1479ff","edge":"#54ddff","vertexColor":"#cdffff","shine":"#c4eaff","bolt":"#51dfff","voice":"#68f3ff","accent":"#228bdc","level":100},{"base":"#074c66","energy":"#11b6a6","edge":"#54f3da","vertexColor":"#cafff4","shine":"#c1fff8","bolt":"#51ffe5","voice":"#7cfff0","accent":"#17ccba","level":100},{"base":"#985324","energy":"#f68b12","edge":"#ffca50","vertexColor":"#fff8c0","shine":"#ffebba","bolt":"#ffdf65","voice":"#ffe592","accent":"#ffae21","level":100},{"base":"#a01e78","energy":"#ff217d","edge":"#ff6190","vertexColor":"#ffe1ed","shine":"#ffe0f1","bolt":"#ff862a","voice":"#ff459f","accent":"#ff982f","level":100}],"mode":0,"act":1,"rig":{"rings":true,"supports":true,"orbit":2,"hinge":112,"tiltA":0,"tiltB":112,"speedA":-4,"speedB":-48,"yaw":-38.2800341796875,"pitch":1.0132763671874956,"plaque":72.5,"plaqueSide":0}};

const modes=['Base','Asistencia','Seguridad','Evento'];
function mount(root, activity, analyser, mode) {
 const canvas = document.createElement('canvas');
 const wave = document.createElement('canvas'), ctx = wave.getContext('2d');
 const events = new AbortController();
 const {signal} = events;
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 let context, engine, visible=false, last=0, burst=0, drag=null, frame=0;
 let act=activity, bins;
 const {palettes}=saved;
 const rig={...saved.rig};
 const style=document.createElement('style');
 style.textContent=`
 :host {display:block;aspect-ratio:1}
 canvas {display:block;width:100%;height:100%;cursor:grab;touch-action:none}
 `;
 root.replaceChildren(style,canvas);
// Machined rings share the crystal camera and depth buffer.
// Local X joins the two stationary guide assemblies.
function createGimbal(gl){
 const vs=`
 attribute vec3 point,normal;
 attribute vec2 finish;
 uniform mat3 frame;
 uniform vec2 zoom;
 varying vec3 P,N,localPos;
 varying vec2 surface;
 varying vec3 mark;
 varying vec2 cutLight;
 void main(){
  localPos=point; P=frame*point; N=frame*normal; surface=finish;
  // Only the outward faces of four solid panels carry an engraving.
  float id=floor(finish.y*.1);
  mark=vec3(0.);cutLight=vec2(0.);
  if(id>0.){
   surface.y-=10.*id;
   float angle=id<1.5?1.75:id<2.5?4.891593:id<3.5?1.69:4.831593;
   vec2 tangent=vec2(-sin(angle),cos(angle));
   mark=vec3(dot(point.xy,tangent),point.z+.004,id);
   vec3 keyDir=normalize(vec3(-.38,1.,.24));
   cutLight=vec2(dot(frame*vec3(tangent,0.),keyDir),dot(frame[2],keyDir));
  }
  gl_Position=vec4(P.xy*zoom,-P.z*.31,1.-.19*P.z);
 }`;
 const fs=`
 precision highp float;
 varying vec3 P,N,localPos;
 varying vec2 surface;
 varying vec3 mark;
 varying vec2 cutLight;
 // Signed distances to the centerlines of the four recessed strokes.
 float groove(vec2 p,float id){
  if(id<1.5){
   return abs(max(-p.y-.032,abs(p.x)*.8660254+.5*p.y-.026));
  }
  if(id<2.5){
   vec2 q=abs(p);
   return length(q-vec2(min(.038,.5*(q.x+q.y))));
  }
  if(id<3.5)return abs(length(p)-.042);
  return abs(max(abs(p.x),abs(p.y))-.039);
 }
 uniform sampler2D logo;uniform vec3 lightColor,guideAxis;
 float band(float x,float radius){x/=radius;return exp(-x*x);}
 void main(){
  vec3 n=normalize(N),eye=normalize(vec3(0.,0.,5.263)-P),r=reflect(-eye,n);
  float f=pow(1.-clamp(dot(eye,n),0.,1.),3.);
  float u=r.y+.32*r.x+.11*r.z;
  float v=r.x-.32*r.z+.08*P.x;
  float key=band(u-.58,.26)+.54*band(u-.61,.055);
  float box=band(v+.56,.21)+.45*band(v+.52,.054);
  float streak=band(v-.69,.13)+.68*band(u+.74,.12);
  float ambient=.22+.23*(.5+.5*r.y)+.09*sin(9.*u+2.*v);
  vec3 metal=vec3(.79,.85,.96)*ambient;
  metal+=key*vec3(.45,.48,.54)+box*vec3(.49,.49,.50)+streak*vec3(.39,.42,.48);
  metal+=vec3(.44,.53,.63)*f;
  float facing=max(0.,dot(n,-normalize(P)));
  float bounce=pow(max(0.,dot(r,-normalize(P))),5.);
  metal+=lightColor*(.24*facing+.42*bounce);
  float grain=fract(sin(floor(surface.x*830.)*73.23)*4375.54)-.5;
  metal*=1.+grain*.04+.019*sin(surface.x*580.+P.z*.9);
  metal*=surface.y<0.?.72:surface.y;
  metal*=.92+.075*sin(4.*P.x+2.*P.y+P.z);
  metal+=vec3(.17,.19,.22)*band(.35*P.x+.5*P.y-.21,.092)*max(.0,n.z);
  metal+=.10*lightColor*band(P.x+.22*P.y,.7)*max(0.,n.y);
  metal=metal/(.95+.26*metal);
  metal+=.095*lightColor*max(0.,facing)*(.5+.5*sin(P.x*6.+P.y*4.));
  float radial=length(P);
  float distanceToAxis=length(cross(P,guideAxis));
  float contact=1.-smoothstep(.14,.26,distanceToAxis);
  float rimMask=smoothstep(1.28,1.30,radial)*(1.-smoothstep(1.47,1.49,radial));
  metal*=1.-.38*contact*rimMask;
  metal+=lightColor*(.13*bounce+.08*facing)*smoothstep(.16,.36,distanceToAxis);
  if(surface.y<-.5){
   if(surface.y< -1.5){
    vec2 uv=vec2(.5+(atan(localPos.y,localPos.x)-.82)/.748,.5-localPos.z/.143);
    vec4 mask=texture2D(logo,uv);
    float lip=texture2D(logo,uv+vec2(.003,.048)).a-texture2D(logo,uv-vec2(.003,.048)).a;
    float halo=texture2D(logo,uv,3.).g;
    metal=metal*.69+.035;
    metal=mix(metal,vec3(.045,.05,.058)+.16*metal,mask.r);
    metal+=vec3(.27,.29,.32)*lip;
    metal+=vec3(.0,.54,.78)*halo;
    metal=mix(metal,vec3(.31,.97,1.),mask.g);
   }else{
    metal=vec3(.065,.071,.085)*(.88+max(n.y,0.)*.72+grain*.16)+.05*f+.035*lightColor*facing;
   }
  }
  if(mark.z>.5 && abs(mark.x)<.074){
   float d=groove(mark.xy,mark.z);
   // Recessed metal: upper lip casts a shadow, opposite inner wall catches light.
   // Limit all shading to the groove so no highlight bulges above the panel.
   float cut=1.-smoothstep(.008,.012,d);
   vec2 offset=.0025*cutLight;
   float slope=(groove(mark.xy-offset,mark.z)-groove(mark.xy+offset,mark.z))/.005;
   vec3 floorColor=metal*.055+vec3(.009,.012,.017);
   float wall=smoothstep(.0025,.0075,d);
   vec3 inner=mix(floorColor,metal*.22+vec3(.035),wall);
   inner*=1.-.84*max(-slope,0.)*wall;
   inner+=vec3(.64,.70,.78)*max(slope,0.)*wall;
   metal=mix(metal,inner,cut);
  }
  if(surface.y>2.)metal=lightColor*.8+.14;
  gl_FragColor=vec4(metal,1.);
 }`;
 const program=gl.createProgram();
 for(const [kind,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
  const sh=gl.createShader(kind);gl.shaderSource(sh,source);gl.compileShader(sh);
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
  gl.attachShader(program,sh);gl.deleteShader(sh);
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 const loc=['point','normal','finish'].map(k=>gl.getAttribLocation(program,k));
 const uniform=k=>gl.getUniformLocation(program,k);
 const guideAxis=uniform('guideAxis'),frame=uniform('frame'),zoom=uniform('zoom'),light=uniform('lightColor');
 const verts=[],indices=[];
 // Turn a radial / axial profile. Profile segments have individual bevel normals.
 function lathe(path,segments,axis=0,side=1,origin=[0,0,0],arc=2*Math.PI,angle=0){
  const map=(x,y,z)=>axis===1?[side*z,x,side*y]:axis===2?[x,z,-y]:[x,y,z];
  let dist=0;
  for(let j=1;j<path.length;j++){
   const [a,b,tone=1]=path[j-1],[c,d]=path[j];
   const len=Math.hypot(c-a,d-b);
   const start=verts.length/8;
   for(let i=0;i<=segments;i++){
    const phi=angle+i*arc/segments,x=Math.cos(phi),y=Math.sin(phi);
    for(let k=0;k<2;k++){
     const radius=k?c:a,z=k?d:b;
     const point=map(x*radius,y*radius,z);
     const normal=map(x*(d-b)/len,y*(d-b)/len,(a-c)/len);
     verts.push(...point.map((v,l)=>v+origin[l]),...normal,dist+k*len,tone);
    }
    if(i<segments){
     const p=start+i*2;indices.push(p,p+2,p+1,p+1,p+2,p+3);
    }
   }
   dist+=len;
  }
 }
 // Two uninterrupted tracks. Each ring and its engraved seams rotate as a unit.
 const outer=1.43,inner=1.33,w=.041,h=.087;
// Different length, finish and relief for each manufactured segment.
 function band(r){
  const a=r-w,b=r+w,k=.008;
  const parts=r===outer?[0,.44,1.39,2.12,2.57,3.68,4.49,5.61,2*Math.PI]:
   [0,.36,1.29,1.86,2.88,3.76,4.55,5.86,2*Math.PI];
  const tones=r===outer?[.74,1,.88,.63,1.04,.77,.95,.82]:[.63,.93,.74,1,.7,.84,1.03,.77];
  const arc=(profile,t,len)=>lathe(profile,Math.max(2,Math.ceil(len*54)),0,1,[0,0,0],len,t);
  // Recessed elastomer track flanked by thin titanium lips.
  lathe([[a+.004,.072,-1],[a+.004,-.072,-1]],256);
  for(let i=0;i<tones.length;i++){
   const t=parts[i],span=parts[i+1]-t,q=tones[i],lift=(i%3)*.0016;
   const D=b+lift;
   const symbol=i===2?(r===outer?1:3):i===6?(r===outer?2:4):0;
   arc([[a+.004,-.061,.48],[a,-.069,.86],[a,-h+k,1.08],[a+k,-h,q],
    [D-k,-h,1.26],[D,-h+k,q*.94+symbol*10],[D,h-k,1.2],[D-k,h,q],
    [a+k,h,1.14],[a,h-k,.78],[a,.069,.5],[a+.004,.061,.47]],t,span);
   arc([[a,-h,.32],[b+.003,-h,.32],[b+.003,h,.32],[a,h,.32]],t,.005);
   // Shallow raised shoulders framing dark, inset strips.
   if(i%3===1||i===5){
    const start=t+.094,len=span-.183;
    arc([[D-.001,-.054,.45],[D+.003,-.047,1.19],[D+.003,-.04,.48],
     [D+.0006,-.034,-1],[D+.0006,.034,.4],[D+.003,.04,1.11],
     [D+.003,.047,.54],[D-.001,.054,.6]],start,len);
    if(i===1||i===5)arc([[D+.0014,-.025,.53],[D+.0014,.025]],start+.04,len-.08);
   }else{
    arc([[D+.0006,.053,.49],[D+.0006,.057]],t+.034,span-.068);
   }
   for(const angle of [t+.043,t+span-.044]){
    const center=[r*Math.cos(angle),r*Math.sin(angle),0];
    lathe([[.018,h-.001,.3],[.018,h+.0007,.34],[.014,h+.001,.94],[.012,h+.002,.62],[0,h+.002]],16,0,1,center);
    lathe([[.006,h+.0024,.18],[0,h+.0024]],6,0,1,center);
   }
   if(i===0||i===3){
    for(let j=0;j<3;j++)
     arc([[D+.0009,-.028,.38],[D+.0009,.028-j*.009]],t+.082+.024*j,.009);
   }
  }
 }
 band(outer);
 const first=indices.length;
 band(inner);
 const second=indices.length;
 // Chamfered plates in the plane perpendicular to the common axis.
 function plate(side,start,end,y,z,dy,dz,bevel,tone){
  function rim(x,inset){
   const a=dy-inset,b=dz-inset,c=Math.min(a,b,.018)*.76;
   return [[a,-b+c],[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c],[-a+c,-b],[a-c,-b]]
    .map(([u,v])=>[side*x,y+u,side*(z+v)]);
  }
  function face(points,shade){
   const base=verts.length/8;
   const [a,b,c]=points,u=b.map((v,i)=>v-a[i]),v=c.map((q,i)=>q-a[i]);
   const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
   const length=Math.hypot(...n);
   for(const p of points)verts.push(...p,...n.map(x=>x/length),p[2]+.2*p[0],shade);
   for(let i=2;i<points.length;i++)indices.push(base,base+i-1,base+i);
  }
  const stack=[rim(start,bevel),rim(start+bevel,0),rim(end-bevel,0),rim(end,bevel)];
  face(stack[0].slice().reverse(),tone);face(stack[3],tone);
  for(let j=0;j<3;j++)for(let i=0;i<8;i++){
   const next=(i+1)%8,a=stack[j],b=stack[j+1];
   face([a[i],a[next],b[next],b[i]],tone*(j===1?.85:1.23));
  }
 }
 for(const side of [-1,1]){
  // Central separator, cheeks and the outer four-screw service cover.
  plate(side,1.373,1.378,0,0,.156,.15,.0015,.39);
  for(const z of [-.122,.122]){
   plate(side,1.377,1.489,0,z,.151,.029,.006,.86);
   plate(side,1.378,1.479,0,Math.sign(z)*.091,.142,.003,.001,.28);
  }
  plate(side,1.479,1.511,0,0,.157,.153,.011,1.04);
  plate(side,1.510,1.516,0,0,.134,.13,.002,.31);
  plate(side,1.515,1.526,0,0,.128,.124,.004,.71);
  for(const y of [-.091,.091])for(const z of [-.087,.087]){
   const origin=[0,y,z];
   lathe([[0,1.525,.3],[.023,1.525,.32],[.023,1.527,.33],[.019,1.528,1.17],[.016,1.531,.75],[0,1.531]],24,1,side,origin);
   lathe([[.009,1.532,.1],[0,1.532]],6,1,side,origin);
  }
 }
 const third=indices.length;
 for(const side of [-1,1]){
  for(const z of [-.121,.121]){
   plate(side,1.269,1.372,0,z,.15,.029,.005,.74);
   plate(side,1.273,1.371,0,Math.sign(z)*.091,.142,.003,.001,.28);
  }
  plate(side,1.235,1.274,0,0,.151,.152,.011,.86);
  plate(side,1.227,1.236,0,0,.121,.122,.003,.55);
 }
 const guidesEnd=indices.length;
 // Coaxial mounts sit on the backs of the guides. The unit crystal turns
 // inside a radius of 1, leaving at least .022 of clearance at any angle.
 for(const side of [-1,1]){
  plate(side,1.175,1.230,0,0,.101,.099,.012,.86);
  lathe([[0,1.149,.43],[.071,1.149,1.19],[.082,1.160,.64],[.082,1.179,.43],[0,1.179]],44,1,side);
  lathe([[0,1.037,.42],[.042,1.037,.85],[.042,1.128,1.2],[.055,1.136,.52],[.055,1.149,.38],[0,1.149]],44,1,side);
  lathe([[0,1.022,.36],[.049,1.022,.95],[.059,1.03,.53],[.059,1.044,1.1],[.054,1.049,.46],[.054,1.06,.83],[.048,1.065,.52],[0,1.065]],44,1,side);
  lathe([[.0545,1.049,2.5],[.0545,1.056]],40,1,side);
 }
// A stationary nameplate follows the guide frame while the ring slides beneath.
 const hardwareEnd=indices.length,logoAngle=.82;
 lathe([[1.362,-.096,.66],[1.389,-.096,1.22],[1.400,-.084,-2],
        [1.400,.084,1.28],[1.389,.096,.76],[1.362,.096,.71],[1.362,-.096,.49]],
       84,0,1,[0,0,0],.81,logoAngle-.405);
 for(const theta of [logoAngle-.405,logoAngle+.393]){
  lathe([[1.360,-.096,.36],[1.400,-.096,.66],[1.401,.096,.46],[1.360,.096,.41]],3,0,1,[0,0,0],.012,theta);
  const base=verts.length/8;
  for(const [radius,z] of [[1.360,-.096],[1.400,-.096],[1.400,.096],[1.360,.096]]){
   const angle=theta<logoAngle?theta:theta+.012;
   verts.push(radius*Math.cos(angle),radius*Math.sin(angle),z,Math.sin(angle),-Math.cos(angle),0,z,.63);
  }
  for(const i of [0,1,2,2,3,0,2,1,0,0,3,2])indices.push(base+i);
 }
 // Bake only the glyph mask. WebGL supplies the curvature, light and engraved lip.
 const stamp=document.createElement('canvas');stamp.width=1024;stamp.height=128;
 const ink=stamp.getContext('2d');
 ink.font='bold 89px Arial';ink.textAlign='center';ink.textBaseline='middle';
 const letters='PLAY5REMOTE';
 ink.scale(1.22,1);
 for(let i=0;i<letters.length;i++){
  ink.fillStyle=i===4?'#00ff00':'#ff0000';
  ink.fillText(letters[i],(512+(i-5)*90)/1.22,67);
 }
 const texture=gl.createTexture();
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,texture);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,stamp);
 gl.generateMipmap(gl.TEXTURE_2D);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
 gl.activeTexture(gl.TEXTURE0);
 const logo=uniform('logo');
 const vb=gl.createBuffer(),ib=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
 const unit=a=>a.map(x=>x/Math.hypot(...a));
 const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
 const Z=unit([.785,-.44,.43]),X=unit(cross(Z,[0,.95,.31])),Y=cross(Z,X);
 const mix=(a,b,t)=>a.map((v,i)=>v*Math.cos(t)+b[i]*Math.sin(t));
 function draw(s,sx,sy){
  gl.useProgram(program);gl.disable(gl.BLEND);gl.cullFace(gl.BACK);
  gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
  loc.forEach((l,i)=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,i===2?2:3,gl.FLOAT,false,32,i*12)});
  gl.uniform2f(zoom,sx,sy);gl.uniform1i(logo,1);
  gl.uniform3fv(light,s.voice.slice(1).match(/../g).map(v=>parseInt(v,16)/255*(.8+.18*s.charge)));
  const rad=Math.PI/180,t=s.orbit*rad,h=s.hinge*rad;
  const x=mix(X,Y,t),y=cross(Z,x);
  function pose(a,b,c){
   const matrix=[];
   for(const [i,j,k] of [a,b,c]){
    const u=(s.yaw+spin)*rad,v=s.pitch*rad;
    const z=k*Math.cos(u)-i*Math.sin(u);
    matrix.push(i*Math.cos(u)+k*Math.sin(u),j*Math.cos(v)-z*Math.sin(v),j*Math.sin(v)+z*Math.cos(v));
   }
   gl.uniformMatrix3fv(frame,false,matrix);
   if(a===x)gl.uniform3fv(guideAxis,matrix.slice(0,3));
  }
  const diagonal=mix(y,Z,s.tiltA*rad),diagonalAxis=cross(x,diagonal),tilted=mix(y,Z,s.tiltB*rad),axis=cross(x,tilted);
  function render(a,b,c,rotation,from,to){
   const along=mix(a,b,rotation);
   pose(along,cross(c,along),c);
   gl.drawElements(gl.TRIANGLES,to-from,gl.UNSIGNED_SHORT,2*from);
  }
  pose(x,y,Z);
  render(x,diagonal,diagonalAxis,s.slideA,0,first);
  render(x,tilted,axis,s.slideB,first,second);
  render(x,diagonal,diagonalAxis,0,second,third);
  render(x,tilted,axis,0,third,s.supports?hardwareEnd:guidesEnd);
  // Choose the radial direction whose horizontal screen coordinate is zero.
  // Constrain the arc to keep its ends clear of both guide housings.
  const yaw=s.yaw*rad,pitch=s.pitch*rad;
  const screenX=([i,j,k])=>i*Math.cos(yaw)+k*Math.sin(yaw);
  const depth=([i,j,k])=>j*Math.sin(pitch)+(k*Math.cos(yaw)-i*Math.sin(yaw))*Math.cos(pitch);
  let a=Math.atan2(-screenX(x),screenX(tilted));
  if(depth(mix(x,tilted,a))<0)a+=Math.PI;
  a=(a/rad+360)%360;
  s.frontSide=a>=180?180:0;
  s.frontAngle=Math.max(32,Math.min(148,a%180));
  const angle=s.plaque??s.frontAngle,side=s.plaqueSide??s.frontSide;
  render(x,tilted,axis,(angle+side)*rad-logoAngle,hardwareEnd,indices.length);
  gl.enable(gl.BLEND);
 }
 return {draw,destroy(){gl.deleteTexture(texture);gl.deleteBuffer(vb);gl.deleteBuffer(ib);gl.deleteProgram(program)}};
}
const GeometryBody=(()=>{
 // Cada malla sale de una regla matemática: el HTML no guarda tablas de vértices.
 // Presupuesto: 12 floats (48 B) por vértice, 3 vértices por triángulo de abanico, 2 pasadas (caras traseras y delanteras).
 const MAX_FAN=1000; // tope por malla: <=153 000 B incluyendo RGB de búfer y <=2 000 triángulos por cuadro
 const meshes={
  tri:[['20 · icosaedro',20],['60 · geodésico T=3',60],['80 · geodésico T=4',80],['140 · geodésico T=7',140],['180 · geodésico T=9',180],['240 · geodésico T=12',240],['320 · geodésico T=16',320]],
  quad:[['6 · cubo',6],['12 · rombos',12],['24 · cubo esférico 2×2',24],['54 · cubo esférico 3×3',54],['96 · cubo esférico 4×4',96],['150 · cubo esférico 5×5',150]],
  pent:[['12 · dodecaedro',12]],
  hex:[['32 · Balón (20 hex. + 12 pent.)',32],['42 · 30 hexágonos + 12 pentágonos',42],['92 · 80 hexágonos + 12 pentágonos',92],['162 · 150 hexágonos + 12 pentágonos',162]]
 };
 const defaultDetail={tri:80,quad:6,pent:12,hex:32};
 const lattice={20:[1,0],60:[1,1],80:[2,0],140:[2,1],180:[3,0],240:[2,2],320:[4,0]}; // (h,k) de Goldberg-Coxeter, caras = 20·T
 const hexLattice={42:[2,0],92:[3,0],162:[4,0]};
 const cubeGrid={24:2,54:3,96:4,150:5};
 const names={3:'triángulos',4:'cuadriláteros',5:'pentágonos',6:'hexágonos'};
 const range=(key,label,value,min,max,step,unit='')=>({key,label,value,min,max,step,unit,type:'range'});
 const controls=[
  {key:'shape',label:'Polígono',type:'select',value:'tri',options:[['Triángulos','tri'],['Cuadriláteros','quad'],['Pentágonos','pent'],['Hexágonos · cierre pentagonal','hex']]},
  {key:'detail',label:'Caras',type:'select',value:80,dependsOn:'shape',optionsByValue:meshes},
  {key:'pattern',label:'Color de caras',type:'select',value:'solid',options:[['Uniforme','solid'],['Degradado','gradient'],['Paleta aleatoria','random'],['Alternado','alternate'],['Por polígono','polygon']]},
  {key:'base',label:'Color base',type:'color',value:'#287ac7'},
  {key:'second',label:'Segundo color',type:'color',value:'#bb5aff',patterns:['gradient','random','alternate']},
  {key:'third',label:'Tercer color',type:'color',value:'#ffad54',patterns:['random']},
  {key:'pentColor',label:'Pentágonos',type:'color',value:'#10131f',patterns:['polygon']},
  {key:'hexColor',label:'Hexágonos',type:'color',value:'#f8faff',patterns:['polygon']},
  {key:'vertexColor',label:'Color de vértices',type:'color',value:'#a7f6ff'},
  range('round','Suavizado de aristas',18,0,100,1,'%'),
  range('width','Grosor de aristas',1,0,4,.1,' px'),
  {key:'edge',type:'color',label:'Color de aristas',value:'#60eaff'},
  range('light','Luz de vértices',85,0,150,1,'%'),
  range('alpha','Opacidad de caras',62,0,100,1,'%'),
  ...['X','Y','Z'].map(a=>range(a,'Rotación '+a,({X:12,Y:20,Z:0})[a],-180,180,1,'°')),
  range('speed','Giro automático',9,-45,45,1,'°/s')
 ];
 const add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,k)=>a.map(x=>x*k),sub=(a,b)=>add(a,mul(b,-1));
 const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),len=a=>Math.hypot(...a),unit=a=>mul(a,1/len(a));
 const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
 // Ordena una cara en sentido antihorario visto desde fuera (n = normal exterior).
 function order(p,f,n){
  const x=unit(sub(p[f[0]],mul(n,dot(n,p[f[0]])))),y=cross(n,x);
  const angle=i=>Math.atan2(dot(p[i],y),dot(p[i],x));
  return f.sort((i,j)=>angle(i)-angle(j));
 }
 // Casco convexo por fuerza bruta: solo para semillas de <=14 puntos (cubo, rombos, icosaedro).
 function hull(p){
  const faces=new Map();
  for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++)for(let k=j+1;k<p.length;k++){
   let n=cross(sub(p[j],p[i]),sub(p[k],p[i]));
   if(len(n)<1e-6)continue;
   n=unit(n);if(dot(n,p[i])<0)n=mul(n,-1);
   const ds=p.map(q=>dot(n,sub(q,p[i])));
   if(ds.some(d=>d>1e-6))continue;
   const f=ds.flatMap((d,l)=>Math.abs(d)<1e-6?[l]:[]);
   faces.set(f.join(),order(p,f,n));
  }
  return [...faces.values()];
 }
 // Casco incremental para puntos en posición convexa estricta (esfera). Devuelve triángulos orientados hacia fuera.
 function sphereHull(p){
  const nrm=([a,b,c])=>cross(sub(p[b],p[a]),sub(p[c],p[a]));
  const seen=(f,q)=>dot(nrm(f),sub(p[q],p[f[0]]))>1e-9;
  let i2=2;while(len(cross(sub(p[1],p[0]),sub(p[i2],p[0])))<1e-6)i2++;
  let i3=3;while(Math.abs(dot(nrm([0,1,i2]),sub(p[i3],p[0])))<1e-6)i3++;
  const base=[0,1,i2,i3];
  let faces=[[0,1,i2,i3],[0,1,i3,i2],[0,i2,i3,1],[1,i2,i3,0]].map(([a,b,c,d])=>dot(nrm([a,b,c]),sub(p[d],p[a]))>0?[a,c,b]:[a,b,c]);
  p.forEach((_,q)=>{
   if(base.includes(q))return;
   const vis=faces.filter(f=>seen(f,q)),edges=new Set();
   for(const [a,b,c] of vis)edges.add(a+'>'+b).add(b+'>'+c).add(c+'>'+a);
   faces=faces.filter(f=>!vis.includes(f));
   for(const e of edges){const [a,b]=e.split('>').map(Number);if(!edges.has(b+'>'+a))faces.push([a,b,q])}
  });
  return faces;
 }
 const icoVerts=()=>{
  const phi=(1+Math.sqrt(5))/2,p=[];
  for(const a of [-1,1])for(const b of [-1,1])for(let i=0;i<3;i++)p.push([0,a,b*phi].slice(i).concat([0,a,b*phi].slice(0,i)));
  return p.map(unit);
 };
 // Geodésica de clase I/II/III {5+,1}(h,k): 20·T triángulos y 10·T+2 vértices, T=h²+hk+k².
 function geodesic(h,k){
  const ico=icoVerts(),tris=sphereHull(ico),s3=Math.sqrt(3),T=h*h+h*k+k*k;
  const B=[h+k/2,k*s3/2],C=[B[0]/2-B[1]*s3/2,B[0]*s3/2+B[1]/2],d=B[0]*C[1]-B[1]*C[0];
  const p=[],ids=new Map(),id=v=>{
   v=unit(v);const key=v.map(x=>Math.round(x*1e5)).join();
   if(!ids.has(key))ids.set(key,p.push(v)-1);return ids.get(key);
  };
  for(const [ia,ib,ic] of tris)for(let i=-2*T;i<=2*T;i++)for(let j=-2*T;j<=2*T;j++){
   const x=i+j/2,y=j*s3/2,b=(x*C[1]-y*C[0])/d,c=(B[0]*y-B[1]*x)/d,a=1-b-c;
   if(a<-1e-9||b<-1e-9||c<-1e-9)continue;
   id(add(add(mul(ico[ia],a),mul(ico[ib],b)),mul(ico[ic],c)));
  }
  return {p,f:sphereHull(p)};
 }
 // Dual polar: cada vértice del triángulo-malla pasa a ser una cara plana (12 pentágonos + resto hexágonos).
 function dual({p,f}){
  const rings=p.map(()=>[]);
  const q=f.map(([a,b,c],i)=>{
   for(const v of [a,b,c])rings[v].push(i);
   const n=cross(sub(p[b],p[a]),sub(p[c],p[a]));
   return mul(n,1/dot(n,p[a]));
  });
  return {p:q,f:rings.map((ring,i)=>order(q,ring,p[i]))};
 }
 // Icosaedro truncado regular (balón clásico): cortes a 1/3 de cada arista.
 function truncated(){
  const v=icoVerts(),tris=sphereHull(v),p=[],ids=new Map();
  const pt=(i,j)=>{const k=i+','+j;if(!ids.has(k))ids.set(k,p.push(mul(add(mul(v[i],2),v[j]),1/3))-1);return ids.get(k)};
  const f=tris.map(([a,b,c])=>[pt(a,b),pt(b,a),pt(b,c),pt(c,b),pt(c,a),pt(a,c)]);
  v.forEach((_,i)=>{
   const near=new Set(tris.flatMap(t=>t.includes(i)?t:[]));near.delete(i);
   f.push(order(p,[...near].map(j=>pt(i,j)),v[i]));
  });
  return {p,f};
 }
 // Cubo subdividido n×n por cara, proyectado a esfera con reparto tan() para igualar áreas.
 function cubeSphere(n){
  const p=[],f=[],ids=new Map();
  const id=v=>{v=unit(v);const key=v.map(x=>Math.round(x*1e5)).join();if(!ids.has(key))ids.set(key,p.push(v)-1);return ids.get(key)};
  const t=i=>Math.tan((2*i/n-1)*Math.PI/4);
  for(let axis=0;axis<3;axis++)for(const sg of [-1,1]){
   const N=[0,0,0],U=[0,0,0];N[axis]=sg;U[(axis+1)%3]=1;const V=cross(N,U);
   const at=(i,j)=>id(add(N,add(mul(U,t(i)),mul(V,t(j)))));
   for(let i=0;i<n;i++)for(let j=0;j<n;j++)f.push([at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)]);
  }
  return {p,f};
 }
 const newell=(p,face)=>face.reduce((s,i,l)=>add(s,cross(p[i],p[face[(l+1)%face.length]])),[0,0,0]);
 const centroid=(p,face)=>mul(face.map(i=>p[i]).reduce(add),1/face.length);
 function mesh(shape,detail){
  let base;
  if(shape==='quad'){
   if(detail===6)base={p:[...Array(8).keys()].map(i=>[i&1?1:-1,i&2?1:-1,i&4?1:-1]),f:null};
   else if(detail===12){
    const p=[...Array(8).keys()].map(i=>[i&1?1:-1,i&2?1:-1,i&4?1:-1]);
    for(const s of [-2,2])p.push([s,0,0],[0,s,0],[0,0,s]);
    base={p,f:null};
   }else if(cubeGrid[detail])base=cubeSphere(cubeGrid[detail]);
  }else if(shape==='tri'&&lattice[detail])base=geodesic(...lattice[detail]);
  else if(shape==='pent'&&detail===12)base=dual(geodesic(1,0));
  else if(shape==='hex'&&detail===32)base=truncated();
  else if(shape==='hex'&&hexLattice[detail])base=dual(geodesic(...hexLattice[detail]));
  if(!base)throw Error('Malla no válida: '+shape+' '+detail);
  let {p,f}=base;
  if(!f)f=hull(p);
  const radius=Math.max(...p.map(len));p=p.map(v=>mul(v,1/radius));
  f=f.map(face=>dot(newell(p,face),centroid(p,face))<0?[...face].reverse():face); // normal siempre exterior
  const fan=f.reduce((s,face)=>s+face.length,0);
  if(f.length!==detail||fan>MAX_FAN)throw Error('Densidad fuera de límite: '+f.length+' caras, '+fan+' triángulos de abanico');
  const data=[];
  for(const face of f){
   const center=centroid(p,face),normal=unit(newell(p,face));
   for(let i=0;i<face.length;i++){
    const a=p[face[i]],b=p[face[(i+1)%face.length]];
    for(const q of [center,a,b])data.push(...q,...normal,...a,...b);
   }
  }
  const sizes={};for(const face of f)sizes[face.length]=(sizes[face.length]||0)+1;
  const buffer=new Float32Array(data);
  const stats={faces:f.length,sizes,fan,bytes:buffer.byteLength+fan*9,submitted:2*fan,
   text:Object.entries(sizes).map(([n,c])=>c+' '+names[n]).join(' + ')};
  return {p,f,data:buffer,stats};
 }
 // Comprobación: caras, cierre (cada arista dirigida aparece una vez y su inversa otra), Euler, normales exteriores y planitud.
 function validate(m){
  const dir=new Map();let closed=true;
  for(const face of m.f)face.forEach((a,i)=>{const k=a+'>'+face[(i+1)%face.length];dir.set(k,(dir.get(k)||0)+1)});
  for(const [k,c] of dir){const [a,b]=k.split('>');if(c!==1||dir.get(b+'>'+a)!==1)closed=false}
  const V=new Set(m.f.flat()).size,E=dir.size/2,euler=V-E+m.f.length;
  let minOut=1,flat=0,volume=0;
  for(const face of m.f){
   const n=unit(newell(m.p,face)),c=centroid(m.p,face);
   minOut=Math.min(minOut,dot(n,unit(c)));
   for(const i of face)flat=Math.max(flat,Math.abs(dot(n,sub(m.p[i],c))));
   for(let i=1;i<face.length-1;i++)volume+=dot(m.p[face[0]],cross(m.p[face[i]],m.p[face[i+1]]))/6;
  }
  return {faces:m.f.length,V,E,euler,closed,minOut,volume,flat,sizes:m.stats.sizes,fan:m.stats.fan,bytes:m.stats.bytes,submitted:m.stats.submitted};
 }
const rgb=hex=>hex.slice(1).match(/../g).map(x=>parseInt(x,16));
function colors(m,s,key){
 const bytes=new Uint8Array(m.stats.fan*9),custom=s.paint?.[key]||{};
 const palette=[s.base,s.second,s.third].map(rgb);
 let cursor=0;
 m.f.forEach((face,i)=>{
  let color=palette[0];
  if(custom[i])color=rgb(custom[i]);
  else if(s.pattern==='polygon'&&s.shape==='hex')color=rgb(face.length===5?s.pentColor:s.hexColor);
  else if(s.pattern==='gradient'){
   const t=(1-centroid(m.p,face)[1])*.5;
   color=color.map((v,j)=>Math.round(v+(palette[1][j]-v)*t));
  }else if(s.pattern==='alternate')color=palette[i%2];
  else if(s.pattern==='random'){
   const h=Math.sin((i+1)*12.9898+(s.seed||0)*78.233)*43758.5453;
   color=palette[Math.floor((h-Math.floor(h))*3)];
  }
  for(let j=0;j<face.length*3;j++){bytes.set(color,cursor);cursor+=3}
 });
 return bytes;
}
// Mirror the vertex shader and test the actual triangle fans, including nonplanar quads.
function hit(m,angles,x,y){
 const [Y,X,Z]=[angles[1],angles[0],angles[2]].map(a=>[Math.cos(a),Math.sin(a)]);
 const data=m.data;
 function project(i){
  const a=data[i],b=data[i+1],c=data[i+2];
  const u=a*Y[0]-c*Y[1],v=a*Y[1]+c*Y[0];
  const r=b*X[0]-v*X[1],z=b*X[1]+v*X[0],w=1-.19*z;
  return [(u*Z[0]-r*Z[1])/w,(u*Z[1]+r*Z[0])/w,z/w];
 }
 let best=-Infinity,id=-1,k=0;
 for(let i=0;i<m.f.length;i++)for(let j=0;j<m.f[i].length;j++,k+=36){
  const a=project(k),b=project(k+12),c=project(k+24);
  const u=b[0]-a[0],v=b[1]-a[1],r=c[0]-a[0],t=c[1]-a[1],det=u*t-v*r;
  if(det<1e-9)continue;
  const B=((x-a[0])*t-(y-a[1])*r)/det,C=(u*(y-a[1])-v*(x-a[0]))/det,A=1-B-C;
  if(Math.min(A,B,C)<-1e-6)continue;
  const depth=A*a[2]+B*b[2]+C*c[2];
  if(depth>best){best=depth;id=i}
 }
 return id;
}
const vertex=`
attribute vec3 faceRGB;
attribute vec3 pos,norm,start,endPt;
uniform vec3 angles;
uniform vec2 scale;
varying vec3 v,n,a,b,tint;
mat2 rot(float t){float c=cos(t),s=sin(t);return mat2(c,s,-s,c);}
vec3 spin(vec3 p){
 p.xz=rot(angles.y)*p.xz;p.yz=rot(angles.x)*p.yz;p.xy=rot(angles.z)*p.xy;return p;
}
void main(){
 tint=pow(faceRGB,vec3(1.8));v=spin(pos);n=spin(norm);a=spin(start);b=spin(endPt);
 float w=1.-.19*v.z;
 gl_Position=vec4(v.xy*scale,-v.z*.31,w);
}`;
const fragment=`
precision highp float;
varying vec3 v,n,a,b,tint;
uniform vec3 edge,vertexTint;
uniform float opacity,roundness,px,width,power;
float gauss(float x){return exp(-x*x);}

uniform float clock,charge;
uniform vec3 energy,bolt,shine;
float hash(vec3 p) {
  p = fract(p * .1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(
    mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1)),f.x),f.y),f.z);
}
float fbm(vec3 p) { return .64*noise(p)+.25*noise(p*2.07)+.11*noise(p*4.13); }

// Integrate wisps along a refracted ray, entering at the actual front facet.
vec3 interior(vec3 eye,vec3 normal){
 vec3 dir=refract(-eye,normal,.84);
 float span=max(0.,-2.*dot(v,dir));
 float t=clock;
 float mist=0.,threads=0.;
 for(int i=0;i<16;i++){
  vec3 p=v+dir*span*((float(i)+.5)/16.);
  float fall=max(0.,1.-dot(p,p)*1.13);
  vec3 q=p*2.3+vec3(.22*t,-.26*t,.14*t);
  float f=noise(q)+.28*noise(q*2.36+vec3(t*.26));
  mist+=fall*f;
  threads+=fall*gauss((f-.61)*22.);
 }
 // The electrical branches cross the ray at different depths.
 vec3 arcDir=normalize(mix(-eye,dir,.23));
 float arcs=0.,hot=0.;
 for(int i=0;i<3;i++){
  float k=float(i);
  float x=v.x+arcDir.x*span*.5;
  float z=.33*sin(3.*x+t*1.4+2.1*k);
  float s=(z-v.z)/min(-.01,arcDir.z);
  vec3 p=v+s*arcDir;
  x=p.x;
  float phase=x*8.6-2.65*t+k*.59;
  float y=.235*sin(phase)+.094*sin(1.51*phase+t*2.+k)+.065*sin(x*4.+t);
  y+=.048*(noise(vec3(x*18.,t*4.,k))-.5)+.013*sin(87.*x+t*9.+k);
  float delta=abs(p.y-y);
  float weight=(i==0?1.:.26)*smoothstep(0.,.16,min(s,span-s))*(1.-smoothstep(.67,.94,length(p)));
  arcs+=weight*(gauss(delta/.052)*.83+gauss(delta/.18)*.45);
  hot+=weight*gauss(delta/(i==0?.014:.007));
 }
 float glow=charge*(.91+.09*sin(12.*clock));
 float spark=gauss(length(v.xy)/.12);
 vec3 fog=energy*(mist*.016+threads*.115+spark*.46);
 return fog+glow*(bolt*arcs+mix(bolt,vec3(1.),.66)*hot*1.65);
}
void main(){
 bool front=gl_FrontFacing;
 vec3 eye=normalize(vec3(0.,0.,5.263)-v);
 vec3 ab=b-a;
 float d=length(v-a-ab*clamp(dot(v-a,ab)/dot(ab,ab),0.,1.));
 float endDist=min(length(v-a),length(v-b));
 vec3 normal=normalize(mix(n,normalize(v),roundness*(.24+.76*gauss(d/.075))));
 vec3 r=reflect(-eye,normal);
 float fres=pow(1.-abs(clamp(dot(eye,normal),-1.,1.)),2.);
 float beam=gauss((r.y+.45*r.x-.52)*8.)*smoothstep(.1,.85,-r.x);
 float side=gauss((r.x-.78)*12.)*smoothstep(-.7,.6,r.y);
 float spec=pow(max(0.,dot(r,normalize(vec3(-.58,.74,.36)))),18.);
 float windowLight=smoothstep(.76,.94,dot(r,normalize(vec3(-.48,.78,.48))));
 float panel=smoothstep(.89,.98,dot(r,normalize(vec3(.83,.3,-.32))));
 float shade=.5+.5*sin(12.*r.x+6.*r.y+2.*r.z);
 vec3 col=tint*(.36+.84*fres+.25*shade)+vec3(.006);
 col+=shine*(beam*.65+side*.46+spec*.92);
 col+=shine*(1.48*windowLight+.85*panel);
 col+=tint*.58*pow(shade,3.);
 col+=mix(tint,vec3(.23,.11,.37),.24)*.55*gauss((r.y+.63)*6.);
 // Preserve bright face detail while keeping the edges emissive.
 col=col/(1.+.64*col);
 float line=width>0.?1.-smoothstep(max(0.,width*.5-.55),width*.5+.7,d/px):0.;
 float glow=gauss(d/.026)*.21*min(width,1.);
 float star=power*(gauss(endDist/.016)*2.2+gauss(endDist/.066)*.49);
 vec3 net=edge*(line*.79+glow)+vertexTint*star*1.45;
 float alpha=opacity*(1.-.45*(1.-opacity)*(1.-fres));
 vec3 source=col*opacity+net;
 if(!front) source+=net*1.5;
 if(front){
  vec3 inside=interior(eye,normal);
  source+=inside*(1.-.65*fres)+energy*(.54*fres+.02);
  source+=shine*(windowLight*.59+panel*.53+beam*.38);
  source=1.-exp(-source*1.32);
  source=pow(source,vec3(1.16,1.22,1.03));
  alpha=max(.86,max(source.r,max(source.g,source.b)));
 }
 if(!front){source*=vec3(.64,.68,.75);alpha*=.65;}
 gl_FragColor=vec4(source,min(1.,max(alpha,max(source.r,max(source.g,source.b)))));
}`;
function create(canvas){
 const gl=context=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});
 if(!gl)throw Error('Activa WebGL en tu navegador.');
 const program=gl.createProgram();
 for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(program,s);gl.deleteShader(s);
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const gimbal=createGimbal(gl);
 const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
 const attrs=['pos','norm','start','endPt'].map(k=>gl.getAttribLocation(program,k));
 const paintBuf=gl.createBuffer(),attr=gl.getAttribLocation(program,'faceRGB');
 function bindCrystal(){
 gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buf);
 attrs.forEach((loc,i)=>{gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc,3,gl.FLOAT,false,48,i*12);
 });
 gl.bindBuffer(gl.ARRAY_BUFFER,paintBuf);gl.enableVertexAttribArray(attr);
 gl.vertexAttribPointer(attr,3,gl.UNSIGNED_BYTE,true,0,0);
 }
 const u=Object.fromEntries('clock charge energy bolt shine angles scale vertexTint edge opacity roundness px width power'.split(' ').map(k=>[k,gl.getUniformLocation(program,k)]));
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.enable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);
 let key,count,stats,m,angles,dia,signature;
 function pick(clientX,clientY){
  const rect=canvas.getBoundingClientRect();
  return hit(m,angles,((clientX-rect.left)*2/rect.width-1)*canvas.width/dia,
   (1-(clientY-rect.top)*2/rect.height)*canvas.height/dia);
 }
 function draw(s,offset=0){
  if(key!==s.shape+':'+s.detail){
   m=mesh(s.shape,s.detail);const data=m.data;
   gl.bindBuffer(gl.ARRAY_BUFFER,buf);
   count=data.length/12;stats=m.stats;key=s.shape+':'+s.detail;
   gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
  }
  const sig=[key,s.pattern,s.base,s.second,s.third,s.pentColor,s.hexColor,s.seed,s.revision].join('/');
  if(sig!==signature){
   gl.bindBuffer(gl.ARRAY_BUFFER,paintBuf);gl.bufferData(gl.ARRAY_BUFFER,colors(m,s,key),gl.DYNAMIC_DRAW);signature=sig;
  }
  const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(2,devicePixelRatio,Math.sqrt(820000/Math.max(1,w*h)));
  const W=Math.max(1,Math.round(w*dpr)),H=Math.max(1,Math.round(h*dpr));
  if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
  gl.viewport(0,0,W,H);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const diameter=dia=(s.rings ? .548 : .615)*Math.min(W,H);
  if(s.rings)gimbal.draw(s,diameter/W,diameter/H);
  gl.depthMask(false);bindCrystal();
  gl.uniform2f(u.scale,diameter/W,diameter/H);
  gl.uniform3fv(u.angles,angles=[s.X,s.Y+offset,s.Z].map(x=>x*Math.PI/180));
  gl.uniform3fv(u.vertexTint,rgb(s.vertexColor).map(x=>(x/255)**1.8));
  gl.uniform3fv(u.edge,s.edge.slice(1).match(/../g).map(x=>(parseInt(x,16)/255)**1.8));
  gl.uniform1f(u.px,2*dpr/diameter);gl.uniform1f(u.width,s.width);
  gl.uniform1f(u.power,s.light/100);gl.uniform1f(u.opacity,s.alpha/100);
  gl.uniform1f(u.clock,s.time);
  gl.uniform1f(u.charge,s.charge);
  gl.uniform3fv(u.bolt,rgb(s.bolt).map(x=>(x/255)**1.65));
  gl.uniform3fv(u.shine,rgb(s.shine).map(x=>x/255));
  gl.uniform3fv(u.energy,rgb(s.energy).map(x=>(x/255)**1.65));
  gl.uniform1f(u.roundness,s.round/100);
  for(const face of [gl.FRONT,gl.BACK]){gl.cullFace(face);gl.drawArrays(gl.TRIANGLES,0,count)}
  return stats;
 }
 // Project the existing 2D effects through the middle of the assembly.
 // Only opaque hardware writes depth, so the front band masks voice and shield.
 const overlay=gl.createProgram();
 for(const [kind,src] of [
  [gl.VERTEX_SHADER,'attribute vec2 p;varying vec2 uv;void main(){uv=p*vec2(.5,-.5)+.5;gl_Position=vec4(p,0.,1.);}'],
  [gl.FRAGMENT_SHADER,'precision mediump float;varying vec2 uv;uniform sampler2D fx;void main(){gl_FragColor=texture2D(fx,uv);}']
 ]){
  const sh=gl.createShader(kind);gl.shaderSource(sh,src);gl.compileShader(sh);
  gl.attachShader(overlay,sh);gl.deleteShader(sh);
 }
 gl.linkProgram(overlay);
 if(!gl.getProgramParameter(overlay,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(overlay));
 const quad=gl.createBuffer(),tex=gl.createTexture(),xy=gl.getAttribLocation(overlay,'p');
 gl.bindBuffer(gl.ARRAY_BUFFER,quad);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
 function effects(layer){
  gl.useProgram(overlay);gl.bindBuffer(gl.ARRAY_BUFFER,quad);
  gl.enableVertexAttribArray(xy);gl.vertexAttribPointer(xy,2,gl.FLOAT,false,0,0);
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,layer);
  gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_COLOR);
  gl.drawArrays(gl.TRIANGLES,0,3);
  gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 }
 return {draw,pick,effects,destroy(){gl.deleteBuffer(quad);gl.deleteTexture(tex);gl.deleteProgram(overlay);gimbal.destroy();gl.deleteBuffer(paintBuf);gl.deleteProgram(program);gl.deleteBuffer(buf)}};
}
return {controls,defaultDetail,mesh,validate,create};
})();
const state={...Object.fromEntries(GeometryBody.controls.map(c=>[c.key,c.value])),seed:0,paint:{},revision:0,
 alpha:68,width:1.05,light:90,X:8,Y:13,Z:0,time:0,round:26};

function applyPalette(next){
 mode=next;
 const palette=palettes[mode];
 Object.assign(state,palette);
 canvas.style.background=`radial-gradient(closest-side,${palette.energy}55,${palette.energy}20 52%,transparent 66%)`;
 schedule();
}
applyPalette(mode);
let slideA=0,slideB=0;
// Keep the temporary processing pose out of saved camera and plaque settings.
let spin=0,spinSpeed=0;
function advanceRings(dt){
 if(drag||!rig.rings)return;
 slideA+=dt*rig.speedA*.006;
 slideB+=dt*rig.speedB*.006;
 if(act===2){
  spinSpeed+=(80-spinSpeed)*(1-Math.exp(-7*dt));
  spin=(spin+spinSpeed*dt+540)%360-180;
 }else if(spin||spinSpeed){
  // Critically damped return to the closest equivalent view.
  const decay=Math.exp(-8*dt),v=spinSpeed+8*spin;
  spin=(spin+v*dt)*decay;
  spinSpeed=(spinSpeed-8*v*dt)*decay;
  if(Math.abs(spin)<.015&&Math.abs(spinSpeed)<.15)spin=spinSpeed=0;
 }
}
const shell=GeometryBody.mesh("hex",92);
function shield(t){
 const a=t*.18,c=Math.cos(a),s=Math.sin(a);
 const points=shell.p.map(([x,y,z])=>{
  const depth=z*c-x*s;
  return [(x*c+z*s)*.419/(1-.12*depth),y*.419/(1-.12*depth),depth];
 });
 ctx.strokeStyle=state.edge;ctx.lineWidth=.0022;ctx.shadowColor=state.edge;
 ctx.shadowBlur=wave.width<400?0:wave.width*.009;
 for(const face of shell.f){
  const front=face.reduce((sum,i)=>sum+points[i][2],0)>0;
  ctx.globalAlpha=front?.41:.075;
  ctx.beginPath();for(const i of face)ctx.lineTo(points[i][0],points[i][1]);
  ctx.closePath();ctx.stroke();
 }
 ctx.globalAlpha=1;ctx.shadowBlur=0;
}
function waves(t,live,volume){
 // Fade to zero just inside the outer hoop without rescaling the audio bins.
 const reach=rig.rings ? .35:.5;
 const grad=ctx.createLinearGradient(-reach,0,reach,0);
 const right=mode===3?state.accent:state.voice;
 const fade=rig.rings ? .22:.13;
 for(const [x,color] of [[0,state.voice+'00'],[fade*.35,state.voice+'36'],[fade,state.voice],
  [.5,right],[1-fade,right],[1-fade*.35,right+'36'],[1,right+'00']])grad.addColorStop(x,color);
 ctx.strokeStyle=grad;ctx.lineCap='round';
 const bars=mode===0||mode===2;
 const amplitude=act===1?.45:1;
 for(let j=0;j<(bars?1:4);j++){
  ctx.beginPath();
  const count=bars?132:430;
  for(let i=0;i<=count;i++){
   const x=i/count-.5,d=Math.abs(x);
   const beat=.5-.5*Math.cos(32*d+.8*Math.sin(t*3));
   const signal=live?(bins[1+Math.floor(d*148)]||0)/255:(.22+.78*beat)*(.7+.3*Math.sin(171*d+t*8));
   const taper=rig.rings?Math.max(0,1-(d/reach)**4):1;
   const h=amplitude*(.003+.092*signal*(.28+.72*beat))*(1-4*x*x)*taper;
   if(bars){ctx.moveTo(x,-h);ctx.lineTo(x,h)}
   else{
    const y=h*Math.sin(42*x-t*4+j*.52)*(1-j*.14);
    ctx.lineTo(x,y+(mode===3?.023*Math.sin(73*x+t*5+j)*volume*taper:0));
   }
  }
  ctx.globalAlpha=j?.34:.28;ctx.lineWidth=.012;ctx.stroke();
  ctx.globalAlpha=j?.44:1;ctx.lineWidth=bars?.0035:.003;ctx.stroke();
 }
 ctx.globalAlpha=1;
}
function draw(){
 const t=state.time,live=!!analyser;
 let volume=.52+.26*Math.sin(t*5)+.19*Math.sin(t*13);
 if(live){
  if(!bins || bins.length!==analyser.frequencyBinCount) bins=new Uint8Array(analyser.frequencyBinCount);
  analyser.getByteFrequencyData(bins);volume=0;
  for(let i=1;i<=64;i++)volume+=bins[i]/(64*185);
  volume=Math.min(1,volume);
 }
 const strength=[.15+.09*Math.sin(t*2),.32+volume*.32,.58+.34*Math.sin(t*6),.34+volume*.8][act];
 state.charge=state.level/100*strength*(mode===3?1.35:.48)+burst*2;
 state.light=84+strength*28+burst*60;
 Object.assign(state,rig);
 state.slideA=slideA;state.slideB=slideB;
 engine.draw(state);

 if(act===0 && mode!==2)return;
 const w=Math.min(canvas.width,720);
 if(wave.width!==w)wave.width=wave.height=w;
 ctx.setTransform(w,0,0,w,w/2,w/2);ctx.clearRect(-.5,-.5,1,1);
 if(mode===2){ctx.save();if(rig.rings)ctx.scale(.8,.8);shield(t);ctx.restore()}
 if(act===1||act===3)waves(t,live,volume);
 if(act===2){
  ctx.strokeStyle=state.voice;ctx.lineWidth=.004;
  for(let i=0;i<3;i++){
   const a=t*2+i*2*Math.PI/3;
   ctx.beginPath();ctx.arc(0,0,rig.rings ? .275 : .345,a,a+1.12);ctx.stroke();
  }
 }
 if(act!==0||mode===2)engine.effects(wave);

}

function schedule(){
 if (!visible || document.hidden || signal.aborted) {
  cancelAnimationFrame(frame);
  frame=last=0;
 } else if (!frame) frame=requestAnimationFrame(tick);
}
function tick(now){
 frame=0;
 if (!visible || document.hidden || signal.aborted) return;
 if (!engine) {
  try { engine=GeometryBody.create(canvas); }
  catch { fallback(); return; }
 }
 if(reduced.matches) {last=0; draw(); return}
 if(last && now-last < (act===0?31:15)){schedule();return}
 const dt=last?Math.min(.085,(now-last)/1000):0;last=now;
 state.time+=dt;advanceRings(dt);if(!drag)state.Y+=dt*(act===2?29:8);
 burst=Math.max(0,burst-dt*1.4);
 draw();schedule();
}
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]};
canvas.onpointermove=e=>{
 if(!drag)return;
 const dx=(e.clientX-drag[0])*.42,dy=(e.clientY-drag[1])*.42;
 state.Y+=dx;state.X+=dy;rig.yaw+=dx;rig.pitch+=dy;
 drag=[e.clientX,e.clientY];schedule()
};
canvas.onlostpointercapture=()=>drag=null;

const intersection=new IntersectionObserver(entries=>{
 visible=entries.at(-1).isIntersecting;
 schedule();
});
const resize=new ResizeObserver(schedule);
function dispose(){
 if(signal.aborted) return;
 events.abort();
 intersection.disconnect();
 resize.disconnect();
 schedule();
 analyser=bins=drag=null;
 canvas.oncontextmenu=canvas.onpointerdown=canvas.onpointermove=canvas.onlostpointercapture=null;
 engine?.destroy();
 engine=null;
 context?.getExtension('WEBGL_lose_context')?.loseContext();
 context=null;
 root.replaceChildren();
}
function fallback(){
 dispose();
 root.textContent='Orbe Play5Remote';
}
canvas.addEventListener('webglcontextlost',fallback,{signal});
document.addEventListener('visibilitychange',schedule,{signal});
window.addEventListener('resize',schedule,{signal});
reduced.addEventListener('change',schedule,{signal});
intersection.observe(canvas);
resize.observe(canvas);
return {
 dispose,
 applyPalette,
 update(next,input){ act=next; analyser=input; schedule(); }
};
}

customElements.define('play-orbe',class extends HTMLElement {
 #mount;
 #act=saved.act;
 #mode=saved.mode;
 #source=null;
 constructor(){
  super();
  this.attachShadow({mode:'open'});
 }
 connectedCallback(){
  this.setAttribute('role','img');
  this.setState(this.state);
  this.#mount=mount(this.shadowRoot,this.#act,this.#source,this.#mode);
 }
 disconnectedCallback(){ this.destroy(); }
 get mode(){ return modes[this.#mode]; }
 setMode(name){
  const index=modes.indexOf(name);
  if(index<0) throw new RangeError('Modo desconocido');
  if(index===this.#mode)return;
  this.#mode=index;
  this.#mount?.applyPalette(index);
 }
 get state(){ return activities[this.#act]; }
 setState(name){
  const index=activities.indexOf(name);
  if(index<0) throw new RangeError('Actividad desconocida');
  this.#act=index;
  this.setAttribute('aria-label','Orbe Play5Remote · '+name);
  this.#mount?.update(index,this.#source);
 }
 connectAudio(analyser){
  if(typeof analyser?.getByteFrequencyData!=='function'||!(analyser.frequencyBinCount>=76))
   throw new TypeError('Se necesita un AnalyserNode con al menos 76 bandas');
  this.#source=analyser;
  this.#mount?.update(this.#act,analyser);
 }
 disconnectAudio(){
  this.#source=null;
  this.#mount?.update(this.#act,null);
 }
 destroy(){
  this.#mount?.dispose();
  this.shadowRoot.replaceChildren();
  this.#mount=undefined;
  this.#source=null;
 }
});
})();
