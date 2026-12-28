export const heroes=[
  {id:'fox',name:['Pip','পিপ'],kind:['Fox','শিয়াল'],cost:0},
  {id:'bunny',name:['Mochi','মোচি'],kind:['Bunny','খরগোশ'],cost:5},
  {id:'kit',name:['Lumi','লুমি'],kind:['Kitten','বিড়ালছানা'],cost:25},
  {id:'panda',name:['Bao','বাও'],kind:['Panda','পান্ডা'],cost:50},
  {id:'corgi',name:['Biscuit','বিস্কুট'],kind:['Corgi','কুকুরছানা'],cost:65},
  {id:'raccoon',name:['Nori','নোরি'],kind:['Raccoon','র‍্যাকুন'],cost:95},
  {id:'deer',name:['Iris','আইরিস'],kind:['Fawn','হরিণছানা'],cost:140},
  {id:'dragon',name:['Mint','মিন্ট'],kind:['Dragon','ড্রাগন'],cost:200}
];
export const outfit=(id,pose='idle')=>id==='fox'?pose:id+'-'+pose;
export const walletKey='fernwood-wallet-v1';
export function restore(data,legacy=[]){
  const owned=heroes.filter(h=>!h.cost||data?.owned?.includes(h.id)).map(h=>h.id);
  const active=owned.includes(data?.active)?data.active:'fox';
  const credit=legacy.reduce((sum,n)=>sum+(Number.isSafeInteger(n)&&n>0?n:0),0);
  const coins=data==null?credit:Number.isSafeInteger(data.coins)&&data.coins>=0?data.coins:0;
  return {owned,active,coins,day:Number.isInteger(data?.day)?data.day:-1,chain:Math.min(7,Math.max(0,Math.floor(data?.chain||0)))};
}
// A purchase and the associated selection are saved together as a single record.
export function change(state,action,id){
  if(action==='earn')return {...state,coins:state.coins+(id===2?2:1)};
  const hero=heroes.find(h=>h.id===id);
  if(!hero)return state;
  if(state.owned.includes(id))return {...state,active:id};
  if(action!=='buy'||state.coins<hero.cost)return state;
  return {...state,active:id,owned:[...state.owned,id],coins:state.coins-hero.cost};
}
export const gifts=[10,15,20,25,30,40,60];
export function dayKey(d=new Date()){
  return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000);
}
export function daily(state,today=dayKey()){
  const ready=today>state.day;
  const index=ready?(today===state.day+1?state.chain%7:0):Math.max(0,state.chain-1);
  return {ready,index,value:gifts[index]};
}
export function claim(state,today=dayKey()){
  const prize=daily(state,today);
  if(!prize.ready)return state;
  return {...state,coins:state.coins+prize.value,chain:prize.index+1,day:today};
}
export function migrate(old={},total=20){
  const records=Array.from({length:total},(_,i)=>Number.isInteger(old.records?.[i])?old.records[i]:null);
  const open=Math.min(total-1,Math.max(0,Math.floor(old.open||0),records.reduce((m,x,i)=>x==null?m:Math.max(i+1,m),0)));
  let resume=Math.min(open,Math.max(0,Math.floor(old.resume||0)));
  if(old.records?.length===3&&records[2]!==null&&resume===0)resume=3;
  return {bn:false,quiet:false,music:55,effects:80,still:false,large:false,...old,open,resume,records};
}
