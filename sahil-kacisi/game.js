/* Sahil Kaçışı — Kıpır'ın sahil koşusu  (Three.js r128) */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, rnd=(a,b)=>a+Math.random()*(b-a), ri=(a,b)=>Math.floor(rnd(a,b+1)), pick=a=>a[Math.floor(Math.random()*a.length)];
const C=h=>new THREE.Color(h).convertSRGBToLinear();
const LANES=[-2.5,0,2.5], SEG=24, NSEG=7;

/* ---------------- KAYIT ---------------- */
const KEY='sahilKacisi_v1';
function dayKey(d){d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function yesterdayKey(){const d=new Date();d.setDate(d.getDate()-1);return dayKey(d)}
function hashStr(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const DEF=()=>({char:'kipir',shell:0,best:0,runs:0,mult:1,skins:['klasik'],skin:'klasik',tickets:{doktor:0,kaykay:0},day:null,login:{last:null,streak:0,claimed:null},sound:true,music:true,firstRun:true,totalShell:0,bestDist:0});
let S=DEF();
try{const r=JSON.parse(localStorage.getItem(KEY)||'null');if(r)S=Object.assign(DEF(),r)}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}

/* ---------------- GÜNLÜK GÖREVLER ---------------- */
const TASKS=[
 {id:'kabuk_tek',t:n=>`Tek koşuda ${n} kabuk topla`,ns:[40,70,110,160],r:60,run:true},
 {id:'mesafe_tek',t:n=>`Tek koşuda ${n} metre koş`,ns:[400,800,1300,2000],r:70,run:true},
 {id:'puan_tek',t:n=>`Tek koşuda ${n} puan yap`,ns:[1500,3000,6000,10000],r:80,run:true},
 {id:'atla',t:n=>`${n} kere engelin üstünden atla`,ns:[10,20,35],r:60},
 {id:'kay',t:n=>`${n} kere tabelanın altından kay`,ns:[4,8,14],r:60},
 {id:'terlik',t:n=>`${n} terlikten kaç`,ns:[3,5,8],r:70},
 {id:'guc',t:n=>`${n} güçlendirici topla`,ns:[2,4,6],r:60},
 {id:'kosu',t:n=>`${n} koşu yap`,ns:[3,5,8],r:50},
 {id:'kabuk_top',t:n=>`Bugün toplam ${n} kabuk topla`,ns:[150,300,500],r:80},
 {id:'doktor',t:n=>`Doktor Uğur Böceği'ni ${n} kez çağır`,ns:[1,2],r:60},
 {id:'kaydi',t:n=>`${n} kere su birikintisinde kay`,ns:[3,6,10],r:50}
];
function ensureDay(){
  const k=dayKey();
  if(S.day&&S.day.key===k)return;
  const R=rng(hashStr(k+'sk'));const lvl=Math.min(3,Math.floor((S.mult-1)/2));
  const pool=TASKS.slice();const tasks=[];
  while(tasks.length<3){const i=Math.floor(R()*pool.length);const T=pool.splice(i,1)[0];const n=T.ns[Math.min(T.ns.length-1,lvl+Math.floor(R()*2))];tasks.push({id:T.id,n,p:0,done:false})}
  const W=R();
  S.day={key:k,tasks,freeRevive:true,chest:false,setDone:false,weather:W<0.5?'gunes':W<0.75?'ruzgar':'yagmur'};
  save();
}
function taskDef(id){return TASKS.find(t=>t.id===id)}
function taskEv(id,val,isMax){
  ensureDay();
  for(const t of S.day.tasks){
    if(t.id!==id||t.done)continue;
    t.p=isMax?Math.max(t.p,val):t.p+val;
    if(t.p>=t.n){t.p=t.n;t.done=true;const r=taskDef(id).r;S.shell+=r;toast(`✅ Görev tamam! +${r} 🐚`);sfx('task');
      if(S.day.tasks.every(x=>x.done)&&!S.day.setDone){S.day.setDone=true;S.mult++;setTimeout(()=>toast(`🎉 Bugünün tüm görevleri bitti! Çarpan x${S.mult}`),1600)}}
  }
  save();
}

/* ---------------- KIYAFETLER ---------------- */
const SKINS=[
 {id:'klasik',n:'Klasik Kıpır',price:0,body:'#7a3f1c',wing:'#9c5326',ring:'#ffd23f',strip:'#ff4b3e',e:'🪲'},
 {id:'pembe',n:'Pembiş',price:600,body:'#e2558f',wing:'#ff7fb0',ring:'#ffffff',strip:'#ff2e88',e:'🌸'},
 {id:'gece',n:'Gece Kıpırı',price:900,body:'#3b2a6b',wing:'#5b3ea6',ring:'#25e0d3',strip:'#ffffff',e:'🌙'},
 {id:'karpuz',n:'Karpuz',price:1200,body:'#2e8b57',wing:'#3cb371',ring:'#ff4b5c',strip:'#1d1d1d',e:'🍉'},
 {id:'buz',n:'Buzlu',price:1600,body:'#6fb8d9',wing:'#a6dcf0',ring:'#ffffff',strip:'#3ec1d3',e:'🧊'},
 {id:'altin',n:'Altın Kıpır',price:3000,body:'#b8860b',wing:'#e0b23a',ring:'#fff1a8',strip:'#ff7a2f',e:'👑',metal:true}
];

/* ---------------- SES ---------------- */
let AC=null, master=null, musicGain=null, voiceSrc=null;const VB={};
const VOICES=['kaza_doktor','annemi_arayin','bu_bank','ben_daha_gencim','yasiyorum','hadi_kacin','terlik_geliyor','kipir_geldi'];
const VTXT={kaza_doktor:'Aaaa! Adam ölüyor! Doktor yok mu?!',annemi_arayin:'Annemi arayın…',bu_bank:'Bu bank buraya ne zaman kondu?!',ben_daha_gencim:'Ben daha gençtim…',yasiyorum:'Yaşıyorum! Yaşıyorum!',hadi_kacin:'Hadi kaçııın!',terlik_geliyor:'Terlik geliyor!',kipir_geldi:'Kıpır geldi, yol verin!'};
function initAudio(){
  if(AC){if(AC.state==='suspended')AC.resume();return}
  try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  master=AC.createGain();master.gain.value=0.9;master.connect(AC.destination);
  musicGain=AC.createGain();musicGain.gain.value=S.music?0.22:0;musicGain.connect(master);
  VOICES.forEach(n=>fetch('ses/'+n+'.mp3').then(r=>r.arrayBuffer()).then(b=>AC.decodeAudioData(b)).then(buf=>VB[n]=buf).catch(()=>{}));
  startMusic();
}
function sfxOn(){return S.sound&&AC}
function tone(f,d,type,vol,f2,delay){if(!sfxOn())return;const t=AC.currentTime+(delay||0);const o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(vol||0.2,t);g.gain.exponentialRampToValueAtTime(0.001,t+d);o.connect(g);g.connect(master);o.start(t);o.stop(t+d+0.02)}
let noiseBuf=null;
function noise(d,vol,fq,delay){if(!sfxOn())return;if(!noiseBuf){noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const a=noiseBuf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
  const t=AC.currentTime+(delay||0);const s=AC.createBufferSource();s.buffer=noiseBuf;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=fq||1200;f.Q.value=0.8;const g=AC.createGain();g.gain.setValueAtTime(vol||0.2,t);g.gain.exponentialRampToValueAtTime(0.001,t+d);s.connect(f);f.connect(g);g.connect(master);s.start(t);s.stop(t+d)}
let coinCombo=0,coinT=0;
function sfx(n){if(!sfxOn())return;switch(n){
  case'jump':tone(320,0.18,'square',0.08,720);break;
  case'slide':noise(0.25,0.15,900);break;
  case'lane':tone(500,0.05,'triangle',0.05,620);break;
  case'coin':{coinCombo=(performance.now()-coinT<400)?Math.min(coinCombo+1,10):0;coinT=performance.now();const f=880*Math.pow(1.06,coinCombo);tone(f,0.12,'sine',0.12);tone(f*1.5,0.1,'sine',0.06,null,0.04);break}
  case'power':[523,659,784,1046].forEach((f,i)=>tone(f,0.15,'square',0.07,null,i*0.07));break;
  case'crash':noise(0.35,0.4,300);tone(180,0.4,'sawtooth',0.12,60);break;
  case'stumble':tone(300,0.25,'triangle',0.15,120);noise(0.1,0.15,600);break;
  case'click':tone(700,0.05,'triangle',0.06);break;
  case'task':[784,988,1175,1568].forEach((f,i)=>tone(f,0.18,'triangle',0.09,null,i*0.09));break;
  case'chest':[392,523,659,784,1046,1318].forEach((f,i)=>tone(f,0.2,'square',0.06,null,i*0.08));break;
  case'whoosh':noise(0.3,0.12,1500);break;
  case'splash':noise(0.4,0.2,2200);tone(900,0.2,'sine',0.05,300);break;
  case'doktor':[660,880,660,880].forEach((f,i)=>tone(f,0.12,'sine',0.08,null,i*0.13));break;
}}
let bubbleT=0;
function voice(n,showBubble){
  const ch=(typeof curChar==='function')?curChar():null;
  if(ch&&ch.id!=='kipir'){
    if(n==='kaza_doktor'||n==='annemi_arayin'||n==='bu_bank'||n==='ben_daha_gencim'){say(pick(ch.hit),2.4);sfx('crash');return}
    const alt={yasiyorum:'Yaşıyorum! Yaşıyorum!',hadi_kacin:'Hadi kaçııın!',kipir_geldi:ch.n+' geldi, yol verin!',terlik_geliyor:'Terlik geliyor!'};
    if(showBubble!==false)say(alt[n]||VTXT[n],G.state==='run'?1.2:2.4);return}
  if(showBubble!==false)say(VTXT[n],G.state==='run'?1.2:2.4);
  if(!S.sound||!AC||!VB[n])return;
  try{if(voiceSrc)voiceSrc.stop()}catch(e){}
  const s=AC.createBufferSource();s.buffer=VB[n];const g=AC.createGain();g.gain.value=1.15;s.connect(g);g.connect(master);s.start();voiceSrc=s;
}
// basit plaj müziği
let musicTimer=null,mStep=0,mNext=0;
function startMusic(){
  if(musicTimer)return;
  const BPM=112,st=60/BPM/2;
  const chords=[[261.6,329.6,392],[220,261.6,329.6],[174.6,220,261.6],[196,246.9,293.7]];
  const mel=[0,2,1,2,0,1,2,1, 0,2,1,0,2,1,0,1];
  mNext=AC.currentTime+0.1;
  musicTimer=setInterval(()=>{
    if(!AC)return;
    while(mNext<AC.currentTime+0.3){
      const bar=Math.floor(mStep/8)%4,ch=chords[bar],s8=mStep%8,t=mNext;
      const pl=(f,d,v,ty)=>{const o=AC.createOscillator(),g=AC.createGain();o.type=ty;o.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(0.001,t+d);o.connect(g);g.connect(musicGain);o.start(t);o.stop(t+d+0.02)};
      if(s8===0||s8===3||s8===6)pl(ch[0]/2,0.35,0.5,'sine');
      if(s8%2===1)pl(ch[(s8>>1)%3]*2,0.18,0.16,'triangle');
      const m=mel[mStep%16];if(mStep%2===0)pl(ch[m]*(mStep%16<8?2:4),0.22,0.12,'square');
      mNext+=st;mStep++;
    }
  },100);
}
function setMusic(on){S.music=on;save();if(musicGain)musicGain.gain.value=on?0.22:0}

/* ---------------- FIREBASE SAYAÇ ---------------- */
let FA=null;
function initAnalytics(){
  const cfg=window.FIREBASE_CONFIG;if(!cfg||!cfg.apiKey)return;
  const ld=src=>new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;document.head.appendChild(s)});
  ld('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js').then(()=>ld('https://www.gstatic.com/firebasejs/10.12.2/firebase-analytics-compat.js')).then(()=>{
    firebase.initializeApp(cfg);FA=firebase.analytics();FA.logEvent('oyun_acildi',{oyun:'sahil_kacisi'});
  }).catch(()=>{});
}
function logEv(n,p){try{if(FA)FA.logEvent(n,Object.assign({oyun:'sahil_kacisi'},p||{}))}catch(e){}}

