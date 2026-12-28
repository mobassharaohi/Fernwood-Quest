import {Trail,levels,STEP,countCoins} from './world.js';
import {heroes,outfit,restore,change,walletKey,daily,claim,gifts,migrate,dayKey} from './shop.js';
import {policy} from './privacy.js';
import {wear,ready,paint,burst,resize,shake,recenter,reduce} from './scene.js';

const $=id=>document.getElementById(id);
const storageKey='fernwood-quest-v1';
let prefs={};
try{Object.assign(prefs,JSON.parse(localStorage.getItem(storageKey))||{});}catch{}
prefs=migrate(prefs,levels.length);
const save=()=>{try{localStorage.setItem(storageKey,JSON.stringify(prefs))}catch{}};
const msg=(en,bn)=>prefs.bn?bn:en;
const num=n=>prefs.bn?String(n).replace(/[0-9]/g,x=>'০১২৩৪৫৬৭৮৯'[x]):String(n);
const title=i=>levels[i].title[+prefs.bn];
const levelName=i=>msg('Level ','লেভেল ')+num(i+1);
const mobile=()=>getComputedStyle($('touch')).display==='flex';
let w,playing=false,view='',totalTime=0,last=0,acc=0,walked=false,toastTime=0,after=0;
let keys=new Set(),handles=new Map(),tapAxis=0,tapUntil=0;
const music=new Audio('./woods.mp3');
music.loop=true;music.volume=.46;music.preload='auto';
let ctx,active=false;
function soundState(){
  $('sound').classList.toggle('off',!!prefs.quiet);
  $('sound').title=prefs.quiet?msg('Unmute','শব্দ চালু করো'):msg('Mute','শব্দ বন্ধ করো');
  $('sound').setAttribute('aria-label',$('sound').title);
  $('vol').textContent=prefs.quiet?msg('Sound off','শব্দ বন্ধ'):msg('Sound on','শব্দ চালু');
  if(prefs.quiet||!active||(view&&view!=='settings')||!prefs.music||document.hidden)music.pause();
  else if(music.paused)music.play().catch(()=>{});
}
function wake(){
  if(prefs.quiet)return;
  if(!ctx){
    try{ctx=new (window.AudioContext||window.webkitAudioContext)()}catch{}
  }
  if(ctx?.state==='suspended')ctx.resume().catch(()=>{});
  active=true;
  if(music.paused)soundState();
}
function toggleSound(){
  prefs.quiet=!prefs.quiet;
  if(!prefs.quiet)wake();
  save();soundState();$('sound').blur();
}
// Short synthesized sweeps give immediate feedback even while the music loads.
function fx(start,end,length,volume=.06,type='sine'){
  if(!ctx||prefs.quiet||!prefs.effects)return;
  volume*=prefs.effects/100;
  const o=ctx.createOscillator(),v=ctx.createGain(),now=ctx.currentTime;
  o.type=type;o.frequency.setValueAtTime(start,now);
  o.frequency.exponentialRampToValueAtTime(end,now+length*.68);
  v.gain.setValueAtTime(.0001,now);v.gain.linearRampToValueAtTime(volume,now+.009);
  v.gain.exponentialRampToValueAtTime(.0001,now+length);
  o.connect(v);v.connect(ctx.destination);o.start(now);o.stop(now+length+.01);
}
let volatile=false, wallet,pending=null;
function readBalance(){
  if(volatile)return wallet;
  try{return restore(JSON.parse(localStorage.getItem(walletKey)),prefs.records)}
  catch{volatile=true;return wallet||restore(null,prefs.records)}
}
function writeBalance(next){
  wallet=next;
  if(!volatile)try{localStorage.setItem(walletKey,JSON.stringify(next))}catch{volatile=true}
  showMoney();
}
function showMoney(){
  wear(wallet.active);
  $('purse').textContent=num(wallet.coins);
  const buddy='art/'+outfit(wallet.active)+'.webp';
  if($('buddy').getAttribute('src')!==buddy)$('buddy').src=buddy;
  $('dailyBtn').lastElementChild.hidden=!daily(wallet).ready;
  $('cash').textContent=num(wallet.coins);
  $('bank').textContent=num(wallet.coins);
  $('coinUnit').textContent=msg(wallet.coins===1?'coin':'coins','কয়েন');
  $('shop').title=msg('Character shop','চরিত্রের দোকান')+' · '+num(wallet.coins);
  $('shop').setAttribute('aria-label',$('shop').title);
}
function transact(action,id){
  const before=readBalance();
  const next=change(before,action,id);
  writeBalance(next);
  return next.active===id;
}
writeBalance(readBalance());
addEventListener('storage',e=>{
  if(e.key!==walletKey||volatile)return;
  wallet=readBalance();showMoney();if(view==='shop')renderShelf();if(view==='daily')showDay();
});
const stack=[];
let hasRun=false,shopPage=0;
function openPage(which){
  if(!playing||(!view&&w.state!=='play'))return;
  if(which==='shop'){pending=null;shopPage=heroes.findIndex(h=>h.id===wallet.active)>=4?1:0}
  stack.push(view);menu(which);
}
function showShop(){openPage('shop')}
function home(){stack.length=0;menu('home')}
function goBack(){
  if(view==='shop'&&pending){pending=null;renderShelf();return}
  if(!view){pause();return}
  if(view==='pause'){resume();return}
  if(stack.length){const back=stack.pop();if(back)menu(back);else resume()}
  else home();
}
window.fernwoodBack=()=>{
  if(!playing||view==='home')return false;
  goBack();return true;
};
function showDay(got=0){
  const box=$('gifts'),reward=daily(wallet);
  box.replaceChildren();
  gifts.forEach((n,i)=>{
    const tile=document.createElement('div'),label=document.createElement('small'),coin=new Image(),amount=document.createElement('strong');
    label.textContent=msg('Day ','দিন ')+num(i+1);
    coin.src='art/'+(i===6?'chest.webp':'coin.svg');coin.alt='';
    const taken=i<reward.index||(!reward.ready&&i===reward.index);
    tile.className=taken?'taken':reward.index===i?'today':'';
    amount.textContent=(taken?'✓ ':'+')+num(n);
    tile.append(label,coin,amount);box.append(tile);
  });
  $('mainBtn').textContent=reward.ready?msg('Claim '+reward.value+' coins',num(reward.value)+' কয়েন নাও'):msg('Done','ঠিক আছে');
  $('detail').textContent=got?msg('+'+got+' coins! You now have '+wallet.coins+'.','+'+num(got)+' কয়েন! এখন তোমার কাছে '+num(wallet.coins)+'টি কয়েন আছে।'):
    reward.ready?msg('Come back each day for a bigger gift. Miss a day and the week restarts.','টানা সাত দিন খেললে পুরস্কার বাড়ে। এক দিন বাদ গেলে আবার প্রথম দিন থেকে শুরু।'):msg('Collected today! Come back tomorrow.','আজকের পুরস্কার নিয়েছ! কাল আবার এসো।');
  $('sub').textContent=msg('Daily rewards','দৈনিক পুরস্কার');
  $('caption').textContent=got?msg('Gift collected!','পুরস্কার পেয়েছ!'):msg('Day ','দিন ')+num(reward.index+1)+' / '+num(7);
}
function claimGift(){
  const before=readBalance(),next=claim(before);
  if(next!==before){
    writeBalance(next);fx(460,1880,.51,.09);showDay(next.coins-before.coins);
    if(!prefs.still)$('gifts').children[next.chain-1].animate?.([{transform:'scale(1.14)'},{transform:'scale(1)'}],{duration:320});
  }else goBack();
}
function updateSettings(){
  reduce(prefs.still);
  $('game').classList.toggle('minimal',prefs.still);
  $('game').classList.toggle('large',prefs.large);
  $('game').classList.toggle('mobile',prefs.large||navigator.maxTouchPoints>0);
  for(const id of ['music','effects']){
    $(id).value=prefs[id];$(id+'Value').textContent=num(prefs[id])+'%';
  }
  $('still').checked=prefs.still;$('large').checked=prefs.large;
  music.volume=.84*prefs.music/100;
}
function homeText(){
  const running=hasRun&&w.state==='play';
  const next=running?w.index:prefs.resume;
  $('playText').textContent=running?msg('Resume','চালিয়ে যাও'):prefs.resume>0?msg('Continue','চালিয়ে যাও'):msg('Play','খেলো');
  $('next').textContent=levelName(next)+' · '+title(next);
  $('trails').lastElementChild.textContent=msg('Levels','লেভেল');
  $('friends').lastElementChild.textContent=msg('Shop','দোকান');
  $('dailyBtn').querySelector('span').textContent=msg('Daily gift','পুরস্কার');
  $('dailyBtn').lastElementChild.hidden=!daily(wallet).ready;
  $('gear').title=msg('Settings','সেটিংস');
  $('gear').setAttribute('aria-label',$('gear').title);
}
function scoreStars(i,n){
  if(n===null)return 0;
  const share=n/countCoins(levels[i]);return 1+Number(share>=.6)+Number(share>=.9);
}
function showMap(){
  const box=$('select');box.replaceChildren();
  const points=prefs.records.reduce((v,n,i)=>v+scoreStars(i,n),0);
  $('sub').textContent='★ '+num(points)+' / '+num(levels.length*3);
  $('caption').textContent=msg('Choose a level','লেভেল বেছে নাও');
  levels.forEach((l,i)=>{
    const b=document.createElement('button'),label=document.createElement('strong'),s=document.createElement('small');
    const n=scoreStars(i,prefs.records[i]);
    b.disabled=i>prefs.open;
    b.className=i===prefs.resume?'current':'';
    b.style.backgroundImage='linear-gradient(#0c302951,#00281bc4),url(art/'+l.art+'.webp)';
    b.setAttribute('aria-label',levelName(i)+' · '+title(i)+(b.disabled?msg(' · Locked',' · লক করা'):n?' · '+num(n)+' ★':''));
    b.title=title(i);
    label.textContent=num(i+1);
    if(b.disabled){const lock=new Image();lock.src='art/lock.svg';lock.alt='';s.append(lock)}
    else s.textContent=n?'★'.repeat(n)+'☆'.repeat(3-n):msg('Play','খেলো');
    b.append(label,s);
    b.onclick=()=>{if(hasRun&&i===w.index&&w.state==='play')resume();else start(i)};
    box.appendChild(b);
  });
  $('detail').textContent=levelName(prefs.resume)+' · '+title(prefs.resume);
}
function instructions(){
  $('caption').textContent=msg('How to play','যেভাবে খেলবে');
  $('detail').textContent=mobile()?msg('Hold the arrows to move. Tap jump twice to leap farther.','চলতে তীর চেপে রাখো। বেশি দূর যেতে লাফের বোতাম দুবার চাপো।'):msg('Move with ← → or A and D. Press Space twice to double jump. P pauses.','← → বা A আর D দিয়ে চলো। ডাবল জাম্পের জন্য দুবার Space চাপো। P দিয়ে বিরতি নাও।');
  const box=$('guide');box.replaceChildren();
  for(const [art,en,bn] of [
    ['chest.webp','Reach the chest. Finish with 60% or 90% of the coins to earn a second or third star.','গুপ্তধন পর্যন্ত যাও। ৬০% কয়েন পেলে দুই তারা, ৯০% পেলে তিন তারা।'],
    ['magnet.svg','Magnet pulls in nearby coins for 10 seconds.','ম্যাগনেট ১০ সেকেন্ড কাছের কয়েন টেনে আনে।'],
    ['guard.svg','Shield saves one heart on a hit or a fall.','শিল্ড একবার আঘাত পেলে বা পড়ে গেলে একটি জীবন বাঁচায়।'],
    ['double.svg','Double the coins added to your wallet for 10 seconds.','১০ সেকেন্ড ধরে প্রতিটি কয়েনের জন্য দ্বিগুণ কয়েন পাবে।'],
    ['spike.webp','Jump on hedgehogs and red mushrooms. Move fast on cracked ledges!','সজারু আর লাল মাশরুমের ওপর লাফ দাও। ফাটল ধরা প্ল্যাটফর্ম দ্রুত পার হও!']
  ]){
    const row=document.createElement('div'),img=new Image();img.src='art/'+art;img.alt='';
    row.append(img,document.createTextNode(msg(en,bn)));box.append(row);
  }
}
let lastBoost='';
function boosts(){
  const names=['magnet','guard','double'],values=names.map(k=>Math.ceil(w.power[k]));
  const key=values.join('/')+prefs.bn;if(lastBoost===key)return;lastBoost=key;
  names.forEach((id,i)=>{
    $(id).hidden=!values[i];$(id).lastElementChild.textContent=id==='guard'?'×'+num(1):num(values[i])+msg('s','সে');
  });
}
function renderShelf(message=''){
  showMoney();
  const shelf=$('shelf');shelf.replaceChildren();
  $('notice').textContent=message||msg('Collect coins on any trail. Keep your friends between runs.','কয়েন তুলে নতুন বন্ধু নাও। আবার খেললেও ওরা থাকবে।');
  if(volatile)$('notice').textContent=msg('Storage is off. Purchases last for this session only.','স্টোরেজ বন্ধ। গেম বন্ধ করলে কেনা চরিত্রগুলো থাকবে না।');
  $('pageNo').textContent=msg(shopPage?'New friends':'Forest friends',shopPage?'নতুন বন্ধু':'বনের বন্ধু')+' · '+num(shopPage+1)+' / '+num(2);
  $('prevPage').setAttribute('aria-label',msg('Previous friends','আগের পাতা'));
  $('nextPage').setAttribute('aria-label',msg('Next friends','পরের পাতা'));
  for(const h of heroes.slice(shopPage*4,shopPage*4+4)){
    const name=h.name[+prefs.bn],owned=wallet.owned.includes(h.id),using=wallet.active===h.id;
    const ask=pending===h.id&&!owned;
    const affordable=wallet.coins>=h.cost;
    const el=document.createElement('button'),img=new Image(),kind=document.createElement('small'),label=document.createElement('strong'),status=document.createElement('span');
    el.className='card '+(using?'equipped':ask?'confirm':owned?'owned':affordable?'buy':'locked');
    el.dataset.hero=h.id;
    img.src='art/'+outfit(h.id)+'.webp';img.alt='';
    label.textContent=name;kind.textContent=h.kind[+prefs.bn];
    if(owned)status.textContent=using?msg('Playing','খেলছ'):msg('Use','বেছে নাও');
    else{
      const coin=new Image();coin.src='art/coin.svg';coin.alt=msg('coins','কয়েন');
      status.append(coin,document.createTextNode(num(h.cost)+(ask?msg(' · Confirm',' · কিনব'):affordable?msg(' · Buy',' · কিনো'):'')));
    }
    el.append(img,label,kind,status);el.disabled=using;
    if(ask)$('notice').textContent=msg('Spend '+h.cost+' coins to unlock '+name+'?',num(h.cost)+' কয়েন দিয়ে '+name+'কে কিনবে?');
    el.onclick=()=>{
      if(!owned&&!affordable){
        pending=null;renderShelf(msg('Collect '+(h.cost-wallet.coins)+' more for '+name+'.',name+'কে পেতে আর '+num(h.cost-wallet.coins)+'টি কয়েন লাগবে।'));
      }else if(!owned&&!ask){
        pending=h.id;renderShelf();
      }else{
        pending=null;
        if(transact(owned?'use':'buy',h.id)){
          fx(510,1100,.23,.07);
          paint(w,0);
          renderShelf(msg(name+' is ready to play!',name+' এখন খেলতে প্রস্তুত!'));
        }else renderShelf(msg('Check your coin balance.','কয়েনের পরিমাণ দেখো।'));
      }
      const target=shelf.querySelector('[data-hero="'+h.id+'"]');
      (target.disabled?$('close'):target).focus({preventScroll:true});
    };
    shelf.append(el);
  }
}

