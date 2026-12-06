import {movements} from './card-movements.mjs';
// Only inspect printed faces already mounted in the UI. The rules engine owns the turn.
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let session;

export function cancelTableMotion() {
  if (!session) return;
  const current = session;
  session = undefined;
  current.events.abort();
  for (const animation of current.animations) animation.cancel();
  for (const mount of current.covered) mount.removeAttribute('data-card-in-flight');
  current.layer.remove();
}

function readFace(element) {
  if (!element) return null;
  const image = element.matches('img') ? element : element.querySelector('img');
  if (!image) return null;
  const rect = element.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  return {rect, src:image.currentSrc || image.src, element, title:element.dataset.title || image.alt};
}

function position(root, selector) {
  const rect = root.querySelector(selector)?.getBoundingClientRect();
  return rect?.width && rect.height ? rect : null;
}

function faces(root) {
  const pair = root.querySelectorAll('.pair .cardSlot .face');
  return {
    map:readFace(pair[0]), result:readFace(pair[1]), active:readFace(root.querySelector('.activecard .face')),
    deck:position(root,'[data-pile="dungeon"]'), explored:position(root,'[data-pile="explored"]'),
    kit:position(root,'.tabs [data-panel="pack"]')
  };
}

const spent = {throw:'Axe',scroll:'Scroll',wedge:'Wedge',turnip:'Turnip',trade:'Turnip',
  potion:'Potion',potionLoot:'Potion',apply:'Shield'};

function itemFace(root,name,gearPotion=false) {
  if (!name) return null;
  for (const element of root.querySelectorAll('.kitCards .face, .hand .face, .detailPage>img')) {
    const face=readFace(element);
    if (!face || face.title!==name) continue;
    if (name==='Potion' && face.src.includes('trapping-potion')!==gearPotion) continue;
    return face;
  }
  return null;
}

export function captureTable(root,s,id) {
  cancelTableMotion();
  if (reduced() || typeof Element.prototype.animate!=='function') return null;
  if (root.querySelector('.lessonArt')) return {lesson:readFace(root.querySelector('.lessonArt .face'))};
  if (!s && id!=='start') return null;
  const dialog=root.ownerDocument.querySelector('dialog[open]');
  const bag=spent[id];
  const selected=id==='start'?[...root.querySelectorAll('.selection[aria-pressed="true"]')].map(readFace):[];
  const trail=id==='advance'?[...root.querySelectorAll('.floorTrail[open] .cardSlot .face')].map(readFace).filter(Boolean):[];
  if(id==='advance' && !trail.length){
    const top=readFace(root.querySelector('.trailStack img:last-child'));
    if(top)trail.push(top);
  }
  const gearPotion=id==='potion' && s?.gear.includes('Potion');
  return {...faces(root),selected,trail,kitLine:position(root,'.loadkit'),phase:s?.phase, foe:s?.foe, hp:s?.foe?.hp, found:s?.foundItem, level:s?.level, icon:s?.icon, shards:s?.shards,
    marks:[...root.querySelectorAll('.resolvedPair .face')].map(face=>face.querySelector('.readingMark')?.style.cssText),
    item:bag && (itemFace(dialog || root,bag,gearPotion) || itemFace(root,bag,gearPotion)), bag,
    held:bag && [...s.gear,...s.loot].filter(x=>x===bag).length,
    inDialog:!!dialog};
}

function visible(r) {
  return r && r.left<innerWidth && r.right>0 && r.top<innerHeight && r.bottom>0;
}

// A pile, pack button or viewport edge is a landing point, not the shape of a card.
function dock(rect,shape,width=29) {
  if (!rect || !shape?.width) return null;
  const w=Math.min(width,shape.width,rect.width,rect.height*shape.width/shape.height), h=w*shape.height/shape.width;
  return new DOMRect(rect.left+(rect.width-w)/2,rect.top+(rect.height-h)/2,w,h);
}

function local(rect,side=-1) {
  return new DOMRect(rect.left+side*Math.min(38,rect.width*.23),rect.top-12,rect.width*.8,rect.height*.8);
}

function atEdge(remote,near) {
  const w=Math.min(33,near.width), h=w*near.height/near.width;
  const x=Math.max(2,Math.min(innerWidth-w-2,remote.left+remote.width/2-w/2));
  const y=Math.max(2,Math.min(innerHeight-h-2,remote.top+remote.height/2-h/2));
  return new DOMRect(x,y,w,h);
}