/* ---------------- THREE KURULUM ---------------- */
const canvas=$('c');
const R=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
R.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));
R.outputEncoding=THREE.sRGBEncoding;
const scene=new THREE.Scene();
const cam=new THREE.PerspectiveCamera(62,1,0.1,260);
const hemi=new THREE.HemisphereLight(C('#dff6ff'),C('#c9a77a'),0.95);scene.add(hemi);
const sun=new THREE.DirectionalLight(C('#fff2d6'),0.85);sun.position.set(-6,14,6);scene.add(sun);scene.add(sun.target);
scene.fog=new THREE.Fog(C('#bfe9ff'),70,190);
// gökyüzü
const skyCv=document.createElement('canvas');skyCv.width=4;skyCv.height=256;const skyCtx=skyCv.getContext('2d');
const skyTex=new THREE.CanvasTexture(skyCv);skyTex.encoding=THREE.sRGBEncoding;scene.background=skyTex;
function drawSky(top,mid,bot){const g=skyCtx.createLinearGradient(0,0,0,256);g.addColorStop(0,top);g.addColorStop(0.55,mid);g.addColorStop(1,bot);skyCtx.fillStyle=g;skyCtx.fillRect(0,0,4,256);skyTex.needsUpdate=true}
function resize(){const w=window.innerWidth,h=window.innerHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w/h<0.8?72:60;cam.updateProjectionMatrix()}
window.addEventListener('resize',resize);resize();

/* ---------------- MODELLER ---------------- */
const PCH=['kipir','kiskac','mirt','deniz','efe'];
const MODELS=[PCH.includes(S.char)?S.char:'kipir','teyze','doktor','insan_erkek','insan_erkek2','insan_erkek3','insan_kadin','insan_kadin2','insan_kadin3','bank','cop','palmiye','semsiye','sezlong','araba','scooter','bisiklet','misirci','tabela','lamba','kabuk','kaykay','simit_guc','dondurma','kova','zemin','kemer','pano','dukkan1','dukkan2','dukkan3','dukkan4','dukkan5'];
const T={};const matCache=new Map();
function toLambert(root){
  root.traverse(o=>{if(!o.isMesh)return;
    const conv=m=>{if(matCache.has(m.uuid))return matCache.get(m.uuid);
      const n=new THREE.MeshLambertMaterial({color:m.color.clone(),emissive:m.emissive?m.emissive.clone():new THREE.Color(0),name:m.name});
      if(m.emissiveIntensity!==undefined)n.emissiveIntensity=m.emissiveIntensity;
      if(/cam/.test(m.name)){n.emissive=C('#245a78');n.emissiveIntensity=0.35}
      matCache.set(m.uuid,n);return n};
    o.material=Array.isArray(o.material)?o.material.map(conv):conv(o.material);
    o.matrixAutoUpdate=true;
  });
}
function nd(obj,re){let f=null;obj.traverse(o=>{if(!f&&re.test(o.name))f=o});return f}
function recolor(obj,map,extra){ // map: prefix->hex  (yeni malzeme kopyaları)
  const made={};
  obj.traverse(o=>{if(!o.isMesh)return;
    const f=m=>{for(const k in map){if(m.name.startsWith(k)){const key=m.uuid+k;if(!made[key]){made[key]=m.clone();made[key].color=C(map[k]);if(extra)extra(made[key],k)}return made[key]}}return m};
    o.material=Array.isArray(o.material)?o.material.map(f):f(o.material)});
}
function loadOne(name,cb){new THREE.GLTFLoader().load('models/'+name+'.glb',g=>{const root=g.scene;toLambert(root);T[name]=root;cb&&cb()},undefined,()=>{cb&&cb()})}
function loadAll(cb){
  const L=new THREE.GLTFLoader();let n=0;
  MODELS.forEach(name=>L.load('models/'+name+'.glb',g=>{
    const root=g.scene;toLambert(root);T[name]=root;if(/^(kipir|kiskac|mirt|deniz|efe|insan_)/.test(name)){}else if(/^(teyze|doktor|kemer)$/.test(name))bakeRig(root);else bakeStatic(root);n++;$('loadBar').style.width=(n/MODELS.length*100)+'%';
    if(n===MODELS.length)cb();
  },undefined,e=>{console.error('model',name,e);n++;if(n===MODELS.length)cb()}));
}


/* ---------------- BİRLEŞTİRME (az çizim çağrısı) ---------------- */
const BMAT=new THREE.MeshLambertMaterial({vertexColors:true});
const _m4=new THREE.Matrix4(),_inv=new THREE.Matrix4(),_nm=new THREE.Matrix3(),_p=new THREE.Vector3();
function matCol(m,fn){let c=fn?fn(m):null;if(!c){c=m.color.clone();if(/cam/.test(m.name)){c.lerp(C('#dff4ff'),0.25)}else if(m.emissive&&m.emissiveIntensity>0){c.r=Math.min(1,c.r+m.emissive.r*m.emissiveIntensity*0.5);c.g=Math.min(1,c.g+m.emissive.g*m.emissiveIntensity*0.5);c.b=Math.min(1,c.b+m.emissive.b*m.emissiveIntensity*0.5)}}return c}
function mergeList(list,target,fn){
  target.updateMatrixWorld(true);_inv.copy(target.matrixWorld).invert();
  let nv=0,ni=0;for(const me of list){const g=me.geometry;nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count}
  const pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),col=new Float32Array(nv*3),idx=nv>65000?new Uint32Array(ni):new Uint16Array(ni);
  let vo=0,io=0;
  for(const me of list){const g=me.geometry,m=Array.isArray(me.material)?me.material[0]:me.material;
    _m4.multiplyMatrices(_inv,me.matrixWorld);_nm.getNormalMatrix(_m4);
    const pa=g.attributes.position,na=g.attributes.normal,c=matCol(m,fn);
    for(let i=0;i<pa.count;i++){_p.fromBufferAttribute(pa,i).applyMatrix4(_m4);pos[(vo+i)*3]=_p.x;pos[(vo+i)*3+1]=_p.y;pos[(vo+i)*3+2]=_p.z;
      if(na){_p.fromBufferAttribute(na,i).applyMatrix3(_nm).normalize();nor[(vo+i)*3]=_p.x;nor[(vo+i)*3+1]=_p.y;nor[(vo+i)*3+2]=_p.z}
      col[(vo+i)*3]=c.r;col[(vo+i)*3+1]=c.g;col[(vo+i)*3+2]=c.b}
    if(g.index){const a=g.index.array;for(let i=0;i<a.length;i++)idx[io+i]=a[i]+vo;io+=a.length}else{for(let i=0;i<pa.count;i++)idx[io+i]=vo+i;io+=pa.count}
    vo+=pa.count}
  const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.BufferAttribute(pos,3));bg.setAttribute('normal',new THREE.BufferAttribute(nor,3));bg.setAttribute('color',new THREE.BufferAttribute(col,3));bg.setIndex(new THREE.BufferAttribute(idx,1));bg.computeBoundingSphere();
  return new THREE.Mesh(bg,BMAT);
}
const keepSep=m=>{const mm=Array.isArray(m.material)?m.material[0]:m.material;return /isik/.test(mm.name)};
function bakeStatic(root,fn){
  root.updateMatrixWorld(true);const list=[],sep=[];
  root.traverse(o=>{if(o.isMesh)(keepSep(o)?sep:list).push(o)});
  if(!list.length)return root;
  const merged=mergeList(list,root,fn);
  _inv.copy(root.matrixWorld).invert();
  const seps=sep.map(o=>{const c=new THREE.Mesh(o.geometry,o.material);_m4.multiplyMatrices(_inv,o.matrixWorld);_m4.decompose(c.position,c.quaternion,c.scale);return c});
  while(root.children.length)root.remove(root.children[0]);
  root.add(merged);seps.forEach(c=>root.add(c));return root;
}
function bakeRig(root,fn){
  root.updateMatrixWorld(true);
  const isPivot=o=>!o.isMesh&&!/_m$/.test(o.name);
  const pivots=[];root.traverse(o=>{if(isPivot(o))pivots.push(o)});
  const jobs=[];
  for(const P of pivots){const list=[],rm=[];
    for(const ch of P.children){if(ch.isMesh){list.push(ch);rm.push(ch)}else if(/_m$/.test(ch.name)){ch.traverse(q=>{if(q.isMesh)list.push(q)});rm.push(ch)}}
    if(list.length)jobs.push({P,list,rm})}
  for(const j of jobs){const m=mergeList(j.list,j.P,fn);j.rm.forEach(r=>j.P.remove(r));j.P.add(m)}
  return root;
}
/* ---------------- RIG ---------------- */
function rigHuman(o){return{o,legL:nd(o,/^legL\d*$/),legR:nd(o,/^legR\d*$/),armL:nd(o,/^armL\d*$/),armR:nd(o,/^armR\d*$/),head:nd(o,/^head\d*$/),torso:nd(o,/^torso\d*$/)}}
function animWalk(r,t,amp,armAmp){
  const s=Math.sin(t);
  if(r.legL){r.legL.rotation.x=s*amp;r.legR.rotation.x=-s*amp}
  if(r.armL)r.armL.rotation.x=-s*(armAmp==null?amp:armAmp);
  if(r.armR&&!r.armRFixed)r.armR.rotation.x=s*(armAmp==null?amp:armAmp);
}
const HUMAN_PAL={shirt:['#3fa7f0','#ff6b6b','#ffd23f','#5fd47a','#ff8fc0','#b48cff','#ffffff','#ff9f43','#20c4b8'],pants:['#33415c','#2d6a4f','#6b4f3a','#1d3557','#e9c46a','#3d405b'],hair:['#2d1a0e','#5a2e14','#111111','#c68642','#e0b04a','#8d5524'],skin:['#f1c19a','#e0a36f','#c68642','#f6d1b0','#a86b42']};
const humanVariants={erkek:[],kadin:[]};
function makeHumanVariants(){
  const src={erkek:['insan_erkek','insan_erkek2','insan_erkek3'],kadin:['insan_kadin','insan_kadin2','insan_kadin3']};
  for(const g of['erkek','kadin'])for(const m of src[g])for(let i=0;i<3;i++){
    const o=T[m].clone(true);
    const pal=i===0?{}:{shirt:C(pick(HUMAN_PAL.shirt)),pants:C(pick(HUMAN_PAL.pants)),hair:C(pick(HUMAN_PAL.hair)),skin:C(pick(HUMAN_PAL.skin))};
    bakeRig(o,m=>{for(const k in pal)if(m.name.startsWith(k))return pal[k].clone();return null});
    humanVariants[g].push(o);
  }
}
function newHuman(g){g=g||pick(['erkek','kadin']);const o=pick(humanVariants[g]).clone(true);return rigHuman(o)}

