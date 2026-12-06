import {definitions, canonical, matches, roomHint, resultHint} from './keywords.mjs';
import {printedZones} from './symbol-positions.mjs';
import {printedTextZones} from './printed-terms.mjs';
import {enemies, classes, races} from './cards.mjs';

const cache=new Map();
const titleCase=slug=>slug.split('-').map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(' ');
function entry(term,context='',label=term) {return {term,context,label};}

function cardInfo(src) {
  const stem=src.split('/').pop().replace(/\.(png|webp)$/,'');
  if (cache.has(stem)) return cache.get(stem);
  const split=stem.indexOf('-'), type=stem.slice(0,split), name=titleCase(stem.slice(split+1));
  const glyphs=printedZones(type,name).map(zone=>({...zone,glyph:true}));
  const zones=[...glyphs,...(printedTextZones[stem]||[])].map(z=>{
    const term=canonical(z.term);
    if (!term) throw new Error('Missing rule for '+z.term);
    let context='',label=term;
    if(type==='room') context=roomHint(name,term);
    if(type==='result') context=resultHint(name,z.row);
    if(z.cost){context=`${name} · Spend ${z.cost} energy for +${z.bonus} damage.`;label=`Attack (+${z.bonus})`;}
    if(type==='foe' && z.glyph && enemies[name]){
      const foe=enemies[name];
      context=({Health:`Base health ${foe.hp}. Add the current dungeon level.`,Attack:`Add ${foe.attack} to the foe’s non-doubles roll.`,Defense:`This foe has ${foe.defense} defense.`,Favor:`Defeating this foe earns ${name==='Mimic'?'favor equal to the dungeon level':foe.favor+' favor'}.`})[term]||'';
    }
    if((type==='hero'||type==='class') && z.glyph && !z.cost){
      const card=races[name]||classes[name], stat={Health:'hp',Energy:'en',Food:'food'}[term];
      if(stat&&card)context=`${name} contributes ${card[stat]} starting ${term.toLowerCase()}.`;
    }
    return {...z,...entry(term,context,label)};
  });
  const entries=unique(zones);
  if(type==='back')entries.push(entry(name==='Enemy'?'Enemy':'Loot'));
  const info={zones,entries};cache.set(stem,info);return info;
}
// Sample the original engraving from a visible map, including its printed frame.
const iconMaps={Trap:'Statue',Loot:'Statue',Enemy:'Chasm',Encounter:'Waterfall',Campsite:'Kitchen',Water:'Old Well'};
function addIcon(el,term){
  const name=iconMaps[term];
  if(!name)return;
  const {x,y,w,h}=printedZones('room',name).find(zone=>zone.term===term);
  const icon=document.createElement('span');icon.className='ruleIcon';icon.setAttribute('aria-hidden','true');
  icon.style.backgroundImage='url("./cards/room-'+name.toLowerCase().replaceAll(' ','-')+'.png")';
  icon.style.backgroundSize=(10000/w)+'% '+(10000/h)+'%';
  icon.style.backgroundPosition=(100*x/(100-w))+'% '+(100*y/(100-h))+'%';
  el.prepend(icon);
}
function unique(entries){
  const seen=new Set();
  return entries.filter(e=>{
    const key=e.term+'|'+e.context;
    if(seen.has(key))return false;
    seen.add(key);return true;
  });
}
function makeButton(cls,label) {
  const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=label;return b;
}
const actions=new WeakMap();
function bind(button,entries,title='Rules for this action'){
  button.setAttribute('aria-haspopup','dialog');
  actions.set(button,{entries,title});return button;
}
const help=()=>document.getElementById('ruleHelp');
const history=[];
let current=null;
function show(entries,title,opener,asList=false,back=false) {
  if (!entries.length) return;
  const dialog=help(), body=dialog.querySelector('.ruleBody'), heading=dialog.querySelector('h2');
  if(!dialog.open)history.length=0;
  else if(!back && current)history.push(current);
  current={entries,title,asList};
  body.replaceChildren();
  if(entries.length===1&&!asList){
    const {term,context}=entries[0];
    heading.textContent=term;addIcon(heading,term);
    if(context){const line=document.createElement('p');line.className='ruleContext';line.textContent=context;body.append(line);}
    const def=document.createElement('p');def.textContent=definitions[term];body.append(def);
  } else {
    heading.textContent=title;
    const list=document.createElement('dl');
    for(const {label,term,context} of entries){
      const dt=document.createElement('dt');dt.textContent=label;addIcon(dt,term);
      const dd=document.createElement('dd');dd.textContent=(context?context+' ':'')+definitions[term];
      list.append(dt,dd);
    }
    body.append(list);
  }
  if(entries.length===1 && !asList)linkWords(body,entries[0].term);
  if(history.length){const prev=makeButton('tab ruleBack','Back');prev.dataset.ruleBack='';body.append(prev);}
  if(!dialog.open){opener?.focus({preventScroll:true});dialog.showModal();}
  else dialog.querySelector('[data-dismiss-rule]').focus({preventScroll:true});
  dialog.scrollTop=0;
}
export function closeRuleHelp(){if(help().open)help().close();}
export function handleRuleClick(event,button){
  if(button.hasAttribute('data-rule-back')){
    const prev=history.pop();
    if(prev)show(prev.entries,prev.title,null,prev.asList,true);
    return true;
  }
  if(button.hasAttribute('data-dismiss-rule')){closeRuleHelp();return true;}
  const bound=actions.get(button);
  if(bound){show(bound.entries,bound.title,button,button.hasAttribute('data-card-key'));return true;}
  // Keep keyboard activation, the lens, and the remainder of a card's face available for their normal action.
  if(!event.detail||!button.matches('.face,.selection,.trackButton'))return false;
  const img=button.querySelector('img');
  if(!img||event.target!==img && !event.target.matches('.counter'))return false;
  const rect=img.getBoundingClientRect(),x=(event.clientX-rect.left)*100/rect.width,y=(event.clientY-rect.top)*100/rect.height;
  const zone=cardInfo(img.getAttribute('src')).zones.find(z=>x>=z.x && x<=z.x+z.w && y>=z.y && y<=z.y+z.h);
  if(!zone)return false;
  show([zone],zone.term,button);return true;
}

