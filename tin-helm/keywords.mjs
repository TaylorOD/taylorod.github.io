import {classes, enemies, items, races, rooms} from './cards.mjs';

export const definitions = {
  Enemy: 'Read the enemy row on the paired result card. Turn up that foe, add the dungeon level to its printed health, and resolve combat.',
  Trap: 'Read the trap row on the paired result card. Lose the listed health or energy. A zero means you cross safely. A Toolkit can disarm a trap.',
  Encounter: 'The question mark points to the encounter row on the paired result card. Resolve the named location or enemy.',
  Loot: 'Read the chest row on the paired result card. It can give you an item or a shard, be empty, or reveal a Mimic.',
  Campsite: 'Choose to rest for two health and one energy, or forage for one food. A Gnome gets both. Books and a Bedroll improve rest.',
  Water: 'You may fish. Roll one die and gain one food on a five or six. A Gill Net gives you three fishing dice. Merfolk also recover one health or one energy.',
  'Enemy health': 'Start at the health printed on the enemy plus the current dungeon level. Track the remaining health here until the enemy reaches zero.',
  Tracker: 'The four tracker cards record health, energy, food, favor, dungeon level and enemy health. The colored pieces mark current values.',
  Discard: 'Remove the indicated card after using its effect. Spent starting trappings stay discarded. Spent loot can be found again.',
  'Room symbol': 'Read each map symbol from left to right. Match enemy, trap, encounter and loot symbols to their rows on the paired result card. Campsite and water have their own rules.',
  Health: 'Damage reduces health. At zero your delve ends. Healing stops at your starting maximum.',
  Energy: 'Spend energy before rolling to add your class’s attack bonus. Rest, food, and certain items can restore it up to your starting maximum.',
  Food: 'Carry up to five food. One ration restores one health or one energy from your pack. Descending to a new level costs one food, or three health if you have none.',
  Favor: 'Defeating foes and accepting the Pigman’s blessing can earn favor. It determines your altar reward and scores two points per favor.',
  Shard: 'Collect three Shards of Brahm before the end of level five to win. Each shard scores ten points.',
  Level: 'Each dungeon level has six rooms. Enemy starting health increases with the level. After the fifth level your delve ends.',
  Room: 'Choose the visible map or commit to the next map unseen. Flip the other card for its results, then resolve the map symbols from left to right.',
  'Result card': 'The reverse of the other dungeon card supplies outcomes for this room. Only read the rows that match the map’s symbols.',
  'Dungeon deck': 'Twelve double-sided cards make six rooms per level. Deal two per room and shuffle all twelve again when you descend.',
  Combat: 'The adventurer usually attacks first. Alternate attacks until the foe falls, you escape, or you run out of health.',
  Attack: 'Spend one, two, or three energy and roll two dice. Take their difference, add your class and gear bonuses, then subtract enemy defense. A foe adds its attack value to its own roll.',
  Defense: 'Subtract the enemy’s defense from an ordinary attack. Damage can fall to zero. A quick strike always gets one damage through.',
  Damage: 'Damage reduces the target’s health. A normal attack uses the difference between the two dice and applies bonuses and defense.',
  Dice: 'Combat uses two six-sided dice. Subtract the lower from the higher. Fishing, gathering and disarming use their own roll results.',
  Doubles: 'Both dice show the same number. An ordinary attack misses. A Sword changes your result, an Axe can reroll it, and a Skelepede rerolls its own doubles.',
  'Quick strike': 'Spend no energy and roll no dice. Deal one guaranteed damage. Applicable gear can add damage after defense.',
  Piercing: 'The guaranteed point from a quick strike ignores enemy defense.',
  Undead: 'An enemy marked with the skull. A Mace adds one damage against undead and a Scroll can defeat one immediately.',
  Trappings: 'Your class supplies two starting items. Read each item for its effect. Humans may choose an additional unused trapping.',
  Equipment: 'Your pack holds starting trappings and the loot you find. Some powers apply automatically. Others let you spend or discard an item.',
  Ancestry: 'Your ancestry supplies base health, energy, starting food, and a special ability. Choose a class from a different physical card.',
  Class: 'Your class adds health and energy, sets your attack bonuses, and gives you two starting trappings.',
  Ability: 'Read the power on the character, item, or enemy card. Its text tells you what changes and when it applies.',
  Rest: 'At a campsite, recover two health and one energy. A Bedroll adds one health and Books add one energy.',
  Forage: 'At a campsite, gain one food, up to your limit of five.',
  Fishing: 'At water, each five or six on your fishing dice earns one food. Fishing is optional.',
  Disarm: 'Use a Toolkit to roll against a trap. One doubles its cost, two or three leave it unchanged, and four to six avoid it.',
  Grove: 'You may roll to gather mushrooms. A one costs one energy, two finds nothing, three or four gives one food, and five or six gives two food.',
  Labyrinth: 'Escape by spending one food. With no food, lose up to two energy. With neither, lose three health.',
  Pigman: 'Accept his blessing for one favor, or trade him a Turnip for one shard.',
  Shrine: 'Claim one Shard of Brahm when you resolve this encounter.',
  Altar: 'Your favor sets the reward. At ten favor, choose full health or one shard. A Symbol lets you use the next reward tier.',
  Empty: 'The chest contains nothing. Continue to the next room symbol.',
  Score: 'Add ten per shard, two per favor, and your remaining health, energy and food. Subtract twice your ending level.',
  ...items
};
for (const [name, card] of Object.entries(races)) definitions[name] = card.power;
for (const [name, card] of Object.entries(classes)) definitions[name] = `Spend one, two or three energy to add ${card.attack.slice(1).join(', ')} damage respectively. Start with ${card.gear.join(' and ')}.`;
for (const [name, card] of Object.entries(enemies)) definitions[name] = card.power + ` Base health ${card.hp}, attack ${card.attack}, defense ${card.defense}.`;