/* ---------------- DÜNYA ---------------- */
const world=new THREE.Group();scene.add(world);
let segs=[];
const lampMats=[];let sea,seaGeo,seaBase,mountains,clouds=[];
const decorWalkers=[];const palms=[];let lampMat=null;
function makeBlob(r){const m=new THREE.Mesh(new THREE.CircleGeometry(r,16),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0.22,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=0.06;return m}
function buildSegment(i){
  const g=new THREE.Group();g.position.z=-i*SEG;
  const z=T.zemin.clone(true);g.add(z);
  // dükkan yuvaları
  g.userData.shopSlots=[];
  for(let k=0;k<3;k++){
    const slot=new THREE.Group();slot.position.set(16.6,0,-8+k*8);slot.rotation.y=Math.PI/2;
    for(let d=1;d<=5;d++){const s=T['dukkan'+d].clone(true);s.visible=false;slot.add(s)}
    g.add(slot);g.userData.shopSlots.push(slot);
  }
  // lambalar
  for(const lz of[-6,6]){const l=T.lamba.clone(true);l.position.set(4.35,0,lz);l.rotation.y=Math.PI/2;g.add(l)}
  // palmiyeler çim şeridinde
  for(const pz of[-11,0]){const p=T.palmiye.clone(true);p.position.set(7.8,0,pz+rnd(-1,1));p.rotation.y=rnd(0,6.28);g.add(p);palms.push({o:p,ph:rnd(0,6)})}
  // reklam panosu (sırayla sol/sağ)
  {const side=i%2===0?-1:1;const pg=new THREE.Group();const pn=T.pano.clone(true);pg.add(pn);
   const face=new THREE.Mesh(new THREE.PlaneGeometry(6.1,3.1),ADS[0]);face.position.set(0,3.7,0.06);pg.add(face);
   pg.position.set(side*(side<0?9.0:7.2),0,-4);pg.rotation.y=side<0?0.42:-0.42;g.add(pg);g.userData.adFace=face}
  // kumda şemsiye+şezlong
  g.userData.beach=[];
  for(let k=0;k<2;k++){
    const grp=new THREE.Group();grp.position.set(rnd(-12.5,-7.5),0,k?rnd(4,8):rnd(-11,-9));
    const u=T.semsiye.clone(true);u.rotation.z=rnd(-0.12,0.12);grp.add(u);
    const sz=T.sezlong.clone(true);sz.position.set(1.4,0,0.4);sz.rotation.y=rnd(-0.4,0.4);grp.add(sz);
    if(Math.random()<0.45){const h=newHuman();h.o.position.set(-1.3,0,0.6);h.o.rotation.y=rnd(-1,1)+Math.PI;grp.add(h.o)}
    g.add(grp);g.userData.beach.push(grp);
  }
  // yaya yolunda yürüyenler
  for(let k=0;k<1;k++){const h=newHuman();const dir=Math.random()<0.5?1:-1;h.o.position.set(rnd(9.3,12.5),0,rnd(-11,11));h.o.rotation.y=dir>0?Math.PI:0;g.add(h.o);decorWalkers.push({r:h,dir,sp:rnd(1.1,1.8),ph:rnd(0,6)})}
  randomizeSegment(g);
  world.add(g);return g;
}
function randomizeSegment(g){
  for(const slot of g.userData.shopSlots){const pickI=Math.floor(Math.random()*5);slot.children.forEach((c,i)=>c.visible=(i===pickI)&&Math.random()<0.93)}
  for(const b of g.userData.beach){b.position.x=rnd(-12.5,-7.5);b.visible=Math.random()<0.85}
  if(g.userData.adFace&&ADS.length)g.userData.adFace.material=nextAd();
}
function buildWorld(){
  for(let i=0;i<NSEG;i++)segs.push(buildSegment(i));
  // deniz
  seaGeo=new THREE.PlaneGeometry(200,260,36,30);seaGeo.rotateX(-Math.PI/2);
  seaBase=seaGeo.attributes.position.array.slice();
  sea=new THREE.Mesh(seaGeo,new THREE.MeshPhongMaterial({color:C('#1fb3cf'),flatShading:true,shininess:60,specular:C('#bff4ff'),transparent:true,opacity:0.95}));
  sea.position.set(-116.2,-0.25,0);scene.add(sea);
  const foam=new THREE.Mesh(new THREE.PlaneGeometry(1.2,260),new THREE.MeshLambertMaterial({color:C('#ffffff'),transparent:true,opacity:0.8}));foam.rotation.x=-Math.PI/2;foam.position.set(-16.5,-0.05,0);sea.userData.foam=foam;scene.add(foam);
  // uzak dağlar (Beydağları)
  mountains=new THREE.Group();scene.add(mountains);
  const mm=new THREE.MeshPhongMaterial({color:C('#7aa3c2'),flatShading:true,shininess:0}),ms=new THREE.MeshPhongMaterial({color:C('#f4f8fb'),flatShading:true,shininess:0});
  for(let i=0;i<14;i++){const h=rnd(28,60),r=rnd(22,38);const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,6),mm);m.position.set(rnd(-200,-150),h/2-4,-i*28+rnd(-8,8)+60);mountains.add(m);
    if(h>45){const c=new THREE.Mesh(new THREE.ConeGeometry(r*0.32,h*0.32,6),ms);c.position.set(m.position.x,h-4-h*0.16+0.5,m.position.z);mountains.add(c)}}
  // bulutlar
  const cm=new THREE.MeshLambertMaterial({color:C('#ffffff'),emissive:C('#ffffff'),emissiveIntensity:0.25});
  for(let i=0;i<9;i++){const cg=new THREE.Group();for(let k=0;k<4;k++){const s=new THREE.Mesh(new THREE.SphereGeometry(rnd(3,5),8,6),cm);s.position.set(k*4.2-6,rnd(-0.5,1),rnd(-1,1));s.scale.y=0.6;cg.add(s)}
    cg.position.set(rnd(-90,40),rnd(26,40),-i*30);clouds.push(cg);scene.add(cg)}
  // lamba ışık malzemesi
  for(const k of['lamba','pano'])T[k].traverse(o=>{if(o.isMesh){const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>{if(/isik/.test(m.name)&&!lampMats.includes(m))lampMats.push(m)})}});
}


