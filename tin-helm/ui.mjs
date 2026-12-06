import {impactReadout,diceSoundEnabled,setDiceSound,soundImpact} from './roll-impact.mjs';
import {printedZones} from './symbol-positions.mjs';
import {captureTable,animateTable,cancelTableMotion,toggleTrail} from './table-motion.mjs';
import {turnContext,turnPrompt} from './turn-feedback.mjs';
import {captureTrackerPositions,animateTrackerChanges} from './tracker-motion.mjs';
import {markRules,markCard,handleRuleClick,closeRuleHelp} from './card-help.mjs';
import {fieldGuide,ruleCards} from './field-guide.mjs';
import {practiceHand,advanceLesson,tutorial} from './tutorial.mjs';
import {diceTray,captureDice,animateDiceMove} from './dice.mjs';
import {races,classes,rooms,enemies,items,extraGear} from './cards.mjs';
import {start,actions,supplies,step,score,damage,has,attackResult,fieldResult,campRecovery} from './game.mjs';
const $=id=>document.getElementById(id);
const key='tin-helm.base.run.v1';
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let run=null,storageOK=true,stored=null,menu='',pick={race:'Gnome',role:'Alchemist',extra:'Mace'};
function load(raw){
  if(!raw)return null;
  const s=JSON.parse(raw);
  if(s.version!==1||!races[s.race]||!classes[s.role]||!Array.isArray(s.deck)||!Array.isArray(s.log)||!Array.isArray(s.gear)||!Array.isArray(s.loot)||!(s.phase==='end'||actions(s).length))throw Error('Unreadable save.');
  return s;
}
try{stored=localStorage.getItem(key);run=load(stored);}catch{storageOK=false;}
const welcomeKey='tin-helm.first-game.v1';
let welcome=true, lesson=null, guidePage=1;
const guideSections={};
let guideReturn=null;
function rememberGuide(){
  $('modalBody').querySelectorAll('[data-guide-reference]').forEach(el=>{guideSections[el.dataset.guideReference]=el.open;});
}
try{welcome=!localStorage.getItem(welcomeKey)&&!run;}catch{welcome=!run;}
function dismissWelcome(){
  welcome=false;
  try{localStorage.setItem(welcomeKey,'seen');}catch{}
}
if(run)dismissWelcome();
function welcomePrompt(){
  return welcome?'<aside class="welcome"><div><h2>First game?</h2><p>Try a room flip and a combat roll with a practice hand.</p></div><div class="welcomeActions"><button class="primary" data-lesson="begin">Play tutorial</button><button class="tab" data-ui="new">New game</button></div></aside>':'';
}
function save(){
  try{const value=run?JSON.stringify(run):null;if(value)localStorage.setItem(key,value);else localStorage.removeItem(key);stored=value;storageOK=true;}
  catch{storageOK=false;}
}
function sync(){try{const value=localStorage.getItem(key);if(value!==stored){run=load(value);stored=value;close();render();return true;}}catch{}return false;}
window.addEventListener('storage',e=>{if(e.key===key||e.key===null)sync();});
const decisions={foundLoot:'Loot revealed',
  fieldDice:'Your roll',readyRoll:'Roll your attack',reveal:'Flip a card',encounter:'Face the enemy',attack:'Choose your attack',enemyTurn:'Enemy turn',dice:'Combat roll',
  Trap:'A hidden trap',Campsite:'Make camp',Water:'At the water',tide:'Merfolk recovery',Grove:'The mushroom grove',Loot:'A chest',Labyrinth:'The labyrinth',Pigman:'The Pigman',Shrine:'The shrine',Altar:'The altar',cleared:'Room cleared'
};