function startSession(host) {
  const layer=document.createElement('div');
  layer.className='tableFlights';layer.setAttribute('aria-hidden','true');layer.inert=true;
  if (host.matches('dialog')) {
    const r=host.getBoundingClientRect();
    const inset=[r.top,innerWidth-r.right,innerHeight-r.bottom,r.left].map(n=>Math.max(0,n)+'px');
    layer.style.clipPath='inset('+inset.join(' ')+')';
  }
  host.append(layer);
  const events=new AbortController();
  const state={layer,events,animations:new Set(),covered:new Set(),count:0};
  session=state;
  for(const type of ['pointerdown','keydown','wheel','touchmove','pagehide']){
    window.addEventListener(type,cancelTableMotion,{capture:true,passive:true,signal:events.signal});
  }
  const width=window.innerWidth;
  window.addEventListener('resize',()=>{if(window.innerWidth!==width)cancelTableMotion();},{signal:events.signal});
  // A rule explanation or inspector may open from an assistive/keyboard click.
  document.addEventListener('beforetoggle',e=>{
    if(e.newState==='open' && e.target.matches('dialog')) cancelTableMotion();
  },{capture:true,signal:events.signal});
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',cancelTableMotion,{signal:events.signal});
  return state;
}

function printedSide(src,side) {
  const image=document.createElement('img');
  image.src=src;image.alt='';image.draggable=false;image.dataset.motionSide=side;
  return image;
}

function flight(host,route,from,to,front,back,target,delay=0,depart=false) {
  const [kind]=movements[route];
  if (!front || !from || !to) return;
  const started=visible(from),landed=visible(to);
  const sourceShape=from;
  if (!started) from=atEdge(sourceShape,to);
  if (!landed) to=atEdge(to,sourceShape);
  const state=session || startSession(host);
  const copy=document.createElement('div');
  copy.dataset.tableMotion=kind;copy.dataset.cardRoute=route;
  copy.style.width=to.width+'px';copy.style.height=to.height+'px';
  const paper=document.createElement('div');
  paper.className='flyingPaper';paper.append(printedSide(front,'front'));
  if (back) paper.append(printedSide(back,'back'));
  copy.append(paper);state.layer.append(copy);state.count++;

  const mount=landed && target?.element.closest('.cardMount');
  if (mount) {
    mount.setAttribute('data-card-in-flight','');state.covered.add(mount);
  }
  const duration=kind==='strike'?520:back?1560:1080;
  const timing={duration,delay,easing:'cubic-bezier(.36,.08,.28,1)',fill:'both'};
  const transform=(x,y,sx,sy,angle=0)=>
    'translate3d('+x+'px,'+y+'px,0) rotate('+angle+'deg) scale('+sx+','+sy+')';
  const sx=from.width/to.width,sy=from.height/to.height;
  const midX=(from.left+to.left)/2,midY=(from.top+to.top)/2;
  const angle=kind==='strike'?-4:to.left<from.left?-2:2;
  const startPose=transform(from.left,from.top,sx,sy);
  const endPose=transform(to.left,to.top,1,1);
  // If the next room panel placed the result below the fold, let the player
  // see the face turn where it was before it tucks into the table edge.
  const turnInPlace=back && started;
  const middle={transform:transform(midX,midY-(kind==='strike'?5:12),(sx+1)/2,(sy+1)/2,angle),opacity:1,offset:turnInPlace?.79:.49};
  const vanish=depart || !landed;
  const frames=[{transform:startPose,opacity:1}];
  if(turnInPlace)frames.push({transform:startPose,opacity:1,offset:.62});
  frames.push(middle);
  if(vanish)frames.push({transform:endPose,opacity:1,offset:.91});
  frames.push({transform:endPose,opacity:vanish?0:1});
  const travel=copy.animate(frames,timing);
  state.animations.add(travel);
  if (back) {
    const turning=paper.animate([
      {transform:'rotateY(0deg)'},{transform:'rotateY(0deg)',offset:.10},
      {transform:'rotateY(-90deg)',offset:.48},{transform:'rotateY(-180deg)',offset:.84},
      {transform:'rotateY(-180deg)'}
    ],{...timing,duration:turnInPlace?duration*.62:duration,easing:'ease-in-out'});
    state.animations.add(turning);
  }
  travel.onfinish=()=>{
    if (session!==state) return;
    if (mount) { mount.removeAttribute('data-card-in-flight');state.covered.delete(mount); }
    copy.remove();
    if (--state.count===0) cancelTableMotion();
  };
}

