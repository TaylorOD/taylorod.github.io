import {models} from './model-catalog.js';
const supported=(model,direction,action)=>!model.supports||model.supports(direction,action);
const views=models.reduce((count,model)=>count+model.actions.reduce((n,action)=>n+model.directions.filter(d=>supported(model,d,action)).length,0),0);
document.getElementById('coverage').textContent=`${models.length} character sheets. ${views} supported action and direction views. Original compact bodies and source colors.`;
for(const model of models){
  const details=document.createElement('details');details.id=model.id;
  const summary=document.createElement('summary');summary.textContent=`${model.name} · ${model.directions.length} directions · ${model.actions.length} actions`;
  const reference=document.createElement('p');reference.textContent=`${model.physicalReference}. Directions: ${model.directions.join(', ')}.`;
  const animation=document.createElement('a');animation.href=`models.html?model=${model.id}&view=poses`;animation.textContent='Animation frames';
  const save=document.createElement('button');save.textContent='Download sheet PNG';
  const scroll=document.createElement('div');scroll.className='scroll';
  details.append(summary,reference,animation,document.createElement('br'),save,scroll);document.getElementById('sheets').append(details);
  const link=document.createElement('a');link.href=`#${model.id}`;link.textContent=model.name;link.onclick=()=>{details.open=true;paint();};document.getElementById('roster').append(link);
  let canvas;
  function paint(){
    if(canvas)return;
    const rowHeight=model.id==='fisher'?310:230;
    const baseline=model.id==='fisher'?258:model.id.startsWith('rafter-')?148:178;
    canvas=document.createElement('canvas');canvas.width=320*model.directions.length;canvas.height=70+rowHeight*model.actions.length;
    canvas.setAttribute('aria-label',`${model.name}, every supported action and direction`);scroll.append(canvas);
    const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.fillStyle='#243e43';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.font='18px monospace';
    model.directions.forEach((direction,column)=>{ctx.fillStyle='#f8e7bd';ctx.fillText(direction,column*320+18,30);});
    model.actions.forEach((action,row)=>model.directions.forEach((direction,column)=>{
      const left=column*320,top=70+row*rowHeight,ground=top+baseline;
      ctx.fillStyle='#496475';ctx.fillRect(left+4,top,312,rowHeight-6);ctx.fillStyle='#6ba5a2';ctx.fillRect(left+12,ground,296,1);
      ctx.fillStyle='#f8e7bd';ctx.fillText(action,left+18,top+rowHeight-18);
      if(!supported(model,direction,action)){ctx.fillText('not used',left+90,top+100);return;}
      ctx.save();ctx.translate(left+(model.id==='fisher'?85:160),ground);ctx.scale(2,2);model.draw(ctx,direction,action,action==='walk'?130:0,'town');ctx.restore();
    }));
  }
  details.ontoggle=()=>{if(details.open)paint();};
  save.onclick=()=>{paint();const link=document.createElement('a');link.download=`missoula-${model.id}-sheet.png`;link.href=canvas.toDataURL();link.click();};
  if(model.id===(location.hash.slice(1)||'player')){details.open=true;paint();}
}
document.getElementById('all').onclick=()=>{for(const sheet of document.querySelectorAll('#sheets details'))sheet.open=true;};
