import {drawHuman,playerLook,facings} from '../character-art.js';
import {bodyReference} from '../scale-rules.js';
import {models} from './model-catalog.js';
const $=id=>document.getElementById(id),people=models.filter(model=>model.human);
const clear=canvas=>{const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.fillStyle='#243e43';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.font='15px monospace';return ctx;};
const label=(ctx,text,x,y)=>{ctx.fillStyle='#f8e7bd';ctx.fillText(text,x,y);};
const shape=clear($('shape'));
facings.forEach((direction,column)=>{
  for(const [i,proportions] of [bodyReference,playerLook.proportions].entries()){
    const x=column*300+70+i*140;
    drawHuman(shape,{x,y:180,scale:3,look:playerLook,direction,proportions});
    label(shape,`${direction} ${i?'now':'before'}`,x-60,215);
  }
});
$('character').replaceChildren(...people.map(model=>new Option(model.name,model.id)));
function strip(){const ctx=clear($('walk')),look=people.find(model=>model.id===$('character').value).look;
  facings.forEach((direction,row)=>{for(let frame=0;frame<8;frame++){
    const x=75+frame*150,y=165+row*190;
    drawHuman(ctx,{x,y,scale:2.7*(look.scale||1),look,direction,action:'walk',time:frame*65});
    label(ctx,`${direction} ${frame+1}`,x-50,y+20);
  }});
}
$('character').onchange=strip;strip();
let running=true,last=0,elapsed=0;
$('animate').onclick=()=>{running=!running;$('animate').textContent=running?'Pause':'Animate';};
function tick(time){if(running){elapsed+=last?Math.min(time-last,100):0;const ctx=clear($('motion')),look=people.find(model=>model.id===$('character').value).look;
  facings.forEach((direction,i)=>{drawHuman(ctx,{x:125+i*250,y:155,scale:2.7*(look.scale||1),look,direction,action:'walk',time:elapsed});label(ctx,direction,100+i*250,180);});
}last=time;requestAnimationFrame(tick);}
requestAnimationFrame(tick);
