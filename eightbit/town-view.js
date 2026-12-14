import { hiddenFriends } from './hunt-art.js';
import { drawRiverLife } from './river-life.js';
import { floatAfloat, tubeRackActor } from './river-float.js';
import { box, polygon, pet, text } from './art.js';
import { daylight, paintSky } from './daylight.js';
import { carouselHorses } from './carousel.js';
import { campusScale } from './campus-life.js';
import { weekActors, weekVisible } from './week-view.js';
import { scoutActors, scoutMoment, elkMoment } from './scout.js';
import { elk } from './proof/critters.js';
import { bigfoot } from './proof/bigfoot-art.js';
import { bigfootMoment } from './bigfoot.js';
import { paintTown, townProps, townOccluders, carouselFront, carouselHorse, carouselBox, wilmaMarquee } from './proof/town.js';
import { wilmaBands, bandOn } from './wilma-bands.js';
import { signText } from './proof/font.js';
import { looks } from './proof/people.js';
import { drawTownsperson } from './proof/townsfolk.js';
import { fadeBehind } from './depth.js';
import { townLayout } from './town-layout.js';
import { birdMoments, drawBirdMoment, cocoMoment, drawCoco, cocoHome } from './birds.js';
import { paragliders, drawParaglider } from './paragliders.js';
import { season, seasonLight } from './seasons.js';
import { dressTownFor } from './proof/seasons-art.js';
import { dressed } from './proof/town.js';
import { weatherAt, weatherLight } from './weather.js';
import { weatherSky, weatherOver, weatherOnRiver, wearing, wearOn, flyingWeather } from './weather-view.js';
import { marketActors } from './market.js';

// The town wears the season before anything of it is painted or kept.
dressTownFor(season);
// In winter everyone in a tube on the river, Taylor too, wears a beanie.
const cold = season === 'winter';

// The town is drawn on the grid once and kept. Only the sky, the people and the animals redraw,
// and the Wilma's marquee, which gets a new band each day.
let backdrop, marqueeBand;
function townBackdrop() {
  if (backdrop || typeof document === 'undefined') return backdrop;
  backdrop = document.createElement('canvas'); backdrop.width = 1536; backdrop.height = 1024;
  paintTown(backdrop.getContext('2d')); marqueeBand = wilmaBands[0];
  return backdrop;
}
function marqueeFor(art, time) {
  const band = bandOn(time);
  if (band !== marqueeBand) { marqueeBand = band; wilmaMarquee(art.getContext('2d'), band); }
  return band;
}
export const loadTownArt = townBackdrop;

// Bigfoot draws whole onto his own little canvas first when he's fading, so his fur doesn't show
// seams where the blocks overlap.
let sasquatch;
// A fading tree is drawn whole onto its own small canvas once and laid over the town in one go.
// Drawn block by block instead, every place two of its blocks overlap would show through twice
// as solid as the rest, and the tree would look like a pile of see-through blobs.
const treeSprites = new Map();
function drawFaded(ctx, prop, alpha) {
  let sprite = treeSprites.get(prop.id);
  if (!sprite) {
    const [x, y, w, h] = prop.box, pad = 8;
    sprite = { x: x - pad, y: y - pad, canvas: document.createElement('canvas') };
    sprite.canvas.width = w + pad * 2; sprite.canvas.height = h + pad * 2;
    const g = sprite.canvas.getContext('2d'); g.translate(-sprite.x, -sprite.y); prop.draw(g);
    treeSprites.set(prop.id, sprite);
  }
  ctx.save(); ctx.globalAlpha = alpha; ctx.drawImage(sprite.canvas, sprite.x, sprite.y); ctx.restore();
}
function drawBigfoot(ctx,m) {
  const x=Math.round(m.x);
  if(m.alpha>=1) return bigfoot(ctx,x,m.y,m.f,m.frame,m.look);
  sasquatch||=document.createElement('canvas'); sasquatch.width=48; sasquatch.height=72;
  bigfoot(sasquatch.getContext('2d'),24,70,m.f,m.frame,m.look);
  ctx.save();ctx.globalAlpha=m.alpha;ctx.drawImage(sasquatch,x-24,m.y-70);ctx.restore();
}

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
  dressed(ctx,'carousel',c=>carouselFront(c,reduced?0:time));
}