/* ---------------- REKLAM PANOLARI ---------------- */
const ADS=[];let adIdx=0;
function adCanvas(draw){const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d');draw(g);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t}
function txt(g,s,x,y,size,col,w){g.font='800 '+size+'px "Baloo 2",system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=col;g.fillText(s,x,y,w||960)}
function makeAds(){
  const list=(window.REKLAMLAR||[]).filter(Boolean);
  if(list.length){list.forEach(src=>{const tex=adCanvas(g=>{g.fillStyle='#ffffff';g.fillRect(0,0,1024,512);txt(g,'Reklam yükleniyor…',512,256,60,'#999')});const img=new Image();img.onload=()=>{const c=tex.image,g=c.getContext('2d');const r=Math.max(1024/img.width,512/img.height),w=img.width*r,h=img.height*r;g.drawImage(img,(1024-w)/2,(512-h)/2,w,h);tex.needsUpdate=true};img.src=src;ADS.push(new THREE.MeshBasicMaterial({map:tex}))});return}
  const defs=[
    g=>{const gr=g.createLinearGradient(0,0,1024,512);gr.addColorStop(0,'#ff7a2f');gr.addColorStop(1,'#ff4b8b');g.fillStyle=gr;g.fillRect(0,0,1024,512);txt(g,'BURAYA REKLAM',512,170,118,'#fff');txt(g,'VEREBİLİRSİNİZ',512,300,96,'#ffe08a');txt(g,'Bu pano senin olsun! 📩',512,425,52,'#fff')},
    g=>{g.fillStyle='#14213d';g.fillRect(0,0,1024,512);g.fillStyle='#ffd23f';g.fillRect(0,420,1024,92);txt(g,'Baskı Merkezi 3D',512,170,112,'#ffd23f');txt(g,'3D baskı hediyelikler · figürler',512,300,58,'#fff');txt(g,'Instagram\'da bizi bul!',512,466,52,'#14213d')},
    g=>{const gr=g.createLinearGradient(0,0,0,512);gr.addColorStop(0,'#5cc8ff');gr.addColorStop(1,'#2ea84f');g.fillStyle=gr;g.fillRect(0,0,1024,512);txt(g,'KOMŞUKENT',512,180,140,'#fff');txt(g,'Kendi kasabanda yaşa — hemen oyna!',512,330,56,'#fff')},
    g=>{g.fillStyle='#fff6e0';g.fillRect(0,0,1024,512);g.fillStyle='#2bb3c0';g.fillRect(0,0,1024,120);txt(g,'SAHİL KOŞUSU',512,62,76,'#fff');txt(g,'Her gün yeni görev!',512,250,96,'#ff7a2f');txt(g,'Takvimini kaçırma 📅',512,380,64,'#16414d')}
  ];
  defs.forEach(d=>ADS.push(new THREE.MeshBasicMaterial({map:adCanvas(d)})));
  srPano(ADS[3]);
}
function srPano(m){if(!window.SR)return;SR.birinci().then(b=>{if(!b)return;const c=g=>{const gr=g.createLinearGradient(0,0,1024,512);gr.addColorStop(0,'#6a2fd0');gr.addColorStop(1,'#a13fd0');g.fillStyle=gr;g.fillRect(0,0,1024,512);txt(g,'👑 HAFTANIN KOMŞUSU',512,110,78,'#ffd23f');txt(g,'@'+b.n,512,262,118,'#fff',940);txt(g,SR.f(b.p)+' metre koştu!',512,410,70,'#ffe9a3')};if(m){c(m.map.image.getContext('2d'));m.map.needsUpdate=true}else ADS.push(new THREE.MeshBasicMaterial({map:adCanvas(c)}))}).catch(()=>{})}
function nextAd(){const m=ADS[adIdx%ADS.length];adIdx++;return m}
/* ---------------- OYUNCU ---------------- */
let kip,kr,kipShadow,teyze,tr,doktor,dr,board;
const CHARS=[
 {id:'kipir',n:'Kıpır',d:'Sahilin en hızlı hamam böceği',e:'🪲',hit:null},
 {id:'kiskac',n:'Kıskaç',d:'Fularlı yengeç',e:'🦀',hit:['Kıskacım koptu! Doktor yok mu?!','Yan yan kaçacaktım ya…','Kabuğum çatladı!']},
 {id:'mirt',n:'Mırt',d:'Simit kapan kaptan martı',e:'🐦',hit:['Simidim gitti! Doktooor!','Uçmayı unuttum ya!','Kaptan yaralandı!']},
 {id:'deniz',n:'Deniz',d:'Sahilin sörfçü kızı',e:'👧',hit:['Ayy! Doktor yok mu?!','Dizim kanadı!','Annemi arayın!']},
 {id:'efe',n:'Efe',d:'Kepini ters giyen Efe',e:'👦',hit:['Ah dizim! Doktor!','Görmedim abi onu!','Bu bank nereden çıktı?!']}
];
function curChar(){return CHARS.find(c=>c.id===S.char)||CHARS[0]}
function rr(n,x,y,z){if(!n)return;const b=n.userData.b||(n.userData.b=n.rotation.clone());n.rotation.set(b.x+(x||0),b.y+(y||0),b.z+(z||0))}
function buildKip(){
  const ch=curChar();
  const sk=SKINS.find(s=>s.id===S.skin)||SKINS[0];
  const map={'m_7a3f1c':sk.body,'m_9c5326':sk.wing,'m_ffd23f':sk.ring,'m_ff4b3e':sk.strip};
  const old=kip;kip=T[ch.id].clone(true);
  bakeRig(kip,ch.id!=='kipir'?null:(m=>{for(const k in map)if(m.name.startsWith(k)){const c=C(map[k]);if(sk.metal&&(k==='m_7a3f1c'||k==='m_9c5326'))c.lerp(C('#ffe08a'),0.25);return c}return null}));
  if(old){kip.position.copy(old.position);kip.rotation.copy(old.rotation);scene.remove(old)}
  if(!outlineMat){outlineMat=new THREE.MeshBasicMaterial({color:0x22140c,side:THREE.BackSide});outlineMat.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','vec3 transformed=vec3(position)+normal*0.022;')}}
  const ms=[];kip.traverse(o=>{if(o.isMesh)ms.push(o)});ms.forEach(m=>{const ol=new THREE.Mesh(m.geometry,outlineMat);m.add(ol)});
  scene.add(kip);
  const f=re=>nd(kip,re);
  kr={body:f(/^body\d*$/),head:f(/^head\d*$/),legL:f(/^legL\d*$/),legR:f(/^legR\d*$/),a1L:f(/^arm1L\d*$/),a1R:f(/^arm1R\d*$/),a2L:f(/^arm2L\d*$/),a2R:f(/^arm2R\d*$/),antL:f(/^antL\d*$/),antR:f(/^antR\d*$/),bird:ch.id==='mirt'};
  for(const k in kr){const n=kr[k];if(n&&n.isObject3D)n.userData.b=n.rotation.clone()}
  kr.bodyY=kr.body.position.y;
}
function buildActors(){
  buildKip();
  kipShadow=makeBlob(0.6);scene.add(kipShadow);
  board=T.kaykay.clone(true);board.visible=false;board.scale.setScalar(1.25);scene.add(board);
  const t=T.teyze.clone(true);tr=rigHuman(t);tr.armRFixed=true;teyze=t;scene.add(t);t.visible=false;tr.shadow=makeBlob(0.9);scene.add(tr.shadow);tr.shadow.visible=false;
  const d=T.doktor.clone(true);dr={o:d,legL:nd(d,/^legL\d*$/),legR:nd(d,/^legR\d*$/),armL:nd(d,/^armL\d*$/),armR:nd(d,/^armR\d*$/)};doktor=d;d.visible=false;scene.add(d);
}
function applySkin(){buildKip()}

/* ---------------- OYUN DURUMU ---------------- */
const G={state:'load',t:0};
let P;
function resetRun(){
  P={lane:1,prevLane:1,x:0,y:0,vy:0,z:0,speed:11,dist:0,score:0,shells:0,slide:0,air:false,stumbleT:0,chase:0,chaseD:12,invuln:0,
     pow:{kaykay:0,simit:0,dondurma:0,kova:0},revives:0,crashT:0,runT:0,jumps:0,slides:0,terlikDodged:0,phaseKey:-1,spin:0,boost:0,lastRow:0};
  obstacles.forEach(o=>release(o));obstacles.length=0;
  coins.forEach(c=>releaseCoin(c));coins.length=0;
  pickups.forEach(p=>{scene.remove(p.o)});pickups.length=0;
  puddles.forEach(p=>scene.remove(p.o));puddles.length=0;
  terlikP&&(scene.remove(terlikP.o),terlikP=null);
  genZ=-42;terlikTimer=rnd(14,22);warnT=0;moverRows=0;moverLane=-1;
  segs.forEach((s,i)=>{s.position.z=-i*SEG+SEG;randomizeSegment(s)});
  kip.position.set(0,0,0);kip.rotation.set(0,0,0);
  teyze.visible=false;tr.shadow.visible=false;doktor.visible=false;board.visible=false;
}

/* ---------------- ENGELLER ---------------- */
const OB={
 bank:{kind:'jump',h:1.05,dz:0.4,hw:1.05},
 cop:{kind:'jump',h:1.08,dz:0.42,hw:0.42},
 sezlong:{kind:'jump',h:1.0,dz:0.95,hw:0.55},
 tabela:{kind:'slide',y0:1.45,h:2.5,dz:0.15,hw:1.1},
 araba:{kind:'block',h:1.65,dz:2.2,hw:1.1},
 misirci:{kind:'block',h:3,dz:1.15,hw:1.1},
 palmiye:{kind:'block',h:7,dz:0.45,hw:0.5},
 semsiye:{kind:'block',h:3,dz:0.35,hw:0.55},
 scooter:{kind:'block',h:3.3,dz:0.85,hw:0.5,move:6.5},
 bisiklet:{kind:'block',h:3.3,dz:1.1,hw:0.5,move:8},
 yaya:{kind:'block',h:3.4,dz:0.45,hw:0.55,move:2.4}
};
const obstacles=[],pools={};
function getOb(type){
  const p=pools[type]||(pools[type]=[]);
  let o=p.pop();
  if(!o){
    const def=OB[type];
    if(type==='yaya'){const h=newHuman();o={type,obj:h.o,rig:h}}
    else if(type==='scooter'||type==='bisiklet'){
      const grp=new THREE.Group();const v=T[type].clone(true);grp.add(v);const h=newHuman();
      if(type==='scooter'){h.o.position.set(0,0.32,0.1);h.armL.rotation.x=h.armR.rotation.x=-1.1;h.legL.rotation.x=0.15;h.legR.rotation.x=-0.15}
      else{h.o.position.set(0,-0.42,-0.25);h.o.scale.setScalar(0.95);h.armL.rotation.x=h.armR.rotation.x=-1.2;h.torso&&(h.torso.rotation.x=-0.2)}
      grp.add(h.o);o={type,obj:grp,rig:h};
    }else{o={type,obj:T[type].clone(true)}}
    o.def=def;o.shadow=null;
  }
  o.obj.visible=true;scene.add(o.obj);o.passed=false;o.hit=false;o.fly=0;
  return o;
}
function release(o){scene.remove(o.obj);o.obj.rotation.set(0,0,0);(pools[o.type]||(pools[o.type]=[])).push(o)}
function placeOb(type,lane,z){
  const o=getOb(type);o.lane=lane;o.x=LANES[lane];o.z=z;
  o.obj.position.set(o.x,0,z);
  if(type==='sezlong')o.obj.rotation.y=Math.PI;
  if(type==='araba'){o.obj.rotation.y=Math.random()<0.5?0:Math.PI;}
  if(o.def.move){o.obj.rotation.y=Math.PI}
  if(type==='palmiye')o.obj.rotation.y=rnd(0,6);
  obstacles.push(o);return o;
}
// kabuklar
const coins=[],coinPool=[];
let coinIM=null;const MAXC=160;
function makeCoinIM(){let g=null;T.kabuk.traverse(o=>{if(o.isMesh&&!g)g=o.geometry});coinIM=new THREE.InstancedMesh(g,BMAT,MAXC);coinIM.count=0;coinIM.frustumCulled=false;scene.add(coinIM)}
function getCoin(){let c=coinPool.pop();if(!c){c={o:new THREE.Object3D()};c.o.scale.setScalar(0.95)}c.o.visible=true;c.mag=false;return c}
function releaseCoin(c){coinPool.push(c)}
function drawCoins(){if(!coinIM)return;let n=0;for(const c of coins){if(!c.o.visible||n>=MAXC)continue;c.o.updateMatrix();coinIM.setMatrixAt(n++,c.o.matrix)}coinIM.count=n;coinIM.instanceMatrix.needsUpdate=true}
function coinLine(lane,z0,n,arcOver){
  for(let i=0;i<n;i++){const c=getCoin();c.lane=lane;c.x=LANES[lane];c.z=z0-i*2.0;
    let y=0.75;if(arcOver!=null){const d=Math.abs(c.z-arcOver);if(d<5)y=0.75+1.15*Math.cos(d/5*Math.PI/2)}
    c.y=y;c.o.position.set(c.x,y,c.z);coins.push(c)}
}
// güçlendiriciler
const pickups=[];const POW={kaykay:{n:'Kaykay',e:'🛹',d:12},simit:{n:'Süper Simit',e:'🛟',d:9},dondurma:{n:'Beyin Dondu',e:'🍦',d:6},kova:{n:'Mıknatıslı Kova',e:'🪣',d:12}};
function placePickup(lane,z){
  const type=pick(['kaykay','simit','dondurma','kova']);
  const src={kaykay:'kaykay',simit:'simit_guc',dondurma:'dondurma',kova:'kova'}[type];
  const o=T[src].clone(true);o.scale.setScalar(type==='simit'?0.9:1.2);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(0.85,0.06,8,24),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.7}));
  const g=new THREE.Group();g.add(o);g.add(ring);g.position.set(LANES[lane],1.0,z);scene.add(g);
  pickups.push({type,o:g,lane,z,inner:o,ring});
}
// su birikintisi
const puddles=[];
function placePuddle(lane,z){
  const m=new THREE.Mesh(new THREE.CircleGeometry(1,20),new THREE.MeshLambertMaterial({color:C('#7fd3ff'),transparent:true,opacity:0.75,emissive:C('#2a6f8f'),emissiveIntensity:0.3}));
  m.rotation.x=-Math.PI/2;m.scale.set(1.0,1.6,1);m.position.set(LANES[lane],0.08,z);scene.add(m);puddles.push({o:m,lane,z,used:false});
}

/* ---------------- ÜRETİCİ ---------------- */
let genZ=-34;let moverLane=-1,moverRows=0;
function difficulty(){return clamp(P.dist/3000,0,1)}
function spawnRow(z){
  const d=difficulty();
  const lanes=[0,1,2];
  const free=l=>!(moverRows>0&&l===moverLane);
  if(moverRows>0)moverRows--;
  const r=Math.random();
  const jumpT=()=>pick(['bank','bank','cop','sezlong']);
  const blockT=()=>pick(['araba','misirci','palmiye','semsiye','araba']);
  // birikinti (yağmurda sık)
  const rain=S.day.weather==='yagmur';
  if(Math.random()<(rain?0.35:0.1)){placePuddle(ri(0,2),z+rnd(4,8))}
  if(r<0.10&&P.dist>60){ // sadece kabuk
    coinLine(ri(0,2),z,ri(6,10));return;
  }
  if(r<0.34){ // tek engel
    const l=pick(lanes.filter(free));const ty=Math.random()<0.55?jumpT():blockT();placeOb(ty,l,z);
    const ol=pick(lanes.filter(x=>x!==l));coinLine(OB[ty].kind==='jump'&&Math.random()<0.5?l:ol,z+6,ri(5,8),OB[ty].kind==='jump'?z:null);
  }else if(r<0.56){ // iki şerit dolu
    const freeL=ri(0,2);
    lanes.forEach(l=>{if(l!==freeL&&free(l))placeOb(Math.random()<0.4+d*0.3?blockT():jumpT(),l,z)});
    coinLine(freeL,z+6,ri(5,8));
  }else if(r<0.66&&d>0.08){ // hepsini atla
    lanes.forEach(l=>{if(free(l))placeOb(pick(['bank','cop']),l,z)});
    coinLine(ri(0,2),z+3,5,z);
  }else if(r<0.76&&d>0.05){ // tabela(lar)
    const n=d>0.3?3:ri(1,2);const ls=lanes.slice().sort(()=>Math.random()-0.5).slice(0,n);
    ls.forEach(l=>{if(free(l))placeOb('tabela',l,z)});
    coinLine(ls[0],z+5,6);
  }else if(r<0.88){ // hareketli
    const l=pick(lanes.filter(free));const ty=P.dist<300?'yaya':pick(['scooter','bisiklet','yaya','scooter']);
    const o=placeOb(ty,l,z-(OB[ty].move*(Math.abs(z-P.z)/Math.max(P.speed,8))));
    moverLane=l;moverRows=2;
    coinLine(pick(lanes.filter(x=>x!==l)),z+6,ri(5,8));
  }else{ // karışık: blok + atla + kay
    const ord=lanes.slice().sort(()=>Math.random()-0.5);
    if(free(ord[0]))placeOb(blockT(),ord[0],z);
    if(free(ord[1]))placeOb(jumpT(),ord[1],z);
    if(free(ord[2]))placeOb('tabela',ord[2],z);
    coinLine(ord[1],z+4,5,z);
  }
  // güçlendirici
  if(Math.random()<0.05&&!Object.values(P.pow).some(v=>v>0)&&!pickups.length){placePickup(ri(0,2),z+9)}
}

/* ---------------- GİRDİ ---------------- */
let tsx=0,tsy=0,tsT=0,swiped=false;
function act(a){
  if(G.state!=='run')return;initAudio();
  if(a==='L'&&P.lane>0){P.prevLane=P.lane;P.lane--;sfx('lane')}
  else if(a==='R'&&P.lane<2){P.prevLane=P.lane;P.lane++;sfx('lane')}
  else if(a==='U'){if(!P.air){P.vy=P.pow.simit>0?16.5:10.8;P.air=true;P.slide=0;sfx('jump')}}
  else if(a==='D'){if(P.air){P.vy=-30}P.slide=0.75;sfx('slide')}
}
canvas.addEventListener('touchstart',e=>{const t=e.touches[0];tsx=t.clientX;tsy=t.clientY;tsT=performance.now();swiped=false},{passive:true});
canvas.addEventListener('touchmove',e=>{if(swiped)return;const t=e.touches[0];const dx=t.clientX-tsx,dy=t.clientY-tsy;
  if(Math.max(Math.abs(dx),Math.abs(dy))>28){swiped=true;act(Math.abs(dx)>Math.abs(dy)?(dx>0?'R':'L'):(dy>0?'D':'U'))}},{passive:true});
