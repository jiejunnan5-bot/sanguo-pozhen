/* 三国 · 破阵 — 九座战场。静态像素场景在进关时一次性绘制。 */
(() => {
  'use strict';
  const width = 576, height = 324;
  const scenery = new Image(), propSheet = new Image();
  function load(sheet,file){
    return new Promise(resolve=>{
      sheet.onload=()=>resolve(true);
      sheet.onerror=()=>resolve(false);
      sheet.src='assets/'+file;
    });
  }
  const artReady=Promise.all([load(scenery,'arena-atlas.webp'),load(propSheet,'props-atlas.webp')]);
  const loaded=sheet=>sheet.complete&&sheet.naturalWidth>0;
  const propKinds=['stone','logs','wagon','grain','crates','pillar','stump','coil','barrels','drum','ruin','cartwreck','stakes','lion'];
  const propRects=[[2,9,84,70],[2,14,84,59],[2,8,84,71],[2,16,84,56],[2,8,84,72],[19,2,49,84],[2,11,84,65],[2,10,84,68],[2,5,84,77],[11,2,66,84],[2,2,84,84],[2,10,84,68],[2,10,84,68],[9,2,69,84]];
  const stages = [
    {land:'先锋前哨', sky:['#a97b69','#d9a176','#eed19c'], hills:['#ac8978','#876e64','#5b5851'], ground:['#4d4b3e','#565241','#615a45','#71664d'], paving:'trail', scene:'camp', flag:'#c49a46', props:[['stone',145,99,32,15],['logs',393,233,39,16]]},
    {land:'辎重营', sky:['#a27864','#ce9878','#dfb889'], hills:['#a38370','#7d7260','#535b51'], ground:['#564c40','#5e5141','#6b5945','#77654c'], paving:'ruts', scene:'stores', flag:'#bd8848', props:[['wagon',173,105,43,17],['grain',364,234,37,18],['crates',450,96,27,15]]},
    {land:'汜水关', sky:['#7e777c','#b99888','#dac09b'], hills:['#93828a','#746b74','#50555d'], ground:['#53525a','#58565d','#5f5a60','#686267'], paving:'stone', scene:'pass', flag:'#9d4943', props:[['pillar',140,110,24,15],['pillar',411,223,24,15]]},
    {land:'山林古道', sky:['#657f81','#8fa59a','#bdc4a1'], hills:['#7d9990','#587b72','#365e58'], ground:['#454f43','#4c5546','#515b49','#5a614c'], paving:'forest', scene:'grove', flag:'#709273', props:[['stump',121,220,29,16],['stone',363,105,38,16],['logs',443,241,26,13]]},
    {land:'军粮渡', sky:['#688c9c','#9db4b5','#cfcbad'], hills:['#82a0a4','#65878b','#4e7376'], ground:['#505658','#565c5b','#5e6260','#696b63'], paving:'pier', scene:'river', flag:'#588d95', props:[['crates',169,97,31,18],['coil',364,241,25,13],['barrels',436,109,31,15]]},
    {land:'渡口马城', sky:['#5c6d7b','#879198','#b1b3a8'], hills:['#778892','#647681','#495d68'], ground:['#454f58','#4c5760','#515c64','#5d666a'], paving:'wet', scene:'city', flag:'#598592', props:[['drum',168,218,31,14],['pillar',398,98,25,18]]},
    {land:'焚营火阵', sky:['#423743','#79484b','#b56a4b'], hills:['#795252','#634448','#403b42'], ground:['#514444','#584945','#604c47','#6a534b'], paving:'ash', scene:'burned', flag:'#a35e41', props:[['ruin',143,107,34,15],['cartwreck',417,233,36,18]]},
    {land:'虎牢外垒', sky:['#735d71','#a48179','#c69b7c'], hills:['#896d75','#6c5866','#4d4853'], ground:['#504b4e','#575052','#605755','#6b5f59'], paving:'ruts', scene:'bulwark', flag:'#a7504e', props:[['stakes',141,228,43,15],['crates',370,101,30,16],['stakes',455,234,35,15]]},
    {land:'虎牢关', sky:['#614e63','#9b7170','#d29476'], hills:['#876770','#6e535f','#4c4654'], ground:['#4e4951','#554e56','#5d545a','#675d61'], paving:'court', scene:'throne', flag:'#ac4849', props:[['lion',157,103,31,16],['lion',389,230,31,16]]}
  ];

  // Sheltered corners share the arena with the main east–west road. Each
  // location has an open approach around its cover and two possible stashes.
  const sideCamps={
    1:[['stakes',[94,184],230,34,13,'crates','jar'],['wagon',[446,337],119,29,12,'grain']],
    2:[['stakes',[393,275],122,38,13,'barrels','crates'],['logs',[127,268],235,34,12,'grain']],
    4:[['logs',[193,89],117,30,12,'jar'],['stone',[385,265],240,34,15,'grain','jar']],
    5:[['coil',[97,237],124,28,12,'barrels','jar'],['wagon',[435,250],236,36,15,'crates']],
    7:[['stakes',[95,232],234,38,14,'jar'],['ruin',[368,266],118,29,15,'crates','barrels']],
    8:[['stakes',[151,79],122,44,13,'crates','jar'],['cartwreck',[362,266],232,38,14,'barrels']]
  };
  function fieldProps(room,rng){
    const props=stages[room-1].props.map(([type,left,top,w,h])=>({
      type,x:left+Math.floor(rng()*15)-7,y:top+Math.floor(rng()*11)-5,w,h
    }));
    const breakables=[];
    for(const [type,positions,y,w,h,...kinds] of sideCamps[room]||[]){
      const x=positions[rng()<.5?0:1]+Math.floor(rng()*13)-6;
      const padX=x+w*.5, padY=y<162?y-20:y+h+21;
      props.push({type,x,y,w,h});
      const flip=rng()<.5?-1:1;
      kinds.forEach((type,i)=>{
        const offset=kinds.length===2?(i?16:-13):0;
        breakables.push({type,x:Math.round(padX+flip*offset+rng()*6-3),
          y:Math.round(padY+(i?3:-2)+rng()*4),r:type==='jar'?6:9,hp:1,breakable:true,
          variant:rng(),coin:false,brokenAt:0});
      });
    }
    const obstacles=[];
    for(const bounds of props){
      const {type,x,y,w,h}=bounds;
      if(['stone','ruin','pillar','lion'].includes(type)){
        obstacles.push(bounds);
      }else{
        breakables.push({type,bounds,x:x+w/2,y:y+h/2,depth:y+h,r:Math.min(w,h)/2,
          hp:1,breakable:true,variant:rng(),coin:false,brokenAt:0});
      }
    }
    if(room%3!==0&&rng()<.72)breakables[Math.floor(rng()*breakables.length)].coin=true;
    return {obstacles,breakables};
  }

  function random(seed) {
    let state = Number(seed) >>> 0;
    return () => { state = (Math.imul(state,1664525)+1013904223) >>> 0; return state/4294967296; };
  }
  function rect(c,color,x,y,w,h) {
    c.fillStyle=color;
    c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  }
  // Integer scanlines keep rooflines, flags and silhouettes on the pixel grid.
  function shape(c,color,points) {
    const py=points.map(p=>p[1]), min=Math.floor(Math.min(...py)), max=Math.ceil(Math.max(...py));
    c.fillStyle=color;
    for(let y=min;y<max;y++){
      const hits=[], row=y+.5;
      for(let i=0,j=points.length-1;i<points.length;j=i++){
        const a=points[i], b=points[j];
        if((a[1]>row)!==(b[1]>row))hits.push(a[0]+(b[0]-a[0])*(row-a[1])/(b[1]-a[1]));
      }
      hits.sort((a,b)=>a-b);
      for(let i=0;i+1<hits.length;i+=2)c.fillRect(Math.round(hits[i]),y,Math.round(hits[i+1])-Math.round(hits[i]),1);
    }
  }
  function oval(c,color,x,y,rx,ry) {
    c.fillStyle=color;
    for(let j=-Math.round(ry);j<=ry;j++){
      const dx=Math.round(rx*Math.sqrt(Math.max(0,1-j*j/(ry*ry))));
      c.fillRect(Math.round(x)-dx,Math.round(y)+j,dx*2+1,1);
    }
  }
  function line(c,color,x,y,xx,yy,size=1) {
    const steps=Math.max(1,Math.abs(Math.round(xx-x)),Math.abs(Math.round(yy-y)));
    c.fillStyle=color;
    for(let i=0;i<=steps;i++)c.fillRect(Math.round(x+(xx-x)*i/steps),Math.round(y+(yy-y)*i/steps),size,size);
  }
  function roof(c,x,y,w,h,night=false) {
    const side=x+w, mid=x+w/2, ink=night?'#292c39':'#313b42';
    shape(c,ink,[[x-5,y-2],[x+4,y+2],[x+w*.22,y-2],[mid-5,y-h],[mid+4,y-h],[side-w*.23,y-2],[side-4,y+2],[side+5,y-2],[side+1,y+6],[x-1,y+6]]);
    for(let i=4;i<w-2;i+=5) {
      const rise=(1-Math.abs(i-w*.5)/(w*.5))*h;
      line(c,night?'#545568':'#627378',x+i,y+1,x+i+(w*.5-i)*.28,y+1-rise*.78);
    }
    rect(c,'#a2957b',x+1,y+4,w-1,1);rect(c,'#483a39',x+4,y+7,w-8,3);
    rect(c,'#bc9468',mid-6,y-h-1,12,2);
  }
  function pagoda(c,x,base,w,h,night=false) {
    const top=base-h;
    rect(c,'#393840',x+5,top,w-10,h);rect(c,'#776257',x+7,top+4,w-14,h-4);
    for(let i=10;i<w-8;i+=9){rect(c,'#34393b',x+i,top+5,5,h-10);rect(c,'#bd996a',x+i-2,top+2,2,h-2);}
    rect(c,'#443b3b',x+4,base-4,w-8,4);
    roof(c,x,top-2,w,Math.min(14,w*.23),night);
  }
  function pine(c,x,y,h,tint,highlight) {
    rect(c,'#453f38',x-1,y-h*.75,3,h*.75);
    for(let i=0;i<4;i++) {
      const top=y-h+i*h*.14, span=h*(.14+i*.046), bottom=top+h*.36;
      shape(c,tint,[[x,top],[x+span*.6,top+h*.18],[x+span*.43,top+h*.17],[x+span,bottom-2],[x+3,bottom],[x-2,bottom-2],[x-span,bottom+1],[x-span*.55,top+h*.21],[x-span*.75,top+h*.23]]);
      line(c,highlight,x-1,top+5,x-span*.68,bottom-5,2);
    }
  }
  function ridge(c,rng,y,amplitude,color) {
    const p=[[-10,70],[-10,y]];
    for(let x=-7;x<width+40;){
      const d=12+rng()*32,h=y-rng()*amplitude;
      p.push([x,h+4],[x+d*.20,h],[x+d*.42,h-1],[x+d*.66,h+5]);x+=d;
    }
    p.push([width+40,70]);shape(c,color,p);
  }
  function sky(c,s,rng) {
    const [upper,middle,lower]=s.sky;
    rect(c,upper,0,0,width,63);rect(c,middle,0,14,width,49);rect(c,lower,0,32,width,30);
    for(let i=0;i<19;i++){
      const x=rng()*width,y=rng()*31,w=7+rng()*42;
      rect(c,i%3?middle:lower,x,y,w,1+rng()*2);rect(c,middle,x+6,y-2,w*.6,2);
    }
    if(s.scene!=='city'&&s.scene!=='grove')oval(c,s.scene==='burned'?'#c98763':'#e8cd9b',s.scene==='camp'?385:104,16,9,9);
    ridge(c,rng,45,31,s.hills[0]);ridge(c,rng,52,29,s.hills[1]);ridge(c,rng,58,16,s.hills[2]);
  }
  function fence(c,x,end,y,pale=false,burned=false) {
    const dark=burned?'#302d31':'#493d37', wood=burned?'#4c3f3e':pale?'#8c7753':'#756148';
    for(let i=0;x+i<end;i+=7){
      const u=x+i,s=(i*7%5)-2,lift=burned?(i*37%10):0;
      rect(c,dark,u,y+3+s+lift,7,15-s-lift);
      shape(c,wood,[[u+1,y+4+s+lift],[u+4,y+s+lift],[u+6,y+5+s+lift],[u+6,y+16],[u+1,y+16]]);
      rect(c,burned?'#68504a':'#a98b60',u+1,y+5+s+lift,1,7);
    }
    rect(c,dark,x,y+12,end-x,3);rect(c,wood,x,y+12,end-x,1);
  }
  function tent(c,x,y,w,h,palette) {
    const [cloth,lit,shade]=palette;
    shape(c,'#333436',[[x-4,y+2],[x+w*.49,y-h-2],[x+w+4,y+2],[x+w-1,y+8],[x+1,y+8]]);
    shape(c,cloth,[[x-1,y],[x+w*.47,y-h],[x+w*.63,y-h+2],[x+w+1,y],[x+w-2,y+5],[x+2,y+5]]);
    shape(c,lit,[[x-1,y],[x+w*.46,y-h],[x+w*.24,y+1],[x+w*.09,y+3]]);
    shape(c,shade,[[x+w*.62,y-h+2],[x+w,y+1],[x+w*.79,y+3]]);
    shape(c,'#322f32',[[x+w*.49,y-h*.45],[x+w*.64,y+6],[x+w*.39,y+6]]);
    line(c,'#bc9b6c',x+w*.47,y-h+1,x+2,y+1);rect(c,'#a1825e',x+w*.47,y-h-3,3,4);
    line(c,'#79705b',x+2,y,x-6,y+7);line(c,'#79705b',x+w-2,y,x+w+5,y+7);
  }
  function timberWatch(c,x,y,w) {
    rect(c,'#393638',x+4,y-28,4,30);rect(c,'#695546',x+w-7,y-28,4,30);
    line(c,'#5b4c42',x+6,y-1,x+w-6,y-20,2);line(c,'#7f6952',x+w-7,y-1,x+6,y-20,2);
    rect(c,'#473e39',x,y-25,w,6);rect(c,'#ab865b',x+1,y-25,w-2,2);
    rect(c,'#453c39',x+4,y-38,3,14);rect(c,'#443a37',x+w-7,y-38,3,14);
    roof(c,x-2,y-39,w+4,9);
  }
  function brick(c,x,y,w,h,colors,unit=23) {
    c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
    rect(c,colors[0],x,y,w,h);
    for(let row=0;row*8<h;row++)for(let col=-1;col*unit<w;col++){
      const px=x+col*unit+(row%2)*Math.floor(unit/2),py=y+row*8;
      rect(c,colors[1+Math.abs(col*3+row*5)%2],px+1,py+1,unit-1,7);
      rect(c,colors[3],px+2,py+1,unit-4,1);
    }
    c.restore();
  }
  function fortress(c,s,grand) {
    const bricks=s.scene==='city'?['#374650','#55626a','#4b5863','#768183']:['#383940','#59565c','#514e55','#716b6a'];
    brick(c,0,31,width,29,bricks);
    for(let x=-5;x<width;x+=21){brick(c,x,24,13,11,bricks);rect(c,bricks[3],x-1,23,15,2);}
    const mid=grand?290:width*.52, span=grand?118:83;
    brick(c,mid-span/2-6,21,span+12,37,bricks);
    rect(c,'#312c32',mid-span/2+9,30,span-18,31);
    for(let i=0;i<span-24;i+=7){rect(c,i%2?'#6c463e':'#795047',mid-span/2+12+i,32,6,26);rect(c,'#a18b69',mid-span/2+14+i,43,2,2);rect(c,'#ae956b',mid-span/2+14+i,52,2,2);}
    for(let i=0;i<3;i++)rect(c,bricks[(i%2)+1],mid-span/2-4-i*3,58+i*2,span+8+i*6,2);
    pagoda(c,mid-span/2,33,span,12,true);
    if(grand)pagoda(c,mid-31,16,62,9,true);
    rect(c,'#b69664',mid-17,24,34,9);rect(c,'#39383a',mid-16,25,32,7);
    c.fillStyle='#ddbf87';c.font='bold 7px serif';c.textAlign='center';c.fillText(s.land,mid,31);
    for(const x of (grand?[24,120,413,510]:[52,455]))pagoda(c,x,30,38,9,true);
  }
  function boat(c,x,y,w,tall) {
    shape(c,'#353e42',[[x,y-3],[x+9,y],[x+w-8,y],[x+w,y-4],[x+w-4,y+4],[x+w*.72,y+7],[x+12,y+6]]);
    line(c,'#aa8c61',x+5,y,x+w-3,y,2);
    rect(c,'#655646',x+w*.55,y-tall-2,2,tall+2);
    shape(c,'#b09b74',[[x+w*.55-1,y-tall],[x+w*.55-1,y-3],[x+w*.21,y-4],[x+w*.32,y-tall*.75]]);
    for(let i=1;i<4;i++)line(c,'#8b775a',x+w*.31-2*i,y-tall+i*5,x+w*.55-2,y-tall+i*5);
  }
  function backdrop(c,s,rng) {
    const where=s.scene;
    if(['pass','city','throne'].includes(where)){fortress(c,s,where==='throne');return;}
    if(where==='river'){
      rect(c,'#597d81',0,38,width,22);
      for(let i=0;i<155;i++)rect(c,i%3?'#729596':'#4c7279',rng()*width,39+rng()*20,2+rng()*13,1);
      boat(c,52,49,68,32);boat(c,401,50,76,38);boat(c,265,42,33,17);
      for(let x=4;x<width;x+=28){rect(c,'#514b42',x,49,4,14);rect(c,'#a29170',x,49,4,2);}
      rect(c,'#594f45',0,55,width,3);rect(c,'#a49370',0,55,width,1);return;
    }
    if(where==='grove'){
      for(let x=-8;x<width;x+=10+rng()*12)pine(c,x,53+rng()*4,24+rng()*26,'#3d6157','#547769');
      for(let x=-18;x<width;x+=17+rng()*20)pine(c,x,62,27+rng()*25,'#2e514a','#456b5c');
      pagoda(c,260,62,57,25);return;
    }
    if(where==='bulwark'){
      fence(c,0,width,44);for(const x of [35,153,392,501])timberWatch(c,x,57,33);
      for(const x of [82,232,450]){line(c,'#55473e',x,47,x+28,18,4);rect(c,'#453c37',x-7,52,36,4);line(c,'#8b7154',x+7,52,x+18,29,3);line(c,'#685444',x+25,51,x+12,32,3);}
      return;
    }
    const fire=where==='burned',cloth=fire?['#715046','#956044','#4e3d3c']:['#998465','#b29c72','#796a53'];
    for(let i=0;i<3;i++)tent(c,8+i*186,49,66,22,cloth);
    if(where==='stores'){
      for(const x of [116,278,430]){
        rect(c,'#5b4940',x,29,43,24);for(let j=0;j<7;j++)rect(c,'#987752',x+2+j*6,32,4,21);
        shape(c,'#5b493b',[[x-6,33],[x+20,14],[x+36,17],[x+50,33]]);
        for(let i=0;i<35;i++)line(c,'#ab8b5b',x+18+i%10,18+i%3,x-3+i*1.4,31+i%3);
      }
    } else {
      tent(c,220,50,88,35,cloth);timberWatch(c,fire?428:94,55,33);
    }
    fence(c,0,width,44,where==='camp',fire);
  }
  function terrain(c,s,rng) {
    const g=s.ground,mode=s.paving;
    rect(c,g[0],0,52,width,height-52);
    if(['stone','wet','court'].includes(mode)){
      for(let j=0;j<17;j++)for(let i=-1;i<15;i++){
        const x=i*44+(j%2)*22,y=52+j*16;
        rect(c,g[Math.floor(rng()*3)],x+1,y+1,43,15);
        rect(c,'rgba(186,172,157,.12)',x+2,y+1,40,1);
        rect(c,'rgba(20,24,32,.19)',x+2,y+15,41,1);
        for(let n=0;n<3;n++)rect(c,g[1],x+2+rng()*38,y+2+rng()*12,1+rng()*4,1);
        if(rng()<.16){line(c,'rgba(19,24,31,.3)',x+4,y+1,x+9,y+4);line(c,'rgba(19,24,31,.3)',x+9,y+4,x+16,y+4);}
      }
      if(mode==='court'){
        // Sun-and-cloud embroidery on the imperial runner is deliberately tonal.
        rect(c,'#523e43',23,138,536,51);
        for(const y of [139,143,184,187])rect(c,'#786055',23,y,536,1);
        for(let x=29;x<560;x+=16)for(const y of [145,179])shape(c,'#6d504c',[[x,y],[x+4,y-2],[x+8,y],[x+4,y+2]]);
      }
      if(mode==='wet'){
        for(let k=0;k<23;k++){const x=28+rng()*514,y=67+rng()*223;
          oval(c,'#53636b',x,y,5+rng()*13,1+rng()*2);rect(c,'#68777d',x-4,y-1,5+rng()*6,1);}
      }
    } else if(mode==='pier'){
      for(let j=0;j<25;j++){
        const y=57+j*11, offset=j%3*51;
        rect(c,g[1+Math.floor(rng()*3)],0,y,width,10);
        rect(c,'#414a4c',0,y+9,width,1);
        for(let x=-offset;x<width;x+=107){
          rect(c,'#3e4647',x,y,2,10);for(let d=0;d<2;d++){rect(c,'#41494a',x+5,y+2+d*4,2,1);rect(c,'#767873',x+5,y+3+d*4,1,1);}
          for(let d=0;d<4;d++)rect(c,'rgba(45,52,52,.20)',x+7+rng()*67,y+2+rng()*6,4+rng()*26,1);
        }
      }
      for(const x of [73,291,484]){rect(c,'#545954',x,57,5,250); rect(c,'#75776d',x,57,1,250); for(let y=64;y<302;y+=17)rect(c,'#444b48',x+2,y,1,2);}
    } else {
      // Patches of packed earth and a meandering level road, independent of movement.
      for(let k=0;k<560;k++){
        const x=rng()*width,y=52+rng()*253,r=3+rng()*14;
        oval(c,g[Math.floor(rng()*3)],x,y,r,1+rng()*3);
      }
      const curve=x=>165+Math.sin(x/119+(mode==='forest'?1.7:.45))*16;
      for(let x=10;x<width-9;x+=3){
        let y=curve(x);let road=mode==='forest'?'#5e5d4d':mode==='ash'?'#5c4945':g[2];
        rect(c,road,x,y-28+rng()*5,3,54+rng()*7);
        if(mode!=='ash')for(const shift of [-17,15])rect(c,mode==='forest'?'#686751':g[3],x,y+shift+Math.floor(rng()*3),3+rng()*5,1);
      }
      if(mode==='ruts')for(let n=0;n<4;n++)for(let y=66;y<302;y+=4){const x=87+n%2*13+Math.floor(n/2)*322+(y-60)*.11;rect(c,'rgba(39,34,34,.26)',x,y,2,3);}
      for(let i=0;i<1950;i++){
        const x=rng()*width,y=56+rng()*252;
        rect(c,i%4?'rgba(36,34,35,.15)':'rgba(196,174,121,.18)',x,y,1+rng()*3,1);
      }
      for(let i=0;i<145;i++){
        const x=rng()*width,y=64+rng()*237,off=Math.abs(y-curve(x));
        if(off<35&&rng()>.12)continue;
        const herb=mode==='ash'?'#494041':mode==='forest'?'#384c3f':'#484b3c';
        line(c,herb,x,y,x-2,y-3);rect(c,herb,x,y-3,1,4);
        line(c,mode==='forest'?'#778160':g[3],x+1,y,x+3,y-3);
      }
    }
  }
  function groundSeal(c,s) {
    if(!['pass','city','throne'].includes(s.scene))return;
    const x=288,y=162;
    c.save();c.translate(x,y);c.scale(1,.50);
    const ink=s.scene==='throne'?'#87675a':'#74716a',inside=s.scene==='throne'?'#62474a':s.ground[1];
    for(const [r,col] of [[39,ink],[36,inside],[32,ink],[30,inside]])shape(c,col,[[0,-r],[r*.7,-r*.7],[r,0],[r*.7,r*.7],[0,r],[-r*.7,r*.7],[-r,0],[-r*.7,-r*.7]]);
    c.fillStyle=ink;c.font='bold 33px serif';c.textAlign='center';c.fillText(s.scene==='throne'?'武':s.scene==='city'?'骑':'关',0,10);c.restore();
  }
  function crate(c,x,y,w,h) {
    rect(c,'#3f3833',x,y,w,h);rect(c,'#876a4c',x+1,y+1,w-2,h-3);
    rect(c,'#a5875e',x+2,y+1,w-4,3);
    for(let i=5;i<w-2;i+=5)rect(c,'#65533f',x+i,y+4,1,h-6);
    line(c,'#ba9364',x+3,y+h-4,x+w-4,y+4,2);
    for(const xx of [x+2,x+w-5]){rect(c,'#53524c',xx,y,3,h);rect(c,'#af9d7d',xx,y+2,2,1);rect(c,'#a59275',xx,y+h-4,2,1);}
    rect(c,'#65503c',x+4,y+h-3,w-9,2);
  }
  function sack(c,x,y,w,h) {
    oval(c,'#675341',x+w/2,y+h/2,w/2,h/2);
    oval(c,'#ab8e63',x+w/2,y+h/2-1,w/2-1,h/2-1);
    rect(c,'#c0a878',x+4,y+2,w*.55,1);rect(c,'#87704e',x+2,y+h-3,w*.65,1);
    line(c,'#7b644b',x+w*.73,y+1,x+w*.79,y+h-2);
  }
  function drum(c,x,y,w,h) {
    rect(c,'#4a3d38',x+w*.23,y+h-4,3,6);rect(c,'#4a3d38',x+w*.74,y+h-4,3,6);
    oval(c,'#403a38',x+w/2,y+h*.60,w/2,h*.34);
    rect(c,'#85564b',x,y+1,w,h*.64);oval(c,'#a48562',x+w/2,y+1,w/2,4);
    oval(c,'#c0a982',x+w/2,y,w/2-3,3);
    for(let i=1;i<w;i+=5){line(c,'#c29f6b',x+i,y+4,x+i+2,y+h*.68);rect(c,'#ebc78c',x+i,y+3,1,1);}
  }
  function rocks(c,x,y,w,h,ruin) {
    const p=ruin?['#443b3b','#69534a','#8b6b58']:['#454748','#686963','#8c8c78'];
    for(const [px,py,sx,sy] of [[0,.18,.42,.68],[.21,0,.53,.97],[.63,.27,.37,.65]]){
      const u=x+w*px,v=y+h*py,r=w*sx,t=h*sy;
      shape(c,p[0],[[u,v+t*.6],[u+r*.3,v],[u+r*.7,v-1],[u+r,v+t*.65],[u+r*.85,v+t],[u+r*.2,v+t+1]]);
      shape(c,p[1],[[u+1,v+t*.5],[u+r*.3,v],[u+r*.7,v],[u+r*.78,v+t*.5],[u+r*.4,v+t*.78]]);
      line(c,p[2],u+r*.27,v+1,u+r*.6,v);
    }
  }
  function prop(c,type,x,y,w,h) {
    const base=y+h,top=y-3;
    oval(c,'rgba(24,23,26,.36)',x+w/2+2,base,w*.55,h*.28);
    if(type==='crates'){crate(c,x,top,w*.64,h+3);crate(c,x+w*.51,y+2,w*.49,h-2);return;}
    if(type==='stone'||type==='ruin'){rocks(c,x,y-2,w,h+2,type==='ruin');return;}
    if(type==='grain'){sack(c,x,base-10,w*.58,10);sack(c,x+w*.46,base-10,w*.53,10);sack(c,x+w*.19,base-18,w*.63,10);return;}
    if(type==='logs'){
      for(const [i,j] of [[0,4],[2,9],[2,0]]){
        const yy=y+j;
        rect(c,'#534336',x+i,yy,w-5,6);rect(c,'#947253',x+i,yy+1,w-5,2);
        oval(c,'#ac8c62',x+w-5+i,yy+3,3,3);rect(c,'#6c523c',x+w-6+i,yy+3,2,1);
      }
      for(const xx of [x+w*.27,x+w*.73])rect(c,'#524638',xx,y+1,2,h-2);return;
    }
    if(type==='wagon'||type==='cartwreck'){
      const bad=type==='cartwreck';
      for(let k=0;k<2;k++){
        const wx=x+w*(k?.80:.20);oval(c,'#352f30',wx,base-3,6,6);oval(c,'#9b7755',wx,base-3,4,4);
        rect(c,'#4d3e35',wx-4,base-3,9,1);rect(c,'#4d3e35',wx,base-7,1,8);
      }
      rect(c,'#674d3b',x,base-10,w,6);rect(c,'#9c7954',x+1,base-10,w-2,2);
      if(bad)for(let k=0;k<4;k++){line(c,'#3b3435',x+6+k*7,base-10,x+k*6,top+1,3);rect(c,'#aa6947',x+4+k*7,base-9,3,1);}
      else {sack(c,x+4,top,w*.56,10);sack(c,x+15,top-4,w*.52,10);line(c,'#b59d71',x+1,y+3,x+w-2,y+6,2);}
      return;
    }
    if(type==='barrels'){
      for(let k=0;k<2;k++){const bx=x+k*w*.50,bw=w*.48,by=y-3+k*2;
        rect(c,'#78614c',bx,by+2,bw,h);oval(c,'#aa8d66',bx+bw/2,by+2,bw/2,3);
        for(let j=0;j<2;j++){rect(c,'#494b47',bx,by+5+j*6,bw,2);rect(c,'#929183',bx+2,by+5+j*6,bw-5,1);}}
      return;
    }
    if(type==='coil'){
      for(let k=0;k<3;k++){oval(c,'#433d35',x+w/2,y+h*.55-k*2,w/2-k,5);oval(c,'#a88d61',x+w/2,y+h*.52-k*2,w/2-k-1,4);oval(c,'#5b5242',x+w/2,y+h*.52-k*2,4,1);}
      line(c,'#af986f',x+w*.69,base-3,x+w+2,base-1);return;
    }
    if(type==='drum'){drum(c,x,top,w,h+2);return;}
    if(type==='stakes'){
      for(let i=1;i<w-3;i+=8){
        line(c,'#443a36',x+i-2,base,x+i+7,y-4,4);line(c,'#967454',x+i-1,base-2,x+i+7,y-4,2);
        line(c,'#c0a374',x+i+7,y-3,x+i+9,y-6,2);
      }
      rect(c,'#59483e',x,base-7,w,4);rect(c,'#ab8e66',x+1,base-7,w-2,1);return;
    }
    if(type==='stump'){
      rect(c,'#584b3b',x+4,top,w-8,h);rect(c,'#80664d',x+6,top+3,4,h-3);
      for(let k=0;k<3;k++)shape(c,'#625541',[[x+w*.5,base-9],[x+k*w*.42,base],[x+k*w*.42-2,base+1],[x+w*.5,base-1]]);
      oval(c,'#9e835c',x+w*.5,top+1,w*.38,4);oval(c,'#705c46',x+w*.5,top+1,w*.22,2);rect(c,'#b49a6a',x+w*.47,top,4,1);return;
    }
    const stone=['#393e45','#656566','#8b8580','#a79e89'];
    for(let i=0;i<3;i++)rect(c,stone[i],x+i,base-3-i*2,w-2*i,3);
    if(type==='lion'){
      // Bronze guardian, seated above a stepped plinth.
      oval(c,'#514e43',x+w*.54,y-2,9,9);oval(c,'#847c5f',x+w*.51,y-3,7,7);
      oval(c,'#938566',x+w*.35,y-10,6,6);rect(c,'#b4a581',x+w*.24,y-10,4,3);rect(c,'#3e423b',x+w*.30,y-11,2,1);
      rect(c,'#a09270',x+w*.32,y,3,8);rect(c,'#6d6853',x+w*.66,y+1,4,7);
      for(let i=0;i<4;i++)rect(c,'#6a6854',x+w*.39+i*2,y-14+i,3,4);
    } else{
      rect(c,stone[1],x+6,y-7,w-12,h+1);rect(c,stone[2],x+7,y-7,4,h);
      rect(c,stone[1],x+3,y-10,w-6,5);rect(c,stone[3],x+4,y-10,w-8,2);
    }
  }
  function edging(c,s,rng) {
    const masonry=['pass','city','throne'].includes(s.scene), dock=s.scene==='river', forest=s.scene==='grove';
    rect(c,'rgba(24,26,30,.38)',0,60,width,3);rect(c,'rgba(24,26,30,.17)',0,63,width,3);
    for(let side=0;side<2;side++){
      const x=side?width-14:0;
      for(let y=59;y<height-17;y+=15){
        if(y>128&&y<197)continue;
        if(masonry){brick(c,x,y,14,15,['#333841','#555660','#626068','#868078'],14);rect(c,'#383b42',side?x:x+12,y,2,15);}
        else if(dock){rect(c,'#415a60',x,y,14,15);rect(c,'#718b88',x+3,y+4,6,1);rect(c,'#625342',side?x+1:x+9,y,4,15);if(y%2)rect(c,'#ab9673',side?x:x+7,y,7,4);}
        else if(forest){rect(c,'#34493e',x,y,14,15);if(y%2)pine(c,x+7,y+11,20+rng()*14,'#324e43','#52694f');}
        else{rect(c,'#433d38',x+2,y,11,15);rect(c,'#7b654d',x+3,y+1,8,12);rect(c,'#ac8c61',x+3,y+1,6,2);rect(c,'#564a3d',x+5,y+5,1,6);}
      }
    }
    rect(c,'#302f35',0,306,width,18);
    if(masonry){brick(c,0,309,width,15,['#333840','#53555c','#4a4c54','#777479'],29);
      for(let x=-7;x<width;x+=28){rect(c,'#373941',x,302,18,9);rect(c,'#68666a',x+1,302,16,5);rect(c,'#90887d',x+2,302,14,1);}}
    else if(dock){
      rect(c,'#506e76',0,305,width,19);
      for(let k=0;k<48;k++)rect(c,'#789294',rng()*width,308+rng()*15,3+rng()*15,1);
      for(let x=1;x<width;x+=38){rect(c,'#574b3e',x,301,5,23);rect(c,'#b4a280',x,300,5,2);}
      rect(c,'#7d6b53',0,304,width,2);
    }else if(forest){
      rect(c,'#374f42',0,304,width,20);
      for(let x=-8;x<width+8;x+=7+rng()*12){
        const color=x%2?'#304b40':'#465b47';
        oval(c,color,x,310,10+rng()*10,4+rng()*6);line(c,'#60745a',x-2,305,x+4,302);
      }
    }else {fence(c,0,width,302,false,s.scene==='burned');rect(c,'#453b37',0,320,width,5);}
  }
  function drawGroundProp(c,ob) {
    const {type,x,y,w,h}=ob, id=propKinds.indexOf(type);
    if(!loaded(propSheet)||id<0){prop(c,type,x,y,w,h);return;}
    const [cx,cy,sw,sh]=propRects[id],dw=w+3,dh=Math.min(h+22,Math.round(dw*sh/sw));
    c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    oval(c,'rgba(24,20,24,.32)',x+w*.52+1,y+h,w*.55,3.3);
    c.drawImage(propSheet,(id%4)*88+cx,Math.floor(id/4)*88+cy,sw,sh,x-1,y+h-dh,dw,dh);
    c.restore();
  }
  function paintIllustratedRoom(c,room) {
    const idx=room-1;
    c.drawImage(scenery,(idx%3)*width,Math.floor(idx/3)*height,width,height,0,0,width,height);
    const shade=c.createLinearGradient(0,0,0,height);
    shade.addColorStop(0,'rgba(13,13,23,.07)');shade.addColorStop(.30,'rgba(13,13,23,0)');
    shade.addColorStop(.77,'rgba(13,13,23,0)');shade.addColorStop(1,'rgba(14,14,24,.34)');
    c.fillStyle=shade;c.fillRect(0,0,width,height);
    // The portal sits in a receding physical wall outside the walkable area.
    const masonry=[3,6,9].includes(room), edgeWood=room===7?'#483b38':room===5?'#655344':'#745b42';
    const wallLight=room===6?'#7f8d96':room===9?'#96817f':'#8d877f';
    for(let y=76;y<height;y+=12){
      if(y>119&&y<202)continue;
      const x=room===5?570:566;
      shape(c,'rgba(26,23,30,.24)',[[x-4,y+6],[width,y+2],[width,y+13],[x-4,y+15]]);
      if(masonry){
        rect(c,'#4a444a',x,y,10,12);rect(c,wallLight,x+2,y,9,5);
        rect(c,'#5b5961',x+2,y+6,9,5);rect(c,'#a59689',x+3,y,7,1);
        if(y%24===4){rect(c,'#49474d',x-2,y-2,9,5);rect(c,wallLight,x-1,y-2,9,2);}
      }else{
        line(c,edgeWood,x+3,y-2,x+3,y+14,2);
        if((y-76)%24===0){
          rect(c,'#3e3737',x-1,y-4,6,14);rect(c,edgeWood,x,y-4,4,13);
          shape(c,'#a28b68',[[x-1,y-4],[x+2,y-7],[x+5,y-4],[x+2,y-3]]);
          rect(c,'#977c5b',x+1,y,1,7);
        }
      }
    }
  }
  function makeCached(room,seed,obstacles) {
    const s=stages[room-1],base=document.createElement('canvas');
    base.width=width;base.height=height;
    const c=base.getContext('2d');c.imageSmoothingEnabled=false;
    let lastScenery,lastProps;
    function refresh(){
      const illustrated=loaded(scenery),paintedProps=obstacles.length>0&&loaded(propSheet);
      if(illustrated===lastScenery&&paintedProps===lastProps)return illustrated;
      lastScenery=illustrated;lastProps=paintedProps;
      if(illustrated)paintIllustratedRoom(c,room);
      else {
        const rng=random(seed);
        sky(c,s,rng);terrain(c,s,rng);groundSeal(c,s);backdrop(c,s,rng);edging(c,s,rng);
      }
      for(const ob of obstacles)drawGroundProp(c,ob);
      return illustrated;
    }
    return {base,refresh};
  }
  const hazardPlans=[
    [],[],[],[],[[319,114,21,6.8]],[],
    [[191,202,26,6.5],[361,145,25,7.4]],[[238,101,24,6.6],[373,216,23,7.3]],
    []
  ];
  function hazardPhase(h,time) {
    // All rooms open with a safe grace period, even for offset trap cycles.
    const elapsed=time-2.5-h.offset;
    if(elapsed<0)return 'idle';
    const clock=elapsed%h.period;
    return clock<h.warning?'warn':clock<h.warning+h.active?'active':'idle';
  }
  function flag(c,x,y,t,color,small=false) {
    const span=small?14:21,h=small?9:13,wave=Math.round(Math.sin(t*2.9+x*.21)*2);
    rect(c,'#443b37',x,y-1,3,h+11);rect(c,'#bf9e6b',x,y-1,1,h+10);rect(c,'#cfb278',x,y-2,2,2);
    shape(c,color,[[x+2,y],[x+span*.57,y-1+wave],[x+span+1,y+1+wave],[x+span-4,y+h*.53+wave],[x+span,y+h-1+wave],[x+span*.52,y+h-1+wave],[x+2,y+h]]);
    line(c,'#c8a773',x+2,y+1,x+span-1,y+2+wave);
    rect(c,'#d2b67c',x+6,y+4,4,1);rect(c,'#d2b67c',x+8,y+2,1,6);
  }
  function fire(c,x,y,time,small=false) {
    const step=(Math.floor(time*7+x)%4),h=small?7:12,w=small?4:7;
    rect(c,'#534139',x-w,y+1,w*2,3);rect(c,'#bc8957',x-w,y,w*2,1);
    shape(c,'#c87046',[[x-w+1,y],[x-w,y-5],[x-2,y-4-step],[x+1,y-h-step],[x+3,y-5],[x+w-1,y-8+step],[x+w-1,y]]);
    shape(c,'#edab60',[[x-w+2,y],[x-2,y-5],[x,y-4],[x+2,y-8+step],[x+3,y]]);
    rect(c,'#ffe8a6',x-2,y-3,3,3);rect(c,'#e5a565',x+step-1,y-h-((time*11+x)%7),1,1);
  }
  function gate(c,s,t,cleared) {
    const x=555,y=134,w=21,h=56,river=s.scene==='river',stone=['city','throne','pass'].includes(s.scene);
    const trim=river?'#a69a79':stone?'#91837c':'#a0835e';
    shape(c,'rgba(29,24,28,.27)',[[x-6,y+2],[x+4,y-1],[width,y-5],[width,y+h+5],[x-5,y+h+8]]);
    rect(c,'#33343a',x,y-4,w,h+8);
    for(const postY of [y-7,y+h]){
      rect(c,'#383339',x-4,postY,9,9);rect(c,trim,x-3,postY,7,3);
      rect(c,stone?'#76696b':'#7e654b',x-3,postY+3,6,4);rect(c,'#b4a386',x-3,postY,5,1);
    }
    for(const yy of [y-4,y+h]){rect(c,trim,x-1,yy,w+1,2);rect(c,'#5c544b',x,yy+2,w,3);}
    if(!cleared){
      for(let i=0;i<4;i++){rect(c,i%2?'#755d48':'#665140',x+1+i*5,y,5,h);rect(c,'#967957',x+2+i*5,y,1,h);}
      for(const yy of [y+8,y+h-11]){rect(c,'#494749',x,yy,w,4);rect(c,'#a19374',x+2,yy+1,2,1);rect(c,'#a19374',x+w-5,yy+1,2,1);}
      rect(c,'#c5a16d',x+1,y+h/2-2,5,4);
    }else{
      rect(c,'#243f3c',x+1,y,w,h);rect(c,'#4c7865',x,y,3,h);
      for(let i=0;i<3;i++){
        const u=x-25+i*8+Math.round(Math.sin(t*4)*1.5);
        line(c,i===2?'#f4df94':'#b4b785',u,158,u+4,162,2);
        line(c,i===2?'#f4df94':'#b4b785',u+4,162,u,166,2);
      }
    }
  }
  function drawHazard(c,h,t,kind) {
    const phase=hazardPhase(h,t),x=h.x,y=h.y,r=h.r;
    if(phase==='idle'){
      const fill=kind==='river'?'#4a5555':'#443f42';
      for(const dx of [-5,0,5])rect(c,fill,x+dx,y-2,2,4);
      return;
    }
    c.save();
    c.fillStyle=phase==='warn'?'rgba(255,193,93,.13)':'rgba(255,114,58,.36)';
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    c.lineWidth=phase==='warn'?1.5:2.3;c.setLineDash(phase==='warn'?[4,3]:[]);
    c.strokeStyle=phase==='warn'?'#f1bd68':'#ff8a55';c.stroke();
    if(phase==='warn'){
      rect(c,'#ffcf79',x-1,y-6,3,7);rect(c,'#ffcf79',x-1,y+4,3,2);
    }else {
      for(let k=0;k<8;k++){
        const angle=k*2.399, radial=3+Math.sqrt(k/8)*(r-7);
        const px=x+Math.cos(angle)*radial,py=y+Math.sin(angle)*radial;
        if(kind==='burned'||kind==='throne')fire(c,px,py,t+k,true);
        else {const up=4+Math.round(Math.abs(Math.sin(t*9+k))*6);
          line(c,'#ab7654',px,py,px+3,py-up,2);rect(c,'#f3c88a',px+2,py-up,2,3);}
      }
    }
    c.restore();
  }
  function drawContainer(c,item){
    if(item.bounds){drawGroundProp(c,item.bounds);return;}
    const {x,y,type}=item;
    c.save();c.translate(x,y);
    const w=type==='jar'?16:type==='grain'?28:26;
    const h=type==='grain'?18:22;
    oval(c,'rgba(24,19,21,.36)',1,1,w*.55,3);
    if(type==='jar'){
      shape(c,'#493b36',[[-5,-19],[5,-19],[4,-16],[8,-12],[9,-7],[6,-2],[4,0],[-5,0],[-8,-4],[-9,-10],[-6,-15]]);
      shape(c,'#a26549',[[-4,-17],[3,-17],[4,-14],[7,-11],[6,-6],[3,-2],[-4,-2],[-7,-6],[-7,-11],[-4,-14]]);
      shape(c,'#bf835d',[[-4,-14],[0,-15],[-2,-11],[-3,-5],[-5,-6],[-6,-10]]);
      rect(c,'#704a3c',2,-11,3,7);oval(c,'#cc9a73',0,-19,5.5,2);
      oval(c,'#604439',0,-19,3.5,1);rect(c,'#d9ac81',-5,-14,2,1);
    }else if(loaded(propSheet)){
      const id=propKinds.indexOf(type), [cx,cy,sw,sh]=propRects[id];
      c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
      c.drawImage(propSheet,(id%4)*88+cx,Math.floor(id/4)*88+cy,sw,sh,-w/2,-h,w,h);
    }else prop(c,type,-w/2,-11,w,11);
    c.restore();
  }
  const shardColors={
    crates:['#5f4332','#bc965d','#8d6748'],barrels:['#684933','#ab835a','#98958b'],
    coil:['#5a4936','#b59b6a','#897454'],grain:['#a28b55','#ceb47b','#77674a'],jar:['#884d37','#bd815e','#d49b71']
  };
  function wreckage(c,item,t){
    const dt=Math.max(0,t-item.brokenAt), ground=Math.min(1,dt/.36);
    const colors=shardColors[item.type]||['#624734','#b7956b','#896645'];
    const spreadRadius=item.bounds?item.bounds.w*.47:10, rope=item.type==='coil';
    for(let i=0;i<7;i++){
      const theta=i*2.399+item.variant*5,spread=spreadRadius*(.4+i/10)*ground;
      const x=Math.round(item.x+Math.cos(theta)*spread),y=Math.round(item.y+Math.sin(theta)*spread*.42-(1-ground)*8-Math.sin(ground*Math.PI)*(4+i));
      if(rope){
        line(c,colors[i%3],x-3,y+1,x,y-1,1);line(c,colors[(i+1)%3],x,y-1,x+4,y,1);
      }else if(item.type==='grain'){
        oval(c,colors[i%3],x,y,i%3?1:3,1);
      }else{
        const splinter=item.bounds?4+i%4:2;
        shape(c,colors[i%3],[[x-splinter,y+1],[x+1,y-2],[x+splinter,y],[x+1,y+1]]);
      }
    }
    if(ground===1&&(item.type==='cartwreck'||item.type==='wagon'||item.type==='drum')){
      const x=item.x+5,y=item.y+2;
      oval(c,'#45382f',x,y,5,3);oval(c,'#ad8959',x,y-1,5,2);
      line(c,'#65513d',x-3,y-1,x+3,y,1);
    }
    if(!item.coin)return;
    const bounce=Math.max(0,1-dt/.55);
    const y=item.y-6-bounce*10-Math.sin(dt*16)*bounce*5+Math.sin(t*3)*.8;
    oval(c,'rgba(40,28,20,.5)',item.x,item.y+1,5,2);
    oval(c,'#774d24',item.x,y,5,4.5);oval(c,'#d99838',item.x-1,y-1,4,4);
    oval(c,'#f5c967',item.x-1,y-1,3,3);rect(c,'#85542a',item.x-2,y-2,2,2);
    rect(c,'#fff1a6',item.x-3,y-4,2,1);
  }
  function create(room,seed,W=width,H=height) {
    room=Math.max(1,Math.min(9,Math.trunc(room)||1));
    const s=stages[room-1], rng=random((Number(seed)||0)+room*537);
    const {obstacles,breakables}=fieldProps(room,rng);
    const devices=window.ArenaDevices?.create(room)??null;
    const props=devices?[...obstacles.map(b=>({depth:b.y+b.h,draw:c=>drawGroundProp(c,b)})),...devices.props]:[];
    const picture=makeCached(room,Math.floor(rng()*4294967296),devices?[]:obstacles);
    const {base}=picture;
    const hazards=devices?[]:hazardPlans[room-1].map(([x,y,r,period],i)=>({x,y,r,period,offset:i*2.6+.4,warning:1.55,active:.9}));
    const flags=({camp:[56,345,494],stores:[52,379],pass:[166,395],bulwark:[16,210,461],throne:[135,418],city:[158,391],river:[197,491],burned:[59]})[s.scene]||[];
    const lights=s.scene==='burned'?[18,68,238,267,406,513]:['city','pass','throne'].includes(s.scene)?[202,374]:[];
    const flakes=Array.from({length:s.scene==='city'?16:9},()=>({x:rng()*width,y:rng()*height,rate:rng()}));
    return {
      obstacles,hazards,hazardPhase,breakables,drawContainer,devices,props,
      draw(c,t,cleared=false) {
        const illustrated=picture.refresh();
        c.save();c.scale(W/width,H/height);c.imageSmoothingEnabled=false;c.drawImage(base,0,0);
        if(!illustrated)for(const x of flags)flag(c,x,26,t,s.flag,s.scene==='river');
        if(!illustrated)for(const x of lights)fire(c,x,s.scene==='burned'?48:53,t+x*.01,s.scene!=='burned');
        if(s.scene==='city')for(const p of flakes){const y=(p.y+t*(62+10*p.rate))%height,x=width+(p.x-t*23)%width;rect(c,'rgba(188,210,218,.25)',x%width,y,1,3);}
        if(s.scene==='burned')for(const p of flakes){const x=(p.x+t*(5+p.rate*2))%width,y=height-((p.y+t*(9+p.rate*3))%height);rect(c,'rgba(238,156,91,.59)',x,y,1,2);}
        if(s.scene==='river')for(const p of flakes){const x=(p.x+t*(3+p.rate*3))%width;rect(c,'#99aca5',x,40+(p.y%12),3,1);}
        if(!cleared)for(const h of hazards)drawHazard(c,h,t,s.scene);
        for(const item of breakables)if(!item.hp)wreckage(c,item,t);
        gate(c,s,t,cleared);c.restore();
      }
    };
  }
  window.Battlefields={create,ready:artReady};
})();
