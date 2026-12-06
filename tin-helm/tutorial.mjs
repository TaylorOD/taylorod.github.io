import {start, actions, step, damage} from './game.mjs';
import {classes, enemies} from './cards.mjs';
import {diceTray} from './dice.mjs';

export function practiceHand() {
  const game = start('Gnome','Alchemist');
  const pair = ['Kitchen','Old Well'];
  game.deck = [...pair,...game.deck.filter(name=>!pair.includes(name))];
  return {game, outcome:''};
}

export function advanceLesson(lesson, move) {
  const game = lesson.game;
  if (lesson.outcome) return false;
  const resolving = game.phase === 'dice' && move === 'apply';
  const foe = game.foe?.name;
  const points = resolving ? damage(game) : 0;
  if (!step(game, move)) return false;
  if (resolving) {
    const result = game.phase === 'enemyTurn' ? `Next, ${foe} would roll an attack.` : 'You defeated your enemy and can resolve the next room symbol.';
    lesson.outcome = `Your attack dealt ${points} damage. ${result}`;
  }
  return true;
}

export function tutorial(lesson, face, finishLabel) {
  const s = lesson.game;
  if (lesson.outcome) {
    return `<section class="lesson lessonEnd"><img class="lessonGate" src="./print/guide-gate.png" alt=""><h3 tabindex="-1">You’ve played your first attack.</h3><p>${lesson.outcome}</p><p>In your delve, keep exploring until you find all three shards. You have five levels.</p><button class="primary" data-lesson="finish">${finishLabel}</button></section>`;
  }
  let title, copy, art;
  const options = actions(s);
  let moves = options;
  const card = (type,name,label,action) => {
    const picture = face(type,name,label);
    if (!action) return picture;
    return picture.replace(/data-zoom="[^"]+"/,`data-practice="${action}"`).replace(/aria-label="[^"]+"/,`aria-label="Flip ${label}"`);
  };
  switch (s.phase) {
    case 'explore':
      title = 'Keep this room?';
      copy = 'You’re a Gnome Alchemist looking for three shards. The Kitchen has an enemy, then a campsite. Keep it, or take your chances on the next room.';
      art = card('room',s.deck[0],s.deck[0]); break;
    case 'reveal':
      title = 'Flip the other card';
      copy = `You chose the ${s.map}. Flip the ${s.result} card to discover which enemy the first symbol means.`;
      art = card('room',s.result,s.result,'flip'); break;
    case 'encounter':
      title = 'Read the enemy row';
      copy = `Match the first symbol on the ${s.map} map to the enemy row on this results card. It names your opponent: ${s.foe.name}.`;
      art = card('result',s.result,s.result+' result'); break;
    case 'attack':
      title = 'Commit your energy';
      copy = `${enemies[s.foe.name].power} You have ${s.en} energy. For this attack, try one of the three bonuses printed on your Alchemist card.`;
      art = card('class',s.role,s.role);
      moves = options.filter(option=>/^strike[1-3]$/.test(option.id)); break;
    case 'readyRoll':
      title = 'Roll both dice';
      copy = `You spent ${s.roll.cost} energy for a +${classes[s.role].attack[s.roll.cost]} bonus against ${s.foe.name}. Tap the dice to attack.`;
      art = card('foe',s.foe.name,s.foe.name); break;
    case 'dice': {
      title = 'Read your roll';
      const [a,b] = s.dice;
      copy = a===b ? `Double ${a}s! This attack misses, even with your energy bonus.` :
        `The dice are ${Math.abs(a-b)} apart. Add ${classes[s.role].attack[s.roll.cost]} for your attack and subtract ${enemies[s.foe.name].defense} for armor. You deal ${damage(s)} damage.`;
      art = card('foe',s.foe.name,s.foe.name); break;
    }
  }
  const controls = s.phase==='readyRoll' ? `<button class="rollTarget" data-practice="roll" aria-label="Roll your attack">${diceTray([2,5],'Roll your dice',{ready:true,side:'hero',owner:'Your attack'})}</button>` :
    (s.phase==='dice'?diceTray(s.dice,damage(s)+' damage to '+s.foe.name,{side:'hero',owner:'Your attack'}):'') +
    '<div class="choices">'+moves.map(m=>`<button class="choice" data-practice="${m.id}">${m.label}${m.detail?`<small>${m.detail}</small>`:''}</button>`).join('')+'</div>';
  return `<section class="lesson"><div class="lessonArt">${art}</div><div class="lessonCopy"><span class="rubric">Practice hand</span><h3 tabindex="-1">${title}</h3><p>${copy}</p>${controls}</div></section>`;
}
