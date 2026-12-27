'use strict';
const $=id=>document.getElementById(id), canvas=$('game'), ctx=canvas.getContext('2d');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), rand=a=>a[Math.floor(Math.random()*a.length)];
const read=k=>{try{return +localStorage.getItem('dash.'+k)||0}catch{return 0}};
function write(k,n){try{localStorage.setItem('dash.'+k,n)}catch{}}
let mode='home', bank=read('bank'), best=read('best'), muted=!!read('mute'), audio,ready=false;
let W,H,horizon,ground,L,zoom,pixel,dist,speed,elapsed,lane,x,jump,slide,magnet,charge,earned,level,items,particles,route,nextRow,step,noticeUntil,starting=0;
const art={}, names=['street','auto','money','move0','move1',...Array.from({length:8},(_,i)=>'run'+i)];
const loaded=Promise.all(names.map(n=>new Promise((resolve,reject)=>{
 let img=art[n]=new Image();img.onload=resolve;img.onerror=reject;img.src=n+'.webp';
}))).then(()=>ready=true).catch(()=>{ $('start').querySelector('span').textContent='RELOAD';return false });
function resize(){
 const rect=canvas.parentElement.getBoundingClientRect();W=rect.width;H=rect.height;
 pixel=Math.min(devicePixelRatio||1,2,1920/Math.max(W,H));canvas.width=Math.round(W*pixel);canvas.height=Math.round(H*pixel);
 ctx.setTransform(pixel,0,0,pixel,0,0);
 horizon=H*(W/H<.9?.31:.37);ground=H*.835;L=Math.min(W*.287,H*.344);zoom=clamp(10*H/W,8.5,16);
 if(items && !['help','home'].includes(mode))draw();
}
window.addEventListener('resize',resize);resize();
function sfx(f,to,len=.1,type='sine',amp=.055){
 if(muted)return;
 try{
  audio??=new (window.AudioContext||window.webkitAudioContext)();
  if(audio.state==='suspended')audio.resume();
  const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
  o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+len);
  g.gain.setValueAtTime(amp,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);
  o.connect(g).connect(audio.destination);o.start();o.stop(t+len);
 }catch{}
}
function icon(id,name,label){$(id).querySelector('use').setAttribute('href','#'+name);$(id).setAttribute('aria-label',label);$(id).title=label}
function setSound(){icon('sound',muted?'mute':'vol',muted?'Enable sound':'Mute sound')}
setSound();
$('sound').onclick=()=>{muted=!muted;write('mute',+muted);setSound();$('sound').blur();sfx(400,700)};
if(!document.fullscreenEnabled)$('fullscreen').hidden=true;
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('fullscreen').hidden=true}};
document.addEventListener('fullscreenchange',()=>{const full=!!document.fullscreenElement;icon('fullscreen',full?'shrink':'expand',full?'Exit full screen':'Full screen');resize()});
const dollars=n=>'$'+n.toLocaleString('en-US'),meters=n=>Math.floor(n).toLocaleString('en-US')+' m';
function hud(){
 $('dollars').textContent=dollars(['home','help'].includes(mode)?bank:earned);
 $('record').textContent=meters(best);
}
function show(m){
 if(m==='run')$('distance').textContent=meters(dist);
 mode=m;document.body.dataset.mode=m;const modal=['pause','end','help'].includes(m);
 $('overlay').hidden=!modal;$('home').inert=modal;document.querySelector('header').inert=modal;
 if(m!=='run'){$('speed').textContent='';$('tip').textContent=''}
 if(modal){
  $('heading').textContent={help:'How to play',pause:'Paused',end:'Run over'}[m];
  $('go').querySelector('span').textContent={help:'PLAY',pause:'RESUME',end:'PLAY AGAIN'}[m];
  if(m!=='help'){
   $('meters').textContent=meters(dist);$('earned').textContent=dollars(earned);
   $('badge').textContent=(m==='end'&&newBest)?'New personal best!':'Best distance  ·  '+meters(Math.max(best,dist));
  }
  $('go').focus({preventScroll:true});
 }else document.activeElement?.blur();
 hud();
}
let newBest=false;
function home(){if(mode==="pause"){best=Math.max(best,Math.floor(dist));write("best",best)}starting++;show('home');sfx(450,240)}
function pause(){if(mode==='run'){ $('cause').textContent='';show('pause');sfx(370,190)}}
function resume(){if(mode==='pause'){last=performance.now();show('run');sfx(300,670)}}
function end(k){
 $('distance').textContent=meters(dist);
 newBest=Math.floor(dist)>best;best=Math.max(best,Math.floor(dist));write('best',best);
 $('cause').textContent={auto:'Switch lanes to dodge the rickshaw.',bar:'Jump over the striped barrier.',gate:'Slide under the blue gate.'}[k];
 draw();show('end');sfx(155,31,.52,'triangle',.18);
}
function help(){sfx(430,620);show('help')}
$('how').onclick=help;$('homeBtn').onclick=home;$('pause').onclick=pause;
$('close').onclick=()=>mode==='pause'?resume():home();
$('go').onclick=()=>mode==='pause'?resume():start();$('start').onclick=start;
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});window.addEventListener('blur',pause);
const add=(z,l,k)=>items.push({z,l,k,done:false});
function row(){
 const z=nextRow, spacing=Math.max(19,26-Math.floor(z/180)),prev=route;
 if(step===0){add(z,0,'auto');route=1}
 else if(step===1||step===2){
  for(let l=-1;l<=1;l++)add(z,l,step===1?'bar':'gate');
 }else{
  route=rand([-1,0,1].filter(l=>Math.abs(l-prev)<=1 && (l!==prev||Math.random()<.4)));
  let others=[-1,0,1].filter(l=>l!==route);
  if(Math.random()<.5)others.reverse();
  const obstacle=rand(['bar','gate','auto','auto']);
  add(z,others[0],obstacle);
  if(Math.random()<Math.min(.92,.46+z/1350))add(z,others[1],rand(['bar','gate','auto','auto']));
  if(step%5===4 || (z>380 && Math.random()<.26)){
    add(z,route,rand(['bar','gate']));
  }
 }
 const coinLane=step===0?0:route;
 for(let i=0;i<4;i++)add(z-spacing+5+i*(spacing-10)/4,coinLane,'money');
 nextRow+=spacing;step++;
}
async function start(){
 const token=++starting;
 sfx(200,750,.25,'triangle',.1);
 if(!ready){
  const btn=$(mode==='home'?'start':'go').querySelector('span');let label=btn.textContent;btn.textContent='...';
  if(!await loaded){location.reload();return}btn.textContent=label;
  if(token!==starting)return;
 }
 dist=elapsed=x=lane=earned=magnet=charge=level=step=noticeUntil=0;
 jump=slide=-1;speed=10;items=[];particles=[];nextRow=31;route=0;
 while(nextRow<120)row();
 last=performance.now();show('run');resize();
}
function control(dir){
 if(mode!=='run')return;
 if(dir===1||dir===-1){
  const n=clamp(lane+dir,-1,1);if(n!==lane)sfx(250,85,.1,'triangle');lane=n;
 }else if(dir===2&&jump<0){
  jump=0;slide=-1;sfx(230,840,.23,'triangle',.09);
 }else if(dir===-2&&slide<0){
  jump=-1;slide=0;sfx(300,52,.24,'triangle',.09);
 }
}
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 const key=e.key.toLowerCase(), dir={arrowup:2,w:2,arrowdown:-2,s:-2,arrowleft:-1,a:-1,arrowright:1,d:1}[key];
 if([' ','enter'].includes(key)&&document.activeElement?.tagName==='BUTTON')return;
 if(dir||[' ','enter','escape','p'].includes(key))e.preventDefault();
 if(e.repeat)return;
 if(key==='escape'||key==='p'){
  if(mode==='pause')resume();else if(mode==='run')pause();else if(key==='escape'&&['help','end'].includes(mode))home();
 }else if(key===' '||key==='enter'){
  if(mode==='run')control(2);else if(mode==='pause')resume();else start();
 }else if(dir)control(dir);
});
let touch=null;
canvas.addEventListener('pointerdown',e=>{
 if(mode!=='run'||!e.isPrimary)return;touch={x:e.clientX,y:e.clientY,id:e.pointerId};canvas.setPointerCapture(e.pointerId);
});
function swipe(e,up){
 if(!touch||touch.id!==e.pointerId)return;
 const dx=e.clientX-touch.x,dy=e.clientY-touch.y;
 if(Math.max(Math.abs(dx),Math.abs(dy))>clamp(W*.045,16,36)){
  control(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):-2*Math.sign(dy));touch=null;
 }else if(up){control(2);touch=null}
}
canvas.onpointermove=e=>swipe(e,false);canvas.onpointerup=e=>swipe(e,true);canvas.onpointercancel=()=>touch=null;
const airtime=.83;
function lift(){return jump<0?0:4*(jump/airtime)*(1-jump/airtime)}
function take(l){
 earned+=100;bank+=100;write('bank',bank);hud();sfx(950,1780,.115);
 if(!magnet && ++charge>=10){magnet=7;charge=0;sfx(430,1780,.44,'triangle',.09)}
 const xx=W/2+x*L,yy=ground-L*(.41+lift()*.68);
 particles.push({xx,yy,life:.57,d:0,label:true});
 for(let i=0;i<9;i++)particles.push({xx,yy,life:.45,d:Math.random()*Math.PI*2,h:i%2});
}
const hints=['Swipe left or right','Jump the barriers','Slide under the gates'];
function update(dt){
 elapsed+=dt;speed=Math.min(21,10+dist/110);dist+=speed*dt;
 x+=clamp(lane-x,-7.2*dt,7.2*dt);
 if(jump>=0&&(jump+=dt)>airtime)jump=-1;
 if(slide>=0&&(slide+=dt)>.79)slide=-1;
 magnet=Math.max(0,magnet-dt);
 if(Math.floor(dist/250)>level){level++;noticeUntil=elapsed+1.4;sfx(450,1200,.26)}
 while(nextRow<dist+110)row();
 let hint='';
 for(const o of items){
  let dz=o.z-dist;if(o.done)continue;
  if(o.k==='money'){
   if(dz<.9&&dz>-1.15&&(magnet>0||Math.abs(x-o.l)<.51)){o.done=true;take(o.l)}
   continue;
  }
  if(dz>0&&dz<(o.z===31?18:7.2)&&o.z<=83){
   const n=Math.round((o.z-31)/26);
   if(n===0 && lane===0)hint=matchMedia('(pointer:coarse)').matches?hints[0]:'←  Switch lanes  →';
   if(n===1&&jump<0)hint='↑  '+hints[n];
   if(n===2&&slide<0)hint='↓  '+hints[n];
  }
  if(dz<.48&&dz>-.55&&Math.abs(o.l-x)<.50){
   if(o.k==='auto'||(o.k==='bar'&&lift()<.42)||(o.k==='gate'&&slide<0)){end(o.k);return}
   o.done=true;
  }
 }
 items=items.filter(o=>o.z-dist>-5);
 particles=particles.filter(p=>(p.life-=dt)>0);
 let dd=meters(dist);if($('distance').textContent!==dd)$('distance').textContent=dd;
 if(!hint)hint=magnet>0?'Cash magnet  •  '+Math.ceil(magnet)+'s':(dist>86?'Magnet  '+charge+' / 10':'');
 if($('tip').textContent!==hint)$('tip').textContent=hint;
 let note=elapsed<noticeUntil?level*250+' m!':'';
 if($('speed').textContent!==note)$('speed').textContent=note;
}
function poly(c,col,...a){
 c.fillStyle=col;c.beginPath();c.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);c.closePath();c.fill();
}
function box(c,col,x,y,w,h,r=0){c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
function grad(c,y1,y2,...colors){let g=c.createLinearGradient(0,y1,0,y2);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function oval(c,col,x,y,w,h){c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()}
function hazard(c,k,X,Y,s){
 c.save();c.translate(X,Y);c.scale(s/100,s/100);
 const gate=k==='gate',ht=gate?91:36;
 for(let i of [-34,34]){
  box(c,'#121d37',i-9,-5,18,6,2);
  box(c,'#263550',i-5,-ht+4,10,ht-6,1);
  box(c,'#6a83a5',i-4,-ht+6,3,ht-9,1);
  for(let a=8;a<ht-14;a+=12)box(c,gate?'#53dfff':'#ffcc45',i-5,-a,10,5);
 }
 if(!gate){
  box(c,'#592519',-45,-37,90,26,3);
  box(c,grad(c,-36,-13,'#ffbf2e','#ff5516','#df2b13'),-44,-36,88,22,2);
  for(let a=-43;a<35;a+=18)poly(c,'#fffbea',a,-15,a+8,-15,a+17,-35,a+9,-35);
  box(c,'#ffcc6e',-43,-36,86,2);
  for(let i of [-35,35]){box(c,'#60231c',i-5,-41,10,5,1);oval(c,'#ff7100',i,-42,4,5);oval(c,'#ffff7c',i-.7,-43,2.8,3)}
 }else{
  box(c,'#0a1a39',-46,-92,92,39,5);box(c,grad(c,-91,-56,'#51e6ff','#1475e5','#0e3d9d'),-45,-91,90,35,4);
  box(c,'#edfbff',-41,-89,82,1.5,1);box(c,'#49eeff',-43,-58,86,3);
  for(const i of [-26,0,26])poly(c,'#fff',i-10,-81,i,-73,i+10,-81,i+10,-72,i,-64,i-10,-72);
 }
 c.restore()
}
hazard($('bIcon').getContext('2d'),'bar',64,79,141);hazard($('gIcon').getContext('2d'),'gate',64,108,115);
const proj=z=>zoom/(zoom+z), roadY=p=>horizon+(ground-horizon)*p, roadX=(p,l)=>W/2+l*L*p;
function strip(color,a,b,u,v){poly(ctx,color,roadX(a,u),roadY(a),roadX(a,v),roadY(a),roadX(b,v),roadY(b),roadX(b,u),roadY(b))}
function drawRoad(){
 const c=ctx, mid=W/2;
 const bgW=Math.max(W,H*(W/H<.9?1.05:1.27)),bgH=bgW*.563,top=horizon-bgH*.546;
 const img=art.street,cut=Math.floor(img.height*.546);
 c.drawImage(img,0,0,img.width,cut,mid-bgW*.5,top,bgW,horizon-top+1);
 c.drawImage(img,0,cut,img.width,img.height-cut,mid-bgW*.5,horizon,bgW,H-horizon);
 const lastP=(H-horizon)/(ground-horizon)+.02;
 const road=grad(c,horizon,H,'#bf93a2','#716782','#4d4c6d','#363f60','#292e4b');
 strip(road,0,lastP,-1.68,1.68);
 strip(grad(c,horizon,H,'#ffbd8780','#ff8a5f26','#ff805302'),0,lastP,-1.67,-1.23);
 strip(grad(c,horizon,H,'#2e285010','#1c153638'),0,lastP,1.23,1.67);
 for(let j of [-1,1]){
  strip('#534459',0,lastP,1.55*j,1.76*j);
  strip('#ffd467',0,lastP,1.476*j,1.493*j);
  strip('#ffbd4b',0,lastP,1.51*j,1.52*j);
 }
 for(let n=65;n>=-4;n--){
  const z=n*1.65-dist%1.65;if(z< -zoom*.36-1.65)continue;
  const p=proj(z),q=proj(z+1.65);
  const odd=(Math.floor(dist/1.65)+n)%2;
  for(let j of [-1,1]){
   if(odd)strip('#fff5dadd',p,q,j*.49,j*.51);
   const l=j*1.555,r=j*1.68;
   const a=roadY(p),b=roadY(q),u=roadX(p,l),v=roadX(q,l),dy=L*.06;
   poly(c,odd?'#172039':'#e3a139',u,a,u,a-dy*p,v,b-dy*q,v,b);
   poly(c,odd?'#48506a':'#ffdc73',u,a-dy*p,roadX(p,r),a-dy*p,roadX(q,r),b-dy*q,v,b-dy*q);
  }
 }
 // Short perspective streaks follow the asphalt past the camera.
 for(let i=0;i<95;i++){
  const z=(i*13.617-dist%29+29)%29-3,p=proj(z),l=Math.sin(485*i)*1.47;
  strip(i%2?'#d7b6c916':'#0e0e361c',p,proj(z+.27+(i%8)*.14),l,l+.005);
 }
 for(let n=9;n>=0;n--){
  const z=10*n-dist%10;if(z<-zoom*.34)continue;
  const p=proj(z);
  for(const j of [-1,1]){
   const X=roadX(p,j*1.63),Y=roadY(p)-L*p*.055,s=L*p;
   if(X< -s*.1||X>W+s*.1)continue;
   box(c,'#17213b',X-s*.043,Y-s*.26,s*.086,s*.27,s*.015);
   box(c,'#526482',X-s*.03,Y-s*.22,s*.018,s*.21);
   box(c,'#ffaf22',X-s*.044,Y-s*.21,s*.088,s*.092,s*.01);
   box(c,'#fff1a2',X-s*.044,Y-s*.19,s*.088,s*.035);
  }
 }
}
function drawObject(o){
 const z=o.z-dist;
 if((o.k==='money'&&o.done)||z< -zoom*.35)return;
 const p=proj(z),s=L*p,c=ctx,Y=roadY(p);
 let X=roadX(p,o.l);
 if(o.k==='money'){
  const pull=magnet?clamp(1-z/9,0,1):0;
  X+=(roadX(p,x)-X)*pull;
  const yy=Y-s*(.27+Math.sin(elapsed*4+o.z)*.029+pull*lift()*.6);
  oval(c,'#19133155',X,Y,.163*s,.024*s);
  const g=c.createRadialGradient(X,yy,0,X,yy,.305*s);
  g.addColorStop(0,'#fff798cf');g.addColorStop(.56,'#ffff593d');g.addColorStop(1,'#ffea1900');
  oval(c,g,X,yy,.306*s,.306*s);
  const w=s*.405;
  c.drawImage(art.money,X-w*.5,yy-w*.251,w,w*.51);
  const a=.033*s*(1+Math.sin(elapsed*6+o.z*.6));
  c.save();c.translate(X+w*.39,yy-w*.24);poly(c,'#fffde4',0,-a,.19*a,-.18*a,a,0,.19*a,.15*a,0,a,-.2*a,.15*a,-a,0,-.16*a,-.14*a);c.restore();
 }else{
  oval(c,'#18112e80',X,Y,.45*s,.064*s);
  if(o.k==='auto'){
   const w=.855*s;c.drawImage(art.auto,X-w*.5,Y-w*1.09,w,w*1.11);
  }else hazard(c,o.k,X,Y,s);
 }
}
function drawHero(){
 const c=ctx,X=W/2+L*x,flight=lift(),cycle=elapsed*(2.05+speed*.037),f=Math.floor(cycle*8)%8;
 const size=L*(W/H<.8?.93:.77),feet=ground+size*.027-flight*L*.7;
 oval(c,'#12122f69',X,ground,.3*L-flight*.07*L,.055*L);
 oval(c,'#11112c65',X,ground,.21*L-flight*.08*L,.037*L);
 if(magnet>0){
  const glow=c.createRadialGradient(X,feet-.4*size,size*.28,X,feet-.4*size,size*.74);
  glow.addColorStop(0,'#41ffe28a');glow.addColorStop(1,'#35ffff00');
  oval(c,glow,X,feet-size*.4,size*.74,size*.74);
 }
 c.save();c.translate(X,feet);
 if(jump<0 && slide<0 && items.some(o=>o.k!=='money'&&!o.done&&Math.abs(x-o.l)<.54&&o.z-dist<7&&o.z>dist))c.globalAlpha=.64;c.rotate((lane-x)*.16);
 if(jump>=0)c.drawImage(art.move0,-.51*size,-.84*size,size*1.02,size*1.02);
 else if(slide>=0)c.drawImage(art.move1,-size*.345,-size*.68,size*.75,size*.75);
 else{
  const frame=[0,7,2,1,4,3,6,5][f],bounce=.015*Math.cos(cycle*Math.PI*4);
  c.drawImage(art['run'+frame],-size*.50,-size+bounce*size,size,size);
 }
 c.restore();
 for(const p of particles){
  c.save();c.globalAlpha=clamp(p.life*4,0,1);
  if(p.label){
   c.fillStyle='#bdff68';c.font='italic 700 '+clamp(L*.14,16,34)+'px Dash, sans-serif';c.lineWidth=4;c.strokeStyle='#103047';c.textAlign='center';
   const y=p.yy-L*(.22+(.57-p.life)*.52),tx=p.xx+(p.xx>W*.56?-1:1)*L*.47;c.strokeText('+$100',tx,y);c.fillText('+$100',tx,y);
  }else{
   const r=(.52-p.life)*L*1.1;
   c.translate(p.xx+Math.cos(p.d)*r,p.yy+Math.sin(p.d)*r);c.rotate(p.d+elapsed*3);
   box(c,p.h?'#7aff8d':'#ffda29',0,0,L*.055,L*.026);
  }
  c.restore();
 }
}
function draw(){
 drawRoad();
 const order=items.filter(o=>o.z-dist<94).sort((a,b)=>b.z-a.z);
 for(const o of order)if(o.z>=dist-.5)drawObject(o);
 drawHero();
 for(const o of order)if(o.z<dist-.5)drawObject(o);
}
let last=performance.now();
function tick(t){
 let dt=clamp((t-last)/1000,0,.065);last=t;
 if(mode==='run'){
  while(dt>0&&mode==='run'){const n=Math.min(dt,1/100);update(n);dt-=n}
  if(mode==='run')draw();
 }
 requestAnimationFrame(tick);
}
show('home');requestAnimationFrame(tick);
