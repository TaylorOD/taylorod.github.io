import { hiddenFriends } from './hunt-art.js';
import { drawRiverLife } from './river-life.js';
import { floatAfloat, tubeRackActor } from './river-float.js';
import { box, pet, text } from './art.js';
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
import { heldEvening } from './night.js';
import { nightNow, nightSky, nightGround, nightStage, nightFront, nightOver, shutCarousel } from './proof/night-art.js';
import { gameDay, gameDayActors, gameDayLights } from './game-day.js';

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

// The horses ride round inside the pavilion, between its back wall and its front poles. Once it
// shuts for the night they stand where they stopped and the bulbs go dark.
function carousel(ctx,time,reduced,open) {
  const { cx, floor } = carouselBox;
  for(const item of carouselHorses(time,reduced||!open)) {
    const x=Math.round(cx+(item.x-260)*1.4), y=Math.round(floor-14+(item.y-717)+item.bob);
    carouselHorse(ctx,x,y,item.facing,item.coat,item.saddle);
  }
  dressed(ctx,'carousel',c=>open?carouselFront(c,reduced?0:time):shutCarousel(c));
}

// The river and everyone on it, with the rain's rings under them. They're part of the town the
// dark goes over, so they're drawn on the town and not with the people on the street.
function riverLife(ctx,world,sky,moment,reduced) {
  weatherOnRiver(ctx,sky,reduced?0:moment);
  drawRiverLife(ctx,moment,reduced,floatAfloat(ctx,world.float,moment,reduced,cold),cold);
}

export function drawTown(world,time) {
  const {ctx:view,canvas,player,companion,progress}=world;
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
  view.save();view.translate(-Math.round(world.camera.x),-Math.round(world.camera.y));
  // who has a light on right now. For anyone who's asked for less motion the sky holds at one
  // sunset, and the lights hold at that same moment.
  const night=nightNow(reduced?heldEvening:moment,light,art), skyLight=weatherLight(seasonLight(light),sky);
  canvas.dataset.carousel=night.carousel?'open':'shut';
  // the stars come out behind the clouds
  paintSky(view,1536,210,skyLight);nightSky(view,skyLight,moment,reduced);
  weatherSky(view,sky,reduced?0:moment);
  view.drawImage(art,0,0);
  nightGround(view,night,reduced);
  // Everything from here on is drawn on ctx. By day that's the view. After dark it's a sheet of
  // its own, so the dark can go over the town and over everyone in front of it separately.
  const ctx=nightStage(view,night);
  const elkNow=elkMoment(reduced?0:moment), cowNow=elkMoment(reduced?0:moment+9000);
  // the cow keeps her own head-up moments while grazing, but runs and walks with the bull
  const herd=[{x:1238,y:376,m:elkNow,bull:true},{x:1308,y:362,m:{...elkNow,mode:['graze','alert'].includes(elkNow.mode)?cowNow.mode:elkNow.mode},bull:false}];
  // the elk lift their heads from the grass while Bigfoot is out on the hill
  const sas=reduced?null:bigfootMoment(moment);
  if(sas) for(const one of herd) if(one.m.mode==='graze') one.m={...one.m,mode:'alert'};

  riverLife(view,world,sky,moment,reduced);carousel(view,moment,reduced,night.carousel);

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
  // on game day the avenue is dressed in maroon and the fans walk up to campus and home again
  canvas.dataset.gameday=reduced?'':gameDay(moment);
  actors.push(...gameDayActors(ctx,moment,reduced));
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
  for (const b of townOccluders()) actors.push({ y: b.y, draw: () => nightFront(ctx, b) });
  actors.sort((a,b)=>a.y-b.y).forEach(a=>a.draw());
  for (const b of birds.filter(b => b.layer === 'sky' || b.layer === 'high')) drawBirdMoment(ctx, b, moment);
  // paragliders off the L hill a couple of evenings a week, high over everything
  // nobody launches in rain, snow, wind or fog, or with any of it on the way
  if (!reduced && flyingWeather(moment)) for (const g of paragliders(moment)) drawParaglider(ctx, g);
  // after the delivery the empty pizza box sits on the bench beside the neighbor
  if(progress.pizza==='delivered') { box(ctx,522,628,14,7,'#80664a');box(ctx,523,629,12,5,'#e2bd85');box(ctx,522,628,14,1,'#9a7c58');signText(ctx,'THANKS!',552,590,'#f1d8a7'); }
  if(world.target&&world.path.length) {const {x,y}=world.target;box(ctx,x-5,y,10,2,'#efdbab');box(ctx,x,y-5,2,10,'#efdbab');}
  // what's falling or blowing goes over the town and everyone in it, and the dark goes over that,
  // so the lamps and windows glow through it
  weatherOver(ctx,sky,[Math.round(world.camera.x),Math.round(world.camera.y),canvas.width,canvas.height],reduced?0:moment,light.night);
  nightOver(view,night,ctx);
  // the stadium lights go on over the dark, so they stay as bright as they are
  gameDayLights(view,moment,reduced);
  for(const point of world.scene.points) if(point.id===world.hovered?.id) {
    const y=point.hit?point.hit[1]-12:point.y-60, width=point.label.length*7+16;
    box(view,point.x-width/2,y-20,width,23,'#142d35');text(view,point.label,point.x,y-9,11,'#f3dfb6');
  }
  view.restore();
}