const roman=['','I','II','III','IV','V'];
function optionList(names,current){return names.map(x=>'<option '+(x===current?'selected':'')+'>'+esc(x)+'</option>').join('');}
function stats(hp,en,food,favor,mh,me){
  return '<div class="statrow">'+[['Health',hp,mh],['Energy',en,me],['Food',food],['Favor',favor]].map(([label,val,max])=>'<div class="stat"><small>'+label+'</small><b>'+val+(max?'<em> / '+max+'</em>':'')+'</b></div>').join('')+'</div>';
}
const slug=name=>String(name).toLowerCase().replaceAll(' ','-');
const cardPath=(type,name)=>'./cards/'+type+(name?'-'+slug(name):'')+'.png';
const stockFor=type=>['hero','class','tracker','ref','rule'].includes(type)?'mint':'mini';
const detailPath=path=>path.replace('./cards/','./cards/hd/').replace(/\.png$/,'.webp');
function cardImage(type,name,alt){
  const path=cardPath(type,name);
  const size=stockFor(type)==='mint'?'width="615" height="1029"':'width="525" height="750"';
  return '<img '+size+' src="'+esc(path)+'" srcset="'+esc(path)+' 1x, '+esc(detailPath(path))+' 2x" alt="'+esc(alt)+'">';
}
function face(type,name,caption=name,extra='',marker=''){
  return '<button type="button" class="face '+extra+'" data-stock="'+stockFor(type)+'" data-zoom="'+esc(cardPath(type,name))+'" data-title="'+esc(caption)+'" aria-label="Inspect '+esc(caption)+'">'+cardImage(type,name,caption)+marker+'</button>';
}
function handCard(name,trapping=false){
  return '<figure class="gearPrint">'+face(trapping&&name==='Potion'?'trapping':'item',name)+'<figcaption>'+esc(items[name])+'</figcaption></figure>';
}
function equipment(s){
  return [...s.gear.map(name=>handCard(name,true)),...s.loot.map(name=>handCard(name))].join('');
}
function pickCards(names,selected,kind,type){
  return '<div class="pickcards">'+names.map(name=>'<button class="selection" type="button" data-pick="'+kind+'" data-value="'+name+'" aria-pressed="'+(name===selected)+'">'+cardImage(type,name,'')+'<span>'+name+'</span></button>').join('')+'</div>';
}
function setup(){
  const r=races[pick.race],legal=Object.keys(classes).filter(x=>x!==r.back);
  if(!legal.includes(pick.role))pick.role=legal[0];
  const c=classes[pick.role],extra=extraGear(pick.role);
  if(!extra.includes(pick.extra))pick.extra=extra[0];
  return '<div class="wrap setupBoard"><aside class="boxcover"><img src="./cards/cover.png" alt="Tin Helm illustrated box cover"><p>Find the three Shards of Brahm before the fifth level ends.</p></aside><section class="setup"><h1>Choose your adventurer</h1>'+welcomePrompt()+'<h3 class="ruled">Ancestry</h3>'+pickCards(Object.keys(races),pick.race,'race','hero')+'<p class="desc">'+r.power+'</p><h3 class="ruled">Class</h3>'+pickCards(legal,pick.role,'role','class')+(pick.race==='Human'?'<label class="extralabel">Extra trapping<select id="extra">'+optionList(extra,pick.extra)+'</select></label>':'')+
  '<div class="kitline">'+stats(r.hp+c.hp,r.en+c.en,r.food,0)+'</div><p class="loadkit">'+c.gear.join(' &amp; ')+(pick.race==='Human'?' &amp; '+pick.extra:'')+'</p><button class="primary" data-ui="start">Deal the dungeon</button></section></div>';
}
function buttons(opts){return '<div class="choices">'+opts.map(a=>'<button class="choice" data-move="'+a.id+'">'+esc(a.label)+(a.detail?'<small>'+esc(a.detail)+'</small>':'')+'</button>').join('')+'</div>';}
function adventurerBar(s){
  const gems='<span class="gems" aria-label="'+s.shards+' of 3 shards">'+[1,2,3].map(i=>'<i class="gem '+(i<=s.shards?'found':'')+'"></i>').join('')+'</span>';
  return '<div class="adventurerBar"><div class="herohead"><h2>'+esc(s.race+' '+s.role)+'</h2>'+gems+'</div>'+
    '<nav class="tabs" aria-label="Adventurer tools"><button class="tab" data-panel="pack">Items &amp; pack</button><button class="tab" data-panel="journal">Journal</button><button class="tab" data-panel="delve">Table</button></nav></div>';
}
function characterCards(s){
  return '<section aria-label="Adventurer cards"><h3 class="ruled">Adventurer</h3><div class="heroFaces"><figure class="gearPrint">'+face('hero',s.race)+'<figcaption>'+esc(races[s.race].power)+'</figcaption></figure><figure class="gearPrint">'+face('class',s.role)+'<figcaption>Attack bonuses for 1, 2 or 3 energy: '+classes[s.role].attack.slice(1).map(n=>'+'+n).join(' / ')+'.</figcaption></figure></div></section>';
}
function explanation(s){
  const c=rooms[s.result];
  switch(s.phase){
    case 'fieldDice':return fieldResult(s).summary;
    case 'readyRoll':return s.roll.side==='throw'?'Throw your axe.':'Energy committed · '+s.roll.cost;
    case 'encounter':return enemies[s.foe.name].power;
    case 'attack':return 'Choose how much energy to commit before the dice fall.';
    case 'enemyTurn':return s.foe.name+' is ready to strike.';
    case 'dice':return attackResult(s).math+(s.roll.side==='enemy'&&s.loot.includes('Shield')&&damage(s)>0?' Your Shield absorbs one.':'');
    case 'Trap':return 'Crossing costs '+c.amount+' '+(c.stat==='hp'?'health':'energy')+'.';
    case 'Campsite':{
      const recover=campRecovery(s);
      return 'Rest here for '+recover.hp+' health and '+recover.en+' energy. '+(recover.bonus?recover.bonus+' ':'')+(s.food<5?'Forage for one food.':'Your food is full.');
    }
    case 'Water':return 'The surface breaks where something moves below.';
    case 'tide':return 'Choose what to recover from this water source.';
    case 'Grove':return 'On a 1 you lose one energy, 2 finds nothing, 3–4 finds one food, and 5–6 finds two.';
    case 'foundLoot':return items[s.foundItem];
    case 'Loot':return 'Lift the lid to claim what the room holds.';
    case 'Labyrinth':return 'The way out costs one food. Without food, spend up to two energy. With neither, lose three health.';
    case 'Pigman':return 'The Pigman offers a blessing. He has a special fondness for turnips.';
    case 'Shrine':return 'A Shard of Brahm rests in a hollow in the stone.';
    case 'Altar':return 'Your '+s.favor+' favor determines the blessing you can receive.';
    case 'cleared':return s.room<6?'The way to the next room is open.':s.level<5?'You found the stairs to the next level.':'You have reached the end of the fifth level.';
    default:return '';
  }
}
function ending(s){
  const won=s.shards===3, fallen=s.hp===0;
  const kind=won?'victory':fallen?'death':'exhausted';
  const art=won?'sanctum':fallen?'skeleton':'guide-gate';
  const title=won?'Victory':fallen?'Your adventurer has fallen':'The dungeon prevails';
  const note=(s.feedback?.message || '').trim();
  const last=(note.endsWith(s.ending)?note.slice(0,-s.ending.length):note).trim();
  const marks=won?'<div class="finalShards" aria-hidden="true"><i class="gem found"></i><i class="gem found"></i><i class="gem found"></i></div>':'';
  return '<section class="finale" data-ending="'+kind+'" aria-labelledby="finalTitle"><header class="finalPrint"><img src="./print/'+art+'.png" alt="">'+marks+
    '<p class="finalVerdict">'+title+'</p><h2 id="finalTitle" tabindex="-1">'+esc(s.ending)+'</h2><p class="finalName">'+esc(s.race+' '+s.role)+' · Level '+roman[s.level]+' · Room '+s.room+'</p></header>'+
    '<div class="finalLedger"><p class="outcome"><span>Final score</span><b>'+score(s)+'</b> points</p><div class="scoregrid"><span>Shards × 10</span><b>'+s.shards*10+'</b><span>Favor × 2</span><b>'+s.favor*2+'</b><span>Health + energy + food</span><b>'+(s.hp+s.en+s.food)+'</b><span>Level penalty</span><b>−'+(2*s.level)+'</b></div></div>'+
    (last||s.feedback?.changes?.length?'<div class="moveReceipt finalMove"><p>'+esc(last)+'</p>'+impactReadout(s.feedback,esc)+'</div>':'')+
    '<button class="primary" data-ui="new">Create another adventurer</button></section>';
}
function paperSlot(art,label){
  return '<div class="cardSlot">'+art+'<small>'+esc(label)+'</small></div>';
}
function roomPair(s){
  if(s.phase==='explore'){
    return '<div class="pair scouting">'+paperSlot(face('room',s.deck[0],s.deck[0],'deckTop'),'Dungeon deck · '+s.deck.length+' cards')+'<div class="decision"><span class="rubric">Dungeon card</span><h2>'+esc(s.deck[0])+'</h2><p>'+esc(rooms[s.deck[0]].icons.map(k=>k==='Random'?'Encounter':k).join(' · '))+'</p>'+buttons([{id:'enter',label:'Keep this room'},{id:'skip',label:'Skip this room'}])+'</div></div>';
  }
  if(s.phase==='reveal'){
    // Once the player commits, the top and second map may be seen together.
    const before='<button class="face flipTarget" data-stock="mini" data-move="flip" aria-label="Flip '+esc(s.result)+' to its result side">'+cardImage('room',s.result,s.result)+'</button>';
    return '<div class="pair">'+paperSlot(face('room',s.map),s.first?'First card · room':'Second card · room')+paperSlot(before,s.first?'Second card · tap to flip':'First card · tap to flip')+'</div>'+buttons(actions(s));
  }
  const term=s.icon==='Random'?'Encounter':s.icon;
  const zones=printedZones('result',s.result).filter(zone=>zone.row===term);
  const icon=printedZones('room',s.map).find(zone=>zone.term===term);
  function marker(zone,w){
    if(!zone)return '';
    return '<i class="readingMark" aria-hidden="true" style="left:'+zone.x+'%;top:'+zone.y+'%;width:'+(w??zone.w)+'%;height:'+zone.h+'%"></i>';
  }
  return '<div class="pair resolvedPair">'+paperSlot(face('room',s.map,s.map,'',marker(icon)),s.map)+
    paperSlot(face('result',s.result,s.result+' result','resultFace',marker(zones[0],zones.length?zones[1].x+zones[1].w-zones[0].x:0)),resultCaption(s))+'</div>';
}
function resultCaption(s){
  const result=rooms[s.result];
  const rows={Enemy:result.enemy,Random:result.random,Loot:result.loot,Trap:result.amount?result.amount+' '+(result.stat==='hp'?'health':'energy'):'Cross safely'};
  const value=rows[s.icon];
  return s.result+' result'+(value?' · '+(s.icon==='Random'?'Encounter':s.icon)+' → '+value:'');
}
function exploredRooms(s){
  const trail=(s.trail||[]).filter(x=>x.level===s.level && (x.room<s.room || s.phase==='end'));
  if(!trail.length)return '';
  const stack=trail.slice(-3).map(x=>cardImage('room',x.map,'')).join('');
  return '<details class="floorTrail" data-floor="'+s.level+'"><summary><span class="trailStack" aria-hidden="true">'+stack+'</span>Explored rooms <b>'+trail.length+'</b></summary><div class="trailCards">'+trail.map(x=>paperSlot(face('room',x.map),'Room '+x.room)).join('')+'</div></details>';
}
function changeText(change){
  const {label,before,after}=change;
  if(before===null)return label+' starts at '+after;
  if(after===null)return label+' escaped';
  return label+' '+before+' → '+after;
}
const recoveryItems={Potion:'potion',Turnip:'turnip'};
function recoveryControl(s,item,source){
  const uses=supplies(s).filter(a=>a.id===recoveryItems[item] || (item==='Potion' && a.id==='potionLoot'));
  if(uses.length){
    if(!source || uses.length===1)return buttons(uses);
    return buttons(uses.filter(a=>a.id===(source==='loot'?'potionLoot':'potion')));
  }
  const full=item==='Potion'?'Health and energy are full.':'Energy is full.';
  return '<p class="itemLimit"><b>'+esc(item)+'</b> · '+full+' Keep it for later.</p>';
}
function turnNotice(s){
  const feedback=s.feedback;
  const changes=feedback?.changes||[];
  const receipt=changes.map(change=>'<li>'+esc(changeText(change))+'</li>').join('');
  const choosing=s.phase==='reveal'||s.phase==='explore';
  const redundant=choosing && !receipt && (!feedback || /^(Kept |Passed |You entered room )/.test(feedback.message));
  return '<section class="turnNotice" aria-label="Turn status" tabindex="-1">'+
     (choosing?'':'<div class="turnContext">'+esc(turnContext(s))+'</div>')+'<h2>'+esc(turnPrompt(s))+'</h2>'+
     (s.phase==='encounter' && ['Enemy','Random'].includes(s.icon)?'<p class="rowRead">The '+(s.icon==='Random'?'Encounter':'Enemy')+' row on '+esc(s.result)+' shows '+esc(s.foe.name)+'.</p>':'')+
     (redundant?'':'<div class="moveReceipt"><span class="sr">Last move. </span><p>'+esc(feedback?.message||s.last)+'</p>'+
     (receipt?'<ul class="changeList" aria-label="Tracker changes">'+receipt+'</ul>':'')+'</div>')+
     (supplies(s).length?'<button class="packShortcut" data-panel="pack">'+(supplies(s).some(a=>a.id==='potion')?'Potion ready · Use items':'Use supplies')+'</button>':'')+'</section>';
}
function board(s){
  const p=s.phase,foe=s.foe&&['encounter','attack','enemyTurn','dice','readyRoll'].includes(p)?s.foe:null;
  const explored=(s.trail||[]).filter(room=>room.level===s.level && (room.room<s.room || s.phase==='end')).length;
  const piles='<div class="cardPiles"><span><i aria-hidden="true" data-pile="dungeon"></i>Dungeon <b>'+s.deck.length+'</b></span><button class="pileLink" data-panel="delve" aria-label="Inspect explored rooms, '+explored+'"><i aria-hidden="true" data-pile="explored"></i>Explored <b>'+explored+'</b></button><span><i aria-hidden="true" data-pile="enemy"></i>Enemy</span><span><i aria-hidden="true" data-pile="loot"></i>Loot</span><span><i aria-hidden="true" data-pile="reference"></i>Reference</span></div>';
  const progress='<div class="rowhead"><span>Level '+roman[s.level]+'</span><div class="roomprogress" aria-label="Room '+s.room+' of 6">'+Array.from({length:6},(_,i)=>'<i class="'+(i+1<s.room?'done':i+1===s.room?'on':'')+'"></i>').join('')+'</div><span>Room '+s.room+' / 6</span></div>'+piles;
  let content='';
  if(p==='end')content=ending(s);
  else if(p==='explore'||p==='reveal')content=roomPair(s);
  else{
    const location=p==='fieldDice'?s.fieldRoll.phase:p;
    const ref=['Campsite','Grove','Labyrinth','Pigman','Shrine','Altar'].includes(location)?location:null;
    const backAction=(kind,id,label)=>'<button class="face flipTarget" data-stock="mini" data-move="'+id+'" aria-label="'+esc(label)+'">'+cardImage('back',kind,label)+'</button>';
    const card=p==='encounter'?backAction('enemy','engage','Turn up '+foe.name):foe?face('foe',foe.name):p==='Loot'?backAction('loot','loot','Turn up loot'):p==='foundLoot'?face('item',s.foundItem):ref?face('ref',ref):'';
    content='<section class="encounterBox '+(card?'withCard':'')+'">'+(card?'<div class="activecard">'+card+'</div>':'')+'<div class="decision">'+(foe?'<span class="rubric">Enemy</span>':'')+'<h2>'+esc(foe?foe.name:p==='foundLoot'?s.foundItem:decisions[p]||p)+'</h2>'+
    (foe?'<p class="foeHealth">Health '+foe.hp+' / '+foe.max+' · Armor '+enemies[foe.name].defense+'</p>':'')+
    '<p class="desc">'+esc(explanation(s))+'</p>';
    const enemyAttack=p==='enemyTurn' || (p==='dice' && s.roll.side==='enemy');
    const side=enemyAttack?'enemy':'hero';
    const owner=enemyAttack?foe.name+' attacks you':'Your attack';
    if(p==='dice'){
      const hit=damage(s);
      const taken=Math.max(0,hit-Number(has(s,'Shield')));
      const caption=enemyAttack?taken+' damage to you':hit+' damage to '+foe.name;
      const previous=s.feedback?.previousDamage;
      const earlier=enemyAttack?Math.max(0,previous-Number(has(s,'Shield'))):previous;
      const adjustment=previous!=null && earlier!==(enemyAttack?taken:hit)?'Damage '+earlier+' → '+(enemyAttack?taken:hit):'';
      content+=diceTray(s.dice,caption,{side,owner,adjustment});
    }
    if(p==='fieldDice')content+=diceTray(s.dice,fieldResult(s).summary,{owner:{fish:'Fishing',net:'Gill net',gather:'Gathering',disarm:'Toolkit'}[s.fieldRoll.kind]});
    if(p==='readyRoll'||p==='enemyTurn'){
      const id=p==='readyRoll'?'roll':'enemy';
      content+='<button class="rollTarget" data-move="'+id+'" aria-label="'+esc(enemyAttack?'Roll '+foe.name+'’s attack':'Roll your attack')+'">'+diceTray([2,5],enemyAttack?'Roll the enemy dice':'Roll your dice',{ready:true,side,owner})+'</button>';
    }
    content+=impactReadout(s.feedback,esc);
    if(p!=='readyRoll' && p!=='enemyTurn')content+=buttons(actions(s));
    content+='</div></section>'+roomPair(s);
  }
  const tracks=trackerNames.map(name=>tracker(name,s)).join('');
  return '<div class="wrap play">'+adventurerBar(s)+'<div class="liveTable">'+
    '<aside class="trackPanel" aria-label="Live trackers"><div class="trackGrid">'+tracks+'</div></aside>'+
    '<section class="gamecol tabletop" aria-label="Dungeon">'+(p==='end'?content+progress:progress+turnNotice(s)+content+((p==='explore'||p==='reveal')?impactReadout(s.feedback,esc):''))+exploredRooms(s)+'</section></div>'+
    '<div class="readyCards">'+characterCards(s)+'<section class="tableEquipment" aria-label="Equipment"><h3 class="ruled">Equipment</h3><div class="kitCards">'+equipment(s)+'</div></section></div></div>';
}
// Give inspection its own target so choosing a class or flipping a card is always deliberate.
function attachLenses(root){
  for(const primary of root.querySelectorAll('button.face,button.selection,button.trackButton')){
    if(primary.parentElement.classList.contains('cardMount'))continue;
    const image=primary.querySelector('img');
    const src=image.getAttribute('src');
    const name=primary.dataset.track?trackerData(primary.dataset.track,run).title:
      primary.dataset.title||primary.dataset.value||
      (src.endsWith('back-enemy.png')?'Enemy deck':src.endsWith('back-loot.png')?'Loot deck':image.alt);
    const mount=document.createElement('div');
    mount.className='cardMount';
    mount.dataset.stock=primary.dataset.stock||(primary.dataset.track||primary.dataset.pick?'mint':'mini');
    const lens=document.createElement('button');
    lens.type='button';
    lens.className='cardGlass';
    lens.setAttribute('aria-label','View '+name+' fullscreen');
    lens.setAttribute('aria-haspopup','dialog');
    lens.dataset.stock=mount.dataset.stock;
    if(primary.dataset.track)lens.dataset.track=primary.dataset.track;
    else{lens.dataset.zoom=src;lens.dataset.title=name;}
    primary.replaceWith(mount);
    mount.append(primary,lens);
  }
}
function turnCard(face,source){
  if(!face||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const front=document.createElement('img');front.src=source;front.alt='';front.className='turnFront';
  front.addEventListener('animationend',()=>front.remove(),{once:true});
  front.addEventListener('animationcancel',()=>front.remove(),{once:true});
  face.append(front);
}
function render(){
  const root=$('app');
  const previousTrail=root.querySelector('.floorTrail[open]')?.dataset.floor;
  cancelTableMotion();
  root.innerHTML=(run?board(run):setup())+(storageOK?'':'<p class="bar storage">Saving is unavailable in this browser. Keep this tab open to continue your run.</p>');
  attachLenses(root);markRules(root);
  const trail=root.querySelector('.floorTrail');
  if(trail && trail.dataset.floor===previousTrail)trail.open=true;
}
function journal(){return '<ol reversed>'+[...run.log].reverse().map(line=>'<li>'+esc(line)+'</li>').join('')+'</ol>';}
const trackerNames=['health','energy-food','favor','level-enemy'];

function trackerData(name,s){
  const resources=[],markers=[];
  function resource(key,label,value,color,max=null){
    const change=s.feedback?.changes?.filter(entry=>entry.key===key).at(-1);
    let delta='';
    if(change){
      if(change.before==null && change.after!=null)delta='Entered';
      else if(change.after==null && change.before!=null)delta='Left';
      else if(change.before!==change.after){
        const amount=change.after-change.before;
        delta=(amount>0?'+':'−')+Math.abs(amount);
      }
    }
    resources.push({key,label,value,color,max,delta});
  }
  function mark(key,value,color,x,y){
    markers.push('<i aria-hidden="true" class="counter '+color+'" data-piece="'+key+'" style="left:'+x+'%;top:'+y+'%">'+value+'</i>');
  }
  // The tall tracks count down each printed column before moving to the next.
  function column(key,value,color,max,rows,xs,y,step){
    if(value<=0)return;
    const slot=max-value;
    mark(key,value,color,xs[Math.floor(slot/rows)],y+slot%rows*step);
  }
  let title;
  if(name==='health'){
    title='Health';resource('hp','Health',s.hp,'ruby',s.maxHp);
    if(s.hp===0)mark('hp',0,'ruby',78.5,74.4);
    else column('hp',s.hp,'ruby',14,5,[20.7,49.8,78.5],22.55,12.96);
  }else if(name==='favor'){
    title='Favor';resource('favor','Favor',s.favor,'ivory');
    column('favor',s.favor,'ivory',15,5,[20.7,49.8,78.5],22.55,12.96);
  }else if(name==='energy-food'){
    title='Energy · Food';
    resource('en','Energy',s.en,'emerald',s.maxEn);
    resource('food','Food',s.food,'cobalt',5);
    if(s.en>0){
      const x=s.en>7?24.4:45.0;
      const row=s.en>7?14-s.en:7-s.en;
      mark('en',s.en,'emerald',x,10.5+row*12.96);
    }
    if(s.food>0)mark('food',s.food,'cobalt',77.9,23.5+(5-s.food)*12.96);
  }else{
    const foe=s.foe&&s.phase!=='end'?s.foe:null;
    title='Level · Enemy';
    resource('level','Level',s.level,'amber');
    resource('foe','Foe HP',foe?.hp??null,'ruby',foe?.max??null);
    const levels=[[19.5,18.8],[45.3,10.5],[75.4,11.8],[58.1,23.4],[81.4,30.1]];
    mark('level',s.level,'amber',...levels[s.level-1]);
    if(foe)column('foe',foe.hp,'ruby',12,4,[22.36,49.84,77.4],50.15,12.95);
  }
  const reading=resources.map(row=>(resources.length>1?row.label+' ':'')+
    (row.value??'–')+(row.max==null?'':' / '+row.max)).join(' · ');
  return {title,reading,markers:markers.join(''),resources};
}
function tracker(name,s,enlarged=false){
  const {title,reading,markers,resources}=trackerData(name,s);
  const path=cardPath('tracker',name);
  const image=(enlarged?'<img width="615" height="1029" alt="'+title+' tracker" src="'+detailPath(path)+'">':cardImage('tracker',name,title+' tracker'))+markers;
  if(enlarged)return '<div class="trackedFace">'+image+'</div>';
  const rows=resources.map(({key,label,value,color,max,delta})=>
    '<span class="resourceLine '+color+(delta?' changed':'')+'" data-resource="'+key+'">'+
      '<span class="resourceLabel">'+label+'</span><b class="resourceValue">'+(value??'–')+
      (max==null?'':'<span class="resourceMax">/'+max+'</span>')+'</b>'+
      (delta?'<span class="resourceDelta">'+delta+'</span>':'')+'</span>').join('');
  const updates=resources.filter(row=>row.delta).map(row=>row.label+' '+row.delta);
  const accessible='Inspect '+title+' tracker, '+reading+(updates.length?'. Last change: '+updates.join(', '):'');
  return '<button type="button" class="trackButton" data-track="'+name+'" aria-label="'+accessible+'"><span class="trackedFace">'+image+'</span><span class="trackValue resourceList">'+rows+'</span></button>';
}
let viewedStack=[], viewedIndex=0;

function openStack(button){
  const lens=button.closest('.cardMount')?.querySelector('.cardGlass') || button;
  const group=button.closest('.encounterIndex,.pickcards,.heroFaces,.trackGrid,.kitCards,.trailCards,.hand,.pair');
  if(menu==='guide'){
    rememberGuide();
    guideReturn={title:lens.dataset.title,inGallery:Boolean(group?.classList.contains('encounterIndex')),scroll:$('modal').scrollTop};
  }
  if(menu==='guide' && button.closest('.folioPrint')){
    viewedStack=ruleCards;
    viewedIndex=guidePage-1;
  }else{
    const lenses=group?[...group.querySelectorAll('.cardGlass')]:[lens];
    viewedStack=lenses.map(el=>({...el.dataset}));
    viewedIndex=lenses.indexOf(lens);
  }
  showViewedCard();
}

function showViewedCard(){
  const {track,title,stock,zoom}=viewedStack[viewedIndex];
  if(track){
    const data=trackerData(track,run);
    inspect(track.includes('-')?data.reading:data.title+' · '+data.reading,tracker(track,run,true),'mint',cardPath('tracker',track));
  }else{
    const dimensions=stock==='mint'?'width="1230" height="2058"':'width="1050" height="1500"';
    const img='<img '+dimensions+' src="'+esc(detailPath(zoom))+'" alt="'+esc(title)+'">';
    inspect(title,img,stock,zoom);
  }
  const frame=$('detailFrame');
  if(viewedStack.length>1){
    frame.dataset.stack='';
    frame.setAttribute('aria-label',$('modalTitle').textContent+', card '+(viewedIndex+1)+' of '+viewedStack.length);
    bindCardSwipe(frame);
  }
}

function canPage(frame,delta){
  if(!frame.classList.contains('magnified'))return true;
  return delta>0 ? frame.scrollLeft+frame.clientWidth>=frame.scrollWidth-2 : frame.scrollLeft<=2;
}

function pageCard(delta){
  const next=viewedIndex+delta;
  if(next<0 || next>=viewedStack.length)return;
  const zoomed=$('detailFrame').classList.contains('magnified');
  viewedIndex=next;
  if(viewedStack===ruleCards)guidePage=next+1;
  showViewedCard();
  const frame=$('detailFrame');
  if(zoomed){
    frame.classList.add('magnified');
    frame.scrollLeft=delta>0?0:frame.scrollWidth;
    const toggle=$('modalBody').querySelector('[data-detail]');
    toggle.textContent='Fit card';toggle.setAttribute('aria-pressed','true');
  }
  frame.focus({preventScroll:true});
  $('announce').textContent=frame.getAttribute('aria-label');
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    frame.querySelector('.detailPage').animate([{transform:'translateX('+delta*26+'px)',opacity:.65},{transform:'none',opacity:1}],{duration:190,easing:'ease-out'});
  }
}

