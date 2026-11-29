/* Full-body sprites keep weapons independent of the combat pose and direction. */
(() => {
  'use strict';
  const tau = Math.PI * 2;
  const names = ['guanyu','zhaoyun','zhangfei','foot','archer','guard','rider','captain','huaxiong','zhangliao','lvbu'];
  const sizes = [61,59,62,39,39,48,44,52,74,70,78];
  const colors = ['#80e6a4','#9cdeff','#ffb16c'];
  const indexes = new Map(names.map((name, i) => [name, i]));
  const requests = [];
  function load(path) {
    const im = new Image();
    requests.push(new Promise(resolve => {
      im.onload = () => resolve(true);
      im.onerror = () => resolve(false);
    }));
    im.src = 'assets/' + path;
    return im;
  }
  const bodies = load('combatants.webp'), spirits = load('spirit-atlas.webp'), heads = load('weaponheads.webp');
  const motion = load('combat-motion.webp'), marching=load('marching.webp'), forms=load('normal-forms.webp');
  const army=load('army-strides.webp'),cavalry=load('cavalry-strides.webp'),riders=load('riding-poses.webp');
  const ready = Promise.all(requests).then(results => results.every(Boolean));
  const loaded = im => im.complete && im.naturalWidth > 0;
  const round = Math.round;
  function line(c, points, color, width=1) {
    c.strokeStyle=color; c.lineWidth=width;c.beginPath();
    points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
  }
  function shape(c, points, fill, outline) {
    c.fillStyle=fill;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
    c.closePath();c.fill();if(outline){c.strokeStyle=outline;c.lineWidth=1;c.stroke();}
  }
  function ellipse(c,x,y,rx,ry,fill,edge) {
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);
    if(fill){c.fillStyle=fill;c.fill();}if(edge){c.lineWidth=1;c.strokeStyle=edge;c.stroke();}
  }
  const horseCoats={guanyu:[0,2,3],zhaoyun:[1,0,1],zhangfei:[2,0,2],rider:[0,0,0],zhangliao:[1,1,1]};
  // Palm anchors are measured in the 80px source illustrations. The second table
  // tracks the knuckles as the shoulders and elbows turn across the motion sheet.
  const palms=[[62,49],[63,49],[63,49],[59,48],[61,47],[62,49],[61,47],[64,49],[66,52],[64,50],[65,51]];
  const handTravel=[[0,0],[0,1],[-2,1],[-3,0],[-2,-1],[0,-2],[2,-1],[3,0],[2,1],[-4,-4],[-8,-7],[-10,-9],[3,-1],[10,-5],[14,-6],[10,-4],[-7,3],[-12,6],[6,0],[2,0]];
  const tints=new Map();
  const cloth=['#257752','#5485b4','#ad4a33','#9a5741','#47695a','#6a647a','#946449','#795651','#a34b39','#4c7794','#ae3941'];
  // Draw at the same 80px scale and palm position as the painted foot soldiers.
  // This keeps targets, hit flashes and weapon contact visible during a slow first visit.
  function fieldSoldier(c,row,frame,x,y,size,tint=''){
    const dx=handTravel[frame][0],dy=handTravel[frame][1];
    const stride=frame>0&&frame<9?Math.sin(frame*Math.PI/4)*5:0;
    const coat=tint||cloth[row],dark=tint||'#302c34',metal=tint||(row<3||row>6?'#cba767':'#9fa6a4'),skin=tint||'#e3b27e';
    c.save();c.translate(x,y);c.scale(size/80,size/80);
    line(c,[[36,54],[29-stride,65],[26-stride,73]],dark,7);
    line(c,[[44,53],[50+stride,64],[52+stride,73]],dark,7);
    shape(c,[[35,27],[48,27],[54,42],[51,50],[57,63],[39,59],[21,65],[27,46],[24,40]],coat,dark);
    line(c,[[28,32],[38,37],[48,31]],metal,3);
    line(c,[[31,47],[51,48]],metal,3);
    line(c,[[43,51],[46,59]],metal,2);
    shape(c,[[34,15],[47,14],[50,21],[47,30],[37,30],[33,25]],skin,dark);
    shape(c,[[30,18],[33,12],[37,9],[46,10],[51,15],[52,19],[41,17],[33,22]],metal,dark);
    if(row<3||row>6)line(c,[[38,12],[34,7],[29,9],[25,14]],coat,4);
    if(row===0||row===2)shape(c,[[35,25],[43,28],[48,24],[45,35],[row===0?37:40,row===0?44:34]],dark);
    c.fillStyle=dark;c.fillRect(45,20,2,2);
    const hx=palms[row][0]+dx,hy=palms[row][1]+dy;
    line(c,[[49,34],[53+dx*.4,43+dy*.4],[hx,hy]],dark,6);
    line(c,[[49,34],[53+dx*.4,42+dy*.4],[hx,hy]],metal,3);
    c.fillStyle=skin;c.fillRect(hx-2,hy-2,4,4);c.restore();
  }
  let bowStance,bowSource;
  function bowTorso(c,x,y,size){
    const source=loaded(motion)?motion:bodies;
    if(!loaded(source)){fieldSoldier(c,4,0,x,y,size);return;}
    if(bowSource!==source){
      bowSource=source;
      bowStance=document.createElement('canvas');bowStance.width=bowStance.height=80;
      const ink=bowStance.getContext('2d');
      ink.drawImage(source,0,320,80,80,0,0,80,80);
      // The shoulder guards stay on the sprite. Clear the lowered forearms so
      // the bow arm and the pulling arm can articulate independently over it.
      ink.globalCompositeOperation='destination-out';
      shape(ink,[[50,34],[59,32],[68,39],[69,53],[58,53],[52,46],[50,43]],'#000');
      shape(ink,[[24,34],[33,35],[32,42],[36,44],[36,50],[26,51],[23,44],[22,39]],'#000');
      ink.globalCompositeOperation='destination-over';
      shape(ink,[[24,34],[37,35],[37,50],[27,49],[25,44],[23,41]],'#584531');
      shape(ink,[[24,34],[29,35],[26,47],[24,45],[22,41]],'#354741');
    }
    c.drawImage(bowStance,round(x),round(y),size,size);
  }
  function bodyLayer(c,row,frame,x,y,size,crop=80,tint='') {
    const source=loaded(motion)?motion:bodies;
    if(!loaded(source)){fieldSoldier(c,row,frame,x,y,size,tint);return;}
    const col=source===motion?frame:Math.min(11,frame);
    if(!tint){
      c.drawImage(source,col*80,row*80,80,crop,round(x),round(y),size,size*crop/80);return;
    }
    const key=(source===motion?'m':'b')+row+'/'+col+'/'+tint;
    let tile=tints.get(key);
    if(!tile){
      tile=document.createElement('canvas');tile.width=tile.height=80;
      const ink=tile.getContext('2d');
      ink.drawImage(source,col*80,row*80,80,80,0,0,80,80);
      ink.globalCompositeOperation='source-in';ink.fillStyle=tint;ink.fillRect(0,0,80,80);
      tints.set(key,tile);
    }
    c.drawImage(tile,0,0,80,crop,round(x),round(y),size,size*crop/80);
  }
  const limit=v=>Math.max(0,Math.min(1,v));
  const ease=v=>{v=limit(v);return v*v*(3-2*v);};
  const lerp=(a,b,t)=>a+(b-a)*t;
  function bladePose(kind,face,aim,type,stage,p) {
    const rest=face>0?-.74:.74-Math.PI;
    if(!stage)return null;
    const yaw=Number.isFinite(aim)?aim:rest;
    const toRest=theta=>theta+Math.atan2(Math.sin(rest-theta),Math.cos(rest-theta))*ease(p);
    const bow=kind==='archer'||type==='volley'||type==='arrow';
    const jab=['jab','guardThrust','charge','thrust','rally'].includes(type);
    if(bow||jab){
      let length=1,ang=yaw;
      if(stage==='warn'){length=lerp(1,bow?1:.71,ease(p));ang=yaw-face*(1-ease(p))*.3;}
      else if(stage==='strike'||stage==='rush'){length=bow?1:lerp(.81,1.30,ease(p*2.9));ang=yaw+face*(bow?.16:0)*Math.sin(p*Math.PI);}
      else if(stage==='recover'){length=lerp(bow?1:1.30,1,ease(p));ang=toRest(yaw);}
      return {angle:ang,reachScale:length,sweep:0,trail:0};
    }
    // A raised shoulder holds the blade for the tell. The cutting edge crosses
    // its aim during the committing part of the strike, then follows through.
    const start=yaw-face*1.57,finish=yaw+face*.91;
    if(stage==='warn')return {angle:lerp(yaw-face*.55,start,ease(p)),reachScale:1,sweep:0,trail:0};
    if(stage==='strike'||stage==='rush'){
      const cut=q=>lerp(start,finish,ease(q*1.28));
      return {angle:cut(p),reachScale:1+.18*Math.sin(p*Math.PI),sweep:cut(p)-cut(Math.max(0,p-.23)),trail:.82};
    }
    if(stage==='recover')return {angle:toRest(finish),reachScale:lerp(1.08,1,ease(p)),sweep:0,trail:0};
    return null;
  }
  function cellFor(stage,pose,walk,recoil,hero) {
    if(recoil>.03)return recoil>.51?17:16;
    if(stage==='warn')return 9+Math.min(2,Math.floor(pose*3));
    if(hero&&stage==='strike')return pose<.19?10:pose<.33?12:pose<.52?13:pose<.75?14:pose<.88?15:18;
    if(stage==='strike')return 12+Math.min(3,Math.floor(pose*4));
    if(stage==='rush')return 13+Math.floor(pose*5)%2;
    if(stage==='recover')return pose<.28?15:pose<.65?18:19;
    if(hero&&pose>0)return pose<.28?9+Math.floor(pose*9):pose<.80?12+Math.min(2,Math.floor((pose-.28)*6)):18;
    return walk;
  }
  // Front and rear run keys retain a measured grip even as the arms counter-swing.
  const marchPalms=[
    [[92,43],[87,37],[85,52],[86,43]],[[93,45],[89,38],[90,53],[90,42]],
    [[92,46],[88,37],[84,52],[85,37]],[[89,46],[85,36],[85,50],[85,38]],
    [[92,43],[91,37],[93,44],[88,36]],[[93,47],[91,36],[94,49],[90,35]],
    [[94,43],[93,36],[95,46],[91,38]]
  ];
  const formKeys=['sweep','rise','bash','chop','jab','intercept','lift','lunge','cleave','wheel','skewer','quake'];
  const armyRows={archer:0,guard:1,captain:2,huaxiong:3,lvbu:4};
  const armyPalms=[
    [[78,57],[85,58],[82,48],[82,49]],[[82,58],[79,59],[76,49],[78,48]],
    [[85,58],[84,61],[83,49],[80,47]],[[87,65],[86,66],[85,52],[85,54]],
    [[84,60],[84,63],[83,51],[85,50]],[[84,50],[82,56],[79,51],[83,58]],
    [[85,52],[84,62],[83,54],[83,66]],[[83,53],[86,62],[84,55],[86,66]]
  ];
  const formPalms=[[95,62],[94,23],[81,65],[97,82],[99,47],[92,87],[87,13],[104,55],[99,38],[89,53],[96,49],[88,98]];
  const seatedHands=[
    [[72,59],[64,52],[82,54],[82,55],[86,56],[86,31],[65,57],[85,67]],
    [[73,58],[65,51],[83,53],[83,54],[85,44],[87,65],[79,20],[92,48]],
    [[73,59],[65,52],[83,54],[83,55],[89,37],[68,48],[83,44],[79,78]],
    [[73,55],[65,48],[83,50],[83,51]],[[74,59],[66,52],[84,54],[84,55]]
  ];
  // Coordinates on the six painted keys, measured at the saddle seat and bit.
  const saddleX=[54,55,58,57,55,55],saddleY=[58,52,64,73,59,59];
  const bitX=[96,92,99,102,98,98],bitY=[49,46,54,70,55,52];
  function fieldHorse(c,coat,idle,stride){
    const hide=['#956248','#c6bcaa','#544b49','#ac6550'][coat],edge='#443b37';
    c.save();c.scale(idle,idle);
    for(const [x,swing] of [[-19,1],[-12,-1],[11,-1],[16,1]]){
      line(c,[[x,-21],[x+swing*stride,-10],[x+swing*stride-2,-2]],edge,3.5);
    }
    line(c,[[-21,-28],[-27,-26],[-33,-15]],edge,4);
    shape(c,[[-23,-28],[-17,-33],[8,-31],[14,-42],[16,-46],[21,-45],[23,-49],[25,-42],[32,-39],[31,-35],[23,-36],[18,-24],[9,-18],[-15,-18],[-23,-22]],hide,edge);
    shape(c,[[10,-31],[13,-43],[17,-49],[20,-45],[16,-37]],edge);
    line(c,[[-12,-31],[4,-30],[5,-25],[-12,-25]],'#956840',3);
    c.fillStyle=edge;c.fillRect(24,-40,2,2);c.restore();
  }
  function mountedUnit(c,kind,x,y,face,phase,moving,stage,style,type,angle,p,level,recoil,guard,clock,hit){
    const row=indexes.get(kind),hero=row<3,actor=hero?row:row===9?4:3;
    const coat=(horseCoats[kind]||horseCoats.rider)[level-1]??0;
    const scale=sizes[row]*(hero?1.67:1.48)/112,rs=sizes[row]*(hero?.93:.90)/80;
    const walk=moving||stage==='rush',frame=walk?Math.floor(phase*12/tau)%12:0;
    const k=Math.floor(frame/2),mix=frame%2*.5;
    const marker=keys=>lerp(keys[k],keys[(k+1)%6],mix);
    let sx,sy,mx,my;
    c.save();c.translate(round(x),round(y));c.scale(face,1);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='low';
    ellipse(c,0,1,32*scale,4.6*scale,'rgba(12,14,17,.40)',hero?colors[row]:null);
    if((walk||!loaded(bodies))&&loaded(cavalry)){
      c.drawImage(cavalry,frame*112,coat*112,112,112,-56*scale,-104*scale,112*scale,112*scale);
      sx=(marker(saddleX)-56)*scale;sy=(marker(saddleY)-104)*scale;
      mx=(marker(bitX)-56)*scale;my=(marker(bitY)-104)*scale;
    }else{
      // A planted four-hoof pose uses its own bridle and seat anchors.
      const idle=scale*1.35,breath=1+.006*Math.sin(clock*3+row);
      if(loaded(bodies))c.drawImage(bodies,0,(11+coat)*80,80,80,-37*idle,-75*idle*breath,80*idle,80*idle*breath);
      else fieldHorse(c,coat,idle,walk?Math.sin(phase)*4:0);
      sx=-idle;sy=-31*idle*breath;mx=28*idle;my=-38*idle*breath;
    }
    const form=formKeys.indexOf(style),committed=form>=0&&(stage==='strike'||stage==='warn'&&p>.82||stage==='recover'&&p<.33);
    const pose=hero&&committed?4+form%4:stage==='warn'?1:stage==='strike'||stage==='rush'?2:stage==='recover'&&p<.65?3:0;
    // The stirrup, thigh and hips are painted as one seated pose. Only a small
    // rotation about the seat transfers the weight of a swing onto the saddle.
    const lean=stage==='strike'?.085*Math.sin(Math.PI*p):stage==='warn'?-.055*ease(p):walk?.035*Math.sin(phase):0;
    const tilt=lean-recoil*.08,cs=Math.cos(tilt),sn=Math.sin(tilt);
    const hipY=sy-8*rs,reinX=sx-4*rs,reinY=hipY-8*rs;
    for(const [offset,col,width] of [[1.4,'#513c2c',1.45],[0,'#b09168',.78]]){
      c.beginPath();c.moveTo(reinX,reinY+offset);
      c.quadraticCurveTo(lerp(reinX,mx,.46),Math.max(my,reinY)+9*scale+offset,mx,my+offset);
      c.lineWidth=width;c.strokeStyle=col;c.stroke();
    }
    if(hero&&level>=2){
      ellipse(c,sx-11*rs,sy+6*rs,1.8*rs,2.1*rs,level===3?'#e7b35a':'#bba573','#65492c');
    }
    c.translate(sx,hipY);c.rotate(tilt);
    const palm=seatedHands[actor][pose];
    let hx=(palm[0]-52)*rs,hy=(palm[1]-56)*rs;
    if(loaded(riders)){
      c.save();if(hit||guard)c.filter=guard?'brightness(1.14) saturate(.78)':'brightness(1.55)';
      c.drawImage(riders,pose*112,actor*112,112,112,-52*rs,-56*rs,112*rs,112*rs);c.restore();
    }else{
      // Keep the hips on the saddle while the seated animation is in flight.
      const frame=cellFor(stage,p,0,recoil,hero);
      c.save();c.beginPath();c.rect(-42*rs,-45*rs,84*rs,54*rs);c.clip();
      bodyLayer(c,row,frame,-41*rs,-45*rs,80*rs,54);c.restore();
      line(c,[[0,5*rs],[12*rs,12*rs],[9*rs,24*rs],[14*rs,24*rs]],'#443a36',5*rs);
      hx=(palms[row][0]+handTravel[frame][0]-41)*rs;hy=(palms[row][1]+handTravel[frame][1]-45)*rs;
    }
    c.restore();
    return {handX:round(x+face*(sx+cs*hx-sn*hy)),handY:round(y+hipY+sn*hx+cs*hy),topY:round(y+hipY-39*rs),
      enemyWeapon:hero?null:bladePose(kind,face,angle,type,stage,p)};
  }
  function unit(c,{kind,x,y,face=1,step=0,moving=true,hit=false,mountLevel=0,pose=0,windup=false,
    stage='',moveType='',moveStyle='',attackAngle,moveAngle,recoil=0,recoilAngle=0,protectedCast=false,load=0,clock=0,dodgePhase=null}) {
    const row=indexes.get(kind)??3, hero=row<3, size=sizes[row];
    const facing=face<0?-1:1,scale=size/80;
    const walking=moving&&(!stage||stage==='rush'||(!hero&&stage==='recover'));
    const phase=(step%tau+tau)%tau;
    if(mountLevel>0)return mountedUnit(c,kind,x,y,facing,phase,moving,stage,moveStyle,moveType,attackAngle,limit(pose),mountLevel,limit(recoil),protectedCast,clock,hit);
    const beat=phase*8/tau,stride=walking?1+Math.floor(beat)%8:0;
    const forward=hero&&Math.sin(moveAngle)>.70;
    const armyRow=forward?row+5:armyRows[kind],useArmy=armyRow!==undefined;
    const runningArt=walking&&(useArmy||row<=3)&&!recoil&&loaded(useArmy?army:marching);
    const marchRow=useArmy?armyRow:hero&&Math.sin(moveAngle)<-.50?row+4:row;
    const staggerForward=recoil>.18&&Math.cos(recoilAngle)*facing>.35;
    const dodge=dodgePhase===null?0:Math.sin(Math.PI*Math.sqrt(limit(dodgePhase)));
    const frame=dodge>.22?10:staggerForward?(recoil>.55?13:18):cellFor(stage||(windup?'warn':''),limit(pose),stride,recoil,hero);
    const bob=moving?Math.sin(phase*2-.6)*1.7:0;
    c.save();c.translate(round(x),round(y));c.scale(facing,1);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='low';
    ellipse(c,1,1,size*.28,3.8,'rgba(12,14,17,.48)',hero?colors[row]:null);
    // Lean and compress around the planted foot. The weapon grip below is
    // transformed by the same matrix, including when the body dodges sideways.
    const bodyDirection=Math.cos(moveAngle||0)*facing;
    const tilt=load*bodyDirection*.074+(moving?.029*Math.sin(phase):0)+
      (stage==='warn'?-.058*ease(pose):stage==='strike'?.117*Math.sin(Math.PI*pose):0)+dodge*.27*bodyDirection;
    const heightScale=1+(moving?.026*Math.cos(2*phase):.010*Math.sin(clock*3.4+row))-dodge*.30;
    c.transform(1,0,-tilt,heightScale,0,0);
    if(walking&&Number.isFinite(moveAngle)){
      const age=(beat%4)/4;
      if(age<.53){
        const foot=(Math.floor(beat/4)%2?1:-1)*size*.19;
        const back=Math.cos(moveAngle)*facing;
        c.save();c.globalAlpha*=.50*(1-age/.53);
        line(c,[[foot-2,1],[foot-back*(3+age*8),-age*2]],'#c8b08a',1.6);
        c.fillStyle='#e4cba5';c.fillRect(foot-back*(3+age*13),-age*7,1.6,1.1);c.restore();
      }
    }
    if(protectedCast){
      // Two small bootside wing marks stay readable even when the spear faces up.
      for(const k of [-1,1]){
        const x=k*size*.27;
        line(c,[[x-k*4,1],[x,0],[x+k*5,-4]],'#a8eeff',1.7);
        line(c,[[x,-2],[x+k*4,-6]],'#5fa9e6',1.3);
      }
    }
    let bodyX=-size/2,bodyY=-size*.95;
    const kick=limit(recoil)*Math.min(4,size*.072);
    bodyX+=Math.cos(recoilAngle)*facing*kick;bodyY+=Math.sin(recoilAngle)*kick*.65;
    if(stage&&Number.isFinite(attackAngle)&&!recoil){
      const dip=stage==='strike'?Math.sin(pose*Math.PI)*3.2:stage==='warn'?-ease(pose)*1.6:0;
      bodyY+=Math.sin(attackAngle)*dip;
    }
    const crop=80;
    if(protectedCast){
      c.save();c.globalAlpha*=.37;bodyLayer(c,row,frame,bodyX-3.5,bodyY+1,size,crop,'#67cbff');
      c.globalAlpha*=1.85;bodyLayer(c,row,frame,bodyX-1,bodyY-.9,size,crop,'#d1f9ff');c.restore();
    }
    if(hit&&!recoil&&!protectedCast)c.globalAlpha*=.85;
    let handX=bodyX+(palms[row][0]+handTravel[frame][0])*scale;
    let handY=bodyY+(palms[row][1]+handTravel[frame][1])*scale;
    if(runningArt&&dodge<.22){
      const f=stride-1,k=Math.floor(f/2),pal=(useArmy?armyPalms:marchPalms)[marchRow],mix=f%2*.5;
      const sizeRun=size*1.02,unitScale=sizeRun/112;
      bodyX=-sizeRun*.5;bodyY=-103*unitScale+bob*.48;
      c.drawImage(useArmy?army:marching,f*112,marchRow*112,112,112,bodyX,bodyY,sizeRun,sizeRun);
      handX=bodyX+lerp(pal[k][0],pal[(k+1)%4][0],mix)*unitScale;
      handY=bodyY+lerp(pal[k][1],pal[(k+1)%4][1],mix)*unitScale;
    }else{
      const form=hero&&!protectedCast?formKeys.indexOf(moveStyle):-1;
      const committed=form>=0&&(stage==='strike'||stage==='warn'&&pose>.82||stage==='recover'&&pose<.62);
      if(committed&&!recoil&&loaded(forms)){
        const drive=stage==='strike'?Math.sin(Math.PI*pose):0;
        const sw=112,sh=112;
        const sx=size*(1.015+.025*drive)/sw,sy=size*(1.015-.016*drive)/sw;
        const fx=-sw*sx*.5+drive*1.7;
        const fy=bodyY+size*.95-104*sy+(moving?bob*.42:0);
        const footFrame=moving?1+Math.floor(beat):0;
        c.drawImage(forms,footFrame*sw,form*sw,sw,sh,fx,fy,sw*sx,sh*sy);
        handX=fx+formPalms[form][0]*sx;handY=fy+formPalms[form][1]*sy;
      }else if(hero&&moving&&stage&&!recoil&&!protectedCast&&loaded(motion)){
        // The grip follows the upper-body anticipation while the planted boot
        // continues through its walk cycle. Both halves share the same hip line.
        const seam=52,legFrame=1+Math.floor(beat);
        c.drawImage(motion,legFrame*80,row*80+seam,80,80-seam,bodyX,bodyY+size*seam/80,size,size*(80-seam)/80);
        bodyLayer(c,row,frame,bodyX,bodyY+bob*.42,size,seam+2);
        handY+=bob*.42;
      }else if(kind==='archer'&&stage&&!recoil){
        bowTorso(c,bodyX,bodyY,size);
        handX=bodyX+61*scale;handY=bodyY+47*scale;
      }else bodyLayer(c,row,frame,bodyX,bodyY,size,crop);
    }
    if(recoil>.05){
      c.save();c.globalAlpha*=Math.min(.67,recoil*1.04);
      bodyLayer(c,row,frame,bodyX,bodyY,size,crop,hero?'#ffae92':'#ffe8b7');c.restore();
    }
    if(row===5){
      const sx=handX-3,sy=handY+2;
      c.save();c.translate(sx,sy);c.rotate(windup?-.24:recoil*.31);
      shape(c,[[-6,-7],[1,-10],[8,-7],[8,2],[4,8],[0,11],[-5,6],[-7,1]],'#56535a','#292631');
      shape(c,[[-4,-6],[1,-8],[6,-6],[5,1],[0,7],[-4,4]],'#8c6652');
      line(c,[[-4,-5],[1,-7],[6,-5]],'#ead39a');line(c,[[1,-5],[1,6]],'#b8a07a');
      ellipse(c,1,-1,2.5,2.5,'#cdad70','#624d42');c.restore();
    }
    c.restore();
    return {handX:round(x+facing*(handX-tilt*handY)),handY:round(y+heightScale*handY),topY:round(y+heightScale*(bodyY+size*.12)),
      enemyWeapon:hero?null:bladePose(kind,facing,attackAngle,moveType,stage,limit(pose))};
  }
  // The arrow is anchored at its tip, both on the string and in flight.
  function arrow(c,x,y,angle,size=1) {
    c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
    line(c,[[-16,0],[-2,0]],'#594434',1.55);
    line(c,[[-15.8,-.22],[-2,-.22]],'#deaf78',.83);
    shape(c,[[-15.9,0],[-16.6,-1.7],[-14,-1.4],[-11.8,0]],'#f2e8ce');
    shape(c,[[-16,.1],[-16.4,1.35],[-13.7,1.15],[-11.8,0]],'#bfae91');
    line(c,[[-11.6,-.5],[-11.6,.6]],'#985147',.85);
    shape(c,[[-3.9,-1.15],[0,0],[-3.9,1.05],[-3.2,0]],'#c8d4d6');
    c.restore();
  }
  function archer(c,{x,y,face,angle,stage,p,fired,handX,handY,shot}) {
    const ready=stage==='warn',releasing=stage==='strike',recover=stage==='recover';
    const draw=ready?ease((p-.24)/.65):releasing&&!fired?1:0;
    const raised=ready?ease(p/.42):releasing?1:recover?1-ease(p):0;
    const aim=shot?.bearing??angle,ax=Math.cos(aim),ay=Math.sin(aim);
    const tipX=x+(shot?.ox??0),tipY=y+(shot?.oy??0)-(shot?.height??23);
    const gx=lerp(handX,tipX-ax*3.6,raised),gy=lerp(handY,tipY-ay*3.6,raised);
    const carry=face>0?.12:Math.PI-.12;
    const bearing=carry+Math.atan2(Math.sin(aim-carry),Math.cos(aim-carry))*raised;
    const ux=Math.cos(bearing),uy=Math.sin(bearing);
    // The vertical limbs remain upright in the scene. Cant the bow for a shot
    // into depth so its silhouette and the string still separate on screen.
    const vx=face*(-.14-.68*uy),vy=.98-.30*Math.abs(uy);
    const snap=releasing&&fired?1.5*Math.sin((p-.24)*26)*Math.exp(-8*Math.max(0,p-.24)):0;
    const brace=4.1+draw*1.4,nock=-4.1-draw*8.3+snap,span=11.6-draw*.7;
    const pt=(forward,up)=>[gx+ux*forward+vx*up,gy+uy*forward+vy*up];
    c.save();c.lineCap='round';c.lineJoin='round';
    if(stage){
      const arm=(shoulder,elbow,hand)=>{
        line(c,[shoulder,elbow,hand],'#332c26',3.8);
        line(c,[shoulder,elbow],'#69705a',2.8);
        line(c,[elbow,hand],'#9b7851',2.15);
        ellipse(c,hand[0],hand[1],1.35,1.24,'#dda978');
      };
      const released=releasing&&fired?1:recover?1-ease(p):0;
      const pull=pt(released?-15.5:nock,0),tension=Math.max(draw,released);
      arm([x+4.8*face,y-21],[lerp(x+7*face,gx,.55),lerp(y-20,gy,.52)+1.5],[gx,gy]);
      arm([x-4.3*face,y-20.4],[x-face*(5+5*tension),y-15.5-7*tension],
        [lerp(x-4*face,pull[0],raised),lerp(y-14,pull[1],raised)]);
    }
    for(const sign of [-1,1]){
      const end=pt(-brace+snap*.22,sign*span);
      line(c,[end,pt(nock,0)],'#c5b69a',.65);
      c.beginPath();c.moveTo(gx,gy);
      c.bezierCurveTo(...pt(1,sign*3.6),...pt(-.4,sign*5.5),...pt(-brace+.1,sign*8.7));
      c.quadraticCurveTo(...pt(-brace-1.3,sign*(span-.9)),...end);
      c.strokeStyle='#50392a';c.lineWidth=2.5;c.stroke();
      c.strokeStyle='#c19562';c.lineWidth=1.22;c.stroke();
      line(c,[pt(-brace-.45,sign*(span-1.5)),end],'#dcc5a0',1);
    }
    line(c,[pt(0,-1.9),pt(0,1.9)],'#725036',2.15);
    if((ready&&p>.18)||releasing&&!fired){
      const tip=pt(nock+16,0);
      c.save();c.globalAlpha*=releasing?1:ease((p-.18)/.12);arrow(c,...tip,bearing);c.restore();
    }
    ellipse(c,gx,gy,1.35,1.22,'#dcac78');c.restore();
  }
  function handle(c,end,metal,grip) {
    line(c,[[-6,1],[end,1]],'#30252b',3.4);
    line(c,[[-7,0],[end,0]],grip,2);
    line(c,[[2,-.7],[end,-.7]],'#ccaf7d',.65);
    for(const x of [-6,3,end-2])line(c,[[x,-1.5],[x,1.5]],metal,1.5);
  }
  function tassel(c,x,length,color) {
    shape(c,[[x,-1],[x-3,1],[x-length,4],[x-7,3],[x-length+2,7],[x-4,4],[x,2]],color);
    line(c,[[x-3,2],[x-7,4]],'#f5ba80',.7);
  }
  function weapon(c,{kind,face=1,level=1,x,y,angle=0,reach=22,glow=false,windup=false,sweep=0,trail=.7}) {
    const elite=level>=3, gold=elite?'#ffdc88':'#caaa70',edge='#232735';
    const tint=kind==='guanyu'?'#a6e1b3':kind==='zhangfei'?'#d8af9c':'#b1d9e5';
    const steel=glow?tint:elite?'#bfcac5':'#b6bcb2', spec=glow?'#fffce1':'#eef0d9';
    const r=Math.max(9,glow?Math.min(reach,kind==='guanyu'?61:kind==='zhangfei'?54:45):reach);c.save();c.translate(round(x),round(y));c.rotate(angle);c.lineJoin='round';
    if(Math.abs(sweep)>.035&&trail>0){
      const wing=[];
      for(let i=0;i<=8;i++){const a=-sweep*i/8;wing.push([r*Math.cos(a),r*Math.sin(a)]);}
      c.save();c.globalAlpha*=trail;
      shape(c,wing.concat(wing.slice().reverse().map(([xx,yy],i)=>[xx*(.98-i*.017),yy*(.98-i*.017)])),'rgba(252,186,109,.55)');
      line(c,wing,'#ffe2b4',1.15);c.restore();
    }
    // Aim and sweep are world angles. Mirror just the metal, shaft and tassel
    // across the shaft so the edge follows the hand when the wielder turns.
    c.scale(1,face<0?-1:1);
    if(level>=2&&['guanyu','zhaoyun','zhangfei'].includes(kind)&&loaded(heads)){
      const col=names.indexOf(kind),row=Math.min(2,level-2);
      const widths=[[140,140,104],[102,122,98],[96,94,78]];
      const dw=Math.min(r*.70,kind==='guanyu'?34:kind==='zhangfei'?31:27),start=r-dw,sw=widths[row][col];
      handle(c,start+dw*.25,gold,kind==='guanyu'?'#4e624f':kind==='zhangfei'?'#675147':'#8995aa');
      if(level===4)line(c,[[4,-.6],[start+2,-.6]],tint,.9);
      c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
      c.drawImage(heads,col*144+2,row*54,sw,54,start,-dw*27/sw,dw,dw*54/sw);
    }else if(kind==='foot'||kind==='guard'||kind==='captain'){
      const start=kind==='guard'?4:5,extra=kind==='captain'?1:0;
      handle(c,start,gold,'#785138');
      shape(c,[[start,-1.5],[r-3,-2-extra],[r,-4-extra],[r-1,0],[r-4,2+extra],[start+4,2.5+extra],[start,1]],'#aab1ad',edge);
      line(c,[[start+3,1],[r-4,1+extra],[r-1,-.6]],spec);
      line(c,[[start,-3],[start,3]],gold,1.6);
      if(kind==='captain')tassel(c,start-4,7,'#ae433e');
    }else if(kind==='lvbu'){
      const s=r*.65;handle(c,s+6,gold,'#802f37');
      shape(c,[[s,0],[s+4,-2],[r,0],[s+4,2]],'#d6ccaf',edge);
      for(const sign of [-1,1]){
        shape(c,[[s-5,0],[s-7,sign*5],[s-5,sign*9],[s-1,sign*11],[s+5,sign*8],[s+7,sign*5],[s+1,sign*6],[s-2,sign*4]],'#c88b58',edge);
        line(c,[[s-6,sign*7],[s-2,sign*10],[s+4,sign*8]],'#ffe4aa');
      }tassel(c,s,11,'#d5594b');
    }else if(kind==='huaxiong'){
      const s=r*.62;handle(c,s+6,gold,'#795840');
      shape(c,[[s-3,0],[s-6,-6],[s-2,-10],[s+2,-8],[r,-9],[r+1,-3],[r-2,4],[r-8,9],[s,9],[s+2,5]],'#89949a',edge);
      line(c,[[r,-8],[r,-2],[r-3,4],[r-8,8],[s+1,8]],'#e4e1bf',1.6);
      line(c,[[s-1,-6],[s+4,-4],[s+6,1],[s+4,4]],gold,1.1);
    }else if(kind==='guanyu'&&level===1){
      const h=r*.22;
      handle(c,h,gold,'#754d39');
      shape(c,[[h,-1],[r*.68,-2],[r*.86,-3],[r,-5],[r-2,-1],[r*.83,2],[r*.63,2.8],[h,1.5]],'#aebac1',edge);
      line(c,[[h+2,1],[r*.65,1.8],[r*.84,1],[r-1,-3]],spec,1);
      line(c,[[h,-3],[h,3]],gold,1.6);ellipse(c,-6.5,0,2.1,2,null,gold);
    }else if(kind==='guanyu'){
      const pole=kind==='guanyu'&&level>1;
      const s=pole?r*.47:(kind==='captain'?r*.24:r*.17);
      handle(c,s,gold,pole?'#536a51':'#7e5132');
      const spread=pole?1.2:1;
      shape(c,[[s,-1.5],[s+3,-2],[s+6,-4*spread],[r-5,-3],[r,-7*spread],[r-1,-2],[r-3,2],[r-9,5*spread],[s+7,5*spread],[s+2,2],[s,1.5]],steel,edge);
      line(c,[[s+3,2],[s+7,4*spread],[r-9,4*spread],[r-3,1],[r-1,-2]],spec,1.3);
      line(c,[[s+3,-2],[s+5,-3],[r-6,-2]],elite?'#678e7f':'#747d80',1);
      shape(c,[[s-2,-3],[s+1,-4],[s+3,0],[s+1,3],[s-2,4],[s,1]],gold);
      if(level>=3&&kind==='guanyu'){
        line(c,[[s+4,0],[s+7,-2],[s+11,1],[s+15,-1],[s+12,2]],'#33745b',1.3);
        tassel(c,s-2,10,level===4?'#6dac65':'#8f5343');
        if(level===4)shape(c,[[s+2,-3],[s+5,-6],[s+4,-4],[s+8,-4],[s+5,-2]],gold);
      }
      if(!pole)ellipse(c,-7,0,2.5,2,null,gold);
    }else if(kind==='zhangfei'){
      const s=r*(level===1?.63:.53);handle(c,s+2,gold,'#6e5144');
      if(level<=2){
        shape(c,[[s,-2],[s+4,-3],[r,0],[s+4,3],[s,2]],steel,edge);
        line(c,[[s+2,0],[r-1,0]],spec);if(level===2)tassel(c,s,8,'#ab483f');
      }else{
        shape(c,[[s-1,-2],[s+4,-3],[s+9,-1],[r-8,-3],[r,-2],[r-8,0],[s+9,3],[s+4,1],[s+1,3]],steel,edge);
        line(c,[[s,1],[s+4,-1],[s+9,1],[r-6,-2],[r,-2]],spec,1.2);
        if(level===4){shape(c,[[s,-2],[s+2,-6],[s+6,-7],[s+3,-3],[s+6,-3],[s+2,0]],gold);tassel(c,s-2,13,'#a34236');}
      }
    }else{
      const s=r*(kind==='zhaoyun'&&level>=3?.60:.73);
      handle(c,s+1,gold,kind==='zhaoyun'&&level>=2?'#8b97a7':'#8a6449');
      shape(c,[[s-1,0],[s+2,-3],[s+7,-2.5],[r,0],[s+5,2.8],[s+2,3]],steel,edge);
      line(c,[[s+1,1],[s+6,1],[r-1,0]],spec,1.2);
      if(kind==='zhangliao'||kind==='rider'||level>=2)tassel(c,s,level>=3?12:8,kind==='zhaoyun'&&level>=3?'#709cbe':'#bb5549');
      if(kind==='zhaoyun'&&level===4){shape(c,[[s-3,-1],[s-5,-5],[s,-4],[s+3,-2],[s,0],[s+4,2],[s,3]],gold);line(c,[[s+3,0],[r-3,0]],'#8fdef1');}
    }
    c.restore();
  }
  function spirit(c,index,x,y,w,h,rotation,alpha) {
    if(!loaded(spirits)||alpha<=0)return;
    c.save();c.translate(x,y);c.rotate(rotation);c.globalAlpha*=Math.min(1,alpha);
    c.drawImage(spirits,index*112,0,112,112,-w/2,-h/2,w,h);c.restore();
  }
  function spark(c,x,y,s,color){
    shape(c,[[x,y-s],[x+s*.35,y-.5],[x+s,y],[x+s*.35,y+.5],[x,y+s],[x-s*.35,y+.5],[x-s,y],[x-s*.35,y-.5]],color);
  }
  function techniqueTrail(c,{kind,level,x,y,angle,reach,beat,sweep=0}) {
    if(level<2||beat<=0||beat>=1)return;
    const master=level>=3,light=Math.sin(Math.PI*beat);
    c.save();c.translate(x,y);c.rotate(angle);c.lineJoin='round';
    c.globalAlpha*=Math.min(1,light*3);
    if(kind==='guanyu'){
      // The crescent ends exactly at the cutting edge and uncurls behind it.
      const tail=-Math.sign(sweep)*Math.min(Math.abs(sweep)*beat,master?1.10:.91);
      const rim=[],inner=[];
      for(let i=0;i<=12;i++){
        const u=i/12,a=tail*u;
        const width=(master?10:6)*Math.sin(Math.PI*u)**.75;
        rim.push([Math.cos(a)*(reach-1),Math.sin(a)*(reach-1)]);
        inner.push([Math.cos(a)*(reach-1-width),Math.sin(a)*(reach-1-width)]);
      }
      shape(c,rim.concat(inner.reverse()),master?'#41997e':'#579e84');
      line(c,rim,'#d5ffcf',1.6);
      if(master){
        // The gold notches follow the scales worked into the master blade.
        for(let i=2;i<=9;i+=2){
          const a=tail*i/12,lag=tail*.045,r=reach-4;
          line(c,[[Math.cos(a-lag)*(r-3),Math.sin(a-lag)*(r-3)],
            [Math.cos(a)*r,Math.sin(a)*r],[Math.cos(a+lag)*(r-2),Math.sin(a+lag)*(r-2)]],'#f6da93',1.35);
        }
        spark(c,reach-1,0,3+2*light,'#fff3bd');
      }else{
        line(c,inner.slice(4,10),'#92d4ac',1.15);
      }
    }else if(sweep){
      // A lateral parry traces the circumference; the plume on a thrust lies along the shaft.
      const tail=-Math.sign(sweep)*Math.min(Math.abs(sweep)*beat,master?.82:.61);
      const rim=[],inner=[],gold=kind==='zhangfei';
      for(let i=0;i<=9;i++){
        const u=i/9,a=tail*u,w=Math.sin(Math.PI*u)*(gold?5:2.6);
        rim.push([Math.cos(a)*reach,Math.sin(a)*reach]);
        inner.push([Math.cos(a)*(reach-w),Math.sin(a)*(reach-w)]);
      }
      shape(c,rim.concat(inner.reverse()),gold?'#a66b45':'#76b1ce');
      line(c,rim,gold?'#ffcf95':'#dbf5ff',1.4);
    }else if(kind==='zhaoyun'){
      // Two narrow streams wrap the final span of the spear, moving with the tip.
      const length=(master?45:33)*(.5+.5*light);
      for(const side of [-1,1]){
        const tail=[],edge=[];
        for(let i=0;i<=10;i++){
          const u=i/10,at=reach-1-u*length;
          const bend=side*Math.sin(u*(master?5.3:3.6))*(master?11:7)*u;
          tail.push([at,bend]);edge.push([at,bend+side*Math.sin(Math.PI*u)*(master?3.6:2.4)]);
        }
        shape(c,tail.concat(edge.reverse()),side<0?'#62b6e8':'#c8eeff');
      }
      if(master){
        for(const side of [-1,1]){
          const back=reach-length*.6;
          line(c,[[back-18,side*10],[back-7,side*7],[back+1,side*3]],'#9ed6fa',1.5);
        }
        spark(c,reach,0,2.5+3*light,'#f2ffff');
      }
    }
    c.restore();
  }
  function shout(c,{level=1,reach,halfAngle,t}) {
    const strong=level>=2;
    const wave=1-(1-t)**2,front=reach*(.31+.67*wave);
    c.save();c.lineJoin='round';
    const rim=[],back=[];
    for(let i=0;i<=20;i++){
      const u=i/20,a=(2*u-1)*halfAngle;
      const crest=Math.sin(Math.PI*u),r=front-(strong&&i%2?2.1:0);
      const inside=r-(strong?6:2.5)*crest*(1-t);
      rim.push([Math.cos(a)*r,Math.sin(a)*r]);back.push([Math.cos(a)*inside,Math.sin(a)*inside]);
    }
    shape(c,rim.concat(back.reverse()),strong?'#b76c43':'#b89371');
    line(c,rim,strong?'#ffcc90':'#edc6a2',strong?1.6:1.15);
    if(strong){
      // Faults and loosened shale stay inside the same fan as the shout.
      const count=3;
      for(let i=0;i<count;i++){
        const a=((i+.5)/count*2-1)*halfAngle,side=i%2?1:-1;
        c.save();c.rotate(a);
        const end=front*(.80+.1*(i%2)),start=end*.42;
        const fault=[[start,0],[end*.64,side*2],[end*.72,-side*1.7],[end*.83,side*2],[end,0]];
        line(c,fault,'#654a40',2.6);line(c,fault,'#dfaa79',1.05);
        c.restore();
        const dx=Math.cos(a)*end,dy=Math.sin(a)*end-Math.sin(Math.PI*t)*5;
        shape(c,[[dx-2,dy],[dx,dy-2.5],[dx+2.5,dy-1],[dx+1,dy+1.6]],'#bfa083','#715545');
      }
    }
    c.restore();
  }
  function halberdField(c,{x,y,inner,outer,ring,t,impact,angle=0}) {
    const rim=ring==='rim',near=rim?inner:0,far=rim?outer:inner;
    if(far<=near||far<=0)return;
    const phase=limit(t);
    const fade=impact?Math.min(1,(1-phase)*3):1;
    const heat=impact?1-phase:phase;
    c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=fade;
    c.lineJoin='round';
    // Clip the entire effect, including ink and sparks, to the damaging band.
    c.beginPath();c.arc(0,0,far,0,tau);
    if(rim){c.moveTo(near,0);c.arc(0,0,near,0,tau,true);}
    c.clip('evenodd');
    c.fillStyle=impact?'rgba(222,83,35,'+(.16+.24*heat)+')':'rgba(196,53,37,'+(.16+.20*heat)+')';
    c.fillRect(-far,-far,far*2,far*2);
    for(const radius of rim?[near+1.4,far-1.4]:[far-1.4]){
      c.beginPath();c.arc(0,0,radius,0,tau);
      c.lineWidth=3;c.strokeStyle='#572a31';c.stroke();
      c.lineWidth=impact?2:1.45;c.strokeStyle=impact||phase>.78?'#ffe6a5':'#ff9e77';c.stroke();
    }
    if(impact&&phase<.65){
      const progress=1-(1-phase/.65)**2,shock=near+2+(far-near-4)*progress;
      c.beginPath();c.arc(0,0,shock,0,tau);
      c.strokeStyle='rgba(255,172,77,'+(.42*(1-progress))+')';c.lineWidth=6;c.stroke();
      c.strokeStyle='rgba(255,237,179,'+(.90*(1-progress))+')';c.lineWidth=1.5;c.stroke();
    }
    // Eight single-crescent ji lie radially across the ground inside the seal.
    const width=far-near,lo=near+width*.18,hi=far-width*.15;
    const length=hi-lo,beard=Math.min(8,length*.30);
    for(let i=0;i<8;i++){
      c.save();c.rotate(i*tau/8);
      const tip=hi-(impact?0:(1-phase)*length*.13);
      const blade=tip-Math.min(length*.32,11),root=blade-1;
      if(impact){
        const flash=(1-phase)**2;
        shape(c,[[lo,-1],[blade,-2.8*flash],[tip+2,-.4],[blade+1,4.2*flash],[lo+3,2]],'#733831');
        line(c,[[lo+3,.5],[blade,0],[tip,0]],'#ffda96',1.3+flash*2.3);
      }
      line(c,[[lo,0],[root,0]],impact?'#642b2a':'#733d38',3);
      line(c,[[lo,0],[root,0]],impact?'#eb9a66':'#d28e72',1.2);
      shape(c,[[blade-2,0],[blade+2,-2.4],[tip,0],[blade+2,2.3]],impact?'#fff0b9':'#ffc798','#85493b');
      line(c,[[root,0],[root-2,beard*.58],[root+1,beard],[tip-2,beard*.45],[root+3,beard*.53]],impact?'#ffd895':'#edac82',1.5);
      if(impact){
        const progress=1-(1-phase)**2,breakAt=lo+length*.66;
        line(c,[[lo+1,0],[breakAt,-2],[breakAt+length*.09,1.8],[hi+progress*(far-hi),0]],'#74362f',2.3);
        if(phase<.70){
          const scatter=3+progress*7;
          for(const side of [-1,1]){
            const xx=breakAt+scatter,yy=side*(2+scatter*.64);
            line(c,[[xx-3,yy-side*2],[xx+1,yy]],'#ffd084',1.6);
            shape(c,[[xx+1,yy+side],[xx+2,yy+side*3.8],[xx+5,yy+side*3]],'#f6c88b','#865e4a');
          }
        }
      }else{
        // Chevron points into the threatened band, away from the safe floor.
        const boundary=rim?near+4:far-4,dir=rim?1:-1;
        line(c,[[boundary,-2.7],[boundary+dir*2.4,0],[boundary,2.7]],phase>.72?'#ffdf9d':'#d0846a',1.1);
      }
      c.restore();
    }
    if(!rim)spark(c,0,0,(impact?6+heat*3:2+heat*3),'#f9c492');
    c.restore();
  }
  function jade(c,{angle,reach,t,level,partIndex,sweep=tau,reverse=false}) {
    const sign=reverse?-1:1, fade=Math.sin(t*Math.PI)**.50;
    const radius=reach-13,length=Math.min(2.9,Math.max(.08,t*sweep)),head=29+level*4;
    const track=(u,r=radius)=>{const a=angle-sign*u*length;
      const drift=(2.5+u*3)*Math.sin(u*15-t*8);return [Math.cos(a)*(r+drift),Math.sin(a)*(r+drift)];};
    c.globalAlpha*=fade;
    // Taper the dragon body along the actual swept edge of the blade.
    for(let i=17;i>=1;i--){
      const u=i/18,p=track(u),q=track((i-1)/18),w=(1-u)*8+1;
      line(c,[p,q],'#153f43',w+2.5);
      line(c,[p,q],i%3?'#389d88':'#95dca5',w);
      if(i%2){const a=angle-sign*u*length;
        line(c,[p,[p[0]+Math.cos(a)*(4+level*.9),p[1]+Math.sin(a)*(4+level*.9)]],'#ecd88a',1.6);}
    }
    const p=track(0);
    const turn=angle+sign*Math.PI/2,headX=p[0]+Math.cos(turn)*6,headY=p[1]+Math.sin(turn)*6;
    spirit(c,0,headX,headY,head*1.19,head,turn,1);
    if(level>=2){
      for(let i=1;i<=6;i++){const p=track(i/7,radius-6);spark(c,p[0],p[1],i%2+1,'#f5e7ac');}
    }
    if(level>=3){
      const q=Array.from({length:15},(_,i)=>track(i/16,radius*.72));
      c.globalAlpha*=.64;line(c,q,'#8ed9be',2.3);
      if(level===4&&partIndex>=1)spirit(c,0,q[3][0],q[3][1],head*.8,head*.72,angle-sign*.5+sign*Math.PI/2,.76);
    }
  }
  function dragonfall(c,{x,y,angle,reach,branches,t}){
    c.save();c.translate(x,y);c.rotate(angle);
    c.globalAlpha*=Math.min(1,(1-t)*2);
    const front=reach*Math.min(1,.32+t*3.6);
    for(let i=0;i<branches;i++){
      c.save();c.rotate((i-(branches-1)/2)*.32);
      const ridge=[[4,0],[front*.28,-1],[front*.54,-4],[front*.72,-1],[front,0]];
      shape(c,ridge.concat([[front*.64,4],[front*.30,2]]),'#3d826c');
      line(c,ridge,'#c6e8ba',1.6);
      const lead=i===(branches-1)/2;
      if(lead)spirit(c,0,front-8,-2,33,25,0,1);
      else spark(c,front-3,0,3,'#ffe5a2');
      c.restore();
    }
    c.restore();
  }
  function poleSweep(c,{kind,angle,reach,t,reverse,sweep}){
    const silver=kind==='zhaoyun',sign=reverse?-1:1;
    const tail=Math.min(t*sweep,1.44),band=[];
    for(let i=0;i<=15;i++){
      const a=angle-sign*tail*i/15;band.push([Math.cos(a)*reach,Math.sin(a)*reach]);
    }
    c.globalAlpha*=Math.min(1,Math.sin(t*Math.PI)*2);
    shape(c,band.concat(band.slice().reverse().map(([x,y])=>[x*.91,y*.91])),silver?'#548ab2':'#9c5936');
    line(c,band,silver?'#deffff':'#ffd082',1.6);
    const [tx,ty]=band[0];
    if(silver)spirit(c,1,tx,ty,30,25,angle+sign*Math.PI/2,.90);
    else for(let j=1;j<4;j++){const [x,y]=band[j*3];spark(c,x*.96,y*.96,2,'#ffe0ad');}
  }
  function faultMark(c,{x,y,angle,reach,t}){
    c.save();c.translate(x,y);c.rotate(angle);
    c.globalAlpha*=.52+.35*Math.min(t/.54,1);
    for(let j=-2;j<=2;j++){
      c.save();c.rotate(j*.32);
      const ridge=[[7,0],[reach*.22,-1],[reach*.43,2],[reach*.62,-2],[reach*.83,1],[reach,0]];
      line(c,ridge,'#482e29',3);line(c,ridge,'#eab277',1);
      c.restore();
    }
    c.restore();
  }
  function swallow(c,{angle,reach,t,level,wings,finisher}) {
    const bright=Math.sin(t*Math.PI), tip=Math.max(10,reach-2);
    c.rotate(angle);c.globalAlpha*=Math.pow(Math.max(0,bright),.30);
    const streams=wings?[-17,17,0]:[0];
    for(const offset of streams){
      const side=!!offset,w=side?18+level:38+level*5, end=side?tip-16:tip;
      const y=offset+(side?Math.sign(offset)*2:-6);
      shape(c,[[end-47,y+1],[end-16,y-3],[end,y],[end-20,y+3]],'rgba(47,94,150,.60)');
      line(c,[[end-42,y+2],[end-21,y],[end-3,y]],'#b9e7ff',1.2);
      // The silver leading wing rides above the shaft instead of merging into it.
      spirit(c,1,end-w*.34,y-side*1.3,w*1.18,w*.95,(side?Math.sign(offset)*.16:0)+.055*Math.sin(t*8+offset),side?.61:1);
    }
    if(level>=2)for(let i=0;i<7;i++){
      const phase=(i*.147+t*1.35)%1, side=i%2?-1:1;
      const x=tip*(1-phase),y=side*(8+phase*8);
      line(c,[[x,y],[x-3-phase*5,y+side*1.4]],i%3?'#77b1e9':'#edf8ff',i%3?1:1.5);
    }
    if(level===4&&finisher){
      // A single corkscrew joins the two wings into the last, narrow thrust.
      for(const side of [-1,1]){
        const curl=Array.from({length:18},(_,i)=>{
          const u=i/17;
          return [tip*(.12+.88*u),side*Math.sin(u*8-t*5)*(1-u)*10];
        });
        line(c,curl,side>0?'#89c7e2':'#efdc9f',1.55);
      }
      spark(c,tip+1,-1,8*bright,'#e2faff');
    }
  }
  function tiger(c,{angle,reach,t,level}) {
    // A translucent face gathers at the weapon before the independent impact effect.
    if(t>.56)return;
    const progress=t/.56,alpha=.19+progress*.37,w=19+level*3+progress*8;
    spirit(c,2,Math.cos(angle)*reach*.18,Math.sin(angle)*reach*.18-9,w,w,0,alpha);
  }
  function roar(c,{x,y,angle,reach,level=1,t,partIndex=0,branches=1}) {
    if(t>=1)return;
    c.save();c.translate(x,y);c.lineJoin='round';
    const nx=Math.cos(angle),ny=Math.sin(angle),travel=Math.min(1,t*4.5);
    const fade=Math.min(1,(1-t)*3.0);
    const center=reach*(.28+Math.min(1,t*2)*.32);
    const width=(36+level*6)*(.80+Math.min(1,t*5)*.20);
    const cx=nx*center,cy=ny*center-9;
    c.globalAlpha*=fade;
    for(let j=0;j<branches;j++){
      const theta=angle+(j-(branches-1)/2)*.32,along=[Math.cos(theta),Math.sin(theta)],side=[-along[1],along[0]];
      const path=[];
      for(let i=0;i<9;i++){
        const distance=(.09+i*.106)*reach*(.36+travel*.64);
        const offset=i===0?0:(i%2===0?-1:1)*(2.0+Math.sin(i*3.3+j)*2.0);
        path.push([along[0]*distance+side[0]*offset,along[1]*distance+side[1]*offset]);
      }
      line(c,path,'#412c36',5.2);line(c,path,'#b3532c',3.0);line(c,path,'#ffd376',1.35);
      if(t<.44){const [px,py]=path[path.length-1];spark(c,px,py,3.7*(1-t),'#fff0bb');}
    }
    // Debris is ejected to the sides, leaving the shadowed tiger mask legible.
    for(let i=0;i<6+level*2;i++){
      const a=i*2.4+partIndex*.3,travel=(9+((i*19)%24))*(.4+t),lift=Math.sin(Math.PI*t)*(6+(i%4)*3);
      const xx=cx+Math.cos(a)*travel,yy=cy+5+Math.sin(a)*travel*.65-lift;
      const k=1.3+(i%3)*.55;
      shape(c,[[xx-k,yy],[xx,yy-k*1.6],[xx+k,yy-k],[xx+k*.75,yy+k]],'#98806a','#4b3c38');
      line(c,[[xx-k,yy],[xx,yy-k*1.6],[xx+k,yy-k]],'#e5b681',.8);
    }
    if(t<.24){ellipse(c,cx,cy+6,6+t*35,2+t*12,'rgba(255,202,105,.60)');spark(c,cx,cy+6,8*(1-t/.24),'#fff2b9');}
    spirit(c,2,cx,cy,width,width,0,.94);
    c.restore();
  }
  function skill(c,data) {
    c.save();c.translate(round(data.x),round(data.y));c.imageSmoothingEnabled=false;c.lineJoin='round';
    if(data.type==='arc'){
      if(data.kind==='guanyu')jade(c,data);
      else poleSweep(c,data);
    }else if(data.type==='thrust'){
      if(data.kind==='zhaoyun')swallow(c,data);
      else{
        c.rotate(data.angle);c.globalAlpha*=Math.sin(data.t*Math.PI);
        const tip=data.reach,shaft=Math.max(4,tip-29);
        shape(c,[[shaft,-4],[tip-8,-2],[tip,0],[tip-9,3],[shaft,5],[shaft+9,.5]],'#d99764');
        line(c,[[shaft+3,1],[tip-10,-1],[tip,0]],'#fff0be',1.4);
      }
    }else if(data.type==='smash'&&data.kind==='zhangfei'&&!data.echoMark)tiger(c,data);
    c.restore();
  }
  function impact(c,{x,y,angle=0,kind,t,heavy=false}){
    if(t>=1)return;
    const hurt=kind==='hurt',guard=kind==='guard',evade=kind==='evade',thrust=kind==='thrust',smash=kind==='smash';
    const pale=evade?'#d4faff':hurt?'#fff0d4':guard?'#f8ffff':thrust?'#f0fcff':'#fff3c0';
    const edge=evade?'#83d7ff':hurt?'#ff715b':guard?'#99d7ec':thrust?'#8acded':'#eda34e';
    const dark=hurt?'#93413b':guard||thrust||evade?'#3a7891':'#9b6840';
    const weight=heavy||smash?1.35:1,burst=1-(1-t)**3;
    c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=Math.min(1,(1-t)*2.6);
    if(evade){
      for(let i=0;i<3;i++){
        const z=i-1,s=5+t*10;
        c.beginPath();c.moveTo(-s-3,z*5+2);
        c.quadraticCurveTo(1,z*5-5,s+4,z*5-1);
        c.strokeStyle=i===1?pale:edge;c.lineWidth=1.7-i*.2;c.stroke();
      }
      c.restore();return;
    }
    // Curved strokes fan from the contact normal. Armour sends a short cold
    // shower; a lance carries its sparks forwards; a heavy blow throws chips.
    const rays=guard?6:hurt?7:smash?8:5;
    for(let i=0;i<rays;i++){
      const a=(i-(rays-1)/2)*(thrust?.29:.53)+(i%2?.08:-.06);
      const r=(9+(i*7)%11)*weight,dx=Math.cos(a),dy=Math.sin(a);
      const end=(.24+burst*.85)*r,tail=end-(1-t)*r*.50;
      const bend=(i%2?1:-1)*1.3*weight;
      const px=dx*end,py=dy*end+t*t*(smash?7:3);
      const half=(1.55-t*.75)*weight;
      shape(c,[[px,py],[dx*tail-dy*half,dy*tail+dx*half],[dx*(tail-2)-dy*bend,dy*(tail-2)+dx*bend],
        [dx*tail+dy*half,dy*tail-dx*half]],i%2?edge:pale);
      if(smash&&i%2===0){
        const xx=px+dx*2,yy=py+dy*2+3*t;
        shape(c,[[xx-1.8,yy],[xx,yy-2.6],[xx+2.2,yy-.4],[xx+.8,yy+1.7]],dark);
      }
    }
    if(t<.43){
      const q=(1-t/.43)*weight;
      c.save();c.scale(q,q);
      shape(c,[[-8,-2],[-1,-2],[0,-8],[2,-2],[8,0],[2,1],[-1,7],[-2,2],[-8,3],[-4,0]],pale);
      c.restore();
    }
    if(hurt||guard){
      c.save();c.strokeStyle=edge;c.lineWidth=(1-t)*2+.4;c.beginPath();
      c.ellipse(-3,0,3+burst*4,6+burst*8,0,.54*Math.PI,1.48*Math.PI);c.stroke();c.restore();
    }
    c.restore();
  }
  window.BattleArt=Object.freeze({unit,weapon,archer,arrow,techniqueTrail,shout,halberdField,skill,roar,dragonfall,faultMark,impact,ready});
})();