let mdown=false,mx=0,my=0;
canvas.addEventListener('mousedown',e=>{mdown=true;mx=e.clientX;my=e.clientY;swiped=false});
window.addEventListener('mousemove',e=>{if(!mdown||swiped)return;const dx=e.clientX-mx,dy=e.clientY-my;if(Math.max(Math.abs(dx),Math.abs(dy))>28){swiped=true;act(Math.abs(dx)>Math.abs(dy)?(dx>0?'R':'L'):(dy>0?'D':'U'))}});
window.addEventListener('mouseup',()=>mdown=false);
window.addEventListener('keydown',e=>{const k=e.key;
  if(k==='ArrowLeft'||k==='a'||k==='A')act('L');else if(k==='ArrowRight'||k==='d'||k==='D')act('R');
  else if(k==='ArrowUp'||k==='w'||k==='W'||k===' ')act('U');else if(k==='ArrowDown'||k==='s'||k==='S')act('D');
  else if(k==='Escape'||k==='p')togglePause();
  if(k.startsWith('Arrow')||k===' ')e.preventDefault()});

/* ---------------- HUD / UI ---------------- */
function toast(t){const el=$('toast');el.textContent=t;el.classList.remove('hide');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.add('hide'),2200)}
function pop(t,col){const el=$('pop');el.textContent=t;el.style.color=col||'#fff';el.classList.remove('popin');void el.offsetWidth;el.classList.add('popin')}
function say(t,d){const b=$('bubble');b.textContent=t;b.classList.remove('hide');bubbleT=d||2}
const _v=new THREE.Vector3();
function updBubble(dt){const b=$('bubble');if(bubbleT>0){bubbleT-=dt;if(bubbleT<=0){b.classList.add('hide');return}
  _v.set(kip.position.x,kip.position.y+(G.state==='run'?3.0:2.4),kip.position.z).project(cam);const hw=b.offsetWidth/2+8;b.style.left=clamp((_v.x+1)/2*innerWidth,hw,innerWidth-hw)+'px';b.style.top=((1-_v.y)/2*innerHeight)+'px'}}
function hud(){
  $('hShellN').textContent=P.shells;$('hScoreN').textContent=Math.floor(P.score).toLocaleString('tr-TR');$('hDist').textContent=Math.floor(P.dist);$('hMultN').textContent=S.mult;
  let h='';for(const k in P.pow){if(P.pow[k]>0){h+=`<div class="pw">${POW[k].e} ${POW[k].n}<i style="max-width:${P.pow[k]/POW[k].d*90}px"></i></div>`}}
  const hp=$('hPow');if(hp._h!==h){hp.innerHTML=h;hp._h=h}
}

/* ---------------- DÖNGÜ ---------------- */
let terlikTimer=15,warnT=0,warnLane=1,terlikP=null;
let last=performance.now();
function loop(now){
  requestAnimationFrame(loop);
  let dt=Math.min(0.05,(now-last)/1000);last=now;if(dt<0)dt=0;
  G.t+=dt;
  if(G.state==='run')update(dt);
  else if(G.state==='crash')updCrash(dt);
  else if(G.state==='menu')updMenu(dt);
  else if(G.state==='intro')updIntro(dt);
  updConfetti(dt);
  animWorld(dt);
  updBubble(dt);
  drawCoins();
  R.render(scene,cam);
}
function updMenu(dt){
  const t=G.t;
  kip.position.set(0,0,P?P.z:0);kip.rotation.set(0,Math.sin(t*0.6)*0.25,0);
  kr.body.position.y=kr.bodyY+Math.abs(Math.sin(t*2.2))*0.06;
  rr(kr.a1R,Math.sin(t*6)*0.35,-1.6);rr(kr.a1L,0,0);rr(kr.a2L,0,0);rr(kr.a2R,0,0);rr(kr.legL,0);rr(kr.legR,0);
  rr(kr.antL,0,0,Math.sin(t*3)*0.25);rr(kr.antR,0,0,-Math.sin(t*3+1)*0.25);rr(kr.head,0,0,Math.sin(t*1.3)*0.1);
  kipShadow.position.set(0,0.06,kip.position.z);
  const z=kip.position.z;
  cam.position.set(1.4,1.85,z-4.6);cam.lookAt(0,1.15,z);
  sun.position.set(-6,14,z+6);sun.target.position.set(0,0,z);
  if(!G.menuPhase){setPhase(0.1);G.menuPhase=1}
}
function update(dt){
  P.runT+=dt;
  // hız
  const tier=Math.floor(P.shells/20);if(tier>(P.tier||0)){P.tier=tier;pop('⚡ Hız arttı!','#ffd23f');sfx('power')}
  P.speed=Math.min(44,19+9*(1-Math.exp(-P.dist/3000))+(P.tier||0)*1.4)*(P.boost>0?1.25:1)*(P.pow.dondurma>0?1.35:1);
  if(P.boost>0)P.boost-=dt;
  const dz=P.speed*dt;P.z-=dz;P.dist+=dz;P.score+=dz*S.mult;
  // şerit geçişi
  const tx=LANES[P.lane];P.x+=clamp(tx-P.x,-22*dt,22*dt);
  // zıplama / yerçekimi
  if(P.air||P.y>0){P.vy-=(S.day.weather==='ruzgar'?29:34)*dt;P.y+=P.vy*dt;if(P.y<=0){P.y=0;P.vy=0;P.air=false}}
  if(P.slide>0)P.slide-=dt;
  if(P.invuln>0)P.invuln-=dt;
  for(const k in P.pow)if(P.pow[k]>0){P.pow[k]-=dt;if(P.pow[k]<=0){P.pow[k]=0;if(k==='kaykay')board.visible=false}}
  if(P.stumbleT>0)P.stumbleT-=dt;
  // kovalama
  if(P.chase>0){P.chase-=dt;P.chaseD=lerp(P.chaseD,2.6,dt*3)}else P.chaseD=lerp(P.chaseD,14,dt*0.8);
  // segment geri dönüşümü
  for(const s of segs){if(s.position.z-SEG/2>P.z+14){s.position.z-=NSEG*SEG;randomizeSegment(s)}}
  // üretim
  while(genZ>P.z-170){spawnRow(genZ);const gapT=lerp(1.25,0.8,difficulty());genZ-=clamp(P.speed*gapT,16,34)}
  // engeller
  const pH=P.slide>0?0.85:1.65;
  for(let i=obstacles.length-1;i>=0;i--){
    const o=obstacles[i],def=o.def;
    if(o.fly>0){o.fly+=dt;o.obj.position.y+=dt*9;o.obj.position.x+=o.fx*dt;o.obj.rotation.x+=dt*8;if(o.fly>1.2){release(o);obstacles.splice(i,1)}continue}
    if(def.move){o.z+=def.move*dt;o.obj.position.z=o.z;if(o.rig){o.rt=(o.rt||0)+dt*(o.type==='yaya'?8:o.type==='bisiklet'?13:0);if(o.type==='yaya')animWalk(o.rig,o.rt,0.6);else if(o.type==='bisiklet'){o.rig.legL.rotation.x=-1.2+Math.sin(o.rt)*0.5;o.rig.legR.rotation.x=-1.2-Math.sin(o.rt)*0.5}}}
    if(o.z>P.z+(def.move?1.6:12)){release(o);obstacles.splice(i,1);continue}
    // geçiş sayaçları
    if(!o.passed&&o.z-def.dz>P.z+0.4){o.passed=true;if(!o.hit&&Math.abs(P.x-o.x)<1.2){if(def.kind==='jump'&&P.y>0.2){P.jumps++;taskEv('atla',1)}if(def.kind==='slide'&&P.slide>0){P.slides++;taskEv('kay',1)}}}
    // çarpışma
    if(o.hit||P.invuln>0)continue;
    if(Math.abs(o.z-P.z)>def.dz+0.35)continue;
    const dx=Math.abs(P.x-o.x);if(dx>def.hw+0.32)continue;
    const y0=def.y0||0;if(P.y>=def.h||P.y+pH<=y0)continue;
    // çarptı
    if(P.pow.dondurma>0){o.fly=0.01;o.fx=(o.x>=P.x?1:-1)*6;sfx('crash');pop('PATT!','#ffd23f');continue}
    if(P.pow.kaykay>0){P.pow.kaykay=0;board.visible=false;P.invuln=1.4;o.hit=true;sfx('stumble');pop('Kaykay kırıldı!','#ff8fc0');continue}
    o.hit=true;
    const side=dx>0.85;
    if(side){stumble(o);}
    else{crash(o);return}
  }
  // kabuklar
  const magnet=P.pow.kova>0;
  for(let i=coins.length-1;i>=0;i--){const c=coins[i];
    if(c.z>P.z+10){releaseCoin(c);coins.splice(i,1);continue}
    if(magnet&&!c.mag&&Math.abs(c.z-P.z)<14&&c.z<P.z+1)c.mag=true;
    if(c.mag){c.x=lerp(c.x,P.x,dt*10);c.y=lerp(c.y,P.y+0.9,dt*10);c.z=lerp(c.z,P.z,dt*10)}
    c.o.position.set(c.x,c.y+Math.sin(G.t*4+c.z)*0.08,c.z);c.o.rotation.y+=dt*3;
    if(Math.abs(c.z-P.z)<0.9&&Math.abs(c.x-P.x)<0.95&&Math.abs((P.y+0.8)-c.y)<1.3){
      const v=S.day.weather==='yagmur'?2:1;P.shells+=v;P.score+=10*S.mult;sfx('coin');releaseCoin(c);coins.splice(i,1)}
  }
  // güçlendiriciler
  for(let i=pickups.length-1;i>=0;i--){const p=pickups[i];p.inner.rotation.y+=dt*2.5;p.ring.rotation.z+=dt*2;p.o.position.y=1.0+Math.sin(G.t*3)*0.15;
    if(p.z>P.z+10){scene.remove(p.o);pickups.splice(i,1);continue}
    if(Math.abs(p.z-P.z)<1&&Math.abs(LANES[p.lane]-P.x)<1){P.pow[p.type]=POW[p.type].d;if(p.type==='kaykay')board.visible=true;sfx('power');pop(POW[p.type].e+' '+POW[p.type].n+'!','#ffd23f');taskEv('guc',1);scene.remove(p.o);pickups.splice(i,1)}}
  // birikintiler
  for(let i=puddles.length-1;i>=0;i--){const p=puddles[i];if(p.z>P.z+10){scene.remove(p.o);puddles.splice(i,1);continue}
    if(!p.used&&Math.abs(p.z-P.z)<1.4&&Math.abs(LANES[p.lane]-P.x)<1&&P.y<0.1){p.used=true;P.spin=0.6;P.boost=1.1;sfx('splash');pop('Vııın! 💦','#7fd3ff');taskEv('kaydi',1)}}
  // terlik
  updTerlik(dt);
  // görünüm
  poseKip(dt);
  updTeyze(dt);
  updCamera(dt,false);
  updPhase();
  hud();
}
function poseKip(dt){
  P.ph=(P.ph||0)+dt*(15+P.speed*0.35);const t=P.ph*2;
  kip.position.set(P.x,P.y+(P.pow.kaykay>0?0.28:0),P.z);
  kip.rotation.z=clamp((P.x-LANES[P.lane])*-0.12,-0.3,0.3);
  if(P.spin>0){P.spin-=dt;kip.rotation.y=(1-P.spin/0.6)*Math.PI*2}else kip.rotation.y=0;
  if(P.slide>0&&!P.air){kip.rotation.x=lerp(kip.rotation.x,-1.15,dt*18);kr.body.position.y=lerp(kr.body.position.y,kr.bodyY-0.25,dt*18)}
  else{kip.rotation.x=lerp(kip.rotation.x,P.air?-0.15:-0.22,dt*14);kr.body.position.y=kr.bodyY+(P.air?0:Math.abs(Math.sin(t*0.5))*0.13)}
  if(P.pow.kaykay>0){rr(kr.legL,0.2);rr(kr.legR,-0.2);board.position.set(P.x,P.y+0.02,P.z);board.rotation.set(0,0,kip.rotation.z)}
  else if(P.air){rr(kr.legL,-0.9);rr(kr.legR,0.5)}
  else{const s=Math.sin(t*0.5);rr(kr.legL,s*1.25);rr(kr.legR,-s*1.25)}
  const s2=Math.sin(t*0.5);
  if(kr.bird){const fl=Math.sin(t*1.2);rr(kr.a1L,0,0.3+fl*0.7);rr(kr.a1R,0,-0.3-fl*0.7)}
  else{rr(kr.a1L,-s2*1.3);rr(kr.a1R,s2*1.3)}
  rr(kr.a2L,s2*1.0);rr(kr.a2R,-s2*1.0);
  if(P.air){rr(kr.a1L,0,0.9);rr(kr.a1R,0,-0.9)}
  rr(kr.antL,0.3+Math.sin(t)*0.2);rr(kr.antR,0.3+Math.sin(t+0.5)*0.2);rr(kr.head,0,0,0);
  kipShadow.position.set(P.x,0.07,P.z);kipShadow.scale.setScalar(clamp(1-P.y*0.25,0.4,1));
  kip.traverse&&(kip.visible=!(P.invuln>0&&Math.floor(G.t*14)%2===0));
}
function updTeyze(dt){
  const vis=P.chaseD<9||G.state==='crash';
  teyze.visible=vis;tr.shadow.visible=vis;
  if(!vis)return;
  const side=G.state==='crash'?(P.lane===2?1.4:-1.4):(P.lane===2?-1.7:1.7);
  const tz=P.z+P.chaseD;teyze.position.set(lerp(teyze.position.x||P.x+side,P.x+side,dt*4),0,tz);teyze.rotation.set(0,0,0);
  animWalk(tr,G.t*16,1.0,0.8);tr.armR.rotation.set(-2.6+Math.sin(G.t*14)*0.45,0,0.15);
  tr.shadow.position.set(teyze.position.x,0.06,tz);
}
const _lk=new THREE.Vector3();
function updCamera(dt,crash){
  if(crash){
    cam.position.x=lerp(cam.position.x,P.x+(P.lane===2?-3.4:3.4),dt*3);cam.position.y=lerp(cam.position.y,3.6,dt*3);cam.position.z=lerp(cam.position.z,P.z-5.0,dt*3);
    _lk.lerp(new THREE.Vector3(P.x,0.9,P.z+1.2),Math.min(1,dt*4));cam.lookAt(_lk);P.camLerpT=1.4;
  }else{
    const tx=P.x*0.7, ty=5.3+P.y*0.3, tz=P.z+5.4;
    const k=P.camLerpT>0||P.runT<1.2;const fv=(innerWidth/innerHeight<0.8?70:58)+(P.speed-19)*0.4;if(Math.abs(cam.fov-fv)>0.05){cam.fov=lerp(cam.fov,fv,dt*3);cam.updateProjectionMatrix()}if(P.camLerpT>0)P.camLerpT-=dt;
    cam.position.x=lerp(cam.position.x,tx,dt*(k?4:6));cam.position.y=lerp(cam.position.y,ty,dt*5);cam.position.z=k?lerp(cam.position.z,tz,dt*5):tz;
    _lk.set(P.x*0.85,0.5+P.y*0.3,P.z-9);cam.lookAt(_lk);
  }
  sun.position.set(P.x-6,14,P.z+6);sun.target.position.set(P.x,0,P.z-4);
}
function stumble(o){
  P.lane=P.prevLane;sfx('stumble');pop('Of!','#ffd23f');P.stumbleT=0.4;
  if(P.chase>0){caught();return}
  P.chase=6.5;P.chaseD=Math.min(P.chaseD,7);
}
function caught(){crash(null,true)}
function crash(o,byTeyze){
  G.lastCrash=o?{type:o.type,oz:o.z,ox:o.x,pz:P.z,px:P.x,py:P.y,sl:P.slide,lane:P.lane}:{teyze:1};
  G.state='crash';P.crashT=0;sfx('crash');
  let v='kaza_doktor';const r=Math.random();
  if(o&&(o.type==='bank')&&r<0.55)v='bu_bank';else if(r<0.15)v='annemi_arayin';else if(r<0.3)v='ben_daha_gencim';
  voice(v);
  P.chase=3;P.chaseD=Math.min(P.chaseD,6);
  board.visible=false;
  for(let i=obstacles.length-1;i>=0;i--){const q=obstacles[i];if((q!==o||q.def.kind==='block')&&((q.def.move&&q.z>P.z-14)||(q.z<P.z+2.5&&q.z>P.z-9))){release(q);obstacles.splice(i,1)}}
  coins.forEach(c=>{if(c.z>P.z-7&&c.z<P.z+2)c.o.visible=false});
}
function updCrash(dt){
  P.crashT+=dt;
  const lying=!(G.doc&&G.doc.t>0.8);
  if(!lying){kip.rotation.x=lerp(kip.rotation.x,0,dt*10);kip.position.y=lerp(kip.position.y,0,dt*10);P.chaseD=lerp(P.chaseD,10,dt*2);updTeyze(dt);updCamera(dt,true);updDoktor(dt);return}
  // sırt üstü, bacaklar çırpınıyor
  kip.rotation.x=lerp(kip.rotation.x,1.45,dt*8);kip.rotation.y=0;kip.rotation.z=0;
  kip.position.y=lerp(kip.position.y,0.25,dt*8);kip.visible=true;
  const f=Math.sin(G.t*30);
  rr(kr.legL,f*0.8);rr(kr.legR,-f*0.8);rr(kr.a1L,f*0.5,0.5);rr(kr.a1R,-f*0.5,-0.5);rr(kr.a2L,-f*0.5,0.4);rr(kr.a2R,f*0.5,-0.4);
  rr(kr.antL,f*0.4);rr(kr.antR,-f*0.4);
  P.chaseD=lerp(P.chaseD,3.4,dt*2);updTeyze(dt);
  updCamera(dt,true);
  if(P.crashT>1.3&&!G.revivePanel){G.revivePanel=true;showRevive()}
  if(G.doc){updDoktor(dt)}
}

