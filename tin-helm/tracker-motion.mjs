// Capture percentages so repositioning the surrounding table does not move its pieces.
export function captureTrackerPositions(root){
  const positions=new Map();
  for(const chip of root.querySelectorAll('.trackPanel [data-piece]')){
    const face=chip.parentElement,style=getComputedStyle(chip);
    if(!face.clientWidth || !face.clientHeight)continue;
    positions.set(chip.dataset.piece,{
      x:100*parseFloat(style.left)/face.clientWidth,
      y:100*parseFloat(style.top)/face.clientHeight,
      track:chip.closest('[data-track]').dataset.track,
      chip
    });
  }
  return positions;
}

export function animateTrackerChanges(root,previous){
  if(!previous || !Element.prototype.animate || matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const panel=root.querySelector('.trackPanel');
  if(!panel)return;
  for(const line of panel.querySelectorAll('.resourceLine.changed')){
    line.animate([{backgroundColor:'#d1b98c55'},{backgroundColor:'#f0d9a315'}],{duration:1050,easing:'ease-out'});
    line.querySelector('.resourceValue')?.animate([{transform:'translateY(-4px)'},{transform:'translateY(0)'}],{duration:480,easing:'ease-out'});
  }
  const live=new Set();
  for(const chip of panel.querySelectorAll('[data-piece]')){
    const key=chip.dataset.piece,old=previous.get(key);
    live.add(key);
    if(!old){
      chip.animate([{opacity:0,scale:'.55'},{opacity:1,scale:'1.25',offset:.7},{opacity:1,scale:'1'}],
        {duration:500,easing:'ease-out'});
      continue;
    }
    const x=parseFloat(chip.style.left),y=parseFloat(chip.style.top);
    if(Math.abs(old.x-x)<.2 && Math.abs(old.y-y)<.2)continue;
    chip.animate([
      {left:old.x+'%',top:old.y+'%',outlineColor:'#fff8df'},
      {left:x+'%',top:y+'%',outlineColor:'#fff8df',offset:.72},
      {left:x+'%',top:y+'%',outlineColor:'#151311'}
    ],{duration:1050,easing:'cubic-bezier(.22,.65,.32,1)'});
  }
  for(const [key,old] of previous){
    if(live.has(key))continue;
    const face=panel.querySelector('[data-track="'+old.track+'"] .trackedFace');
    if(!face)continue;
    const ghost=old.chip.cloneNode(true);
    ghost.removeAttribute('data-piece');
    ghost.style.left=old.x+'%';ghost.style.top=old.y+'%';
    face.append(ghost);
    const exit=ghost.animate([{opacity:1},{opacity:0,scale:'.65'}],{duration:360,fill:'forwards'});
    exit.onfinish=()=>ghost.remove();
  }
}