function toast(message){
  $('toast').textContent=message;$('toast').classList.add('show');toastTime=2.2;
}
function sync(){
  $('score').textContent=num(w.score);
  $('total').textContent=num(w.coins.length);
  $('lives').setAttribute('aria-label',num(w.lives)+msg(' lives','টি জীবন'));
  [...$('lives').children].forEach((a,i)=>a.classList.toggle('empty',i>=w.lives));
}
function language(){
  document.documentElement.lang=prefs.bn?'bn':'en';
  $('language').textContent=msg('বাংলা','English');
  $('number').textContent=levelName(w.index).toUpperCase();
  $('name').textContent=title(w.index);
  $('moveText').textContent=msg('Move','চলো');
  $('jumpText').textContent=msg('Jump','লাফ');
  $('doubleText').textContent=msg('Double jump','ডাবল জাম্প');
  $('scene').setAttribute('aria-label',msg('Collect coins and reach the chest. Use the arrow keys to move and Space to jump. Press P to pause.','কয়েন সংগ্রহ করো আর গুপ্তধন খুঁজে নাও। তীর চিহ্ন দিয়ে চলো, স্পেস দিয়ে লাফ দাও। বিরতির জন্য P চাপো।'));
  $('pause').title=msg('Pause (P)','বিরতি (P)');
  $('pause').setAttribute('aria-label',$('pause').title);
  $('left').setAttribute('aria-label',msg('Left','বামে'));
  $('right').setAttribute('aria-label',msg('Right','ডানে'));
  $('jump').setAttribute('aria-label',msg('Jump','লাফ'));
  $('shopLabel').textContent=$('shopBtn').lastElementChild.textContent=msg('Shop','দোকান');
  $('privacy').textContent=msg('Privacy','গোপনীয়তা');
  showMoney();sync();soundState();
}
function release(){
  keys.clear();handles.clear();tapUntil=0;w.jumpBuffer=0;
  ['left','right','jump'].forEach(id=>$(id).classList.remove('down'));
}
function menu(which,focus=true){
  view=which;release();soundState();
  const onHome=which==='home',popup=!!view&&!onHome;
  $('home').hidden=!(onHome||stack.includes('home'));$('home').inert=!onHome;
  $('veil').hidden=!popup;
  $('hud').inert=!!view;$('touch').inert=!!view;
  $('toast').classList.remove('show');
  $('boosts').hidden=!!view;
  if(!which){document.activeElement?.blur();last=performance.now();boosts();return;}
  if(onHome){homeText();if(focus)$('go').focus({preventScroll:true});return}
  const runMenu=['pause','won','lost'].includes(which);
  $('panel').dataset.page=which;
  $('panel').classList.toggle('shopping',which==='shop');
  $('sub').textContent='Fernwood Quest';
  $('mainBtn').textContent=msg('Back','ফিরে যাও');
  $('mainBtn').hidden=which==='shop';
  $('close').hidden=runMenu;
  $('close').setAttribute('aria-label',msg('Back','ফিরে যাও'));
  for(const el of ['mapBtn','shopBtn','again','return'])$(el).hidden=!runMenu;
  $('again').textContent=msg('Restart','আবার শুরু');
  $('mapBtn').textContent=msg('Levels','লেভেল');
  $('house').textContent=msg('Home','হোম');
  $('options').textContent=msg('Settings','সেটিংস');
  $('medals').textContent='';
  $('reward').hidden=true;$('detail').textContent='';
  for(const [id,menu] of Object.entries({store:'shop',privacyText:'privacy',settings:'settings',gifts:'daily',guide:'guide',select:'map'}))$(id).hidden=menu!==which;
  if(which==='shop'){
    $('caption').textContent=msg('Character shop','চরিত্রের দোকান');
    renderShelf();
  }else if(which==='settings'){
    $('caption').textContent=msg('Settings','সেটিংস');
    $('bgm').textContent=msg('Music','মিউজিক');
    $('sfx').textContent=msg('Effects','শব্দের মাত্রা');
    $('motion').textContent=msg('Reduce motion','অ্যানিমেশন কমাও');
    $('buttons').textContent=msg('Large touch buttons','বড় টাচ বাটন');
    $('how').textContent=msg('How to play','নিয়ম');
    updateSettings();
  }else if(which==='guide')instructions();
  else if(which==='daily')showDay();
  else if(which==='privacy'){
    $('caption').textContent=msg('Privacy','গোপনীয়তা');
    const lines=location.hostname==='appassets.androidplatform.net'?policy:[['Your progress, daily rewards, coins, characters and settings stay in this browser. Clear site data to erase them. The host processes requests to deliver the game.','গেমের অগ্রগতি, দৈনিক পুরস্কার, কয়েন, চরিত্র ও সেটিংস এই ব্রাউজারেই থাকে। মুছতে সাইট ডেটা পরিষ্কার করো। গেম দেখাতে হোস্টিং সার্ভার অনুরোধ প্রক্রিয়া করে।']];
    $('privacyText').replaceChildren(...lines.map(l=>{let p=document.createElement('p');p.textContent=l[+prefs.bn];return p}));
  }else if(which==='map')showMap();
  else if(which==='pause'){
    $('sub').textContent=levelName(w.index)+' · '+title(w.index);
    $('caption').textContent=msg('Paused','বিরতি');
    $('detail').textContent=msg('Reach the treasure chest. Tap jump twice to cross wider gaps.','গুপ্তধন পর্যন্ত যাও। বেশি দূর যেতে লাফের বোতাম দুবার চাপো।');
    $('mainBtn').textContent=msg('Resume','খেলা চালাও');
  }else{
    const lost=which==='lost',complete=w.index===levels.length-1;
    $('sub').textContent=levelName(w.index)+' · '+title(w.index);
    $('caption').textContent=lost?msg('Out of hearts','জীবন শেষ'):complete?msg('Quest complete!','অভিযান শেষ!'):msg('Treasure found!','গুপ্তধন পেয়েছ!');
    $('reward').hidden=false;
    $('reward').lastElementChild.textContent='+'+num(w.earned)+msg(' coins',' কয়েন');
    if(lost){
      $('detail').textContent=msg('Try another jump in midair!','মাঝ আকাশে আবার লাফ দাও!');
      $('again').hidden=true;
      $('mainBtn').textContent=msg('Try again','আবার চেষ্টা করো');
    }else{
      const stars=scoreStars(w.index,w.score);
      $('medals').textContent='★'.repeat(stars)+'☆'.repeat(3-stars);
      $('detail').textContent=num(w.score)+' / '+num(w.coins.length)+msg(' collected',' সংগ্রহ')+'\n'+(complete?msg('All 20 levels cleared!','২০টি লেভেল শেষ!'):msg('Next · ','এরপর · ')+title(w.index+1));
      $('mainBtn').textContent=complete?msg('All levels','সব লেভেল'):msg('Next level','পরের লেভেল');
      $('again').textContent=msg('Replay','আবার খেলো');
    }
  }
  $('panel').scrollTop=0;
  if(focus)$(which==='shop'?'close':'mainBtn').focus({preventScroll:true});
}
function resume(){stack.length=0;menu('');wake()}
function pause(){if(playing&&!view&&w.state==='play')menu('pause')}
function primary(){
  if(view==='daily')claimGift();
  else if(view==='lost')start(w.index);
  else if(view==='won'){if(w.index===levels.length-1)openPage('map');else start(w.index+1)}
  else if(view==='pause')resume();
  else goBack();
}
function start(level){
  hasRun=true;stack.length=0;
  w=new Trail(level,signal);after=0;totalTime=0;
  prefs.resume=level;save();recenter();menu('');language();
  $('tips').classList.remove('gone');walked=false;
  acc=0;last=performance.now();playing=true;
  wake();
  paint(w,0);
}
function signal(type,x,y,gain){
  switch(type){
    case 'jump':fx(240,590,.18,.048);burst(x,y,['#ecf7c1','#e2eeb7'],6,72);break;
    case 'airjump':fx(430,960,.25,.05);burst(x,y,['#f2fffe','#56e3fe','#a3f4ff'],13,156);break;
    case 'land':burst(x,y,['#d6e977','#fff2ab'],5,60);break;
    case 'coin':
      transact('earn',gain);
      fx(1140,1800,.22,.066);burst(x,y,['#f9a220','#fff584','#ffffec'],13,155);
      sync();if(!prefs.still)$('coins').animate?.([{transform:'scale(1.1)'},{transform:'scale(1)'}],{duration:180});
      if(w.score===w.coins.length)toast(msg('All coins collected!','সব কয়েন পেয়েছ!'));
      break;
    case 'magnet':case 'guard':case 'double':
      toast(type==='magnet'?msg('Coin magnet · 10s','ম্যাগনেট · ১০ সেকেন্ড'):type==='guard'?msg('Shield ready','শিল্ড পেয়েছ'):msg('Double coins · 10s','দ্বিগুণ কয়েন · ১০ সেকেন্ড'));
      burst(x,y,['#ff65ff','#fff189','#a1ffff'],19);fx(420,1670,.38);break;
    case 'recovered':recenter();break;
    case 'protected':toast(msg('Shield saved you!','শিল্ড তোমাকে বাঁচিয়েছে!'));burst(x,y,['#fff0ff','#6beaff'],29);fx(880,430,.27);break;
    case 'bounce':fx(210,1300,.29);burst(x,y,['#f5582c','#fff5bf'],13);break;
    case 'crack':fx(135,57,.17,.035,'triangle');burst(x,y,['#f7b452','#aa7942'],9);break;
    case 'stomp':fx(210,65,.2,.09,'triangle');burst(x,y,['#b36ecc','#ffe9b2','#fa9da4'],15);break;
    case 'hurt':shake();fx(235,70,.4,.115,'triangle');sync();burst(x,y,['#ff4132','#ffffd0'],12);break;
    case 'respawn':recenter();toast(w.saved?msg('Back at the flag','পতাকার কাছে ফিরে এসেছ'):msg('Jump twice to go farther','আরও দূরে যেতে দুবার লাফ দাও'));break;
    case 'flag':toast(msg('Checkpoint!','চেকপয়েন্ট!'));fx(620,1410,.48,.078);burst(x,y,['#fff499','#56e3bf'],21);break;
    case 'won':
      prefs.records[w.index]=Math.max(prefs.records[w.index]||0,w.score);
      prefs.open=Math.max(prefs.open,Math.min(w.index+1,levels.length-1));
      prefs.resume=(w.index+1)%levels.length;save();
      fx(450,1680,.58,.096);burst(x,y,['#ff9d03','#fff88a','#fffcdf','#f97748'],62,310);after=.77;release();break;
    case 'lost':after=.43;release();break;
  }
}
$('friends').onclick=$('shop').onclick=$('shopBtn').onclick=showShop;
$('gear').onclick=$('options').onclick=()=>openPage('settings');
$('house').onclick=home;
$('go').onclick=()=>hasRun&&w.state==='play'?resume():start(prefs.resume);
$('trails').onclick=$('mapBtn').onclick=()=>openPage('map');
$('privacy').onclick=()=>openPage('privacy');
$('how').onclick=()=>openPage('guide');
$('dailyBtn').onclick=()=>openPage('daily');
$('close').onclick=goBack;
$('language').onclick=()=>{prefs.bn=!prefs.bn;save();language();menu(view,false)};
$('prevPage').onclick=$('nextPage').onclick=()=>{pending=null;shopPage=1-shopPage;renderShelf()};
$('mainBtn').onclick=primary;
$('again').onclick=()=>start(w.index);
$('pause').onclick=pause;
$('vol').onclick=toggleSound;$('sound').onclick=toggleSound;
for(const id of ['music','effects','still','large']){
  $(id).oninput=()=>{
    prefs[id]=$(id).type==='checkbox'?$(id).checked:Number($(id).value);
    updateSettings();save();soundState();
  };
  if(id==='effects')$(id).onchange=()=>fx(480,960,.17);
}
let day=dayKey();
setInterval(()=>{if(!playing||day===dayKey())return;day=dayKey();if(view==='home')homeText();if(view==='daily')showDay()},15000);
document.addEventListener('click',e=>{
  if(!e.target.closest('button'))return;
  wake();fx(360,580,.09,.03);
},true);
const jumpKeys=['KeyW','ArrowUp','Space'];
const gameKeys=[...jumpKeys,'ArrowLeft','KeyA','ArrowRight','KeyD'];
addEventListener('keydown',e=>{
  if(!playing||e.ctrlKey||e.altKey||e.metaKey)return;
  const key=e.code;
  if(key==='KeyP'||key==='Escape'){
    e.preventDefault();if(e.repeat)return;
    window.fernwoodBack();return;
  }
  if(key==='KeyS'&&!e.repeat){if(!view)showShop();else if(view==='shop')goBack();return}
  if(key==='KeyM'&&!e.repeat){toggleSound();return}
  if(view){
    if(key==='Tab'){
      const list=[...$(view==='home'?'home':'panel').querySelectorAll('button:not([disabled]):not([hidden]), input')].filter(el=>el.offsetWidth);
      if(e.shiftKey&&document.activeElement===list[0]){list.at(-1).focus();e.preventDefault()}
      else if(!e.shiftKey&&document.activeElement===list.at(-1)){list[0].focus();e.preventDefault()}
    }
    return;
  }
  if(!gameKeys.includes(key)||w.state!=='play')return;
  if(e.target instanceof HTMLButtonElement&&key==='Space')return;
  e.preventDefault();
  if(e.repeat)return;
  document.activeElement?.blur();wake();walked=true;
  keys.add(key);if(jumpKeys.includes(key))w.jump();
});
addEventListener('keyup',e=>keys.delete(e.code));
function up(e){
  const name=handles.get(e.pointerId);
  if(!name)return;
  if(e.type==='pointercancel')tapUntil=0;
  handles.delete(e.pointerId);
  if(![...handles.values()].includes(name))$(name).classList.remove('down');
}
for(const id of ['left','right','jump']){
  const btn=$(id);
  btn.addEventListener('pointerdown',e=>{
    if(!playing||view||w.state!=='play')return;
    e.preventDefault();wake();walked=true;
    btn.setPointerCapture(e.pointerId);handles.set(e.pointerId,id);
    if(id!=='jump'){tapAxis=id==='right'?1:-1;tapUntil=w.time+.1}
    btn.classList.add('down');
    if(id==='jump')w.jump();
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])btn.addEventListener(event,up);
  btn.oncontextmenu=e=>e.preventDefault();
}
$('scene').onpointerdown=e=>{
  if(!playing||view||w.state!=='play')return;
  if(e.pointerType==='touch')$('game').classList.add('mobile');
  wake();walked=true;w.jump();
};
function axis(){
  let a=keys.has('ArrowLeft')||keys.has('KeyA'),b=keys.has('ArrowRight')||keys.has('KeyD');
  for(const t of handles.values()){if(t==='left')a=true;if(t==='right')b=true}
  return !a&&!b&&w.time<tapUntil?tapAxis:Number(b)-Number(a);
}
addEventListener('blur',()=>{if(playing){release();if(walked)pause()}});
document.addEventListener('visibilitychange',()=>{
  if(playing&&document.hidden){release();if(walked)pause()}
  last=performance.now();soundState();
});
addEventListener('resize',()=>{resize();if(playing)paint(w,0)});
function frame(now){
  let dt=Math.min(.075,Math.max(0,(now-last)*.001));last=now;
  if(!view&&!document.hidden){
    if(walked)totalTime+=dt;
    if(totalTime>5.5)$('tips').classList.add('gone');
    if(toastTime>0&&(toastTime-=dt)<=0)$('toast').classList.remove('show');
    acc+=dt;
    while(acc>=STEP){w.tick(axis());acc-=STEP}
    boosts();paint(w,dt);
    if(after>0&&(after-=dt)<=0)menu(w.state);
  }
  requestAnimationFrame(frame);
}
document.addEventListener('fernwood-pause',()=>{if(playing){pause();music.pause()}});
ready.then(()=>{
  resize();w=new Trail(prefs.resume,signal);playing=true;updateSettings();language();paint(w,0);home();
  $('load').hidden=true;requestAnimationFrame(frame);
}).catch(err=>{
  console.error('Loading game',err);
  $('load').lastElementChild.textContent='Could not load the trail. Tap to retry.';
  $('load').onclick=()=>location.reload();
});
