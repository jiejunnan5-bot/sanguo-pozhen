(() => {
  "use strict";
  const heroes = {
    guanyu: { name:"关羽", title:"武圣", role:"横扫型", style:"长刃 · 环身回斩", intro:"引敌至身前，再以横斩扫过整排步卒。", sprite:"guan-sprite", tint:"#345546", accent:"#a4cab0", tag:"#2e4035", edge:"#4e6855" },
    zhaoyun: { name:"赵云", title:"常胜将军", role:"突阵型", style:"长枪 · 折返突阵", intro:"普通战技挑枪后撤，绝技持枪穿阵。两种招式发动期间都能避开伤害。", sprite:"zhao-sprite", tint:"#384d68", accent:"#a9c6e5", tag:"#303a47", edge:"#50657c" },
    zhangfei: { name:"张飞", title:"燕人", role:"重击型", style:"重矛 · 震地破阵", intro:"诱敌聚在一处，再将重矛砸向阵心。", sprite:"zhang-sprite", tint:"#624432", accent:"#e0b486", tag:"#493a2b", edge:"#755c40" }
  };
  const $ = id => document.getElementById(id);
  const icon = name => '<svg aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  const vars = h => '--tint:'+h.tint+';--accent:'+h.accent+';--tag:'+h.tag+';--edge:'+h.edge;
  const storage = {
    get(key, fallback) { try { return JSON.parse(localStorage.getItem("pozhen."+key)) ?? fallback; } catch { return fallback; } },
    set(key,value) { try { localStorage.setItem("pozhen."+key,JSON.stringify(value)); } catch {} }
  };
  let selected = storage.get("hero","guanyu");
  if (!Object.prototype.hasOwnProperty.call(heroes, selected)) selected="guanyu";
  const levels={
    recruit:{name:"新兵",hint:"敌阵较疏，敌将蓄力更久"},
    veteran:{name:"校尉",hint:"标准兵阵，需读招走位"},
    legend:{name:"无双",hint:"守军更密，追击更快，破绽更短"}
  };
  let difficulty=storage.get("difficulty","veteran");
  if(!Object.prototype.hasOwnProperty.call(levels,difficulty))difficulty="veteran";
  function selectDifficulty(value){
    difficulty=value;
    document.querySelectorAll("[data-difficulty]").forEach(b=>{
      const key=b.dataset.difficulty;
      b.setAttribute("aria-pressed",String(key===value));
      b.title=levels[key].hint;
    });
    $("difficulty-hint").textContent=levels[value].hint;
  }
  document.querySelector(".difficulty-row").onclick=e=>{
    const choice=e.target.closest("[data-difficulty]");
    if(choice){selectDifficulty(choice.dataset.difficulty);storage.set("difficulty",difficulty);}
  };
  let sound = storage.get("sound",true), playing = false, paused = false, finished = false;
  const historyData=storage.get("history",[]);
  let history=Array.isArray(historyData)?historyData.filter(r=>r && Object.prototype.hasOwnProperty.call(heroes,r.hero) && typeof r.date==="number" && Number.isFinite(r.seconds)&&Number.isInteger(r.room)&&Number.isInteger(r.kills)): [];
  function soundLabel(){
    $("sound").innerHTML=icon(sound?"volume":"muted")+'<span>声音'+(sound?"开":"关")+'</span>';
    $("sound").setAttribute("aria-pressed",String(sound));
  }
  function primeAudio(){if(sound)window.BattleAudio?.prime?.();}
  for(const event of ["pointerdown","pointerup","keydown","click"]){
    document.addEventListener(event,primeAudio,{capture:true,passive:true});
  }
  $("sound").onclick=()=>{sound=!sound;storage.set("sound",sound);primeAudio();window.BattleGame.setSound(sound);soundLabel();};
  function renderHeroes(){
    $("cards").innerHTML=Object.entries(heroes).map(([id,h])=>
      '<button class="warrior-card '+(id===selected?'selected':'')+'" style="'+vars(h)+'" data-hero="'+id+'" aria-pressed="'+(id===selected)+'" aria-label="选择'+h.name+'">'+
      '<span class="art"><img src="assets/'+h.sprite+'.png" alt=""></span>'+
      '<span class="card-copy"><span class="role">'+h.role+'</span><span class="hero-name">'+h.name+'</span><span class="weapon">'+Progression.catalog(id).weapons[0].name+'起手</span><span class="card-detail"><i></i>'+h.style+'</span></span>'+
      '<span class="selector">'+icon("check")+'</span></button>').join("");
    const track=(title,list,open,describe,type,id)=>'<details class="growth" '+(open?'open':'')+'><summary>'+title+'</summary><ol>'+
      list.map(item=>'<li>'+itemIcon(type,item.level,null,id)+'<span><strong>'+item.name+' '+(['','Ⅰ','Ⅱ','Ⅲ','Ⅳ'][item.level])+
        (item.price?'<span class="growth-price">'+item.price+' 钱</span>':'')+'</strong><small>'+item.detail+' · '+describe(item.level)+'</small></span></li>').join('')+'</ol></details>';
    $("codex").innerHTML=Object.entries(heroes).map(([id,h])=>{
      const kit=Progression.catalog(id);
      const baseStats=BattleGame.stats(id);
      const rotation=baseStats.attackNames;
      return '<article style="'+vars(h)+'"><img class="codex-img" src="assets/'+id+'.png" alt="'+h.name+'像素头像"><span class="role">'+h.title+'</span><h3>'+h.name+'</h3><p>'+h.intro+'</p>'+
        '<div class="rotation-list"><strong>普攻招式</strong><ol>'+rotation.map(name=>'<li>'+name+'</li>').join('')+'</ol></div>'+
        track('兵器',kit.weapons,true,lv=>short(metrics(BattleGame.stats(id,lv,1,0))[0])+' 伤害/秒','weapon',id)+
        track('普通战技 · '+kit.techniques[0].energyCost+' 战意',kit.techniques.map(t=>{const stat=BattleGame.stats(id,1,1,0,t.level);return {...t,name:stat.techniqueName,detail:stat.techniqueMoves.join(' → ')};}),false,lv=>short(BattleGame.stats(id,1,1,0,lv).techniqueTotal)+' 全中伤害','technique',id)+
        track('绝技 · '+kit.skills[0].energyCost+'–'+kit.skills[kit.skills.length-1].energyCost+' 战意',kit.skills,false,lv=>{const stat=BattleGame.stats(id,1,lv);return stat.skillMoves.join(' → ')+' · 全中 '+short(stat.skillTotal)+' · '+stat.ultimateCost+' 战意';},'ultimate',id)+
        track('防具',kit.armors,false,lv=>'可抵 '+kit.armors[lv].capacity+' 点伤害','armor',id)+
        track('战马 · 虎牢关前发售',kit.mounts,false,lv=>'移速 '+short(BattleGame.stats(id,1,1,lv).speed),'mount',id)+
        '<button class="secondary" data-pick="'+id+'">选择'+h.name+'出征</button></article>';
    }).join("");
  }
  function select(id){selected=id;storage.set("hero",id);renderHeroes();}
  $("cards").onclick=e=>{const b=e.target.closest("[data-hero]");if(b){select(b.dataset.hero);$("cards").querySelector('[data-hero="'+selected+'"]').focus({preventScroll:true});}};
  $("codex").onclick=e=>{const b=e.target.closest("[data-pick]");if(b){select(b.dataset.pick);location.hash="lobby";}};
  const pad=n=>String(n).padStart(2,"0");
  const duration=n=>Math.floor(n/60)+":"+pad(n%60);
  function renderRecords(){
    if(!history.length){
      $("records").innerHTML='<div class="record-box">'+icon("medal")+'<h3>尚无征战记录</h3><p>完成一次征战后，可在此回顾武将、击破数与战果。</p><button class="secondary" id="return-lobby">前往征战大厅</button></div>';
      $("return-lobby").onclick=()=>{location.hash="lobby";};return;
    }
    $("records").innerHTML='<div class="table-wrap"><table><thead><tr>'+["出征时间","武将","难度","战果","营垒","击破","用时"].map(s=>'<th scope="col">'+s+'</th>').join("")+'</tr></thead><tbody>'+history.map(r=>{
      const d=new Date(r.date);
      return '<tr><td>'+pad(d.getMonth()+1)+'/'+pad(d.getDate())+' '+pad(d.getHours())+':'+pad(d.getMinutes())+'</td><td>'+heroes[r.hero].name+'</td><td>'+(levels[r.difficulty]?.name||"旧版")+'</td><td class="'+(r.won?"win":"loss")+'">'+(r.won?"攻破虎牢":"兵败撤退")+'</td><td>'+r.room+' / '+(r.rooms===9?9:6)+'</td><td>'+r.kills+'</td><td>'+duration(r.seconds)+'</td></tr>';
    }).join("")+'</tbody></table></div>';
  }
  function showView(){
    const hash=location.hash.slice(1), view=["lobby","heroes","history"].includes(hash)?hash:"lobby";
    document.querySelectorAll(".view").forEach(v=>v.hidden=v.id!==view);
    document.querySelectorAll("[data-view]").forEach(b=>{b.classList.toggle("active",b.dataset.view===view);if(b.dataset.view===view)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");});
    if(view==="history")renderRecords();
  }
  document.querySelector("nav").onclick=e=>{const b=e.target.closest("[data-view]");if(b)location.hash=b.dataset.view;};
  window.addEventListener("hashchange",showView);
  const guide=$("guide-dialog");
  document.querySelectorAll(".guide").forEach(b=>b.onclick=()=>guide.showModal());
  $("close-guide").onclick=$("got-it").onclick=()=>guide.close();
  guide.onclick=e=>{if(e.target===guide){const r=guide.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)guide.close();}};
  const types={weapon:"兵器",mount:"战马",coins:"军饷",heal:"药品",armor:"防具",technique:"普通战技",ultimate:"绝技",vitality:"体魄"};
  function itemIcon(type,rank=1,code,hero=selected){
    const column=["guanyu","zhaoyun","zhangfei"].indexOf(hero);
    function tile(atlas,x,y,columns,rows){
      return '<span aria-hidden="true" class="item-icon atlas-'+atlas+'" style="background-position:'+x/(columns-1)*100+'% '+y/(rows-1)*100+'%"></span>';
    }
    if(type==="armor")return tile("field",Math.max(0,Math.min(3,rank)),0,4,4);
    if(type==="vitality")return '<span class="item-icon heart-glyph" aria-hidden="true">♥</span>';
    if(type==="technique"||type==="ultimate")return tile("field",column,type==="technique"?2:3,4,4);
    if(type==="mount"&&!rank)return tile("field",3,1,4,4);
    if(type==="weapon")return tile("arms",column,Math.max(0,rank-2),4,3);
    return tile("kit",type==="mount"?rank-1:{heal:0,heart:0,coins:2}[type],type==="mount"?0:1,3,2);
  }
  function gearCard(type,title,detail,rank,hero,interactive=false){
    const label=type==="weapon"?"兵器":type==="mount"?"坐骑":types[type];
    const tag=interactive?'button':'div';
    return '<'+tag+' class="kit-card" data-kit="'+type+'" '+(interactive?'type="button" data-bag="'+type+'" title="打开行囊，更换'+label+'"':'')+'>'+itemIcon(type,rank,null,hero)+'<div><small>'+label+(interactive?' ›':'')+'</small><b>'+title+'</b><span>'+detail+'</span></div></'+tag+'>';
  }
  function equipmentCards(s){
    const readouts=gearReadouts(s);
    return [
      gearCard("weapon",s.weapon,readouts[0],s.weaponLevel,s.hero,true),
      gearCard("armor",s.armor,"护甲 "+s.armorPoints+" / "+s.armorMax,s.armorLevel,s.hero,true),
      gearCard("mount",s.mount,readouts[2],s.mountLevel,s.hero,true)
    ].join("");
  }
  const short=n=>String(Number(n.toFixed(1)));
  const metrics=stats=>[stats.attackTotal/stats.attackCycle,stats.skillTotal,stats.speed,stats.techniqueTotal];
  function gearReadouts(s){
    const current=metrics(BattleGame.stats(s.hero,s.weaponLevel,s.skillLevel,s.mountLevel,s.techniqueLevel));
    const base=metrics(BattleGame.stats(s.hero,1,1,0));
    return current.map((amount,i)=>{
      const gain=(amount/base[i]-1)*100;
      return ["普攻 ","全中 ","移速 ","全中 "][i]+short(amount)+(i===0?"/秒":"")+(gain>.01?" · +"+short(gain)+"%":"");
    });
  }
  function compareGear(s,offer){
    if(offer.type==="armor"){
      const levels=Progression.catalog(s.hero).armors;
      const before=levels[s.armorLevel].capacity,after=levels[offer.rank].capacity;
      return {label:"护甲上限",before,after,gain:(after>before?"+":"")+(after-before)+" 点"};
    }
    if(offer.type!=="weapon"&&offer.type!=="mount")return null;
    const weapon=offer.type==="weapon";
    const at=rank=>BattleGame.stats(s.hero,weapon?rank:s.weaponLevel,s.skillLevel,weapon?s.mountLevel:rank,s.techniqueLevel);
    const before=at(weapon?s.weaponLevel:s.mountLevel),after=at(offer.rank);
    const from=weapon?before.attackTotal/before.attackCycle:before.speed;
    const to=weapon?after.attackTotal/after.attackCycle:after.speed;
    return {
      label:weapon?"普攻全中 / 秒":"每秒移速",
      before:short(from),after:short(to),gain:(to>from?"+":"")+short((to/from-1)*100)+"%",
      cadence:weapon?'四式一轮 '+Number(before.attackCycle.toFixed(2))+' → '+Number(after.attackCycle.toFixed(2))+' 秒':''
    };
  }
  let lastState, overlayKey="", toastTimer;
  const encounters = {
    huaxiong: {
      title:"汜水温酒", chapter:"汜水关",
      rounds:[
        {scene:"帐里的酒刚斟满，关上的第三通鼓已经响了。华雄独骑出门，把长刀横在鞍前。",
          boss:"前两通鼓，联军送来两员败将。这第三通，催的是谁？",
          guanyu:"河东关羽。帐中留了我一杯酒，不好叫人久等。",
          zhaoyun:"常山赵云。鼓声大，正好让你营中也听见我的名字。",
          zhangfei:"燕人张翼德！你那鼓捶得没力，待俺替你敲！"},
        {scene:"华雄看了一眼寨门。门内无人替来将擂鼓，他反倒勒住了缰绳。",
          boss:"别人出阵，好歹有人助威。你就这样一个人来的？",
          guanyu:"温酒的人在等我回去。待你我交刀，关下自会擂鼓。",
          zhaoyun:"我走得快，他们的鼓还没跟上。你等得么？",
          zhangfei:"俺开口喊一声，你听听还缺不缺鼓！"},
        {scene:"华雄策马进了闸口。马蹄踏过铜板，左首绞盘突然转了半圈。他一提缰，退到铁齿之外。",
          boss:"好。你若能接下这一刀，再回去饮你的酒！",
          guanyu:"刀请先发。酒凉了，可得算在你头上。",
          zhaoyun:"只管落刀。子龙的枪，等的便是这一下。",
          zhangfei:"这才痛快。来！"}
      ]
    },
    zhangliao: {
      title:"渡口伏骑", chapter:"军粮渡",
      rounds:[
        {scene:"渡船空系岸边，水里却漂下几根新折的芦苇。张辽牵马从浅滩里出来。",
          boss:"桥头竖了十面旗，你却往这片泥水里来。哪儿露了破绽？",
          guanyu:"桥上有旗，桥下却没有马蹄印。文远，好久不见。",
          zhaoyun:"旗在桥头，马饮过水的痕迹却在这里。",
          zhangfei:"旗子会骗人，你那匹马打响鼻可不会。"},
        {scene:"张辽翻身上马，抬手止住芦苇后的一阵甲叶声。",
          boss:"后队留下。这一条渡口，我亲自来守。",
          guanyu:"好。你我既各奉军令，这一阵便各凭本事。",
          zhaoyun:"河岸窄，够你纵马来一趟，也够我还一枪。",
          zhangfei:"叫他们站远些，免得一会儿人马都掉进水里！"},
        {scene:"张辽把马带上岸。脚下的水往东淌，一截断橹打着旋，撞在两根系船桩之间。",
          boss:"第一趟若让你过去了，你猜我会往哪儿勒马？",
          guanyu:"你留着回来的路，关某也留着第二刀。",
          zhaoyun:"等你折回来，便知我这杆枪守在哪里。",
          zhangfei:"来时俺接，回时俺也接。纵马吧！"}
      ]
    },
    lvbu: {
      title:"飞将下关", chapter:"虎牢关",
      rounds:[
        {scene:"虎牢关门洞开。吕布翻身下马，把赤兔交给亲兵，独自提戟立在殿前。",
          boss:"走过汜水，又过了军粮渡。关外十八路人马，倒真有人到了这里。",
          guanyu:"既到了殿前，关某还要再往前走一步。",
          zhaoyun:"前两关我都报过姓名。这一关，让我的枪来报。",
          zhangfei:"好个吕布，俺在关下喊得嗓子都干了！"},
        {scene:"亲兵牵马退开。吕布用戟尾一磕柱脚，梁头掉下一片瓦。两侧士卒忙退开几步。",
          boss:"从这根柱子到殿门，只十几步。你算过要接我几戟？",
          guanyu:"没数你的戟。倒是你身后那根梁，关某记下了。",
          zhaoyun:"算过地势便够了。你每换一招，也得有落脚之处。",
          zhangfei:"俺的矛又不识数，你问它试试！"},
        {scene:"殿前最后一面军旗收起。吕布将画戟从左手换到右手，关上一时无声。",
          boss:"那就走给我看。今日虎牢关，是谁的名声留下来？",
          guanyu:"关某此来，只为开关。请。",
          zhaoyun:"名字留给说书的人。让路！",
          zhangfei:"听好喽，燕人张翼德在此！"}
      ]
    }
  };
  function showStory(s,page=0){
    const id=s.story.bossId,story=encounters[id],round=story.rounds[page],box=$("overlay-content");
    const isLast=page===story.rounds.length-1;
    box.className="story-overlay";
    box.innerHTML='<img class="story-art" src="assets/'+id+'-story.webp" alt="'+s.story.boss+'阵前立绘">'+
      '<div class="story-copy"><div class="story-top"><small>第 '+s.room+' 关 · '+story.chapter+'</small><span>阵前 '+(page+1)+' / '+story.rounds.length+'</span></div>'+
      '<h2 id="overlay-title">'+story.title+'</h2><div class="story-round" aria-live="polite"><p class="scene-line">'+round.scene+'</p>'+
      '<div class="spoken"><b>'+s.story.boss+'</b><p>'+round.boss+'</p></div>'+
      '<div class="spoken reply"><img src="assets/'+s.hero+'.png" alt=""><div><b>'+heroes[s.hero].name+'</b><p>'+round[s.hero]+'</p></div></div></div>'+
      '<div class="story-actions"><button class="primary">'+(isLast?'迎战'+s.story.boss:'继续对话')+'</button>'+
      (isLast?'':'<button class="skip-story">跳过对话</button>')+'</div></div>';
    const next=box.querySelector(".primary");next.onclick=isLast?()=>BattleGame.continueStory():()=>showStory(s,page+1);
    const skip=box.querySelector(".skip-story");if(skip)skip.onclick=()=>BattleGame.continueStory();
    showOverlay();next.focus({preventScroll:true});
  }
  function showOverlay(){
    $("game-overlay").hidden=false;
    document.querySelector(".battle-shell").inert=true;
  }
  function hideOverlay(){
    $("game-overlay").hidden=true;
    document.querySelector(".battle-shell").inert=false;
    $("arena").focus({preventScroll:true});
  }
  const grades=["","Ⅰ","Ⅱ","Ⅲ","Ⅳ"];
  const branches={
    technique:{field:"techniqueLevel",key:"Q",max:3},
    ultimate:{field:"skillLevel",key:"R",max:4},
    vitality:{field:"vitalityLevel",key:"",max:2}
  };
  let menuFrom="",menuKind="training",trainingBranch="technique",bagTab="weapon";
  function experience(s){
    return s.xpNext?"经验 "+s.xp+" / "+s.xpNext:"等级已满";
  }
  function openMenu(kind,tab){
    const s=lastState;
    if(!s||finished||s.mode==="story"||(!$("game-overlay").hidden&&$("overlay-content").querySelector(".choice-locked")))return;
    menuKind=kind;if(kind==="bag")bagTab=tab||"weapon";
    menuFrom=s.paused?"pause":["shop","reward"].includes(s.mode)?s.mode:"battle";
    if(menuFrom==="battle")BattleGame.pause(true);
    else{overlayKey="";updateHUD(s);}
  }
  function openTraining(){openMenu("training");}
  function closeMenu(){
    const source=menuFrom;
    menuFrom="";overlayKey=null;
    if(source==="battle")BattleGame.pause(false);
    else updateHUD(lastState);
  }
  function appendTrainingShortcut(box,s){
    const b=document.createElement("button");b.type="button";b.className="training-shortcut";
    b.textContent=s.skillPoints?"技能树 · 可用 "+s.skillPoints+" 点":"技能树";
    b.onclick=openTraining;box.append(b);
    const bag=document.createElement("button");bag.type="button";bag.className="training-shortcut";
    bag.textContent="行囊 · 换装";bag.onclick=()=>openMenu("bag");box.append(bag);
  }
  const gearCatalogs={weapon:"weapons",armor:"armors",mount:"mounts"};
  function showBag(s){
    const box=$("overlay-content"),kit=Progression.catalog(s.hero);
    const entries=kit[gearCatalogs[bagTab]].filter(item=>s.ownedGear[bagTab].includes(item.level)).reverse();
    const ranks=s[bagTab+"Level"];
    box.className="bag-overlay";
    const tabs=Object.keys(gearCatalogs).map(type=>'<button type="button" data-bag-tab="'+type+'" aria-pressed="'+(type===bagTab)+'">'+types[type]+'</button>').join("");
    const rows=entries.map(item=>{
      const rank=item.level,equipped=rank===ranks;
      const stats=BattleGame.stats(s.hero,bagTab==="weapon"?rank:s.weaponLevel,s.skillLevel,bagTab==="mount"?rank:s.mountLevel,s.techniqueLevel);
      const detail=bagTab==="armor"?"护甲 "+s.armorDurability[rank]+" / "+item.capacity:
        bagTab==="weapon"?"普攻 "+short(stats.attackTotal/stats.attackCycle)+" 伤害/秒":"移速 "+short(stats.speed);
      return '<button class="bag-row" type="button" data-equip="'+rank+'" '+(equipped?'disabled':'')+'>'+itemIcon(bagTab,rank,null,s.hero)+'<span><b>'+item.name+'</b><small>'+detail+'</small></span><strong>'+(equipped?'已装备':'换上')+'</strong></button>';
    }).join("");
    box.innerHTML='<div class="training-head"><img src="assets/'+s.hero+'.png" alt=""><div><small>'+heroes[s.hero].name+'</small><h2 id="overlay-title">随身行囊</h2></div></div><nav class="camp-tabs" aria-label="行囊类别">'+tabs+'</nav><div class="bag-items">'+rows+'</div><button class="secondary bag-back">'+({battle:"返回战场",pause:"返回暂停菜单",shop:"返回军需",reward:"返回战利品"})[menuFrom]+'</button>';
    for(const b of box.querySelectorAll("[data-bag-tab]"))b.onclick=()=>{bagTab=b.dataset.bagTab;showBag(lastState);};
    for(const b of box.querySelectorAll("[data-equip]:enabled"))b.onclick=()=>BattleGame.equip(bagTab,Number(b.dataset.equip));
    box.querySelector(".bag-back").onclick=closeMenu;
    showOverlay();box.querySelector('[data-bag-tab="'+bagTab+'"]').focus({preventScroll:true});
  }
  function treeNode(s,branch,rank){
    const current=s[branches[branch].field];
    const {cost,requiredLevel,owned,next,eligible}=Progression.training(s,branch,rank);
    let name,detail,energy="";
    if(branch==="vitality"){
      name=rank===1?"强身":"固本";
      detail="体力上限 +"+Progression.vitalityPerPoint+"，立即回复 "+Progression.vitalityPerPoint+" 点体力";
    }else{
      const q=branch==="technique";
      const stat=BattleGame.stats(s.hero,s.weaponLevel,q?s.skillLevel:rank,s.mountLevel,q?rank:s.techniqueLevel);
      const art=Progression.catalog(s.hero).skills[rank-1];
      name=q?stat.techniqueMoves[stat.techniqueMoves.length-1]:art.name;
      detail=q?stat.techniqueMoves.join(" → "):art.detail;
      detail+=" · 全中 "+short(q?stat.techniqueTotal:stat.skillTotal);
      energy='<small class="node-cost">'+(q?rank+' 段':art.energyCost+' 战意')+'</small>';
    }
    const requirement=cost?requiredLevel+" 级 · "+cost+" 技能点":"初始招式";
    const text=owned?"已习得":eligible?"习得":!next?"需先习得 "+grades[rank-1]:s.level<requiredLevel?"等级未到":"还差 "+(cost-s.skillPoints)+" 点";
    return '<li class="'+(owned?'learnt':eligible?'available':'locked')+'"><button type="button" data-train="'+branch+'" data-before="'+current+'" '+(eligible?'':'disabled')+'><span class="node-heading"><i>'+grades[rank]+'</i><b>'+name+'</b>'+energy+'</span><small>'+detail+'</small><span class="node-rule">'+requirement+'<span class="node-state">'+text+'</span></span></button></li>';
  }
  function showTraining(s){
    const box=$("overlay-content"),hadFocus=box.contains(document.activeElement);
    const previousFocus=hadFocus?document.activeElement.dataset:null;
    const scroll=box.className==="training-overlay"?box.scrollTop:0;
    box.className="training-overlay";
    const general=heroes[s.hero],catalog=Progression.catalog(s.hero);
    const description={
      technique:"每升一阶接入一招，满阶一次打完三段。整套消耗 25 战意。",
      ultimate:"可在段间调整方向。专修至「"+catalog.skills[catalog.skills.length-1].name+"」共需 6 点。",
      vitality:"每习得一阶，上限和当前体力各增加 "+Progression.vitalityPerPoint+" 点。"
    };
    const tabs=Object.keys(branches).map(k=>'<button type="button" data-track="'+k+'" aria-pressed="'+(trainingBranch===k)+'">'+types[k]+'</button>').join("");
    const columns=Object.entries(branches).map(([k,track])=>{
      const nodes=Array.from({length:track.max},(_,i)=>treeNode(s,k,i+1)).join("");
      const label=k==="vitality"?"体力上限":k==="technique"?catalog.techniques[0].energyCost+" 战意":catalog.skills[0].energyCost+"–"+catalog.skills[catalog.skills.length-1].energyCost+" 战意";
      return '<section class="talent-branch '+k+'" data-column="'+k+'" data-active="'+(trainingBranch===k)+'"><header>'+itemIcon(k,1,null,s.hero)+'<div><h3>'+types[k]+'</h3><small>'+(track.key?'<kbd>'+track.key+' · </kbd>':'')+label+'</small></div></header><p>'+description[k]+'</p><ol>'+nodes+'</ol></section>';
    }).join("");
    box.innerHTML='<header class="training-head"><img src="assets/'+s.hero+'.png" alt=""><div><small>'+general.name+' · 等级 '+s.level+'</small><h2 id="overlay-title">技能树</h2></div><div class="point-total"><strong>'+s.skillPoints+'</strong><span>可用技能点</span></div><button class="training-x" type="button" aria-label="关闭技能树">×</button></header>'+
      '<div class="training-progress"><span>'+experience(s)+'</span><progress aria-label="本级经验" value="'+(s.xpNext?s.xp:1)+'" max="'+(s.xpNext||1)+'"></progress><small>每次升级获得 1 点</small></div>'+
      '<nav class="branch-tabs" aria-label="技能分支">'+tabs+'</nav><div class="talent-columns">'+columns+'</div><div class="training-foot"><span>体力 '+s.hp+' / '+s.maxHp+'</span><button class="secondary close-training" type="button">'+({battle:"返回战场",pause:"返回暂停菜单",reward:"返回战利品",shop:"返回军需"})[menuFrom]+'</button></div>';
    for(const btn of box.querySelectorAll("[data-track]"))btn.onclick=()=>{trainingBranch=btn.dataset.track;showTraining(lastState);};
    for(const btn of box.querySelectorAll("[data-train]:enabled")){
      btn.onclick=()=>BattleGame.spendPoint(btn.dataset.train,Number(btn.dataset.before));
      btn.onkeydown=e=>{if(e.repeat&&(e.key===" "||e.key==="Enter"))e.preventDefault();};
    }
    box.querySelector(".training-x").onclick=box.querySelector(".close-training").onclick=closeMenu;
    showOverlay();
    let focus=box.querySelector(".close-training");
    if(previousFocus?.track)focus=box.querySelector('[data-track="'+previousFocus.track+'"]');
    else if(previousFocus?.train)focus=box.querySelector('[data-train="'+previousFocus.train+'"]:enabled')||focus;
    focus.focus({preventScroll:true});box.scrollTop=scroll;
  }
  function overlay(title,subtitle,buttons){
    const box=$("overlay-content");box.replaceChildren();
    const h=document.createElement("h2"),p=document.createElement("p");
    box.className="simple-overlay";h.id="overlay-title";h.textContent=title;p.textContent=subtitle;box.append(h,p);
    buttons.forEach(([label,style,fn])=>{const b=document.createElement("button");b.textContent=label;b.className=style;b.onclick=fn;box.append(b);});
    showOverlay();box.querySelector("button").focus({preventScroll:true});
  }
  function showToast(offer,comparison){
    const toast=$("loot-toast");
    toast.innerHTML=itemIcon(offer.type,offer.rank,offer.code)+'<span><small>已获得 · '+types[offer.type]+'</small><strong>'+offer.title+'</strong></span>';
    toast.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.hidden=true,2600);
    const receipt=$("overlay-content").querySelector(".shop-receipt");
    if(receipt){
      const state=lastState;
      const detail=offer.rank&&state[offer.type+"Level"]!==offer.rank?"已收入行囊":
        comparison?"已装备 · "+comparison.label+" "+comparison.before+" → "+comparison.after:offer.before+" → "+offer.after;
      receipt.textContent="已入手 · "+offer.title+"　"+detail;
    }
  }
  const shopCategories={weapon:"兵器",armor:"防具",mount:"战马",heal:"药品"};
  let campRoom=0,campTab="weapon";
  const briefings={
    3:{id:"huaxiong",terrain:"汜水关",intel:"铁闸下有踏板，左边是绞盘。引华雄重劈后留在闸下，击盘落闸，人也要及时撤开。"},
    6:{id:"zhangliao",terrain:"军粮渡",intel:"敲西岸扳轮可开闸。把张辽引向东边的系船桩，水流能让他失蹄；你可从水道上下两侧脱身。"},
    9:{id:"lvbu",terrain:"虎牢关",intel:"两根殿梁各能放倒一次。可砍柱楔，也可诱吕布重戟砸柱。碎瓦落在哪一侧，横梁就往哪一侧倒。"}
  };
  function showOffers(pending,s){
    const store=pending.kind==="shop",boss=pending.kind==="boss";
    if(store&&campRoom!==pending.room){campRoom=pending.room;campTab="weapon";}
    const box=$("overlay-content"),previous=document.activeElement?.dataset;
    const scroll=store&&previous?.offer?box.scrollTop:0;
    box.className="supply-overlay "+(store?"shop":"reward");
    box.innerHTML='<div class="supply-heading"><div><small>'+ (store?'第 '+pending.room+' 关前 · '+briefings[pending.room].terrain:boss?'GENERAL’S CHEST':'FIELD SPOILS')+
      '</small><h2 id="overlay-title">'+(store?'军需商店':boss?'首领宝箱':'清营战利品')+'</h2></div><b class="supply-balance">'+
      (store?itemIcon('coins')+' '+s.coins+' 铜钱<small>含本营军饷 +'+pending.pay+'</small>':'仅选一件')+'</b></div><div class="offer-grid"></div>';
    const grid=box.querySelector(".offer-grid");
    if(store){
      const brief=briefings[pending.room];
      const availableTypes=new Set(pending.offers.map(o=>o.type));
      const choices=Object.entries(shopCategories).filter(([key])=>availableTypes.has(key)).map(([key,name])=>
        '<button type="button" data-stock="'+key+'" aria-pressed="'+(key===campTab)+'">'+itemIcon(key,1,null,s.hero)+name+'</button>').join("");
      const value=campTab==="heal"?"体力 "+s.hp+" / "+s.maxHp:"当前装备　"+s[campTab];
      const stable=pending.room<9?"　·　虎牢关前战马 "+Progression.catalog(s.hero).mounts[1].price+" 钱起":"";
      const controls=document.createElement("div");controls.className="camp-controls";
      controls.innerHTML='<div class="scout-report"><img src="assets/'+brief.id+'.png" alt=""><div><b>即将迎战 · '+pending.boss+'</b><p>'+brief.intel+'</p></div></div>'+
        '<div class="camp-tabs" role="group" aria-label="军需类别">'+choices+'</div><p class="camp-current">'+value+stable+'</p>';
      controls.querySelectorAll("[data-stock]").forEach(tab=>tab.onclick=()=>{
        campTab=tab.dataset.stock;showOffers(pending,s);box.querySelector('[data-stock="'+campTab+'"]').focus({preventScroll:true});
      });
      box.insertBefore(controls,grid);
      grid.classList.add("stock");
    }
    for(const offer of pending.offers){
      if(store&&offer.type!==campTab)continue;
      const b=document.createElement("button"),canSwitch=store&&offer.owned&&!offer.equipped;
      b.className="offer type-"+offer.type;b.dataset.offer=offer.id;b.dataset.line=offer.type;b.disabled=!canSwitch&&Boolean(offer.disabledReason||offer.purchased||offer.owned);
      if(offer.stat)b.title=offer.before+" → "+offer.after+"，"+offer.stat+"系数 "+offer.oldValue+" → "+offer.newValue+"（"+offer.gain+"）";
      const comparison=compareGear(s,offer);
      const change=comparison?'<span>'+comparison.label+' <b>'+comparison.before+' → '+comparison.after+'</b></span><em>本次 '+comparison.gain+'</em>':
        '<span>'+offer.before+' <b>→</b> '+offer.after+'</span>';
      const image='<span class="item-well">'+itemIcon(offer.type,offer.rank,offer.code)+'</span>';
      if(store){
        const tier=offer.rank?types[offer.type]:"补给";
        const reason=offer.equipped?"已装备":canSwitch?"换上":offer.purchased?"已购入":offer.disabledReason;
        const purchase=reason==="铜钱不足"?'差 '+(offer.price-s.coins)+' 钱':reason||"购买";
        b.classList.toggle("equipped",Boolean(offer.equipped));
        const stockChange=comparison?'<span>'+comparison.label+' <b>'+comparison.before+' → '+comparison.after+'</b></span><em>'+comparison.gain+'</em>':'<span>'+offer.before+' <b>→</b> '+offer.after+'</span>';
        const detail=offer.type==="armor"&&offer.owned?"剩余护甲 "+s.armorDurability[offer.rank]+" / "+Progression.catalog(s.hero).armors[offer.rank].capacity:offer.detail;
        b.innerHTML=image+'<span class="stock-name"><strong>'+offer.title+'</strong><span class="offer-type">'+tier+'</span></span>'+
          '<span class="offer-detail">'+detail+'</span><span class="offer-change">'+stockChange+(comparison?.cadence?'<small>'+comparison.cadence+'</small>':'')+'</span>'+
          '<span class="offer-action"><b>'+(offer.owned?'已持有':offer.price+' 铜钱')+'</b><small>'+purchase+'</small></span>';
        b.onkeydown=e=>{if(e.repeat&&(e.key==="Enter"||e.key===" "))e.preventDefault();};
      }else{
        b.innerHTML=image+'<span class="offer-type">'+types[offer.type]+'</span>'+
          '<strong>'+offer.title+'</strong><span class="offer-detail">'+offer.detail+(comparison?.cadence?' · '+comparison.cadence:'')+'</span>'+
          '<span class="offer-change">'+change+'</span><span class="offer-action">领取此项</span>';
      }
      b.onclick=()=>{
        if(canSwitch){BattleGame.equip(offer.type,offer.rank);return;}
        const claim=()=>{
          const result=BattleGame.choose(offer.id);
          if(result===true||result?.ok)showToast(offer,comparison);
        };
        if(store){b.focus({preventScroll:true});claim();return;}
        grid.classList.add("choice-locked");b.classList.add("chosen");
        box.querySelectorAll("button").forEach(choice=>choice.disabled=true);
        b.querySelector(".offer-action").textContent="已选定";
        setTimeout(claim,420);
      };
      grid.append(b);
    }
    if(store){
      const receipt=document.createElement("p");receipt.className="shop-receipt";receipt.setAttribute("role","status");box.append(receipt);
      const exit=document.createElement("button");exit.className="primary depart";exit.textContent="出阵迎战"+pending.boss;exit.onclick=()=>BattleGame.closeShop();box.append(exit);
    }
    appendTrainingShortcut(box,s);
    showOverlay();
    const available=[...box.querySelectorAll("button:not(:disabled)")];
    const next=previous?.offer&&available.find(b=>b.dataset.offer===previous.offer||b.dataset.line===previous.line);
    (next||(store&&box.querySelector('[data-stock="'+campTab+'"]'))||available[0])?.focus({preventScroll:true});
    box.scrollTop=scroll;
  }
  $("game-overlay").addEventListener("keydown",e=>{
    if(menuFrom&&(e.key==="Escape"||e.code==="KeyP")){
      e.preventDefault();e.stopPropagation();if(!e.repeat)closeMenu();return;
    }
    if(lastState?.mode==="story"&&e.key==="Escape"){
      e.preventDefault();e.stopPropagation();BattleGame.continueStory();return;
    }
    if(e.key!=="Tab")return;
    const buttons=[...$("overlay-content").querySelectorAll("button:not(:disabled)")].filter(b=>b.offsetWidth>0);
    if(e.shiftKey&&document.activeElement===buttons[0]){e.preventDefault();buttons[buttons.length-1]?.focus();}
    else if(!e.shiftKey&&document.activeElement===buttons[buttons.length-1]){e.preventDefault();buttons[0]?.focus();}
  });
  function backgroundInert(value){document.querySelectorAll("body>header,body>main,body>footer").forEach(el=>el.inert=value);}
  function leave(){
    window.BattleGame?.destroy();playing=false;paused=false;finished=false;menuFrom="";
    $("battle").hidden=true;$("game-overlay").hidden=true;document.querySelector(".battle-shell").inert=false;backgroundInert(false);
    document.body.style.overflow="";location.hash="lobby";showView();$("start").focus({preventScroll:true});
  }
  function showDamage(previous, current) {
    const amount = previous - current;
    const vitals = document.querySelector(".vitals");
    const lost = $("hp-loss");
    lost.textContent = "−" + amount;
    vitals.classList.remove("took-hit");
    void vitals.offsetWidth;
    vitals.classList.add("took-hit");
    if (navigator.maxTouchPoints && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      navigator.vibrate?.(amount >= 8 ? [35, 30, 45] : 32);
    }
  }
  function showLife(meter,current,max){
    meter.querySelector(".life-value").textContent=current+" / "+max;
    meter.style.setProperty("--life",String(current/max));
    meter.setAttribute("aria-valuenow",current);meter.setAttribute("aria-valuemax",max);
  }
  function updateHUD(s){
    const skill=Progression.catalog(selected).skills[s.skillLevel-1];
    $("stage").textContent=s.stageName;$("room-count").textContent=pad(s.room)+" / "+pad(s.rooms);
    $("run-difficulty").textContent=levels[s.difficulty].name;
    $("wave").textContent=s.mode==="story"?"阵前":s.mode==="fight"?"敌阵 "+s.wave+"/"+s.waves:"已破阵";
    $("hero-status").textContent=heroes[selected].name+" "+s.level+"级";
    if(!lastState||lastState.hp!==s.hp||lastState.maxHp!==s.maxHp){
      showLife($("hp"),s.hp,s.maxHp);
    }
    if(lastState && s.hp<lastState.hp)showDamage(lastState.hp,s.hp);
    $("kills").textContent="击破 "+s.kills;$("coins").textContent="铜钱 "+s.coins;
    const armorChanged=lastState?.armorPoints!==s.armorPoints||lastState?.armorLevel!==s.armorLevel;
    if(!lastState||armorChanged||lastState.weaponLevel!==s.weaponLevel||lastState.mountLevel!==s.mountLevel){
      $("hud-gear").innerHTML=equipmentCards(s);
    }
    $("hud-points").textContent=s.skillPoints?"可加 "+s.skillPoints+" 点":"";
    $("hud-xp").textContent=experience(s);
    $("hud-training").classList.toggle("has-points",s.skillPoints>0);
    if(!lastState||lastState.skillLevel!==s.skillLevel||lastState.techniqueLevel!==s.techniqueLevel){
      const stats=BattleGame.stats(s.hero,s.weaponLevel,s.skillLevel,s.mountLevel,s.techniqueLevel);
      const readouts=gearReadouts(s);
      $("tech-title").textContent=stats.techniqueName+" "+grades[s.techniqueLevel];
      $("tech-stat").textContent=readouts[3];
      $("skill-title").textContent=skill.name+" "+grades[s.skillLevel];
      $("skill-stat").textContent=readouts[1];
      $("battle-tech").querySelector(".ability-image").innerHTML=itemIcon("technique",s.techniqueLevel);
      $("battle-skill").querySelector(".ability-image").innerHTML=itemIcon("ultimate",s.skillLevel);
      $("tech-cost").textContent=s.techniqueCost;
      $("skill-cost").textContent=s.ultimateCost;
      $("battle-tech").title=stats.techniqueDetail+" · 消耗 "+s.techniqueCost+" 战意";
      $("battle-skill").title=skill.detail+" · 消耗 "+s.ultimateCost+" 战意";
    }
    $("field-note").textContent=s.message||({chest:"首领已败 · 走近宝箱开启",exit:[2,5,8].includes(s.room)?"右侧关门 · 战前军需":"整营完毕 · 从右侧关门进军"}[s.mode])||"每次普攻出一招 · 命中积攒战意";
    const move=$("current-attack");
    move.hidden=s.mode!=="fight"||!(s.castStep||s.currentAttack);
    if(!move.hidden)move.textContent=s.castStep?(s.actionKind==="ultimate"?"绝技 ":"战技 ")+s.castStep+"/"+s.castSteps+" · "+s.castMove:
      ["一式","二式","三式","四式"][s.attackStep-1]+" · "+s.currentAttack;
    const energy=Math.floor(s.energy);
    $("energy-count").textContent=s.protectedCast?"突阵无敌":"战意 "+energy+"/"+s.energyMax;$("energy-fill").style.width=(100*energy/s.energyMax)+"%";
    $("battle-skill").classList.toggle("protected",Boolean(s.protectedCast));
    for(const [key,ready,cost] of [["tech",s.techniqueReady,s.techniqueCost],["skill",s.ultimateReady,s.ultimateCost]]){
      const button=$("battle-"+key),thumb=$("touch-"+key);
      button.disabled=thumb.disabled=!ready||s.mode!=="fight"||s.paused;
      button.classList.toggle("charged",!button.disabled);
      thumb.classList.toggle("charged",!thumb.disabled);
      thumb.style.setProperty("--charge",Math.min(100,energy/cost*100)+"%");
      thumb.querySelector("small").textContent=energy>=cost?"就绪":cost+" 战意";
    }
    const evade=$("touch-dodge");
    evade.disabled=!s.dodgeReady||s.mode!=="fight"||s.paused;
    evade.querySelector("small").textContent=s.dodgeCooldown>0?s.dodgeCooldown.toFixed(1)+"秒":"就绪";
    evade.classList.toggle("charged",!evade.disabled);
    $("field-dodge").disabled=evade.disabled;
    $("field-attack").disabled=$("touch-attack").disabled=s.paused||!["fight","exit","chest"].includes(s.mode);
    $("field-dodge").querySelector("span").textContent=s.dodgeCooldown>0?"闪避 "+s.dodgeCooldown.toFixed(1)+"秒":"闪避";
    $("field-combo").hidden=s.combo<2||s.mode!=="fight";$("field-combo").textContent=s.combo+" 连击";
    const boss=$("boss-hud");boss.hidden=!(s.bossMax>0&&s.bossHp>0);
    if(!boss.hidden){
      boss.querySelector("b").textContent=s.bossName;
      if(lastState?.bossHp!==s.bossHp||lastState?.bossMax!==s.bossMax)showLife($("boss-health"),s.bossHp,s.bossMax);
      $("boss-phase").textContent=(["初阵","变阵","无双"][s.bossPhase-1]||"初阵")+(s.bossAction?" · "+s.bossAction:"");
      if(boss.dataset.room!==String(s.room)){boss.dataset.room=s.room;boss.querySelector("img").src="assets/"+({3:"huaxiong",6:"zhangliao",9:"lvbu"})[s.room]+".png";}
    }
    lastState=s;paused=s.paused;
    const pending=s.reward||s.shop;
    if(menuFrom){
      const key=menuKind==="bag"?["bag",bagTab,s.weaponLevel,s.mountLevel,s.armorLevel].join("-"):["training",s.level,s.skillPoints,s.techniqueLevel,s.skillLevel,s.vitalityLevel].join("-");
      if(overlayKey!==key){overlayKey=key;if(menuKind==="bag")showBag(s);else showTraining(s);}
      return;
    }
    const key=paused?"pause":s.mode==="story"?"story"+s.room:pending?JSON.stringify([pending,s.coins]):"";
    if(finished||overlayKey===key)return;
    overlayKey=key;
    if(paused){
      overlay("征战暂停",levels[s.difficulty].name+" · "+s.stageName+"　／　军乐《"+BattleAudio.trackName(s.room,Boolean(s.bossMax))+"》",[["继续征战","primary",()=>BattleGame.pause(false)],["撤回大厅","secondary",leave]]);
      const box=$("overlay-content");box.classList.add("pause-loadout");
      const gear=document.createElement("div");gear.className="run-kit";
      gear.innerHTML=equipmentCards(s);
      box.querySelector("button").before(gear);
      const toggle=document.createElement("button");toggle.className="pause-sound";
      const label=()=>toggle.textContent="声音"+(sound?"开启":"关闭");
      label();toggle.onclick=()=>{$("sound").onclick();label();};
      $("overlay-content").append(toggle);
      appendTrainingShortcut(box,s);
    }
    else if(s.mode==="story")showStory(s);
    else if(pending)showOffers(pending,s);
    else hideOverlay();
  }
  function finish(result){
    finished=true;$("pause").disabled=true;$("battle-skill").disabled=true;
    history=[{...result,date:Date.now()},...history].slice(0,100);storage.set("history",history);
    overlay(result.won?"虎牢告破":"兵败虎牢",heroes[selected].name+" · 第 "+result.room+" 营 · 击破 "+result.kills+" · 用时 "+duration(result.seconds),[["再次征战","primary",start],["返回大厅","secondary",leave]]);
    const box=$("overlay-content");box.classList.add("result-overlay");
    const r=result;
    const stats=BattleGame.stats(r.hero,r.weaponLevel,r.skillLevel,r.mountLevel,r.techniqueLevel);
    const recap=document.createElement("div");recap.className="run-kit";
    const readouts=gearReadouts(r);
    recap.innerHTML=gearCard("weapon",r.weapon,readouts[0],r.weaponLevel,r.hero)+
      gearCard("armor",r.armor,"护甲 "+r.armorPoints+" / "+r.armorMax,r.armorLevel,r.hero)+
      gearCard("mount",r.mount,readouts[2],r.mountLevel,r.hero)+
      gearCard("technique",stats.techniqueName+" "+grades[r.techniqueLevel],readouts[3]+" · "+stats.techniqueCost+" 战意",r.techniqueLevel,r.hero)+
      gearCard("ultimate",Progression.catalog(r.hero).skills[r.skillLevel-1].name+" "+grades[r.skillLevel],readouts[1]+" · "+stats.ultimateCost+" 战意",r.skillLevel,r.hero)+
      gearCard("vitality",r.vitalityLevel?"体魄 "+grades[r.vitalityLevel]:"基础体魄","体力上限 "+r.maxHp,r.vitalityLevel,r.hero);
    const tally=document.createElement("p");tally.className="run-tally";tally.textContent="等级 "+r.level+"　·　最高 "+r.bestCombo+" 连击　·　余钱 "+r.coins;
    const first=box.querySelector("button");first.before(recap,tally);
  }
  function start(){
    if(playing&&!finished)return;
    $("start-error").hidden=true;
    playing=true;paused=false;finished=false;campRoom=0;menuFrom="";trainingBranch="technique";overlayKey="";lastState=null;document.body.style.overflow="hidden";backgroundInert(true);
    $("battle").hidden=false;$("game-overlay").hidden=true;document.querySelector(".battle-shell").inert=false;$("pause").disabled=false;$("loot-toast").hidden=true;
    $("hp-loss").textContent="";
    document.querySelector(".vitals").classList.remove("took-hit");
    $("hud-face").src="assets/"+selected+".png";
    $("arena").setAttribute("tabindex","-1");$("arena").focus({preventScroll:true});
    try{
      window.BattleGame.start({hero:selected,difficulty,canvas:$("arena"),sound,onState:updateHUD,onFinish:finish});
    }catch(error){
      console.error("无法开启战场",error);
      leave();
      $("start-error").hidden=false;
    }
  }
  $("start").onclick=start;$("pause").onclick=()=>window.BattleGame.pause(!paused);
  $("hud-training").onclick=openTraining;
  for(const scope of [$("hud-gear"),$("overlay-content")])scope.addEventListener("click",event=>{
    const button=event.target.closest("button[data-bag]");
    if(button)openMenu("bag",button.dataset.bag);
  });
  const actions=[["field-attack","touch-attack","attack"],["battle-tech","touch-tech","technique"],["battle-skill","touch-skill","skill"],["field-dodge","touch-dodge","dodge"]];
  for(const [fieldId,thumbId,action] of actions){
    const invoke=()=>BattleGame[action](),button=$(thumbId);
    const field=$(fieldId);
    field.onclick=invoke;
    field.onkeydown=button.onkeydown=e=>{if(e.repeat&&(e.key==="Enter"||e.key===" "))e.preventDefault();};
    let actedOnPress=false;
    button.onpointerdown=e=>{
      actedOnPress=e.pointerType==="touch"||e.pointerType==="pen";
      if(actedOnPress){e.preventDefault();invoke();}
    };
    button.onclick=e=>{
      if(!actedOnPress||e.detail===0)invoke();
      actedOnPress=false;
    };
  }
  function joystick(element,handler){
    const thumb=element.querySelector("i");let id=null;
    function point(e){if(id!==e.pointerId)return;const r=element.getBoundingClientRect(),range=r.width*.32;
      let x=(e.clientX-r.left-r.width/2)/range,y=(e.clientY-r.top-r.height/2)/range;
      const size=Math.max(1,Math.hypot(x,y));x/=size;y/=size;
      thumb.style.transform='translate('+x*range+'px,'+y*range+'px)';handler(x,y);}
    function reset(){id=null;thumb.style.transform="";handler(0,0);}
    element.addEventListener("pointerdown",e=>{if(id!==null||!playing||finished||paused)return;e.preventDefault();id=e.pointerId;element.setPointerCapture(id);point(e);});
    element.addEventListener("pointermove",point);
    for(const event of ["pointerup","pointercancel","lostpointercapture"])element.addEventListener(event,e=>{if(id===e.pointerId)reset();});
    window.addEventListener("blur",reset);
    window.addEventListener("orientationchange",reset);
    document.addEventListener("visibilitychange",()=>{if(document.hidden)reset();});
  }
  joystick($("move-stick"),(x,y)=>window.BattleGame.move(x,y));
  if(![window.Progression,window.BattleGame,window.BattleArt,window.Battlefields,window.BossDuels,window.BattleAudio,window.ArenaDevices].every(Boolean)){
    $("start-error").hidden=false;
    $("start").onclick=()=>location.reload();
    $("start").textContent="重新载入游戏";
    return;
  }
  selectDifficulty(difficulty);soundLabel();renderHeroes();showView();
})();
