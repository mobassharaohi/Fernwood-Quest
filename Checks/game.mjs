import {Trail,levels,countCoins} from '../Android/app/src/main/assets/world.js';
import assert from 'node:assert/strict';
assert.equal(levels.length,20);
assert.equal(new Set(levels.map(l=>l.art)).size,7);
for(let i=0;i<20;i++){
 let seen=new Set(),events=[];
 const w=new Trail(i,(e,x,y)=>{if(e!=='coin')events.push([e,Math.floor(w.fox.x)])});
 let last=0,aim=null;
 for(let f=0;f<7000&&w.state==='play';f++){
   let p=w.fox,b=p.ground,d=1;
   if(b){
     seen.add(b.id);last=b.id;aim=null;
     if(b.pad){aim=w.islands[b.id+1];}else if(b.id<w.islands.length-1&&b.x+b.w-p.x<53){w.jump();aim=w.islands[b.id+1];}
     else for(const e of w.enemies) if(e.alive&&e.base===b&&e.off+b.x-p.x<152&&e.off+b.x-p.x>0) w.jump();
   }else {
     if(!aim&&p.x>w.islands[last].x+w.islands[last].w-80)aim=w.islands[last+1];
     if(!aim){w.tick(1);continue;}
     if(p.airJump&&p.vy>=40&&p.y+85>aim.y&&p.x<aim.x+15) w.jump();
     if(p.airJump&&p.vy>=180&&p.x+36<aim.x) w.jump();
     if(p.x>aim.x+Math.min(aim.w*.55,115))d=0;
   }
   w.tick(d);
 }
 console.log(i+1, w.state, w.score,w.lives,seen.size, w.islands.length);
 assert.equal(w.state,'won');
 assert(w.saved);
 assert.equal(seen.size,w.islands.length);
 assert.equal(w.coins.length,countCoins(levels[i]));
 assert.equal(w.items.length,3);
 assert.equal(new Set(w.items.map(t=>t.kind)).size,3);
 assert(w.earned>=w.score&&w.earned<=w.score*2);
 assert(w.items[0].taken);
 if(w.islands.some(b=>b.pad))assert(events.some(([k])=>k==='bounce'));
 if(w.islands.some(b=>b.drop!=null))assert(events.some(([k])=>k==='crack'));
}
let t=new Trail();
t.jump();t.tick(0);assert(t.fox.vy<0);t.jump();t.tick(0);assert.equal(t.fox.airJump,false);
for(let i=0;i<2000&&t.state==='play';i++)t.tick(1);
assert.equal(t.state,'lost');assert.equal(t.lives,0);
t=new Trail();t.fox.x=t.flag.x+60;t.fox.y=t.flag.y;t.fox.ground=t.flag;t.tick();assert(t.saved);
t.hit(true);assert.equal(t.fox.ground,t.flag);assert.equal(t.lives,2);
import {change,restore,heroes} from '../Android/app/src/main/assets/shop.js';
let cash=restore(null,[3,null,1]);
assert.equal(cash.coins,4);
assert.equal(change(cash,'buy','bunny'),cash);
cash=change(cash,'earn');
assert.equal(cash.coins,5);
cash=change(cash,'buy','bunny');
assert.equal(cash.coins,0);
assert.equal(cash.active,'bunny');
assert.equal(change(cash,'use','panda'),cash);
cash=restore(JSON.parse(JSON.stringify(cash)),[39,41,48]);
assert.equal(cash.coins,0);assert.equal(cash.active,'bunny');
for(let i=0;i<75;i++)cash=change(cash,'earn');
cash=change(cash,'buy','kit');
cash=change(cash,'buy','kit');
assert.equal(cash.coins,50);
cash=change(cash,'buy','panda');
for (let h of heroes.slice(0,4)){cash=change(cash,'use',h.id);assert.equal(cash.active,h.id);assert.equal(cash.coins,0)}
assert.equal(cash.owned.length,4);
console.log('Wallet, purchases, selection, migration and persistence passed.');
import {gifts,dayKey,daily,claim,migrate} from '../Android/app/src/main/assets/shop.js';
assert.equal(heroes.length,8);
const v1=migrate({bn:true,quiet:true,open:2,resume:0,records:[30,31,34]});
assert.equal(v1.open,3);
assert.equal(v1.resume,3);
assert(v1.quiet&&v1.bn);
assert.equal(v1.records.length,20);
assert.deepEqual(v1.records.slice(0,4),[30,31,34,null]);
let saved=restore({coins:600,owned:['fox','panda','bunny'],active:'panda'},v1.records);
assert.equal(saved.coins,600);
assert.equal(saved.active,'panda');
for(const h of heroes.slice(4)){
 const orig=saved.coins;
 saved=change(saved,'buy',h.id);
 assert.equal(saved.active,h.id);
 assert.equal(saved.coins,orig-h.cost);
 saved=restore(JSON.parse(JSON.stringify(change(saved,'buy',h.id))));
 assert.equal(saved.coins,orig-h.cost);
}
assert.equal(saved.coins,100);
assert.equal(dayKey(new Date(2026,11,31,23,59))+1,dayKey(new Date(2027,0,1,0,0)));
for(let i=0;i<8;i++){
 const date=20200+i;
 const bal=saved.coins;
 assert(daily(saved,date).ready);
 saved=claim(saved,date);
 assert.equal(saved.coins,bal+gifts[i%7]);
 saved=restore(JSON.parse(JSON.stringify(saved)));
 assert.equal(claim(saved,date),saved);
 assert.equal(claim(saved,date-1),saved);
 assert.equal(daily(saved,date).ready,false);
}
assert.equal(daily(saved,20209).index,0);
assert.equal(saved.coins,310);
const shield=new Trail(1);
for(let k=0;k<25;k++)shield.tick(1);
assert.equal(shield.power.guard,1);shield.hit(true);assert.equal(shield.lives,3);
assert.equal(shield.power.guard,0);shield.hit(true);assert.equal(shield.lives,2);
let bank=restore(null);
const dbl=new Trail(2,(event,x,y,gain)=>{if(event==='coin')bank=change(bank,'earn',gain)});
for(let k=0;k<59;k++)dbl.tick(1);
assert(dbl.score>0);assert.equal(bank.coins,dbl.score*2);assert.equal(bank.coins,dbl.earned);
const magnet=new Trail(0);
for(let k=0;k<20;k++)magnet.tick(1);
assert(magnet.score>=2);
for(let k=0;k<1210;k++){magnet.tick(0);dbl.tick(0)}
assert.equal(magnet.power.magnet,0);assert.equal(dbl.power.double,0);
console.log('Passed all 20 levels, special platforms, eight heroes, version 1 migration, daily rewards and power-ups.');
