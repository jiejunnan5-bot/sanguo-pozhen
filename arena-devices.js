/* Mechanical fixtures for the three duels. Coordinates and hit areas use the arena floor. */
(() => {
  'use strict';
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),tau=Math.PI*2;
  const iron='#41444a',ironLight='#a5a29a',outline='#342b2b',timber='#815237',grain='#bd8958';
  function path(c,points,fill,stroke,width=1){
    c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));
    if(fill){c.closePath();c.fillStyle=fill;c.fill();}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
  }
  function box(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
  function stone(c,x,y,w){
    path(c,[[x-w,y-3],[x-3,y-7],[x+w,y-4],[x+w,y],[x+2,y+4],[x-w,y+1]],'#5f5b57',outline);
    path(c,[[x-w,y-3],[x-3,y-7],[x+w,y-4],[x+1,y]],'#a09580','#726c62');
  }
  function timberPost(c,x,y,h){
    stone(c,x,y,8);box(c,x-4,y-h,9,h-2,outline);box(c,x-3,y-h,6,h-3,timber);
    box(c,x-2,y-h+3,1,h-9,grain);
    for(const offset of [6,h-9]){box(c,x-5,y-h+offset,11,4,iron);box(c,x-4,y-h+offset,7,1,ironLight);}
  }
  function plate(c,x,y,held){
    const top=y+(held?1:0);
    path(c,[[x-12,top],[x-5,top-5],[x+12,top-3],[x+5,top+4]],held?'#705f49':'#a38557','#453b35');
    path(c,[[x-8,top],[x-4,top-3],[x+6,top-2]],null,'#cab389');
    for(const dx of [-3,1,5])path(c,[[x+dx-2,top+1],[x+dx+1,top-1]],null,'#554d42');
  }
  function wheel(c,x,y,spin){
    stone(c,x,y,11);timberPost(c,x,y-2,14);
    c.save();c.translate(x,y-13);c.scale(1,.80);c.rotate(spin);
    const ring=Array.from({length:9},(_,i)=>[Math.cos(i*tau/8)*9,Math.sin(i*tau/8)*9]);
    path(c,ring,null,outline,4);path(c,ring,null,'#ad8350',2);
    for(let j=0;j<4;j++){const a=(j+.25)*tau/4;path(c,[[0,0],[Math.cos(a)*9,Math.sin(a)*9]],null,grain,2);}
    box(c,-2,-2,4,4,'#dfc088');box(c,7,-3,4,3,ironLight);c.restore();
  }
  const makeTarget=(id,name,x,y,r)=>({id,name,x,y,r,hp:1});
  const nearPlate=(p,x,y)=>Math.abs(p.x-x)<=11&&Math.abs(p.y-y)<=6;
  function inside(p,b){
    const r=p.r||7;
    return p.x>=b.x-r*.6&&p.x<=b.x+b.w+r*.6&&p.y>=b.y-r*.6&&p.y<=b.y+b.h+r*.6;
  }
  function dropAcross(system,bodies,b,kind,api){
    for(const body of bodies){
      if(!inside(body,b))continue;
      const bottom=body.y>b.y+b.h/2,r=(body.r||8)+2,dy=(bottom?b.y+b.h+r:b.y-r)-body.y;
      api.hit(body,kind,bottom?Math.PI/2:-Math.PI/2);
      if(body.hp>0){api.push(body,0,dy,kind);if(body.kind)api.stagger(body,kind);}
    }
    system.obstacles.push(b);system.revision++;
  }
  function gate(system){
    const lever=makeTarget('winch','绞盘',214,190,10),base={x:242,y:165,w:103,h:10};
    const pad={x:294,y:171};
    for(const x of [239,349])system.obstacles.push({x:x-3,y:169,w:6,h:6});
    let stage='raised',time=0,stepped=false;
    const fire=()=>{if(stage!=='raised')return false;stage='rattle';time=0;lever.hp=0;return true;};
    system.targets=[lever];
    system.strike=t=>t===lever&&fire();
    system.update=(dt,p,foes,api)=>{
      time+=dt;
      const bodies=[p,...foes].filter(v=>v.hp>0);
      const occupied=bodies.some(v=>nearPlate(v,pad.x,pad.y));
      if(occupied&&!stepped)fire();stepped=occupied;
      if(stage==='rattle'){
        if(time<=dt)api.sound('gate-chain');
        if(time>=.88){stage='down';time=0;dropAcross(system,bodies,base,'gate',api);api.sound('gate-impact');}
      }else if(stage==='down'&&time>=1.28){
        system.obstacles.splice(system.obstacles.indexOf(base),1);system.revision++;stage='lifting';time=0;
      }else if(stage==='lifting'&&time>=1.65){stage='raised';time=0;lever.hp=1;}
    };
    system.drawGround=c=>{
      const{x,y,w,h}=base;
      path(c,[[lever.x+4,lever.y-10],[lever.x+13,lever.y-12],[x-7,y+1],[x-5,y-19]],null,'#3a3332',2);
      for(let j=0;j<6;j++)box(c,lever.x+6+j*3,lever.y-10-j*2,2,1,'#99816d');
      box(c,x,y+3,w,3,'#484044');box(c,x,y+2,w,1,'#aaa08b');
      plate(c,pad.x,pad.y,stepped||stage==='rattle');
      if(stage==='rattle'){
        const spread=2+5*time/.88;
        path(c,[[x,y+4-spread],[x+w,y+4-spread],[x+w+3,y+h+spread],[x-1,y+h+spread]],'rgba(61,35,35,.48)');
        for(let i=5;i<w;i+=10)path(c,[[x+i-2,y+h-1],[x+i,y+h+2],[x+i+2,y+h-1]],null,'#dfac79');
      }
    };
    system.props=[
      {depth:lever.y,draw:c=>wheel(c,lever.x,lever.y,stage==='raised'?0:time*(stage==='lifting'?-5:5))},
      {depth:175,draw:c=>{
        const x=base.x,y=172,w=base.w;
        timberPost(c,x-3,y,45);timberPost(c,x+w+3,y,45);
        const fall=stage==='down'?1:stage==='rattle'?Math.max(0,(time-.64)/.24)**2:stage==='lifting'?1-clamp(time/.85,0,1):0;
        const tip=y-25+fall*25,jitter=stage==='rattle'&&time<.64?Math.sin(time*57)*.9:0;
        c.save();c.translate(jitter,0);
        c.beginPath();c.rect(x-1,y-43,w+2,47);c.clip();
        for(let i=4;i<w;i+=10){
          path(c,[[x+i-2,tip-33],[x+i+2,tip-33],[x+i+2,tip-3],[x+i,tip+2],[x+i-2,tip-3]],'#60666a',outline);
          box(c,x+i-1,tip-30,1,26,'#a3a9a7');
        }
        for(const h of [9,21]){box(c,x,tip-h,w,4,'#45464a');box(c,x+1,tip-h,w-2,1,'#93928b');}
        c.restore();
        box(c,x-10,y-46,w+20,7,outline);box(c,x-9,y-45,w+18,4,timber);box(c,x-7,y-45,w+14,1,grain);
        for(const xx of [x+4,x+w-5]){box(c,xx-2,y-47,5,8,iron);box(c,xx-1,y-45,2,2,ironLight);}
        if(stage==='rattle'&&time<.76)for(let i=0;i<6;i++)box(c,x+9+i*16,y-38+((time*45+i*7)%23),1.6,2,'#bfaa8f');
      }}
    ];
  }
  function water(system){
    const x=83,y=150,right=505,h=31,lever=makeTarget('sluice','水闸扳轮',90,142,10);
    const pad={x:235,y:165};
    let stage='still',time=0,stepped=false,clock=0,stopped=new Set();
    const fire=()=>{if(stage!=='still')return false;stage='warn';time=0;lever.hp=0;return true;};
    const band=()=>[x+clamp((time-2.1)*310,0,right-x),x+clamp(time*310,0,right-x)];
    system.targets=[lever];system.strike=t=>t===lever&&fire();
    for(const [xx,yy] of [[438,161],[464,174]])system.obstacles.push({x:xx-4,y:yy-3,w:8,h:6});
    system.update=(dt,p,foes,api)=>{
      time+=dt;clock+=dt;
      const bodies=[p,...foes].filter(v=>v.hp>0),occupied=bodies.some(v=>nearPlate(v,pad.x,pad.y));
      if(occupied&&!stepped)fire();stepped=occupied;
      if(stage==='warn'){
        if(time<=dt)api.sound('sluice-open');
        if(time>=.64){stage='flow';time=0;stopped.clear();api.sound('flood');}
      }else if(stage==='flow'){
        const [from,to]=band();
        for(const body of bodies){
          if(body.x<from||body.x>to||body.y<y||body.y>y+h)continue;
          const dx=139*dt,actual=api.push(body,dx,0,'water');
          if(actual<dx*.5&&!stopped.has(body)&&(body.kind==='zhangliao'||body.kind==='rider')){
            stopped.add(body);api.stagger(body,'water');api.sound('guard-block');
          }
        }
        if(from>=right){stage='drain';time=0;}
      }else if(stage==='drain'&&time>=2.6){stage='still';time=0;lever.hp=1;}
    };
    system.drawGround=c=>{
      // Uneven flagstone sills and exposed gravel remain visible through the ford.
      path(c,[[x-4,y+1],[x+22,y-2],[right-18,y],[right+5,y+2],[right+3,y+h-1],[right-15,y+h+1],[x+15,y+h+2],[x-4,y+h-2]],'rgba(35,54,62,.40)');
      for(let row=0;row<2;row++){
        for(let i=0;i<18;i++){
          const xx=x-2+i*24,yy=y+row*h-1+((i*7+row)%3)-1;
          const wide=18+(i*11%5);
          path(c,[[xx,yy],[xx+wide,yy-1],[xx+wide+2,yy+1],[xx+2,yy+3]],i%3?'#737c79':'#626d70','#444d51');
          box(c,xx+3,yy,wide*.6,1,'#a3a7a0');
        }
      }
      for(let i=0;i<28;i++){
        const xx=x+8+(i*79%405),yy=y+5+(i*7%21);
        box(c,xx,yy,2+i%4,1,i%3?'#61747a':'#899493');
      }
      const [from,to]=band();
      if(stage==='warn'||stage==='flow'){
        const end=stage==='warn'?x+15+time*12:to,begin=stage==='warn'?x:from;
        c.save();c.beginPath();c.rect(begin,y,Math.max(0,end-begin),h);c.clip();
        const top=[],bottom=[];
        for(let n=0;n<=37;n++){
          const xx=x+n*12,offset=Math.sin(n*1.7-clock*4)*1.4;
          top.push([xx,y+2+offset]);bottom.push([xx,y+h-1+offset]);
        }
        path(c,top.concat(bottom.reverse()),'rgba(53,114,134,.70)');
        // Several crossing tongues of reflected light make the direction legible.
        for(let i=0;i<10;i++){
          const xx=x+((i*83+clock*(48+i%3*10))%(right-x+91))-60,yy=y+7+(i*13%18);
          path(c,[[xx-3,yy],[xx+13,yy-2],[xx+36,yy-1],[xx+52,yy-2],[xx+39,yy+1],[xx+7,yy+2]],i%2?'rgba(96,162,176,.72)':'rgba(119,165,169,.48)');
        }
        for(let i=0;i<50;i++){
          const xx=x+((i*67+clock*(96+i%4*16))%(right-x+18))-9,yy=y+4+(i*13%24);
          path(c,[[xx,yy+1],[xx+4,yy],[xx+11+i%6,yy]],null,i%3?'#8fbac3':'#d0e5db',1);
        }
        for(const b of system.obstacles){
          const xx=b.x+b.w/2,yy=b.y+b.h/2;
          for(let j=0;j<2;j++)path(c,[[xx-6+j*2,yy-1],[xx-3,yy-4-j],[xx+3,yy-5-j],[xx+9+j*4,yy-3],[xx+18+j*3,yy-1]],null,j?'#9cc1c8':'#d6e3dd');
        }
        if(end<right)for(let i=0;i<h;i+=4)box(c,end-5-(i%3),y+i,6,2,'#d2e7df');
        c.restore();
      }
      plate(c,pad.x,pad.y,stepped);
    };
    system.props=[{depth:y+h,draw:c=>{
      for(const yy of [y+2,y+h])timberPost(c,x,yy,23);
      const shift=stage==='flow'?-12:stage==='warn'?-time*13:0;
      for(let i=0;i<3;i++)path(c,[[x-3,y-14+shift+i*5],[x+2,y+h-14+shift+i*5]],null,i===0?grain:timber,4);
      wheel(c,lever.x,lever.y,stage==='warn'?time*6:stage==='flow'?3:0);
    }},...system.obstacles.map(b=>({depth:b.y+b.h,draw:c=>{
      const xx=b.x+b.w/2,yy=b.y+b.h/2;timberPost(c,xx,yy,15);
      for(let i=0;i<3;i++)box(c,xx-4,yy-12+i*2,9,1,i%2?'#746448':'#c3aa7b');
    }}))];
  }
  function beams(system){
    const entries=[
      {target:makeTarget('eastBeam','东梁柱楔',195,132,11),sign:1,length:105},
      {target:makeTarget('westBeam','西梁柱楔',386,248,11),sign:-1,length:111}
    ];
    for(const b of entries){
      b.stage='standing';b.time=0;
      const t=b.target;
      t.baseBounds={x:t.x-4,y:t.y-3,w:8,h:6};
      system.obstacles.push(t.baseBounds);
      b.bounds={x:b.sign>0?t.x:t.x-b.length,y:t.y-5,w:b.length,h:11};
    }
    system.targets=entries.map(b=>b.target);
    system.strike=t=>{
      const b=entries.find(b=>b.target===t);
      if(!b||b.stage!=='standing')return false;
      b.stage='falling';b.time=0;t.hp=0;return true;
    };
    system.update=(dt,p,foes,api)=>{
      for(const b of entries){
        if(b.stage==='standing')continue;
        b.time+=dt;
        if(b.stage==='falling'){
          if(b.time<=dt)api.sound('beam-crack');
          if(b.time>=1.18){
            b.stage='fallen';b.time=0;
            dropAcross(system,[p,...foes].filter(v=>v.hp>0),b.bounds,'beam',api);
            api.sound('beam-fall');
          }
        }
      }
    };
    system.drawGround=c=>{
      for(const b of entries){
        const {x,y}=b.target,s=b.sign,w=b.length;
        if(b.stage==='standing'){
          path(c,[[x-4,y],[x+3,y+3],[x+20,y-9],[x+19,y-12]],'rgba(22,20,26,.28)');
          stone(c,x,y,12);continue;
        }
        if(b.stage==='falling'){
          const t=clamp(b.time/1.18,0,1);
          path(c,[[x,y-4],[x+s*w,y-8],[x+s*(w+2),y+8],[x,y+5]],'rgba(32,24,25,.56)');
          for(let i=0;i<4;i++){
            const xx=x+s*(25+i*23),dy=((t*27+i*5)%9);
            path(c,[[xx,y-5],[xx+s*4,y],[xx,y+4]],null,'#c09467');
            path(c,[[xx-2,y-25+dy],[xx+2,y-24+dy],[xx+3,y-22+dy],[xx,y-22+dy]],'#b58972');
          }
        }
        if(b.stage==='fallen'&&b.time<.5){
          for(let i=0;i<10;i++){
            const xx=x+s*(i*11+3),dy=(i%2?1:-1)*(2+b.time*16);
            box(c,xx,y+dy,3,2,'#b09b86');
          }
        }
      }
    };
    system.props=entries.map(b=>({depth:b.target.y+7,draw:c=>{
      const {x,y}=b.target;
      stone(c,x,y,11);
      const t=b.stage==='standing'?0:b.stage==='fallen'?1:clamp((b.time-.52)/.66,0,1)**2;
      const tilt=t*Math.PI/2,dx=b.sign*Math.sin(tilt)*b.length,dy=-Math.cos(tilt)*51;
      const mag=Math.hypot(dx,dy),nx=-dy/mag*5,ny=dx/mag*5;
      const at=(h,w)=>[x+dx*h+nx*w,y+dy*h+ny*w];
      path(c,[at(0,-1),at(1,-1),at(1,1),at(0,1)],'#8b4437',outline,2);
      path(c,[at(.02,-.8),at(.97,-.8)],null,'#592f32',2);
      path(c,[at(.06,.45),at(.94,.45)],null,'#b06a47',2);
      const bands=b.stage==='fallen'?[.14,.52,.89]:[.14,.83];
      for(const f of bands){
        const xx=x+dx*f,yy=y+dy*f;
        path(c,[[xx-nx,yy-ny],[xx+nx,yy+ny]],null,iron,4);
        path(c,[[xx-nx*.8,yy-ny*.8],[xx+nx*.25,yy+ny*.25]],null,ironLight,1);
      }
      const endX=x+dx,endY=y+dy;
      if(b.stage!=='fallen'){
        // Stepped brackets carry a tiled eave. Its silhouette turns with the failing post.
        path(c,[at(.75,-.8),at(.81,-.8),at(.88,-2.25),at(.97,-2.25),at(.92,-1.15),at(.88,-.8)],'#a46a3e',outline);
        path(c,[at(.75,.8),at(.81,.8),at(.88,2.25),at(.97,2.25),at(.92,1.15),at(.88,.8)],'#b38149',outline);
        path(c,[at(.92,-2.45),at(.92,2.45),at(1.01,2.45),at(1.01,-2.45)],'#90483a',outline);
        path(c,[at(1.01,-2.9),at(1.01,2.9),at(1.11,2.9),at(1.10,2.30),at(1.07,1.75),at(1.07,-1.75),at(1.10,-2.30),at(1.11,-2.9)],'#58606a',outline);
        path(c,[at(1.02,-2.85),at(1.02,2.85)],null,'#cea46a',1);
        for(const w of [-2,-1,0,1,2])path(c,[at(1.05,w),at(1.09,w-.18)],null,'#8c8c89',1);
      }else{
        path(c,[[endX-nx*1.5,endY-ny*1.5],[endX+nx*1.5,endY+ny*1.5]],null,'#654538',5);
      }
      if(b.stage==='standing')path(c,[[x-8,y-6],[x-1,y-8],[x-1,y-4],[x-8,y-3]],'#d4ab75',outline);
      if(b.stage==='fallen')path(c,[[x-4,y],[x-5,y-9],[x-2,y-6],[x,y-10],[x+2,y-5],[x+4,y-7],[x+4,y+1]],'#a17858',outline);
      if(b.stage==='fallen'){
        for(let i=0;i<9;i++){
          const xx=x+b.sign*(6+i*12),yy=y+(i%2?1:-1)*(7+(i*3%5));
          path(c,[[xx-2,yy+1],[xx,yy-2],[xx+4+(i%3),yy-1],[xx+2,yy+2]],i%3?'#946d55':'#9b8477','#5b4a46');
        }
        for(let i=0;i<3;i++)path(c,[[x+b.sign*(b.length-8),y+i*2-2],[endX+b.sign*(4+i*2),y+i*2-4]],null,'#c58f5e');
      }
    }}));
  }
  function create(room){
    if(room!==3&&room!==6&&room!==9)return null;
    const system={targets:[],props:[],obstacles:[],revision:0};
    if(room===3)gate(system);else if(room===6)water(system);else beams(system);
    // Let an already moving gate lift, a flood drain, or a beam settle after victory.
    // Empty fixtures cannot arm a plate or hurt the general collecting the chest.
    const vacant={hp:0},noFoes=[];
    system.settle=(dt,api)=>system.update(dt,vacant,noFoes,api);
    return system;
  }
  window.ArenaDevices=Object.freeze({create});
})();