/* ---------------- TERLİK ---------------- */
function updTerlik(dt){
  if(P.runT<12)return;
  if(terlikP){
    const tp=terlikP;tp.z-=(P.speed+16)*dt;tp.o.position.set(tp.x,0.95,tp.z);tp.o.rotation.x+=dt*14;
    if(!tp.done&&tp.z<=P.z){
      tp.done=true;
      if(Math.abs(P.x-tp.x)<0.9&&P.y<0.85&&P.invuln<=0&&P.pow.dondurma<=0){
        if(P.pow.kaykay>0){P.pow.kaykay=0;board.visible=false;P.invuln=1.2;pop('Kaykay kırıldı!','#ff8fc0')}
        else{pop('ŞAPP! 👡','#ff6b6b');sfx('stumble');if(P.chase>0){caught()}else{P.chase=6.5;P.chaseD=Math.min(P.chaseD,6)}}
      }else{P.terlikDodged++;taskEv('terlik',1);pop('Kıl payı! 😅','#7fd3ff')}
    }
    if(tp.z<P.z-40){scene.remove(tp.o);terlikP=null}
    return;
  }
  if(warnT>0){warnT-=dt;if(warnT<=0){$('warn').classList.add('hide');
      const o=nd(teyze,/^terlik$/).clone(true);o.scale.setScalar(1.4);scene.add(o);terlikP={o,x:LANES[warnLane],z:P.z+10,done:false};sfx('whoosh')}
    return}
  terlikTimer-=dt;
  if(terlikTimer<=0&&G.state==='run'){terlikTimer=rnd(16,30)*lerp(1,0.6,difficulty());warnLane=P.lane;warnT=1.35;$('warn').classList.remove('hide');voice('terlik_geliyor');P.chaseD=Math.min(P.chaseD,8.5);P.chase=Math.max(P.chase,0.01)}
}

/* ---------------- DOKTOR / YENİDEN ---------------- */
function showRevive(){
  ensureDay();
  const max=3;const can=P.revives<max;
  const free=S.day.freeRevive, tick=S.tickets.doktor>0;
  const cost=150*Math.pow(2,P.revives);
  let btn='';
  if(can){
    if(free)btn=`<button class="btn b-gr big" id="rvFree" style="width:100%">🐞 Doktor gelsin! <small>(bugün bedava)</small></button>`;
    else if(tick)btn=`<button class="btn b-gr big" id="rvTick" style="width:100%">🐞 Doktor Bileti kullan (${S.tickets.doktor})</button>`;
    else btn=`<button class="btn b-gr big" id="rvPay" style="width:100%" ${S.shell+P.shells<cost?'disabled style="opacity:.5;width:100%"':''}>🐞 Doktor gelsin — ${cost} 🐚</button>`;
  }
  openModal(`<h2>Doktor yok mu?!</h2>
   <p class="cent" style="margin:0 0 6px;font-weight:800">Kıpır yerde yatıyor! Doktor Uğur Böceği'ni çağıralım mı?</p>
   ${can?'<div id="reviveTimer"><i style="width:100%"></i></div>':'<p class="cent">Bu koşuda doktor 3 kez geldi, yoruldu 😅</p>'}
   ${btn}
   <button class="btn b-gy mt" id="rvNo" style="width:100%">Bitir</button>`,true);
  let left=6;const bar=document.querySelector('#reviveTimer i');
  G.revTimer=setInterval(()=>{left-=0.1;if(bar)bar.style.width=(left/6*100)+'%';if(left<=0){clearInterval(G.revTimer);closeModal();gameOver()}},100);
  const go=(how)=>{clearInterval(G.revTimer);closeModal();
    if(how==='free')S.day.freeRevive=false;else if(how==='tick')S.tickets.doktor--;else{let c=cost;const fromRun=Math.min(P.shells,c);P.shells-=fromRun;c-=fromRun;S.shell-=c}
    save();taskEv('doktor',1);startDoktor()};
  $('rvFree')&&($('rvFree').onclick=()=>go('free'));$('rvTick')&&($('rvTick').onclick=()=>go('tick'));$('rvPay')&&($('rvPay').onclick=()=>go('pay'));
  $('rvNo').onclick=()=>{clearInterval(G.revTimer);closeModal();gameOver()};
}
function startDoktor(){
  P.revives++;G.doc={t:0};doktor.visible=true;doktor.position.set(P.x+4,0,P.z+0.4);doktor.rotation.set(0,Math.PI/2,0);sfx('doktor');pop('🐞 Doktor geldi!','#ff6b6b');
}
function updDoktor(dt){
  const D=G.doc;D.t+=dt;const tx=P.x+1.0;
  if(D.t<0.8){doktor.position.x=lerp(doktor.position.x,tx,dt*7);const s=Math.sin(G.t*18);dr.legL.rotation.x=s*0.8;dr.legR.rotation.x=-s*0.8}
  else if(D.t<1.8){dr.legL.rotation.x=dr.legR.rotation.x=0;dr.armL.rotation.x=Math.sin(G.t*20)*0.6;if(!D.said){D.said=1;kip.rotation.x=0;kip.position.y=0;voice('yasiyorum')}}
  else{G.doc=null;doktor.visible=false;G.revivePanel=false;
    // önündeki engelleri temizle
    for(let i=obstacles.length-1;i>=0;i--){const o=obstacles[i];if(o.z>P.z-30&&o.z<P.z+3){release(o);obstacles.splice(i,1)}}
    coins.forEach(c=>c.o.visible=true);
    P.invuln=2.2;P.chase=0;P.chaseD=12;G.state='run';P.slide=0;P.y=0;P.air=false;
  }
}

/* ---------------- GÜN DÖNGÜSÜ ---------------- */
const PH=[ // gündüz, gün batımı, gece
 {top:'#4fb8ff',mid:'#9fdcff',bot:'#e6f7ff',fog:'#bfe9ff',hemi:0.95,sun:0.85,sea:'#1fb3cf',lamp:0,sunC:'#fff2d6'},
 {top:'#5b4bb3',mid:'#ff8a5b',bot:'#ffd27a',fog:'#ffb27a',hemi:0.75,sun:0.6,sea:'#d9736a',lamp:0.8,sunC:'#ffb070'},
 {top:'#0b1236',mid:'#1f2f6b',bot:'#3a4a8a',fog:'#26336a',hemi:0.45,sun:0.25,sea:'#1d3f74',lamp:2.2,sunC:'#a8b8ff'}
];
let curPh=-1;
function phaseAt(d){const p=(d%3600)/3600; // 0..1
  if(p<0.42)return[0,0];if(p<0.5)return[0,1,(p-0.42)/0.08];if(p<0.55)return[1,2,(p-0.5)/0.05];if(p<0.9)return[2,2];return[2,0,(p-0.9)/0.1]}
