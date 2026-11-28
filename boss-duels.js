(() => {
  'use strict';

  // The arena locks each action's angle when its warning begins. Every follow-up
  // is a fresh, visible warning in the same shape as its eventual hit area.
  const moves = {
    split:     {type:'chop',   label:'拖刀断马',   reach:98,  wind:.84, arc:.40},
    waist:     {type:'cleave', label:'拦腰横斩',   reach:65,  wind:.64, arc:1.82},
    upheaval:  {type:'quake',  label:'踏关震地',   reach:80,  wind:.92, arc:Math.PI},
    backcut:   {type:'cleave', label:'翻腕回斩',   reach:65,  wind:.68, arc:1.65},
    falling:   {type:'chop',   label:'追身落刀',   reach:86,  wind:.72, arc:.46},
    ride:      {type:'charge', label:'铁骑穿阵',   reach:158, wind:.84},
    retrace:   {type:'charge', label:'勒缰回马',   reach:138, wind:.63},
    crossride: {type:'charge', label:'斜渡截击',   reach:127, wind:.82},
    horsecut:  {type:'cleave', label:'马镫侧扫',   reach:54,  wind:.67, arc:1.38},
    arrows:    {type:'volley', label:'鸣镝封路',   reach:181, wind:.85},
    halberd:   {type:'sweep',  label:'方天横戟',   reach:79,  wind:.63, arc:1.97},
    plunge:    {type:'chop',   label:'坠星落戟',   reach:100, wind:.69, arc:.43},
    breakline: {type:'charge', label:'飞将破阵',   reach:178, wind:.78},
    hook:      {type:'cleave', label:'回身钩月',   reach:70,  wind:.56, arc:1.73},
    edge:      {type:'chop',   label:'无双追戟',   reach:89,  wind:.55, arc:.48},
    gates:     {type:'field',  label:'八门戟阵 · 离心', reach:185, wind:.86}
  };
  function move(id,angle,overrides) {
    const {type,...form}=moves[id];
    return {type,angle,opts:{...form,duel:id,...overrides}};
  }
  function opening(recovery,label,punish=1) {
    return {recovery,label,punish};
  }
  function plan(e,phase,angle,d) {
    const turn=e.pattern;
    if(e.kind==='huaxiong'){
      if(phase===2&&d<=77&&turn%3===0)return move('upheaval',angle);
      if(d<50&&turn%3!==2)return move('waist',angle);
      return move('split',angle);
    }
    if(e.kind==='zhangliao'){
      if(d<46&&turn%2===0)return move('horsecut',angle);
      if(phase===2&&d>64&&turn%3===1)return move('arrows',angle);
      return move('ride',angle);
    }
    if(e.kind==='lvbu'){
      if(phase>=2 && turn%(phase===3?3:4)===0)return move('gates',angle);
      if(d>95 || (turn%3===1 && d>52))return move('breakline',angle);
      return move(turn%2?'plunge':'halberd',angle);
    }
    return null;
  }
  function huaRecovery(a,phase,toPlayer,d) {
    if(a.duel==='split'||a.duel==='falling'){
      if(!a.connected)return opening(1.48,'刀嵌地 · 破绽',1.30);
      if(a.duel==='split'&&phase===2&&d<=66)return move('backcut',toPlayer);
      return opening(.89,'收刀');
    }
    if(a.duel==='upheaval'){
      // Inside the marked ring the shaft can be attacked while the blade lands.
      if(d<25&&!a.connected)return opening(1.42,'震心空门 · 破绽',1.30);
      return opening(.99,'拔刀');
    }
    if(a.duel==='waist'&&phase===2){
      const relative=toPlayer-a.angle;
      // Pursue a retreat in front, keeping a flank dodge clear of the combo.
      if(d>=32&&d<=82&&Math.cos(relative)>.55)return move('falling',toPlayer);
    }
    return a.connected?opening(.85,'收刀'):opening(1.12,'回刀露隙',1.16);
  }
  function riderRecovery(e,a,phase,toPlayer,d,wall) {
    if(wall)return opening(1.60,'战马受阻 · 破绽',1.35);
    if(a.duel==='arrows'){
      if(d>=53&&d<=150)return move('crossride',toPlayer,{reach:Math.min(148,d+26)});
      return opening(.87,'收弓');
    }
    if(a.duel==='horsecut'){
      return a.connected?opening(.73,'收槊'):opening(1.07,'马侧空门',1.17);
    }
    if(a.duel==='ride'){
      const relative=toPlayer-a.angle;
      const lateral=Math.abs(Math.sin(relative)*d),along=Math.cos(relative)*d;
      if(along < -9&&lateral<24){
        const traveled=Math.hypot(e.x-a.startX,e.y-a.startY);
        return move('retrace',a.angle+Math.PI,{reach:Math.min(160,Math.max(27,traveled+2))});
      }
      // A short sidestep breaks the original lane. After half health the rider
      // can bank once toward the exposed side; a wider turn costs the horse speed.
      if(phase===2&&lateral>=24&&lateral<=60&&d<=115){
        return move('crossride',toPlayer,{reach:Math.min(132,d+27)});
      }
    }
    return a.connected?opening(.86,'勒缰'):opening(1.28,'马失前势 · 破绽',1.22);
  }
  function finish(e,a,phase,toPlayer,d,wall=false) {
    if(!a.duel)return null;
    if(e.kind==='huaxiong')return huaRecovery(a,phase,toPlayer,d);
    if(e.kind==='zhangliao')return riderRecovery(e,a,phase,toPlayer,d,wall);
    if(e.kind==='lvbu'){
      if(wall)return opening(1.24,'戟势受阻 · 破绽',1.28);
      if(a.duel==='gates')return opening(1.07,'收阵 · 破绽',1.24);
      if(a.duel==='breakline'&&d<=74)return move('hook',toPlayer);
      if((a.duel==='halberd'&&phase>=2||a.duel==='hook'&&phase===3)&&d<=89)
        return move('edge',toPlayer);
      if(a.duel==='edge'||a.duel==='plunge')
        return a.connected?opening(.64,'提戟'):opening(1.14,'落戟空门 · 破绽',1.27);
      return a.connected?opening(.62,'收戟'):opening(.95,'收势露隙',1.15);
    }
    return null;
  }
  window.BossDuels=Object.freeze({plan,finish});
})();
