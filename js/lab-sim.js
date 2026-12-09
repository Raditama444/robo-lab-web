/* ROBO LAB 3D Simulator — Complete 3D Engine & Simulation */
const $=s=>document.querySelector(s),V=(x,y,z)=>new THREE.Vector3(x,y,z),BY=1.6,PAL=[0x2ecc71,0x3498db,0xf1c40f,0xe67e22],COL={red:0xe74c3c,black:0x222222,green:0x2ecc71,blue:0x3498db,yellow:0xf1c40f,orange:0xe67e22,white:0xf5f5f5};
const row=(a,x,z,y)=>a.map((n,i)=>[n,x+i,z,y]);
const D={uno:{n:'Arduino Uno R3',pins:[...row(['SCL','SDA','AREF','GND3','D13','D12','D11','D10','D9','D8'],-13,-9,4.9),...row(['D7','D6','D5','D4','D3','D2','D1','D0'],-2,-9,4.9),...row(['IOREF','RESET','3V3','5V','GND1','GND2','VIN'],-5,9,4.9),...row(['A0','A1','A2','A3','A4','A5'],3,9,4.9)]},
esp:{n:'ESP32 DevKit',pins:[...row(['EN','VP','VN','D34','D35','D32','D33','D25','D26','D27','D14','D12','D13','GND1','VIN'],-7,-5,4.2),...row(['D23','D22','TX','RX','D21','GND2','D19','D18','D5','D17','D16','D4','D2','D15','3V3'],-7,5,4.2)]},
led:{n:'LED',sm:1,pins:[['K',0,0],['A',1,0]]},res:{n:'Resistor',sm:1,pins:[['1',0,0],['2',4,0]]},btn:{n:'Push Button',sm:1,pins:[['1a',0,-1],['1b',2,-1],['2a',0,2],['2b',2,2]]}};
const HOLES=[],HM={};for(let x=0;x<30;x++){for(let r=0;r<5;r++){HOLES.push([x,-5+r,'t'+x],[x,2+r,'b'+x])}[-8,-7,9,10].forEach(z=>HOLES.push([x,z,'R'+z]))}HOLES.forEach(h=>HM[h[0]+','+h[1]]=h[2]);
let ST={c:[],w:[],n:1},UNDO=[],REDO=[],sel=null,selW=null,mode='sel',first=null,drag=null,dn={x:0,y:0},cc='auto',LOG='',CM={},PK=[],WM=[];
function seed(){ST={c:[{id:1,t:'uno',x:15,y:0,z:-26,r:2},{id:2,t:'esp',x:48,y:0,z:0,r:0},{id:3,t:'led',x:4,y:0,z:17,r:0},{id:4,t:'res',x:9,y:0,z:17,r:0},{id:5,t:'btn',x:17,y:0,z:17,r:0}],w:[],n:6}}
try{const d=JSON.parse(localStorage.getItem('sim3d')||'null');if(d&&d.c)ST=d;else seed()}catch(e){seed()}
// ---- three
const cv=$('#cv'),R=new THREE.WebGLRenderer({canvas:cv,antialias:true});R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=THREE.ACESFilmicToneMapping;R.outputEncoding=THREE.sRGBEncoding;R.toneMappingExposure=1.05;
const DK=document.documentElement.dataset.theme=='dark'||(document.documentElement.dataset.theme!='light'&&matchMedia('(prefers-color-scheme: dark)').matches);
const BG=DK?['#1d2c4f','#0a1120']:['#fbfdff','#d5dfec'];
const gc=document.createElement('canvas');gc.width=2;gc.height=512;{const q=gc.getContext('2d'),g=q.createLinearGradient(0,0,0,512);g.addColorStop(0,BG[0]);g.addColorStop(1,BG[1]);q.fillStyle=g;q.fillRect(0,0,2,512)}
const gt=new THREE.CanvasTexture(gc);gt.encoding=THREE.sRGBEncoding;
const scene=new THREE.Scene();scene.background=gt;scene.fog=new THREE.Fog(DK?0x111a30:0xe4ebf5,170,360);const cam=new THREE.PerspectiveCamera(42,1,.5,600);
scene.add(new THREE.HemisphereLight(0xffffff,0xb9c4d4,.32));const dl2=new THREE.DirectionalLight(0xbcd4ff,.32);dl2.position.set(-40,30,-25);scene.add(dl2);const dl=new THREE.DirectionalLight(0xfff6ea,1.25);dl.position.set(30,70,30);dl.castShadow=true;dl.shadow.mapSize.set(4096,4096);Object.assign(dl.shadow.camera,{left:-80,right:80,top:80,bottom:-80,far:200});dl.shadow.bias=-.0003;dl.shadow.normalBias=.04;scene.add(dl);
const gr=new THREE.Mesh(new THREE.PlaneGeometry(600,600),new THREE.ShadowMaterial({opacity:DK?.55:.24}));gr.rotation.x=-Math.PI/2;gr.receiveShadow=true;scene.add(gr);
{const c=document.createElement('canvas');c.width=c.height=1024;const q=c.getContext('2d'),g=q.createRadialGradient(512,512,30,512,512,512);g.addColorStop(0,DK?'rgba(70,95,150,.75)':'rgba(255,255,255,.95)');g.addColorStop(.6,DK?'rgba(40,58,100,.4)':'rgba(240,245,252,.6)');g.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=g;q.fillRect(0,0,1024,1024);
q.strokeStyle=DK?'rgba(150,180,255,.12)':'rgba(40,70,120,.1)';q.lineWidth=1.5;for(let i=0;i<=1024;i+=1024/22){q.beginPath();q.moveTo(i,0);q.lineTo(i,1024);q.stroke();q.beginPath();q.moveTo(0,i);q.lineTo(1024,i);q.stroke()}
const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;const m=new THREE.Mesh(new THREE.PlaneGeometry(220,220),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(25,-.03,-8);scene.add(m)}
try{const pm=new THREE.PMREMGenerator(R),es=new THREE.Scene(),ec=document.createElement('canvas');ec.width=4;ec.height=256;{const q=ec.getContext('2d'),g=q.createLinearGradient(0,0,0,256);g.addColorStop(0,DK?'#3b5a96':'#e8f1ff');g.addColorStop(.5,DK?'#1a2a4a':'#cfd8e6');g.addColorStop(1,DK?'#0b1322':'#8d97a8');q.fillStyle=g;q.fillRect(0,0,4,256)}
const et=new THREE.CanvasTexture(ec);et.encoding=THREE.sRGBEncoding;es.add(new THREE.Mesh(new THREE.SphereGeometry(50,32,16),new THREE.MeshBasicMaterial({map:et,side:THREE.BackSide})));
[[0,40,1,40,26],[-35,22,15,14,20],[35,18,-10,14,20],[0,12,-40,36,10]].forEach(a=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(a[3],a[4]),new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));m.material.color.setRGB(5,5,5);m.position.set(a[0],a[1],a[2]);m.lookAt(0,0,0);es.add(m)});
scene.environment=pm.fromScene(es,.03).texture}catch(e){}
function setQ(v){const hd=v!='std';try{localStorage.setItem('sim3d_q',v)}catch(e){}R.setPixelRatio(v=='ultra'?Math.min(4,Math.max(3,devicePixelRatio)):hd?Math.min(3,Math.max(2,devicePixelRatio)):Math.min(1.5,devicePixelRatio));const n=Math.min(v=='ultra'?8192:hd?4096:2048,R.capabilities.maxTextureSize||2048);if(dl.shadow.mapSize.x!=n){dl.shadow.mapSize.set(n,n);if(dl.shadow.map){dl.shadow.map.dispose();dl.shadow.map=null}}fit()}
function shot(){R.render(scene,cam);cv.toBlob(b=>{if(!b)return toast('Gagal membuat gambar',1);const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='robo-lab-3d.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('Gambar tersimpan ('+cv.width+'×'+cv.height+')')})}
function initQ(){let v='ultra';try{v=localStorage.getItem('sim3d_q')||'ultra'}catch(e){}if(!['ultra','hd','std'].includes(v))v='hd';$('#ql').value=v;setQ(v)}
const ctrl=new THREE.OrbitControls(cam,cv);ctrl.enableDamping=true;ctrl.maxPolarAngle=Math.PI/2.05;ctrl.minDistance=8;ctrl.maxDistance=160;
function camR(){cam.position.set(14,52,48);ctrl.target.set(14,0,-2)}camR();
function zm(f){cam.position.sub(ctrl.target).multiplyScalar(f).add(ctrl.target)}
const M=(c,r=.6,m=0)=>m==0&&r<=.55?new THREE.MeshPhysicalMaterial({color:c,roughness:r,metalness:0,clearcoat:.35,clearcoatRoughness:.3}):new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const BXC={};function bgeo(w,h,d){const k=w+'|'+h+'|'+d;if(BXC[k])return BXC[k];let G;try{const b=Math.min(.11,h*.3,w*.3,d*.3);if(b<.02)throw 0;const sh=new THREE.Shape();sh.moveTo(-(w-2*b)/2,-(d-2*b)/2);sh.lineTo((w-2*b)/2,-(d-2*b)/2);sh.lineTo((w-2*b)/2,(d-2*b)/2);sh.lineTo(-(w-2*b)/2,(d-2*b)/2);sh.closePath();
G=new THREE.ExtrudeGeometry(sh,{depth:h-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:3,curveSegments:1});G.translate(0,0,-(h-2*b)/2);G.rotateX(-Math.PI/2);G.computeVertexNormals()}catch(e){G=new THREE.BoxGeometry(w,h,d)}return BXC[k]=G}
function box(g,w,h,d,c,x,y,z,r,m){const o=new THREE.Mesh(bgeo(w,h,d),M(c,r,m));o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o}
function cyl(g,r,h,c,x,y,z,rz,m=0,rg=.5){const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,40),M(c,rg,m));o.position.set(x,y,z);o.rotation.z=rz||0;o.castShadow=true;g.add(o);return o}
function lbl(g,t,w,h,x,y,z,fg){const c=document.createElement('canvas');c.width=256;c.height=96;const q=c.getContext('2d');q.fillStyle=fg;q.font='bold 44px sans-serif';q.textAlign='center';q.fillText(t,128,62);const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true}));m.rotation.x=-Math.PI/2;m.position.set(x,y,z);g.add(m)}
// breadboard
const bb=new THREE.Group();scene.add(bb);box(bb,33,BY,22,0xe9e7dd,14.5,BY/2,.5,.7);
const HOLE=new THREE.InstancedMesh(new THREE.BoxGeometry(.52,.25,.52),M(0x101318,.9),HOLES.length),mt=new THREE.Matrix4();HOLES.forEach((h,i)=>{mt.setPosition(h[0],BY,h[1]);HOLE.setMatrixAt(i,mt)});bb.add(HOLE);lbl(bb,'ROBO LAB',8,3,14.5,BY+.03,.5,'#9aa3b2');
{const S=64,c=document.createElement('canvas');c.width=33*S;c.height=22*S;const q=c.getContext('2d'),X=x=>(x+2)*S,Z=z=>(10.5+z)*S;
let g=q.createLinearGradient(0,0,0,c.height);g.addColorStop(0,DK?'#e2e0d6':'#fbfaf4');g.addColorStop(1,DK?'#cfcdc2':'#ece9de');q.fillStyle=g;q.fillRect(0,0,c.width,c.height);
for(let i=0;i<9000;i++){q.fillStyle='rgba(0,0,0,'+Math.random()*.035+')';q.fillRect(Math.random()*c.width,Math.random()*c.height,2,2)}
q.fillStyle='rgba(0,0,0,.055)';HOLES.forEach(h=>{if(h[2][0]=='R')return;q.fillRect(X(h[0])-S*.4,Z(h[1])-S*.4,S*.8,S*.8)});
g=q.createLinearGradient(0,Z(-.45),0,Z(1.45));g.addColorStop(0,'rgba(0,0,0,.35)');g.addColorStop(.2,'rgba(0,0,0,.1)');g.addColorStop(.8,'rgba(0,0,0,.1)');g.addColorStop(1,'rgba(255,255,255,.6)');q.fillStyle=g;q.fillRect(0,Z(-.45),c.width,Z(1.45)-Z(-.45));
[[-8.7,'#e03a3a'],[-6.3,'#2a64d0'],[8.3,'#e03a3a'],[10.7,'#2a64d0']].forEach(a=>{q.fillStyle=a[1];q.fillRect(X(.4),Z(a[0])-3,X(28.6)-X(.4),6)});
q.font='bold 26px system-ui,sans-serif';q.textAlign='center';q.textBaseline='middle';q.fillStyle='#7d8696';
for(let r=0;r<10;r++){const z=r<5?-5+r:2+(r-5);q.fillText('abcdefghij'[r],X(-1.1),Z(z))}
for(let x=0;x<30;x++)if(x==0||(x+1)%5==0){q.fillText(String(x+1),X(x),Z(-5.85));q.fillText(String(x+1),X(x),Z(7))}
q.font='bold 30px system-ui,sans-serif';[[-8,'+','#e03a3a'],[-7,'−','#2a64d0'],[9,'+','#e03a3a'],[10,'−','#2a64d0']].forEach(a=>{q.fillStyle=a[2];q.fillText(a[1],X(-1.1),Z(a[0]));q.fillText(a[1],X(30.1),Z(a[0]))});
const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=R.capabilities.getMaxAnisotropy();
const m=new THREE.Mesh(new THREE.PlaneGeometry(33,22),new THREE.MeshStandardMaterial({map:t,roughness:.5}));m.rotation.x=-Math.PI/2;m.position.set(14.5,BY+.012,.5);m.receiveShadow=true;bb.add(m)}
const dyn=new THREE.Group();scene.add(dyn);let bh=null;
const mk=new THREE.Mesh(new THREE.SphereGeometry(.6,16,12),new THREE.MeshBasicMaterial({color:0x00e5ff,transparent:true,opacity:.7})),hv=mk.clone();hv.material=new THREE.MeshBasicMaterial({color:0xffd34d,transparent:true,opacity:.7});mk.visible=hv.visible=false;scene.add(mk,hv);
// ---- geometry helpers
const inBB=(x,z)=>x>-2&&x<31&&z>-10&&z<11.5;
function wp(n){if(n[0]=='H'){const[x,z]=n.slice(2).split(',');return V(+x,BY,+z)}const m=n.match(/^C(\d+):(.+)$/),c=ST.c.find(c=>c.id==m[1]),p=D[c.t].pins.find(p=>p[0]==m[2]),a=c.r*Math.PI/2,co=Math.cos(a),si=Math.sin(a);return V(c.x+p[1]*co+p[2]*si,c.y+(p[3]||0),c.z-p[1]*si+p[2]*co)}
const hk=q=>HM[Math.round(q.x)+','+Math.round(q.z)];
const ins=c=>D[c.t].sm&&c.y>0,insOK=c=>D[c.t].pins.every(p=>hk(wp('C'+c.id+':'+p[0])));
function lab(n){if(n[0]=='H'){const[x,z]=n.slice(2).split(',').map(Number);return HM[x+','+z][0]=='R'?'Rel '+(z<0?'atas':'bawah')+(z==-8||z==9?' (+)':' (−)'):'Kolom '+(x+1)+', baris '+'abcdefghij'[z<0?z+5:z+3]}const m=n.match(/^C(\d+):(.+)$/),c=ST.c.find(c=>c.id==m[1]);return D[c.t].n+' · '+m[2]}
// ---- models
function model(c){const g=new THREE.Group(),t=c.t,P=c.p||{};
if(t=='uno'){box(g,27,.63,21,0x0b7a92,0,.6,0,.5);box(g,7,4.4,5.6,0xd0d4da,-12.5,3,-3.5,.3,.7);box(g,5.5,4.2,6.4,0x161616,-12.7,2.9,5.5);[[10,-8.5,-9],[8,1.5,-9],[7,-2,9],[6,5.5,9]].forEach(a=>box(g,a[0],3,1,0x141414,a[1],2.3,a[2]));
box(g,7,1,2.6,0x1b1b1b,4,1.3,1);box(g,4,.9,4,0x222,-4,1.2,0);cyl(g,.9,.8,0xc0392b,-9,1.3,-6);cyl(g,.6,1.4,0xc9ced6,-2,1.5,5,Math.PI/2,.8,.3);box(g,.8,.3,.8,0x2cff9a,-5,1,-7);unoTex(g)}
if(t=='esp'){box(g,20.5,.6,12,0x16161a,0,.6,0);box(g,9,1.2,7,0xc8ccd2,-3,1.4,0,.3,.8);box(g,3,.1,6.2,0x2a2a2a,-8.2,1,0);box(g,3.4,1.4,4,0xbfc3c8,9.5,1.3,0,.3,.8);box(g,15,2.5,.9,0x141414,0,1.9,-5);box(g,15,2.5,.9,0x141414,0,1.9,5);lbl(g,'ESP32',8,3,-3,2.05,0,'#333');espTex(g)}
if(D[t].sm)for(const p of D[t].pins)box(g,.14,1.6,.14,0xc3c8ce,p[1],.1,p[2],.3,.8);
if(['uno','esp'].includes(t))D[t].pins.forEach(p=>cyl(g,.16,1.3,0xd4af37,p[1],p[3]-.65,p[2],0,.8,.3));
if(t=='led'){const col=P.col||0xe53935,m=new THREE.MeshPhysicalMaterial({color:col,roughness:.2,transparent:true,opacity:.85,emissive:col,emissiveIntensity:.05}),a=new THREE.Mesh(new THREE.CylinderGeometry(.95,.95,1.4,48),m),b=new THREE.Mesh(new THREE.SphereGeometry(.95,48,20,0,6.3,0,1.57),m);a.position.set(.5,2.2,0);b.position.set(.5,2.9,0);a.castShadow=b.castShadow=true;g.add(a,b);cyl(g,1.1,.35,col,.5,1.6,0);g.userData.lens=m;g.userData.halo=halo(g,col,.5,2.7,0,8)}
if(t=='res'){const B={'220':[0xc0392b,0xc0392b,0x7b4a1e],'1000':[0x7b4a1e,0x111111,0xc0392b],'10000':[0x7b4a1e,0x111111,0xe67e22]}[P.v||'220'];cyl(g,.5,2.6,0xd9b98a,2,.9,0,Math.PI/2);[1.1,1.5,1.9].forEach((x,i)=>cyl(g,.52,.2,B[i],x+.1,.9,0,Math.PI/2));cyl(g,.52,.2,0xd4af37,3,.9,0,Math.PI/2);box(g,.75,.1,.1,0xc3c8ce,.35,.9,0);box(g,.75,.1,.1,0xc3c8ce,3.65,.9,0);box(g,.1,.9,.1,0xc3c8ce,0,.45,0);box(g,.1,.9,.1,0xc3c8ce,4,.45,0)}
if(t=='btn'){box(g,3.6,1.5,4.6,0x2b2f36,1,.75,.5);g.userData.cap=cyl(g,.95,.7,0x2f6fd6,1,1.85,.5,0,0,.4)}model2(g,t,c);blob(g);return g}
// ---- state ops
function mut(fn){UNDO.push(JSON.stringify(ST));if(UNDO.length>80)UNDO.shift();REDO=[];fn();after()}
function after(){GOK=0;try{localStorage.setItem('sim3d',JSON.stringify(ST))}catch(e){}rebuild()}
function undo(){if(!UNDO.length)return toast('Tidak ada yang di-undo');REDO.push(JSON.stringify(ST));ST=JSON.parse(UNDO.pop());sel=selW=null;after()}
function redo(){if(!REDO.length)return toast('Tidak ada yang di-redo');UNDO.push(JSON.stringify(ST));ST=JSON.parse(REDO.pop());sel=selW=null;after()}
function add(t,x,z){mut(()=>{const s=D[t].sm,n=ST.c.filter(c=>c.y==0&&D[c.t].sm).length;ST.c.push({id:ST.n++,t,x:x??(s?3+n%7*5:t=='uno'?15:6+(ST.c.filter(c=>!D[c.t].sm&&c.t!='uno'&&c.t!='esp').length%4)*12),z:z??(s?17+Math.floor(n/7)*5:t=='uno'?-26:22),y:s&&x!=null&&inBB(x,z)?BY:0,r:t=='uno'?2:0});sel=ST.n-1;selW=null})}
function rot(){const c=ST.c.find(c=>c.id==sel);if(!c)return toast('Pilih komponen dulu');mut(()=>{c.r=(c.r+1)%4})}
function del(){if(sel){mut(()=>{ST.c=ST.c.filter(c=>c.id!=sel);ST.w=ST.w.filter(w=>!w.a.startsWith('C'+sel+':')&&!w.b.startsWith('C'+sel+':'));sel=null})}else if(selW!=null){mut(()=>{ST.w.splice(selW,1);selW=null})}else toast('Pilih komponen atau kabel dulu')}
function newC(){toast('Rangkaian baru dibuat. Tekan ↶ untuk membatalkan');mut(()=>{ST={c:[{id:1,t:'uno',x:15,y:0,z:-26,r:2}],w:[],n:2};sel=selW=null})}
function setM(m){mode=m;first=null;mk.visible=false;$('#bs').className=m=='sel'?'on':'';$('#bw').className=m=='wire'?'on':'';cv.style.cursor=m=='wire'?'crosshair':'default';if(m=='wire')toast('Mode Kabel: klik pin/lubang awal, lalu pin/lubang tujuan')}
function wcol(v){cc=v;if(selW!=null&&v!='auto')mut(()=>{ST.w[selW].c=COL[v]})}
function setP(k,v){const c=ST.c.find(c=>c.id==sel);mut(()=>{c.p=c.p||{};c.p[k]=isNaN(v)?v:+v})}
function toast(t,e){const d=document.createElement('div');d.textContent=t;if(e)d.style.background='#b3261e';$('#toast').append(d);setTimeout(()=>d.remove(),3800)}
// ---- wires + nets
function nets(s){const P={},f=x=>P[x]==null||P[x]==x?(P[x]=x):(P[x]=f(P[x])),u=(a,b)=>{P[f(a)]=f(b)},nk=n=>n[0]=='H'?'N'+HM[n.slice(2)]:n;
ST.c.forEach(c=>{D[c.t].pins.forEach(p=>{const n='C'+c.id+':'+p[0],h=hk(wp(n));if(c.y>0&&h)u(n,'N'+h)});const q=c.id;if(c.t=='btn'){u('C'+q+':1a','C'+q+':1b');u('C'+q+':2a','C'+q+':2b')}if(c.t=='uno'){u('C'+q+':GND1','C'+q+':GND2');u('C'+q+':GND1','C'+q+':GND3');u('C'+q+':SDA','C'+q+':A4');u('C'+q+':SCL','C'+q+':A5')}if(c.t=='esp')u('C'+q+':GND1','C'+q+':GND2')});
if(s)ST.c.forEach(c=>{if(c.t=='res')u('C'+c.id+':1','C'+c.id+':2');if(c.t=='btn'&&c.down)u('C'+c.id+':1a','C'+c.id+':2a')});ST.w.forEach(w=>u(nk(w.a),nk(w.b)));return{f,nk}}
function autoC(a,b){const nm=n=>n[0]=='C'?n.split(':')[1]:'',x=nm(a)+nm(b);if(/5V|3V3|VIN/.test(x))return 0xe74c3c;if(/GND/.test(x))return 0x222222;return COL[cc]||PAL[ST.w.length%4]}
function addWire(a,b){const{f,nk}=nets();if(f(nk(a))==f(nk(b)))toast('ℹ️ Kedua titik sudah terhubung (kabel redundan)');mut(()=>{ST.w.push({a,b,c:autoC(a,b)});selW=null});const s=check().find(x=>x.includes('KORSLET'));if(s)toast(s,1)}
function check(){const{f}=nets(),o=[],mcu=ST.c.filter(c=>c.t=='uno'||c.t=='esp'),G=mcu.map(c=>f('C'+c.id+':GND1')),S=new Set();
mcu.forEach(c=>D[c.t].pins.forEach(p=>{const nn=f('C'+c.id+':'+p[0]);if(/^(5V|3V3|VIN)$/.test(p[0])&&nn==f('C'+c.id+':GND1'))o.push('⚠️ KORSLET: '+D[c.t].n+' pin '+p[0]+' terhubung ke GND');if(/^(D\d|5V|3V3)/.test(p[0])&&!/^D[0-9]+$/.test(p[0])||/^D\d+$/.test(p[0]))S.add(nn)}));
const rs=ST.c.filter(c=>c.t=='res').map(c=>[f('C'+c.id+':1'),f('C'+c.id+':2')]);
ST.c.filter(c=>c.t=='led').forEach(c=>{if(!insOK(c))return o.push('⚠️ LED #'+c.id+': belum tertancap pas di lubang breadboard');const a=f('C'+c.id+':A'),k=f('C'+c.id+':K'),r=rs.filter(x=>x.includes(a)||x.includes(k)),src=S.has(a)||r.some(x=>x.includes(a)&&S.has(x[x[0]==a?1:0]))||r.some(x=>x.includes(k)&&S.has(x[x[0]==k?1:0])),gnd=G.includes(k)||r.some(x=>x.includes(k)&&G.includes(x[x[0]==k?1:0]))||r.some(x=>x.includes(a)&&G.includes(x[x[0]==a?1:0]));
if(!r.length)o.push('⚠️ LED #'+c.id+': tanpa resistor — bisa terbakar');else if(!src)o.push('❌ LED #'+c.id+': anoda belum terhubung ke pin sumber (D/5V/3V3)');else if(!gnd)o.push('❌ LED #'+c.id+': katoda belum terhubung ke GND');else o.push('✅ LED #'+c.id+': jalur sumber → resistor → LED → GND lengkap')});
if(!o.length)o.push('ℹ️ Belum ada rangkaian untuk dicek. Tancapkan LED+resistor lalu sambungkan kabel.');return o}
function runCheck(){const o=check();GOK=o.some(x=>x[0]=='✅')&&!o.some(x=>/KORSLET|⚠|❌/.test(x));LOG=o.map(x=>'<div>'+x+'</div>').join('');info();o.slice(0,2).forEach(x=>toast(x,/⚠|❌/.test(x)))}
// ---- rebuild
const sph=new THREE.SphereGeometry(.5,8,6),inv0=new THREE.MeshBasicMaterial({transparent:true,opacity:0});
function wire(w,i){const a=wp(w.a),b=wp(w.b),h=Math.max(2.5,a.distanceTo(b)*.22),cv2=new THREE.CatmullRomCurve3([a,a.clone().add(V(0,1.3,0)),a.clone().lerp(b,.5).add(V(0,h+1.5,0)),b.clone().add(V(0,1.3,0)),b]),m=new THREE.Mesh(new THREE.TubeGeometry(cv2,72,.2,16),new THREE.MeshStandardMaterial({color:w.c,roughness:.4,emissive:selW===i?0x00b8d9:0,emissiveIntensity:.7}));m.castShadow=true;m.userData.wi=i;dyn.add(m);WM.push(m);[a,b].forEach(p=>{const e=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,1,20),M(0xaab0b8,.3,.8));e.position.set(p.x,p.y+.45,p.z);dyn.add(e);const h2=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.9,20),M(w.c,.45,0));h2.position.set(p.x,p.y+1.15,p.z);h2.castShadow=true;dyn.add(h2)})}
function rebuild(){dyn.clear();PK.length=WM.length=0;CM={};bh=null;
ST.c.forEach(c=>{const g=model(c);g.position.set(c.x,c.y,c.z);g.rotation.y=c.r*Math.PI/2;g.userData.cid=c.id;dyn.add(g);CM[c.id]=g;if(!ins(c))D[c.t].pins.forEach(p=>{const n='C'+c.id+':'+p[0],m=new THREE.Mesh(sph,inv0);m.position.copy(wp(n));m.userData.node=n;dyn.add(m);PK.push(m)})});
ST.w.forEach(wire);if(sel&&CM[sel]){bh=new THREE.BoxHelper(CM[sel],0x00b8d9);dyn.add(bh)}info();if(RUN)sync()}
let GOK=0,GH=0;const GM=[0,1].map(()=>{const m=new THREE.Mesh(new THREE.TorusGeometry(.9,.14,8,24),new THREE.MeshBasicMaterial({color:0xffb300}));m.rotation.x=Math.PI/2;m.visible=false;scene.add(m);return m});
function steps(){const U=ST.c.find(c=>c.t=='uno'),L=ST.c.find(c=>c.t=='led'),Q=ST.c.find(c=>c.t=='res');if(!U)return[{t:'Tambahkan <b>Arduino Uno</b> dari panel kiri',ok:0,h:[]}];const{f}=nets(),n=(c,p)=>'C'+c.id+':'+p,u='C'+U.id+':',ok=(a,b)=>f(a)==f(b);
return[{t:'Tancapkan <b>LED</b> ke breadboard: seret dari meja, kedua kakinya masuk ke 2 kolom bersebelahan di sisi atas atau bawah celah tengah.',ok:!!L&&ins(L)&&insOK(L),h:L?[n(L,'A'),n(L,'K')]:[]},
{t:'Tancapkan <b>resistor</b> ke breadboard (kakinya melintang 4 kolom).',ok:!!Q&&ins(Q)&&insOK(Q),h:Q?[n(Q,'1'),n(Q,'2')]:[]},
{t:'<b>Kabel 1:</b> pilih mode 🔌 Kabel, klik pin <b>D13</b> Arduino, lalu klik lubang di kolom kaki kiri resistor (cincin kuning).',ok:!!Q&&ok(u+'D13',n(Q,'1')),h:Q?[u+'D13',n(Q,'1')]:[]},
{t:'<b>Kabel 2:</b> sambungkan kaki kanan resistor ke <b>anoda LED</b> (kaki kanan). Bisa satu kolom yang sama, atau pakai kabel.',ok:!!Q&&!!L&&ok(n(Q,'2'),n(L,'A')),h:Q&&L?[n(Q,'2'),n(L,'A')]:[]},
{t:'<b>Kabel 3:</b> sambungkan <b>katoda LED</b> (kaki kiri) ke pin <b>GND</b> Arduino (kabel hitam).',ok:!!L&&ok(n(L,'K'),u+'GND1'),h:L?[n(L,'K'),u+'GND1']:[]},
{t:'Tekan <b>✔ Cek Rangkaian</b> untuk memverifikasi.',ok:!!GOK,h:[]}]}
function info(){const c=ST.c.find(c=>c.id==sel),w=ST.w[selW];let h='';const st=ST.pj!=null&&PJ[ST.pj]?[{t:'<b>'+PJ[ST.pj][0]+'</b> — '+PJ[ST.pj][4],ok:0,h:[]}]:steps(),cur=st.findIndex(s=>!s.ok);GM.forEach((m,i)=>{const q=cur>=0&&st[cur].h[i];m.visible=!!q;if(q)m.position.copy(wp(q)).add(V(0,.4,0))});
h+=`<div class='card'><h4>📋 Panduan${ST.pj!=null?' proyek':': LED Menyala'}</h4>`+st.map((s,i)=>`<div style='margin:5px 0;${i==cur?'color:var(--c);font-weight:700':''}'>${s.ok?'✅':i==cur?'👉':'⬜'} ${i+1}. ${s.t}</div>`).join('')+(cur<0?'<b>🎉 Selesai! Rangkaian LED sudah benar.</b>':'')+'</div>';
const g=$('#gd');if(g){g.style.display=cur<0||GH?'none':'block';if(cur>=0)g.innerHTML=`<button onclick='GH=1;info()'>×</button><b>Langkah ${cur+1}/${st.length}:</b> ${st[cur].t}`}
if(!localStorage.getItem('sim3d_t'))h+='<div class="card"><h4>Mulai cepat</h4>1. Seret komponen dari kiri ke breadboard.<br>2. Pilih <b>🔌 Kabel</b>, klik pin Arduino lalu lubang breadboard.<br>3. Tekan <b>✔ Cek Rangkaian</b>.<br><button onclick="localStorage.setItem(\'sim3d_t\',1);info()">Mengerti</button></div>';
if(c){const d=D[c.t];h+=`<div class="card"><h4>${d.n} #${c.id}</h4>x: ${c.x} · z: ${c.z} · rotasi ${c.r*90}°<br>Pin: ${d.pins.length}<br>${d.sm?(c.y>0?(insOK(c)?'✅ Tertancap di breadboard':'⚠️ Pin belum pas di lubang'):'Di meja — seret ke breadboard'):''}`;
if(c.t=='led')h+=`<br>Warna: <select onchange="setP('col',this.value)">${[['Merah',0xe53935],['Hijau',0x43a047],['Kuning',0xfdd835],['Biru',0x1e88e5]].map(a=>`<option value="${a[1]}" ${(c.p||{}).col==a[1]?'selected':''}>${a[0]}</option>`).join('')}</select>`;
if(c.t=='res')h+=`<br>Nilai: <select onchange="setP('v',this.value)">${[['220','220 Ω'],['1000','1 kΩ'],['10000','10 kΩ']].map(a=>`<option value="${a[0]}" ${((c.p||{}).v||'220')==a[0]?'selected':''}>${a[1]}</option>`).join('')}</select>`;h+='</div>'}
else if(w)h+=`<div class="card"><h4>Kabel jumper</h4>${lab(w.a)}<br>↕<br>${lab(w.b)}<br><button onclick="del()">Lepas kabel</button></div>`;
else h+='<div class="card m">Klik komponen atau kabel untuk melihat properti.</div>';
h+=`<div class="card m">Komponen: ${ST.c.length} · Kabel: ${ST.w.length}<br>Tersimpan otomatis. Pintasan: R putar, Del hapus, Ctrl+Z/Y.</div>`+(LOG?'<div class="card"><h4>Hasil cek</h4>'+LOG+'</div>':'');$('#pp').innerHTML=h}
// ---- stage 2: komponen baru, simulasi, kode
let RUN=0,RID=0,PS={},PW={},MODE={},SV={},SB='',T0=0,FQ=0,AC,OSC,A;const HW={dist:50,temp:24,hum:60,pot:512,pir:0,gas:150,jx:512,jy:512,jsw:0,fire:0,ldr:700};
Object.assign(D,{buz:{n:'Buzzer',sm:1,pins:[['+',0,0],['-',3,0]]},pot:{n:'Potensiometer',sm:1,pins:[['1',0,0],['W',2,0],['2',4,0]]},
srv:{n:'Servo Motor',pins:[['GND',-5.5,-1,2.5],['VCC',-5.5,0,2.5],['SIG',-5.5,1,2.5]]},hc:{n:'Ultrasonik HC-SR04',pins:[['VCC',-1.5,2.4,.8],['TRIG',-.5,2.4,.8],['ECHO',.5,2.4,.8],['GND',1.5,2.4,.8]]},
dht:{n:'Sensor DHT11',pins:[['VCC',-1,1.6,.8],['DAT',0,1.6,.8],['GND',1,1.6,.8]]},pir:{n:'Sensor PIR',pins:[['VCC',-1,3.4,.8],['OUT',0,3.4,.8],['GND',1,3.4,.8]]},rly:{n:'Relay Module',pins:[['VCC',-1,3.4,.8],['GND',0,3.4,.8],['IN',1,3.4,.8]]}});
function model2(g,t,c){const U=g.userData;
if(t=='buz'){cyl(g,1.9,1.6,0x151515,1.5,1.1,0);cyl(g,.45,.2,0x444444,1.5,1.95,0);U.ring=new THREE.Mesh(new THREE.TorusGeometry(2.6,.12,6,30),new THREE.MeshBasicMaterial({color:0xff9a3c}));U.ring.rotation.x=Math.PI/2;U.ring.position.set(1.5,2.2,0);U.ring.visible=false;g.add(U.ring)}
if(t=='pot'){box(g,5.2,2,5.2,0x2166c4,2,1.3,0);U.knob=cyl(g,1.4,1.2,0xd4af37,2,2.8,0,0,.8,.3);box(U.knob,.3,.3,1.4,0x222222,0,.7,0)}
if(t=='srv'){box(g,9,4.7,5,0x2a54d6,0,2.4,0);U.horn=new THREE.Group();U.horn.position.set(2.5,5.3,0);cyl(U.horn,1.2,1,0xf5f5f5,0,0,0);box(U.horn,.8,.4,5,0xf5f5f5,0,.3,1.8);g.add(U.horn)}
if(t=='hc'){box(g,9,.4,4.4,0x1d6fd1,0,.8,0);[-2.4,2.4].forEach(x=>{cyl(g,1.5,1.8,0xbfc3c8,x,1.8,-.3,0,.8,.3);cyl(g,1.1,1.9,0x222222,x,1.8,-.3)})}
if(t=='dht'){box(g,3,4.4,1.6,0x2f8fe6,0,2.4,0);for(let i=0;i<4;i++)box(g,2.4,.25,.2,0x0b3d73,0,1.5+i*.7,.9)}
if(t=='pir'){box(g,6.2,.4,6.2,0x1f7a3a,0,.6,0);U.dome=new THREE.Mesh(new THREE.SphereGeometry(2.2,48,20,0,6.3,0,1.57),new THREE.MeshStandardMaterial({color:0xf2f2f2,roughness:.4}));U.dome.position.set(0,.8,-.3);U.dome.castShadow=true;g.add(U.dome)}
if(t=='rly'){box(g,9,.5,7,0x14803a,0,.6,0);box(g,5,4,3.2,0x1d4fa0,-.5,2.6,-.8);box(g,2.2,2.2,2.2,0x2b7a2b,3.4,1.9,-1);U.lamp=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,.4,8),new THREE.MeshBasicMaterial({color:0x174d33}));U.lamp.position.set(2.6,1.1,2);g.add(U.lamp)}
model3(g,t,c);if(!D[t].sm&&t!='uno'&&t!='esp')D[t].pins.forEach(p=>cyl(g,.16,1.2,0xd4af37,p[1],p[3]-.1,p[2],0,.8,.3))}
// ---- stage 3: RGB LED, LCD I2C, OLED, Motor DC + PWM
Object.assign(D,{rgb:{n:'RGB LED',sm:1,pins:[['R',0,0],['K',1,0],['G',2,0],['B',3,0]]},
lcd:{n:'LCD 16x2 I2C',pins:[['GND',-1.5,4.2,.8],['VCC',-.5,4.2,.8],['SDA',.5,4.2,.8],['SCL',1.5,4.2,.8]]},
oled:{n:'OLED SSD1306',pins:[['GND',-1.5,3.4,.8],['VCC',-.5,3.4,.8],['SCL',.5,3.4,.8],['SDA',1.5,3.4,.8]]},
dc:{n:'Motor DC + Driver',pins:[['VCC',-1.5,2.4,.8],['GND',-.5,2.4,.8],['IN1',.5,2.4,.8],['IN2',1.5,2.4,.8]]}});
const LCDS={r:[],cx:0,cy:0,bl:0},OLBC=document.createElement('canvas'),OLSC=document.createElement('canvas');OLBC.width=OLSC.width=128;OLBC.height=OLSC.height=64;
const OLB=OLBC.getContext('2d'),OLS=OLSC.getContext('2d'),oc=c=>c?'#dff3ff':'#000',fmt=x=>typeof x=='number'?(Number.isNaN(x)?'nan':Number.isInteger(x)?String(x):x.toFixed(2)):String(x);
const i2c=(e,c,n)=>e.pw(c,'VCC','GND')&&n('SDA')==e.f(e.u+'A4')&&n('SCL')==e.f(e.u+'A5');
function devReset(){LCDS.r=[Array(16).fill(' '),Array(16).fill(' ')];LCDS.cx=LCDS.cy=0;LCDS.bl=0;OLB.fillStyle='#000';OLB.fillRect(0,0,128,64);OLS.clearRect(0,0,128,64)}devReset();
function lcdW(x){for(const ch of fmt(x)){if(LCDS.cy>1)break;if(LCDS.cx<16)LCDS.r[LCDS.cy][LCDS.cx]=ch;LCDS.cx++}vis()}
function duty(e,nd){const k=Object.keys(PS).find(k=>e.f(e.u+k)==nd);return k!=null&&PW[k]!=null?PW[k]/255:e.hi.has(nd)?1:0}
function spin(){ST.c.forEach(c=>{const u=CM[c.id]&&CM[c.id].userData;if(u&&u.rotor&&c.spd)u.rotor.rotation.y-=c.spd*.45})}
function screen(g,w,h,x,y,z,cw,ch){const cv=document.createElement('canvas');cv.width=cw;cv.height=ch;const tex=new THREE.CanvasTexture(cv);tex.encoding=THREE.sRGBEncoding;tex.minFilter=THREE.LinearFilter;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));m.rotation.x=-Math.PI/2;m.position.set(x,y,z);g.add(m);return{ctx:cv.getContext('2d'),tex}}
function drawLCD(o,on){const q=o.ctx;q.fillStyle=on&&LCDS.bl?'#8fd14f':on?'#4a6b3a':'#1f2a1c';q.fillRect(0,0,320,80);
if(on)for(let r=0;r<2;r++)for(let c=0;c<16;c++){const x=c*20+2,y=r*40+6;q.fillStyle='rgba(20,50,10,.13)';q.fillRect(x,y,16,28);const ch=LCDS.r[r]&&LCDS.r[r][c];if(ch&&ch!=' '){q.fillStyle='#10260a';q.font='bold 28px monospace';q.textAlign='center';q.textBaseline='middle';q.fillText(ch,x+8,y+15)}}o.tex.needsUpdate=true}
function drawOLED(o,on){const q=o.ctx;q.fillStyle='#050608';q.fillRect(0,0,128,64);if(on){q.imageSmoothingEnabled=false;q.drawImage(OLSC,0,0)}o.tex.needsUpdate=true}
let BLT=null;function blob(g){try{if(!BLT){const c=document.createElement('canvas');c.width=c.height=128;const q=c.getContext('2d'),r=q.createRadialGradient(64,64,10,64,64,64);r.addColorStop(0,'rgba(0,0,0,.55)');r.addColorStop(.6,'rgba(0,0,0,.22)');r.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=r;q.fillRect(0,0,128,128);BLT=new THREE.CanvasTexture(c)}
const b=new THREE.Box3();g.children.forEach(ch=>{if(!ch.isSprite)b.expandByObject(ch)});const w=b.max.x-b.min.x,d=b.max.z-b.min.z;if(!(w>.5&&d>.5&&isFinite(w)&&isFinite(d)))return;
const m=new THREE.Mesh(new THREE.PlaneGeometry(w+2.4,d+2.4),new THREE.MeshBasicMaterial({map:BLT,transparent:true,depthWrite:false,opacity:DK?.9:.7}));m.rotation.x=-Math.PI/2;m.position.set((b.max.x+b.min.x)/2,.03,(b.max.z+b.min.z)/2);m.raycast=()=>{};g.add(m)}catch(e){}}
const IC={uno:'🟦',esp:'⬛',led:'💡',res:'〰️',btn:'🔘',buz:'🔔',pot:'🎛️',srv:'⚙️',hc:'📡',dht:'🌡️',pir:'👁️',rly:'🔌',rgb:'🌈',lcd:'🖥️',oled:'📺',dc:'🌀'};
let HALOT=null;function halo(g,col,x,y,z,s){if(!HALOT){const c=document.createElement('canvas');c.width=c.height=128;const q=c.getContext('2d'),r=q.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(255,255,255,.55)');r.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=r;q.fillRect(0,0,128,128);HALOT=new THREE.CanvasTexture(c)}
const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:HALOT,color:col,transparent:true,opacity:.8,depthWrite:false}));sp.position.set(x,y,z);sp.scale.set(s,s,1);sp.visible=false;sp.raycast=()=>{};g.add(sp);return sp}
function espTex(g){const S=50,c=document.createElement('canvas');c.width=21*S;c.height=12*S;const q=c.getContext('2d'),X=x=>(x+10.5)*S,Z=z=>(6+z)*S;q.textAlign='center';q.textBaseline='middle';q.fillStyle='rgba(255,255,255,.9)';q.font='bold 14px system-ui,sans-serif';
D.esp.pins.forEach(p=>{q.fillText(p[0].replace(/^GND\d$/,'GND').replace(/^D(\d+)$/,'$1'),X(p[1]),Z(p[2]+(p[2]<0?1.25:-1.25)))});q.font='bold 22px system-ui,sans-serif';q.fillText('ESP32',X(6),Z(-1));q.font='bold 13px system-ui,sans-serif';q.fillText('DevKit V1',X(6),Z(.9));
q.strokeStyle='rgba(255,255,255,.55)';q.lineWidth=2;q.strokeRect(X(-8.2),Z(-4.2),X(8.6)-X(-8.2),Z(4.2)-Z(-4.2));
const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=R.capabilities.getMaxAnisotropy();const m=new THREE.Mesh(new THREE.PlaneGeometry(21,12),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(0,.915,0);g.add(m)}
function unoTex(g){const S=50,c=document.createElement('canvas');c.width=27*S;c.height=21*S;const q=c.getContext('2d'),X=x=>(x+13.5)*S,Z=z=>(10.5+z)*S;
let sd=7;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647;q.strokeStyle='rgba(0,45,60,.24)';q.lineWidth=2.5;for(let i=0;i<110;i++){let x=rn()*c.width,y=rn()*c.height;q.beginPath();q.moveTo(x,y);for(let k=0;k<3;k++){if(k%2)y+=(rn()-.5)*260;else x+=(rn()-.5)*320;q.lineTo(x,y)}q.stroke();q.fillStyle='rgba(212,175,55,.35)';q.beginPath();q.arc(x,y,3.5,0,6.2832);q.fill()}
q.textAlign='center';q.textBaseline='middle';q.fillStyle='rgba(255,255,255,.92)';q.font='bold 15px system-ui,sans-serif';
const PW=['D3','D5','D6','D9','D10','D11'];D.uno.pins.forEach(p=>{let t=p[0].replace(/^GND\d$/,'GND');if(/^D\d+$/.test(t)){const n=+t.slice(1);t=(PW.includes(t)?'~':'')+(n==1?'TX1':n==0?'RX0':n)}q.fillText(t,X(p[1]),Z(p[2]+(p[2]<0?1.5:-1.5)))});
q.font='bold 17px system-ui,sans-serif';q.fillText('DIGITAL (PWM ~)',X(1.5),Z(-6.3));q.fillText('ANALOG IN',X(5.5),Z(6.4));q.fillText('POWER',X(-2),Z(6.4));
q.font='bold 64px system-ui,sans-serif';q.fillText('UNO',X(6.5),Z(-3.2));q.font='bold 30px system-ui,sans-serif';q.fillText('ARDUINO',X(4.4),Z(-.4));
q.lineWidth=7;q.strokeStyle='rgba(255,255,255,.92)';q.beginPath();for(let i=0;i<2;i++){const cx=X(-3.2+i*2.2),cy=Z(-3.2);q.moveTo(cx+30,cy);q.arc(cx,cy,30,0,6.2832)}q.stroke();
q.lineWidth=3.5;q.beginPath();q.moveTo(X(-4.2),Z(-3.2));q.lineTo(X(-2.2),Z(-3.2));q.moveTo(X(-3.2),Z(-4.2));q.stroke();
q.font='bold 13px system-ui,sans-serif';q.fillText('RESET',X(-9),Z(-4.3));q.fillText('ICSP',X(12.2),Z(-1.7));q.fillText('L',X(-3.8),Z(-6));q.fillText('TX',X(-6.6),Z(-4.6));q.fillText('RX',X(-6.6),Z(-3.3));q.fillText('ON',X(-4.6),Z(-6));
const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=R.capabilities.getMaxAnisotropy();
const m=new THREE.Mesh(new THREE.PlaneGeometry(27,21),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(0,.935,0);g.add(m);
box(g,3,.8,1.8,0x161616,12.2,1.3,0);for(let i=0;i<6;i++)cyl(g,.18,.5,0xd4af37,11.2+(i%3)*1,1.8,i<3?-.45:.45);
cyl(g,1.1,2.2,0xb9bec6,-8,1.9,4.2,0,.9,.25);cyl(g,1.1,2.2,0xb9bec6,-5.5,1.9,4.2,0,.9,.25);cyl(g,.95,.15,0x222,-8,3.05,4.2);cyl(g,.95,.15,0x222,-5.5,3.05,4.2);
box(g,2.4,2.8,1.6,0x2a2a2a,-1.4,1.9,-4.6);box(g,.9,.5,.9,0xffd54a,-3.8,1,-5);box(g,.9,.5,.9,0x42d36a,-6.6,1,-5.4);box(g,.9,.5,.9,0xff8a3d,-6.6,1,-4.1);
box(g,2.2,.1,.3,0xeeeeee,12.2,.97,-1.2,.2,0)}
function model3(g,t,c){const U=g.userData;
if(t=='rgb'){const m=new THREE.MeshPhysicalMaterial({color:0xcccccc,roughness:.25,transparent:true,opacity:.88,emissive:0x000000,emissiveIntensity:0}),a=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.2,1.4,48),m),b=new THREE.Mesh(new THREE.SphereGeometry(1.2,48,20,0,6.3,0,1.57),m);a.position.set(1.5,2.2,0);b.position.set(1.5,2.9,0);a.castShadow=b.castShadow=true;g.add(a,b);cyl(g,1.4,.35,0xdddddd,1.5,1.6,0);U.rgbm=m;U.halo=halo(g,0xffffff,1.5,3,0,9)}
if(t=='lcd'){box(g,18,.6,8.4,0x14803a,0,.5,0);box(g,5,.5,1.8,0x1d4fa0,-5,1.05,3.2);box(g,16,1.4,5.8,0x20262c,0,1.3,-.6,.6,.4);U.lcdc=screen(g,13.8,3.7,0,2.02,-.6,320,80);drawLCD(U.lcdc,0)}
if(t=='oled'){box(g,9,.5,8,0x153a73,0,.55,0);box(g,7.2,.5,4.4,0x050608,0,1.05,-.8);U.oc=screen(g,6.6,3.3,0,1.33,-.8,128,64);drawOLED(U.oc,0)}
if(t=='dc'){box(g,9,.5,6.4,0x1565c0,0,.55,0);cyl(g,2.1,4.6,0xb0b6bd,0,3.1,-.6,0,.8,.35);cyl(g,.3,1.2,0xdddddd,0,5.8,-.6,0,.8,.3);U.rotor=new THREE.Group();U.rotor.position.set(0,6.2,-.6);for(let i=0;i<3;i++){const b=box(U.rotor,.9,.12,4.6,i?0xe8e8e8:0xff7043,0,0,0);b.rotation.y=i*Math.PI/3}g.add(U.rotor)}}
const PJ=[
['LED Blink',[['led',10,-3,0],['res',7,-2,0]],[['C1:D13','H:7,-5'],['H:10,-5','C1:GND1']],`void setup(){ pinMode(13, OUTPUT); Serial.begin(9600); }
void loop(){
  digitalWrite(13, HIGH); Serial.println("LED ON"); delay(500);
  digitalWrite(13, LOW);  Serial.println("LED OFF"); delay(500);
}`,'Buka 💻 Kode & Simulasi, tekan ▶ Mulai: LED berkedip tiap 0,5 detik.'],
['Traffic Light',[['led',5,-3,0,{col:0xe53935}],['res',2,-2,0],['led',14,-3,0,{col:0xfdd835}],['res',11,-2,0],['led',23,-3,0,{col:0x43a047}],['res',20,-2,0]],[['C1:D13','H:2,-5'],['C1:D12','H:11,-5'],['C1:D11','H:20,-5'],['H:5,-4','H:5,-8'],['H:14,-4','H:14,-8'],['H:23,-4','H:23,-8'],['H:0,-8','C1:GND1']],`void setup(){ pinMode(13,OUTPUT); pinMode(12,OUTPUT); pinMode(11,OUTPUT); }
void loop(){
  digitalWrite(13,HIGH); Serial.println("MERAH"); delay(2000); digitalWrite(13,LOW);
  digitalWrite(11,HIGH); Serial.println("HIJAU"); delay(2000); digitalWrite(11,LOW);
  digitalWrite(12,HIGH); Serial.println("KUNING"); delay(800); digitalWrite(12,LOW);
}`,'Lampu lalu lintas 3 warna. Tekan ▶ Mulai (pilih 4x agar lebih cepat).'],
['Tombol & LED',[['led',10,-3,0],['res',7,-2,0],['btn',22,0,0]],[['C1:D13','H:7,-5'],['H:10,-5','C1:GND1'],['H:22,-5','C1:GND2'],['H:22,6','C1:D2']],`void setup(){ pinMode(13,OUTPUT); pinMode(2,INPUT_PULLUP); }
void loop(){
  if(digitalRead(2) == LOW){ digitalWrite(13,HIGH); } else { digitalWrite(13,LOW); }
}`,'Tekan ▶ Mulai, lalu klik & tahan push button di 3D: LED menyala selama ditekan.'],
['Jarak Ultrasonik + Buzzer',[['hc',10,22,0],['buz',20,-3,0]],[['C2:VCC','C1:5V'],['C2:TRIG','C1:D9'],['C2:ECHO','C1:D8'],['C2:GND','C1:GND1'],['C1:D7','H:20,-5'],['H:23,-5','C1:GND2']],`void setup(){ pinMode(9,OUTPUT); pinMode(8,INPUT); pinMode(7,OUTPUT); Serial.begin(9600); }
void loop(){
  digitalWrite(9,HIGH); delayMicroseconds(10); digitalWrite(9,LOW);
  long d = pulseIn(8, HIGH) / 58;
  Serial.print("Jarak: "); Serial.println(d);
  if(d < 20){ tone(7,1000); } else { noTone(7); }
  delay(200);
}`,'Mulai, lalu geser slider 📏 Jarak di bawah 20 cm: buzzer berbunyi.'],
['Stasiun Suhu DHT11',[['dht',10,22,0]],[['C2:VCC','C1:5V'],['C2:DAT','C1:D7'],['C2:GND','C1:GND1']],`#include <DHT.h>
DHT dht(7, DHT11);
void setup(){ Serial.begin(9600); dht.begin(); }
void loop(){
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  Serial.print("Suhu: "); Serial.print(t);
  Serial.print(" C  Lembab: "); Serial.println(h);
  delay(1000);
}`,'Mulai, lalu geser slider 🌡 Suhu & 💧 Lembab; serial monitor mengikuti.'],
['Servo + Potensiometer',[['pot',12,-3,0],['srv',22,22,0]],[['H:12,-5','C1:GND1'],['H:14,-5','C1:A0'],['H:16,-5','C1:5V'],['C3:VCC','C1:5V'],['C3:GND','C1:GND2'],['C3:SIG','C1:D9']],`#include <Servo.h>
Servo s;
void setup(){ s.attach(9); Serial.begin(9600); }
void loop(){
  int val = analogRead(A0);
  int angle = map(val, 0, 1023, 0, 180);
  s.write(angle);
  Serial.println(angle);
  delay(100);
}`,'Mulai, lalu geser slider 🎚 Potensio: lengan servo ikut berputar.'],
['Alarm Gerak PIR',[['pir',10,22,0],['buz',20,-3,0]],[['C2:VCC','C1:5V'],['C2:OUT','C1:D2'],['C2:GND','C1:GND1'],['C1:D7','H:20,-5'],['H:23,-5','C1:GND2']],`void setup(){ pinMode(2,INPUT); pinMode(7,OUTPUT); Serial.begin(9600); }
void loop(){
  if(digitalRead(2) == HIGH){ Serial.println("Gerakan terdeteksi!"); tone(7,880); }
  else { noTone(7); }
  delay(100);
}`,'Mulai, lalu centang "Gerakan PIR": buzzer berbunyi.'],
['Smart Home (Relay + DHT)',[['dht',6,22,0],['rly',22,22,0]],[['C2:VCC','C1:5V'],['C2:DAT','C1:D7'],['C2:GND','C1:GND1'],['C3:VCC','C1:5V'],['C3:GND','C1:GND2'],['C3:IN','C1:D8']],`#include <DHT.h>
DHT dht(7, DHT11);
void setup(){ pinMode(8,OUTPUT); dht.begin(); Serial.begin(9600); }
void loop(){
  float t = dht.readTemperature();
  Serial.println(t);
  if(t >= 30){ digitalWrite(8,HIGH); } else { digitalWrite(8,LOW); }
  delay(500);
}`,'Mulai, lalu naikkan 🌡 Suhu ≥ 30: lampu relay menyala (kipas otomatis).'],
['LED Fade (PWM)',[['led',10,-3,0],['res',7,-2,0]],[['C1:D9','H:7,-5'],['H:10,-5','C1:GND1']],`void setup(){ pinMode(9, OUTPUT); Serial.begin(9600); }
void loop(){
  for(int i = 0; i <= 255; i += 5){ analogWrite(9, i); delay(20); }
  for(int i = 255; i >= 0; i -= 5){ analogWrite(9, i); delay(20); }
  Serial.println("Satu siklus fade");
}`,'Mulai (pilih 4x): LED meredup dan menyala perlahan memakai analogWrite (PWM).'],
['RGB LED Mixer',[['rgb',12,-3,0],['res',2,3,0],['res',3,4,0],['res',4,5,0]],[['C1:D11','H:2,6'],['C1:D10','H:3,6'],['C1:D9','H:4,6'],['H:6,2','H:12,-5'],['H:7,2','H:14,-5'],['H:8,2','H:15,-5'],['H:13,-5','C1:GND1']],`int R = 11, G = 10, B = 9;
void setup(){ pinMode(R,OUTPUT); pinMode(G,OUTPUT); pinMode(B,OUTPUT); Serial.begin(9600); }
void setColor(int r, int g, int b){ analogWrite(R, r); analogWrite(G, g); analogWrite(B, b); }
void loop(){
  setColor(255,0,0);     Serial.println("Merah");  delay(700);
  setColor(0,255,0);     Serial.println("Hijau");  delay(700);
  setColor(0,0,255);     Serial.println("Biru");   delay(700);
  setColor(255,255,0);   Serial.println("Kuning"); delay(700);
  setColor(255,0,255);   Serial.println("Ungu");   delay(700);
  setColor(0,255,255);   Serial.println("Cyan");   delay(700);
  setColor(255,255,255); Serial.println("Putih");  delay(700);
  setColor(255,100,0);   Serial.println("Oranye"); delay(700);
}`,'Mulai: RGB LED (common cathode) bergonta-ganti warna lewat pencampuran PWM R, G, B.'],
['Termometer LCD',[['dht',6,22,0],['lcd',26,22,0]],[['C2:VCC','C1:5V'],['C2:DAT','C1:D7'],['C2:GND','C1:GND1'],['C3:VCC','C1:5V'],['C3:GND','C1:GND2'],['C3:SDA','C1:A4'],['C3:SCL','C1:A5']],`#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <DHT.h>
DHT dht(7, DHT11);
LiquidCrystal_I2C lcd(0x27, 16, 2);
void setup(){ lcd.init(); lcd.backlight(); dht.begin(); }
void loop(){
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  lcd.setCursor(0,0); lcd.print("Suhu: "); lcd.print(t); lcd.print(" C   ");
  lcd.setCursor(0,1); lcd.print("Lembab: "); lcd.print(h); lcd.print(" %  ");
  delay(500);
}`,'Mulai, lalu geser slider 🌡 Suhu & 💧 Lembab: angka tampil di layar LCD 16x2. Hapus lcd.backlight() untuk melihat layar tanpa lampu latar.'],
['Radar OLED',[['hc',8,22,0],['oled',26,22,0]],[['C2:VCC','C1:5V'],['C2:TRIG','C1:D9'],['C2:ECHO','C1:D8'],['C2:GND','C1:GND1'],['C3:VCC','C1:5V'],['C3:GND','C1:GND2'],['C3:SDA','C1:A4'],['C3:SCL','C1:A5']],`#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
Adafruit_SSD1306 display(128, 64, &Wire, -1);
void setup(){
  pinMode(9,OUTPUT); pinMode(8,INPUT);
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  display.setTextColor(SSD1306_WHITE);
}
void loop(){
  digitalWrite(9,HIGH); delayMicroseconds(10); digitalWrite(9,LOW);
  long d = pulseIn(8, HIGH) / 58;
  display.clearDisplay();
  display.setTextSize(1); display.setCursor(0,0); display.println("Jarak benda:");
  display.setTextSize(3); display.setCursor(0,16); display.print(d); display.println(" cm");
  display.drawRect(0, 52, 128, 10, SSD1306_WHITE);
  display.fillRect(0, 52, map(d, 0, 200, 0, 128), 10, SSD1306_WHITE);
  display.display();
  delay(100);
}`,'Mulai, lalu geser slider 📏 Jarak: angka dan bar di OLED 128x64 ikut berubah.'],
['Motor DC + Potensio',[['pot',12,-3,0],['dc',24,22,0]],[['H:12,-5','C1:GND1'],['H:14,-5','C1:A0'],['H:16,-5','C1:5V'],['C3:VCC','C1:5V'],['C3:GND','C1:GND2'],['C3:IN1','C1:D9'],['C3:IN2','C1:D8']],`void setup(){ pinMode(9,OUTPUT); pinMode(8,OUTPUT); Serial.begin(9600); }
void loop(){
  int val = analogRead(A0);
  int speed = map(val, 0, 1023, -255, 255);
  if(speed >= 0){ analogWrite(9, speed); digitalWrite(8, LOW); }
  else { digitalWrite(9, LOW); analogWrite(8, -speed); }
  Serial.print("Kecepatan: "); Serial.println(speed);
  delay(50);
}`,'Mulai, lalu geser 🎚 Potensio: tengah = berhenti, kanan = maju makin cepat, kiri = mundur.'],
['Kipas Otomatis',[['dht',6,22,0],['dc',24,22,0]],[['C2:VCC','C1:5V'],['C2:DAT','C1:D7'],['C2:GND','C1:GND1'],['C3:VCC','C1:5V'],['C3:GND','C1:GND2'],['C3:IN1','C1:D9'],['C3:IN2','C1:GND1']],`#include <DHT.h>
DHT dht(7, DHT11);
void setup(){ pinMode(9,OUTPUT); dht.begin(); Serial.begin(9600); }
void loop(){
  float t = dht.readTemperature();
  int pwm = 0;
  if(t >= 26){ pwm = map(t, 26, 40, 90, 255); }
  pwm = constrain(pwm, 0, 255);
  analogWrite(9, pwm);
  Serial.print("Suhu: "); Serial.print(t); Serial.print("  PWM: "); Serial.println(pwm);
  delay(500);
}`,'Mulai, lalu naikkan 🌡 Suhu di atas 26: kipas berputar makin cepat seiring suhu.']];
$('#pj').innerHTML='<option value="">📂 Pilih proyek…</option>'+PJ.map((q,i)=>`<option value="${i}">${i+1}. ${q[0]}</option>`).join('');
function loadP(i){if(i==='')return;stop();const q=PJ[i];mut(()=>{ST={c:[{id:1,t:'uno',x:15,y:0,z:-26,r:2}],w:[],n:2,code:q[3],pj:+i};q[1].forEach(a=>ST.c.push({id:ST.n++,t:a[0],x:a[1],z:a[2],y:D[a[0]].sm?BY:0,r:a[3]||0,p:a[4]}));q[2].forEach(w=>ST.w.push({a:w[0],b:w[1],c:autoC(w[0],w[1])}));sel=selW=null});$('#code').value=q[3];hi();$('#pj').value='';toast('Proyek dimuat: '+q[0])}
function compile(src){const fn=[];let c=src.replace(/\/\/.*$/gm,'').replace(/\/\*[\s\S]*?\*\//g,'').replace(/#include.*$/gm,'').replace(/#define\s+(\w+)\s+(.+)$/gm,'const $1=$2;');
c=c.replace(/\b(?:const |unsigned )*(?:int|long|float|double|byte|bool|boolean|char|String|uint8_t|void)\s+(\w+)\s*\(([^)]*)\)\s*\{/g,(m,n,pr)=>{fn.push(n);return 'async function '+n+'('+pr.replace(/\b(?:const |unsigned )*(?:int|long|float|double|byte|bool|boolean|char|String|uint8_t)\s+/g,'').replace(/&/g,'')+'){'});
c=c.replace(/\b(?:const |unsigned )*(?:int|long|float|double|byte|bool|boolean|char|String|uint8_t)\s+(\w+)/g,'let $1').replace(/&Wire\b/g,'Wire').replace(/\b(Servo|DHT|LiquidCrystal_I2C|Adafruit_SSD1306)\s+(\w+)\s*(?:\(([^)]*)\))?\s*;/g,(m,k,n,a)=>'let '+n+'=new '+k+'('+(a||'')+');');
fn.forEach(n=>{c=c.replace(new RegExp('(?<!function )\\b'+n+'\\(','g'),'await '+n+'(')});
return c.replace(/\bdelay\(/g,'await delay(').replace(/\bpulseIn\(/g,'await pulseIn(')}
const pn=p=>typeof p=='number'?(p>=14?'A'+(p-14):'D'+p):p,SP=()=>+$('#spd').value||1;
function out(x,nl){if(x===undefined)x='';if(typeof x=='number'){x=Number.isNaN(x)?'nan':Number.isInteger(x)?x:x.toFixed(2)}SB+=x+(nl?'\n':'');const e=$('#ser');e.textContent=SB.slice(-1500);e.scrollTop=1e9}
function api(){return{HIGH:1,LOW:0,OUTPUT:1,INPUT:0,INPUT_PULLUP:2,LED_BUILTIN:13,DHT11:11,DHT22:22,A0:'A0',A1:'A1',A2:'A2',A3:'A3',A4:'A4',A5:'A5',
pinMode(p,m){MODE[pn(p)]=m},digitalWrite(p,v){PS[pn(p)]=v?1:0;PW[pn(p)]=v?255:0;sync()},analogWrite(p,v){v=Math.max(0,Math.min(255,v));PS[pn(p)]=v>0?1:0;PW[pn(p)]=v;sync()},
digitalRead(p){const k=pn(p),x=E(),n=x.f(x.u+k);if(MODE[k]==1&&PS[k]!=null)return PS[k];if(x.hi.has(n))return 1;if(x.lo.has(n))return 0;if(ST.c.find(c=>c.t=='pir'&&x.f('C'+c.id+':OUT')==n&&x.pw(c,'VCC','GND')))return HW.pir?1:0;if(ST.c.find(c=>c.t=='joy'&&x.f('C'+c.id+':SW')==n&&x.pw(c,'VCC','GND')))return HW.jsw?0:1;return MODE[k]==2?1:0},
analogRead(p){const x=E(),n=x.f(x.u+pn(p));if(ST.c.find(c=>c.t=='pot'&&x.f('C'+c.id+':W')==n))return Math.round(HW.pot);const j=ST.c.find(c=>c.t=='joy'&&x.pw(c,'VCC','GND')&&(x.f('C'+c.id+':VRX')==n||x.f('C'+c.id+':VRY')==n));if(j)return Math.round(x.f('C'+j.id+':VRX')==n?HW.jx:HW.jy);if(ST.c.find(c=>c.t=='gas'&&x.pw(c,'VCC','GND')&&x.f('C'+c.id+':AO')==n))return Math.round(HW.gas);const q=ST.c.find(c=>(c.t=='fire'||c.t=='ldr')&&x.pw(c,'VCC','GND')&&x.f('C'+c.id+':AO')==n);if(q)return Math.round(HW[q.t]);return x.hi.has(n)?1023:0},
delay:ms=>{const id=RUN;return new Promise((r,j)=>setTimeout(()=>(RUN==id&&RUN)||!id?r():j(new Error('stopped')),Math.max(1,ms/SP())))},delayMicroseconds(){},millis:()=>Math.floor((performance.now()-T0)*SP()),
tone(p,f){PS[pn(p)]=1;FQ=f;sync()},noTone(p){PS[pn(p)]=0;sync()},
async pulseIn(p){const x=E(),n=x.f(x.u+pn(p)),h=ST.c.find(c=>c.t=='hc'&&x.f('C'+c.id+':ECHO')==n&&x.pw(c,'VCC','GND'));await A.delay(20);return h?Math.round(HW.dist*58):0},
map:(v,a,b,c,d)=>Math.trunc((v-a)*(d-c)/(b-a)+c),constrain:(v,a,b)=>Math.min(b,Math.max(a,v)),min:Math.min,max:Math.max,abs:Math.abs,random:(a,b)=>b==null?Math.floor(Math.random()*a):a+Math.floor(Math.random()*(b-a)),
Serial:{begin(){},print:x=>out(x,0),println:x=>out(x,1)},Servo:class{attach(p){this.p=pn(p)}write(a){SV[this.p]=a;sync()}},
LiquidCrystal_I2C:class{init(){}begin(){}backlight(){LCDS.bl=1;vis()}noBacklight(){LCDS.bl=0;vis()}clear(){LCDS.r=[Array(16).fill(' '),Array(16).fill(' ')];LCDS.cx=LCDS.cy=0;vis()}setCursor(c,r){LCDS.cx=c;LCDS.cy=r}print(x){lcdW(x)}write(x){lcdW(x)}},
Adafruit_SSD1306:class{constructor(){this.s=1;this.cx=0;this.cy=0;this.fg=oc(1)}begin(){return true}clearDisplay(){OLB.fillStyle='#000';OLB.fillRect(0,0,128,64);this.cx=this.cy=0}display(){OLS.clearRect(0,0,128,64);OLS.drawImage(OLBC,0,0);vis()}setTextSize(s){this.s=s}setTextColor(c){this.fg=oc(c)}setCursor(x,y){this.cx=x;this.cy=y}
print(x){OLB.fillStyle=this.fg;OLB.font=(8*this.s)+'px monospace';OLB.textBaseline='top';for(const ch of fmt(x)){if(ch=='\n'||this.cx+6*this.s>128){this.cx=0;this.cy+=8*this.s;if(ch=='\n')continue}OLB.fillText(ch,this.cx,this.cy);this.cx+=6*this.s}}println(x){this.print(x===undefined?'':x);this.print('\n')}
drawPixel(x,y,c){OLB.fillStyle=oc(c);OLB.fillRect(x,y,1,1)}fillRect(x,y,w,h,c){OLB.fillStyle=oc(c);OLB.fillRect(x,y,w,h)}drawRect(x,y,w,h,c){OLB.strokeStyle=oc(c);OLB.lineWidth=1;OLB.strokeRect(x+.5,y+.5,w-1,h-1)}drawLine(a,b,x,y,c){OLB.strokeStyle=oc(c);OLB.lineWidth=1;OLB.beginPath();OLB.moveTo(a+.5,b+.5);OLB.lineTo(x+.5,y+.5);OLB.stroke()}
drawCircle(x,y,r,c){OLB.strokeStyle=oc(c);OLB.lineWidth=1;OLB.beginPath();OLB.arc(x+.5,y+.5,r,0,6.2832);OLB.stroke()}fillCircle(x,y,r,c){OLB.fillStyle=oc(c);OLB.beginPath();OLB.arc(x+.5,y+.5,r,0,6.2832);OLB.fill()}},
F:x=>x,Wire:{begin(){}},SSD1306_SWITCHCAPVCC:2,SSD1306_WHITE:1,SSD1306_BLACK:0,WHITE:1,BLACK:0,
DHT:class{constructor(p){this.p=pn(p)}begin(){}rd(k){const x=E(),d=ST.c.find(c=>c.t=='dht'&&x.f('C'+c.id+':DAT')==x.f(x.u+this.p)&&x.pw(c,'VCC','GND'));return d?HW[k]:NaN}readTemperature(){return this.rd('temp')}readHumidity(){return this.rd('hum')}}}}
function E(){const U=ST.c.find(c=>c.t=='uno');if(!U)return null;const{f}=nets(1),u='C'+U.id+':',hi=new Set([f(u+'5V'),f(u+'3V3')]),lo=new Set([f(u+'GND1')]);for(const k in PS)PS[k]?hi.add(f(u+k)):lo.add(f(u+k));return{f,hi,lo,u,pw:(c,v,g)=>hi.has(f('C'+c.id+':'+v))&&lo.has(f('C'+c.id+':'+g))}}
function sync(){const e=E();if(!e)return;ST.c.forEach(c=>{const n=q=>e.f('C'+c.id+':'+q),h=q=>e.hi.has(n(q)),l=q=>e.lo.has(n(q));if(c.t=='led'){c.on=h('A')&&l('K');c.lvl=c.on?duty(e,n('A')):0}else if(c.t=='buz')c.on=h('+')&&l('-');else if(c.t=='rly')c.on=e.pw(c,'VCC','GND')&&h('IN');else if(c.t=='rgb'){c.rgb=l('K')?['R','G','B'].map(q=>duty(e,n(q))):[0,0,0];c.on=c.rgb.some(x=>x>0)}else if(c.t=='dc'){c.spd=e.pw(c,'VCC','GND')?duty(e,n('IN1'))-duty(e,n('IN2')):0;c.on=c.spd!=0}else if(c.t=='lcd'||c.t=='oled')c.on=i2c(e,c,n);else if(c.t=='srv'){const k=Object.keys(SV).find(k=>n('SIG')==e.f(e.u+k));c.ang=k&&e.pw(c,'VCC','GND')?SV[k]:null}});snd(ST.c.some(c=>c.t=='buz'&&c.on));vis()}
function vis(){ST.c.forEach(c=>{const g=CM[c.id],u=g&&g.userData;if(!u)return;if(u.lens)u.lens.emissiveIntensity=c.on?.3+2.2*(c.lvl==null?1:c.lvl):.05;if(u.ring)u.ring.visible=!!c.on;if(u.halo){const on=!!c.on;u.halo.visible=on;if(on){const q=c.t=='rgb'&&c.rgb?c.rgb:null;if(q)u.halo.material.color.setRGB(Math.max(.2,q[0]),Math.max(.2,q[1]),Math.max(.2,q[2]));const lv=c.t=='rgb'?Math.max(0,...(c.rgb||[0])):(c.lvl==null?1:c.lvl);u.halo.material.opacity=.3+.6*Math.max(lv,.15)}}if(u.horn&&c.ang!=null)u.horn.rotation.y=-c.ang*Math.PI/180;if(u.lamp)u.lamp.material.color.setHex(c.on?0x2cff9a:0x174d33);if(u.dome)u.dome.material.color.setHex(HW.pir&&RUN?0xffd966:0xf2f2f2);if(u.knob)u.knob.rotation.y=HW.pot/1023*4.7-2.35;if(u.cap)u.cap.position.y=c.down?1.4:1.85;if(u.rgbm){const q=c.on&&c.rgb?c.rgb:[0,0,0];u.rgbm.emissive.setRGB(q[0],q[1],q[2]);u.rgbm.color.setRGB(.55+q[0]*.45,.55+q[1]*.45,.55+q[2]*.45);u.rgbm.emissiveIntensity=c.on?2.2:0}if(u.lcdc)drawLCD(u.lcdc,!!c.on);if(u.oc)drawOLED(u.oc,!!c.on)})}
function snd(on){try{if(on&&!OSC){AC=AC||new AudioContext();OSC=AC.createOscillator();const g=AC.createGain();g.gain.value=.04;OSC.frequency.value=FQ||880;OSC.connect(g);g.connect(AC.destination);OSC.start()}else if(!on&&OSC){OSC.stop();OSC=null}}catch(e){}}
async function start(){stop();A=api();let P;try{P=new Function(...Object.keys(A),compile($('#code').value)+';return{setup:typeof setup==="function"?setup:null,loop:typeof loop==="function"?loop:null}')(...Object.values(A))}catch(e){SB='';return out('❌ Error kompilasi: '+e.message,1)}
if(!E())return toast('Tambahkan Arduino Uno dulu',1);const id=RUN=++RID;T0=performance.now();PS={};PW={};MODE={};SV={};SB='';devReset();out('▶ Simulasi berjalan…',1);sync();
try{if(P.setup)await P.setup();while(RUN==id){if(P.loop)await P.loop();await A.delay(1)}}catch(e){if(RUN==id){out('❌ Error runtime: '+e.message,1);stop()}}}
function stop(){if(RUN)out('■ Dihentikan',1);RUN=0;PS={};PW={};SV={};ST.c.forEach(c=>{c.on=0;c.down=0;c.ang=null;c.spd=0;c.lvl=0;c.rgb=null});snd(0);vis()}
function hi(){const v=$('#code').value;ST.code=v;try{localStorage.setItem('sim3d',JSON.stringify(ST))}catch(e){}$('#hl').innerHTML=v.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/(\/\/.*)|("[^"\n]*")|\b(void|int|long|float|if|else|for|while|const|byte|bool|String|return|true|false|HIGH|LOW|OUTPUT|INPUT|INPUT_PULLUP|include|Servo|DHT)\b|\b(\d+)\b/g,(m,c,s,k,n)=>c?`<span class='cm'>${c}</span>`:s?`<span class='s2'>${s}</span>`:k?`<span class='k'>${k}</span>`:`<span class='n'>${n}</span>`)+'\n'}
function tg(){const d=$('#dock');d.style.display=d.style.display=='grid'?'none':'grid'}
$('#dock').innerHTML=`<div class='ed'><pre id='hl'></pre><textarea id='code' spellcheck='false' oninput='hi()' onscroll='hl.scrollTop=this.scrollTop;hl.scrollLeft=this.scrollLeft'></textarea></div><div id='dr'><button class='on' onclick='start()'>▶ Mulai</button> <button onclick='stop()'>■ Stop</button> <select id='spd'><option value='1'>1x</option><option value='4'>4x</option><option value='10'>10x</option></select><div style='margin:6px 0;line-height:1.9'>📏 Jarak <input type='range' min='2' max='400' value='50' oninput='HW.dist=+this.value'><br>🌡 Suhu <input type='range' min='0' max='50' value='24' oninput='HW.temp=+this.value'><br>💧 Lembab <input type='range' min='0' max='100' value='60' oninput='HW.hum=+this.value'><br>🎚 Potensio <input type='range' min='0' max='1023' value='512' oninput='HW.pot=+this.value;vis()'><br><label><input type='checkbox' onchange='HW.pir=this.checked?1:0;vis()'> Gerakan PIR</label><br>☁️ Gas <input type='range' min='0' max='1023' value='150' oninput='HW.gas=+this.value;vis()'><br>🕹 Joy X <input type='range' min='0' max='1023' value='512' oninput='HW.jx=+this.value;vis()'><br>🕹 Joy Y <input type='range' min='0' max='1023' value='512' oninput='HW.jy=+this.value;vis()'><br><label><input type='checkbox' onchange='HW.jsw=this.checked?1:0;vis()'> Tombol joystick</label><br>🔥 Api <input type='range' min='0' max='1023' value='0' oninput='HW.fire=+this.value;vis()'><br>☀️ Cahaya <input type='range' min='0' max='1023' value='700' oninput='HW.ldr=+this.value'></div><pre id='ser'></pre></div>`;
$('#code').value=ST.code||PJ[0][3];hi();
// ---- stage 4: Joystick, Sensor Gas, Api, LDR
Object.assign(D,{gas:{n:'Sensor Gas MQ-2',pins:[['VCC',-1,3.4,.8],['GND',0,3.4,.8],['AO',1,3.4,.8]]},joy:{n:'Joystick',pins:[['GND',-2,3.4,.8],['VCC',-1,3.4,.8],['VRX',0,3.4,.8],['VRY',1,3.4,.8],['SW',2,3.4,.8]]}});IC.gas='☁️';IC.joy='🕹️';
{const m3=model3;model3=function(g,t,c){m3(g,t,c);const U=g.userData;
if(t=='gas'){box(g,7,.4,7.4,0x1565c0,0,.6,0);cyl(g,1.9,2.2,0xb9bec6,0,1.9,-.6,0,.9,.3);cyl(g,1.5,.2,0x555555,0,3.05,-.6);U.gl=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,.4,8),new THREE.MeshBasicMaterial({color:0x4d1717}));U.gl.position.set(2.6,1,2);g.add(U.gl)}
if(t=='joy'){box(g,7,.4,7.4,0x2b2f36,0,.6,0);box(g,4.4,1.4,4.4,0x1a1a1a,0,1.3,-.4);U.stk=new THREE.Group();U.stk.position.set(0,2,-.4);cyl(U.stk,.35,2,0xcccccc,0,1,0,0,.8,.3);cyl(U.stk,1.1,.8,0xd32f2f,0,2.2,0);g.add(U.stk)}}}
{const v0=vis;vis=function(){v0();ST.c.forEach(c=>{const u=CM[c.id]&&CM[c.id].userData;if(!u)return;if(u.stk){u.stk.rotation.z=-(HW.jx-512)/512*.45;u.stk.rotation.x=(HW.jy-512)/512*.45;u.stk.position.y=HW.jsw?1.6:2}if(u.gl)u.gl.material.color.setHex(HW.gas>600&&RUN?0xff3b30:0x4d1717)})}}
Object.assign(D,{fire:{n:'Sensor Api',pins:[['VCC',-1,3.4,.8],['GND',0,3.4,.8],['AO',1,3.4,.8]]},ldr:{n:'Sensor Cahaya LDR',pins:[['VCC',-1,3.4,.8],['GND',0,3.4,.8],['AO',1,3.4,.8]]}});IC.fire='🔥';IC.ldr='☀️';
{const m4=model3;model3=function(g,t,c){m4(g,t,c);const U=g.userData;
if(t=='fire'){box(g,7,.4,7.4,0xb71c1c,0,.6,0);cyl(g,1,1.6,0x222222,0,1.4,-.6);U.fl=new THREE.Mesh(new THREE.ConeGeometry(.9,2.4,16),new THREE.MeshBasicMaterial({color:0xff7a00}));U.fl.position.set(0,3.4,-.6);U.fl.visible=false;g.add(U.fl)}
if(t=='ldr'){box(g,7,.4,7.4,0x2f6f4f,0,.6,0);cyl(g,1.7,.3,0xc77b2b,0,.9,-.6);cyl(g,1.2,.1,0x7b4a1e,0,1.1,-.6)}}}
{const v1=vis;vis=function(){v1();ST.c.forEach(c=>{const u=CM[c.id]&&CM[c.id].userData;if(u&&u.fl)u.fl.visible=HW.fire>500&&!!RUN})}}
PJ.push(['Alarm Api',[['fire',10,22,0],['buz',20,-3,0]],[['C2:VCC','C1:5V'],['C2:GND','C1:GND1'],['C2:AO','C1:A0'],['C1:D7','H:20,-5'],['H:23,-5','C1:GND2']],`void setup(){ pinMode(7,OUTPUT); Serial.begin(9600); }
void loop(){
  int f = analogRead(A0);
  Serial.print("Api: "); Serial.println(f);
  if(f > 500){ tone(7,1500); } else { noTone(7); }
  delay(200);
}`,'Mulai, lalu geser slider 🔥 Api di atas 500: api 3D muncul dan buzzer berbunyi.'],
['Lampu Otomatis (LDR)',[['ldr',10,22,0],['led',10,-3,0],['res',7,-2,0]],[['C2:VCC','C1:5V'],['C2:GND','C1:GND1'],['C2:AO','C1:A0'],['C1:D13','H:7,-5'],['H:10,-5','C1:GND2']],`void setup(){ pinMode(13,OUTPUT); Serial.begin(9600); }
void loop(){
  int cahaya = analogRead(A0);
  Serial.println(cahaya);
  if(cahaya < 300){ digitalWrite(13,HIGH); } else { digitalWrite(13,LOW); }
  delay(200);
}`,'Mulai, lalu turunkan slider ☀️ Cahaya di bawah 300 (gelap): LED menyala otomatis.']);
PJ.push(['Alarm Gas MQ-2',[['gas',10,22,0],['buz',20,-3,0]],[['C2:VCC','C1:5V'],['C2:GND','C1:GND1'],['C2:AO','C1:A0'],['C1:D7','H:20,-5'],['H:23,-5','C1:GND2']],`void setup(){ pinMode(7,OUTPUT); Serial.begin(9600); }
void loop(){
  int g = analogRead(A0);
  Serial.print("Gas: "); Serial.println(g);
  if(g > 600){ tone(7,1200); } else { noTone(7); }
  delay(200);
}`,'Mulai, lalu geser slider ☁️ Gas di atas 600: buzzer berbunyi dan lampu sensor merah.'],
['Joystick + Servo',[['joy',12,22,0],['srv',26,22,0]],[['C2:VCC','C1:5V'],['C2:GND','C1:GND1'],['C2:VRX','C1:A0'],['C2:SW','C1:D2'],['C3:VCC','C1:5V'],['C3:GND','C1:GND2'],['C3:SIG','C1:D9']],`#include <Servo.h>
Servo s;
void setup(){ s.attach(9); pinMode(2,INPUT_PULLUP); Serial.begin(9600); }
void loop(){
  int x = analogRead(A0);
  int angle = map(x, 0, 1023, 0, 180);
  if(digitalRead(2) == LOW){ angle = 90; }
  s.write(angle);
  Serial.println(angle);
  delay(100);
}`,'Mulai, lalu geser 🕹 Joy X: servo mengikuti. Centang Tombol joystick untuk mengembalikan servo ke 90°.']);
$('#pj').innerHTML='<option value="">📂 Pilih proyek…</option>'+PJ.map((q,i)=>`<option value="${i}">${i+1}. ${q[0]}</option>`).join('');
// ---- inventory
$('#inv').innerHTML='<b>Komponen</b><br><br>'+Object.entries(D).map(([k,d])=>`<div class="it" draggable="true" ondragstart="event.dataTransfer.setData('t','${k}')" onclick="add('${k}')">${IC[k]||'🔹'} ${d.n}</div>`).join('')+'<div class="soon">Segera: Stepper, Keypad</div>';
// ---- interaction
const rc=new THREE.Raycaster(),mv=new THREE.Vector2(),pl=new THREE.Plane(V(0,1,0),0);
function ray(e){const r=cv.getBoundingClientRect();mv.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);rc.setFromCamera(mv,cam)}
function pick(){const h=rc.intersectObjects([...PK,HOLE])[0];if(!h)return null;return h.object===HOLE?'H:'+HOLES[h.instanceId][0]+','+HOLES[h.instanceId][1]:h.object.userData.node}
cv.addEventListener('pointerdown',e=>{dn={x:e.clientX,y:e.clientY};if(mode!='sel')return;ray(e);const h=rc.intersectObjects(Object.values(CM),true)[0];if(!h)return;let o=h.object;while(o&&o.userData.cid==null)o=o.parent;const c=ST.c.find(c=>c.id==o.userData.cid),p=V(0,0,0);rc.ray.intersectPlane(pl,p);if(RUN&&c.t=='btn'){c.down=1;ctrl.enabled=false;sync();return}sel=c.id;selW=null;drag={id:c.id,ox:p.x-c.x,oz:p.z-c.z,moved:false};ctrl.enabled=false},true);
cv.addEventListener('pointermove',e=>{ray(e);if(drag){const p=V(0,0,0);if(!rc.ray.intersectPlane(pl,p))return;const c=ST.c.find(c=>c.id==drag.id),nx=Math.round(p.x-drag.ox),nz=Math.round(p.z-drag.oz);drag.nx=nx;drag.nz=nz;drag.moved=true;drag.y=D[c.t].sm&&inBB(nx,nz)?BY:0;CM[c.id].position.set(nx,drag.y,nz);if(bh)bh.update();return}
const n=pick(),t=$('#tip');if(n){hv.position.copy(wp(n));hv.visible=true;t.textContent=lab(n);t.style.display='block';t.style.left=e.offsetX+14+'px';t.style.top=e.offsetY+14+'px'}else{hv.visible=false;t.style.display='none'}});
cv.addEventListener('pointerup',e=>{ctrl.enabled=true;const d=drag;drag=null;ST.c.forEach(c=>{if(c.down){c.down=0;if(RUN)sync()}});
if(d&&d.moved){const c=ST.c.find(c=>c.id==d.id);mut(()=>{c.x=d.nx;c.z=d.nz;c.y=d.y});return}
if(Math.hypot(e.clientX-dn.x,e.clientY-dn.y)>5)return;ray(e);
if(mode=='wire'){const n=pick();if(!n)return;if(!first){first=n;mk.position.copy(wp(n));mk.visible=true;toast('Titik awal: '+lab(n)+' → pilih titik tujuan')}else if(n!=first){const a=first;first=null;mk.visible=false;addWire(a,n)}return}
if(d){rebuild();return}const wh=rc.intersectObjects(WM)[0];sel=null;selW=wh?wh.object.userData.wi:null;rebuild()});
cv.addEventListener('dragover',e=>e.preventDefault());cv.addEventListener('drop',e=>{e.preventDefault();const t=e.dataTransfer.getData('t');if(!t)return;ray(e);const p=V(0,0,0);rc.ray.intersectPlane(pl,p);add(t,Math.round(p.x),Math.round(p.z))});
addEventListener('keydown',e=>{if(/INPUT|SELECT/.test(e.target.tagName))return;if(e.key=='Delete'||e.key=='Backspace')del();else if(e.key=='r'||e.key=='R')rot();else if(e.key=='Escape'){first=null;mk.visible=false}else if(e.ctrlKey&&e.key=='z'){e.preventDefault();undo()}else if(e.ctrlKey&&e.key=='y'){e.preventDefault();redo()}});
function fit(){const s=$('#stage');if(!s||s.clientWidth<2||s.clientHeight<2)return;R.setSize(s.clientWidth,s.clientHeight,false);cam.aspect=s.clientWidth/Math.max(1,s.clientHeight);cam.updateProjectionMatrix()}
new ResizeObserver(fit).observe($('#stage'));initQ();rebuild();
(function loop(){requestAnimationFrame(loop);const k=1+.2*Math.sin(performance.now()/180);GM.forEach(m=>m.scale.set(k,k,k));ctrl.update();spin();R.render(scene,cam)})();

const _presetParam = new URLSearchParams(location.search).get('preset');
if (_presetParam !== null && _presetParam !== '' && PJ[+_presetParam]) {
  loadP(_presetParam);
}
