// Each trail is authored from left to right. A height is the rise above the start in 24-unit steps.
// p = ledge, e = patrol, h/v = moving ledge, f = checkpoint, b = bounce cap, d = falling ledge.
const routes=[
  ['Petal Path','ফুলের পথ','bloom','p2 b1 p8 e4 v2 f1 p4 b2 p9 h7 e2 p3'],
  ['Blue Grotto','নীল গুহা','cave','v3 p6 e1 h4 v5 f2 b1 p9 e5 h3 v6 p3'],
  ['Frost Peak','তুষার চূড়া','frost','p2 h3 v6 h4 e2 p4 f5 v2 h4 e1 b2 p9 v4'],
  ['Cloud Rise','মেঘের সিঁড়ি','sky','d2 p5 d4 b1 p9 h6 f2 e2 d4 p6 v3 h5 e1'],
  ['Fern Hollow','ফার্নের বন','grove','e2 p4 b2 v8 d5 v2 f0 h4 e1 d3 d5 p8 h6 p3'],
  ['Leaf Rush','পাতার ঝড়','maple','p3 d5 p3 e1 h3 b1 p9 f6 e1 d4 h5 v2 b1 p9'],
  ['Star Lake','তারার হ্রদ','moon','h1 v3 p6 e2 d3 v6 e2 f0 d2 b2 p9 d6 h3 v5 p2'],
  ['Silk Garden','রেশম বাগান','bloom','b1 p9 h7 e2 v4 d3 p5 f2 b2 h9 p7 d4 e1 p5 v3'],
  ['Echo Cave','প্রতিধ্বনি','cave','v2 d5 h3 e1 b2 p9 d6 e2 f1 h5 v6 d3 v5 p7 d4 p1'],
  ['Snow Bells','তুষার ঘণ্টা','frost','p4 e1 h2 v4 h7 p5 d3 f4 e2 d4 b1 p9 v6 h4 d6 e3'],
  ['Wind Port','আকাশ বন্দর','sky','d3 h5 d4 e2 v5 b2 h9 p7 f3 v5 e1 p4 d6 v4 b1 p9 h6'],
  ['Vine Vale','লতার উপত্যকা','grove','p2 h4 e2 b1 p9 d6 d4 h2 f1 v4 h6 b3 p9 e4 d3 h6 v3'],
  ['Amber Run','সোনালি পথ','maple','e1 d3 v6 h4 d2 e2 b3 p9 v5 f3 d5 e2 h3 d6 p3 b2 p9 e4'],
  ['Night Bloom','রাতের ফুল','bloom','h3 v5 d3 v4 b1 p9 h6 e3 d2 f3 p6 d4 h6 v3 e1 b1 p9 d5'],
  ['Deep Crystal','স্ফটিক গুহা','cave','v3 h6 d4 e2 h4 b2 v8 p5 e1 f3 d6 v5 d3 h5 e1 b2 p9 v6 h4'],
  ['Ice Crown','বরফের মুকুট','frost','b1 h9 d6 v3 p5 d3 e1 h4 v5 f2 d5 h7 v4 b2 p9 d6 e3 v4 h2'],
  ['Sky Palace','আকাশ প্রাসাদ','sky','p4 e1 b1 h9 v6 d4 p6 h4 e2 d4 f1 h4 v5 e3 b1 p9 d6 h4 v5 b2 p9']
];
export const powers = ['magnet','guard','double'];
export function addTrails(levels){
  for(const [en,bn,art,pattern] of routes){
    const n=levels.length;
    const islands=[[-160,630,0]],enemies=[],pads=[],drops=[];
    let x=470,checkpoint;
    const parts=pattern.split(' ');
    for(let i=0;i<parts.length;i++){
      const [type,height]=parts[i],index=i+1;
      const v=(index*7+n*11)%13;
      const wide=type==='e'||type==='f';
      const gap=102+Math.floor(n*2.4)+v*3+(n>9&&i%5===2?46:0);
      x+=gap;
      const width=wide?526+6*v:type==='b'?340:Math.max(220,306-4*n)+v*6;
      const row=[x,width,Number(height)*24];
      if(type==='e')enemies.push([index,125,width-132,63+2.8*n+v*1.5]);
      if(type==='f')checkpoint=index;
      if(type==='h'||type==='v')row.push(type==='h'?'x':'y',35+v*1.9,1.13+n*.021+v*.019);
      if(type==='b')pads.push(index);
      if(type==='d')drops.push(index);
      islands.push(row);x+=width;
    }
    islands.push([x+155,638,82]);
    const coins=[[0,465,65,2,72]];
    for(let j=1;j<islands.length;j++){
      const width=islands[j][1],under=parts[j-1]?.[0];
      if(under==='e')coins.push([j,100,153,5,(width-200)/4]);
      else if(under==='f')coins.push([j,180,69,4,73]);
      else if(under==='b')coins.push([j,68,70,2,65],[j,width-65,200],[j,width+12,296],[j,width+109,345]);
      else if(j===islands.length-1)coins.push([j,72,72,5,74]);
      else if((j+n)%3===1)coins.push([j,58,90],[j,width/2,132],[j,width-58,90]);
      else coins.push([j,55,72,3,(width-110)/2]);
    }
    levels.push({title:[en,bn],islands,coins,art,enemies,checkpoint,pads,drops});
  }
  levels.forEach((level,i)=>{
    // Keep the orbs clear of the flag, coin arcs and hazards.
    const mid=level.checkpoint,goal=level.islands.length-1;
    const target=Math.max(mid+2,Math.floor((mid+goal)/2));
    const spots=level.islands.map((b,i)=>i).filter(i=>i>mid+1&&i<goal
      &&!level.pads?.includes(i)&&!level.drops?.includes(i)&&!level.enemies.some(e=>e[0]===i));
    const third=spots.sort((a,b)=>Math.abs(a-target)-Math.abs(b-target))[0]??target;
    level.items=[
      [0,270-level.islands[0][0],125,powers[i%3]],
      [mid,194,131,powers[(i+1)%3]],
      [third,Math.floor(level.islands[third][1]*.5),207,powers[(i+2)%3]]
    ];
  });
}
