export const races = {
  Human:{hp:9,en:7,food:0,back:'Alchemist',power:'Choose an extra piece of starting gear.'},
  Gnome:{hp:6,en:9,food:1,back:'Marauder',power:'Rest and gather food on the same campsite visit.'},
  Kroling:{hp:8,en:8,food:0,back:'Footpad',power:'Once per level, turn one combat die to its opposite face.'},
  Merfolk:{hp:7,en:8,food:1,back:'Parson',power:'Recover one health or energy at water.'}
};
export const classes = {
  Alchemist:{hp:3,en:4,attack:[0,2,4,6],gear:['Books','Potion']},
  Marauder:{hp:5,en:2,attack:[0,1,5,8],gear:['Axe','Bedroll']},
  Footpad:{hp:3,en:3,attack:[0,2,5,7],gear:['Dagger','Toolkit']},
  Parson:{hp:4,en:3,attack:[0,3,5,7],gear:['Mace','Scroll']}
};
export const pairs=[['Axe','Books'],['Dagger','Mace'],['Potion','Bedroll'],['Scroll','Toolkit']];
export function extraGear(role){return pairs.filter(pair=>!pair.some(x=>classes[role].gear.includes(x))).flat();}
export const items={
 Axe:'Reroll doubles on your attack, or throw the axe for the sum of two dice.',
 Books:'Rest restores one additional energy.',Dagger:'Deal one extra damage when you take the first room.',
 Mace:'Deal one extra damage against undead foes.',Potion:'Use once to recover two health and two energy.',
 Bedroll:'Rest restores one additional health.',Scroll:'Discard to defeat an undead foe without earning favor.',
 Toolkit:'Attempt to disarm a trap. A 1 doubles its effect, 2–3 leaves it intact, and 4–6 avoids it.',
 'Gill Net':'Roll up to three fishing dice at water.',Ring:'Once per level, spend one favor to escape a fight.',
 Shield:'Block one damage per hit. An incoming hit of six or more breaks the shield after it protects you.',
 Sword:'Doubles on your attack give five base damage.',Symbol:'At an altar, you may take the next blessing tier.',
 Turnip:'Trade it to the Pigman for a shard, or eat it to recover three energy.',Wedge:'Discard to escape a fight.'
};
const maps=[
 ['Catacombs','Enemy Random','Skelepede','hp',2,'Labyrinth','Potion'],
 ['Chasm','Enemy','Wraith','en',2,'Skelepede','Empty'],
 ['Clearing','Random Campsite','Skelepede','hp',0,'Shrine','Symbol'],
 ['Corridor','Trap Random','Speyeder','en',1,'Grove','Turnip'],
 ['Kitchen','Enemy Campsite','Dark Rats','hp',2,'Labyrinth','Wedge'],
 ['Old Well','Enemy Water','Watcher','hp',2,'Dark Rats','Empty'],
 ['Quarters','Enemy Loot','Wraith','hp',2,'Pigman','Shield'],
 ['Sanctum','Trap Enemy','Possessor','en',2,'Doom Skull','Mimic'],
 ['Sewers','Trap Campsite Water','Watcher','en',1,'Pigman','Gill Net'],
 ['Stash','Loot','Dark Rats','hp',0,'Altar','Shard'],
 ['Statue','Trap Loot','Doom Skull','hp',1,'Grove','Ring'],
 ['Waterfall','Random Water','Doom Skull','hp',1,'Altar','Sword']
];
export const rooms=Object.fromEntries(maps.map(([name,icons,enemy,stat,amount,random,loot])=>[name,{icons:icons.split(' '),enemy,stat,amount,random,loot}]));
const foes=[
 ['Dark Rats',2,0,0,1,false,'Defeating the pack gives you a ration.'],
 ['Doom Skull',4,0,0,1,true,'Strikes before you do.'],
 ['Mimic',4,1,1,0,false,'Its favor reward equals the current level.'],
 ['Possessor',6,1,1,2,false,'Carries a shard.'],
 ['Skelepede',3,0,1,1,true,'Rerolls doubles on its attacks.'],
 ['Speyeder',3,1,0,1,false,'A successful hit drains one energy.'],
 ['Watcher',4,1,1,2,false,'Drains one energy before combat.'],
 ['Wraith',5,1,0,2,true,'A successful hit costs you one favor.']
];
export const enemies=Object.fromEntries(foes.map(([name,hp,attack,defense,favor,undead,power])=>[name,{hp,attack,defense,favor,undead,power}]));