function mixC(a,b,t){return '#'+new THREE.Color(a).lerp(new THREE.Color(b),t).getHexString()}
function setPhaseMix(a,b,t){
  const A=PH[a],B=PH[b];t=t||0;
  drawSky(mixC(A.top,B.top,t),mixC(A.mid,B.mid,t),mixC(A.bot,B.bot,t));
  const rain=S.day&&S.day.weather==='yagmur';
  scene.fog.color=C(mixC(A.fog,B.fog,t));if(rain)scene.fog.color.lerp(C('#8a9aa8'),0.45);
  hemi.intensity=lerp(A.hemi,B.hemi,t)*(rain?0.85:1);sun.intensity=lerp(A.sun,B.sun,t)*(rain?0.6:1);sun.color=C(mixC(A.sunC,B.sunC,t));
  sea.material.color=C(mixC(A.sea,B.sea,t));
  lampMats.forEach(m=>m.emissiveIntensity=lerp(A.lamp,B.lamp,t)+0.3)
}
function setPhase(p){setPhaseMix(0,0,0)}
let lastPhUpd=0;
function updPhase(){if(G.t-lastPhUpd<0.25)return;lastPhUpd=G.t;const [a,b,t]=phaseAt(P.dist);setPhaseMix(a,b,t||0);
  const k=a*10+b;if(k!==curPh){if(curPh!==-1&&a===1&&b===2)pop('🌙 Gece oldu!','#c7d2ff');curPh=k}}
// yağmur
let rainPts=null;
function makeRain(){const n=700,g=new THREE.BufferGeometry(),a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=rnd(-14,14);a[i*3+1]=rnd(0,16);a[i*3+2]=rnd(-30,6)}
  g.setAttribute('position',new THREE.BufferAttribute(a,3));rainPts=new THREE.Points(g,new THREE.PointsMaterial({color:0xcfe8ff,size:0.09,transparent:true,opacity:0.75}));scene.add(rainPts)}
function animWorld(dt){
  const z=P?P.z:0,t=G.t;
  // deniz dalgaları
  if(sea){const a=seaGeo.attributes.position.array;for(let i=0;i<a.length;i+=3){const x=seaBase[i],zz=seaBase[i+2];a[i+1]=Math.sin(x*0.12+t*1.4)*0.35+Math.cos((zz+z)*0.1+t*1.1)*0.3}
    seaGeo.attributes.position.needsUpdate=true;seaGeo.computeVertexNormals();sea.position.z=z-60;sea.userData.foam.position.z=z-60;sea.userData.foam.position.x=-16.4+Math.sin(t*1.3)*0.25}
  if(mountains)mountains.position.z=z;
  for(const c of clouds){c.position.x+=dt*0.8;if(c.position.x>60)c.position.x=-110;if(c.position.z-z>40)c.position.z-=270}
  const wind=S.day&&S.day.weather==='ruzgar'?3:1;
  for(const p of palms){p.o.rotation.x=Math.sin(t*1.2*wind*0.8+p.ph)*0.025*wind}
  for(const w of decorWalkers){w.ph+=dt*5;animWalk(w.r,w.ph,0.55);w.r.o.position.z+=w.dir*w.sp*dt;if(w.r.o.position.z>11.5)w.r.o.position.z=-11.5;if(w.r.o.position.z<-11.5)w.r.o.position.z=11.5}
  if(rainPts){rainPts.visible=S.day.weather==='yagmur';if(rainPts.visible){const a=rainPts.geometry.attributes.position.array;for(let i=1;i<a.length;i+=3){a[i]-=dt*22;if(a[i]<0)a[i]+=16}rainPts.geometry.attributes.position.needsUpdate=true;rainPts.position.set(P?P.x:0,0,z)}}
}

/* ---------------- AKIŞ ---------------- */
let kemer=null,fans=[],confetti=null,confT=0,outlineMat=null;
function startRun(){
  initAudio();closeModal();ensureDay();
  resetRun();P.srT=performance.now();
  if(S.tickets.kaykay>0){S.tickets.kaykay--;P.pow.kaykay=POW.kaykay.d;board.visible=true;toast('🛹 Başlangıç kaykayı takıldı!')}
  G.state='intro';G.introT=0;G.cd=-1;G.revivePanel=false;G.doc=null;
  $('menu').classList.add('hide');$('hud').classList.remove('hide');
  // başlangıç kemeri ve seyirciler
  if(!kemer){kemer=T.kemer.clone(true);scene.add(kemer);kemer.userData.serit=nd(kemer,/^serit/)}
  kemer.visible=true;kemer.position.set(0,0,P.z-3.2);if(kemer.userData.serit)kemer.userData.serit.visible=true;
  if(!fans.length){for(let i=0;i<4;i++){const h=newHuman();scene.add(h.o);fans.push(h)}}
  fans.forEach((h,i)=>{const L=i<2;h.o.visible=true;h.o.position.set(L?-5.2-(i%2)*1.2:5.0+(i%2)*1.3,0,P.z-1.5-(i%2)*2.6);h.o.rotation.set(0,L?-Math.PI/2:Math.PI/2,0)});
  cam.position.set(1.6,1.9,P.z-11.5);
  if(S.firstRun){S.firstRun=false;save();G.showHint=true}else G.showHint=false;
  voice(Math.random()<0.5||S.char!=='kipir'?'kipir_geldi':'hadi_kacin');bubbleT=Math.min(bubbleT,1.3);
  logEv('kosu_basladi');
}
function updIntro(dt){
  G.introT+=dt;const t=G.introT;
  // karakter ısınıyor
  kip.position.set(0,0,P.z);kip.rotation.set(0,0,0);
  const b=Math.abs(Math.sin(t*7));kr.body.position.y=kr.bodyY+b*0.12;
  rr(kr.a1L,0,1.3+Math.sin(t*7)*0.3);rr(kr.a1R,0,-1.3-Math.sin(t*7)*0.3);rr(kr.legL,0);rr(kr.legR,0);
  kipShadow.position.set(0,0.07,P.z);
  fans.forEach((h,i)=>{const c=Math.sin(t*12+i);h.armL.rotation.x=-2.6+c*0.4;h.armR.rotation.x=-2.6-c*0.4;h.o.position.y=Math.abs(Math.sin(t*6+i))*0.15});
  // kamera
  cam.position.set(1.6-t*0.5,1.9+t*0.12,P.z-11.5+t*0.9);cam.lookAt(0,1.7,P.z);
  // geri sayım
  const steps=[0.35,1.0,1.65];const lbl=['3','2','1'];
  for(let i=0;i<3;i++){if(G.cd<i&&t>=steps[i]){G.cd=i;pop(lbl[i],'#ffffff');$('pop').style.fontSize='90px';tone(660,0.15,'square',0.12)}}
  if(G.cd<3&&t>=2.3){G.cd=3;pop('KOŞ!','#ffd23f');tone(1320,0.35,'square',0.14);noise(0.2,0.1,3000);burstConfetti();
    if(kemer.userData.serit)kemer.userData.serit.visible=false;
    G.state='run';P.camLerpT=0;P.runT=1.3;cam.position.set(0,5.3,P.z+5.4);cam.lookAt(0,0.5,P.z-9);
    setTimeout(()=>{$('pop').style.fontSize=''},900);
    if(G.showHint){const h=$('hint');h.innerHTML='Parmağını kaydır:<br>⬅️ ➡️ şerit · ⬆️ zıpla · ⬇️ kay';h.classList.remove('hide');setTimeout(()=>h.classList.add('hide'),4000)}}
  setPhaseMix(...(()=>{const r=phaseAt(0);return[r[0],r[1],r[2]||0]})());
}
function burstConfetti(){
  const n=220;
  if(!confetti){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));const c=new Float32Array(n*3);const pal=['#ff4b8b','#ffd23f','#3ec1d3','#5fd47a','#ff7a2f','#ffffff'].map(h=>new THREE.Color(h));for(let i=0;i<n;i++){const k=pal[i%pal.length];c[i*3]=k.r;c[i*3+1]=k.g;c[i*3+2]=k.b}g.setAttribute('color',new THREE.BufferAttribute(c,3));
    confetti=new THREE.Points(g,new THREE.PointsMaterial({size:0.22,vertexColors:true}));confetti.userData.v=new Float32Array(n*3);confetti.frustumCulled=false;scene.add(confetti)}
  const p=confetti.geometry.attributes.position.array,v=confetti.userData.v,z0=kemer.position.z;
  for(let i=0;i<n;i++){const s=i%2?1:-1;p[i*3]=s*4.4+rnd(-0.6,0.6);p[i*3+1]=rnd(5,6.2);p[i*3+2]=z0+rnd(-0.5,0.5);v[i*3]=-s*rnd(1,6);v[i*3+1]=rnd(2,7);v[i*3+2]=rnd(-3,3)}
  confetti.visible=true;confT=3.2;
}
function updConfetti(dt){
  if(fans.length&&G.state==='run'&&P.runT<3){const t=G.t;fans.forEach((h,i)=>{const c=Math.sin(t*12+i);h.armL.rotation.x=-2.6+c*0.4;h.armR.rotation.x=-2.6-c*0.4})}
  if(G.state==='run'&&kemer&&kemer.visible&&cam.position.z-kemer.position.z<9){kemer.visible=false}
  if(G.state==='run'&&fans.length&&fans[0].o.visible&&fans[0].o.position.z>P.z+16){fans.forEach(h=>h.o.visible=false)}
  if(!confetti||!confetti.visible)return;confT-=dt;if(confT<=0){confetti.visible=false;return}
  const p=confetti.geometry.attributes.position.array,v=confetti.userData.v;
  for(let i=0;i<p.length;i+=3){v[i+1]-=9*dt;v[i]*=0.985;v[i+2]*=0.985;if(v[i+1]<-2.5)v[i+1]=-2.5;p[i]+=v[i]*dt;p[i+1]=Math.max(0.05,p[i+1]+v[i+1]*dt);p[i+2]+=v[i+2]*dt}
  confetti.geometry.attributes.position.needsUpdate=true;
}
function gameOver(){
  G.state='over';ensureDay();
  const sh=P.shells;S.shell+=sh;S.totalShell+=sh;S.runs++;
  const newBest=P.score>S.best;if(newBest)S.best=Math.floor(P.score);S.bestDist=Math.max(S.bestDist,Math.floor(P.dist));
  taskEv('kabuk_tek',sh,true);taskEv('mesafe_tek',Math.floor(P.dist),true);taskEv('puan_tek',Math.floor(P.score),true);taskEv('kosu',1);taskEv('kabuk_top',sh);
  save();logEv('kosu_bitti',{puan:Math.floor(P.score),mesafe:Math.floor(P.dist)});
  $('hud').classList.add('hide');
  openModal(`<h2>${newBest?'🏆 YENİ REKOR!':'Teyze yakaladı! 👡'}</h2>
   <div class="res"><div>Puan<b>${Math.floor(P.score).toLocaleString('tr-TR')}</b></div><div>Mesafe<b>${Math.floor(P.dist)} m</b></div><div>Kabuk<b>🐚 ${sh}</b></div><div>Rekor<b>${S.best.toLocaleString('tr-TR')}</b></div></div>
   <div id="srSon" class="cent" style="font-weight:800;margin:4px 0 8px"></div>
   ${tasksHtml(true)}
   <button class="btn b-or big mt" id="goAgain" style="width:100%">TEKRAR KOŞ</button>
   <button class="btn b-bl mt" id="goMenu" style="width:100%">Menü</button>`,true);
  $('goAgain').onclick=()=>{sfx('click');startRun()};
  $('goMenu').onclick=()=>{sfx('click');showMenu()};
  srSonuc(P.dist,(performance.now()-(P.srT||0))/1000);
}
/* haftalık sıralama (../siralama.js) */
function srSonuc(m,s){if(!window.SR)return;const e=$('srSon'),g=SR.kosu(m,s);
  SR.liste(SR.hafta()).then(()=>{if(!e.isConnected)return;const b=document.createElement('button');b.className='btn b-pu';b.style.cssText='width:100%;margin-top:6px;font-size:18px;padding:10px';b.textContent=SR.isim()?'🏆 Haftanın Sıralaması':'🏆 Haftanın yarışına katıl';b.onclick=()=>{sfx('click');SR.ac()};e.append(b);
    return g.then(r=>{if(r&&e.isConnected)e.prepend(r.sira?`Bu hafta ${r.sira}. sıradasın! En iyin ${SR.f(r.p)} m`:`Bu haftaki en iyin ${SR.f(r.p)} m`)})}).catch(()=>{});g.catch(()=>{})}