export function markCard(viewer,src,title){
  const {zones,entries}=cardInfo(src);
  const page=viewer.querySelector('.detailPage');
  for(const z of zones){
    const b=makeButton('printedTerm'+(z.glyph?' printedGlyph':''),'');
    b.setAttribute('aria-label','Explain '+z.label);b.title=z.label;
    b.style.left=z.x+'%';b.style.top=z.y+'%';b.style.width=z.w+'%';b.style.height=z.h+'%';
    page.append(bind(b,[z]));
  }
  if(entries.length){
    const key=makeButton('tab','Card key');key.dataset.cardKey='';
    viewer.querySelector('.detailTools').prepend(bind(key,entries,title+' · Card key'));
  }
}

function linkWords(root,exclude){
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  const texts=[];
  while(walker.nextNode()){
    const node=walker.currentNode;
    if(node.parentElement.closest('button,select,label,a,summary,[aria-hidden="true"],.sr'))continue;
    const terms=matches(node.textContent).filter(m=>m.term!==exclude);
    if(terms.length)texts.push([node,terms]);
  }
  for(const [node,terms] of texts){
    const frag=document.createDocumentFragment(),text=node.textContent;let start=0;
    for(const m of terms){
      frag.append(text.slice(start,m.start));
      const link=makeButton('inlineTerm',m.label);link.setAttribute('aria-label','Explain '+m.label);
      frag.append(bind(link,[entry(m.term)]));start=m.start+m.label.length;
    }
    frag.append(text.slice(start));node.replaceWith(frag);
  }
}
export function markRules(root){
  linkWords(root);
  for(const move of root.querySelectorAll('button.choice,button.rollTarget')){
    const text=move.innerText||move.textContent;
    const entries=unique(matches(text).map(m=>entry(m.term)));
    if(!entries.length)continue;
    const wrap=document.createElement('div');wrap.className='actionWithHelp';
    const more=makeButton('moveHelp','?');more.setAttribute('aria-label','Explain '+text.trim().split('\n')[0]);
    move.replaceWith(wrap);wrap.append(move,bind(more,entries));
  }
  for(const gems of root.querySelectorAll('.gems')){
    const button=makeButton('shardHelp','');
    button.setAttribute('aria-label',gems.getAttribute('aria-label')+'. Explain shards');
    button.append(...gems.childNodes);gems.removeAttribute('aria-label');
    gems.append(bind(button,[entry('Shard')]));
  }
}
