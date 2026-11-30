import { woodlandTrees } from './woodland.js';
import { box, polygon } from './art.js';
import { scoutSleeping, scoutWalking, scoutFront, scoutBack, scoutWatch } from './proof/dog.js';

const door = { x: 1416, y: 264 };
const porch = { x: 1382, y: 336 };
const mix = (a,b,t) => ({ x: a.x+(b.x-a.x)*t, y: a.y+(b.y-a.y)*t });
export const scoutSpeed = 1.55;
export const chaseTrees = woodlandTrees.filter(tree => tree.chase).map(tree => [tree.x, tree.y]);

function along(points, phase) {
  const lengths=points.slice(1).map((p,i)=>Math.hypot(p.x-points[i].x,p.y-points[i].y));
  let remaining=Math.max(0,Math.min(1,phase))*lengths.reduce((a,b)=>a+b,0);
  for(let i=0;i<lengths.length;i++) {
    if(remaining<=lengths[i]) return mix(points[i],points[i+1],remaining/lengths[i]);
    remaining-=lengths[i];
  }
  return points.at(-1);
}

export function scoutMoment(time) {
  const seconds=Math.max(0,Number.isFinite(time)?time:0)*scoutSpeed/1000, cycle=Math.floor(seconds/90), phase=seconds%90;
  const [tx,ty]=chaseTrees[cycle%chaseTrees.length], tree={x:tx,y:ty};
  const watch={x:tx-23,y:ty+3};
  const turns=cycle%2 ? [[1320,369],[1380,410],[1270,400],[1310,342],[1420,375]] : [[1410,384],[1305,412],[1240,384],[1340,350],[1285,400]];
  const route=[porch,...turns.map(([x,y])=>({x,y})),watch];
  const positionAt=p=>p<8||p>=66?door:p<11?mix(door,porch,(p-8)/3):p<41?along(route,(p-11)/30):p<53?watch:p<63?mix(watch,porch,(p-53)/10):mix(porch,door,(p-63)/3);
  const position=positionAt(phase), next=positionAt(Math.min(65.999,phase+.03));
  const indoors=phase<8||phase>=66, watching=phase>=41&&phase<53;
  let squirrel=null;
  if(phase>=11&&phase<62) {
    const ahead=along(route,Math.min(1,(phase-11+2)/30));
    squirrel=phase<39?{...ahead,x:ahead.x+23,y:ahead.y-3}:{x:tree.x,y:tree.y-Math.min(68,(phase-39)*28)};
    const following=along(route,Math.min(1,(phase-11+2.03)/30));
    squirrel.climbing=phase>=39;squirrel.direction=following.x>=ahead.x?1:-1;
  }
  return {...position,direction:watching?1:next.x>=position.x?1:-1,walking:!indoors&&!watching,indoors,squirrel,
    vertical:!indoors&&(phase<11||phase>=63),entering:phase>=63,watching,
    jump:watching?Math.max(0,Math.sin((phase-41)*Math.PI*1.1))*9:0};
}

// Only some trips startle the elk. They return after Scout settles at the tree.
export function elkMoment(time) {
  const phase=time*scoutSpeed/1000%90, cycle=Math.floor(time*scoutSpeed/90000);
  if(cycle%3!==1||phase<9||phase>=62) return {offset:0,running:false};
  const offset=phase<16?(phase-9)/7*160:phase<51?160:(62-phase)/11*160;
  return {offset,running:phase<16||phase>=51};
}

// Scout is drawn on the same native grid as the people, so Scout looks the same in town and
// at home. Out of the door toward the camera, back in facing away, side on through the chase,
// and head up at the tree with a bark now and then.
export function drawScout(ctx, scout, time, sleeping = false) {
  const x = Math.round(scout.x), y = Math.round(scout.y - (scout.jump || 0)), f = scout.direction || 1, k = Math.floor(time / 110) % 4;
  if (sleeping) { scoutSleeping(ctx, x, y, f); return; }
  if (scout.vertical) { (scout.entering ? scoutBack : scoutFront)(ctx, x, y, scout.walking === false ? 0 : k); return; }
  if (scout.watching) {
    scoutWatch(ctx, x, y, f, k);
    if (Math.floor(time / 650) % 4 === 0) { box(ctx, x + f * 20, y - 30, 4, 2, '#dcd7b6'); box(ctx, x + f * 22, y - 35, 2, 2, '#dcd7b6'); }
    return;
  }
  scoutWalking(ctx, x, y, f, scout.walking ? k : 0);
}
function drawSquirrel(ctx, squirrel, time) {
  ctx.save(); ctx.translate(Math.round(squirrel.x),Math.round(squirrel.y));
  if (squirrel.climbing) ctx.rotate(-Math.PI/2);
  else ctx.scale(squirrel.direction,1);
  box(ctx,-7,-7,12,6,'#ac7950'); box(ctx,3,-10,7,7,'#b58b5c'); box(ctx,7,-8,2,2,'#2d3d34');
  box(ctx,3,-12,3,3,'#ac7950'); box(ctx,-5,-3,8,3,'#d4b081');
  polygon(ctx,[[-6,-5],[-13,-8],[-15,-18],[-11,-23],[-5,-22],[-3,-17],[-9,-17],[-8,-11],[-3,-9]],'#b58959');
  box(ctx,-5,-1,5,2,'#705c40'); ctx.restore();
}

export function scoutActors(ctx, room, time, reduced = false, layout = null) {
  const scout = scoutMoment(reduced ? 45000 : time);
  if (room !== 'town' || scout.indoors) return [];
  const actors = [{ y: scout.y, draw: () => drawScout(ctx,scout,reduced ? 0 : time * 1.6) }];
  if (scout.squirrel) actors.push({ y: scout.squirrel.y, draw: () => drawSquirrel(ctx,scout.squirrel,time) });
  return actors;
}