function showMenu(){
  closeModal();ensureDay();G.state='menu';G.menuPhase=0;resize();
  if(P){obstacles.forEach(o=>release(o));obstacles.length=0;coins.forEach(c=>releaseCoin(c));coins.length=0;pickups.forEach(p=>scene.remove(p.o));pickups.length=0;terlikP&&(scene.remove(terlikP.o),terlikP=null)}
  teyze.visible=false;tr.shadow.visible=false;doktor.visible=false;board.visible=false;kip.visible=true;$('warn').classList.add('hide');
  if(kemer)kemer.visible=false;fans.forEach(h=>h.o.visible=false);
  if(P){segs.forEach((s,i)=>{s.position.z=P.z-i*SEG+SEG})}
  $('hud').classList.add('hide');$('menu').classList.remove('hide');
  refreshMenu();
}
const WTXT={gunes:'☀️ Bugün hava güneşli — tam koşu havası!',ruzgar:'💨 Bugün rüzgarlı — zıplamalar daha uzun!',yagmur:'🌧️ Bugün yağmurlu — kabuklar 2 kat ama yerler kaygan!'};
function refreshMenu(){
  ensureDay();
  $('mShell').textContent=S.shell.toLocaleString('tr-TR');$('mBest').textContent=S.best.toLocaleString('tr-TR');
  $('bSound').textContent=S.sound?'🔊':'🔇';
  {const ch=curChar();$('cName').textContent=ch.e+' '+ch.n;$('cDesc').textContent=ch.d}
  $('weather').textContent=WTXT[S.day.weather]+'  ·  Çarpan x'+S.mult;
  const left=S.day.tasks.filter(t=>!t.done).length;const tb=$('tBadge');tb.textContent=left;tb.classList.toggle('hide',left===0);
  $('cBadge').classList.toggle('hide',S.login.claimed===dayKey());
  $('chBadge').classList.toggle('hide',S.day.chest);
  $('chestTxt').textContent=S.day.chest?untilMidnight():'Sandık';
}
function untilMidnight(){const n=new Date(),m=new Date(n);m.setHours(24,0,0,0);const s=Math.floor((m-n)/1000);return Math.floor(s/3600)+'s '+Math.floor(s%3600/60)+'dk'}
setInterval(()=>{if(G.state==='menu'&&S.day&&S.day.chest)$('chestTxt').textContent=untilMidnight();if(S.day&&S.day.key!==dayKey()&&G.state==='menu'){ensureDay();refreshMenu()}},20000);

/* ---------------- MODALLAR ---------------- */
function openModal(html,noClose){$('mcard').innerHTML=(noClose?'':'<button class="btn b-gy x" id="mx">✕</button>')+html;$('modal').classList.remove('hide');if(!noClose)$('mx').onclick=()=>{sfx('click');closeModal();refreshMenu()}}
function closeModal(){$('modal').classList.add('hide')}
function tasksHtml(small){
  ensureDay();
  return S.day.tasks.map(t=>{const d=taskDef(t.id);return`<div class="task ${t.done?'done':''}"><div class="t">${t.done?'✅ ':''}${d.t(t.n)}<div class="bar"><i style="width:${Math.min(100,t.p/t.n*100)}%"></i></div></div><div class="r">${t.done?'Alındı':'+'+d.r+' 🐚'}</div></div>`}).join('')
   +(small?'':`<p class="cent" style="font-weight:800;margin:10px 0 0">3 görevin hepsini bitir → kalıcı çarpan <b>x${S.mult+1}</b>!<br><small>Görevler her gece 00:00'da yenilenir.</small></p>`);
}
function openTasks(){openModal(`<h2>📋 Günlük Görevler</h2>${tasksHtml()}`)}
const CAL=[40,60,80,120,160,220,'skin'];
function openCal(){
  const today=dayKey();const claimedToday=S.login.claimed===today;
  let streak=S.login.streak||0;
  let next=claimedToday?streak:(S.login.last===yesterdayKey()?streak%7+1:1);
  let h='<h2>📅 Giriş Takvimi</h2><p class="cent" style="margin:0 0 8px;font-weight:800">Her gün gir, ödülü kap! Gün kaçırırsan baştan başlar.</p><div class="cal">';
  for(let i=1;i<=7;i++){const v=CAL[i-1];const got=i<next||(claimedToday&&i===next);const isT=i===next;
    h+=`<div class="day ${got?'got':''} ${isT?'today':''} ${i===7?'big':''}">${i}. gün<b>${v==='skin'?'👑':'🐚'}</b>${v==='skin'?'Altın Kıpır!':v}</div>`}
  h+='</div>';
  h+=claimedToday?'<p class="cent mt" style="font-weight:800">Bugünkü ödülü aldın. Yarın gel! 👋</p>':`<button class="btn b-or big mt" id="calGet" style="width:100%">Ödülü Al</button>`;
  openModal(h);
  if(!claimedToday)$('calGet').onclick=()=>{
    const v=CAL[next-1];S.login={last:today,streak:next,claimed:today};
    if(v==='skin'){if(!S.skins.includes('altin')){S.skins.push('altin');toast('👑 Altın Kıpır senin!')}else{S.shell+=500;toast('+500 🐚')}}
    else{S.shell+=v;toast(`+${v} 🐚`)}
    sfx('chest');save();openCal();refreshMenu()};
}
function openChest(){
  ensureDay();
  if(S.day.chest){openModal(`<h2>🎁 Günlük Sandık</h2><p class="cent big" style="font-weight:800">Bugünkü sandığı açtın.<br>Yeni sandık: <b>${untilMidnight()}</b></p>`);return}
  openModal(`<h2>🎁 Günlük Sandık</h2><div class="cent" style="font-size:90px;line-height:1.1" id="chIcon">🎁</div><button class="btn b-pk big" id="chOpen" style="width:100%">AÇ!</button>`);
  $('chOpen').onclick=()=>{
    const r=Math.random();let txt;
    if(r<0.55){const v=pick([40,60,80,100,120,150]);S.shell+=v;txt=`🐚 ${v} kabuk`}
    else if(r<0.75){S.tickets.doktor++;txt='🐞 Doktor Bileti (bedava canlanma)'}
    else if(r<0.92){S.tickets.kaykay++;txt='🛹 Başlangıç Kaykayı'}
    else{S.shell+=300;txt='💎 BÜYÜK İKRAMİYE: 300 kabuk!'}
    S.day.chest=true;save();sfx('chest');
    $('chIcon').textContent='✨';$('chOpen').outerHTML=`<p class="cent big" style="font-weight:800">${txt}</p>`;refreshMenu()};
}
function openWard(){
  let h='<h2>👕 Kıpır\'ın Dolabı</h2><p class="cent" style="margin:0 0 8px;font-weight:800">🐚 '+S.shell.toLocaleString('tr-TR')+(S.char!=='kipir'?'<br><small>Bu kıyafetler Kıpır için. Görmek için Kıpır\'ı seç.</small>':'')+'</p><div class="skins">';
  for(const s of SKINS){const own=S.skins.includes(s.id),on=S.skin===s.id;
    h+=`<div class="skin"><div class="sw" style="background:linear-gradient(135deg,${s.body},${s.wing} 60%,${s.ring})">${s.e}</div>${s.n}
     ${on?'<button class="btn b-gy" disabled>Giyildi</button>':own?`<button class="btn b-bl" data-wear="${s.id}">Giy</button>`:s.id==='altin'?`<button class="btn b-or" data-buy="${s.id}">${s.price} 🐚</button><small style="display:block;margin-top:4px">ya da takvimin 7. günü</small>`:`<button class="btn b-or" data-buy="${s.id}">${s.price} 🐚</button>`}</div>`}
  openModal(h+'</div>');
  document.querySelectorAll('[data-wear]').forEach(b=>b.onclick=()=>{S.skin=b.dataset.wear;save();applySkin();sfx('click');openWard()});
  document.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{const s=SKINS.find(x=>x.id===b.dataset.buy);if(S.shell<s.price){toast('Yeterli kabuğun yok 🐚');return}S.shell-=s.price;S.skins.push(s.id);S.skin=s.id;save();applySkin();sfx('chest');toast(s.n+' senin!');openWard();refreshMenu()});
}
function togglePause(){
  if(G.state==='run'){G.state='pause';openModal(`<h2>⏸ Mola</h2>${tasksHtml(true)}<button class="btn b-or big mt" id="pRes" style="width:100%">Devam</button>
     <div class="row mt"><button class="btn b-gy" id="pSnd">${S.sound?'🔊 Ses açık':'🔇 Ses kapalı'}</button><button class="btn b-gy" id="pMus">${S.music?'🎵 Müzik açık':'🎵 Müzik kapalı'}</button></div>
     <button class="btn b-rd mt" id="pQuit" style="width:100%">Koşuyu bitir</button>`,true);
    $('pRes').onclick=()=>{closeModal();G.state='run';last=performance.now()};
    $('pSnd').onclick=()=>{S.sound=!S.sound;save();$('pSnd').textContent=S.sound?'🔊 Ses açık':'🔇 Ses kapalı'};
    $('pMus').onclick=()=>{setMusic(!S.music);$('pMus').textContent=S.music?'🎵 Müzik açık':'🎵 Müzik kapalı'};
    $('pQuit').onclick=()=>{closeModal();gameOver()};
  }
}
$('hPause').onclick=()=>{sfx('click');togglePause()};
$('bPlay').onclick=()=>{sfx('click');startRun()};
let charLoading=false;
function changeChar(d){if(charLoading)return;const i=CHARS.findIndex(c=>c.id===S.char);S.char=CHARS[(i+d+CHARS.length)%CHARS.length].id;save();sfx('click');refreshMenu();
  if(T[S.char]){buildKip();return}
  charLoading=true;$('bPlay').disabled=true;$('cName').textContent='Yükleniyor…';
  loadOne(S.char,()=>{charLoading=false;$('bPlay').disabled=false;if(!T[S.char])S.char='kipir';buildKip();refreshMenu()})}
$('cPrev').onclick=()=>{initAudio();changeChar(-1)};$('cNext').onclick=()=>{initAudio();changeChar(1)};
$('bTasks').onclick=()=>{initAudio();sfx('click');openTasks()};
$('bCal').onclick=()=>{initAudio();sfx('click');openCal()};
$('bChest').onclick=()=>{initAudio();sfx('click');openChest()};
$('bWard').onclick=()=>{initAudio();sfx('click');openWard()};
$('bSound').onclick=()=>{initAudio();S.sound=!S.sound;setMusic(S.sound);save();refreshMenu()};
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(G.state==='run')togglePause();if(AC)AC.suspend()}else if(AC)AC.resume()});

/* ---------------- BAŞLAT ---------------- */
ensureDay();
loadAll(()=>{
  makeAds();makeHumanVariants();buildWorld();buildActors();makeRain();makeCoinIM();
  P={z:0,x:0,dist:0};resetRun();
  setPhase(0);
  $('loading').classList.add('hide');
  showMenu();
  requestAnimationFrame(t=>{last=t;loop(t)});
  initAnalytics();
});
window.__sk={get kip(){return kip},get kr(){return kr},get teyze(){return teyze},get tr(){return tr},cam,animWalk,coinLine,placeOb,drawCoins,R,scene,G,get P(){return P},S,act,startRun,gameOver,showMenu,obstacles,coins,T};
})();
