// Share the same definition of impact between the readout and opt-in audio.
function resourceChanges(changes) {
  return (changes ?? []).filter(({key,before,after}) =>
    ['hp','en','foe'].includes(key) && Number.isFinite(before) && Number.isFinite(after) && before!==after);
}

// A resolved roll keeps its actual pips beside the resources it changed.
export function impactReadout(feedback,escape){
  const changes=resourceChanges(feedback?.changes);
  if(!changes.length)return '';
  const roll=feedback.roll;
  const pips=['','⚀','⚁','⚂','⚃','⚄','⚅'];
  const dice=roll?.values?.length?'<span class="impactPips" data-side="'+roll.side+'" role="img" aria-label="Rolled '+roll.values.join(' and ')+'">'+roll.values.map(n=>pips[n]).join('')+'</span>':'';
  const entries=changes.map(({key,label,before,after})=>{
    const delta=after-before;
    const who=key==='foe'?label+' HP':label;
    return '<span class="impactEntry" data-resource-change="'+key+'" data-direction="'+(delta>0?'up':'down')+'"><strong>'+(delta>0?'+':'−')+Math.abs(delta)+'</strong> <span>'+escape(who)+'</span> <small>'+before+' → '+after+'</small></span>';
  });
  return '<div class="rollImpact">'+dice+entries.join('')+'</div>';
}

let sound=false,context;
const soundKey='tin-helm.dice-sound';
try{sound=window.localStorage.getItem(soundKey)==='on';}catch{}
export function diceSoundEnabled(){return sound;}
export function setDiceSound(on){
  sound=on;
  try{window.localStorage.setItem(soundKey,on?'on':'off');}catch{}
}
export function soundImpact(changes){
  if(!sound)return;
  const relevant=resourceChanges(changes);
  if(!relevant.length)return;
  try{
    const Audio=window.AudioContext || window.webkitAudioContext;
    if(!Audio)return;
    context??=new Audio();
    if(context.state==='suspended')context.resume().catch(()=>{});
    relevant.forEach(({key,before,after},i)=>{
      const start=context.currentTime+i*.13,base=key==='en'?420:240;
      const tone=context.createOscillator(),gain=context.createGain();
      tone.type='triangle';tone.frequency.setValueAtTime(base,start);
      tone.frequency.exponentialRampToValueAtTime(base*(after>before?1.45:.58),start+.15);
      gain.gain.setValueAtTime(.001,start);gain.gain.exponentialRampToValueAtTime(.078,start+.012);
      gain.gain.exponentialRampToValueAtTime(.001,start+.18);
      tone.connect(gain);gain.connect(context.destination);
      tone.onended=()=>{tone.disconnect();gain.disconnect();};
      tone.start(start);tone.stop(start+.19);
    });
  }catch{/* Audio may be unavailable inside an embedded browser. */}
}