export function drawTown(world,time) {
  const {ctx,canvas,player,companion,progress}=world;
  const reduced=world.reduced.matches, moment=world.lifeTime, light=daylight(moment,reduced);
  const art=townBackdrop();
  canvas.dataset.marquee=marqueeFor(art,moment);
  canvas.dataset.art='ready'; canvas.dataset.daylight=light.label;
  canvas.dataset.season=season;
  // The weather right now. With motion reduced the town holds still at one moment, people and all,
  // so it's that moment's weather.
  const sky=weatherAt(reduced?108000:moment);
  canvas.dataset.weather=sky.kind;
  const label=`town:${light.label}`;
  if(world.skyLabel!==label) { world.skyLabel=label;world.onDaylight?.('town',light.label); }
  ctx.save();ctx.translate(-Math.round(world.camera.x),-Math.round(world.camera.y));
  paintSky(ctx,1536,210,weatherLight(seasonLight(light),sky));
  weatherSky(ctx,sky,reduced?0:moment);
  ctx.drawImage(art,0,0);
  const elkNow=elkMoment(reduced?0:moment), cowNow=elkMoment(reduced?0:moment+9000);
  // the cow keeps her own head-up moments while grazing, but runs and walks with the bull
  const herd=[{x:1238,y:376,m:elkNow,bull:true},{x:1308,y:362,m:{...elkNow,mode:['graze','alert'].includes(elkNow.mode)?cowNow.mode:elkNow.mode},bull:false}];
  // the elk lift their heads from the grass while Bigfoot is out on the hill
  const sas=reduced?null:bigfootMoment(moment);
  if(sas) for(const one of herd) if(one.m.mode==='graze') one.m={...one.m,mode:'alert'};

  weatherOnRiver(ctx,sky,reduced?0:moment);
  drawRiverLife(ctx,moment,reduced,floatAfloat(ctx,world.float,moment,reduced,cold),cold);carousel(ctx,moment,reduced);

  // everyone in town, where their week has them right now
  const actors=weekActors(ctx,moment,reduced);
  // the Saturday market's stalls stand while the people who run them are there
  if(!reduced) actors.push(...marketActors(ctx,moment));
  // the elk graze in a clearing and sort by their own feet, so Scout passing in front of them
  // is drawn in front, and pines in front of them while they run are drawn over them
  actors.push(...herd.map(({x,y,m,bull})=>({y,draw:()=>elk(ctx,Math.round(x-m.offset),y,m.offset||m.mode==='run'?m.facing:bull?1:-1,m.mode,
    reduced?0:Math.floor(moment/(m.mode==='run'?85:m.mode==='walk'?170:420)),bull)})));
  actors.push(...hiddenFriends(ctx,'town',progress,reduced?0:moment));
  // now and then Bigfoot crosses the hill, and the pines there hide him coming and going
  canvas.dataset.bigfoot=sas?(sas.look?'looking':'walking'):'';
  if(sas) actors.push({y:sas.y,draw:()=>drawBigfoot(ctx,sas)});
  actors.push(...scoutActors(ctx,'town',moment,reduced,townLayout));
  // The pet's sprite pixels land one to one on the town grid, half the size they are indoors,
  // the same as Taylor, so the two keep their size together everywhere.
  if(progress.adopted) actors.push({y:companion.y,draw:()=>pet(ctx,Math.round(companion.x),Math.round(companion.y),progress.pet,reduced?0:moment,false,.5*Math.round(campusScale(companion.x,companion.y)*4)/4,companion.direction)});
  // out on the river Taylor is drawn with everything else afloat, and Taylor's tube is off the rack
  actors.push(tubeRackActor(ctx,world.float));
  // Taylor puts a hood up in the rain and a wool hat on in the snow like most of town
  const cover=wearing('taylor',sky,progress.pizza==='carrying'?'carry':'walk');
  if(!world.float) actors.push({y:player.y,draw:()=>{
    drawTownsperson(ctx,looks.taylor,{kind:world.walking&&!reduced?'walk':'stand',direction:world.direction,frame:Math.floor(moment/110)%4,carry:progress.pizza==='carrying'},player.x,player.y,campusScale(player.x,player.y));
    wearOn(ctx,cover,looks.taylor,player.x,player.y,world.direction,campusScale(player.x,player.y));
  }});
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
    ...weekVisible(moment,reduced),
    ...(scout.indoors||scout.withLeah?[]:[{x:scout.x,y:scout.y,h:24,w:34}]), {x:coco.x,y:coco.sortY??coco.y,h:20,w:30},
  ];
  // lamps, benches, bins and every tree someone can stand behind sort with everyone else.
  // A tree fades while someone is behind it, so nobody is lost from view.
  for (const prop of townProps) actors.push({ y: prop.y, draw: () => {
    if (prop.kind !== 'tree') return prop.draw(ctx);
    const alpha = fadeBehind(prop, visible);
    if (alpha === 1) return prop.draw(ctx);
    drawFaded(ctx, prop, alpha);
  }});
  // the shops, the arcade and the cabin go back over anything standing behind them
  for (const b of townOccluders()) actors.push({ y: b.y, draw: () => ctx.drawImage(b.canvas, b.x, b.top) });
  actors.sort((a,b)=>a.y-b.y).forEach(a=>a.draw());
  for (const b of birds.filter(b => b.layer === 'sky' || b.layer === 'high')) drawBirdMoment(ctx, b, moment);
  // paragliders off the L hill a couple of evenings a week, high over everything
  // nobody launches in rain, snow, wind or fog, or with any of it on the way
  if (!reduced && flyingWeather(moment)) for (const g of paragliders(moment)) drawParaglider(ctx, g);
  // after the delivery the empty pizza box sits on the bench beside the neighbor
  if(progress.pizza==='delivered') { box(ctx,522,628,14,7,'#80664a');box(ctx,523,629,12,5,'#e2bd85');box(ctx,522,628,14,1,'#9a7c58');signText(ctx,'THANKS!',552,590,'#f1d8a7'); }
  if(world.target&&world.path.length) {const {x,y}=world.target;box(ctx,x-5,y,10,2,'#efdbab');box(ctx,x,y-5,2,10,'#efdbab');}
  // what's falling or blowing goes over the town, and the lamps and windows glow through it
  weatherOver(ctx,sky,[Math.round(world.camera.x),Math.round(world.camera.y),canvas.width,canvas.height],reduced?0:moment,light.night);
  lighting(ctx,light);
  for(const point of world.scene.points) if(point.id===world.hovered?.id) {
    const y=point.hit?point.hit[1]-12:point.y-60, width=point.label.length*7+16;
    box(ctx,point.x-width/2,y-20,width,23,'#142d35');text(ctx,point.label,point.x,y-9,11,'#f3dfb6');
  }
  ctx.restore();
}
