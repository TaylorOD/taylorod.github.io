import {bodyReference,playerReference,bodyZoom,seatDrop,sceneProfiles,sceneBodyScale} from './scale-rules.js';
export const characterSizes=Object.fromEntries(Object.entries(sceneProfiles).map(([room,profile])=>[room,profile.scale*bodyZoom]));
export const characterScale=sceneBodyScale;
export const companionScale=(room,y)=>.75*characterScale(room,y)/characterSizes.town;
export const companionSpacing=(room,y)=>Math.max(28,32*companionScale(room,y));
export const facings=['down','left','right','up'];
export const humanActions=['idle','walk','carry','talk','sit','cabinet','pinball','poker','bar','read','type','wave','pet'];
export const playerLook={skin:'#d5aa86',hair:'#684c3b',shirt:'#82b5d9',pants:'#253039',shoes:'#ef553e',width:21,bald:true,beard:true,hoodie:true,proportions:playerReference};
export const frameIndex=(time,walking=false)=>Math.floor(Math.max(0,time)/(walking?65:300))%(walking?8:4);
export const gaitStep=proportions=>proportions.legUnits*3/16;
export const gaitFrame=(distance,proportions=playerReference)=>Math.floor(Math.max(0,distance)/gaitStep(proportions))%8;
const strideX=[8,4,0,-4,-8,-4,0,4],strideLift=[0,0,0,0,0,3,5,3];

export function humanPose(direction='down',action='idle',frame=0,look=playerLook,proportions=look.proportions||bodyReference) {
  if(!facings.includes(direction)||!humanActions.includes(action)) throw new Error('Unknown character pose');
  const side=direction==='left'||direction==='right',face=direction==='left'?-1:1;
  const strideScale=gaitStep(proportions)/4;
  const seated=['sit','poker','type','cabinet','pet'].includes(action),stride=action==='walk'?strideX[frame%8]*strideScale:0;
  const width=side?Math.round((look.width||21)*.65):look.width||21;
  const hip=action==='pet'?-8:seated?-seatDrop:-proportions.legUnits;
  const torso=proportions.torsoUnits*(action==='pet'?.6:['type','sit','poker'].includes(action)?.76:action==='cabinet'?.85:1);
  const shoulder=hip-Math.round(torso),top=shoulder-proportions.headUnits;
  const swing=stride*.55,armDrop=Math.sqrt(12*12-swing*swing);
  const hands=side?[[face*(-2-swing),shoulder+3+armDrop],[face*(3+swing),shoulder+3+armDrop]]:[[-width/2-1,shoulder+15+stride*.2],[width/2+1,shoulder+15-stride*.2]];
  if(['cabinet','pinball','read','type','poker','bar','pet'].includes(action)) {
    hands[0]=[side?face*16:-7,shoulder+8];hands[1]=[side?face*18:8,shoulder+8];
  }
  if(action==='carry') {hands[0]=[side?face*17:-7,-16];hands[1]=[side?face*22:8,-16];}
  if(action==='wave'||action==='talk'){hands[1]=[side?face*13:width/2+7,shoulder-(frame%2)*2];}
  if(look.cane&&['idle','walk','talk'].includes(action))hands[1]=[side?face*9:width/2+4,-16];
  const feet=[[side?-1:-6,0],[side?1:6,0]];
  if(action==='cabinet')for(let i=0;i<2;i++)feet[i]=[side?face*(i?7:4):(i?6:-6),-2];
  if(action==='walk')for(let i=0;i<2;i++){const phase=(frame+i*4)%8;feet[i]=[side?face*strideX[phase]*strideScale:feet[i][0],(-strideLift[phase]+(side?0:strideX[phase]*.35))*strideScale];}
  return {direction,action,side,face,seated,stride,width,top,shoulder,hip,hands,feet,seat:[0,hip]};
}

