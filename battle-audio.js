/* 三国破阵 · 原创战场录音与动作音效。媒体和乐器均随游戏离线提供。 */
(() => {
  'use strict';
  const cues = {
    dawn: '晓营点兵', river: '江渡飞羽', fire: '关山烽火',
    hua: '汜水擂鼓', liao: '渡口逐骑', lu: '虎牢无双'
  };
  function cueFor(room, isBoss) {
    return (isBoss && ({3:'hua', 6:'liao', 9:'lu'})[room]) ||
      (room <= 3 ? 'dawn' : room <= 6 ? 'river' : 'fire');
  }
  const local = location.protocol === 'file:';
  const vorbis = Boolean(document.createElement('audio').canPlayType('audio/ogg; codecs="vorbis"'));
  const foleyScript=document.querySelector('script[src*="/foley.js"]');
  const asset = (name,format=vorbis?'ogg':'mp3') => 'assets/audio/' + name + '.' + format;
  const musicLevel=.42;
  const decay = {
    slash:.105, thrust:.10, smash:.14, hit:.074, hurt:.22, down:.13,
    coins:.16, step:.15, 'boss-warn':.7, clear:.3, buy:.1, heart:.15,
    'enemy-ready':.40,'enemy-swing':.19,'enemy-smash':.27,'enemy-arrow':.15,
    'hit-slash':.063,'hit-thrust':.044,'hit-smash':.09,'guard-block':.14,
    stagger:.24,evade:.30
  };
  const pitch = n => 440 * Math.pow(2,(n-69)/12);
  let primed=null, activePrime=null;

  function newContext() {
    const AC=window.AudioContext||window.webkitAudioContext;
    return AC ? new AC({latencyHint:'interactive'}) : null;
  }
  function wake(ctx) {
    if(!ctx||ctx.state==='running'||ctx.state==='closed')return;
    // Start a silent frame inside the trusted event as well as resuming. Some
    // touch browsers grant their first playback permission only at touch release.
    ctx.resume().catch(()=>{});
    const ping=ctx.createBufferSource();
    ping.buffer=ctx.createBuffer(1,1,ctx.sampleRate);ping.connect(ctx.destination);
    ping.onended=()=>ping.disconnect();ping.start();
  }
  function prime() {
    if(activePrime){activePrime();return;}
    try {
      if(!primed||primed.state==='closed')primed=newContext();
      wake(primed);
    }catch{ /* Audio may be unavailable until the next trusted gesture. */ }
  }

  function create({enabled=true}={}) {
    let ctx, main, scoreBus, fxBus, noiseBuffer, foley, foleyClips;
    let mediaOnly=false;
    let allowed=Boolean(enabled), paused=false, unlocked=false, ended=false, disposed=false;
    let wanted='', loading='', generation=0, pauseTimer=0, current=null, cueRoot=50;
    const voices=new Set(), recent=new Map(), decoded=new Map(), pending=new Map();
    const audible=()=>allowed && !paused && !disposed;
    const ramp=(param,target,seconds)=>{
      const now=ctx.currentTime;
      if(typeof param.cancelAndHoldAtTime==='function')param.cancelAndHoldAtTime(now);
      else {param.cancelScheduledValues(now);param.setValueAtTime(param.value,now);}
      param.linearRampToValueAtTime(target,now+seconds);
    };
    function loadFoley() {
      const bank=window.CombatFoley;
      if(!bank||!ctx||disposed)return;
      try{
        const raw=atob(bank.pcm),buffer=ctx.createBuffer(1,raw.length/2,bank.rate);
        const frames=buffer.getChannelData(0);
        for(let i=0;i<frames.length;i++){
          const sample=raw.charCodeAt(2*i)|(raw.charCodeAt(2*i+1)<<8);
          frames[i]=(sample>=32768?sample-65536:sample)/32768;
        }
        foley=buffer;
        foleyClips=bank.clips;
      }catch{ /* Synthesized combat sounds remain available. */ }
    }
    function init() {
      if(ctx||disposed||mediaOnly)return;
      ctx=primed&&primed.state!=='closed'?primed:newContext();primed=null;
      if(!ctx)return;
      const limiter=ctx.createDynamicsCompressor();
      limiter.threshold.value=-7;limiter.knee.value=6;limiter.ratio.value=5;
      limiter.attack.value=.005;limiter.release.value=.13;
      // Catch overlapping spear, armor and body transients after the compressor.
      const ceiling=ctx.createWaveShaper(),curve=new Float32Array(4097);
      for(let i=0;i<curve.length;i++){
        const x=2*i/(curve.length-1)-1,a=Math.abs(x);
        curve[i]=a<=.72?x:Math.sign(x)*(.72+.22*Math.tanh((a-.72)/.22));
      }
      ceiling.curve=curve;
      main=ctx.createGain();main.gain.value=audible()?.94:0;
      scoreBus=ctx.createGain();scoreBus.gain.value=musicLevel;
      fxBus=ctx.createGain();fxBus.gain.value=.94;
      scoreBus.connect(main);fxBus.connect(main);main.connect(limiter);
      limiter.connect(ceiling);ceiling.connect(ctx.destination);
      // One reusable noise source. An independent read offset gives each impact a new grain.
      const frames=Math.ceil(ctx.sampleRate*1.12);
      noiseBuffer=ctx.createBuffer(1,frames,ctx.sampleRate);
      const values=noiseBuffer.getChannelData(0);
      for(let i=0;i<frames;i++)values[i]=Math.random()*2-1;
      ctx.onstatechange=()=>{
        if(ctx.state!=='running'||!audible())return;
        for(const [id,stamp] of pending){if(performance.now()-stamp<220)play(id);}
        pending.clear();sync();
      };
      if(window.CombatFoley)loadFoley();
      else foleyScript?.addEventListener('load',loadFoley,{once:true});
    }
    function disposeVoice(v) {
      if(!voices.delete(v))return;
      if(v.timer)clearInterval(v.timer);
      if(v.audio){v.audio.pause();v.audio.removeAttribute('src');v.audio.load();}
      if(v.source){try{v.source.stop();}catch{}v.source.disconnect();v.bus.disconnect();}
      if(v===current)current=null;
    }
    function fade(v,to,seconds) {
      if(!v)return;
      if(v.timer){clearInterval(v.timer);v.timer=0;}
      if(v.source) {
        ramp(v.bus.gain,to,seconds);
        if(to===0) {
          v.source.onended=()=>disposeVoice(v);
          try{v.source.stop(ctx.currentTime+seconds+.015);}catch{}
        }
        return;
      }
      const begin=performance.now(),start=v.level;
      function step() {
        const t=Math.min(1,(performance.now()-begin)/(seconds*1000));
        v.level=start+(to-start)*t;
        v.audio.volume=audible()?v.level*musicLevel:0;
        if(t===1){clearInterval(v.timer);v.timer=0;if(to===0)disposeVoice(v);}
      }
      v.timer=setInterval(step,24);step();
    }
    function swap(v) {
      const old=current;current=v;voices.add(v);
      if(old)fade(old,0,.52);
      fade(v,1,old?.56:.28);
    }
    function mediaFallback(id,format) {
      // Browser file origins restrict fetch. Direct media playback keeps the
      // double-clickable edition self-contained, including overlapping fades.
      const media=new Audio(asset(id,format));media.loop=true;media.preload='auto';media.volume=0;
      const v={audio:media,id,level:0,timer:0};
      swap(v);
      if(audible())media.play().catch(()=>{ /* unlock() retries after the next gesture */ });
    }
    async function sync() {
      if(!wanted||!unlocked||!audible()||ended||current?.id===wanted||loading===wanted)return;
      const id=wanted, ticket=++generation;loading=id;
      try {
        if(local||!ctx){if(ticket===generation)mediaFallback(id);return;}
        let buffer=decoded.get(id);
        if(!buffer){
          const response=await fetch(asset(id));
          if(!response.ok)throw Error('录音载入失败');
          buffer=await ctx.decodeAudioData(await response.arrayBuffer());
          if(ticket!==generation||disposed)return;
          decoded.set(id,buffer);
          if(decoded.size>2)decoded.delete(decoded.keys().next().value);
        }
        if(ticket!==generation||!audible()||ended||id!==wanted)return;
        const source=ctx.createBufferSource(), bus=ctx.createGain();
        source.buffer=buffer;source.loop=true;bus.gain.value=0;
        source.connect(bus);bus.connect(scoreBus);source.start();
        swap({source,bus,id,timer:0});
      } catch {
        if(ticket===generation&&audible()&&!ended&&wanted===id)mediaFallback(id,'mp3');
      } finally {if(ticket===generation)loading='';}
    }
    function output() {
      clearTimeout(pauseTimer);
      if(ctx && ctx.state!=='closed') {
        if(audible()){
          ctx.resume().then(sync).catch(()=>{});
          ramp(main.gain,.94,.045);
        }else{
          ramp(main.gain,0,.035);
          pauseTimer=setTimeout(()=>{if(ctx&&!audible()&&!disposed)ctx.suspend().catch(()=>{});},50);
        }
      }
      for(const v of voices)if(v.audio){
        v.audio.volume=audible()?v.level*musicLevel:0;
        if(audible())v.audio.play().catch(()=>{});else v.audio.pause();
      }
      if(audible())sync();
    }
    function unlock() {
      if(disposed)return;
      unlocked=true;
      if(!allowed)return;
      try{init();}catch{
        // Discard an incomplete graph so combat and pause can use the media fallback.
        const failed=ctx;
        mediaOnly=true;
        ctx=main=scoreBus=fxBus=noiseBuffer=foley=null;
        if(failed){
          failed.onstatechange=null;
          try{failed.close().catch(()=>{});}catch{}
        }
      }
      try{if(audible())wake(ctx);output();}catch{sync();}
    }
    function primeRun(){
      if(!allowed||paused||disposed)return;
      if(!ctx||ctx.state!=='running')unlock();
      else if(current?.audio?.paused&&audible())current.audio.play().catch(()=>{});
    }
    activePrime=primeRun;
    function setStage(room,boss=false) {
      if(disposed||ended)return;
      const next=cueFor(room,boss);cueRoot=({dawn:50,river:52,fire:45,hua:38,liao:43,lu:40})[next];
      if(wanted!==next){wanted=next;generation++;loading='';}
      sync();
    }
    function setEnabled(v) {
      if(disposed)return;
      allowed=Boolean(v);
      if(allowed)unlock();else output();
    }
    function pause(v) {
      if(disposed||paused===Boolean(v))return;
      paused=Boolean(v);output();
    }

    // SFX combine a short moving noise band, a pitched resonant body and metal overtones.
    function tone(t,freq,end,len,amp,type='sine',attack=.005) {
      const osc=ctx.createOscillator(),g=ctx.createGain();
      osc.type=type;osc.frequency.setValueAtTime(freq,t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(18,end),t+len);
      g.gain.setValueAtTime(.00015,t);g.gain.exponentialRampToValueAtTime(amp,t+Math.min(attack,len*.38));
      g.gain.exponentialRampToValueAtTime(.0001,t+len);
      osc.connect(g);g.connect(fxBus);osc.start(t);osc.stop(t+len+.01);
      osc.onended=()=>{osc.disconnect();g.disconnect();};
    }
    function air(t,lo,hi,q,len,amp,attack=.008) {
      const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
      src.buffer=noiseBuffer;src.loop=true;f.type='bandpass';f.Q.value=q;
      f.frequency.setValueAtTime(lo,t);f.frequency.exponentialRampToValueAtTime(hi,t+len);
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(amp,t+Math.min(attack,len*.36));
      g.gain.exponentialRampToValueAtTime(.0001,t+len);
      src.connect(f);f.connect(g);g.connect(fxBus);
      src.start(t,Math.random()*.75);src.stop(t+len+.006);src.onended=()=>{src.disconnect();f.disconnect();g.disconnect();};
    }
    function bell(t,n,len,vol) {
      const f=pitch(n);
      tone(t,f*1.009,f,len,vol);tone(t,f*2.82,f*2.80,len*.42,vol*.23);
      tone(t,f*3.96,f*3.95,len*.27,vol*.14);
    }
    function drum(t,start,vol) {
      tone(t,start*1.65,start*.89,.35,vol,'sine',.002);
      tone(t,start*2.61,start*1.73,.11,vol*.32,'triangle');
      air(t,1200,220,.65,.09,vol*.55,.001);
    }
    function slash(t,v=1) {
      air(t,720,3500,.8,.17,.34*v,.038);
      air(t+.047,2700,920,.65,.14,.17*v,.012);
      tone(t+.05,655,385,.14,.046*v,'triangle',.004);
    }
    function thrust(t,v=1) {
      air(t,1000,4600,1.25,.105,.30*v,.025);
      tone(t+.033,1120,630,.081,.07*v,'triangle',.003);
      tone(t+.047,2320,1580,.064,.028*v);
    }
    function smash(t,v=1) {
      air(t,620,1230,.8,.13,.24*v,.036);
      drum(t+.10,95,.27*v);air(t+.11,1350,440,.6,.18,.23*v);
    }
    function sample(id,t,level=1) {
      const clip=foleyClips?.[id];
      if(!clip)return false;
      const source=ctx.createBufferSource(),levelNode=ctx.createGain(),rate=foley.sampleRate;
      source.buffer=foley;source.playbackRate.value=.95+.10*Math.random();
      levelNode.gain.value=level*(.94+.06*Math.random());
      source.connect(levelNode);levelNode.connect(fxBus);
      source.onended=()=>{source.disconnect();levelNode.disconnect();};
      source.start(t,clip[0]/rate,clip[1]/rate);
      return true;
    }
    function clearSpace(t,deep) {
      // Briefly lower the score under the impact transient; the next beat recovers.
      const g=scoreBus.gain,now=ctx.currentTime;
      if(typeof g.cancelAndHoldAtTime==='function')g.cancelAndHoldAtTime(now);
      else {g.cancelScheduledValues(now);g.setValueAtTime(g.value,now);}
      g.linearRampToValueAtTime(deep?.16:.26,t+.011);
      g.setTargetAtTime(musicLevel,t+(deep?.10:.043),deep?.085:.055);
    }
    function stopScore() {
      generation++;loading='';ended=true;
      for(const v of voices)fade(v,0,.45);
    }
    function play(id) {
      if(disposed)return;
      const finale=id==='win'||id==='loss';
      if(finale){if(ended)return;stopScore();}
      if(!ctx||!unlocked||!audible())return;
      if(ctx.state!=='running'){
        if(!finale)pending.set(id,performance.now());
        return;
      }
      const t=ctx.currentTime+.005,last=recent.get(id)??-9;
      if(t-last<(decay[id]??.085))return;
      recent.set(id,t);
      const v=.90+Math.random()*.10,root=cueRoot<48?cueRoot+12:cueRoot;
      if(id.startsWith('hit')||id==='hurt'||id==='guard-block'||id==='stagger')clearSpace(t,id==='hurt'||id==='hit-smash');
      if(sample(id==='hit'?'hit-slash':id,t))return;
      switch(id){
        case 'slash':slash(t,v);break;
        case 'thrust':thrust(t,v);break;
        case 'smash':smash(t,v);break;
        case 'skill-guanyu':
          for(let i=0;i<3;i++){const when=t+i*.14;if(!sample('slash',when,.91))slash(when,1.28);tone(when+.08,367+i*92,179+i*63,.23,.09,'triangle');}
          bell(t+.40,root+19,.6,.08);break;
        case 'skill-zhaoyun':
          for(let i=0;i<4;i++){const when=t+i*.082;if(!sample('thrust',when,.82))thrust(when,1.24);bell(when,root+19+i*2,.18,.075);}
          sample('evade',t+.22,.75);air(t+.27,2900,610,.83,.26,.23);break;
        case 'skill-zhangfei':
          if(!sample('smash',t))smash(t,1.35);drum(t+.20,64,.35);drum(t+.34,53,.3);air(t+.13,1600,160,.52,.53,.31);break;
        case 'enemy-ready':bell(t,root+15,.15,.09);break;
        case 'enemy-swing':slash(t,.80);break;
        case 'enemy-smash':smash(t,.86);break;
        case 'enemy-arrow':thrust(t,.65);break;
        case 'evade':air(t,1800,3200,.9,.17,.30);bell(t,root+24,.16,.10);break;
        case 'guard-block':case 'stagger':drum(t,167,.31);bell(t,root+22,.22,.12);break;
        case 'hit':case 'hit-slash':case 'hit-thrust':case 'hit-smash':
          air(t,2350,790,.74,.062,.29*v,.001);
          tone(t,290,127,.08,.15*v,'triangle',.001);tone(t,1290,910,.054,.055*v);break;
        case 'hurt':drum(t,80,.34);air(t,1350,490,.75,.15,.27);tone(t,265,107,.25,.14,'triangle');break;
        case 'down':drum(t,83,.18);air(t+.015,830,250,.7,.12,.12);break;
        case 'boss-warn':
          drum(t,66,.34);drum(t+.18,61,.30);tone(t,pitch(root+7),pitch(root+7)*.97,.56,.15,'triangle',.065);
          tone(t+.17,pitch(root),pitch(root)*.99,.64,.17,'triangle',.07);break;
        case 'clear':for(const [n,d] of [[7,0],[12,.12],[14,.25]])bell(t+d,root+n,.49,.12);break;
        case 'chest':drum(t,116,.11);for(const [n,d] of [[12,.06],[19,.13],[24,.21],[26,.31]])bell(t+d,root+n,.59,.14);break;
        case 'reward':for(const [n,d] of [[12,0],[16,.075],[19,.16]])bell(t+d,root+n,.54,.12);break;
        case 'buy':bell(t,root+26,.18,.14);bell(t+.085,root+19,.37,.14);break;
        case 'heart':bell(t,root+14,.29,.12);bell(t+.12,root+19,.46,.12);break;
        case 'coins':bell(t,root+31,.19,.065);break;
        case 'gate-chain':
          for(const [i,delay] of [0,.13,.22,.30,.37,.43,.48].entries()){
            const hz=1130+(i%3)*187;
            air(t+delay,2950,1020,.8,.05,.15,.002);
            tone(t+delay,hz,hz*.94,.13,.094,'sine',.002);
            tone(t+delay,hz*1.91,hz*1.90,.08,.035,'sine',.002);
          }
          break;
        case 'gate-impact':
          drum(t,73,.33);tone(t,238,201,.37,.12);
          air(t+.026,1760,480,.65,.34,.22);break;
        case 'sluice-open':
          tone(t,172,119,.32,.07,'triangle',.035);
          air(t,720,1610,1.1,.4,.18,.07);break;
        case 'flood':
          for(const [delay,hz] of [[0,440],[.52,690],[1.11,510],[1.76,360]]){
            air(t+delay,hz,hz*.77,.55,1.13,.33,.29);
            air(t+delay+.1,hz*3,hz*2.1,.55,.92,.16,.22);
          }
          break;
        case 'beam-crack':
          for(const [delay,hz] of [[0,215],[.14,170],[.47,138],[.59,109]]){
            air(t+delay,2140,450,.8,.09,.18,.002);
            tone(t+delay,hz,hz*.6,.15,.09,'triangle',.005);
          }
          break;
        case 'beam-fall':
          drum(t,57,.38);air(t,880,160,.55,.47,.31,.014);
          for(const [i,delay] of [.03,.11,.17,.26,.39].entries()){
            air(t+delay,3200,740,.94,.11,.16-i*.018,.002);
            tone(t+delay,700-i*77,360-i*30,.09,.063-i*.008,'triangle');
          }
          break;
        case 'break-wood':
          air(t,2900,720,.82,.065,.24*v,.001);
          tone(t,226,87,.09,.14*v,'triangle',.001);
          air(t+.045,1300,290,.75,.095,.12,.002);break;
        case 'break-clay':
          air(t,3400,1250,.74,.075,.22*v,.001);
          for(const [delay,hz] of [[0,1420],[.018,2290],[.078,1770],[.129,1230]]){
            tone(t+delay,hz*v,hz*v*.97,.095,delay<.02?.084:.044,'sine',.001);
          }
          break;
        case 'break-sack':
          air(t,1600,470,.48,.18,.21*v,.005);
          air(t+.062,2800,1150,.63,.16,.105,.014);
          tone(t,117,57,.095,.07,'sine',.002);break;
        case 'step':air(t,340,150,.6,.065,.1);break;
        case 'win':
          for(const [n,d] of [[0,0],[7,.22],[12,.45],[14,.69],[19,1.02],[24,1.45]]){
            bell(t+d,root+n,n===24?1.6:.73,.17);tone(t+d,pitch(root+n-12),pitch(root+n-12),.64,.095,'triangle',.045);
          }
          drum(t,76,.24);drum(t+.9,89,.22);break;
        case 'loss':
          for(const [n,d] of [[12,0],[7,.35],[3,.72],[0,1.13]])tone(t+d,pitch(root+n),pitch(root+n)*.985,.85,.14,'triangle',.06);
          drum(t,63,.21);bell(t+1.1,root,.93,.1);break;
      }
    }
    function destroy() {
      if(disposed)return;disposed=true;clearTimeout(pauseTimer);generation++;
      foleyScript?.removeEventListener('load',loadFoley);
      if(activePrime===primeRun)activePrime=null;
      pending.clear();
      for(const v of [...voices])disposeVoice(v);
      decoded.clear();if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{});
    }
    return {unlock,setEnabled,setStage,pause,play,destroy};
  }
  window.BattleAudio=Object.freeze({create,prime,trackName:(room,boss=false)=>cues[cueFor(room,boss)]});
})();