function bindCardSwipe(frame){
  let start;
  frame.addEventListener('touchstart',event=>{
    if(event.touches.length!==1){start=null;return;}
    const touch=event.touches[0];
    start={id:touch.identifier,x:touch.clientX,y:touch.clientY,forward:canPage(frame,1),backward:canPage(frame,-1)};
  },{passive:true});
  frame.addEventListener('touchcancel',()=>{start=null;},{passive:true});
  frame.addEventListener('touchend',event=>{
    const from=start;
    start=null;
    if(!from || event.touches.length)return;
    const touch=Array.from(event.changedTouches).find(point=>point.identifier===from.id);
    if(!touch)return;
    const dx=touch.clientX-from.x,dy=touch.clientY-from.y;
    if(Math.abs(dx)<44 || Math.abs(dx)<Math.abs(dy)*1.5)return;
    if(dx<0?!from.forward:!from.backward)return;
    if(event.cancelable)event.preventDefault();
    pageCard(dx<0?1:-1);
  },{passive:false});
}

$('modal').addEventListener('keydown',event=>{
  const frame=$('detailFrame');
  if(!frame?.hasAttribute('data-stack') || $('ruleHelp').open || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)return;
  const delta=event.key==='ArrowRight'?1:event.key==='ArrowLeft'?-1:0;
  if(!delta || !canPage(frame,delta))return;
  event.preventDefault();pageCard(delta);
});