const aliases = {
  'Shards of Brahm':'Shard','Shard of Brahm':'Shard',shards:'Shard',traps:'Trap',enemies:'Enemy',foe:'Enemy',foes:'Enemy',
  'random encounter':'Encounter',random:'Encounter',encounters:'Encounter',chest:'Loot',chests:'Loot',
  campsites:'Campsite',camp:'Campsite',resting:'Rest',foraging:'Forage',fish:'Fishing',disarming:'Disarm',
  armor:'Defense',defence:'Defense',attacks:'Attack',strike:'Attack',die:'Dice',roll:'Dice',rolls:'Dice',
  'piercing damage':'Piercing','quick attack':'Quick strike',ration:'Food',rations:'Food',levels:'Level',rooms:'Room',
  'trap disarm':'Disarm',trackers:'Tracker',symbols:'Room symbol',trapping:'Trappings',gear:'Equipment',race:'Ancestry',races:'Ancestry',classes:'Class',
  skill:'Ability',power:'Ability',ability:'Ability',abilities:'Ability',scoring:'Score',
  'result cards':'Result card','results card':'Result card','dungeon cards':'Dungeon deck','dungeon card':'Dungeon deck',
  turnips:'Turnip',merfolk:'Merfolk',humans:'Human',gnomes:'Gnome',undead:'Undead'
};
const dictionary = new Map(Object.keys(definitions).map(term=>[term.toLowerCase(),term]));
for (const [text,term] of Object.entries(aliases)) if (term) dictionary.set(text.toLowerCase(),term);
export const canonical = word=>dictionary.get(String(word).toLowerCase());
const escaped = word=>word.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const phrase = new RegExp('\\b(?:'+[...dictionary.keys()].sort((a,b)=>b.length-a.length).map(escaped).join('|')+')\\b','gi');
export function matches(text) {
  return Array.from(text.matchAll(phrase),m=>({start:m.index,label:m[0],term:m[0]==='symbol'?'Room symbol':canonical(m[0])}));
}

export function roomHint(name,term) {
  const room=rooms[name];
  const index=room?.icons.findIndex(icon=>canonical(icon)===term);
  return index>=0?`${name} · Symbol ${index+1} of ${room.icons.length}, read left to right.`:'';
}
export function resultHint(name,row) {
  const card=rooms[name];
  if (!card) return '';
  const value={Enemy:card.enemy,Encounter:card.random,Loot:card.loot,Trap:card.amount?card.amount+' '+(card.stat==='hp'?'health':'energy'):'0 · cross safely'}[row];
  return value?`${name} · ${row} row: ${value}.`:'';
}
