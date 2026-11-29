/* One expedition owns its purse, equipment and claimable chests. */
(() => {
  "use strict";

  const weaponPower = [1, 1.10, 1.20, 1.32];
  const skillPower = [1, 1.18, 1.35, 1.58];
  const mountSpeed = [1, 1.08, 1.13, 1.18];
  const prices = {
    weapon: [0,12,28,88],
    mount: [0,32,76,158], armor: [0,9,23,68]
  };
  const armors = Object.freeze(["布衣","皮札甲","铁鳞甲","玄铁重铠"].map((name,level)=>Object.freeze({
    name,level,capacity:level*4,price:prices.armor[level],
    detail:level?"护甲上限 "+(level*4)+" 点，每点抵消 1 点伤害，下一章回满。":"护甲 0 点"
  })));
  const heroKit = {
    guanyu: {
      hp: 48,
      weapons: ["环首刀", "精钢斩马刀", "冷艳锯", "青龙偃月刀"],
      attacks: ["横斩、撩刀、柄撞、重劈四式轮换", "四式出手更快，刀势延伸", "扫撩两式加宽，刀势再延伸", "重劈余势分三路，终式伤害提升"],
      skills: ["回旋斩", "盘龙落刀", "三锋破阵", "青龙偃月"],
      arts: ["勾拢敌兵再环斩", "环斩后当头劈落", "扩大旋斩，落刀裂三路", "收刀时反手再扫一阵"],
      mounts: ["徒步", "青鬃马", "西凉战驹", "赤兔"]
    },
    zhaoyun: {
      hp: 42,
      weapons: ["白蜡枪", "点钢枪", "涯角枪", "龙胆亮银枪"],
      attacks: ["直刺、横拦、上挑、长扎四式轮换", "四式出手更快，枪势延伸", "两式直枪加长，贯穿纵深", "进步长扎踏得更远，终式伤害提升"],
      skills: ["突阵", "折锋回马", "双影破军", "龙胆穿阵"],
      arts: ["穿阵后回马倒刺", "两刺之间转身挑枪", "回马刺两侧生枪影", "终段再择向突围"],
      mounts: ["徒步", "白鬃马", "凉州骐骥", "照夜玉狮子"]
    },
    zhangfei: {
      hp: 58,
      weapons: ["铁头矛", "乌钢重矛", "玄铁蛇矛", "丈八蛇矛"],
      attacks: ["下劈、横扫、直搠、崩山四式轮换", "四式出手更快，矛势延伸", "崩山裂地分三路", "崩山五路裂地，终式伤害提升"],
      skills: ["裂地", "锁阵崩岩", "三路崩山", "燕人怒吼"],
      arts: ["直搠后砸地", "先横矛拢敌，再刺砸", "落矛震开三路地裂", "离开后旧痕再震五路"],
      mounts: ["徒步", "乌鬃马", "幽燕烈驹", "乌云踏雪"]
    }
  };

  const percent = multiplier => Math.round((multiplier - 1) * 100);
  function buildTrack(names, details, power, firstLevel, costs) {
    return Object.freeze(names.map((name, i) => Object.freeze({
      level: i + firstLevel, name, detail: details[i], multiplier: power[i], ...(costs ? {price: costs[i]} : {})
    })));
  }
  const energyMax = 130;
  const ultimateEnergy = [100,110,120,130];
  const techniqueRanks = Object.freeze([1, 1.06, 1.13].map((multiplier, i) =>
    Object.freeze({level:i+1, multiplier, energyCost:25})));
  const catalogs = Object.fromEntries(Object.entries(heroKit).map(([id, kit]) => [id, Object.freeze({
    weapons: buildTrack(kit.weapons, kit.attacks, weaponPower, 1, prices.weapon),
    skills: Object.freeze(kit.skills.map((name,i)=>Object.freeze({
      level:i+1, name, detail:kit.arts[i], multiplier:skillPower[i], energyCost:ultimateEnergy[i]
    }))),
    techniques: techniqueRanks,
    armors,
    mounts: buildTrack(kit.mounts, mountSpeed.map(n => n === 1 ? "徒步作战" : "移速较徒步 +" + percent(n) + "%"), mountSpeed, 0, prices.mount)
  })]));
  const catalog = hero => catalogs[hero] || catalogs.guanyu;
  const xpCosts = [8, 30, 42, 56, 62, 70];
  const xpAwards = {troop:2, elite:4, lieutenant:8, boss:14};
  const branches = {
    technique: {stat:"techniqueLevel", costs:[0,1,1], levels:[1,2,4]},
    ultimate: {stat:"skillLevel", costs:[0,1,2,3], levels:[1,3,5,7]},
    vitality: {stat:"vitalityLevel", costs:[1,1], levels:[2,3]}
  };
  const recoveryPercent=Object.freeze({drop:5,supply:5,reward:8,boss:15,shop:20});
  const vitalityPerLevel=3, vitalityPerPoint=8;
  function recovery(source,maxHp,currentHp){
    const amount=Math.floor(maxHp*recoveryPercent[source]/100);
    return Math.max(0,Math.min(amount,maxHp-currentHp));
  }
  function training(profile, branch, rank) {
    if (!Object.prototype.hasOwnProperty.call(branches,branch) || !Number.isInteger(rank)) return null;
    const spec=branches[branch], cost=spec.costs[rank-1], requiredLevel=spec.levels[rank-1];
    if (cost===undefined) return null;
    const current=profile[spec.stat];
    return {cost,requiredLevel,owned:current>=rank,next:rank===current+1,
      eligible:rank===current+1 && profile.level>=requiredLevel && profile.skillPoints>=cost};
  }
  let generation = 0;

  function create(hero) {
    if (!Object.prototype.hasOwnProperty.call(heroKit, hero)) hero = "guanyu";
    const track = catalog(hero);
    const serial = ++generation;
    const state = {
      hero, baseHp: heroKit[hero].hp, coins: 0, weaponLevel: 1,
      mountLevel: 0, skillLevel: 1, techniqueLevel:1, vitalityLevel:0,
      level:1, xp:0, xpNext:xpCosts[0], skillPoints:0, maxHpBonus:0,
      armorLevel:0,armorDurability:Object.freeze([0,null,null,null]),
      ownedGear:Object.freeze({weapon:Object.freeze([1]),armor:Object.freeze([0]),mount:Object.freeze([0])}),
      get armorPoints(){return this.armorDurability[this.armorLevel];}
    };
    function updateEquipment() {
      const weapon = track.weapons[state.weaponLevel - 1];
      const skill = track.skills[state.skillLevel - 1];
      const mount = track.mounts[state.mountLevel];
      const armor = track.armors[state.armorLevel];
      Object.assign(state, {
        weapon: weapon.name, skill: skill.name, mount: mount.name,
        armor:armor.name,armorMax:armor.capacity,
        damageMultiplier: weapon.multiplier, skillMultiplier: skill.multiplier,
        techniqueMultiplier: track.techniques[state.techniqueLevel-1].multiplier,
        techniqueCost: track.techniques[state.techniqueLevel-1].energyCost, ultimateCost:skill.energyCost,
        speedMultiplier: mount.multiplier, maxHp: state.baseHp + state.maxHpBonus
      });
    }
    updateEquipment();

    let health = state.maxHp;
    let active = null;
    const completed = new Set();
    let chapter = 0;

    function beginChapter(room) {
      if (![1,4,7].includes(room) || room<=chapter) return;
      chapter=room;
      state.armorDurability=Object.freeze(state.armorDurability.map((points,i)=>points===null?null:track.armors[i].capacity));
    }
    function absorbDamage(amount) {
      if (!Number.isFinite(amount) || amount<=0) return 0;
      const blocked=Math.min(state.armorPoints,amount);
      if(blocked){
        const points=state.armorDurability.slice();
        points[state.armorLevel]-=blocked;
        state.armorDurability=Object.freeze(points);
      }
      return blocked;
    }

    function setHealth(hp) {
      if (Number.isFinite(hp)) health = Math.max(0, Math.min(state.maxHp, hp));
    }
    function grantCoins(count) {
      if (Number.isSafeInteger(count) && count > 0) {
        state.coins = Math.min(Number.MAX_SAFE_INTEGER, state.coins + count);
      }
      return state.coins;
    }


    function gainXP(tier) {
      if (!Object.prototype.hasOwnProperty.call(xpAwards,tier) || !state.xpNext) return {levels:0,heal:0};
      const oldLevel=state.level;
      state.xp+=xpAwards[tier];
      while (state.xpNext && state.xp>=state.xpNext) {
        state.xp-=state.xpNext;
        state.level++;
        state.xpNext=xpCosts[state.level-1]||0;
      }
      if (!state.xpNext) state.xp=0;
      const levels=state.level-oldLevel;
      const heal=levels*vitalityPerLevel;
      if (levels) {
        state.skillPoints+=levels;
        state.maxHpBonus+=heal;
        updateEquipment();
        setHealth(health+heal);
      }
      return {levels,heal};
    }
    function spendPoint(branch, targetRank) {
      if (!Object.prototype.hasOwnProperty.call(branches,branch)) return {ok:false,heal:0};
      const {stat}=branches[branch], next=state[stat]+1;
      const quote=training(state,branch,targetRank===undefined?next:targetRank);
      if (!quote?.eligible) return {ok:false,heal:0};
      state[stat]=next;
      state.skillPoints-=quote.cost;
      const heal=branch==="vitality"?vitalityPerPoint:0;
      state.maxHpBonus+=heal;
      updateEquipment();
      setHealth(health+heal);
      return {ok:true,heal};
    }

    const gear = {
      weapon: {levels: track.weapons, stat:"weaponLevel", label:"普攻威力"},
      armor: {levels: track.armors, stat:"armorLevel", label:"护甲上限"},
      mount: {levels: track.mounts, stat:"mountLevel", label:"移动速度"}
    };
    function equip(type,rank) {
      if (!Object.prototype.hasOwnProperty.call(gear,type) || !Number.isInteger(rank) || !state.ownedGear[type].includes(rank))
        return {ok:false,reason:"尚未持有此装备"};
      state[gear[type].stat]=rank;
      updateEquipment();
      return {ok:true};
    }
    function gearOffer(type, index, shop) {
      const to=gear[type].levels[index];
      return {type,rank:to.level,title:to.name,price:shop?to.price:0,after:to.name,
        detail:type==="armor"?"新甲提供 "+to.capacity+" 点护甲，换章回满。":type==="mount"?"骑乘加速，便于绕侧与脱离包围。":to.detail};
    }
    function purse(kind, room) {
      const chapter=Math.floor(room/3), boss=kind==="boss", count=boss?10+2*chapter:7+chapter;
      return {type:"coins",title:boss?"军府金匣":"行军钱囊",price:0,amount:count,before:state.coins+" 铜钱",after:(state.coins+count)+" 铜钱",
        detail:"获得 "+count+" 枚铜钱，"+(room===9?"计入本次征战余钱。":"可留到后面的军需商店。")};
    }
    function medicine(source) {
      const shop=source==="shop";
      return {type:"heal",source,title:shop?"行军金疮药":source==="boss"?"军医药散":"随军干粮",price:shop?7:0,
        detail:"恢复体力上限的 "+recoveryPercent[source]+"%"+(shop?"，每营一份。":"。")};
    }
    function inventory(kind,room) {
      if (kind==="shop") {
        const items=[];
        for(const [type,spec] of Object.entries(gear)) {
          if (type==="mount" && room!==9) continue;
          for(let index=1;index<spec.levels.length;index++) items.push(gearOffer(type,index,true));
        }
        return [...items,medicine(kind)];
      }
      // Field loot supplies entry gear only. Higher grades remain investments.
      const coin=purse(kind,room);
      if (kind==="boss" && health<state.maxHp*.5) return [medicine(kind),coin];
      let choices;
      if (kind==="boss") choices=["weapon","armor"];
      else if (room===1) choices=["weapon"];
      else if (room===2 && health<=state.maxHp*.55) choices=[];
      else choices=room%3===1?["weapon","armor"]:["armor","weapon"];
      const type=choices.find(type=>!state.ownedGear[type].includes(gear[type].levels[1].level));
      return [type?gearOffer(type,1,false):medicine(kind),coin];
    }
    function idFor(item) {
      const spec=gear[item.type];
      // Changing the equipped rank invalidates its old comparison.
      const line=spec?state[spec.stat]:0;
      return [serial,active.kind,active.room,item.type,item.rank||0,line].join("-");
    }
    function view(item) {
      const affordable=state.coins>=item.price, spec=gear[item.type];
      const owned=Boolean(spec && state.ownedGear[item.type].includes(item.rank));
      let disabledReason="";
      if (owned) disabledReason="已拥有";
      else if (item.purchased) disabledReason="已售罄";
      else if (item.type==="heal" && health>=state.maxHp) disabledReason="体力已满";
      else if (!affordable) disabledReason="铜钱不足";
      const result={...item,id:idFor(item),icon:item.type,purchased:Boolean(item.purchased),owned,
        equipped:Boolean(spec && state[spec.stat]===item.rank),affordable,disabledReason};
      if (spec) {
        const from=spec.levels.find(v=>v.level===state[spec.stat]),to=spec.levels.find(v=>v.level===item.rank);
        result.before=from.name;
        if(item.type==="armor"){
          result.before+=" · "+from.capacity+" 甲";
          result.after+=" · "+to.capacity+" 甲";
        }else{
          const gain=Number(((to.multiplier/from.multiplier-1)*100).toFixed(1));
          Object.assign(result,{stat:spec.label,oldValue:from.multiplier.toFixed(2)+"×",
            newValue:to.multiplier.toFixed(2)+"×",gain:(gain>0?"+":"")+gain+"%"});
        }
      }
      if (item.type==="heal") {
        result.amount=recovery(item.source,state.maxHp,health);
        result.before=health+" / "+state.maxHp;
        result.after=(health+result.amount)+" / "+state.maxHp;
      }
      return result;
    }
    function pending() {
      return active && {kind:active.kind,room:active.room,pay:active.pay,offers:active.items.map(view)};
    }
    function offerings(kind, room, hp) {
      if (!["reward","boss","shop"].includes(kind) || !Number.isInteger(room) || room<1 || room>9) return [];
      if (kind==="shop" && room%3!==0) return [];
      setHealth(hp);
      const key=(kind==="shop"?"shop":"loot")+room;
      if (completed.has(key)) return [];
      if (active) return active.kind===kind && active.room===room?active.items.map(view):[];
      const pay=kind==="shop"?5:0;
      active={key,kind,room,pay,items:inventory(kind,room)};
      if (pay) grantCoins(pay);
      return active.items.map(view);
    }
    function finish() {completed.add(active.key);active=null;}
    function choose(id,hp) {
      setHealth(hp);
      const item=active?.items.find(item=>idFor(item)===id);
      if (!item) return {ok:false,reason:"奖励已领取或已关闭"};
      const offer=view(item);
      if (offer.disabledReason) return {ok:false,reason:offer.disabledReason,offer};
      state.coins-=item.price;
      const effect={heal:0,coins:-item.price,weaponLevel:0,mountLevel:0,armorLevel:0};
      if (gear[item.type]) {
        const type=item.type,rank=item.rank,held=state.ownedGear[type];
        effect.equipped=rank>held[held.length-1];
        state.ownedGear=Object.freeze({...state.ownedGear,[type]:Object.freeze([...held,rank].sort((a,b)=>a-b))});
        if (type==="armor"){
          const points=state.armorDurability.slice();
          points[rank]=track.armors[rank].capacity;
          state.armorDurability=Object.freeze(points);
        }
        if(effect.equipped){
          effect[gear[type].stat]=rank-state[gear[type].stat];
          equip(type,rank);
        }
      } else if (item.type==="coins") {
        grantCoins(item.amount);effect.coins+=item.amount;
      } else if (item.type==="heal") {
        effect.heal=offer.amount;setHealth(health+effect.heal);
      }
      item.purchased=true;
      if (active.kind!=="shop") finish();
      return {ok:true,reason:"",offer,effect};
    }
    function closeShop() {
      if (active?.kind!=="shop") return false;
      finish();return true;
    }
    return {
      get profile() { return {...state}; },
      get pending() { return pending(); },
      offerings,choose,equip,closeShop,grantCoins,setHealth,beginChapter,absorbDamage,gainXP,spendPoint
    };
  }
  window.Progression=Object.freeze({catalog,create,training,energyMax,recovery,vitalityPerPoint});
})();
