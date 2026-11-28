// Total stature is a scene reference, not a claim about Taylor's real height.
export const bodyReference=Object.freeze({heightCm:175,heightUnits:46,headUnits:17,torsoUnits:13,legUnits:16,maxReachUnits:18.4});
export const playerReference=Object.freeze({...bodyReference,torsoUnits:17,legUnits:12});
// Scale the complete original silhouette. Never lengthen individual body parts.
export const bodyZoom=60/bodyReference.heightUnits;
export const seatDrop=16/bodyZoom;
export const sceneProfiles=Object.freeze({
  town:{scale:.7,projection:'Street level uses one scale. Campus and house paths recede continuously toward their doors.'},
  arcade:{scale:1.4,back:{y:260,scale:1.4},front:{y:488,scale:1.6},projection:'Adults are 84 pixels at the rear and 96 at the front. The closer room view uses twice the street scale, with a small depth increase.'},
  cabin:{scale:1.75,projection:'Adults are 105 pixels tall. The whole compact body scales together in this closer room view.'},
  rooftop:{scale:1.25,projection:'One roof scale. Distant buildings are scenery, not the roof floor plane.'},
});
export const woodlandDepth=.55;
export const clamp=value=>Math.max(0,Math.min(1,value));
export function depthFactor(room,x,y){
  if(room!=='town')return 1;
  if(x>=340&&x<=480&&y<566)return .28+.72*clamp((y-303)/263);
  if(x>=1340&&y<558)return .8+.2*clamp((y-251)/307);
  return 1;
}
export function sceneBodyScale(room,y=0){
  const p=sceneProfiles[room];
  if(!p)throw new Error(`Unknown scene: ${room}`);
  return bodyZoom*(p.back?p.back.scale+(p.front.scale-p.back.scale)*clamp((y-p.back.y)/(p.front.y-p.back.y)):p.scale);
}
export function pixelsPerCm(room,x,y){return bodyReference.heightUnits/bodyReference.heightCm*sceneBodyScale(room,y)*depthFactor(room,x,y);}
export function projectHeight(room,ground,heightCm){return {x:ground[0],y:ground[1]-heightCm*pixelsPerCm(room,...ground)};}
export function dimensionReport(item){
  const expected=projectHeight(item.room,item.ground,item.heightCm),observed=item.ground[1]-item.top[1];
  const inferredCm=observed/pixelsPerCm(item.room,...item.ground),error=(inferredCm-item.heightCm)/item.heightCm;
  return {...item,expected,inferredCm,error,status:item.confidence==='unknown'?'unmeasured':Math.abs(error)>item.tolerance?'mismatch':item.confidence==='estimated'?'provisional':'within range'};
}