export function animateTable(root,s,id,before) {
  if (!before || reduced()) return;
  const dialog=root.ownerDocument.querySelector('dialog[open]');
  const host=dialog || root.ownerDocument.body;
  if (id==='lessonStart' || before.lesson) {
    const dest=readFace(root.querySelector('.lessonArt .face'));
    if(id==='lessonStart'){
      if(dest)flight(host,'practiceDraw',local(dest.rect),dest.rect,dest.src,null,dest);
      return;
    }
    if ((!dest || dest.src!==before.lesson.src) && id!=='flip')flight(host,'practiceClear',before.lesson.rect,local(before.lesson.rect,1),before.lesson.src,null,null,0,true);
    if (dest && dest.src!==before.lesson.src) {
      const flip=id==='flip';
      flight(host,flip?'practiceFlip':'practiceDraw',flip?before.lesson.rect:local(dest.rect),dest.rect,
        flip?before.lesson.src:dest.src,flip?dest.src:null,dest,flip?0:420);
    }
    return;
  }
  const consumed=before.bag && [...s.gear,...s.loot].filter(x=>x===before.bag).length<before.held;
  if (dialog) {
    if (consumed && before.item && before.inDialog) {
      const receipt=position(dialog,'.packReceipt');
      if (receipt) flight(host,'spend',before.item.rect,dock(receipt,before.item.rect),before.item.src,null,null,0,true);
    }
    return;
  }
  const after=faces(root);
  const draw=(route,dest,anchor,delay=0)=>{
    if (dest) flight(host,route,dock(anchor,dest.rect) || local(dest.rect),dest.rect,dest.src,null,dest,delay);
  };
  const retreat=(card,anchor,route,back=null,delay=0)=>{
    if (card) flight(host,route,card.rect,dock(anchor || local(card.rect,1),card.rect),card.src,back,null,delay,true);
  };
  const flip=(card,dest,kind)=>{
    if (card && dest) flight(host,kind,card.rect,dest.rect,card.src,dest.src,dest);
  };
  const approach=(card,dest,kind)=>{
    if (card && dest) flight(host,kind,card.rect,dest.rect,card.src,null,dest);
  };
  const active=after.active, old=before.active;
  // Reference cards return to the reference stack even when the next symbol is loot.
  function sourcePile(card){
    if(!card)return null;
    const name=card.src.split('/').pop();
    if(name.startsWith('ref-'))return 'reference';
    if(name.startsWith('foe-') || name.startsWith('back-enemy'))return 'enemy';
    if(name.startsWith('item-') || name.startsWith('back-loot'))return 'loot';
    return null;
  }
  const anchorFor=card=>position(root,'[data-pile="'+sourcePile(card)+'"]');
  const drawEncounter=delay=>{
    if(active)draw(sourcePile(active)+'Draw',active,anchorFor(active),delay);
  };
  if(before.phase!==s.phase){
    const heading=root.querySelector('.decision h2,.outcome') || root.querySelector('.turnNotice h2');
    heading?.animate([{opacity:.45,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],
      {duration:480,easing:'ease-out'});
  }
  if(s.icon && (before.icon!==s.icon || id==='flip')){
    root.querySelectorAll('.resolvedPair .face').forEach((face,i)=>{
      const mark=face.querySelector('.readingMark');
      if(!mark)return;
      const start=document.createElement('i');
      start.style.cssText=before.marks?.[i] || '';
      const from=start.style.top?{top:start.style.top,left:start.style.left}:{opacity:0};
      mark.animate([from,{top:mark.style.top,left:mark.style.left,opacity:1}],{
        duration:560,delay:id==='flip'?600:0,fill:'backwards',easing:'ease-in-out'
      });
    });
  }
  if(s.shards>before.shards){
    root.querySelectorAll('.gem.found')[s.shards-1]?.animate([
      {transform:'translateY(-10px) scale(1.6)',filter:'brightness(2)'},{transform:'rotate(9deg)'}
    ],{duration:760,easing:'ease-out'});
  }
  if (id==='start') {
    const character=root.querySelectorAll('.heroFaces .face');
    before.selected.forEach((card,i)=>approach(card,readFace(character[i]),'character'));
    root.querySelectorAll('.kitCards .face').forEach((el,i)=>draw('startingGear',readFace(el),before.kitLine || after.kit,180+i*130));
    draw('opening',after.map,after.deck);return;
  }
  if (id==='enter' || id==='skip') {
    const keep=id==='enter';
    approach(before.map,keep?after.map:after.result,keep?'keep':'skip');
    draw(keep?'secondResult':'secondRoom',keep?after.result:after.map,after.deck || before.deck,580);
    return;
  }
  if (id==='advance' || s.phase==='end') {
    const trail=readFace(root.querySelector('.floorTrail[open] .cardSlot:last-child .face'));
    const pile=position(root,'.floorTrail .trailStack img:last-child');
    const sameFloor=s.level===before.level;
    if(!sameFloor)before.trail.forEach((card,i)=>retreat(card,after.deck,'gatherFloor',null,i*90));
    if (sameFloor && s.phase==='explore' && trail?.title===before.map?.title && visible(trail?.rect)) approach(before.map,trail,'clearRoom');
    else retreat(before.map,sameFloor && visible(pile)?pile:sameFloor?after.explored:after.deck,sameFloor?'clearRoom':'gatherFloor');
    const mapSide=!sameFloor && before.result?.src.replace(/result-([^/]+)$/,'room-$1');
    retreat(before.result,sameFloor?after.explored:after.deck,sameFloor?'clearResult':'resetResult',mapSide,220);
    draw('nextRoom',after.map,after.deck,sameFloor?1030:1500);
    if(s.phase!=='end')return;
  }
  if (id==='flip') {
    approach(before.map,after.map,'tuckMap');
    flip(before.result,after.result,'readResult');
    drawEncounter(1150);
    return;
  }
  if (id==='claim') {
    const gear=itemFace(root,before.found);
    if (old && gear && visible(gear.rect)) approach(old,gear,'claim');
    else retreat(old,visible(after.kit)?after.kit:gear?.rect || after.kit,'claim');
    drawEncounter(760);
    return;
  }
  if (consumed && before.item) retreat(before.item,position(root,'.moveReceipt') || after.kit,'spend');
  if (id==='engage' || (id==='loot' && s.phase==='foundLoot')) {
    flip(old,active,id==='engage'?'enemyReveal':'lootReveal');return;
  }
  if (active && old && active.src===old.src && s.foe===before.foe) {
    if (typeof before.hp==='number' && s.foe?.hp<before.hp)
      approach(old,active,'strike');
    return;
  }
  if (old && (before.phase!==s.phase || before.foe!==s.foe || active?.src!==old.src)) {
    const pile=anchorFor(old);
    const pileName=sourcePile(old);
    const route=pileName==='enemy'?(s.phase==='end'?'enemyEnd':id==='wedge'||id==='ring'?'enemyEscape':'enemyDefeat'):
      pileName==='loot'?'lootClear':'referenceClear';
    const back=pileName==='enemy' && !old.src.includes('back-enemy')?'./cards/back-enemy.png':null;
    retreat(old,pile,route,back);
  }
  if (active) drawEncounter(old?950:0);
}

// Native summary clicks also cover keyboard activation. Logical state changes immediately.
export function toggleTrail(event){
  const summary=event.target.closest('.floorTrail > summary');
  if(!summary || event.target.closest('button,a'))return;
  event.preventDefault();
  cancelTableMotion();
  const trail=summary.parentElement;
  const opening=!trail.open;
  const stack=readFace(summary.querySelector('.trailStack img:last-child'));
  const cards=()=>[...trail.querySelectorAll('.cardSlot .face')].map(readFace).filter(Boolean);
  const old=opening?[]:cards();
  trail.open=opening;
  if(!stack || reduced() || typeof Element.prototype.animate!=='function')return;
  const host=trail.ownerDocument.body;
  (opening?cards():old).forEach((card,i)=>{
    const small=dock(stack.rect,card.rect);
    flight(host,opening?'fan':'stack',opening?small:card.rect,opening?card.rect:small,
      card.src,null,opening?card:null,90*i,!opening);
  });
}
