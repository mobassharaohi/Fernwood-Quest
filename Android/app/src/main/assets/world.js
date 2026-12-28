import {addTrails} from './trails.js';
// All gameplay uses a fixed step in world units. The camera and HUD are independent.
export const STEP = 1 / 120;
export const levels = [
  {
    title: ['Sunlit Grove', 'রোদেলা বন'], art:'grove',
    // left edge, width, height above the starting path, optional motion (axis, amplitude, rate)
    islands: [
      [-190,655,0],[596,304,86],[1024,558,8],[1712,330,108],
      [2168,590,15],[2860,345,98],[3330,340,12],[3808,262,118],
      [4190,524,28],[4850,630,70]
    ],
    enemies:[[2,128,270,54],[4,302,492,70],[8,108,320,80]],
    checkpoint:4,
    coins:[
      [0,496,70,2,75],[0,650,148],[0,732,196],[1,28,126],[1,110,154],[1,192,126],[1,262,68],
      [2,124,144,3,75],[2,435,62,2,70],[3,55,67,4,73],[4,160,72,2,72],
      [4,340,154,3,70],[5,66,65,3,90],[6,74,72,3,90],[7,46,75,3,80],
      [8,82,157,4,72],[8,442,65],[9,58,72,3,77]
    ]
  },
  {
    title: ['Maple Hollow','ম্যাপল উপত্যকা'],art:'maple',
    islands:[
      [-180,640,0],[595,296,112],[1040,290,130,'y',62,1.4],[1500,508,44],
      [2162,256,160],[2580,322,68],[3060,560,0],[3790,270,134,'x',55,1.45],
      [4210,285,214],[4640,440,66],[5260,322,130,'y',72,1.5],[5770,670,62]
    ],
    enemies:[[3,84,382,78],[6,276,454,100],[9,90,324,94],[11,98,204,87]],
    checkpoint:6,
    coins:[
      [0,482,72,2,75],[0,660,157],[1,55,79,3,83],[2,65,70,3,80],[3,100,155,4,76],
      [4,55,66,3,72],[5,55,78,3,90],[6,140,66],[6,288,150,3,84],
      [7,62,81,3,75],[8,64,67,3,82],[9,95,147,4,74],[10,65,67,3,84],
      [11,71,154,3,85],[11,334,66,2,68]
    ]
  },
  {
    title: ['Moonlit Falls','চাঁদের ঝরনা'],art:'moon',
    islands:[
      [-170,600,0],[584,290,130,'y',42,1.3],[1055,234,234],[1478,452,92],
      [2140,265,132,'x',72,1.6],[2564,244,22],[3000,570,132],
      [3780,236,186,'y',85,1.5],[4225,312,98],[4705,306,177,'x',54,1.7],
      [5195,460,64],[5810,319,187,'y',55,1.56],[6310,260,118],[6744,668,24]
    ],
    enemies:[[3,108,304,107],[6,250,458,105],[8,80,227,86],[10,106,354,109],[13,84,245,94]],
    checkpoint:6,
    coins:[
      [0,475,72,2,70],[0,639,151],[1,54,78,3,80],[2,48,70,3,69],
      [3,104,154,4,75],[4,50,76,3,79],[5,47,72,3,73],[6,123,74],
      [6,256,148,4,69],[7,54,74,3,67],[8,78,160,3,70],[9,45,74,3,80],
      [10,94,151,4,78],[11,53,65,3,80],[12,51,62,3,76],[13,70,164,4,71],[13,390,72]
    ]
  }
];
addTrails(levels);
export const countCoins = l=>l.coins.reduce((n,c)=>n+(c[3]||1),0);
export const clamp = (v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export class Trail {
  constructor(level=0,signal=()=>{}){
    this.index=level;
    this.signal=signal;
    this.spec=levels[level];
    this.islands=this.spec.islands.map(([x,w,h,axis,amp,rate],id)=>({x,y:-h,w,x0:x,y0:-h,axis,amp,rate,id}));
    this.coins=this.spec.coins.flatMap(([i,x,h,n=1,space])=>Array.from({length:n},(_,j)=>({
      base:this.islands[i],off:x+j*(space||0),h,taken:false
    })));
    this.enemies=this.spec.enemies.map(([i,lo,hi,v])=>({base:this.islands[i],off:lo+23,lo,hi,v,alive:true}));
    const end=this.islands.at(-1);
    this.end=end.x+end.w;
    this.goal={x:this.end-140,y:end.y};
    this.flag=this.islands[this.spec.checkpoint];
    this.items=this.spec.items.map(([b,off,h,kind])=>({base:this.islands[b],off,h,kind,taken:false}));
    this.power={guard:0,magnet:0,double:0};this.earned=0;
    for(const i of this.spec.pads||[])this.islands[i].pad=true;
    for(const i of this.spec.drops||[])this.islands[i].drop=0;
    this.lives=3;this.score=0;this.time=0;this.saved=false;this.state='play';
    this.jumpBuffer=0;this.spawn();
  }
  spawn(){
    const base=this.islands[this.saved?this.spec.checkpoint:0];
    this.fox={x:this.saved?base.x+86:198,y:base.y,vx:0,vy:0,ground:base,grace:.11,airJump:true,facing:1,shield:this.time?1.35:0,land:0};
    this.jumpBuffer=0;
  }
  jump(){
    if(this.state==='play')this.jumpBuffer=.13;
  }
  hit(fall){
    const p=this.fox;
    if(p.shield>0&&!fall)return;
    if(this.power.guard>0){
      this.power.guard=0;
      if(fall){this.spawn();this.signal('recovered')}
      else p.shield=1.55;
      this.signal('protected',p.x,p.y-48);return;
    }
    this.lives--;
    this.signal('hurt',p.x,p.y-32);
    if(this.lives<=0){this.state='lost';this.signal('lost');return;}
    if(fall){this.spawn();this.signal('respawn');return;}
    p.shield=1.65;p.vy=-475;p.vx=-p.facing*170;p.grace=0;p.ground=null;p.airJump=true;
  }
  tick(direction=0){
    if(this.state!=='play')return;
    const p=this.fox,dt=STEP;
    this.time+=dt;
    for(const k of ['magnet','double'])this.power[k]=Math.max(0,this.power[k]-dt);
    for(const b of this.islands){
      b.prevY=b.y;
      if(b.drop>0){
        b.drop+=dt;
        if(b.drop>3.1){b.drop=0;b.y=b.y0}
        else if(b.drop>.98){
          if(p.ground===b)p.ground=null;
          b.y=b.y0+Math.min(1600,(b.drop-.98)**2*1480);
        }
      }
      if(!b.axis)continue;
      const x=b.x,y=b.y;
      const move=b.amp*Math.sin(this.time*b.rate);
      if(b.axis==='x')b.x=b.x0+move;else b.y=b.y0+move;
      if(b===p.ground){p.x+=b.x-x;p.y+=b.y-y}
    }
    p.shield=Math.max(0,p.shield-dt);p.land=Math.max(0,p.land-dt);
    const acc=(direction?2910:3550)*dt;
    p.vx+=clamp(direction*358-p.vx,-acc,acc);
    if(direction)p.facing=direction;
    if(p.ground)p.grace=.105;
    else p.grace=Math.max(0,p.grace-dt);
    if(this.jumpBuffer>0&&(p.grace>0||p.airJump)){
      const second=p.grace<=0;
      if(second)p.airJump=false;
      p.vy=second?-696:-772;
      p.grace=0;p.ground=null;p.land=0;this.jumpBuffer=0;
      this.signal(second?'airjump':'jump',p.x,p.y);
    }
    this.jumpBuffer=Math.max(0,this.jumpBuffer-dt);
    const lastY=p.y,landed=p.ground;
    p.x=clamp(p.x+p.vx*dt,50,this.end-58);
    p.vy=Math.min(1100,p.vy+1670*dt);p.y+=p.vy*dt;
    p.ground=null;
    for(const b of this.islands){
      if(b.drop>.98)continue;
      if(p.x+16<b.x||p.x-16>b.x+b.w)continue;
      if(p.vy>=0&&(lastY<=b.prevY+1||landed===b)&&p.y>=b.y-.01){
        if(!landed&&p.vy>100){p.land=.11;this.signal('land',p.x,b.y);}
        p.y=b.y;p.ground=b;p.vy=0;p.airJump=true;p.grace=.105;break;
      }
    }
    if(p.ground?.drop===0){p.ground.drop=dt;this.signal('crack',p.x,p.y)}
    if(p.ground?.pad&&Math.abs(p.x-(p.ground.x+p.ground.w-69))<=47){
      p.vy=-1115;p.grace=0;p.ground=null;p.airJump=true;p.land=0;
      this.signal('bounce',p.x,p.y);
    }
    if(p.y>265){this.hit(true);return;}
    for(const item of this.items){
      if(item.taken||item.base.drop>.98)continue;
      const x=item.base.x+item.off,y=item.base.y-item.h;
      if(Math.abs(p.x-x)<58&&Math.abs(p.y-52-y)<82){
        item.taken=true;this.power[item.kind]=item.kind==='guard'?1:10;
        this.signal(item.kind,x,y);
      }
    }
    for(const c of this.coins){
      if(c.base.drop>.98)continue;
      const x=c.base.x+c.off,y=c.base.y-c.h;
      const dx=Math.max(0,Math.abs(x-p.x)-24),dy=Math.max(0,Math.abs(y-p.y+41)-32);
      if(!c.taken&&dx*dx+dy*dy<(this.power.magnet>0?208*208:32*32)){
        c.taken=true;this.score++;const gain=this.power.double>0?2:1;this.earned+=gain;this.signal('coin',x,y,gain);
      }
    }
    if(!this.saved&&p.ground===this.flag&&p.x>=this.flag.x+28){
      this.saved=true;this.signal('flag',this.flag.x+80,this.flag.y-95);
    }
    for(const e of this.enemies){
      if(!e.alive)continue;
      e.off+=e.v*dt;
      if(e.off>=e.hi||e.off<=e.lo)e.v*=-1;
      const x=e.base.x+e.off,y=e.base.y;
      if(Math.abs(p.x-x)<49&&p.y>=y-47&&p.y-70<=y){
        if(p.vy>0&&lastY<=y-42){
          e.alive=false;p.vy=-555;p.ground=null;p.airJump=true;p.grace=0;
          this.signal('stomp',x,y-30);
        }else if(p.shield<=0){this.hit(false);if(this.state!=='play')return;}
      }
    }
    if(p.ground===this.islands.at(-1)&&Math.abs(p.x-this.goal.x)<70){
      this.state='won';this.signal('won',this.goal.x,this.goal.y-55);
    }
  }
}
