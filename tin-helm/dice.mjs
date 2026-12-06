// Face normals use CSS cube coordinates. Opposite faces always total seven.
const faces = [
  { value: 1, x: 0, y: 0, pips: [5] },
  { value: 2, x: 0, y: 90, pips: [1, 9] },
  { value: 3, x: 90, y: 0, pips: [1, 5, 9] },
  { value: 4, x: -90, y: 0, pips: [1, 3, 7, 9] },
  { value: 5, x: 0, y: -90, pips: [1, 3, 5, 7, 9] },
  { value: 6, x: 0, y: 180, pips: [1, 3, 4, 6, 7, 9] }
];

function cubeSurface(face) {
  const pipMarks = face.pips.map(n => {
    const row = Math.floor((n - 1) / 3) + 1;
    const column = ((n - 1) % 3) + 1;
    return `<i style="grid-area:${row}/${column}"></i>`;
  }).join('');
  return `<span class="thDieFace" style="--face-x:${face.x}deg;--face-y:${face.y}deg">${pipMarks}</span>`;
}

function die(value, ready) {
  const up = faces[value - 1];
  if (!up) throw new RangeError('Tin Helm dice have values from 1 through 6.');
  const accessible = ready ? 'aria-hidden="true"' : `role="img" aria-label="Die showing ${value}"`;
  const surfaces = faces.map(f => cubeSurface(f)).join('');
  return `<span class="thDieSlot" data-face="${value}" ${accessible} style="--land-x:${-up.x}deg;--land-y:${-up.y}deg">
    <span class="thDieShadow" aria-hidden="true"></span><span class="thDieTravel" aria-hidden="true"><span class="thDieCube">${surfaces}</span></span>
  </span>`;
}

function escapeText(value) {
  return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c]);
}

export function diceTray(values, caption, { ready = false, side = 'field', owner = '', adjustment = '' } = {}) {
  const dice = values.map(value => die(value, ready)).join('');
  const numbers = ready ? '' : `<b aria-hidden="true">${values.join(' · ')}</b>`;
  const heading = owner ? `<strong class="diceOwner">${escapeText(owner)}</strong>` : '';
  return `<span class="thDiceTray" data-side="${side}" data-ready="${ready}"><span class="thDiceMat">${heading}
    <span class="thDiceCast">${dice}</span>
    <span class="thDiceReadout">${numbers}<span>${escapeText(caption)}</span></span>${adjustment?'<small class="damageAdjustment">'+escapeText(adjustment)+'</small>':''}
  </span></span>`;
}

// Capture the table before its markup is replaced. Animations consume no game RNG.
const casts = new Set(['roll','enemy','reroll','fish','net','gather','disarm']);
const resolutions = new Set(['apply','settle']);
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function captureDice(container, moveId) {
  if (!container || reducedMotion() ||
      !(casts.has(moveId) || resolutions.has(moveId) || moveId==='flip0' || moveId==='flip1')) return;
  const trigger = container.querySelector(`[data-move="${moveId}"],[data-practice="${moveId}"]`);
  return {
    trigger: trigger?.getBoundingClientRect(),
    dice: [...container.querySelectorAll('.thDiceCast .thDieSlot')].map(slot=>({
      side: slot.closest('.thDiceTray').dataset.side,
      value: Number(slot.dataset.face),
      rect: slot.getBoundingClientRect()
    }))
  };
}

function animateFace(slot, kind, previous, origin) {
  const rect = slot.getBoundingClientRect();
  if (!rect.width) return;
  const source = faces[(previous?.value ?? 1)-1];
  slot.style.setProperty('--from-x', -source.x+'deg');
  slot.style.setProperty('--from-y', -source.y+'deg');
  if (origin) {
    // A long auto-scroll can move the entire tray. Keep the cast on the mat.
    const travel = (from,to,limit) => Math.max(-limit,Math.min(limit,from-to))+'px';
    slot.style.setProperty('--launch-x', travel(origin.left+origin.width/2, rect.left+rect.width/2, rect.width*.75));
    slot.style.setProperty('--launch-y', travel(origin.top+origin.height/2, rect.top+rect.height/2, rect.height*.34));
  }
  slot.dataset.diceMotion = kind;
  slot.classList.add(kind==='flip'?'thDieTurning':'thDieCasting');
}

// Carry a spent roll into the last-move receipt. When the receipt or the
// original tray is off screen, retire the dice at whichever end is visible.
function retireDice(container, previous) {
  if (!previous?.dice.length || !Element.prototype.animate) return;
  const receipt = container.querySelector('.rollImpact') || container.querySelector('.moveReceipt,.lessonEnd p');
  const target = receipt?.getBoundingClientRect();
  const visible = rect => rect && rect.width>0 && rect.right>0 && rect.left<innerWidth && rect.bottom>0 && rect.top<innerHeight;
  for (const [i,old] of previous.dice.entries()) {
    if (!visible(old.rect) && !visible(target)) continue;
    const endX = visible(target) ? target.left+9+i*12 : old.rect.left+old.rect.width/2;
    const endY = visible(target) ? target.top+target.height/2 : old.rect.top+4;
    const fromX = old.rect.left+old.rect.width/2;
    const fromY = old.rect.top+old.rect.height/2;
    // Keep both dice on screen during large layout shifts.
    const nearby = visible(old.rect) && Math.hypot(endX-fromX,endY-fromY)<360;
    const x = nearby ? fromX : endX;
    const y = nearby ? fromY : endY+24;
    const ghost = document.createElement('span');
    ghost.className = 'thSpentDie';
    ghost.dataset.side = old.side;
    ghost.dataset.diceMotion = 'settle';
    ghost.setAttribute('aria-hidden','true');
    ghost.style.left = x+'px';
    ghost.style.top = y+'px';
    ghost.style.width = (nearby ? old.rect.width : 24)+'px';
    ghost.innerHTML = cubeSurface(faces[old.value-1]);
    container.append(ghost);
    const flight = ghost.animate([
      {transform:'translate(-50%,-50%) scale(.94)',opacity:.96},
      {transform:`translate(-50%,-50%) translate(${endX-x}px,${endY-y}px) scale(.3)`,opacity:0}
    ],{duration:450,delay:i*44,easing:'cubic-bezier(.28,.08,.34,1)',fill:'both'});
    flight.onfinish = flight.oncancel = () => ghost.remove();
  }
}

export function animateDiceMove(container, moveId, previous) {
  if (!container || reducedMotion()) return;
  if (resolutions.has(moveId)) {
    retireDice(container,previous);
    return;
  }
  const selected = moveId==='flip0' ? 0 : moveId==='flip1' ? 1 : -1;
  if (selected<0 && !casts.has(moveId)) return;
  const slots = [...container.querySelectorAll('.thDiceCast .thDieSlot')];
  const old = previous?.dice || [];
  // Turning a die can trigger the Skelepede's mandatory reroll of doubles.
  const rerolled = selected>=0 && old.length===2 && slots.length===2 &&
    (Number(slots[selected].dataset.face)!==7-old[selected].value ||
     Number(slots[1-selected].dataset.face)!==old[1-selected].value);
  const kind = rerolled || moveId==='reroll' ? 'reroll' : selected>=0 ? 'flip' : 'cast';
  slots.forEach((slot,i)=>{
    if (kind==='flip' && i!==selected) return;
    animateFace(slot,kind,old[i],old[i]?.rect || previous?.trigger);
  });
}

export function animateRoll(container, {index,flip=false}={}) {
  animateDiceMove(container,flip?'flip'+index:'roll');
}
