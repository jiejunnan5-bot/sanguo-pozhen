/* 三国 · 破阵 | Nine-room melee campaign */
(() => {
  'use strict';
  const W=576, H=324, gateY=H/2, TAU=2*Math.PI;
  const area={left:21,right:550,top:74,bottom:293};
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const rnd=(a,b)=>a+Math.random()*(b-a);
  const length=Math.hypot;
  const angleDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
  const route=['先锋前哨','辎重营','汜水关 · 华雄','山林古道','军粮渡','渡口马城 · 张辽','焚营火阵','虎牢外垒','虎牢关 · 吕布'];
  const bosses={3:'华雄',6:'张辽',9:'吕布'};
  const styles={
    guanyu:{speed:101,gap:.52,duration:.35,reach:52,damage:3.8,energy:9,color:'#8bf5ad',skill:'青龙旋月'},
    zhaoyun:{speed:112,gap:.33,duration:.22,reach:69,damage:3.05,energy:8,color:'#a4eaff',skill:'龙胆突阵'},
    zhangfei:{speed:96,gap:.73,duration:.48,reach:58,damage:4.95,energy:14,color:'#ffb568',skill:'怒震山河'}
  };
  // One entry is one attack, from anticipation through recovery. Each target
  // can take damage at most once per entry, even inside a wide sweep.
  const forms={
    guanyu:[
      {name:'开阵横斩',form:'sweep',type:'arc',reach:55,sweep:3.0,power:1.03,duration:.34,ready:.22,follow:.76},
      {name:'反手撩刀',form:'rise',type:'arc',reach:49,sweep:2.20,reverse:true,power:.88,duration:.30,ready:.26,follow:.71},
      {name:'刀柄撞阵',form:'bash',type:'thrust',reach:35,width:9,dash:5,power:.75,duration:.24,ready:.25,follow:.72},
      {name:'拖刀重劈',form:'chop',type:'smash',reach:63,branches:1,power:1.39,duration:.47,ready:.49,follow:.71}
    ],
    zhaoyun:[
      {name:'中平直刺',form:'jab',type:'thrust',reach:70,width:6.5,power:.99,duration:.21,ready:.15,follow:.70},
      {name:'拨草横拦',form:'intercept',type:'arc',reach:58,sweep:2.55,power:.83,duration:.26,ready:.20,follow:.74},
      {name:'挑枪上撩',form:'lift',type:'arc',reach:62,sweep:1.66,reverse:true,power:.94,duration:.23,ready:.32,follow:.75},
      {name:'进步长扎',form:'lunge',type:'thrust',reach:75,width:6.5,dash:12,power:1.52,duration:.29,ready:.28,follow:.76}
    ],
    zhangfei:[
      {name:'当头劈砸',form:'cleave',type:'smash',reach:59,branches:1,power:1.08,duration:.43,ready:.46,follow:.70},
      {name:'拦腰横扫',form:'wheel',type:'arc',reach:55,sweep:3.58,reverse:true,power:.86,duration:.41,ready:.32,follow:.79},
      {name:'拧身直搠',form:'skewer',type:'thrust',reach:67,width:8,dash:6,power:.91,duration:.36,ready:.33,follow:.73},
      {name:'震地崩山',form:'quake',type:'smash',reach:64,branches:2,power:1.40,duration:.61,ready:.58,follow:.80}
    ]
  };
  function basicRotation(hero,level){
    return forms[hero].map((move,index)=>{
      const part={...move};
      part.reach+=(level-1)*4;
      part.duration*=1-(level-1)*.033;
      part.recovery=(styles[hero].gap-styles[hero].duration)*(level===1?1:.94);
      if(level>=3){
        if(hero==='guanyu'&&part.type==='arc')part.sweep+=.58;
        if(hero==='zhaoyun'&&part.type==='thrust')part.reach+=14;
        if(part.form==='quake')part.branches=level===4?5:3;
      }
      if(level===4&&index===3){
        part.power*=1.24;
        if(part.form==='chop')part.branches=3;
        if(part.form==='lunge')part.dash=21;
      }
      return part;
    });
  }
  const rotations=Object.fromEntries(Object.keys(forms).map(hero=>[
    hero,[1,2,3,4].map(level=>basicRotation(hero,level))
  ]));
  const dodgeTime=.24,dodgeGuard=.14,dodgeRecovery=2.6,dodgeDistance=42;
  const techniques={
    guanyu:{name:'横刀截阵',damage:6.8,moves:[
      {name:'横刀截箭',form:'sweep',type:'arc',sweep:3.18,reach:65,push:145,duration:.34,ready:.21,follow:.77,recovery:.10,detail:'横扫推兵，拨开前方飞箭。'},
      {name:'回锋上撩',form:'rise',type:'arc',sweep:2.5,reverse:true,reach:73,push:135,duration:.26,ready:.15,follow:.74,recovery:.10,detail:'截箭之后反手上撩，补扫近身敌兵。'},
      {name:'落刃劈关',form:'chop',type:'smash',reach:84,branches:1,push:184,duration:.40,ready:.38,follow:.73,recovery:.13,detail:'横斩、反撩接纵劈，末刀沿正前方击退敌兵。'}]},
    zhaoyun:{name:'回身挑枪',damage:7.4,moves:[
      {name:'中平挑枪',form:'jab',type:'thrust',reach:80,width:7,duration:.27,ready:.12,follow:.57,recovery:.09,detail:'挑枪贯穿前方敌人，收枪后撤，出招全程无敌。'},
      {name:'拦江横拨',form:'intercept',type:'arc',sweep:2.44,reach:70,duration:.22,ready:.15,follow:.67,recovery:.09,detail:'挑枪接横拨，扫开身前两侧后撤步，全程无敌。'},
      {name:'进步穿云',form:'lunge',type:'thrust',reach:91,width:8,dash:18,duration:.30,ready:.20,follow:.69,recovery:.11,detail:'挑枪、横拨接进步长刺，末段撤步，全程无敌。'}]},
    zhangfei:{name:'喝断阵前',damage:8,moves:[
      {name:'喝断阵前',form:'cleave',type:'smash',reach:60,halfAngle:1.17,stun:.24,push:145,duration:.36,ready:.26,follow:.67,recovery:.13,detail:'怒喝震退正面敌兵，打断非主将的蓄力。'},
      {name:'横矛扫阵',form:'wheel',type:'arc',sweep:3.26,reverse:true,reach:70,stun:.19,push:130,duration:.29,ready:.20,follow:.77,recovery:.12,detail:'怒喝打断蓄力，横矛再扫过前排。'},
      {name:'沉矛裂地',form:'quake',type:'smash',reach:83,branches:3,stun:.34,push:178,duration:.42,ready:.42,follow:.74,recovery:.15,detail:'喝止、横扫之后砸地，三道裂纹同时震击前排。'}]}
  };
  const techniqueWeights=[[1],[.75,.40],[.53,.35,.59]];
  function techniqueParts(hero,rank){
    const kit=techniques[hero],weights=techniqueWeights[rank-1];
    return kit.moves.slice(0,rank).map((move,i)=>{
      const part={...move,baseDamage:kit.damage*weights[i]};
      if(i<rank-1){
        // Keep enemies in reach through the setup strokes; the last hit releases them.
        part.duration*=.83;
        if(part.push)part.push=54;
      }else if(hero==='zhaoyun')part.retreat=rank===1?24:32;
      return part;
    });
  }
  const bossKinds={3:'huaxiong',6:'zhangliao',9:'lvbu'};
  const difficulties={
    recruit:{hp:.82,speed:.86,wind:1.18,recover:1.15,count:-2,guardTime:1.22},
    veteran:{hp:1,speed:1,wind:1,recover:1,count:0,guardTime:.94},
    legend:{hp:1.12,speed:1.13,wind:.87,recover:.86,count:2,guardTime:.80}
  };
  const soldierTypes={
    foot:{tier:'troop',name:'步卒',hp:11,growth:.8,speed:38,r:7},
    archer:{tier:'troop',name:'弓手',hp:5.2,growth:.48,speed:33,r:7},
    guard:{tier:'elite',name:'铁盾卫',hp:22,growth:1.4,speed:32,r:9},
    rider:{tier:'elite',name:'突骑',hp:17,growth:1.15,speed:46,r:9},
    captain:{tier:'lieutenant',name:'牙门校尉',hp:37,growth:2.7,speed:39,r:11}
  };
  const tierColors={elite:'#b4dded',lieutenant:'#f4c96e',boss:'#ff926d'};
  const tierBadges={elite:'精',lieutenant:'将校',boss:'主将'};
  const moveNames={cut:'短斩',jab:'垫步刺',guardThrust:'盾后突刺',charge:'冲阵',arrow:'箭射',cleave:'横刀回斩',chop:'断马重劈',rally:'振旗催阵',quake:'裂地震环',volley:'列骑齐射',sweep:'连环戟',field:'八门戟阵'};
  const locked=s=>s.paused||['reward','shop','story'].includes(s.mode);
  let run,frame=0;

  const keys = new Set();
  const boundKeys = new Set(['KeyW','KeyA','KeyS','KeyD','Space','KeyQ','KeyR','ShiftLeft','ShiftRight','KeyP','Escape']);


  function rect(c, color, x, y, w, h) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function polygon(c, color, pts) {
    c.fillStyle = color;
    c.beginPath();
    pts.forEach(([x,y],i) => i ? c.lineTo(Math.round(x),Math.round(y)) : c.moveTo(Math.round(x),Math.round(y)));
    c.closePath();
    c.fill();
  }
  function disk(c, color, x, y, rx, ry) {
    c.fillStyle = color; c.beginPath(); c.ellipse(x,y,rx,ry,0,0,Math.PI*2); c.fill();
  }
  function sound(key){run?.audio.play(key);}
  function phaseOf(e){
    if(e.kind==='lvbu')return e.hp<=e.max*.30?3:e.hp<=e.max*.66?2:1;
    return e.boss&&e.hp<=e.max*.52?2:1;
  }
  function growth(p){
    return {level:p.level,xp:p.xp,xpNext:p.xpNext,skillPoints:p.skillPoints,techniqueLevel:p.techniqueLevel,vitalityLevel:p.vitalityLevel,maxHp:p.maxHp};
  }
  function emit(){
    const s=run;if(!s)return;
    const p=s.progress.profile,b=s.foes.find(e=>e.boss&&e.hp>0),pending=s.progress.pending;
    const activeTiers={troop:0,elite:0,lieutenant:0,boss:0};
    for(const e of s.foes)if(e.hp>0)activeTiers[e.tier]++;
    const lieutenant=s.foes.find(e=>e.tier==='lieutenant'&&e.hp>0);
    const cast=s.strike&&(s.strike.technique||s.strike.special)?s.strike:null;
    s.onState?.({hero:s.hero,difficulty:s.difficulty,story:s.story,activeTiers,lieutenantName:lieutenant?.name||'',bossPhase:b?phaseOf(b):0,bossAction:b?.attack?.label||moveNames[b?.attack?.type]||'',hp:s.hp,...growth(p),room:s.room,rooms:route.length,stageName:route[s.room-1],
      wave:s.wave,waves:s.waves,kills:s.kills,remaining:s.foes.filter(e=>e.hp>0).length,seconds:Math.floor(s.time),
      energy:Math.floor(s.energy),energyMax:window.Progression.energyMax,techniqueCost:p.techniqueCost,ultimateCost:p.ultimateCost,
      combo:s.combo,bestCombo:s.bestCombo,coins:p.coins,weapon:p.weapon,weaponLevel:p.weaponLevel,
      mount:p.mount,mountLevel:p.mountLevel,skill:p.skill,skillLevel:p.skillLevel,mode:s.mode,paused:s.paused,cleared:s.mode==='exit',
      armor:p.armor,armorLevel:p.armorLevel,armorPoints:p.armorPoints,armorMax:p.armorMax,
      ownedGear:p.ownedGear,armorDurability:p.armorDurability,
      bossName:b?bosses[s.room]:'',bossHp:b?Math.max(0,Math.ceil(b.hp)):0,bossMax:b?b.max:0,
      damageId:s.damageId,damageAmount:s.damageAmount,damageAngle:s.damageAngle,protectedCast:protectsZhao(s),
      currentAttack:s.currentAttack,attackStep:s.attackStep,
      castStep:cast?cast.i+1:0,castSteps:cast?cast.parts.length:0,castMove:cast?.parts[cast.i]?.name||'',
      actionKind:s.dodgeMotion?'dodge':s.strike?.special?'ultimate':s.strike?.technique?'technique':s.strike?'basic':'',
      techniqueReady:canCast(s)&&s.energy>=p.techniqueCost,ultimateReady:canCast(s)&&s.energy>=p.ultimateCost,
      dodgeReady:canManeuver(s)&&s.dodgeCooldown<=0,dodgeCooldown:s.dodgeCooldown,
      reward:s.mode==='reward'?pending:null,shop:s.mode==='shop'&&pending?{...pending,boss:bosses[pending.room]}:null,
      perk:s.perk,message:s.message,feedbackId:s.feedbackId});
  }
  function note(label,ttl=2.8){run.message=label;run.noteTime=ttl;run.feedbackId++;}
  function particles(x,y,color,n=8){
    for(let i=0;i<n;i++){const a=rnd(0,TAU),v=rnd(25,94),life=rnd(.17,.37);
      run.particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life,color});}
  }
  function caption(x,y,label,color,big=false){run.labels.push({x,y,label,color,big,life:.72});}
  function effect(type,x,y,angle,reach,color,life=.32){
    run.fx.push({type,x,y,angle,reach,color,life,max:life});
  }
  function finish(won){
    const s=run;if(!s||s.ended)return;
    s.ended=true;s.mode='ended';resetInput();sound(won?'win':'loss');emit();
    const p=s.progress.profile;
    s.onFinish?.({won,hero:s.hero,difficulty:s.difficulty,room:s.room,rooms:route.length,kills:s.kills,seconds:Math.floor(s.time),hp:s.hp,...growth(p),coins:p.coins,
      bestCombo:s.bestCombo,weapon:p.weapon,mount:p.mount,weaponLevel:p.weaponLevel,mountLevel:p.mountLevel,
      skill:p.skill,technique:techniques[s.hero].name,skillLevel:p.skillLevel,
      armor:p.armor,armorLevel:p.armorLevel,armorPoints:p.armorPoints,armorMax:p.armorMax});
  }
  function protectsZhao(s){return s.hero==='zhaoyun'&&Boolean(s.strike?.special||s.strike?.technique);}
  function canManeuver(s){return s&&!s.ended&&!s.paused&&s.mode==='fight'&&!s.dodgeMotion&&!s.strike?.special&&!s.strike?.technique;}
  function canCast(s){return canManeuver(s)&&s.foes.some(e=>e.hp>0);}
  function impact(body,angle,kind,heavy=false){
    const life=heavy?.27:.22;
    const chest=body===run?(run.progress.profile.mountLevel?30:24):body.boss?26:body.tier==='troop'?15:19;
    run.contacts.push({x:body.x-Math.cos(angle)*4,y:body.y-chest-Math.sin(angle)*3,angle,kind,heavy,life,max:life});
  }
  function hurt(amount=1,angle=run.direction+Math.PI){
    const s=run;if(s.ended||s.mode!=='fight')return;
    if(s.castGuard||protectsZhao(s)||(s.dodgeMotion&&s.dodgeMotion.left>dodgeTime-dodgeGuard+1e-8)){
      if(s.time>=s.evadeAt){impact(s,angle,'evade');sound('evade');s.evadeAt=s.time+.24;}
      return;
    }
    if(s.invul>0)return;
    const absorbed=s.progress.absorbDamage(amount);
    if(absorbed){
      amount-=absorbed;impact(s,angle,'guard');sound('guard-block');
      caption(s.x,s.y-(amount?49:36),'护甲 −'+absorbed,'#a6d8dd',true);
      if(!amount){s.invul=s.rules.guardTime;emit();return true;}
    }
    s.hp=Math.max(0,s.hp-amount);s.invul=s.rules.guardTime;s.combo=0;
    s.damageId++;s.damageAngle=angle;s.damageAmount=amount;s.hurtPose=.24;s.hurtAt=s.time;
    const heavy=amount>=8,force=heavy?153:107;s.knockX=Math.cos(angle)*force;s.knockY=Math.sin(angle)*force;
    s.shake=Math.max(s.shake,heavy?3.9:2.85);s.hitstop=Math.max(s.hitstop,.052);
    impact(s,angle,'hurt',heavy);sound('hurt');
    particles(s.x,s.y-12,'#ff907a',12);caption(s.x,s.y-39,'−'+amount,'#ff9c8b',true);
    if(!s.hp)finish(false);else emit();
    return true;
  }
  function inFootprint(b,x,y,rad){
    return x+rad>b.x&&x-rad<b.x+b.w&&y+rad>b.y&&y-rad<b.y+b.h;
  }
  function blocked(x,y,rad=8){
    return run.arena.obstacles.some(b=>inFootprint(b,x,y,rad))
      || Boolean(run.arena.devices?.obstacles.some(b=>inFootprint(b,x,y,rad)))
      || Boolean(run.arena.breakables?.some(p=>p.hp>0&&(p.bounds?inFootprint(p.bounds,x,y,rad):(x-p.x)**2+(y-p.y)**2<(p.r+rad)**2)));
  }
  function walk(body,dx,dy){
    if(!dx&&!dy)return;
    const s=run,inGate=body===s&&s.mode==='exit'&&Math.abs(body.y-gateY)<25;
    const rad=body===s?8:body.boss?10:7;
    const x=clamp(body.x+dx,area.left,inGate?W-6:area.right);
    if(!blocked(x,body.y,rad)&&(Math.abs(x-body.x)<=rad||lineClear(body.x,body.y,x,body.y,rad)))body.x=x;
    const y=clamp(body.y+dy,area.top,area.bottom);
    if(!blocked(body.x,y,rad)&&(Math.abs(y-body.y)<=rad||lineClear(body.x,body.y,body.x,y,rad)))body.y=y;
  }
  function freeAt(x,y,rad=10){
    x=clamp(x,area.left+rad,area.right-rad);y=clamp(y,area.top+rad,area.bottom-rad);
    if(!blocked(x,y,rad))return {x,y};
    for(let r=12;r<=200;r+=12)for(let i=0;i<12;i++){
      const nx=clamp(x+Math.cos(i*TAU/12)*r,area.left+rad,area.right-rad);
      const ny=clamp(y+Math.sin(i*TAU/12)*r,area.top+rad,area.bottom-rad);
      if(!blocked(nx,ny,rad))return {x:nx,y:ny};
    }
    return {x:53,y:gateY};
  }
  function lineClear(x,y,tx,ty,radius=0,ignore=null){
    const dx=tx-x,dy=ty-y,len2=dx*dx+dy*dy;
    function crosses(b){
      const x0=b.x-radius,x1=b.x+b.w+radius,y0=b.y-radius,y1=b.y+b.h+radius;
      if(Math.max(x,tx)<x0||Math.min(x,tx)>x1||Math.max(y,ty)<y0||Math.min(y,ty)>y1)return false;
      const ax=dx?(x0-x)/dx:-Infinity,bx=dx?(x1-x)/dx:Infinity;
      const ay=dy?(y0-y)/dy:-Infinity,by=dy?(y1-y)/dy:Infinity;
      return Math.max(0,Math.min(ax,bx),Math.min(ay,by))<=Math.min(1,Math.max(ax,bx),Math.max(ay,by));
    }
    return !run.arena.obstacles.some(crosses)&&!run.arena.devices?.obstacles.some(b=>b!==ignore?.baseBounds&&crosses(b))&&!run.arena.breakables?.some(p=>{
      if(!p.hp||p===ignore)return false;
      if(p.bounds)return crosses(p.bounds);
      const t=len2?clamp(((p.x-x)*dx+(p.y-y)*dy)/len2,0,1):0;
      return (x+t*dx-p.x)**2+(y+t*dy-p.y)**2<(p.r+radius)**2;
    });
  }
  function laneLength(e,angle,range){
    const nx=Math.cos(angle),ny=Math.sin(angle);
    let open=0;
    for(let d=4;d<=range;d+=4){const x=e.x+nx*d,y=e.y+ny*d;
      if(x<area.left||x>area.right||y<area.top||y>area.bottom||blocked(x,y,9))break;
      open=d;
    }
    return open;
  }
  function spawn(kind,px,py){
    const s=run,boss=Object.values(bossKinds).includes(kind);
    const spec=boss?{tier:'boss',name:bosses[s.room],hp:({3:108,6:180,9:320})[s.room],growth:0,speed:({3:34,6:42,9:53})[s.room],r:14}:soldierTypes[kind];
    const max=Math.ceil((spec.hp+spec.growth*s.room)*s.rules.hp);
    const pos=freeAt(px,py,spec.r);
    return {...pos,kind,boss,tier:spec.tier,name:spec.name,r:spec.r,hp:max,max,speed:(spec.speed+(boss?0:s.room*.6))*s.rules.speed,
      phase:rnd(0,TAU),side:Math.random()<.5?-1:1,cadence:rnd(.9,1.12),cd:rnd(.6,1.2),stun:.38,
      flash:0,recoilAngle:0,attack:null,pattern:kind==='foot'?Math.floor(rnd(0,3)):0,dx:0,dy:0,face:-1,rally:0,moving:false};
  }
  function spawnWave(){
    const s=run;s.wave++;s.waveDelay=0;
    const bossWave=Boolean(bosses[s.room]);
    const count=bossWave?1:Math.max(3,(s.room===1?6:4+s.room+(s.wave===s.waves?1:0))+s.rules.count);
    let archers=0,guards=0;
    for(let i=0;i<count;i++){
      let kind='foot';
      if(bossWave)kind=bossKinds[s.room];
      else if(s.room%3!==1&&s.wave===s.waves&&i===0)kind='captain';
      else if(s.room>=4&&s.wave===1&&i===1)kind='rider';
      else if(archers<(s.room<4?1:2)&&(i+s.wave)%4===0){kind='archer';archers++;}
      else if(guards<2&&s.room>1&&(i+s.room)%4===0){kind='guard';guards++;}
      let pos={x:rnd(90,508),y:rnd(90,273)};
      for(let j=0;j<20&&(length(pos.x-s.x,pos.y-s.y)<115||s.foes.some(e=>length(pos.x-e.x,pos.y-e.y)<22));j++)
        pos={x:rnd(75,518),y:rnd(90,276)};
      s.foes.push(spawn(kind,pos.x,pos.y));
    }
    if(bossWave){
      s.announce={name:bosses[s.room],title:({3:'西凉猛将',6:'并州骁骑',9:'飞将无双'})[s.room],life:1.7};
      s.strike=null;s.story={boss:bosses[s.room],bossId:bossKinds[s.room],room:s.room,phase:1};
      s.mode='story';resetInput();s.audio.setStage(s.room,true);sound('boss-warn');
    }
    note(bossWave?'敌将 '+bosses[s.room]+' 出阵':('第 '+s.wave+' 波守军'),2.1);emit();
  }
  function continueStory(){
    const s=run;if(!s||s.mode!=='story'||s.ended)return false;
    s.story=null;s.mode='fight';s.last=0;s.invul=Math.max(s.invul,.85);resetInput();
    if(document.hidden)pause(true);else emit();
    return true;
  }
  function enterRoom(index){
    const s=run;
    s.room=index;s.wave=0;s.waves=bosses[index]||index===1?1:index>=7?3:2;
    s.progress.beginChapter(index);
    s.arena=window.Battlefields.create(index,Math.floor(Math.random()*4294967295),W,H);
    Object.assign(s,freeAt(48,gateY));s.face=1;s.direction=0;s.invul=.8;s.mode='fight';s.chest=null;s.bossDrop=null;
    s.foes=[];s.hostile=[];s.fx=[];s.contacts=[];s.labels=[];s.particles=[];s.strike=null;s.combo=0;s.reload=.05;s.grid=null;
    s.hurtPose=0;s.hurtAt=-Infinity;s.knockX=0;s.knockY=0;s.castGuard=false;s.evadeAt=0;
    s.dodgeMotion=null;s.dodgeCooldown=0;s.strideX=0;s.strideY=0;s.motionLoad=0;
    s.attackStep=0;s.currentAttack='';s.attackQueued=false;
    s.heal=null;s.supply=null;s.supplyDropped=false;s.story=null;s.healDropped=false;s.arenaTime=0;s.announce=null;
    if(!bosses[index])s.audio.setStage(index,false);
    spawnWave();
  }
  function start({hero='guanyu',difficulty='veteran',canvas,onState,onFinish,sound:enabled=true}){
    if(!canvas?.getContext)throw new TypeError('缺少战场画布');
    destroy();if(!Object.prototype.hasOwnProperty.call(styles,hero))hero='guanyu';
    if(!Object.prototype.hasOwnProperty.call(difficulties,difficulty))difficulty='veteran';
    canvas.width=W;canvas.height=H;canvas.style.imageRendering='pixelated';
    const healthLayer=canvas.parentElement?.querySelector('.enemy-health-layer'),bossHUD=canvas.parentElement?.querySelector('#boss-hud');
    const config=styles[hero],progress=window.Progression.create(hero);
    run={hero,config,difficulty,rules:difficulties[difficulty],audio:window.BattleAudio.create({enabled}),progress,canvas,c:canvas.getContext('2d'),healthLayer,bossHUD,onState,onFinish,sound:enabled,
      hp:progress.profile.maxHp,energy:0,combo:0,bestCombo:0,streak:0,kills:0,time:0,shake:0,hitstop:0,swings:0,sinceHeal:0,damageId:0,damageAmount:0,damageAngle:0,
      move:[0,0],message:'',noteTime:0,perk:'',feedbackId:0,nextEmit:0,step:0,last:0,paused:false,ended:false};
    run.audio.unlock();enterRoom(1);
    window.addEventListener('keydown',keyDown);window.addEventListener('keyup',keyUp);
    window.addEventListener('blur',blur);document.addEventListener('visibilitychange',visibility);
    canvas.addEventListener('pointerdown',canvasAttack);
    frame=requestAnimationFrame(tick);
  }
  function resetInput(){keys.clear();if(run){run.move=[0,0];run.attackQueued=false;run.strideX=0;run.strideY=0;}}
  function destroy(){
    cancelAnimationFrame(frame);if(!run)return;run.audio.destroy();
    run.canvas.removeEventListener('pointerdown',canvasAttack);
    window.removeEventListener('keydown',keyDown);window.removeEventListener('keyup',keyUp);window.removeEventListener('blur',blur);
    document.removeEventListener('visibilitychange',visibility);resetInput();run=null;
  }
  function visibility(){
    if(!run||run.ended)return;
    if(document.hidden){run.audio.pause(true);blur();}
    else run.audio.pause(run.paused);
  }
  function blur(){if(run&&!run.ended)pause(true);}
  function canvasAttack(e){if(e.button===0&&e.pointerType!=='touch')attack();}
  function keyDown(e){
    if(!run||run.ended||e.altKey||e.ctrlKey||e.metaKey||!boundKeys.has(e.code))return;
    if(e.target?.matches?.('input, textarea, select'))return;
    if(e.code==='Space'&&e.target?.closest?.('button,a[href],[role="button"],[contenteditable="true"]'))return;
    if(e.code==='KeyP'||e.code==='Escape'){e.preventDefault();if(!e.repeat)pause(!run.paused);return;}
    if(locked(run))return;
    e.preventDefault();
    if(keys.has(e.code)||e.repeat)return;
    keys.add(e.code);
    if(e.code==='Space')attack();
    if(e.code==='KeyQ')technique();
    if(e.code==='KeyR')skill();
    if(e.code==='ShiftLeft'||e.code==='ShiftRight')dodge();
  }
  function keyUp(e){keys.delete(e.code);}
  function pause(value=true){if(!run||run.ended||['shop','reward','story'].includes(run.mode))return;run.paused=Boolean(value);run.audio.pause(run.paused);resetInput();run.last=0;emit();}

  function nearest(visible=false,maxDistance=Infinity){
    const s=run;let near=null,best=maxDistance;
    for(const e of s.foes){
      if(e.hp<=0)continue;const d=length(e.x-s.x,e.y-s.y);
      if(d<=best&&(!visible||lineClear(s.x,s.y,e.x,e.y))){near=e;best=d;}
    }
    return {enemy:near,d:best};
  }
  function angleToEnemy(e){return Math.atan2(e.y-run.y,e.x-run.x);}
  function startBasic(s){
    const rotation=rotations[s.hero][s.progress.profile.weaponLevel-1];
    const form=rotation[s.attackStep%rotation.length];
    let target=null;
    for(const group of [s.foes,s.arena.devices?.targets||[],s.arena.breakables||[]]){
      let clearance=form.reach+(form.dash||0);
      for(const body of group){
        if(body.hp<=0)continue;
        const b=body.bounds,point=b?{x:clamp(s.x,b.x,b.x+b.w),y:clamp(s.y,b.y,b.y+b.h),r:0}:body;
        const gap=length(point.x-s.x,point.y-s.y)-point.r;
        if(gap<=clearance&&lineClear(s.x,s.y,point.x,point.y,0,body)){
          target=point;clearance=gap;
        }
      }
      if(target)break;
    }
    beginStrike(target?angleToEnemy(target):s.direction,false);
    emit();
  }
  function attack(){
    const s=run;
    if(!s||s.ended||s.paused||!['fight','exit','chest'].includes(s.mode)||s.dodgeMotion||s.strike||s.attackQueued)return false;
    // A single late tap during recovery can carry into precisely one next stroke.
    if(s.reload>.16)return false;
    if(s.reload>0)s.attackQueued=true;
    else startBasic(s);
    return true;
  }
  function attackParts(s,special){
    const profile=s.progress.profile;
    if(!special)return rotations[s.hero][profile.weaponLevel-1];
    const lv=profile.skillLevel,wide=lv>=3;
    let parts;
    if(s.hero==='guanyu')parts=[
      {name:'勾月揽兵',type:'arc',reach:wide?84:65,sweep:2.9,reverse:true,gather:wide?195:145,duration:.24,weight:.62},
      {name:'回身盘龙',type:'arc',reach:wide?104:78,sweep:TAU+.12,duration:.34,weight:1},
      {name:'当头劈',type:'smash',rank:2,reach:95,branches:wide?3:1,duration:.32,weight:1.23},
      {name:'逆鳞掠阵',type:'arc',rank:4,reach:109,sweep:4.42,reverse:true,duration:.32,weight:1.30}
    ];
    else if(s.hero==='zhaoyun')parts=[
      {name:'白马突',type:'thrust',reach:68,dash:66,duration:.24,weight:.91},
      {name:'燕返挑枪',type:'arc',rank:2,reach:58,sweep:3.74,reverse:true,turnBack:true,duration:.21,weight:.71},
      {name:'回马刺',type:'thrust',reach:74,dash:49,turnBack:true,wings:wide,duration:.27,weight:1.09},
      {name:'龙胆穿阵',type:'thrust',rank:4,reach:89,dash:72,width:10,duration:.30,weight:1.43}
    ];
    else parts=[
      {name:'锁喉横矛',type:'arc',rank:2,reach:62,sweep:3.30,gather:158,duration:.23,weight:.64},
      {name:'当阳直搠',type:'thrust',reach:79,width:9,duration:.25,weight:.75},
      {name:'裂地震',type:'smash',reach:105,branches:wide?3:1,mark:lv===4,duration:.40,weight:1.26},
      {name:'旧痕再震',type:'smash',rank:4,reach:112,branches:5,echoMark:true,duration:.39,weight:1.48}
    ];
    parts=parts.filter(part=>(part.rank||1)<=lv);
    const weights=parts.reduce((sum,part)=>sum+part.weight,0);
    const budget=[1,1.20,1.25,1.32][lv-1];
    return parts.map(part=>({...part,power:budget*part.weight/weights}));
  }
  function aimUltimateFollow(s,action,next){
    if(next.echoMark&&action.mark)return action.mark.angle;
    const x=s.move[0]+Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
    const y=s.move[1]+Number(keys.has('KeyS'))-Number(keys.has('KeyW'));
    if(length(x,y)>.18)return Math.atan2(y,x);
    if(next.turnBack&&length(action.launchX-s.x,action.launchY-s.y)>9)
      return Math.atan2(action.launchY-s.y,action.launchX-s.x);
    const target=nearest(true,next.reach+(next.dash||0)+15).enemy;
    return target?angleToEnemy(target):action.angle;
  }
  function beginStrike(angle,special,technique=false){
    const s=run;
    s.direction=angle;if(Math.abs(Math.cos(angle))>.12)s.face=Math.cos(angle)>0?1:-1;
    let parts=technique?techniqueParts(s.hero,s.progress.profile.techniqueLevel):attackParts(s,special);
    if(!special&&!technique){
      const index=s.attackStep%parts.length;
      s.currentAttack=parts[index].name;s.attackStep=index+1;parts=[parts[index]];
    }
    s.attackQueued=false;s.swings++;s.strike={angle,special,technique,parts,i:0,elapsed:0,hits:new Set(),started:false,impact:false};
    s.strike.weaponLevel=s.progress.profile.weaponLevel;
    if(!special&&!technique)s.strike.basicDamage=partDamage(s,parts[0],false);
    if(special)Object.assign(s.strike,{launchX:s.x,launchY:s.y});
    s.reload=0;
  }
  function partDamage(s,part,special){
    const p=s.progress.profile;
    if(part.baseDamage)return part.baseDamage*p.techniqueMultiplier;
    const base=special?({guanyu:18,zhaoyun:23,zhangfei:22})[s.hero]*p.skillMultiplier:s.config.damage*p.damageMultiplier;
    return base*part.power;
  }
  function stats(hero,weaponLevel=1,skillLevel=1,mountLevel=0,techniqueLevel=1){
    if(!Object.prototype.hasOwnProperty.call(styles,hero))hero='guanyu';
    const rank=(value,min,max)=>clamp(Math.trunc(Number(value))||min,min,max);
    weaponLevel=rank(weaponLevel,1,4);skillLevel=rank(skillLevel,1,4);mountLevel=rank(mountLevel,0,3);techniqueLevel=rank(techniqueLevel,1,3);
    const tracks=window.Progression.catalog(hero);
    const technique=techniqueParts(hero,techniqueLevel);
    const profile={weaponLevel,skillLevel,techniqueMultiplier:tracks.techniques[techniqueLevel-1].multiplier,damageMultiplier:tracks.weapons[weaponLevel-1].multiplier,skillMultiplier:tracks.skills[skillLevel-1].multiplier};
    const state={hero,config:styles[hero],progress:{profile}};
    const normal=attackParts(state,false),special=attackParts(state,true);
    const total=(parts,isSkill)=>parts.reduce((sum,part)=>sum+Math.round(partDamage(state,part,isSkill)*10),0)/10;
    const cycle=normal.reduce((sum,part)=>sum+part.duration+part.recovery,0);
    return {attackNames:normal.map(part=>part.name),attackTotal:total(normal,false),attackCycle:Math.round(cycle*1000)/1000,skillTotal:total(special,true),skillMoves:special.map(part=>part.name),
      techniqueName:techniques[hero].name,techniqueMoves:technique.map(p=>p.name),techniqueDetail:technique[technique.length-1].detail,techniqueReach:Math.max(...technique.map(p=>p.reach)),
      techniqueCost:tracks.techniques[techniqueLevel-1].energyCost,ultimateCost:tracks.skills[skillLevel-1].energyCost,
      techniqueTotal:total(technique,false),speed:Math.round(state.config.speed*tracks.mounts[mountLevel].multiplier*100)/100};
  }
  function skill(){
    const s=run;if(!canCast(s))return false;
    const cost=s.progress.profile.ultimateCost;
    if(s.energy<cost){note('绝技所需战意 · '+Math.floor(s.energy)+'/'+cost,1.2);emit();return false;}
    const target=nearest(s.hero==='zhaoyun').enemy||nearest().enemy;if(!target)return;
    s.energy-=cost;beginStrike(angleToEnemy(target),true);
    if(s.hero!=='zhaoyun')s.invul=Math.max(s.invul,s.hero==='zhangfei'?.57:.26);
    else {s.hurtPose=0;s.knockX=0;s.knockY=0;}
    note(s.progress.profile.skill||s.config.skill,1.5);sound('skill-'+s.hero);emit();return true;
  }
  function technique(){
    const s=run;if(!canCast(s)||s.energy<s.progress.profile.techniqueCost)return false;
    const target=nearest(true).enemy||nearest().enemy;
    s.energy-=s.progress.profile.techniqueCost;beginStrike(angleToEnemy(target),false,true);
    if(s.hero==='zhaoyun'){s.hurtPose=0;s.knockX=0;s.knockY=0;}
    note(techniques[s.hero].name,1.2);emit();return true;
  }
  function dodge(){
    const s=run;if(!canManeuver(s)||s.dodgeCooldown>0)return false;
    const x=s.move[0]+Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
    const y=s.move[1]+Number(keys.has('KeyS'))-Number(keys.has('KeyW'));
    const angle=length(x,y)>.10?Math.atan2(y,x):(s.moving?s.moveAngle:s.direction);
    s.dodgeMotion={angle,left:dodgeTime};s.dodgeCooldown=dodgeRecovery;
    s.strike=null;s.attackQueued=false;s.reload=dodgeTime+.07;s.hurtPose=0;s.knockX=0;s.knockY=0;
    effect('stepDust',s.x,s.y,angle,20,'#dfc7a0',.27);sound('evade');emit();return true;
  }
  function playerHit(e,action,dmg){
    const s=run;if(e.hp<=0||action.hits.has(e))return;action.hits.add(e);
    // A braced shield absorbs frontal weapon strikes. Skills and the exposed recovery beat bypass it.
    const facingPlayer=e.face*(s.x-e.x)>0;
    const isSkill=action.special||action.technique;
    const shield=e.kind==='guard'&&!isSkill&&facingPlayer&&(!e.attack||e.attack.stage==='warn');
    const heavy=s.hero==='zhangfei'&&action.parts[action.i].type==='smash';
    const punish=e.attack?.stage==='recover'?Math.max(e.attack.punish||1,heavy&&e.tier!=='troop'?1.28:1):1;
    const actual=Math.round(dmg*(shield?.66:punish)*10)/10;
    const origin=action.parts[action.i].echoMark&&action.mark?action.mark:s;
    e.hp-=actual;e.flash=.18;e.recoilAngle=Math.atan2(e.y-origin.y,e.x-origin.x);
    if(punish>1)caption(e.x,e.y-36,'破势','#f7be83');
    if(shield&&s.time>(e.shieldLabel||0)){caption(e.x,e.y-28,'格挡','#abd6e6');e.shieldLabel=s.time+.9;}
    updateBossPhase(s,e);
    if(e.tier==='troop'||(isSkill||heavy&&!shield)&&!e.boss){
      const part=action.parts[action.i],ang=e.recoilAngle;
      const force=part.gather?-part.gather:part.push??(action.special?78:heavy||part.form==='bash'?69:34);
      e.dx+=Math.cos(ang)*force;e.dy+=Math.sin(ang)*force;
      e.stun=Math.max(e.stun,action.technique&&action.parts[action.i].stun|| (heavy?.24:action.special?.22:.085));
      const interruptable=e.tier==='troop'||(action.technique&&s.hero==='zhangfei');
      if((heavy||action.special)&&interruptable&&e.attack?.stage==='warn'){e.attack=null;e.cd=.36;sound('stagger');}
    }
    s.combo++;s.streak=2.1;s.bestCombo=Math.max(s.bestCombo,s.combo);
    if(!isSkill){
      const bonus=Math.min(2,Math.floor(s.combo/7)),hitIndex=action.hits.size;
      const gain=(s.config.energy+bonus)*(hitIndex===1?1:hitIndex<=3?.36:.12)*(action.i===0?1:.42);
      s.energy=Math.min(window.Progression.energyMax,s.energy+gain);
    }
    const part=action.parts[action.i].type,hitKind=shield?'guard':part==='arc'?'cut':part;
    impact(e,e.recoilAngle,hitKind,heavy||action.special);
    s.hitstop=Math.max(s.hitstop,heavy||action.special?.045:.027);s.shake=Math.max(s.shake,heavy||action.special?2.2:1.15);
    caption(e.x+rnd(-5,5),e.y-27,String(Math.round(actual)),action.special?'#ffe69c':'#fff0cf',action.special);
    particles(e.x,e.y-10,s.config.color,action.special?9:5);
    sound(shield?'guard-block':action.parts[action.i].form==='bash'?'hit-smash':part==='arc'?'hit-slash':'hit-'+part);
    if(e.hp<=0)defeatEnemy(s,e);
  }
  function updateBossPhase(s,e){
    if(!e.boss||e.hp<=0||phaseOf(e)<=(e.duelPhase||1))return;
    e.duelPhase=phaseOf(e);e.pattern=0;
    const change=e.duelPhase===3?'三阶段 · 无双':({3:'二阶段 · 震关连刀',6:'二阶段 · 飞骑夹击',9:'二阶段 · 八门戟阵'})[s.room];
    note(e.name+' · '+change);caption(e.x,e.y-54,change,'#ffab7c',true);
    effect('ring',e.x,e.y,0,34,'#ff8666',.5);
  }
  function defeatEnemy(s,e){
    s.kills++;
    s.progress.setHealth(s.hp);
    const levelUp=s.progress.gainXP(e.tier);
    if(levelUp.levels){
      s.hp=Math.min(s.progress.profile.maxHp,s.hp+levelUp.heal);
      caption(s.x,s.y-42,'升至 '+s.progress.profile.level+' 级 · 技能点 +'+levelUp.levels,'#ffe5a1',true);
      sound('reward');
    }
    const coin=({troop:Math.random()<.31?1:0,elite:1+Math.floor(Math.random()*2),lieutenant:3+Math.floor(Math.random()*3),boss:6+Math.floor(Math.random()*5)})[e.tier];
    if(e.tier!=='troop')caption(e.x,e.y-38,e.name+' · +'+coin+'钱','#f7ce84');
    if(e.tier==='lieutenant'&&!s.supplyDropped){
      s.supply=freeAt(e.x,e.y,6);s.supplyDropped=true;note('牙门校尉已破 · 拾取军需，满体力可折现',3);
    }
    s.progress.grantCoins(coin);particles(e.x,e.y-8,'#d4ad69',10);sound('down');
    if(e.boss){
      s.bossDrop={x:e.x,y:e.y};
      s.audio.setStage(s.room,false);
      note('敌将已破 · 走近宝匣领取战利品');
    }
    else if(!s.healDropped&&s.hp<s.progress.profile.maxHp){
      s.sinceHeal++;const low=s.hp<=s.progress.profile.maxHp*.5;
      const chance=low?.14:.035;
      if(Math.random()<chance*(s.difficulty==='recruit'?1.35:s.difficulty==='legend'?.75:1)||(low&&s.sinceHeal>=10)){
        s.heal=freeAt(e.x,e.y,6);s.healDropped=true;s.sinceHeal=0;
      }
    }
  }
  function withinLine(dx,dy,angle,reach,width,r,offset=0){
    const along=dx*Math.cos(angle)+dy*Math.sin(angle), across=-dx*Math.sin(angle)+dy*Math.cos(angle)-offset;
    return along>=-r&&along<=reach+r&&Math.abs(across)<width+r;
  }
  function bladeBeat(part,t){
    return part.form?clamp((t-part.ready)/(part.follow-part.ready),0,1):t;
  }
  function segmentAngle(a,p){
    const part=a.parts[a.i],beat=bladeBeat(part,p);
    const facing=part.form&&Math.cos(a.angle)<0?-1:1;
    return a.angle+facing*(part.reverse?-1:1)*part.sweep*(beat-.5);
  }
  function tipLength(part,p){return 14+(part.reach-14)*Math.sin(Math.PI*p);}
  function crackAngles(a,branches){return Array.from({length:branches},(_,j)=>a+(j-(branches-1)/2)*.32);}
  function propHitZones(item){
    if(item.hitZones)return item.hitZones;
    const b=item.bounds,wide=b.w>=b.h,major=Math.max(b.w,b.h),minor=Math.min(b.w,b.h);
    const count=Math.max(1,Math.ceil(major/minor));
    item.hitZones=Array.from({length:count},(_,i)=>{
      const along=minor*.5+(major-minor)*i/Math.max(1,count-1);
      return {x:b.x+(wide?along:minor*.5),y:b.y+(wide?minor*.5:along),r:minor*.5};
    });
    return item.hitZones;
  }
  function breakContainer(s,item){
    item.hp=0;item.brokenAt=s.arenaTime;s.grid=null;
    sound(item.type==='jar'?'break-clay':['grain','coil'].includes(item.type)?'break-sack':'break-wood');
    particles(item.x,item.y-8,item.type==='jar'?'#ca8a68':'#bd9765',6);
    s.shake=Math.max(s.shake,.65);
  }
  function advanceStrike(dt){
    const s=run,a=s.strike;if(!a)return;
    const part=a.parts[a.i],prev=Math.min(1,a.elapsed/part.duration);
    a.elapsed+=dt;const t=clamp(a.elapsed/part.duration,0,1);
    const beat=bladeBeat(part,t),previousBeat=bladeBeat(part,prev);
    const live=!part.form||t>=part.ready&&prev<part.follow;
    if(!a.started&&live){a.started=true;sound(part.form==='bash'?'smash':({arc:'slash',thrust:'thrust',smash:'smash'})[part.type]);}
    const angle=a.angle+(part.type==='thrust'&&part.reverse?Math.PI:0);
    if(part.type==='thrust'&&Math.abs(Math.cos(angle))>.12)s.face=Math.cos(angle)>0?1:-1;
    const damage=a.basicDamage??partDamage(s,part,a.special);
    const originX=s.x,originY=s.y;
    if(part.retreat&&t>part.follow){
      const retreat=part.retreat*(t-Math.max(prev,part.follow))/(1-part.follow);
      walk(s,-Math.cos(angle)*retreat,-Math.sin(angle)*retreat);
    }
    if(part.type==='thrust'&&part.dash){
      const advance=part.dash*(Math.min(beat*1.66,1)-Math.min(previousBeat*1.66,1));
      if(advance>0){
        if(a.special&&(prev===0||Math.floor(t*8)>Math.floor(prev*8)))effect('echo',s.x,s.y,angle,0,s.config.color,.13);
        walk(s,Math.cos(angle)*advance,Math.sin(angle)*advance);
      }
    }
    const swingStart=part.type==='arc'?segmentAngle(a,prev):0,swingEnd=part.type==='arc'?segmentAngle(a,t):0;
    // The delayed fissure stays fixed even if Zhang Fei leaves its origin.
    const center=part.echoMark&&a.mark?a.mark:s;
    // The actual blade path can bat an arrow away. Arrows behind the general still land.
    if(s.hero==='guanyu'&&part.type==='arc'&&live){
      for(const shot of s.hostile){
        const dx=shot.x-s.x,dy=shot.y-s.y,mid=(swingStart+swingEnd)/2;
        const distance=length(dx,dy);
        const inside=a.technique?Math.abs(angleDiff(Math.atan2(dy,dx),a.angle))<=part.sweep/2:
          Math.abs(angleDiff(Math.atan2(dy,dx),mid))<Math.abs(swingEnd-swingStart)/2+.19;
        if(shot.life>0&&distance>(a.technique?0:12)&&distance<part.reach+3&&inside&&lineClear(s.x,s.y,shot.x,shot.y)){
          shot.life=0;particles(shot.x,shot.y-7,'#e3e7b2',4);sound(a.technique?'guard-block':'hit');
        }
      }
    }
    const slam=part.type==='smash'&&!a.impact&&t>=(part.form?part.ready+(part.follow-part.ready)*.63:.54);
    if(slam){
      a.impact=true;s.shake=Math.max(s.shake,a.special?3:1.45);
      if(a.special){
        if(part.mark)a.mark={x:s.x,y:s.y,angle};
        effect(s.hero==='guanyu'?'dragonfall':'roar',center.x,center.y,angle,part.reach,s.config.color,.42);
        Object.assign(s.fx[s.fx.length-1],{level:s.progress.profile.skillLevel,partIndex:a.i,branches:part.branches});
      }
      if(part.halfAngle){
        effect('shout',s.x,s.y-10,angle,part.reach,'#eac39f',.32);
        Object.assign(s.fx[s.fx.length-1],{halfAngle:part.halfAngle,level:s.progress.profile.techniqueLevel});
      }
      else if(!a.special)for(const theta of crackAngles(angle,part.branches)){
        if(a.technique&&part.form==='chop')effect('bladeDrop',s.x,s.y,theta,part.reach,s.config.color,.24);
        else if(!a.special&&part.form==='chop'&&part.branches===1)effect('enemyCut',s.x,s.y,theta,part.reach,'#d7c397',.17);
        else effect('crack',s.x,s.y,theta,part.reach,s.config.color,a.special?.45:.31);
      }
      particles(center.x+Math.cos(angle)*part.reach*.65,center.y+Math.sin(angle)*part.reach*.65,'#c8a17a',11);
    }
    function touches(e,body){
      if(!lineClear(center.x,center.y,e.x,e.y,0,body))return false;
      const dx=e.x-center.x,dy=e.y-center.y,dist=length(dx,dy);
      let hit=false;
      if(part.type==='arc'&&live&&dist<=part.reach+e.r){
        // The swept wedge between successive weapon positions prevents missed hits at low frame rates.
        const mid=(swingStart+swingEnd)*.5,half=Math.abs(swingEnd-swingStart)*.5;
        hit=dist<16||Math.abs(angleDiff(Math.atan2(dy,dx),mid))<=half+Math.asin(Math.min(1,(e.r+6)/Math.max(1,dist)));
      }else if(part.type==='thrust'&&live&&(part.form||part.dash||t>=.12)&&previousBeat<.9){
        const peak=previousBeat<=.5&&beat>=.5?.5:beat<.5?beat:previousBeat;
        const reach=tipLength(part,peak);
        const travel=length(s.x-originX,s.y-originY);
        hit=withinLine(e.x-originX,e.y-originY,angle,reach+travel,part.width??(a.special?12:6.5),e.r);
        if(!hit&&part.wings)hit=[-17,17].some(offset=>withinLine(e.x-originX,e.y-originY,angle,reach+travel,5,e.r,offset));
      }else if(slam){
        hit=part.halfAngle?dist<=part.reach+e.r&&Math.abs(angleDiff(Math.atan2(dy,dx),angle))<part.halfAngle:
          crackAngles(angle,part.branches).some(theta=>withinLine(dx,dy,theta,part.reach,5+dist*.12,e.r));
      }
      return hit;
    }
    for(const body of s.foes.concat(s.arena.breakables||[])){
      if(a.hits.has(body)||body.hp<=0)continue;
      const b=body.bounds;
      // Long, low props can be struck along their full length.
      const hit=b?touches({x:clamp(center.x,b.x,b.x+b.w),y:clamp(center.y,b.y,b.y+b.h),r:0},body)
        ||propHitZones(body).some(p=>touches(p,body)):touches(body,body);
      if(hit){if(body.breakable)breakContainer(s,body);else playerHit(body,a,damage);}
    }
    if(s.mode==='fight')for(const target of s.arena.devices?.targets||[]){
      if(target.hp>0&&touches(target,target))s.arena.devices.strike(target);
    }
    if(t>=1){
      if(++a.i>=a.parts.length){s.strike=null;s.reload=a.special?.14:part.recovery;return;}
      a.elapsed=0;a.hits.clear();a.started=false;a.impact=false;
      if(a.special){
        a.angle=aimUltimateFollow(s,a,a.parts[a.i]);
        if(Math.abs(Math.cos(a.angle))>.12)s.face=Math.cos(a.angle)>0?1:-1;
      }else if(a.technique&&s.hero==='zhaoyun'){
        const next=a.parts[a.i],target=nearest(true,next.reach+(next.dash||0)+12).enemy;
        if(target){
          a.angle=angleToEnemy(target)-(next.type==='thrust'&&next.reverse?Math.PI:0);
          if(Math.abs(Math.cos(a.angle))>.12)s.face=Math.cos(a.angle)>0?1:-1;
        }
      }
    }
  }
  function reward(kind){
    const s=run;s.mode='reward';resetInput();s.strike=null;
    s.progress.offerings(kind,s.room,s.hp);sound(kind==='boss'?'chest':'clear');emit();
  }
  function choose(id){
    const s=run;if(!s||s.ended||s.paused||!['reward','shop'].includes(s.mode))return false;
    const shopping=s.mode==='shop',r=s.progress.choose(id,s.hp);
    if(!r?.ok){if(r?.reason){note(r.reason,1.8);emit();}return false;}
    s.hp=Math.min(s.progress.profile.maxHp,s.hp+(r.effect.heal||0));
    s.perk=r.offer.title;
    const change=r.effect.equipped!==undefined?r.offer.title+(r.effect.equipped?' · 已装备':' · 已收入行囊'):
      r.offer.type==='heal'?r.offer.title+' · 体力 +'+r.effect.heal:r.offer.after;
    note((shopping?'购得':'获得')+' · '+change,4);sound(shopping?'buy':'reward');
    caption(s.x,s.y-30,'+'+r.offer.title,'#ffe7a6',true);
    if(!shopping){
      if(s.room===9){finish(true);return true;}
      s.mode='exit';resetInput();
      if(bosses[s.room+1])note('出东门整备 · 下一战 '+bosses[s.room+1],6);
    }
    emit();return true;
  }
  function spendPoint(branch,expectedRank){
    const s=run;
    if(!s||s.ended||(!s.paused&&s.mode!=='shop'&&s.mode!=='reward')||s.mode==='story')return false;
    const stat={technique:'techniqueLevel',ultimate:'skillLevel',vitality:'vitalityLevel'}[branch];
    if(!stat||s.progress.profile[stat]!==expectedRank)return false;
    s.progress.setHealth(s.hp);
    const change=s.progress.spendPoint(branch,expectedRank+1);
    if(!change.ok)return false;
    s.hp=Math.min(s.progress.profile.maxHp,s.hp+change.heal);
    sound('reward');emit();return true;
  }
  function equip(type,rank){
    const s=run;
    if(!s||s.ended||s.mode==='story'||(!s.paused&&s.mode!=='shop'&&s.mode!=='reward'))return false;
    if(!s.progress.equip(type,rank).ok)return false;
    sound('reward');note('已装备 · '+s.progress.profile[type],1.6);emit();return true;
  }
  function closeShop(){
    const s=run;if(!s||s.ended||s.mode!=='shop'||!s.progress.closeShop())return false;
    resetInput();enterRoom(s.room+1);return true;
  }
  function leaveRoom(){
    const s=run,next=s.room+1;
    if(bosses[next]&&s.progress.offerings('shop',next,s.hp).length){
      s.mode='shop';resetInput();sound('chest');emit();return;
    }
    enterRoom(next);
  }
  function roomClear(){
    const s=run;s.hostile=[];s.strike=null;s.attackQueued=false;s.combo=0;
    if(bosses[s.room]){
      const drop=s.bossDrop||{x:W*.55,y:gateY};
      const sign=drop.x>W-100?-1:1;
      s.chest=freeAt(drop.x+sign*12,drop.y+8);
      if(length(s.x-s.chest.x,s.y-s.chest.y)<26)s.chest=freeAt(s.x+40*(s.x>W/2?-1:1),s.y);
      s.mode='chest';sound('clear');note(bosses[s.room]+' 已破 · 走近金色宝匣领取战利品',9);emit();
    }else reward('reward');
  }
  // A shared distance field routes the formation around crates and stonework.
  const cellSize=16, cols=34, rows=15;
  const cellX=i=>clamp(area.left+cellSize/2+(i%cols)*cellSize,area.left,area.right);
  const cellY=i=>clamp(area.top+cellSize/2+Math.floor(i/cols)*cellSize,area.top,area.bottom);
  const cellOf=(x,y)=>clamp(Math.floor((x-area.left)/cellSize),0,cols-1)+cols*clamp(Math.floor((y-area.top)/cellSize),0,rows-1);
  function rebuildGrid(){
    const s=run,devices=s.arena.devices,revision=devices?.revision||0;
    if(devices&&revision!==s.deviceRevision){
      // A falling fixture can catch the edge of a collision circle or push a
      // rider against another prop. Finish on a free side before routing.
      for(const body of [s,...s.foes]){
        const radius=body===s?8:body.boss?10:7;
        const b=devices.obstacles.find(b=>inFootprint(b,body.x,body.y,radius));
        if(!b||body.hp<=0)continue;
        const edges=[[body.x,b.y-radius-1],[body.x,b.y+b.h+radius+1],[b.x-radius-1,body.y],[b.x+b.w+radius+1,body.y]];
        edges.sort(([ax,ay],[bx,by])=>Math.hypot(ax-body.x,ay-body.y)-Math.hypot(bx-body.x,by-body.y));
        const side=edges.find(([x,y])=>x>=area.left&&x<=area.right&&y>=area.top&&y<=area.bottom&&!blocked(x,y,radius));
        Object.assign(body,side?{x:side[0],y:side[1]}:freeAt(body.x,body.y,radius));
      }
    }
    s.deviceRevision=revision;
    const cell=cellOf(s.x,s.y);if(s.grid?.cell===cell&&s.grid.revision===revision)return;
    const field=new Int16Array(cols*rows);field.fill(-1);field[cell]=0;const queue=[cell];
    for(let j=0;j<queue.length;j++){
      const i=queue[j];
      for(const n of [i-cols,i+cols,i-1,i+1]){
        if(n<0||n>=field.length||field[n]>=0||Math.abs(n%cols-i%cols)>1)continue;
        if(blocked(cellX(n),cellY(n),9))continue;
        field[n]=field[i]+1;queue.push(n);
      }
    }
    s.grid={cell,field,revision};
  }
  function enemyStep(e,dx,dy){
    const x=e.x,y=e.y;walk(e,dx,dy);
    const distance=length(e.x-x,e.y-y);
    if(distance>.008){
      e.moving=true;
      e.moveAngle=Math.atan2(e.y-y,e.x-x);
      const stride=e.kind==='zhangliao'||e.kind==='rider'?46:e.boss?35:e.kind==='guard'?24:27;
      e.gait=(e.gait??e.phase)+distance*TAU/stride*(Math.cos(e.moveAngle)*e.face<-.33?-1:1);
    }
    return distance;
  }
  function chase(e,dx,dy,dt,pace=1){
    const s=run,d=length(dx,dy)||1;let nx=dx/d,ny=dy/d;
    if(d>25){
      const scan=Math.min(d,56);
      for(let k=9;k<scan;k+=9){
        if(!blocked(e.x+nx*k,e.y+ny*k,9))continue;
        const cell=cellOf(e.x,e.y),field=s.grid.field;
        const choices=[cell-1,cell+1,cell-cols,cell+cols].filter(i=>i>=0&&i<field.length&&field[i]>=0&&Math.abs(i%cols-cell%cols)<=1&&lineClear(e.x,e.y,cellX(i),cellY(i),7));
        choices.sort((a,b)=>field[a]-field[b]);
        if(choices.length){const x=cellX(choices[0])-e.x,y=cellY(choices[0])-e.y,mag=length(x,y)||1;nx=x/mag;ny=y/mag;}
        break;
      }
    }
    // Shift weight onto the supporting foot before driving off the other one.
    const footfall=1-.15*Math.cos((e.gait??e.phase)*2);
    const desired=e.speed*pace*footfall,turn=1-Math.exp(-dt*(e.kind==='guard'?9:14));
    e.strideX=lerpMotion(e.strideX||0,nx*desired,turn);
    e.strideY=lerpMotion(e.strideY||0,ny*desired,turn);
    enemyStep(e,e.strideX*dt,e.strideY*dt);
  }
  function lerpMotion(from,to,fraction){return from+(to-from)*fraction;}
  function enemyDamage(e,type){
    const chapter=Math.ceil(run.room/3);
    const heavy=['charge','chop','quake','field'].includes(type);
    let damage;
    if(e.boss){
      if(type==='volley'||type==='bolt')damage=2;
      else damage=(heavy?[3,4,5]:[2,3,3])[chapter-1];
    }else if(e.tier==='troop'){
      damage=chapter===3&&type!=='arrow'?2:1;
    }else{
      damage=chapter===1?1:2;
      if(chapter===3&&(heavy||type==='cleave'))damage=3;
    }
    const scale=run.difficulty==='recruit'?.78:run.difficulty==='legend'?1.18:1;
    return Math.round((4*damage+(type==='arrow'?0:1))*scale);
  }
  function arrowShot(e,angle,range){
    const archer=e.kind==='archer',offset=Math.min(archer?15.5:9,Math.max(0,range-2));
    const nx=Math.cos(angle),ny=Math.sin(angle),pitch=archer?.16:.21;
    return {ox:nx*offset,oy:ny*offset,height:archer?23:27,bearing:Math.atan2(ny-pitch,nx),pitch,distance:Math.max(0,range-offset)};
  }
  function bolt(e,angle,speed=89){
    const archer=e.kind==='archer',range=e.attack?.aimRange??length(run.x-e.x,run.y-e.y);
    const shot=e.attack?.shot??arrowShot(e,angle,range);
    const x=e.x+shot.ox,y=e.y+shot.oy;
    if(!lineClear(e.x,e.y,x,y,1))return;
    // Send the arrow past the marked feet at torso height, then let a miss
    // fall into the ground. The warning and the shot use the same locked aim.
    const arrival=Math.max(.22,shot.distance/speed),rise=speed*shot.pitch;
    const gravity=2*(shot.height-15+rise*arrival)/(arrival*arrival);
    const flight=(rise+Math.sqrt(rise*rise+2*gravity*shot.height))/gravity;
    run.hostile.push({x,y,dx:Math.cos(angle)*speed,dy:Math.sin(angle)*speed,angle,age:0,damage:enemyDamage(e,archer?'arrow':'bolt'),
      height:shot.height,rise,gravity,flight,arrow:true,life:flight});
  }
  const attacks={
    cut:{reach:30,wind:.40,arc:1.03,active:.21,lunge:5},jab:{reach:39,wind:.49,arc:.48,active:.20,lunge:10},
    arrow:{reach:203,wind:.86,arc:0,active:.23},guardThrust:{reach:48,wind:.53,arc:.55,active:.23,lunge:8},
    charge:{reach:152,wind:.79,arc:0},rally:{reach:92,wind:.65,arc:Math.PI},cleave:{reach:69,wind:.77,arc:1.93},
    chop:{reach:98,wind:.73,arc:.48},quake:{reach:77,wind:.82,arc:Math.PI},volley:{reach:186,wind:.77,arc:.28},
    sweep:{reach:85,wind:.66,arc:2.06},field:{reach:185,wind:.86,arc:Math.PI}
  };
  function prepare(e,type,angle,overrides={}){
    const s=run,base=attacks[type],p={...base,...overrides};
    const reach=type==='charge'?laneLength(e,angle,p.reach):p.reach;
    const wind=Math.max(.31,p.wind*s.rules.wind*(e.rally>0?.86:1)*(e.kind==='foot'?e.cadence:1));
    e.attack={...p,type,angle,reach,blockedLane:type==='charge'&&reach<p.reach-8,wind,left:wind,stage:'warn',startX:e.x,startY:e.y};
    if(type==='arrow'||type==='volley'){
      e.attack.aimRange=length(s.x-e.x,s.y-e.y);
      if(type==='arrow')e.attack.shot=arrowShot(e,angle,e.attack.aimRange);
    }
    if(type==='field')Object.assign(e.attack,{x:s.x,y:s.y,inner:38,outer:phaseOf(e)===3?95:84,ring:'core'});
    e.strideX=0;e.strideY=0;
    e.face=Math.cos(angle)>=0?1:-1;
    if(e.boss||e.tier==='lieutenant'&&type==='rally')sound('boss-warn');
    else if(p.lunge&&length(e.x-s.x,e.y-s.y)<90)sound('enemy-ready');
  }
  function planEnemy(e,angle,d){
    const s=run,phase=e.boss?phaseOf(e):1;
    let type,opts={};
    switch(e.kind){
      case 'foot':type=e.pattern%3===1?'jab':'cut';break;
      case 'archer':type='arrow';break;
      case 'guard':type=e.pattern%2?'cut':'guardThrust';break;
      case 'rider':type='charge';opts={reach:85,wind:.77};break;
      case 'captain':type=e.pattern%3===0?'rally':'cleave';opts={reach:type==='rally'?108:55};break;
      case 'huaxiong':case 'zhangliao':case 'lvbu':{
        const planned=window.BossDuels.plan(e,phase,angle,d);
        type=planned.type;opts=planned.opts;angle=planned.angle;break;
      }
      default:type='cut';
    }
    const range=opts.reach??attacks[type].reach;
    if(d>range+(type==='charge'?17:type==='rally'?25:7))return false;
    if(type!=='charge'&&type!=='rally'&&!lineClear(e.x,e.y,s.x,s.y,type==='arrow'?2:0))return false;
    e.pattern++;prepare(e,type,angle,opts);return true;
  }
  function recover(e,duration){
    e.attack.stage='recover';e.attack.recovery=duration*run.rules.recover;e.attack.left=e.attack.recovery;
  }
  function finishDuel(e,toPlayer,d,wall=false){
    if(!e.attack.duel)return false;
    const next=window.BossDuels.finish(e,e.attack,phaseOf(e),toPlayer,d,wall);
    if(next.type)prepare(e,next.type,next.angle,next.opts);
    else{
      Object.assign(e.attack,{punish:next.punish,label:next.label});
      recover(e,next.recovery);
      if(next.punish>1)caption(e.x,e.y-35,next.label,'#ffe19b');
    }
    return true;
  }
  function soldierStrike(e,a,dt){
    const s=run,prev=1-(a.left+dt)/a.active,t=clamp(1-a.left/a.active,0,1);
    if(a.type==='arrow'){
      if(!a.fired&&t>=.24){a.fired=true;bolt(e,a.angle,(151+s.room*2)*s.rules.speed);sound('enemy-arrow');}
    }else{
      const stride=a.lunge*(clamp(t/.6,0,1)-clamp(prev/.6,0,1));
      enemyStep(e,Math.cos(a.angle)*stride,Math.sin(a.angle)*stride);
      const dx=s.x-e.x,dy=s.y-e.y,d=length(dx,dy);
      if(t>=.30&&prev<.78&&!a.connected&&d<=a.reach-a.lunge+6&&Math.abs(angleDiff(Math.atan2(dy,dx),a.angle))<=a.arc+.07&&lineClear(e.x,e.y,s.x,s.y)){
        a.connected=true;hurt(enemyDamage(e,a.type),a.angle);
      }
    }
    if(t>=1)recover(e,e.tier==='elite'?.63:e.kind==='archer'?.38:.40);
  }
  function executeEnemy(e,dt){
    const s=run,a=e.attack;a.left-=dt;
    const dx=s.x-e.x,dy=s.y-e.y,d=length(dx,dy),toPlayer=Math.atan2(dy,dx);
    if(a.type==='field'&&a.stage==='warn'&&a.left<=0){
      const dist=length(s.x-a.x,s.y-a.y),core=a.ring==='core';
      if(core?dist<=a.inner:dist>a.inner&&dist<=a.outer)
        hurt(enemyDamage(e,'field'),Math.atan2(s.y-a.y,s.x-a.x));
      effect('halberdImpact',a.x,a.y,a.angle,a.outer,'',.25);
      Object.assign(s.fx[s.fx.length-1],{ring:a.ring,inner:a.inner,outer:a.outer});
      s.shake=Math.max(s.shake,2.6);sound('enemy-smash');
      if(core){
        a.ring='rim';a.label='八门戟阵 · 入心';a.wind=.76*s.rules.wind;a.left=a.wind;
        sound('boss-warn');
      }else finishDuel(e,toPlayer,d);
      return;
    }
    if(a.stage==='warn'&&a.left<=0&&['cleave','chop','quake','sweep'].includes(a.type)){
      a.stage='commit';a.commit=a.type==='chop'||a.type==='quake'?.25:.20;a.left=a.commit;
      sound('enemy-smash');return;
    }
    if((a.stage==='warn'&&a.left<=0)||(a.stage==='commit'&&a.left<a.commit*.56&&!a.dealt)){
      if(a.active){
        a.stage='strike';a.left=a.active;
        if(a.type!=='arrow'&&d<=220)sound('enemy-swing');
        return;
      }
      if(d<=220&&a.type!=='rally'&&a.stage!=='commit')sound(a.type==='volley'?'enemy-arrow':'enemy-smash');
      if(a.type==='charge'){
        if(a.reach<12){if(!finishDuel(e,toPlayer,d,true)){recover(e,1.30);caption(e.x,e.y-30,'受阻','#e7ce94');}return;}
        a.stage='rush';a.left=.36;
        effect('trail',e.x,e.y,a.angle,a.reach,'#d67956',.33);return;
      }
      if(a.type==='rally'){
        for(const f of s.foes)if(f.tier==='troop'&&length(f.x-e.x,f.y-e.y)<=a.reach)f.rally=3.1;
        caption(e.x,e.y-35,'催阵','#f5ce82');effect('ring',e.x,e.y,a.angle,a.reach,'#e8b66e',.4);
      }else if(a.type==='volley'){
        for(const off of [-.24,0,.24])bolt(e,a.angle+off,109*s.rules.speed);
        if(finishDuel(e,toPlayer,d))return;
      }else{
        const inside=a.type!=='quake'||d>=25;
        if(inside&&d<=a.reach+6&&Math.abs(angleDiff(toPlayer,a.angle))<=a.arc+.07&&lineClear(e.x,e.y,s.x,s.y))
          a.connected=Boolean(hurt(enemyDamage(e,a.type),toPlayer));
        // The same committed cleave can cut a beam wedge even when the player sidesteps.
        if(e.kind==='lvbu'&&a.stage==='commit'&&s.arena.devices){
          for(const post of s.arena.devices.targets){
            const px=post.x-e.x,py=post.y-e.y;
            if(post.hp>0&&length(px,py)<=a.reach+post.r&&Math.abs(angleDiff(Math.atan2(py,px),a.angle))<=a.arc+.07
              &&lineClear(e.x,e.y,post.x,post.y,0,post))s.arena.devices.strike(post);
          }
        }
        const shape=a.type==='quake'?'ring':a.arc>1.45?'cleave':'enemyCut';
        effect(shape,e.x,e.y,a.angle,a.reach,e.boss?'#ff9a6e':'#e3a07e',.31);
      }
      if(a.stage==='commit'){a.dealt=true;return;}
      recover(e,e.boss?(e.kind==='huaxiong'?1.05:.81):e.tier==='elite'?.73:.47);
    }else if(a.stage==='commit'&&a.left<=0){
      if(!finishDuel(e,toPlayer,d))recover(e,.47);
    }else if(a.stage==='strike'){
      soldierStrike(e,a,dt);
    }else if(a.stage==='rush'){
      const t=clamp(1-a.left/.36,0,1),prev=clamp(1-(a.left+dt)/.36,0,1);
      const distance=u=>u-Math.sin(TAU*u)/TAU*.45;
      const stride=a.reach*(distance(t)-distance(prev)),ox=e.x,oy=e.y;
      enemyStep(e,Math.cos(a.angle)*stride,Math.sin(a.angle)*stride);
      const gap=length(s.x-e.x,s.y-e.y),bearing=Math.atan2(s.y-e.y,s.x-e.x);
      if(!a.connected&&gap<e.r+7)a.connected=Boolean(hurt(enemyDamage(e,'charge'),a.angle));
      const hitWall=stride>.3&&length(e.x-ox,e.y-oy)<stride*.45;
      if(hitWall||a.left<=0&&a.blockedLane){
        if(!finishDuel(e,bearing,gap,true)){recover(e,1.33);caption(e.x,e.y-32,'受阻','#e7ce94');}
        return;
      }
      if(a.left<=0){
        if(!finishDuel(e,bearing,gap))recover(e,.89);
      }
    }else if(a.stage==='recover'&&a.left<=0){
      e.attack=null;e.cd=(e.boss?.20:e.kind==='archer'?rnd(.72,.96):rnd(.33,.62))*s.rules.recover;
      if(e.boss||e.kind==='captain'){
        e.cd+=e.kind==='zhangliao'?.47:e.kind==='lvbu'?.31:.27;
        e.side*=-1;
      }else if(e.kind==='archer'||e.kind==='foot'&&e.pattern%2===1)e.side*=-1;
    }else if(a.stage==='recover'&&a.left<a.recovery*.35&&(e.boss||e.kind==='captain')){
      // Stay planted through the punish window, then gather the feet for the next pass.
      const side=e.side*(e.kind==='lvbu'?.85:e.kind==='zhangliao'?.5:.28);
      const back=e.kind==='zhangliao'?.72:.31;
      const step=e.speed*dt;
      enemyStep(e,(-Math.cos(a.angle)*back-Math.sin(a.angle)*side)*step,
        (-Math.sin(a.angle)*back+Math.cos(a.angle)*side)*step);
    }
  }
  function stepEnemies(dt){
    const s=run;rebuildGrid();
    for(const e of s.foes){
      if(e.hp<=0)continue;
      const dx=s.x-e.x,dy=s.y-e.y,d=length(dx,dy),a=Math.atan2(dy,dx);
      e.rally=Math.max(0,e.rally-dt);e.phase+=dt*(e.moving?10:3)*e.cadence;e.flash=Math.max(0,e.flash-dt);e.stun=Math.max(0,e.stun-dt);
      e.motionLoad=lerpMotion(e.motionLoad||0,e.moving?1:0,1-Math.exp(-15*dt));e.moving=false;
      walk(e,e.dx*dt,e.dy*dt);const drag=Math.exp(-9*dt);e.dx*=drag;e.dy*=drag;
      if(e.stun)continue;
      if(e.attack){executeEnemy(e,dt);if(s.ended||s!==run)return;continue;}
      if(Math.abs(dx)>4)e.face=dx>=0?1:-1;
      e.cd-=dt*(e.rally>0?1.28:1);
      if(e.cd<=0&&(e.kind!=='archer'||d<205)&&planEnemy(e,a,d))continue;
      if(e.kind==='archer'&&d<81)chase(e,-dx-dy*.35*e.side,-dy+dx*.35*e.side,dt,.86);
      else if(e.kind==='archer'&&d<154&&lineClear(e.x,e.y,s.x,s.y,2))chase(e,-dy*e.side,dx*e.side,dt,.52);
      else if(e.boss&&e.cd>0&&d<137){
        const heading=e.kind==='zhangliao'?-.32:e.kind==='lvbu'?.28:.74;
        const flank=(e.kind==='huaxiong'?.45:1)*e.side;
        chase(e,dx*heading-dy*flank,dy*heading+dx*flank,dt,e.kind==='zhangliao'?1.05:.84);
      }else if((e.kind==='foot'||e.kind==='guard'||e.kind==='captain')&&d<(e.kind==='foot'?33:46)&&e.cd>0){
        // Regain blade distance and circle until an opening, without walking into the general.
        const back=d<21?-.68:-.12;
        chase(e,dx*back-dy*.75*e.side,dy*back+dx*.75*e.side,dt,.79);
      }
      else if(e.kind!=='archer'||d>153||!lineClear(e.x,e.y,s.x,s.y,2)){
        const flank=e.kind==='foot'?e.side*clamp((d-28)/90,0,.48):e.kind==='rider'||e.kind==='zhangliao'?Math.sin(e.phase*.31)*.5
          :e.kind==='lvbu'?.54*e.side:e.kind==='captain'?.31*e.side:e.kind==='huaxiong'?.18*e.side:0;
        chase(e,dx-dy*flank,dy+dx*flank,dt,(e.rally>0?1.26:1)*(e.kind==='foot'?e.cadence:1));
      }
    }
    for(let i=0;i<s.foes.length;i++)for(let j=i+1;j<s.foes.length;j++){
      const a=s.foes[i],b=s.foes[j],dx=b.x-a.x,dy=b.y-a.y,d=length(dx,dy)||1,target=a.r+b.r;
      if(d<target){const push=Math.min(2,(target-d)*.25);walk(a,-dx/d*push,-dy/d*push);walk(b,dx/d*push,dy/d*push);}
    }
    for(const b of s.hostile){
      if(b.life<=0)continue;
      const px=b.x,py=b.y,travel=Math.min(dt,b.life),dx=b.dx*travel,dy=b.dy*travel;
      b.x+=dx;b.y+=dy;b.age=(b.age||0)+travel;b.life-=travel;
      const along=clamp(((s.x-px)*dx+(s.y-py)*dy)/(dx*dx+dy*dy||1),0,1);
      const hx=px+along*dx,hy=py+along*dy;
      if(length(s.x-hx,s.y-hy)<9&&lineClear(px,py,hx,hy,1)){
        b.life=0;hurt(b.damage??1,b.angle);if(s.ended||s!==run)return;
      }else if(!lineClear(px,py,b.x,b.y,1))b.life=0;
      else if(b.arrow&&b.life<=0){
        const descent=Math.atan2(b.dy-b.rise+b.gravity*b.age,b.dx);
        effect('spentArrow',b.x,b.y,descent,0,'',.48);
      }
    }
    s.hostile=s.hostile.filter(b=>b.life>0&&b.x>10&&b.x<W-10&&b.y>60&&b.y<304);
    for(const h of s.arena.hazards){
      if(s.arena.hazardPhase(h,s.arenaTime)==='active'&&length(s.x-h.x,s.y-h.y)<h.r+4){
        hurt(s.room>=7&&s.difficulty!=='recruit'?8:4,Math.atan2(s.y-h.y,s.x-h.x));if(s.ended||s!==run)return;
      }
    }
  }
  const deviceImpacts={
    gate:{heroDamage:10,foeDamage:18,recovery:1.08,label:'坠闸压阵',opening:1.22},
    beam:{heroDamage:15,foeDamage:32,recovery:1.12,label:'倒梁压阵',opening:1.24},
    water:{recovery:1.45,label:'撞岸失势',opening:1.35}
  };
  const deviceActions={
    sound,
    hit(body,kind,angle){
      const s=run,impactSpec=deviceImpacts[kind];
      if(s.ended||body.hp<=0)return;
      if(body===s){
        const factor=s.difficulty==='recruit'?.78:s.difficulty==='legend'?1.18:1;
        return hurt(Math.round(impactSpec.heroDamage*factor),angle);
      }
      body.hp-=impactSpec.foeDamage;body.flash=.18;body.recoilAngle=angle;
      impact(body,angle,'smash',true);
      caption(body.x,body.y-28,'−'+impactSpec.foeDamage,'#ffe3a8',true);
      updateBossPhase(s,body);
      if(body.hp<=0)defeatEnemy(s,body);
    },
    push(body,dx,dy,kind){
      if(run.ended)return 0;
      if(body===run&&kind==='water'&&(run.dodgeMotion||run.castGuard||protectsZhao(run)))return 0;
      const x=body.x,y=body.y;
      walk(body,dx,dy);
      return length(body.x-x,body.y-y);
    },
    stagger(e,kind){
      if(run.ended||e.hp<=0)return;
      const spec=deviceImpacts[kind];
      e.strideX=0;e.strideY=0;e.dx=0;e.dy=0;e.stun=0;
      e.attack={type:'cut',angle:e.attack?.angle??(e.face<0?Math.PI:0),punish:spec.opening,label:spec.label+' · 破绽'};
      recover(e,spec.recovery);caption(e.x,e.y-36,spec.label,'#ffe19b');
    }
  };
  function updateArenaDevices(s,dt){
    if(s.arena.devices&&s.foes.some(e=>e.hp>0))s.arena.devices.update(dt,s,s.foes,deviceActions);
  }
  function update(dt){
    const s=run;if(s.hitstop>0){s.hitstop-=dt;return;}
    if(s.arena.devices&&(s.mode==='chest'||s.mode==='exit')){
      const devices=s.arena.devices,revision=devices.revision;
      devices.settle(dt,deviceActions);
      if(devices.revision!==revision){
        rebuildGrid();
        if(s.chest&&blocked(s.chest.x,s.chest.y,9))s.chest=freeAt(s.chest.x,s.chest.y,10);
      }
    }
    s.dodgeCooldown=Math.max(0,s.dodgeCooldown-dt);
    s.time+=dt;s.arenaTime+=dt;if(s.announce)s.announce.life-=dt;
    s.invul=Math.max(0,s.invul-dt);s.reload=Math.max(0,s.reload-dt);s.shake=Math.max(0,s.shake-9*dt);
    s.noteTime-=dt;if(s.noteTime<=0)s.message='';s.streak-=dt;if(s.streak<=0)s.combo=0;
    let mx=s.move[0]+Number(keys.has('KeyD'))-Number(keys.has('KeyA')),my=s.move[1]+Number(keys.has('KeyS'))-Number(keys.has('KeyW'));
    const mag=length(mx,my);if(mag>1){mx/=mag;my/=mag;}
    s.hurtPose=Math.max(0,s.hurtPose-dt);
    if(s.hurtPose>0){walk(s,s.knockX*dt,s.knockY*dt);const drag=Math.exp(-12*dt);s.knockX*=drag;s.knockY*=drag;}
    const swingPace=s.hero==='guanyu'?.87:.90;
    const speed=s.config.speed*s.progress.profile.speedMultiplier*(s.strike?.special?.70:s.strike?swingPace:1);
    const fromX=s.x,fromY=s.y;
    if(s.dodgeMotion){
      s.strideX=0;s.strideY=0;
      const d=s.dodgeMotion,before=d.left/dodgeTime;
      d.left=Math.max(0,d.left-dt);
      const after=d.left/dodgeTime;
      const distance=dodgeDistance*(before*before-after*after);
      // Resolve each short footfall against the same obstacles as walking.
      const steps=Math.max(1,Math.ceil(distance/4));
      for(let i=0;i<steps;i++)walk(s,Math.cos(d.angle)*distance/steps,Math.sin(d.angle)*distance/steps);
      if(!d.left)s.dodgeMotion=null;
    }else{
      const drive=1-Math.exp(-dt*(mag?(s.hero==='zhangfei'?21:27):39));
      s.strideX=lerpMotion(s.strideX,mx*speed,drive);
      s.strideY=lerpMotion(s.strideY,my*speed,drive);
      if(Math.abs(s.strideX)<.45)s.strideX=0;
      if(Math.abs(s.strideY)<.45)s.strideY=0;
      walk(s,s.strideX*dt,s.strideY*dt);
    }
    const travel=length(s.x-fromX,s.y-fromY);
    s.moving=travel>.005;
    s.motionLoad=lerpMotion(s.motionLoad||0,s.moving?Math.min(1,travel/(dt*s.config.speed||1)):0,1-Math.exp(-18*dt));
    if(s.moving){
      s.moveAngle=Math.atan2(s.y-fromY,s.x-fromX);
      if(!s.strike)s.direction=s.moveAngle;
      const cycleLength=s.progress.profile.mountLevel?51:s.hero==='zhangfei'?36:s.hero==='zhaoyun'?43:40;
      s.step+=travel*TAU/cycleLength*(s.strike&&Math.cos(s.moveAngle)*s.face<-.33?-1:1);
    }
    if(!s.strike&&Math.abs(s.x-fromX)>.08)s.face=s.x>fromX?1:-1;
    if(s.heal&&length(s.x-s.heal.x,s.y-s.heal.y)<=14&&s.hp<s.progress.profile.maxHp){
      const gain=window.Progression.recovery('drop',s.progress.profile.maxHp,s.hp);
      s.hp+=gain;s.heal=null;caption(s.x,s.y-26,'体力 +'+gain,'#99eaa3');sound('heart');emit();
    }
    for(const item of s.arena.breakables||[]){
      if(!item.hp&&item.coin&&s.arenaTime-item.brokenAt>=.35&&length(s.x-item.x,s.y-item.y)<=16){
        item.coin=false;s.progress.grantCoins(1);sound('coins');
        caption(item.x,item.y-15,'+1 钱','#ffde92');emit();
      }
    }
    if(s.supply&&length(s.x-s.supply.x,s.y-s.supply.y)<=15){
      const gain=window.Progression.recovery('supply',s.progress.profile.maxHp,s.hp);s.hp+=gain;
      // Rations restore health, or convert to a small purse at full vitality.
      if(!gain)s.progress.grantCoins(2);
      s.supply=null;sound('chest');note(gain?'军需 · 体力 +'+gain:'军需折价 · 铜钱 +2',2);
      caption(s.x,s.y-28,gain?'军粮 +'+gain:'铜钱 +2','#ffde92');emit();
    }
    if(s.mode==='exit'&&s.x>W-14&&Math.abs(s.y-gateY)<25){leaveRoom();return;}
    if(s.mode==='chest'&&length(s.x-s.chest.x,s.y-s.chest.y)<17){reward('boss');return;}
    if(s.attackQueued&&s.reload<=0)startBasic(s);
    // A melee stroke can also finish while exploring a cleared camp.
    s.castGuard=protectsZhao(s);advanceStrike(dt);
    if(s.mode==='fight'){
      stepEnemies(dt);if(s.ended||run!==s)return;
      updateArenaDevices(s,dt);s.castGuard=false;if(s.ended||run!==s)return;
      s.foes=s.foes.filter(e=>e.hp>0);
      if(!s.foes.length){
        if(s.wave<s.waves){
          if(!s.waveDelay){s.waveDelay=.95;note('援军将至',1);}
          s.waveDelay-=dt;if(s.waveDelay<=0)spawnWave();
        }else {roomClear();return;}
      }
    }
    s.fx.forEach(f=>f.life-=dt);s.fx=s.fx.filter(f=>f.life>0);
    s.contacts.forEach(f=>f.life-=dt);s.contacts=s.contacts.filter(f=>f.life>0);
    s.labels.forEach(l=>{l.life-=dt;l.y-=dt*15;});s.labels=s.labels.filter(l=>l.life>0);
    s.particles.forEach(p=>{p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=65*dt;});s.particles=s.particles.filter(p=>p.life>0);
    s.nextEmit-=dt;if(s.nextEmit<=0){s.nextEmit=.15;emit();}
  }
  function stroke(c,x1,y1,x2,y2,color,width=1){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(Math.round(x1),Math.round(y1));c.lineTo(Math.round(x2),Math.round(y2));c.stroke();
  }
  function linePath(c,points,color,width=1){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));c.stroke();
  }
  function drawWeapon(c,kind,face,level,x,y,angle,reach,glow=false,windup=false,sweep=0,trail=0){
    window.BattleArt.weapon(c,{kind,face,level,x,y,angle,reach,glow,windup,sweep,trail});
  }
  function groundArc(c,x,y,r,start,end,col,width){
    c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.arc(x,y,r,Math.min(start,end),Math.max(start,end));c.stroke();
  }
  function paintBasic(c,s,x,y,a,p,t){
    const level=a.weaponLevel,face=Math.cos(a.angle)<0?-1:1;
    const rest=s.face>0?-.85:.85-Math.PI,beat=bladeBeat(p,t);
    const mixAngle=(from,to,v)=>from+angleDiff(to,from)*v;
    const wind=clamp(t/p.ready,0,1),reset=clamp((t-p.follow)/(1-p.follow),0,1);
    const live=t>=p.ready&&t<=p.follow;
    const sit=p.form==='intercept'?4:p.form==='rise'||p.form==='lift'?5:0;
    if(p.type==='arc'){
      let ang=segmentAngle(a,t);
      if(t<p.ready)ang=mixAngle(rest,ang,wind);
      else if(t>p.follow)ang=mixAngle(ang,rest,reset);
      // A low brush skims the waist. The lifting cut carries the tip above
      // the shoulder and settles back into the ready stance after contact.
      const rise=p.form==='rise'||p.form==='lift';
      const offset=(sit-(rise?beat*11:0))*wind*(1-reset);
      const radius=p.reach;
      if(live){
        const prior=segmentAngle(a,Math.max(p.ready,t-(p.follow-p.ready)*.19));
        c.save();c.globalAlpha=a.technique ? .68 : .34;
        const width=a.technique?(s.progress.profile.techniqueLevel>=3?5:3.5):p.form==='wheel'?7:4;
        groundArc(c,x,y+offset,radius-2,prior,ang,s.config.color,width);
        c.globalAlpha=.78;groundArc(c,x,y+offset,radius,prior,ang,'#f9ecd3',1.25);c.restore();
        if(a.technique)window.BattleArt.techniqueTrail(c,{kind:s.hero,level:s.progress.profile.techniqueLevel,x,y:y+offset,
          angle:ang,reach:radius,beat,sweep:face*(p.reverse?-1:1)*p.sweep});
      }
      drawWeapon(c,s.hero,s.face,level,x,y+offset,ang,radius);return;
    }
    const nx=Math.cos(a.angle),ny=Math.sin(a.angle);
    if(p.type==='thrust'){
      if(p.form==='bash'){
        // Hold the blade across the forearm and lead with the hilt.
        const extension=Math.sin(Math.PI*beat);
        const shove=extension*9;
        const ang=mixAngle(rest,a.angle+face*2.72,wind*(1-reset));
        const handX=x+nx*shove,handY=y+ny*shove+2*extension;
        stroke(c,x-2*face,y,handX,handY,'#463a27',4.3);
        stroke(c,x-2*face,y-.5,handX,handY-.5,'#9c944f',2.5);
        drawWeapon(c,s.hero,s.face,level,handX,handY,ang,29+level*2);
        disk(c,'#cda578',handX,handY,2.6,1.6);return;
      }
      const crouch=p.form==='skewer'?4:p.form==='lunge'?2.5:0;
      const point=a.angle-(a.technique ? .23*face*Math.sin(beat*Math.PI) : 0);
      const ang=mixAngle(rest,point,wind*(1-reset));
      const activeLength=tipLength(p,beat);
      const pull=(p.reach-activeLength)*wind*(1-reset);
      const shaft=p.reach-(1-wind*(1-reset))*(p.reach*.32);
      const handX=x-Math.cos(ang)*pull,handY=y-Math.sin(ang)*pull+crouch*wind*(1-reset);
      if(live&&a.technique)window.BattleArt.techniqueTrail(c,{kind:s.hero,level:s.progress.profile.techniqueLevel,
        x:handX,y:handY,angle:ang,reach:shaft,beat});
      drawWeapon(c,s.hero,s.face,level,handX,handY,ang,shaft);
      if(!a.technique&&live&&beat>.2&&beat<.56){
        const tx=handX+Math.cos(ang)*shaft,ty=handY+Math.sin(ang)*shaft;
        stroke(c,tx-nx*11-ny*2.5,ty-ny*11+nx*2.5,tx-nx*2-ny*2.5,ty-ny*2+nx*2.5,'#bbd9df');
      }
      return;
    }
    // The blade first travels over the rear shoulder; a planted vertical
    // blow is visually separate from both the lateral cuts and forward jabs.
    const high=a.angle-face*(p.form==='quake'?2.18:p.form==='chop'?1.76:1.41);
    const fall=clamp(beat/.63,0,1);
    let ang=mixAngle(high,a.angle,fall*fall);
    ang=t<p.ready?mixAngle(rest,high,wind):mixAngle(ang,rest,reset);
    const lift=(1-fall)*wind*(1-reset)*(p.form==='quake'?9:5);
    if(live&&fall>.22&&fall<1){
      c.save();c.globalAlpha=.45;
      groundArc(c,x,y-lift,p.reach*.87,ang-face*.40,ang,s.config.color,p.form==='quake'?6:4);
      c.restore();
    }
    drawWeapon(c,s.hero,s.face,level,x,y-lift,ang,p.reach*.91);
  }
  function paintHeroWeapon(c,s,px,py){
    const a=s.strike,lv=a?.weaponLevel??s.progress.profile.weaponLevel;
    if(!a){drawWeapon(c,s.hero,s.face,lv,px,py,s.face>0?-.85:.85-Math.PI,29+lv*2);return;}
    const p=a.parts[a.i],t=clamp(a.elapsed/p.duration,0,1),angle=a.angle+(p.type==='thrust'&&p.reverse?Math.PI:0),hue=s.config.color;
    if(p.form){paintBasic(c,s,px,py,a,p,t);return;}
    if(p.type==='arc'){
      const ang=segmentAngle(a,t),prev=segmentAngle(a,Math.max(0,t-.26));
      c.save();c.globalAlpha=a.special?.50:.34;groundArc(c,px,py,p.reach-2,prev,ang,hue,a.special?9:6);
      c.globalAlpha=.85;groundArc(c,px,py,p.reach+2,prev,ang,'#e8f5cc',1.3);
      if(a.special&&s.progress.profile.skillLevel>=3)groundArc(c,px,py,p.reach*.73,prev,ang,hue,4);
      c.restore();drawWeapon(c,s.hero,s.face,lv,px,py,ang,p.reach,a.special);
    }else if(p.type==='thrust'){
      const reach=tipLength(p,t),nx=Math.cos(angle),ny=Math.sin(angle);
      if(p.wings){
        c.save();c.globalAlpha=.59;
        for(const k of [-17,17])drawWeapon(c,s.hero,s.face,lv,px-ny*k,py+nx*k,angle,reach,true);
        c.restore();
      }
      stroke(c,px+nx*13-ny*3,py+ny*13+nx*3,px+nx*(reach-3)-ny*3,py+ny*(reach-3)+nx*3,'#76afbb',2);
      drawWeapon(c,s.hero,s.face,lv,px,py,angle,reach,a.special);
    }else {
      const lift=t<.53?(1-t/.53)*1.24:0;
      const sx=px+Math.cos(angle)*p.reach*.67,sy=py+Math.sin(angle)*p.reach*.67;
      if(!p.echoMark&&t<.54){c.save();c.globalAlpha=.35;disk(c,hue,sx,sy+8,11+t*10,4);c.restore();}
      const bearing=p.echoMark?-Math.PI/2+.32*s.face:angle-lift*s.face;
      drawWeapon(c,s.hero,s.face,lv,px,py-4*lift,bearing,t<.54?p.reach*.7:p.reach*.8,a.special);
    }
  }
  function unit(c,s,e,player){
    const kind=player?s.hero:e.kind,face=e.face||1;
    const a=player?s.strike:e.attack;
    const mountLevel=player?s.progress.profile.mountLevel:e.kind==='zhangliao'?2:e.kind==='rider'?1:0;
    let stage=player?(a?'strike':''):a?.stage||'';
    const duration=player?0:({warn:a?.wind,strike:a?.active,commit:a?.commit,rush:.36,recover:a?.recovery})[stage];
    let pose=player?(a?a.elapsed/a.parts[a.i].duration:0):duration?1-a.left/duration:0;
    if(stage==='commit')stage='strike';
    if(player&&a){
      const part=a.parts[a.i],type=part.type,ready=part.ready??(type==='smash'?.53:type==='thrust'?.12:.08),follow=part.follow??(type==='thrust'?.62:.80);
      if(pose<ready){stage='warn';pose/=ready;}
      else if(pose<follow){stage='strike';pose=(pose-ready)/(follow-ready);}
      else{stage='recover';pose=(pose-follow)/(1-follow);}
    }
    const {handX,handY,topY,enemyWeapon}=window.BattleArt.unit(c,{kind,x:e.x,y:e.y,face,step:player?s.step:(e.gait??e.phase),
      load:e.motionLoad||0,clock:s.time,dodgePhase:player&&s.dodgeMotion?clamp(1-s.dodgeMotion.left/.24,0,1):null,
      moving:player?s.moving:e.moving||stage==='rush',mountLevel,hit:player?!protectsZhao(s)&&s.time-s.hurtAt<s.rules.guardTime&&Math.sin(s.invul*24)>0:e.flash>.08,
      stage,moveStyle:player?a?.parts[a.i].form:'',moveType:player?a?.parts[a.i].type:a?.type,attackAngle:a?.angle??(face>0?0:Math.PI),
      moveAngle:player?s.moveAngle:e.moveAngle,recoil:player?s.hurtPose/.24:e.flash/.18,recoilAngle:player?s.damageAngle:e.recoilAngle,
      protectedCast:player&&protectsZhao(s),pose:clamp(pose,0,1),windup:!player&&stage==='warn'});
    e.headY=topY;
    if(player){paintHeroWeapon(c,s,handX,handY);return {x:handX,y:handY};}
    let angle=a?.angle??(face>0?-.74:.74-Math.PI);
    if(a?.stage==='warn'&&!['arrow','charge','volley'].includes(a.type))angle-=.52*face;
    const reach=e.boss?34:e.tier==='lieutenant'?28:e.kind==='guard'?27:20;
    if(kind==='archer'){
      window.BattleArt.archer(c,{x:e.x,y:e.y,face,angle:a?.angle??angle,stage,p:clamp(pose,0,1),fired:a?.fired,shot:a?.shot,handX,handY});
    }else drawWeapon(c,kind,face,e.boss?3:e.tier==='troop'?1:2,handX,handY,enemyWeapon?.angle??angle,reach*(enemyWeapon?.reachScale??1),false,stage==='warn',enemyWeapon?.sweep,enemyWeapon?.trail);
    if(e.rally>0)rect(c,'#e7c572',e.x-2,topY-7,4,2);
  }
  // Relocate crowded labels in screen space, keeping a leader to the original head.
  // Nearer offsets win first; keep an existing slot on a near tie as units move.
  const labelOffsets=[];
  for(let row=-7;row<=4;row++)for(let col=-5;col<=5;col++){
    labelOffsets.push({row,col,cost:Math.abs(row)*1.1+Math.abs(col)*1.75+(row>0?.7:0)});
  }
  labelOffsets.sort((a,b)=>a.cost-b.cost);
  function overlap(x,y,w,h,other){
    return Math.max(0,Math.min(x+w,other.x+other.w)-Math.max(x,other.x))
      *Math.max(0,Math.min(y+h,other.y+other.h)-Math.max(y,other.y));
  }
  function drawEnemyHealth(s,shakeX,shakeY){
    const layer=s.healthLayer;if(!layer)return;
    const width=layer.clientWidth,height=layer.clientHeight;
    if(!width||!height)return;
    const dpr=Math.min(window.devicePixelRatio||1,3),pixelsW=Math.round(width*dpr),pixelsH=Math.round(height*dpr);
    if(layer.width!==pixelsW||layer.height!==pixelsH){layer.width=pixelsW;layer.height=pixelsH;}
    const c=layer.getContext('2d'),sx=width/W,sy=height/H;
    c.setTransform(pixelsW/width,0,0,pixelsH/height,0,0);c.clearRect(0,0,width,height);
    const foes=s.foes.filter(e=>e.hp>0&&Number.isFinite(e.headY));
    if(!foes.length)return;
    const font=width<500?10:width<850?11:13,h=font+3;
    c.font='bold '+font+'px Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';
    const occupied=[...foes,s].map(e=>{
      const w=(e===s||e.boss?22:14)*sx;
      return {x:(e.x+shakeX)*sx-w/2,y:(e.headY+shakeY)*sy,w,h:(e.y-e.headY)*sy*.49};
    });
    const bossBar=s.bossHUD;
    if(bossBar&&!bossBar.hidden)occupied.push({x:(width-bossBar.offsetWidth)/2,y:bossBar.offsetTop,w:bossBar.offsetWidth,h:bossBar.offsetHeight});
    const entries=[];
    for(const e of foes){
      const xHead=(e.x+shakeX)*sx,yHead=(e.headY+shakeY)*sy;
      const title=e.boss?e.name:tierBadges[e.tier],value=Math.ceil(e.hp)+'/'+e.max;
      const label=title?title+' '+value:value,w=Math.ceil(c.measureText(label).width)+8;
      let best,score=Infinity;
      for(const offset of labelOffsets){
        if(offset.cost-.85>score)break;
        const x=clamp(Math.round(xHead-w/2+offset.col*(w*.61+2)),1,width-w-1);
        const y=clamp(Math.round(yHead-h-2+offset.row*(h+2)),1,height-h-1);
        let cost=offset.cost+(offset===e.healthSlot?-.85:0);
        for(const other of occupied){cost+=overlap(x-1,y-1,w+2,h+2,other)*24;if(cost>=score)break;}
        if(cost<score){best={x,y,w,h,xHead,yHead,label,e,offset};score=cost;}
      }
      e.healthSlot=best.offset;
      entries.push(best);occupied.push(best);
    }
    for(const b of entries){
      const x=clamp(b.xHead,b.x+2,b.x+b.w-2),y=clamp(b.yHead,b.y,b.y+h);
      if(Math.hypot(x-b.xHead,y-b.yHead)<4)continue;
      c.beginPath();c.moveTo(b.xHead,b.yHead);c.lineTo(x,y);
      c.strokeStyle='#362b22';c.lineWidth=2;c.stroke();c.strokeStyle='#deb986';c.lineWidth=.9;c.stroke();
    }
    for(const {e,x,y,w,label} of entries){
      const fill=e.boss?'#8f4339':e.tier==='lieutenant'?'#735729':e.tier==='elite'?'#365e70':e.kind==='archer'?'#515832':'#654e41';
      rect(c,'#2d2522',x,y,w,h);rect(c,'#342d29',x+1,y+1,w-2,h-2);
      const charge=Math.ceil((w-2)*clamp(e.hp/e.max,0,1));
      rect(c,fill,x+1,y+1,charge,h-2);rect(c,tierColors[e.tier]||'#b79d78',x+1,y+1,charge,1);
      c.fillStyle='#fff4dc';c.fillText(label,x+w/2,y+h/2+.5);
    }
  }
  function telegraph(c,e){
    const a=e.attack;if(!a||a.stage!=='warn')return;
    if(a.type==='field'){
      window.BattleArt.halberdField(c,{...a,t:clamp(1-a.left/a.wind,0,1),impact:false});
      return;
    }
    const alpha=.14+.22*(1-a.left/a.wind),col=e.boss?'#fc845e':e.tier==='lieutenant'?'#ebbd73':'#dba781';
    c.save();c.translate(e.x,e.y);c.rotate(a.angle);c.globalAlpha=alpha;c.fillStyle=col;c.strokeStyle=col;c.lineWidth=1;
    if(a.type==='arrow'||a.type==='volley'){
      // Brief footprints of the firing direction keep the bow readable across
      // a crowd without drawing a beam between the archer and the player.
      const progress=1-a.left/a.wind;
      c.globalAlpha=clamp((progress-.48)*1.8,0,.82);c.strokeStyle='#e0bf81';c.lineWidth=1.25;
      for(const angle of a.type==='volley'?[-.24,0,.24]:[0]){
        c.save();c.rotate(angle);
        for(const distance of a.type==='volley'?[22,38,54]:[20,30]){
          c.beginPath();c.moveTo(distance-2,-1.4);c.lineTo(distance,0);c.lineTo(distance-2,1.4);c.stroke();
        }
        c.restore();
      }
    }else if(a.type==='charge'){
      c.fillRect(0,-9,a.reach,18);
      if(a.reach>=32){
        const progress=1-a.left/a.wind;
        for(const mark of [.32,.63,.96]){
          const x=mark*a.reach;c.globalAlpha=progress+.19>mark?.92:.40;
          linePath(c,[[x-4,-3],[x,0],[x-4,3]],col,1.5);
        }
      }else if(e.boss){c.globalAlpha=.83;linePath(c,[[Math.max(0,a.reach-8),-4],[a.reach,0],[Math.max(0,a.reach-8),4]],col,1.5);}
    }else{
      c.beginPath();
      if(a.type==='quake'){c.arc(0,0,a.reach,0,TAU);c.moveTo(25,0);c.arc(0,0,25,0,TAU,true);}
      else{c.moveTo(0,0);c.arc(0,0,a.reach,-a.arc,a.arc);c.closePath();}
      c.fill();c.globalAlpha=.67;c.beginPath();c.arc(0,0,a.reach,-a.arc,a.arc);c.stroke();
      if(a.type==='quake'){c.beginPath();c.arc(0,0,25,0,TAU);c.stroke();}
    }
    c.restore();
  }
  function chest(c,s){
    const {x,y}=s.chest, step=Math.sin(s.time*4);
    c.save();c.globalAlpha=.20+step*.07;disk(c,'#e0a841',x,y+2,17,5);c.restore();
    rect(c,'#382b31',x-9,y-12,18,14);rect(c,'#cab16b',x-8,y-12,16,3);rect(c,'#99643d',x-8,y-8,16,9);
    rect(c,'#f8d47e',x-8,y-6,16,2);rect(c,'#c7974e',x-6,y-11,2,12);rect(c,'#c7974e',x+4,y-11,2,12);
    rect(c,'#ffe49b',x-2,y-7,4,5);rect(c,'#593f30',x-1,y-6,2,2);
    c.textAlign='center';c.font='bold 10px sans-serif';c.fillStyle='#ffe5a6';c.fillText('战利宝匣',x,y-19+step);
  }
  function drawEffect(c,f){
    if(f.type==='roar')return;
    if(f.type==='spentArrow'){
      c.save();c.globalAlpha=Math.min(.68,f.life*2);window.BattleArt.arrow(c,f.x,f.y,f.angle,.76);c.restore();return;
    }
    if(f.type==='dragonfall'){
      window.BattleArt.dragonfall(c,{...f,t:clamp(1-f.life/f.max,0,1)});return;
    }
    if(f.type==='halberdImpact'){
      window.BattleArt.halberdField(c,{...f,t:clamp(1-f.life/f.max,0,1),impact:true});return;
    }
    const p=1-f.life/f.max;c.save();c.globalAlpha=Math.min(1,f.life/f.max*2);c.translate(f.x,f.y);c.rotate(f.angle);
    if(f.type==='stepDust'){
      for(let i=0;i<4;i++){
        const side=i%2?1:-1,x=-3-i*3-p*5,y=side*(1+p*(2+i));
        linePath(c,[[x,y],[x-3-p*2,y+side]],f.color,1.5);
      }
    }else if(f.type==='shout'){
      window.BattleArt.shout(c,{level:f.level,reach:f.reach,halfAngle:f.halfAngle,t:p});
    }else if(f.type==='bladeDrop'){
      const r=f.reach,tip=r*(.83+.17*p),spread=4*(1-p);
      polygon(c,'#629a77',[[7,0],[r*.57,-spread],[tip,0],[r*.62,spread*.70]]);
      linePath(c,[[7,0],[r*.57,-spread],[tip,0]],'#f9dda0',1.4);
      for(const side of [-1,1])linePath(c,[[tip-5,side*2],[tip-11-p*6,side*(4+p*5)]],'#f1d0a1',1.2);
    }else if(f.type==='crack'){
      const r=f.reach;
      for(const sign of [-1,1])linePath(c,[[5,0],[r*.25,sign*2],[r*.41,-sign*3],[r*.63,sign*3],[r*.82,-sign*2],[r,0]],f.color,p<.3?3:1);
      linePath(c,[[r*.41,0],[r*.55,-5],[r*.62,-9]],f.color);
      linePath(c,[[r*.66,0],[r*.72,5],[r*.83,8]],f.color);
    }else if(f.type==='ring'||f.type==='cleave'){
      const span=f.type==='ring'?Math.PI:2.25;groundArc(c,0,0,f.reach*Math.min(1,.77+p),-span,span,f.color,3);
    }else if(f.type==='echo'){c.globalAlpha*=.38;polygon(c,f.color,[[-11,-11],[9,-6],[5,-2],[-15,-4]]);}
    else linePath(c,[[4,0],[f.reach*.73,1],[f.reach,-1]],f.color,3);
    c.restore();
  }
  function draw(s){
    const c=s.c;c.imageSmoothingEnabled=false;c.save();
    const shakeX=s.shake>.3?Math.round(Math.sin(s.time*103)*s.shake):0,shakeY=s.shake>.3?Math.round(Math.cos(s.time*87)*s.shake):0;
    c.translate(shakeX,shakeY);
    s.arena.draw(c,s.arenaTime,s.mode==='exit');
    s.arena.devices?.drawGround(c);
    if(s.strike?.mark&&!s.strike.impact&&s.strike.parts[s.strike.i].echoMark){
      const part=s.strike.parts[s.strike.i];
      window.BattleArt.faultMark(c,{...s.strike.mark,reach:part.reach,t:s.strike.elapsed/part.duration});
    }
    s.foes.forEach(e=>telegraph(c,e));s.fx.forEach(f=>drawEffect(c,f));
    if(s.heal){const {x,y}=s.heal,b=Math.sin(s.time*4);
      disk(c,'#50423d',x,y+2,5,2);rect(c,'#783d42',x-4,y-7+b,9,7);rect(c,'#ed7e70',x-3,y-9+b,3,4);
      rect(c,'#ed7e70',x+1,y-9+b,3,4);rect(c,'#f69b85',x-3,y-7+b,7,3);rect(c,'#de6c62',x-2,y-4+b,5,2);rect(c,'#ed8373',x,y-2+b,1,1);}
    if(s.supply){
      const {x,y}=s.supply;disk(c,'#443c35',x,y+2,8,2);
      polygon(c,'#bda36b',[[x-5,y-9],[x-3,y-12],[x+3,y-12],[x+5,y-9],[x+7,y-4],[x+5,y],[x-5,y],[x-7,y-4]]);
      rect(c,'#624e3b',x-4,y-8,8,2);rect(c,'#ffe5a1',x-1,y-6,2,4);
      c.textAlign='center';c.font='9px sans-serif';c.fillStyle='#ffe1a6';c.fillText('军需',x,y-16);
    }
    if(s.mode==='chest')chest(c,s);
    let hand;
    for(const e of [...s.foes,s,...(s.arena.props||[]),...(s.arena.breakables||[]).filter(p=>p.hp>0)].sort((a,b)=>(a.depth??a.y)-(b.depth??b.y))){
      if(e.draw){e.draw(c);continue;}
      if(e.breakable){
        s.arena.drawContainer(c,e,s.arenaTime);
        continue;
      }
      const anchor=unit(c,s,e,e===s);
      if(e===s)hand=anchor;
    }
    const action=s.strike;
    if(hand&&action?.special){
      const part=action.parts[action.i],t=clamp(action.elapsed/part.duration,0,1);
      const theta=part.type==='arc'?segmentAngle(action,t):action.angle+(part.reverse?Math.PI:0);
      window.BattleArt.skill(c,{kind:s.hero,level:s.progress.profile.skillLevel,...hand,angle:theta,
        reach:part.type==='thrust'?tipLength(part,t):part.reach,t,partIndex:action.i,type:part.type,
        sweep:part.sweep,reverse:part.reverse,wings:part.wings,echoMark:part.echoMark,finisher:action.i===action.parts.length-1});
    }
    let roar;
    for(let i=s.fx.length-1;i>=0;i--){
      if(s.fx[i].type==='roar'){roar=s.fx[i];break;}
    }
    if(roar)window.BattleArt.roar(c,{x:roar.x,y:roar.y,angle:roar.angle,reach:roar.reach,level:roar.level,
      t:1-roar.life/roar.max,partIndex:roar.partIndex,branches:roar.branches});
    for(const b of s.hostile){
      if(b.arrow){
        const height=Math.max(0,b.height+b.rise*b.age-.5*b.gravity*b.age*b.age);
        disk(c,b.x-4*Math.cos(b.angle),b.y+1,3.1,1,'rgba(20,16,18,.25)');
        window.BattleArt.arrow(c,b.x,b.y-height,Math.atan2(b.dy-b.rise+b.gravity*b.age,b.dx));
      }else{c.save();c.translate(b.x,b.y-7);c.rotate(b.angle);rect(c,'#915e49',-8,-1,11,2);
        polygon(c,'#ffdba5',[[1,-3],[7,0],[1,3]]);c.restore();}
    }
    for(const f of s.contacts)window.BattleArt.impact(c,{x:f.x,y:f.y,angle:f.angle,kind:f.kind,heavy:f.heavy,t:1-f.life/f.max});
    for(const p of s.particles){c.globalAlpha=Math.min(1,p.life*5);rect(c,p.color,p.x,p.y,2,2);}
    c.globalAlpha=1;c.textAlign='center';
    for(const l of s.labels){c.globalAlpha=Math.min(1,l.life*3);c.font='bold '+(l.big?13:10)+'px sans-serif';
      c.fillStyle='#251e25';c.fillText(l.label,l.x+1,l.y+1);c.fillStyle=l.color;c.fillText(l.label,l.x,l.y);}
    c.globalAlpha=1;
    if(s.announce?.life>0){
      c.globalAlpha=Math.min(1,s.announce.life*3);
      rect(c,'rgba(37,29,32,.9)',W/2-64,56,128,24);rect(c,'#d79862',W/2-64,56,128,1);
      c.textAlign='center';c.fillStyle='#f5c18c';c.font='bold 14px serif';c.fillText(s.announce.title+' · '+s.announce.name,W/2,73);
    }
    c.restore();
    drawEnemyHealth(s,shakeX,shakeY);
  }
  function tick(stamp){
    const s=run;if(!s||s.ended)return;
    const dt=s.last?Math.min((stamp-s.last)/1000,.045):0;s.last=stamp;
    if(!locked(s))update(dt);
    if(run!==s)return;draw(s);if(!s.ended)frame=requestAnimationFrame(tick);
  }
  function stick(x,y){
    x=clamp(Number(x)||0,-1,1);y=clamp(Number(y)||0,-1,1);const n=Math.max(1,length(x,y));return [x/n,y/n];
  }
  window.BattleGame={start,destroy,pause,attack,skill,technique,dodge,choose,equip,spendPoint,closeShop,continueStory,stats,
    move(x,y){if(run&&!run.ended&&!locked(run))run.move=stick(x,y);},
    setSound(v){if(run){run.sound=Boolean(v);run.audio.setEnabled(Boolean(v));if(v)run.audio.unlock();}}
  };
})();
