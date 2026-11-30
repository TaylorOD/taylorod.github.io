import { hiddenFriends } from './hunt-art.js';
import { drawRiverLife } from './river-life.js';
import { box, polygon, pet, text } from './art.js';
import { daylight, paintSky } from './daylight.js';
import { drawResident } from './residents.js';
import { trailActors, trailVisitors } from './trail-visitors.js';
import { drawBike } from './bikes.js';
import { carouselHorses } from './carousel.js';
import { campusActors, campusScale } from './campus-life.js';
import { scoutActors, scoutMoment, elkMoment } from './scout.js';
import { elk } from './proof/critters.js';
import { paintTown, townProps, townOccluders, carouselFront, carouselHorse, carouselBox } from './proof/town.js';
import { signText } from './proof/font.js';
import { looks } from './proof/people.js';
import { drawTownsperson } from './proof/townsfolk.js';
import { fadeBehind } from './depth.js';
import { townLayout } from './town-layout.js';
import { birdMoments, drawBirdMoment, cocoMoment, drawCoco, cocoHome } from './birds.js';

// The town is drawn on the grid once and kept. Only the sky, the people and the animals redraw.
let backdrop;
function townBackdrop() {
  if (backdrop || typeof document === 'undefined') return backdrop;
  backdrop = document.createElement('canvas'); backdrop.width = 1536; backdrop.height = 1024;
  paintTown(backdrop.getContext('2d'));
  return backdrop;
}
export const loadTownArt = townBackdrop;

function lampGlow(ctx,x,y,radius,strength) {
  const opacity=ctx.globalAlpha;
  for(let dy=-radius;dy<radius;dy+=4) for(let dx=-radius;dx<radius;dx+=4) {
    const falloff=Math.max(0,1-Math.hypot(dx+2,dy+2)/radius);
    if(!falloff) continue;
    ctx.globalAlpha=opacity*strength*falloff*falloff;
    box(ctx,x+dx,y+dy,4,4,'#ffd398');
  }
  ctx.globalAlpha=opacity;
}

function lighting(ctx,light) {
  ctx.save();ctx.globalAlpha=light.night;box(ctx,0,0,1536,1024,'#07162f');ctx.restore();

  ctx.save();ctx.globalAlpha=light.lights;
  for(const [x,y] of [[55,558],[802,558],[1441,558],[101,876],[436,826],[736,882]]) {
    lampGlow(ctx,x,y,40,.32);box(ctx,x-4,y-4,9,9,'#ffe2a9');
  }
  for(const [x,y] of [[133,510],[602,487],[743,490],[900,490],[1076,489],[1305,516],[1416,218]]) lampGlow(ctx,x,y,28,.22);
  ctx.globalAlpha=light.lights*.13;
  polygon(ctx,[[1288,554],[1319,554],[1357,599],[1251,599]],'#ffdb9d');ctx.restore();
}

// The horses ride round inside the pavilion, between its back wall and its front poles.
function carousel(ctx,time,reduced) {
  const { cx, floor } = carouselBox;
  for(const item of carouselHorses(time,reduced)) {
    const x=Math.round(cx+(item.x-260)*1.4), y=Math.round(floor-14+(item.y-717)+item.bob);
    carouselHorse(ctx,x,y,item.facing,item.coat,item.saddle);
  }
  carouselFront(ctx,reduced?0:time);
}