function inspect(title,content,stock,src){
  cancelTableMotion();
  const source=src===cardPath('trapping',title)?'gear':src===cardPath('item',title)?'loot':null;
  const recovery=source && run && run.phase!=='end' && (!menu || menu==='pack') && recoveryItems[title] && run[source].includes(title);

  $('modal').classList.add('cardViewer');
  $('modalTitle').textContent=title;
  $('modalBody').innerHTML='<div id="detailFrame" class="detailFrame" tabindex="0" role="region" aria-label="'+esc(title)+' card detail"><div class="detailPage" data-stock="'+stock+'">'+content+'</div></div>'+
    '<div class="detailTools"><button class="tab" data-detail aria-controls="detailFrame" aria-pressed="false">Magnify</button>'+
    (menu?'<button class="tab" data-panel="'+esc(menu)+'">Back</button>':'')+'</div>'+(recovery?'<div class="inspectedSupply">'+recoveryControl(run,title,source)+'</div>':'');
  markCard($('modalBody'),src,title);
  if(!$('modal').open)$('modal').showModal();
}
function modalContent(){
  if(menu==='guide')return ['Field guide',fieldGuide(face,guidePage,guideSections)];
  if(menu==='tutorial')return ['First game? Tutorial',tutorial(lesson,face,run?'Return to my delve':'Choose my adventurer')];
  if(menu==='journal')return ['Delve journal',journal()];
  if(menu==='delve'){
    const trail=(run.trail||[]).filter(x=>x.level===run.level);
    const path=trail.map(x=>'<div>'+paperSlot(face('room',x.map),'Room '+x.room)+face('result',x.result,x.result+' result')+'</div>').join('');
    return ['Dungeon table','<h3>Level '+run.level+' · Room '+run.room+'</h3><div class="hand">'+path+'</div><h3>Trackers</h3><div class="trackGrid">'+trackerNames.map(x=>tracker(x,run)).join('')+'</div>'+stats(run.hp,run.en,run.food,run.favor,run.maxHp,run.maxEn)+'<label class="soundOption"><input type="checkbox" id="diceSound" '+(diceSoundEnabled()?'checked':'')+'> Dice sound for health and energy changes</label><button class="tab danger" data-panel="restart">Start a fresh delve</button>'];
  }
  if(menu==='restart')return ['Replace this run?','<p class="desc">Starting again clears this adventurer and their journal.</p><div class="choices"><button class="choice" data-ui="cancel">Keep this run</button><button class="choice" data-ui="new">Replace run</button></div>'];
  const held=[...new Set([...run.gear,...run.loot])];
  const recovery=held.filter(item=>recoveryItems[item]);
  const passive=held.filter(item=>['Books','Bedroll','Mace','Dagger','Shield','Sword'].includes(item));
  const passiveList=passive.length?'<section><h3 class="ruled">Automatic effects</h3><dl class="gearEffects">'+passive.map(item=>'<dt>'+esc(item)+'</dt><dd>'+esc(items[item])+'</dd>').join('')+'</dl></section>':'';
  const rationMoves=supplies(run).filter(a=>a.id==='foodHp'||a.id==='foodEn');
  const itemMoves=actions(run).filter(a=>a.item);
  const use=run.phase==='end'?'':'<h3 class="ruled">Use items</h3>'+
    recovery.map(item=>recoveryControl(run,item)).join('')+buttons([...rationMoves,...itemMoves])+
    (run.food && !rationMoves.length?'<p class="itemLimit"><b>Food</b> · One ration restores 1 health or 1 energy. Both are full.</p>':'')+
    (!run.food && !recovery.length && !rationMoves.length && !itemMoves.length?'<p class="desc">No item can be used this turn.</p>':'');
  return ['Adventurer’s pack','<div class="packContents">'+(run.feedback?.fromPack?'<div class="packReceipt"><p>'+esc(run.feedback.message)+'</p>'+impactReadout(run.feedback,esc)+'</div>':'')+'<p class="desc">Food '+run.food+' / 5 · Health '+run.hp+' / '+run.maxHp+' · Energy '+run.en+' / '+run.maxEn+'</p>'+(use?'<section>'+use+'</section>':'')+passiveList+'<section><h3 class="ruled">Equipment</h3><div class="hand">'+equipment(run)+'</div></section></div>'];
}
function open(name){cancelTableMotion();$('modal').classList.remove('cardViewer');menu=name;const [title,body]=modalContent();$('modalTitle').textContent=title;$('modalBody').innerHTML=body;attachLenses($('modalBody'));markRules($('modalBody'));if(!$('modal').open)$('modal').showModal();}
function close(){cancelTableMotion();closeRuleHelp();$('modal').close();menu='';}
function showGuidePage(next){
  rememberGuide();
  const prior=$('modalBody').querySelector('.folioPrint .face img')?.currentSrc;
  guidePage=next;open('guide');
  if(prior)turnCard($('modalBody').querySelector('.folioPrint .face'),prior);
}
function focusLesson(){$('modalBody').querySelector('.lesson h3')?.focus({preventScroll:true});}
$('modalBody').addEventListener('toggle',e=>{
  if(e.target.matches?.('[data-guide-reference]'))guideSections[e.target.dataset.guideReference]=e.target.open;
},true);
$('modalBody').addEventListener('change',e=>{
  if(e.target.id==='diceSound')setDiceSound(e.target.checked);
  if(e.target.id==='guidePage'){showGuidePage(Number(e.target.value));$('guidePage').focus();}
});
function fresh(){
  dismissWelcome();run=null;save();close();render();window.scrollTo(0,0);
  $('app').querySelector('[data-pick="race"][aria-pressed="true"]')?.focus({preventScroll:true});
}
$('app').addEventListener('click',toggleTrail);
$('guide').onclick=()=>{guideReturn=null;open('guide');$('modal').scrollTop=0;};$('close').onclick=close;
$('modal').addEventListener('close',()=>{if(!$('modal').open){menu='';lesson=null;$('modal').classList.remove('cardViewer');}});
$('app').addEventListener('change',e=>{if(['race','role','extra'].includes(e.target.id)){const id=e.target.id;pick[id]=e.target.value;render();$(id)?.focus();}});
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(handleRuleClick(e,b)){cancelTableMotion();return;}
  if(b.hasAttribute('data-detail')){
    const frame=$('detailFrame');
    const zoomed=frame.classList.toggle('magnified');
    frame.scrollLeft=zoomed?(frame.scrollWidth-frame.clientWidth)/2:0;
    frame.scrollTop=0;
    b.textContent=zoomed?'Fit card':'Magnify';
    b.setAttribute('aria-pressed',String(zoomed));
    return;
  }
  if((b.dataset.track && run) || b.dataset.zoom){
    openStack(b);return;
  }
  if(b.dataset.pick){pick[b.dataset.pick]=b.dataset.value;render();document.querySelector('[data-pick="'+b.dataset.pick+'"][aria-pressed="true"]')?.focus({preventScroll:true});return;}
  if(b.dataset.page){
    const next=Number(b.dataset.page),forward=next>guidePage;showGuidePage(next);
    const controls=$('modalBody').querySelectorAll('[data-page]');
    const again=controls[forward?1:0];(again.disabled?controls[forward?0:1]:again).focus();
    $('announce').textContent='Rule card '+guidePage+'. '+$('guidePage').selectedOptions[0].text;return;
  }
  if(b.dataset.lesson==='begin'){
    if(welcome){dismissWelcome();render();}
    lesson=practiceHand();open('tutorial');focusLesson();
    animateTable($('modalBody'),lesson.game,'lessonStart',{});
    return;
  }
  if(b.dataset.lesson==='finish'){
    close();
    (run?$('guide'):$('app').querySelector('[data-pick][aria-pressed="true"]'))?.focus({preventScroll:true});return;
  }
  if(b.dataset.practice&&lesson){
    const practiceRoot=$('modalBody'), action=b.dataset.practice;
    const cards=captureTable(practiceRoot,lesson.game,action);
    const previous=captureDice(practiceRoot,action);
    if(!advanceLesson(lesson,action))return;
    open('tutorial');focusLesson();
    animateTable(practiceRoot,lesson.game,action,cards);
    animateDiceMove(practiceRoot,action,previous);
    return;
  }
  if(b.dataset.panel){
    const back=b.dataset.panel==='guide'&&guideReturn&&$('modal').classList.contains('cardViewer')?guideReturn:null;
    open(b.dataset.panel);
    if(back){
      const target=back.inGallery?[...$('modalBody').querySelectorAll('.encounterIndex .cardGlass')].find(el=>el.dataset.title===back.title):$('modalBody').querySelector('.folioPrint .cardGlass');
      target?.focus({preventScroll:true});$('modal').scrollTop=back.scroll;guideReturn=null;
    }
    return;
  }
  if(b.dataset.ui==='cancel'){close();return;}
  if(!b.dataset.ui&&!b.dataset.move)return;
  if(sync())return;
  if(b.dataset.ui==='new'){
    if(run && run.phase!=='end' && menu!=='restart')open('restart');
    else fresh();
    return;
  }
  if(b.dataset.ui==='start'){
    const previous=captureTable($('app'),run,'start');
    dismissWelcome();run=start(pick.race,pick.role,pick.extra);save();render();window.scrollTo(0,0);
    animateTable($('app'),run,'start',previous);
    return;
  }
  const id=b.dataset.move;
  if(!id || !run)return;
  const root=$('app');
  // Keep the part of the board the player is using at the same screen position.
  const onBoard=root.contains(b);
  const decision=root.querySelector('.encounterBox .decision');
  const cast=root.querySelector('.encounterBox .thDiceCast');
  const previousFoe=run.foe;
  const decisionY=decision?.getBoundingClientRect().top;
  const castY=cast?.getBoundingClientRect().top;
  const previousTable=captureTable(root,run,id);
  const previousDice=captureDice(root,id);
  if(!step(run,id))return;
  soundImpact(run.feedback.changes);
  const wasInPack=menu==='pack' && run.feedback.fromPack;
  if($('modal').open && !wasInPack)close();
  const previousChips=captureTrackerPositions(root);
  save();render();
  if(onBoard && decision && previousFoe===run.foe){
    const newCast=root.querySelector('.encounterBox .thDiceCast');
    const keepDice=cast && newCast;
    const anchor=keepDice?newCast:root.querySelector('.encounterBox .decision');
    const delta=anchor?anchor.getBoundingClientRect().top-(keepDice?castY:decisionY):0;
    if(Math.abs(delta)>1)window.scrollBy({top:delta,behavior:'instant'});
  }
  if(run.phase==='end'){
    const finale=root.querySelector('.finale'),title=$('finalTitle');
    title.focus({preventScroll:true});
    const top=finale.getBoundingClientRect().top;
    if(top<80 || top>innerHeight*.55)finale.scrollIntoView({block:'start',behavior:'instant'});
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      finale.querySelector('.finalPrint').animate([{opacity:.65,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:680,easing:'ease-out'});
  }else if(onBoard && e.detail===0){
    const next=root.querySelector('.gamecol [data-move="'+id+'"],.gamecol .rollTarget') ||
      root.querySelector('.gamecol .choices [data-move]') || root.querySelector('.turnNotice');
    next?.focus({preventScroll:true});
  }
  if(menu==='pack')open('pack');
  animateTrackerChanges(root,previousChips);
  animateTable(root,run,id,previousTable);
  animateDiceMove(root,id,previousDice);
  const surface=menu==='pack'?$('modalBody'):root;
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    for(const mark of surface.querySelectorAll('.rollImpact strong,.damageAdjustment')){
      mark.animate([{opacity:.65,transform:'translateY(3px) scale(.94)'},{opacity:1,transform:'translateY(-2px) scale(1.15)',offset:.55},{transform:'none'}],{duration:560,easing:'ease-out'});
    }
  }
  $('announce').textContent=[run.feedback.message,...run.feedback.changes.map(changeText),turnPrompt(run)].join(' ');
});
render();
