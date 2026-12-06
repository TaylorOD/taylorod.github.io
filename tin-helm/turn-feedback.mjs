import {rooms} from './cards.mjs';

const labels={hp:'Health',en:'Energy',food:'Food',favor:'Favor',shards:'Shards',level:'Level'};

export function beforeMove(s){
  const values=Object.fromEntries(Object.keys(labels).map(key=>[key,s[key]]));
  return {values,foe:s.foe,foeHp:s.foe?.hp,logLength:s.log.length};
}

function changesAfter(s,before,id){
  const changes=[];
  function add(key,label,from,to){
    if(from!==to)changes.push({key,label,before:from,after:to});
  }
  for(const [key,label] of Object.entries(labels))add(key,label,before.values[key],s[key]);
  if(before.foe && before.foe!==s.foe){
    const gone=id==='ring'||id==='wedge';
    add('foe',before.foe.name,before.foeHp,gone?null:0);
  }
  if(s.foe)add('foe',s.foe.name,s.foe===before.foe?before.foeHp:null,s.foe.hp);
  return changes;
}

export function finishMove(s,id,before){
  const changes=changesAfter(s,before,id);
  const notes=s.log.slice(before.logLength);
  let message=notes.join(' ');
  // These decisions change turn or dice state before a tracker moves.
  if(id==='roll'||id==='enemy'||id==='reroll') {
    const actor=s.roll.side==='enemy'?s.foe.name:'You';
    message=actor+' rolled '+s.dice.join(' and ')+'.';
  } else if(s.phase==='fieldDice' && ['fish','net','gather','disarm'].includes(id)){
    const activity={fish:'Fishing',net:'Gill net',gather:'Gathering',disarm:'Disarming'}[id];
    message=activity+' roll: '+s.dice.join(', ')+'.';
  } else if(!message){
    if(id.startsWith('strike'))message='You committed '+s.roll.cost+' energy to your attack.';
    else if(id==='advance')message='You entered room '+s.room+' on level '+s.level+'.';
    else if(id==='engage')message=s.foe.name+' is ready for combat.';
    else if(id==='throw')message='You discarded your Axe to throw it.';
  }
  if(['rest','both','forage'].includes(id) && !changes.length)message+=' Your supplies were already full.';
  if(!notes.length && message)s.log.push(message);
  s.feedback={message:message||s.last,changes,fromPack:['foodHp','foodEn','turnip','potion','potionLoot'].includes(id)};
  s.last=s.feedback.message;
}

export function turnPrompt(s){
  const foe=s.foe?.name||'the enemy';
  switch(s.phase){
    case 'explore':return 'Keep '+s.deck[0]+', or risk the next room unseen.';
    case 'reveal':return 'Flip '+s.result+' to read the results for '+s.map+'.';
    case 'encounter':return 'Turn up '+foe+' to begin the fight.';
    case 'attack':return 'Choose how to attack '+foe+'.';
    case 'readyRoll':return s.roll.side==='throw'?'Roll both dice for your thrown Axe.':'Roll both dice for your attack.';
    case 'enemyTurn':return 'Roll the attack for '+foe+'.';
    case 'dice':return s.roll.side==='enemy'?'Resolve the roll against your adventurer.':'Resolve your roll against '+foe+'.';
    case 'fieldDice':return 'Apply your '+({fish:'fishing',net:'fishing',gather:'gathering',disarm:'disarm'}[s.fieldRoll.kind])+' roll.';
    case 'Trap':return 'Cross the trap'+(s.gear.includes('Toolkit') && rooms[s.result].amount?' or try your Toolkit.':'.');
    case 'Campsite':return s.race==='Gnome'?'Rest and forage at the campsite.':'Choose whether to rest or forage.';
    case 'Water':return 'Fish here or leave the water.';
    case 'tide':return 'Choose what your Merfolk recovers.';
    case 'Grove':return 'Gather mushrooms or leave the grove.';
    case 'Loot':return 'Turn up the loot in the chest.';
    case 'foundLoot':return 'Add '+s.foundItem+' to your pack.';
    case 'Labyrinth':return 'Find your way out of the labyrinth.';
    case 'Pigman':return s.loot.includes('Turnip')?'Take the blessing or trade your Turnip for a shard.':'Accept the Pigman’s blessing.';
    case 'Shrine':return 'Collect the shard from the shrine.';
    case 'Altar':return 'Choose your altar reward.';
    case 'cleared':return s.room<6?'Reveal room '+(s.room+1)+'.':s.level===5?'Finish the fifth level.':'Descend to level '+(s.level+1)+'.';
    case 'end':return s.shards===3?'You found all three shards.':'Your delve has ended.';
  }
}

export function turnContext(s){
  if(s.phase==='end')return 'Final score';
  if(s.phase==='explore')return 'Choose a map';
  if(s.phase==='reveal')return 'Room chosen · '+s.map;
  if(s.phase==='cleared')return s.map+' · Room cleared';
  const count=rooms[s.map]?.icons.length;
  const icon=s.icon==='Random'?'Encounter':s.icon;
  return count && icon?s.map+' · '+icon+' · Symbol '+(count-s.queue.length)+' of '+count:'Your move';
}
