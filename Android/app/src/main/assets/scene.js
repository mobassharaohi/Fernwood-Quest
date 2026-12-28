import {clamp} from './world.js';

import {heroes,outfit} from './shop.js';
const art={};
let current='fox';
export function wear(id){current=id}
const TAU=Math.PI*2;
const sin=Math.sin,cos=Math.cos;
export function reduce(value){reduced=value||matchMedia('(prefers-reduced-motion:reduce)').matches;if(reduced){particles.length=0;kick=0}}
let reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const assets='idle leap run sign spike chest cliff ledge grove maple moon bloom cave frost sky coin double guard magnet'.split(' ');
for(const h of heroes.slice(1))for(const pose of ['idle','run','leap'])assets.push(outfit(h.id,pose));
export const ready=Promise.all(assets.map(name=>new Promise((resolve,reject)=>{
  const a=new Image();
  art[name]=a;
  a.onload=()=>{if(['coin','double','guard','magnet'].includes(name)){const coin=document.createElement('canvas');coin.width=coin.height=128;coin.getContext('2d').drawImage(a,0,0,128,128);art[name]=coin}resolve()};a.onerror=()=>reject(name);
  a.src='./art/'+name+(['coin','double','guard','magnet'].includes(name)?'.svg':'.webp');
})));
const c=document.getElementById('scene');
const g=c.getContext('2d',{alpha:false});
let W,H,scale,dpr,groundY,cam=0,panY=0,first=true;
let particles=[],clock=0,kick=0;
const motes=Array.from({length:52},(_,i)=>({x:((i*73+64)%101)/101,y:((i*37+18)%97)/97,r:(i*7%19)/9+.7}));
export function resize(){
  const w=c.clientWidth||innerWidth,h=c.clientHeight||innerHeight;
  dpr=Math.min(2,devicePixelRatio||1,2800/Math.max(w,h));
  c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);
  const aspect=w/h;
  W=aspect>=1?clamp(720*aspect,1020,Math.max(1450,aspect*603)):clamp(520+aspect*420,690,940);
  H=W/aspect;
  scale=c.width/W;
  groundY=H*(aspect<.82?.61:aspect<1.27?.68:.735);
  first=true;
}
export function recenter(){first=true;particles.length=0;kick=0}
export function burst(x,y,colors,n=9,power=130){
  if(reduced)return;
  for(let i=0;i<n;i++){
    const angle=TAU*i/n+Math.random()*.3;
    const k=power*(.45+.7*Math.random()),life=.25+Math.random()*.35;
    particles.push({x,y,vx:cos(angle)*k,vy:sin(angle)*k-power*.63,life,t:life,r:2+Math.random()*4.5,col:colors[i%colors.length]});
  }
}
export function shake(){if(!reduced)kick=.18}
function dot(x,y,r,color){
  g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=color;g.fill();
}
function shadow(x,y,w=42,h=8){
  g.fillStyle='#1f321479';g.beginPath();g.ellipse(x,y,w,h,0,0,TAU);g.fill();
}
function sprite(a,x,y,w,h,dir=1,rad=0){
  g.save();g.translate(x,y);if(rad)g.rotate(rad);if(dir<0)g.scale(-1,1);
  g.drawImage(a,-w/2,-h,w,h);g.restore();
}
function background(world){
  const a=art[world.spec.art];
  const aspect=W/H;
  const w=Math.max(W*1.09,H*clamp(aspect*.48+1,1.25,1.777));
  const h=Math.max(H*1.05,w/1.88);
  const flow=reduced?0:cam/world.end;
  const inset=(w-W)*(aspect<.85?.75:.32);
  const x=clamp(-inset-flow*Math.min(W*.23,(w-W)*.64),W-w,0);
  const y=-(h-H)*.36+panY*.07;
  g.drawImage(a,x,Math.min(y,0),w,h);
  const shade=g.createLinearGradient(0,H*.65,0,H);
  shade.addColorStop(0,'#083f5000');shade.addColorStop(1,world.index===2?'#051834aa':'#0534388c');
  g.fillStyle=shade;g.fillRect(0,H*.65,W,H*.35);
  if(reduced)return;
  for(let j=0;j<motes.length;j++){
    const m=motes[j],t=clock*.8+j*11.4;
    const mx=((m.x-cam*.09/W+2)%1)*W+16*sin(t*.4),my=m.y*H+24*sin(t*.71);
    g.globalAlpha=.48+.41*cos(t*1.6);
    dot(mx,my,m.r*2.5,'#ffef652e');dot(mx,my,m.r,world.index===2?'#c1faff':'#fffec1');
  }
  g.globalAlpha=1;
  // A pair of tiny butterflies, well behind the playable route.
  for(let j=0;j<3;j++){
    const t=clock*(1+j*.23)+j*47;
    const x=W*(.255+j*.31)+cos(t*.62)*45,y=H*(j===1?.24:.38)+sin(t*1.1)*18+7*cos(t*2.4);
    g.save();g.translate(x,y);g.rotate(.37*sin(t*1.45));g.scale(.42+Math.abs(cos(t*8))*.7,1);
    g.fillStyle=j===0?'#fffce1':j===1?'#f8c75b':'#d4fbfa';
    for(const side of [-1,1]){
      g.beginPath();g.ellipse(side*5,-4,3.7,7,side*.84,0,TAU);g.fill();
      g.beginPath();g.ellipse(side*3.8,2.3,2.9,3.8,-side*.83,0,TAU);g.fill();
    }
    g.restore();
  }
}
function island(b,index){
  const tall=b.w>=410;
  const a=tall?art.cliff:art.ledge;
  const extent=tall?clamp(b.w*.42,224,290):clamp(b.w*.39,114,150);
  const x=b.x-9,y=b.y-extent*(tall?.22:.28),width=b.w+18;
  if(b.x>cam+W+30||b.x+b.w<cam-30)return;
  g.save();
  if(!reduced&&b.drop>0&&b.drop<.98)g.translate(3*sin(clock*67),0);
  if(b.id%2){g.translate(b.x*2+b.w,0);g.scale(-1,1);}
  // Preserve whole tufts and hanging roots at each side when the ledge is narrow.
  const sourceW=tall?1536:1190;
  if(tall){
    g.drawImage(a,x,y,width,extent);
  }else{
    const half=sourceW/2;
    g.drawImage(a,0,0,half,335,x,y,width/2+.45,extent);
    g.drawImage(a,1536-half,0,half,335,x+width/2-.45,y,width/2+.45,extent);
  }
  g.restore();
  if(b.pad){
    g.save();g.translate(b.x+b.w-69,b.y);
    shadow(0,3,54,8);g.fillStyle='#ffe58b';g.fillRect(-27,-18,54,22);
    g.lineWidth=5;g.strokeStyle='#642622';g.fillStyle='#fb4527';
    g.beginPath();g.ellipse(0,-20,51,21,0,0,TAU);g.fill();g.stroke();
    for(let i=-1;i<=1;i++)dot(i*31,i?-20:-29,i?6:9,'#fffab5');
    g.restore();
  }
  if(b.drop!=null){
    g.save();g.translate(b.x,b.y);
    for(let i=0;i<3;i++){
      const c=b.w*(i+1)/4;
      g.beginPath();g.moveTo(c-11,-12);g.lineTo(c+5,6);g.lineTo(c-4,19);g.lineTo(c+21,41);
      g.lineWidth=10;g.strokeStyle='#5b260e';g.stroke();
      g.lineWidth=5;g.strokeStyle=b.drop>0?'#ff5739':'#ffb229';g.stroke();
    }
    g.restore();
  }
}
function flag(b,saved){
  const x=b.x+78,y=b.y;
  shadow(x,y,20,5);
  g.fillStyle='#61391e';g.fillRect(x-5,y-141,10,142);
  g.fillStyle='#e7a14e';g.fillRect(x-3,y-141,4,139);
  dot(x,y-143,10,'#743d1e');dot(x,y-145,7,'#ffbf25');dot(x-2,y-147,3,'#fff7a5');
  const start=y-(saved?133:107),wav=sin(clock*4)*5;
  g.beginPath();g.moveTo(x+1,start);g.quadraticCurveTo(x+38,start-10,x+85,start+wav);
  g.lineTo(x+64,start+22+wav);g.lineTo(x+85,start+44+wav);
  g.quadraticCurveTo(x+38,start+34,x+1,start+46);g.closePath();
  g.strokeStyle='#572d23';g.lineWidth=4;g.stroke();g.fillStyle=saved?'#30c596':'#ef5540';g.fill();
  g.fillStyle='#fff5b7';
  if(saved){g.beginPath();g.moveTo(x+19,start+19);g.lineTo(x+29,start+28);g.lineTo(x+47,start+9);g.strokeStyle='#fff5b7';g.lineWidth=6;g.stroke()}
  else{g.beginPath();g.moveTo(x+32,start+6);g.lineTo(x+45,start+19);g.lineTo(x+32,start+32);g.lineTo(x+19,start+19);g.fill()}
}
function heroSprite(p){
  const air=!p.ground,run=!air&&Math.abs(p.vx)>20;
  const phase=clock*18.9;
  const bounce=run?Math.max(0,Math.sin(phase))*9:0;
  const pose=air?'leap':run&&sin(phase)>-.45?'run':'idle';
  const body=art[outfit(current,pose)];
  const breathe=reduced?0:sin(clock*3.5)*1.9;
  const width=current==="bunny"?(pose==="run"?107:90):current==="panda"?(pose==="run"?108:92):pose==="leap"?109:pose==="run"?119:100;
  const height=Math.min(current==="bunny"?112:103,width*body.naturalHeight/body.naturalWidth);
  const squat=p.land*82;
  if(p.ground)shadow(p.x,p.y+2,45,8);
  if(p.shield>0&&Math.floor(p.shield*12)%2===0)g.globalAlpha=.46;
  sprite(body,p.x-p.facing*(current==="bunny"||current==="panda"?3:8),p.y+6-bounce,width+squat*.54,height+breathe-squat,p.facing,air?p.facing*clamp(p.vy/2900,-.13,.42):0);
  g.globalAlpha=1;
}
function treasure(goal){
  let {x,y}=goal;
  const light=g.createRadialGradient(x,y-44,28,x,y-44,143);
  light.addColorStop(0,'#fff695ce');light.addColorStop(1,'#fff38c00');
  g.fillStyle=light;g.fillRect(x-148,y-196,296,296);
  shadow(x,y,68,9);sprite(art.chest,x,y+3,135,105);
  for(let i=0;i<12;i++){
    let t=(clock*.48+i*.19)%1;
    dot(x+88*sin(i*4.2+t),y-64-100*t,4*sin(t*3.14),'#ffffb0');
  }
}
function coins(world){
  for(const c of world.coins){
    const x=c.base.x+c.off;
    if(c.taken||x<cam-50||x>cam+W+50)continue;
    const t=reduced?0:clock*3.7+x*.015;
    const y=c.base.y-c.h+sin(t)*4.7;
    const r=21.6,sw=r*(1-.12*(.5+.5*sin(t)));
    dot(x,y,r+5,'#fff18c52');dot(x,y,r+2,'#fff9ac90');
    g.drawImage(art.coin,x-sw,y-r,sw*2,r*2);
    if(sin(t)>.75)dot(x-11,y-12,3.5*(sin(t)-.75)*4,'#fffef5');
  }
}
export function paint(world,dt){
  const p=world.fox;
  clock+=dt;kick=Math.max(kick-dt,0);
  const target=clamp(p.x-W*.31,0,world.end-W);
  const lift=clamp(-p.y-(groundY-H*.25-110),0,410);
  const s=first?1:1-Math.exp(-dt*10.2);
  cam+=(target-cam)*s;
  panY+=(lift-panY)*(first?1:1-Math.exp(-dt*8));first=false;
  g.setTransform(scale,0,0,scale,0,0);
  g.imageSmoothingEnabled=true;
  background(world);
  g.translate(-cam+kick*24*sin(clock*130),groundY+panY+kick*18*cos(clock*105));
  for(const b of world.islands)island(b,world.index);
  if(cam<175){shadow(82,0,32,5);sprite(art.sign,83,6,92,89)}
  if(Math.abs(world.flag.x-cam)<W+180)flag(world.flag,world.saved);
  if(world.goal.x-cam<W+180)treasure(world.goal);
  coins(world);
  for(const it of world.items){
    if(it.taken||it.base.drop>.98)continue;
    const x=it.base.x+it.off,y=it.base.y-it.h+(reduced?0:Math.sin(clock*4)*5);
    if(x<cam-54||x>cam+W+54)continue;
    dot(x,y,43,'#fffaae55');dot(x,y,38,'#fffccb88');
    g.drawImage(art[it.kind],x-35,y-35,70,70);
  }
  if(world.power.guard){
    dot(p.x,p.y-43,65,'#91feff4d');g.strokeStyle='#d6fffe';g.lineWidth=4;g.stroke();
  }
  for(const e of world.enemies){
    if(!e.alive)continue;
    let x=e.base.x+e.off,y=e.base.y;
    if(x<cam-120||x>cam+W+120)continue;
    shadow(x,y,35,6);sprite(art.spike,x,y+5,83,63+2.4*sin(clock*15),e.v<0?1:-1);
  }
  heroSprite(p);
  if(world.power.guard||world.power.magnet){
    g.lineWidth=4;g.strokeStyle=world.power.guard?'#60e7ff':'#ffc6ff';
    const r=world.power.guard?68:75;
    g.beginPath();g.arc(p.x,p.y-43,r,clock*5,clock*5+1.6);g.stroke();
    g.beginPath();g.arc(p.x,p.y-43,r,clock*5+3.14,clock*5+4.74);g.stroke();
  }
  for(let j=particles.length-1;j>=0;j--){
    const a=particles[j];a.t-=dt;
    if(a.t<=0){particles.splice(j,1);continue;}
    a.x+=a.vx*dt;a.vy+=dt*515;a.y+=a.vy*dt;
    g.globalAlpha=clamp(a.t*6,0,1);
    dot(a.x,a.y,a.r*(.45+a.t/a.life*.55),a.col);
  }
  g.globalAlpha=1;
  g.setTransform(1,0,0,1,0,0);
}
