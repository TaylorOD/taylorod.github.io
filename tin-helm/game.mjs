import {beforeMove,finishMove} from './turn-feedback.mjs';
import {races,classes,rooms,enemies,extraGear} from './cards.mjs';
const die=()=>1+Math.floor(Math.random()*6);
const pair=()=>[die(),die()];
function shuffled(){
  const deck=Object.keys(rooms);
  for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
  return deck;
}
export function start(race,role,extra){
  const r=races[race],c=classes[role];
  if(!r||!c||r.back===role||(race==='Human'&&!extraGear(role).includes(extra)))throw Error('Choose a legal adventurer.');
  const hp=r.hp+c.hp,en=r.en+c.en;
  return {version:1,race,role,hp,en,maxHp:hp,maxEn:en,food:r.food,favor:0,shards:0,gear:[...c.gear,...(race==='Human'?[extra]:[])],loot:[],level:1,room:1,phase:'explore',deck:shuffled(),log:['Entered the first level.'],flags:{},queue:[],dice:[],last:'The first passage lies ahead.'};
}
export const score=s=>10*s.shards+2*s.favor+s.hp+s.en+s.food-2*s.level;
export const has=(s,item)=>s.gear.includes(item)||s.loot.includes(item);
function note(s,msg){s.last=msg;s.log.push(msg);}
const caps={food:5,favor:15};
function change(s,stat,n){const max=stat==='hp'?s.maxHp:stat==='en'?s.maxEn:caps[stat];s[stat]=Math.max(0,Math.min(max,s[stat]+n));}
function spendItem(s,item,bag=s.gear.includes(item)?s.gear:s.loot){
  const at=bag.indexOf(item);if(at>=0)bag.splice(at,1);
}
function end(s,why){s.ending=why;s.phase='end';note(s,why);}
function death(s){if(s.hp===0){end(s,'Your lantern goes dark.');return true;}return false;}
function shard(s,source){s.shards++;note(s,source+' • Shard '+s.shards+' of 3.');if(s.shards===3)end(s,'The curse is lifted.');}
function next(s){
  if(s.phase==='end')return;
  s.foe=null;s.roll=null;s.dice=[];
  const icon=s.queue.shift();s.icon=icon;
  if(!icon){s.phase='cleared';return;}
  const card=rooms[s.result];let encounter=icon;
  if(icon==='Random')encounter=card.random;
  if(icon==='Enemy')encounter=card.enemy;

  if(enemies[encounter]){
    const max=enemies[encounter].hp+s.level;
    s.foe={name:encounter,hp:max,max};s.phase='encounter';return;
  }
  s.phase=encounter;
}
function complete(s,msg){if(msg)note(s,msg);if(!death(s)&&s.phase!=='end')next(s);}
function victory(s,scroll=false){
  const name=s.foe.name;
  change(s,'favor',scroll?0:name==='Mimic'?s.level:enemies[name].favor);
  if(name==='Dark Rats')change(s,'food',1);
  note(s,name+' defeated'+(scroll?' by the scroll.':'.'));
  if(name==='Possessor')shard(s,'The Possessor falls');
  if(s.phase!=='end')next(s);
}
function hitFoe(s,damage){s.foe.hp=Math.max(0,s.foe.hp-damage);if(!s.foe.hp)victory(s);else s.phase='enemyTurn';}
function rerollSkelepedeDoubles(s){
  while(s.dice[0]===s.dice[1])s.dice=pair();
}
function rollAttack(s,side,cost=0){
  s.dice=pair();
  if(side==='enemy'&&s.foe.name==='Skelepede')rerollSkelepedeDoubles(s);
  s.roll={side,cost};s.phase='dice';
}
function weaponBonuses(s){
  return ['Dagger','Mace'].filter(item=>has(s,item) && (item==='Dagger'?s.first:enemies[s.foe.name].undead));
}
export function attackResult(s,dice=s.dice){
  const [a,b]=dice,foe=enemies[s.foe.name],gap=Math.abs(a-b);
  if(s.roll.side==='throw')return {value:a+b,math:a+' + '+b+' = '+(a+b)+' Axe damage.'};
  const hero=s.roll.side==='hero';
  const sword=hero && !gap && has(s,'Sword');
  if(!gap&&!sword)return {value:0,math:'Doubles miss. No damage.'};
  const base=sword?5:gap;
  const modifier=hero?classes[s.role].attack[s.roll.cost]:foe.attack;
  const gear=hero?weaponBonuses(s):[],armor=hero?foe.defense:0;
  const value=Math.max(0,base+modifier+gear.length-armor);
  const math=(sword?'5 from Sword':Math.max(a,b)+' − '+Math.min(a,b))+
    ' + '+modifier+' attack'+gear.map(item=>' + 1 '+item).join('')+(armor?' − '+armor+' armor':'')+' = '+value+' damage.';
  return {value,math};
}
export function damage(s,dice=s.dice){return attackResult(s,dice).value;}
function storeFood(s,found){
  const kept=Math.min(found,caps.food-s.food);
  change(s,'food',found);
  if(!found)return 'Found no food.';
  if(kept===found)return 'Added '+kept+' food to your pack.';
  return kept?'Found '+found+' food. Only '+kept+' fit in your pack.':'Found '+found+' food. Your pack was full.';
}
export function fieldResult(s){
  const d=s.dice[0],kind=s.fieldRoll.kind;
  if(kind==='fish'||kind==='net'){
    const food=s.dice.filter(n=>n>=5).length;
    return {food,summary:(food?'Catch: '+food+' food.':'No catch.')+' Each 5 or 6 catches one.'};
  }
  if(kind==='gather'){
    const food=d>=5?2:d>=3?1:0;
    return {food,energy:d===1?1:0,summary:d===1?'A 1 costs one energy.':food?(food===1?'A 3 or 4 finds one food.':'A 5 or 6 finds two food.'):'A 2 finds nothing.'};
  }
  const card=rooms[s.result],loss=card.amount*(d===1?2:d>=4?0:1);
  const stat=card.stat==='hp'?'health':'energy';
  return {loss,summary:loss?(d===1?'Double trap cost: ':'Trap cost: ')+loss+' '+stat+'.':'Trap disarmed. Cross safely.'};
}
function applyDice(s){
  const value=damage(s),name=s.foe.name;
  if(s.roll.side==='enemy'){
    const received=Math.max(0,value-Number(has(s,'Shield')));
    if(value>=6&&has(s,'Shield')){spendItem(s,'Shield');note(s,'Your shield breaks.');}
    change(s,'hp',-received);
    const drainsEnergy=value && name==='Speyeder' && s.en>0;
    const drainsFavor=value && name==='Wraith' && s.favor>0;
    if(drainsEnergy)change(s,'en',-1);
    if(drainsFavor)change(s,'favor',-1);
    note(s,name+' rolls '+s.dice.join(' / ')+' and deals '+received+' damage.'+
      (drainsEnergy?' Its bite drains one energy.':drainsFavor?' Its hit costs one favor.':''));
    if(!death(s))s.phase='attack';
  }else{
    note(s,'You roll '+s.dice.join(' / ')+' and deal '+value+' damage.');hitFoe(s,value);
  }
}
export function campRecovery(s){
  const baseHp=Math.min(2,s.maxHp-s.hp),baseEn=Math.min(1,s.maxEn-s.en);
  const bedroll=has(s,'Bedroll') && s.hp+baseHp<s.maxHp;
  const books=has(s,'Books') && s.en+baseEn<s.maxEn;
  return {hp:baseHp+Number(bedroll),en:baseEn+Number(books),bonus:[bedroll?'Bedroll adds 1 health.':has(s,'Bedroll')?'Bedroll bonus is capped at '+s.maxHp+' health.':'',books?'Books add 1 energy.':has(s,'Books')?'Books bonus is capped at '+s.maxEn+' energy.':''].filter(Boolean).join(' ')};
}
function tier(s){return [4,6,8,10].filter(n=>s.favor>=n).length;}
function altar(s,t){change(s,'hp',t+1);change(s,'en',t);complete(s,'The altar restores '+(t+1)+' health and '+t+' energy, up to your limits.');}
const opt=(id,label,detail='')=>({id,label,detail});
const itemOption=(item,id,label,detail)=>({...opt(id,label,detail),item});
export function actions(s){
  const p=s.phase,foe=s.foe?.name;
  switch(p){
    case 'explore':return [opt('enter','Enter this room'),opt('skip','Risk the next room','Commit to the unseen room.')];
    case 'reveal':return [opt('flip','Flip the result card')];
    case 'readyRoll':return [opt('roll','Roll both dice')];
    case 'fieldDice':return [opt('settle','Resolve the roll')];
    case 'cleared':return [opt('advance',s.room<6?'Reveal next room':s.level===5?'Finish the delve':'Descend a level',s.room===6&&s.level<5?(s.food?'Consume one food.':'Hunger will cost 3 health.'):'')];
    case 'encounter':case 'attack':{
      const a=p==='encounter'?[opt('engage','Turn up '+foe)]:[opt('strike0','Quick strike','Free · guaranteed 1 piercing damage'),...[1,2,3].filter(n=>s.en>=n).map(n=>opt('strike'+n,'Spend '+n+' energy','Roll two dice · +'+classes[s.role].attack[n]+' damage'))];
      if(p==='attack'&&has(s,'Axe'))a.push(itemOption('Axe','throw','Throw axe','Discard it to deal the sum of two dice.'));
      if(has(s,'Scroll')&&enemies[foe].undead)a.push(itemOption('Scroll','scroll','Read scroll','Defeat this undead enemy. No favor earned.'));
      if(has(s,'Wedge'))a.push(itemOption('Wedge','wedge','Use wedge','Discard it to escape.'));
      if(has(s,'Ring')&&!s.flags.ring&&s.favor)a.push(itemOption('Ring','ring','Use ring','Spend one favor to escape.'));
      return a;
    }
    case 'enemyTurn':return [opt('enemy','Roll enemy attack')];
    case 'dice':{
      const a=[opt('apply',s.roll.side==='enemy'?'Resolve enemy attack':'Resolve your attack')];
      if(s.race==='Kroling'&&!s.flags.flip)for(let i=0;i<2;i++)a.push(opt('flip'+i,'Flip die '+(i+1)+' to '+(7-s.dice[i]),'Once per level'));
      if(s.roll.side==='hero'&&has(s,'Axe')&&s.dice[0]===s.dice[1])a.push(itemOption('Axe','reroll','Reroll doubles'));
      return a;
    }
    case 'Trap':return [opt('take','Cross the trap'),...(has(s,'Toolkit')&&rooms[s.result].amount?[itemOption('Toolkit','disarm','Try the toolkit','Roll to disarm.')]:[])];
    case 'Campsite':return s.race==='Gnome'?[opt('both','Rest and forage')]:[opt('rest','Rest','Recover health and energy.'),opt('forage','Forage','Gain one food.')];
    case 'Water':return [opt('fish','Roll to fish','A 5 or 6 finds one food.'),...(has(s,'Gill Net')?[itemOption('Gill Net','net','Roll for the gill net','Roll three fishing dice.')]:[]),opt('pass','Leave the water')];
    case 'tide':return [opt('heal','Recover one health'),opt('charge','Recover one energy')];
    case 'Grove':return [opt('gather','Roll to gather mushrooms','Risk one energy for up to two food.'),opt('pass','Leave the grove')];
    case 'Loot':return [opt('loot','Reveal the loot')];
    case 'foundLoot':return [opt('claim','Take '+s.foundItem)];
    case 'Labyrinth':return [opt('escape','Find the exit')];
    case 'Pigman':return [opt('bless','Accept blessing','Gain one favor.'),...(has(s,'Turnip')?[itemOption('Turnip','trade','Trade turnip','Gain one shard.')]:[])];
    case 'Shrine':return [opt('shard','Claim the shard')];
    case 'Altar':{
      const base=tier(s);
      function rewards(t){
        return t===4?[opt('shard','Claim a shard'),opt('full','Restore full health')]:
          [opt('altar'+t,'Receive blessing','+'+(t+1)+' health · +'+t+' energy')];
      }
      const options=rewards(base);
      if(has(s,'Symbol')&&base<4){
        for(const reward of rewards(base+1))options.push({...reward,item:'Symbol',label:reward.label+' with Symbol'});
      }
      return options;
    }
    default:return [];
  }
}
export function supplies(s){
  if(s.phase==='end')return [];
  const a=[];
  if(s.food&&s.hp<s.maxHp)a.push(opt('foodHp','Eat for health','1 food restores 1 health.'));
  if(s.food&&s.en<s.maxEn)a.push(opt('foodEn','Eat for energy','1 food restores 1 energy.'));
  if(has(s,'Potion')&&(s.hp<s.maxHp||s.en<s.maxEn)){
    const both=s.gear.includes('Potion')&&s.loot.includes('Potion');
    const detail='Discard 1 Potion. Health '+s.hp+' → '+Math.min(s.hp+2,s.maxHp)+' · Energy '+s.en+' → '+Math.min(s.en+2,s.maxEn)+'.';
    a.push(opt('potion',both?'Drink starting potion':'Drink potion',detail));
    if(both)a.push(opt('potionLoot','Drink loot potion',detail));
  }
  if(has(s,'Turnip')&&s.en<s.maxEn)a.push(opt('turnip','Eat turnip','Discard 1 Turnip. Energy '+s.en+' → '+Math.min(s.en+3,s.maxEn)+'.'));
  return a;
}
export function step(s,id){
  if(![...actions(s),...supplies(s)].some(a=>a.id===id))return false;
  const before=beforeMove(s);
  const priorDamage=s.phase==='dice' && ['reroll','flip0','flip1'].includes(id)?damage(s):null;
  const roll=['apply','settle'].includes(id)?{values:[...s.dice],side:id==='settle'?'field':s.roll.side==='enemy'?'enemy':'hero'}:null;
  const applied=applyMove(s,id);
  if(applied){
    finishMove(s,id,before);
    if(roll)s.feedback.roll=roll;
    if(priorDamage!==null && priorDamage!==damage(s))s.feedback.previousDamage=priorDamage;
  }
  return applied;
}
function applyMove(s,id){
  const c=rooms[s.result];
  if(id==='foodHp'||id==='foodEn'){change(s,'food',-1);change(s,id==='foodHp'?'hp':'en',1);note(s,'A ration restores one '+(id==='foodHp'?'health.':'energy.'));return true;}
  if(id==='potion'||id==='potionLoot'){
    spendItem(s,'Potion',id==='potionLoot'?s.loot:undefined);
    change(s,'hp',2);change(s,'en',2);note(s,'You drink a potion.');return true;
  }
  if(id==='turnip'){
    spendItem(s,'Turnip');change(s,'en',3);note(s,'You eat your turnip.');return true;
  }
  if(id.startsWith('strike')){
    const cost=Number(id.slice(-1));
    if(!cost){const n=1+Math.max(0,weaponBonuses(s).length-enemies[s.foe.name].defense);note(s,'Quick strike deals '+n+' damage.');hitFoe(s,n);}
    else{change(s,'en',-cost);s.roll={side:'hero',cost};s.dice=[];s.phase='readyRoll';}return true;
  }
  if(id==='flip0'||id==='flip1'){const i=Number(id.slice(-1));s.dice[i]=7-s.dice[i];s.flags.flip=true;note(s,'Kroling turned a die.');
    if(s.roll.side==='enemy'&&s.foe.name==='Skelepede'&&s.dice[0]===s.dice[1]){
      rerollSkelepedeDoubles(s);note(s,'The Skelepede rerolls doubles.');
    }
    return true;}
  if(id.startsWith('altar')){altar(s,Number(id.slice(-1)));return true;}
  switch(id){
    case 'enter':case 'skip':{
      const [a,b]=s.deck.splice(0,2);s.first=id==='enter';s.map=s.first?a:b;s.result=s.first?b:a;s.queue=[...rooms[s.map].icons];
      s.phase='reveal';s.icon=null;s.dice=[];
      note(s,s.first?'Kept '+a+'.':'Passed '+a+'.');break;
    }
    case 'flip':
      s.trail??=[];s.trail.push({level:s.level,room:s.room,map:s.map,result:s.result});
      note(s,'Revealed '+s.map+' with the reverse of '+s.result+'.');
      next(s);break;
    case 'roll':rollAttack(s,s.roll.side,s.roll.cost);break;
    case 'settle':{
      const {kind,phase}=s.fieldRoll;const rolls=s.dice;const result=fieldResult(s);
      s.phase=phase;delete s.fieldRoll;
      if(kind==='fish'||kind==='net'){
        const msg='Fishing roll '+rolls.join(' / ')+'. '+storeFood(s,result.food);
        if(s.race==='Merfolk'){note(s,msg);s.phase='tide';}else complete(s,msg);
      }else if(kind==='gather'){
        const d=rolls[0];
        const outcome=result.energy?(s.en?'Lost one energy.':'Energy is already at zero.'):storeFood(s,result.food);
        if(result.energy)change(s,'en',-1);
        complete(s,'Grove roll '+d+'. '+outcome);
      }else{
        const d=rolls[0],{loss}=result;change(s,c.stat,-loss);
        complete(s,'Toolkit roll '+d+'. Trap costs '+loss+' '+(c.stat==='hp'?'health.':'energy.'));
      }break;
    }
    case 'advance':
      if(s.room<6)s.room++;else{
        if(s.level===5){end(s,'The fifth level claims you.');break;}
        s.level++;s.room=1;s.flags={};s.deck=shuffled();
        if(s.food){change(s,'food',-1);note(s,'You eat a ration on the descent.');}else{change(s,'hp',-3);note(s,'Hunger costs three health on the descent.');if(death(s))break;}
      }
      s.phase='explore';s.map=null;s.result=null;break;
    case 'engage':
      if(s.foe.name==='Watcher'){change(s,'en',-1);note(s,'The Watcher drains one energy.');}
      s.phase=s.foe.name==='Doom Skull'?'enemyTurn':'attack';break;
    case 'enemy':rollAttack(s,'enemy');break;
    case 'reroll':s.dice=pair();break;
    case 'apply':applyDice(s);break;
    case 'throw':spendItem(s,'Axe');s.roll={side:'throw',cost:0};s.dice=[];s.phase='readyRoll';break;
    case 'scroll':spendItem(s,'Scroll');victory(s,true);break;
    case 'wedge':case 'ring':
      if(id==='ring'){change(s,'favor',-1);s.flags.ring=true;}else spendItem(s,'Wedge');
      complete(s,'Escaped '+s.foe.name+'.');break;
    case 'disarm':case 'fish':case 'net':case 'gather':
      s.fieldRoll={kind:id,phase:s.phase};s.dice=Array.from({length:id==='net'?3:1},die);
      s.phase='fieldDice';break;
    case 'take':
      change(s,c.stat,-c.amount);complete(s,'Trap costs '+c.amount+' '+(c.stat==='hp'?'health.':'energy.'));break;
    case 'rest':case 'both':case 'forage':{
      let message='';
      if(id!=='forage'){
        const recover=campRecovery(s);change(s,'hp',recover.hp);change(s,'en',recover.en);
        message='Rested at camp.'+(recover.bonus?' '+recover.bonus:'');
      }
      if(id!=='rest')message+=(message?' ':'')+storeFood(s,1);
      complete(s,message);break;
    }
    case 'pass':{
      const msg='You continue past the '+(s.phase==='Water'?'water.':'grove.');
      if(s.phase==='Water'&&s.race==='Merfolk'){note(s,msg);s.phase='tide';}else complete(s,msg);break;
    }
    case 'heal':case 'charge':change(s,id==='heal'?'hp':'en',1);complete(s,'The water replenishes you.');break;
    case 'escape':{
      const stat=s.food?'food':s.en?'en':'hp',cost=stat==='food'?1:stat==='en'?2:3;
      const n=Math.min(cost,s[stat]);change(s,stat,-cost);complete(s,'The maze costs '+n+' '+({food:'food',en:'energy',hp:'health'}[stat])+'.');break;
    }
    case 'loot':
      if(c.loot==='Shard'){shard(s,'A shard in the chest');if(s.phase!=='end')next(s);}
      else if(c.loot==='Empty'||s.loot.includes(c.loot))complete(s,'The chest is empty.');
      else if(c.loot==='Mimic'){
        const max=enemies.Mimic.hp+s.level;s.foe={name:'Mimic',hp:max,max};s.phase='encounter';note(s,'The chest is a Mimic!');
      }else{s.foundItem=c.loot;s.phase='foundLoot';note(s,'Revealed '+c.loot+'.');}break;
    case 'claim':s.loot.push(s.foundItem);note(s,'Took '+s.foundItem+'.');delete s.foundItem;next(s);break;
    case 'trade':spendItem(s,'Turnip');shard(s,'The Pigman accepts your turnip');if(s.phase!=='end')next(s);break;
    case 'shard':shard(s,'A gift from the '+s.phase.toLowerCase());if(s.phase!=='end')next(s);break;
    case 'bless':change(s,'favor',1);complete(s,'The Pigman grants one favor.');break;
    case 'full':s.hp=s.maxHp;complete(s,'The altar restores you to full health.');break;
  }
  return true;
}
