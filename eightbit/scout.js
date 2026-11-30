import { woodlandTrees } from './woodland.js';
import { box } from './art.js';
import { scoutSleeping, scoutWalking, scoutFront, scoutBack, scoutWatch, scoutPawsUp } from './proof/dog.js';
import { squirrelSit, squirrelRun, squirrelClimbUp, squirrelClimbDown, squirrelPerch } from './proof/critters.js';
import { scoutWalk } from './scout-walks.js';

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
  // when Leah has her out on the leash, she's off with Leah instead of on the hill, and the
  // squirrel stays up its tree this time round
  const withLeah=!!scoutWalk(time)&&phase>=8&&phase<66;
  if(withLeah) return {...door,direction:1,walking:false,indoors:false,withLeah:true,squirrel:null,vertical:false,entering:false,watching:false,pose:null,jump:0};
  const indoors=phase<8||phase>=66, watching=phase>=41&&phase<53;
  // The squirrel's day: eating on the ground until Scout bursts out, a run just ahead of her,
  // up the trunk, perched and scolding while she stands at the tree, down head first once she
  // heads home, a snack at the foot of the tree, then a dash back up into the branches.
  let squirrel=null;
  const start=along(route,2/30), trunk=h=>({x:tree.x-2,y:tree.y-h});
  if(phase>=8&&phase<62) {
    if(phase<11) squirrel={x:start.x+23,y:start.y-3,mode:phase<10.2?'eat':'alert',direction:-1};
    else if(phase<39) {
      const ahead=along(route,Math.min(1,(phase-11+2)/30)), following=along(route,Math.min(1,(phase-11+2.03)/30));
      squirrel={x:ahead.x+23,y:ahead.y-3,mode:'run',direction:following.x>=ahead.x?1:-1};
    }
    else if(phase<41.43) squirrel={...trunk((phase-39)*28),mode:'up'};
    else if(phase<55) squirrel={...trunk(68),mode:'perch',direction:-1};
    else if(phase<57.4) squirrel={...trunk(68-(phase-55)/2.4*68),mode:'down'};
    else if(phase<60) squirrel={x:tree.x+7,y:tree.y+1,mode:'eat',direction:-1};
    else squirrel={...trunk((phase-60)/2*110),mode:'up'};
    squirrel.climbing=['up','perch','down'].includes(squirrel.mode);
    squirrel.treeBase=tree.y;
  }
  // At the tree Scout goes up on her hind legs with her paws on the trunk, drops down to bark,
  // then goes back up. She steps in to reach the bark and back out to bark.
  let pose=null, x=position.x;
  if(watching) {
    const w=phase-41, reach=Math.max(0,Math.min(1,w/.6))-Math.max(0,Math.min(1,(w-4.5)/.4))+Math.max(0,Math.min(1,(w-7)/.4))-Math.max(0,Math.min(1,(w-11.4)/.5));
    pose=reach>.5?'paws':'bark'; x=position.x+7*reach;
  }
  return {...position,x,direction:watching?1:next.x>=position.x?1:-1,walking:!indoors&&!watching,indoors,squirrel,
    vertical:!indoors&&(phase<11||phase>=63),entering:phase>=63,watching,pose,jump:0};
}

// Only some trips startle the elk. They graze, look up now and then, and on those trips throw
// their heads up when Scout bursts out, gallop off, and later walk back to the same grass.
export function elkMoment(time) {
  const phase=time*scoutSpeed/1000%90, cycle=Math.floor(time*scoutSpeed/90000);
  const look=Math.sin(time/5200)>.82 ? 'alert' : 'graze';
  if(cycle%3!==1||phase<9||phase>=62||scoutWalk(time)) return {offset:0,running:false,mode:look,facing:1};
  if(phase<10) return {offset:0,running:false,mode:'alert',facing:1};
  // far enough that both are fully behind the building, never left half showing at its edge
  if(phase<16) return {offset:(phase-10)/6*200,running:true,mode:'run',facing:-1};
  if(phase<51) return {offset:200,running:false,mode:look,facing:-1};
  return {offset:(62-phase)/11*200,running:false,mode:'walk',facing:1};
}
export function drawScout(ctx, scout, time, sleeping = false) {
  const x = Math.round(scout.x), y = Math.round(scout.y - (scout.jump || 0)), f = scout.direction || 1, k = Math.floor(time / 110) % 4;
  if (sleeping) { scoutSleeping(ctx, x, y, f); return; }
  if (scout.vertical) { (scout.entering ? scoutBack : scoutFront)(ctx, x, y, scout.walking === false ? 0 : k); return; }
  if (scout.watching) {
    if (scout.pose === 'paws') { scoutPawsUp(ctx, x, y, f, k); return; }
    const bark = Math.floor(time / 330) % 2;
    scoutWatch(ctx, x, y, f, bark ? 1 : 0);
    if (bark) { box(ctx, x + f * 21, y - 31, 3, 1, '#f3ecd8'); box(ctx, x + f * 23, y - 34, 2, 1, '#f3ecd8'); box(ctx, x + f * 20, y - 34, 1, 2, '#f3ecd8'); }
    return;
  }
  scoutWalking(ctx, x, y, f, scout.walking ? k : 0);
}
function drawSquirrel(ctx, squirrel, time) {
  const x = Math.round(squirrel.x), y = Math.round(squirrel.y), k = Math.floor(time / 90) % 4, f = squirrel.direction || -1;
  if (squirrel.mode === 'run') squirrelRun(ctx, x, y, f, k);
  else if (squirrel.mode === 'up') squirrelClimbUp(ctx, x, y, Math.floor(time / 70));
  else if (squirrel.mode === 'down') squirrelClimbDown(ctx, x, y, Math.floor(time / 110));
  else if (squirrel.mode === 'perch') squirrelPerch(ctx, x, y, f, Math.floor(time / 160));
  else squirrelSit(ctx, x, y, f, Math.floor(time / 260), squirrel.mode === 'alert');
}
export function scoutActors(ctx, room, time, reduced = false, layout = null) {
  const scout = scoutMoment(reduced ? 45000 : time);
  if (room !== 'town' || scout.indoors || scout.withLeah) return [];
  const actors = [{ y: scout.y, draw: () => drawScout(ctx,scout,reduced ? 0 : time * 1.6) }];
  // on the trunk the squirrel is on the near side of its tree, so it sorts just in front of it
  if (scout.squirrel) actors.push({ y: scout.squirrel.climbing ? scout.squirrel.treeBase + 1 : scout.squirrel.y, draw: () => drawSquirrel(ctx,scout.squirrel,time) });
  return actors;
}
