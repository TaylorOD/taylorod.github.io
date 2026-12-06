const pages = [
  ['The three shards', 'Find all three Shards of Brahm before the fifth level ends.'],
  ['Set the table', 'The illustrated layout shows where the decks, character cards, and four trackers go.'],
  ['Build an adventurer', 'Choose an ancestry, then a class from a different card. Add their health and energy to find your starting limits.'],
  ['Food and starting gear', 'Your ancestry determines starting food. Your class lists the trappings you carry.'],
  ['Prepare the dungeon', 'Shuffle the twelve dungeon cards map-side up and keep both dice within reach.'],
  ['Choose a room', 'Each level has six rooms. Look at the top map, then choose to keep it or commit to the next one sight unseen.'],
  ['Flip and read', 'One card supplies the map and the other supplies the results. Read the map symbols from left to right.'],
  ['Enemy, trap, encounter', 'Match each of these symbols with the same row on the result card.'],
  ['Loot, camp, water', 'Open chests for loot, rest or forage at camp, and fish at water.'],
  ['Read an enemy', 'Add the dungeon level to the health printed on the enemy. Read its special power before attacking.'],
  ['Choose your attack', 'Your class card shows the bonus for spending one, two, or three energy. A quick strike costs no energy.'],
  ['Resolve combat', 'For a normal attack, take the difference between the dice, add your bonus, then subtract armor. Doubles usually miss.'],
  ['Descend and find shards', 'At a descent, spend one food or lose three health. Shards can come from encounters, treasure, and a Possessor.'],
  ['End the game', 'The third shard wins. For your score, add ten per shard, two per favor, and your remaining health, energy, and food. Subtract twice your final level.']
];
const encounters = ['Altar','Campsite','Grove','Labyrinth','Pigman','Shrine'];
export const ruleCards = pages.map(([title],index)=>({
  title, stock:'mint', zoom:'./cards/rule-'+String(index+1).padStart(2,'0')+'.png'
}));

export function fieldGuide(face, page, sections = {}) {
    const [title,caption] = pages[page-1];
    const options = pages.map(([name],i) => `<option value="${i+1}" ${page===i+1?'selected':''}>${i+1}. ${name}</option>`).join('');
    const book = `<div class="folio"><div class="folioPrint">${face('rule',String(page).padStart(2,'0'),title)}</div>
      <div class="folioCopy"><span class="rubric">Rule card ${page} of ${pages.length}</span><h3>${title}</h3><p>${caption}</p></div>
      <div class="folioControls"><label for="guidePage">Jump to a page</label><select id="guidePage">${options}</select>
      <div class="folioNav"><button class="tab" data-page="${page-1}" ${page===1?'disabled':''}>Previous</button>
      <button class="tab" data-page="${page+1}" ${page===pages.length?'disabled':''}>Next</button></div></div></div>`;
  const cards = encounters.map(name=>`<figure>${face('ref',name)}<figcaption>${name}</figcaption></figure>`).join('');
  const rulings = '<dl class="rulings"><dt>Spent equipment</dt><dd>Discarded loot can turn up again. Spent starting gear stays discarded.</dd><dt>Labyrinth</dt><dd>If you have one energy left when you owe two, spend it to get out.</dd><dt>Shield</dt><dd>A hit of six or more breaks the shield after it absorbs one damage.</dd><dt>Sword and axe</dt><dd>A sword gives five base damage on doubles. A thrown axe deals the sum of the dice.</dd></dl>';
  return `<div class="guideMenu"><div class="guideCover"><img src="./print/guide-gate.png" alt=""><div><h3>Tin Helm</h3><p>A game by Jason Glover</p></div></div>
    <div class="guideActions"><button class="tab" data-lesson="begin">Play tutorial</button><button class="tab" data-ui="new">New game</button></div></div>
    <section aria-labelledby="guideBookHeading"><h3 id="guideBookHeading" class="ruled guideBookHeading">Rulebook</h3>${book}</section>
    <div class="guideReferences"><details data-guide-reference="encounters"${sections.encounters?' open':''}><summary class="tab">Encounter cards</summary><div class="encounterIndex">${cards}</div></details>
    <details data-guide-reference="rulings"${sections.rulings?' open':''}><summary class="tab">Table rulings</summary>${rulings}</details></div>`;
}