export function drawTown(world,time) {
  const {ctx,canvas,player,companion,progress}=world;
  const reduced=world.reduced.matches, moment=world.lifeTime, light=daylight(moment,reduced);
  const art=townBackdrop();
  canvas.dataset.art='ready'; canvas.dataset.daylight=light.label;
  const label=`town:${light.label}`;
  if(world.skyLabel!==label) { world.skyLabel=label;world.onDaylight?.('town',light.label); }
  ctx.save();ctx.translate(-Math.round(world.camera.x),-Math.round(world.camera.y));
  paintSky(ctx,1536,210,light);
  ctx.drawImage(art,0,0);
  const elkNow=elkMoment(reduced?0:moment), cowNow=elkMoment(reduced?0:moment+9000);
  // the cow keeps her own head-up moments while grazing, but runs and walks with the bull
  const herd=[{x:1238,y:376,m:elkNow,bull:true},{x:1308,y:362,m:{...elkNow,mode:['graze','alert'].includes(elkNow.mode)?cowNow.mode:elkNow.mode},bull:false}];

  drawRiverLife(ctx,moment,reduced);carousel(ctx,moment,reduced);

  const actors=trailActors(ctx,moment,reduced,townLayout);
  // the elk graze in a clearing and sort by their own feet, so Scout passing in front of them
  // is drawn in front, and pines in front of them while they run are drawn over them
  actors.push(...herd.map(({x,y,m,bull})=>({y,draw:()=>elk(ctx,Math.round(x-m.offset),y,m.offset||m.mode==='run'?m.facing:bull?1:-1,m.mode,
    reduced?0:Math.floor(moment/(m.mode==='run'?85:m.mode==='walk'?170:420)),bull)})));
  actors.push(...hiddenFriends(ctx,'town',progress,reduced?0:moment));
  const bikes=[0,1].map(i=>{ const travel=((reduced?6000:moment)/1000*(i?48:58)+i*730)%1664; return {x:i?1600-travel:travel-64,y:i?586:579,facing:i?-1:1}; });
  bikes.forEach((bike,i)=>actors.push({y:bike.y,draw:()=>drawBike(ctx,bike,reduced?0:moment,i)}));
  actors.push(...campusActors(ctx,moment,reduced), ...scoutActors(ctx,'town',moment,reduced,townLayout));
  // someone sitting on a bench sorts just in front of it
  for(const resident of world.residents.filter(r=>r.room==='town'&&!r.hidden&&!r.home)) actors.push({y:resident.seated||resident.resting==='sit'?649:resident.y,draw:()=>drawResident(ctx,resident,moment,reduced,campusScale(resident.x,resident.y))});
  // The pet's sprite pixels land one to one on the town grid, half the size they are indoors,
  // the same as Taylor, so the two keep their size together everywhere.
  if(progress.adopted) actors.push({y:companion.y,draw:()=>pet(ctx,Math.round(companion.x),Math.round(companion.y),progress.pet,reduced?0:moment,false,.5*Math.round(campusScale(companion.x,companion.y)*4)/4,companion.direction)});
  actors.push({y:player.y,draw:()=>drawTownsperson(ctx,looks.taylor,{kind:world.walking&&!reduced?'walk':'stand',direction:world.direction,frame:Math.floor(moment/110)%4,carry:progress.pizza==='carrying'},player.x,player.y,campusScale(player.x,player.y))});
  // Hot Coco on her rounds, and the birds: on the ground, in the river and perched they sort with
  // everyone by their feet, in the air they go over the top
  const coco = reduced ? { ...cocoHome, mode: 'sleep', f: 1 } : cocoMoment(moment);
  actors.push({ y: coco.sortY ?? coco.y, draw: () => drawCoco(ctx, coco, moment) });
  const birds = birdMoments(reduced ? 45000 : moment).filter(b => !reduced || b.layer === 'perch');
  for (const b of birds.filter(b => b.layer !== 'sky' && b.layer !== 'high')) actors.push({ y: b.sortY, draw: () => drawBirdMoment(ctx, b, moment) });
  // Everyone a tree can hide: people full height, Scout and the companion low to the ground.
  const scout=scoutMoment(reduced?45000:moment);
  const visible=[
    {x:player.x,y:player.y,h:50*campusScale(player.x,player.y)}, ...(progress.adopted?[{x:companion.x,y:companion.y,h:20}]:[]),
    ...trailVisitors(moment,reduced,townLayout).flatMap(v=>[{x:v.x,y:v.y,h:50},...(v.kind==='dog'?[{x:v.dogX,y:v.dogY,h:24}]:[])]),
    ...world.residents.filter(r=>r.room==='town'&&!r.home&&!r.hidden).map(r=>({x:r.x,y:r.seated||r.resting==='sit'?649:r.y,h:50})),
    ...bikes.map(b=>({x:b.x,y:b.y,h:56,w:60})),
    ...(scout.indoors?[]:[{x:scout.x,y:scout.y,h:24,w:34}]), {x:coco.x,y:coco.sortY??coco.y,h:20,w:30},
  ];
  // lamps, benches, bins and every tree someone can stand behind sort with everyone else.
  // A tree fades while someone is behind it, so nobody is lost from view.
  for (const prop of townProps) actors.push({ y: prop.y, draw: () => {
    if (prop.kind !== 'tree') return prop.draw(ctx);
    const alpha = fadeBehind(prop, visible);
    if (alpha === 1) return prop.draw(ctx);
    ctx.save(); ctx.globalAlpha = alpha; prop.draw(ctx); ctx.restore();
  }});
  // the shops, the arcade and the cabin go back over anything standing behind them
  for (const b of townOccluders()) actors.push({ y: b.y, draw: () => ctx.drawImage(b.canvas, b.x, b.top) });
  actors.sort((a,b)=>a.y-b.y).forEach(a=>a.draw());
  for (const b of birds.filter(b => b.layer === 'sky' || b.layer === 'high')) drawBirdMoment(ctx, b, moment);
  // after the delivery the empty pizza box sits on the bench beside the neighbor
  if(progress.pizza==='delivered') { box(ctx,522,628,14,7,'#80664a');box(ctx,523,629,12,5,'#e2bd85');box(ctx,522,628,14,1,'#9a7c58');signText(ctx,'THANKS!',552,590,'#f1d8a7'); }
  if(world.target&&world.path.length) {const {x,y}=world.target;box(ctx,x-5,y,10,2,'#efdbab');box(ctx,x,y-5,2,10,'#efdbab');}
  lighting(ctx,light);
  for(const point of world.scene.points) if(point.id===world.hovered?.id) {
    const y=point.hit?point.hit[1]-12:point.y-60, width=point.label.length*7+16;
    box(ctx,point.x-width/2,y-20,width,23,'#142d35');text(ctx,point.label,point.x,y-9,11,'#f3dfb6');
  }
  ctx.restore();
}