function pixelLine(rect,from,to,color,width=3){
  let x=Math.round(from[0]),y=Math.round(from[1]);const tx=Math.round(to[0]),ty=Math.round(to[1]);
  const dx=Math.abs(tx-x),sx=x<tx?1:-1,dy=-Math.abs(ty-y),sy=y<ty?1:-1;let err=dx+dy;
  for(;;){rect(x-1,y-1,width,width,color);if(x===tx&&y===ty)break;const e=2*err;if(e>=dy){err+=dy;x+=sx;}if(e<=dx){err+=dx;y+=sy;}}
}

// Bend toward the outside of a vertical reach, or below a horizontal reach.
// Keeping the bend near the midpoint avoids a long forearm and a folded wrist.
export function reachElbow(start,hand,outward=1){
  const dx=hand[0]-start[0],dy=hand[1]-start[1],distance=Math.hypot(dx,dy);
  if(distance<.01)return [...start];
  let nx=-dy/distance,ny=dx/distance;
  if(Math.abs(dy)>Math.abs(dx)?nx*outward<0:ny<0){nx=-nx;ny=-ny;}
  const bend=Math.min(3,distance*.25);
  return [(start[0]+hand[0])/2+nx*bend,(start[1]+hand[1])/2+ny*bend];
}

export function drawHuman(ctx,{x,y,look=playerLook,direction='down',action='idle',scale=1,time=0,contacts=null,carrying=false,gaitDistance=null,proportions=look.proportions||bodyReference,poseBlend=1}) {
  const pose=humanPose(direction,action,action==='walk'&&gaitDistance!==null?gaitFrame(gaitDistance,proportions):frameIndex(time,action==='walk'),look,proportions);
  const blend=Math.max(0,Math.min(1,poseBlend)),standing=humanPose(direction,'idle',0,look,proportions);
  for(const key of ['top','shoulder','hip'])pose[key]=standing[key]+(pose[key]-standing[key])*blend;
  const {side,face,seated,width,top,shoulder,hip}=pose;
  const skin=look.skin,pants=look.pants||'#324354',shoes=look.shoes||'#1f2632',shirt=look.shirt;
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(scale,scale);
  const rect=(a,b,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(Math.round(a),Math.round(b),Math.round(w),Math.round(h));};
  // One continuous knee and ankle model handles standing, sitting and transitions.
  for(let i=0;i<2;i++){
    const standingFoot=action==='cabinet'?standing.feet[i]:pose.feet[i],seatX=side?face*(i?8:5):action==='cabinet'?pose.feet[i][0]:standingFoot[0];
    const foot=[standingFoot[0]+(seatX-standingFoot[0])*(seated?blend:0),standingFoot[1]+(pose.feet[i][1]-standingFoot[1])*blend];
    const hipPoint=[side?0:(i?6:-6),hip];
    const walkKnee=[(hipPoint[0]+foot[0])*.5,(hip+foot[1])*.5];
    const seatedKnee=[action==='cabinet'&&!side?(i?7:-7):seatX,hip+1];
    const knee=walkKnee.map((v,n)=>v+(seatedKnee[n]-v)*(seated?blend:0));
    const ankle=[foot[0],foot[1]-2],leg=look.shorts?skin:pants;
    pixelLine(rect,hipPoint,knee,leg,5);pixelLine(rect,knee,ankle,leg,5);
    if(look.shorts)pixelLine(rect,hipPoint,[hipPoint[0]+(knee[0]-hipPoint[0])*.55,hip+(knee[1]-hip)*.55],pants,6);
    rect(foot[0]-(side&&face<0?4:2),foot[1]-2,6,3,shoes);
  }
  function drawArms(layer='front'){
    const hands=contacts?contacts.map(([hx,hy])=>[(hx-x)/scale,(hy-y)/scale]):carrying?humanPose(direction,'carry',0,look).hands:pose.hands;
    for(let i=0;i<2;i++){
      if(side&&(layer==='back'?i!==0:i!==1))continue;
      const start=[side?face*(i?3:-2):(i?-1:1)*(-width/2),shoulder+3];
      const target=hands[i]||hands[0],idle=standing.hands[i];
      const hand=target.map((v,n)=>idle[n]+(v-idle[n])*blend);
      const freeArm=!contacts&&!carrying&&['idle','walk'].includes(action);
      const elbow=freeArm?[start[0]+(hand[0]-start[0])*.5, start[1]+(hand[1]-start[1])*.55]:reachElbow(start,hand,side?face:i?1:-1);
      pixelLine(rect,start,elbow,shirt,4);pixelLine(rect,elbow,hand,skin,3);rect(hand[0]-2,hand[1]-1,4,3,skin);
    }
  }
  if(direction==='up')drawArms();
  else if(side)drawArms('back');
  rect(-width/2,shoulder,width,hip-shoulder+(action==='cabinet'?2*(1-blend):2),shirt);
  rect(width/2-3,shoulder+3,3,hip-shoulder-1,look.shade||'#496475');
  if(look.hoodie){
    rect(-width/2+1,shoulder+2,6,4,'#b7d8e9');rect(0,shoulder+8,side?5:9,5,'#a4cfe6');
    if(direction==='up'){rect(-7,shoulder,14,5,'#b7d8e9');rect(-5,shoulder+4,10,2,'#669ec9');}
    if(direction==='down'){rect(-4,shoulder+5,8,4,'#f8e7bd');rect(3,shoulder+4,3,4,'#f8e7bd');rect(-4,shoulder+9,2,2,'#f8e7bd');rect(2,shoulder+9,2,2,'#f8e7bd');}
  }
  if(direction!=='up')drawArms();
  rect(-3,top+15,6,5,skin);
  rect(side?-6:-8,top+3,side?13:17,14,skin);rect(side?-3:-5,top,side?9:11,4,skin);
  rect(side?-3:-5,top+3,7,2,'#e5bd9a');
  if(!look.bald){
    rect(side?-7:-9,top,side?14:19,5,look.hair);
    if(direction==='up')rect(-8,top+3,17,14,look.hair);
    else if(side)rect(face>0?-7:1,top+3,7,10,look.hair);
    if(look.curls)for(let i=0;i<4;i++)rect(-10+i*5,top-2+i%2*2,6,6,look.hair);
    if(look.long){if(side)rect(face>0?-8:4,top+3,5,20,look.hair);else{rect(-9,top+3,4,20,look.hair);rect(7,top+3,4,20,look.hair);if(direction==='up')rect(-8,top+10,17,13,look.hair);}}
  }
  if(direction!=='up'){
    if(look.beard){rect(side?(face>0?0:-7):-7,top+12,side?8:15,7,look.hair);rect(side?(face>0?1:-6):-4,top+17,side?6:9,3,look.hair);}
    rect(side?(face>0?4:-5):-4,top+9,2,2,'#17292f');if(!side)rect(4,top+9,2,2,'#17292f');
    if(side)rect(face>0?7:-9,top+11,3,3,skin);
  }
  if(look.hat){rect(-10,top-2,20,6,'#daa34d');rect(side?(face>0?-9:-14):-13,top+3,side?24:27,3,'#daa34d');}
  if(look.cane&&!contacts&&!carrying&&['idle','walk','talk'].includes(action)){const hx=side?face*9:width/2+4;rect(hx,-16,2,18,'#b99c74');rect(hx-3,-17,5,2,'#b99c74');}
  if(carrying||action==='carry'){
    const px=side?(face>0?8:-26):-11,py=-23;
    if(direction!=='up'){rect(px,py,23,9,'#80664a');rect(px+1,py+1,21,6,'#e2bd85');rect(px+3,py+3,17,1,'#b77a54');}
    else {rect(-12,py,4,7,'#e2bd85');rect(9,py,4,7,'#e2bd85');}
  }
  ctx.restore();return pose;
}
