import {characterSizes} from '../character-art.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { humanPose,humanActions,facings,playerLook,frameIndex,drawHuman,gaitFrame,gaitStep,companionScale,characterScale,reachElbow } from '../character-art.js';
import {bodyReference,playerReference} from '../scale-rules.js';
import { applyPalette,pixelGrid } from '../pixel-renderer.js';

test('every human action has four explicit facings and stable idle ground anchors',()=>{
  for(const action of humanActions)for(const direction of facings)for(let frame=0;frame<8;frame++){
    const pose=humanPose(direction,action,frame);
    assert.equal(pose.direction,direction);assert.equal(pose.action,action);
    assert.ok(pose.hands.flat().every(Number.isFinite));
    if(!['walk','cabinet'].includes(action))assert.deepEqual(pose.feet.map(p=>p[1]),[0,0]);
  }
  assert.throws(()=>humanPose('diagonal','idle'));
  assert.throws(()=>humanPose('up','missing'));
});

test('cabinet players bend their knees and lift their feet onto the stool rest',()=>{
  for(const direction of facings){
    const pose=humanPose(direction,'cabinet');
    assert.ok(pose.seated);
    assert.deepEqual(pose.feet.map(p=>p[1]),[-2,-2]);
    assert.deepEqual(pose.feet.map(p=>Math.abs(p[0])),pose.side?[4,7]:[6,6]);
    assert.ok(pose.feet[0][1]>pose.hip+4,'ankles stay below the bent knees');
  }
});

test('side bodies are narrower, sitting bends the body and walking uses discrete frames',()=>{
  assert.ok(humanPose('left').width<humanPose('down').width);
  assert.equal(humanPose('left','sit').seated,true);
  assert.ok(humanPose('left','sit').top>humanPose('left','idle').top);
  assert.equal(frameIndex(64,true),0);assert.equal(frameIndex(65,true),1);
  assert.equal(frameIndex(520,true),0);
});

test('contact hands stay on their prop through all action frames',()=>{
  const hands=[[91,64],[109,64]];
  for(let time=0;time<1200;time+=100){
    const rectangles=[];
    const ctx={save(){},restore(){},translate(){},scale(){},fillRect(...r){rectangles.push([...r,this.fillStyle]);}};
    drawHuman(ctx,{x:100,y:100,look:playerLook,direction:'up',action:'cabinet',contacts:hands,time,scale:1});
    for(const [hx,hy] of hands)assert.ok(rectangles.some(([x,y,w,h,color])=>color===playerLook.skin&&x<=hx-100&&x+w>hx-100&&y<=hy-100&&y+h>hy-100));
  }
});

test('source colors and pixel detail survive the renderer unchanged',()=>{
  assert.equal(pixelGrid,1);
  const data=new Uint8ClampedArray(4096*4);
  for(let i=0;i<data.length;i++)data[i]=(i*71+19)%256;
  const source=data.slice();applyPalette(data);assert.deepEqual(data,source);
});

test('walking shoes touch a leg in every direction and frame',()=>{
  for(const direction of facings)for(const time of [0,65,130,195,260,325,390,455]){
    const rectangles=[];
    const ctx={save(){},restore(){},translate(){},scale(){},fillRect(x,y,w,h){rectangles.push({x,y,w,h,color:this.fillStyle});}};
    drawHuman(ctx,{x:0,y:0,direction,action:'walk',time});
    for(const shoe of rectangles.filter(r=>r.color===playerLook.shoes)){
      assert.ok(rectangles.some(leg=>leg.color===playerLook.pants&&leg.y<shoe.y&&leg.y+leg.h>=shoe.y&&leg.x<shoe.x+shoe.w&&leg.x+leg.w>shoe.x),`${direction} at ${time}`);
    }
  }
});

test('the planted side foot cancels forward travel during its stance',()=>{
  for(const proportions of [bodyReference,playerReference])for(const direction of ['left','right']){
    const sign=direction==='left'?-1:1;
    const step=gaitStep(proportions);
    for(let frame=0;frame<5;frame++){
      const pose=humanPose(direction,'walk',gaitFrame(frame*step,proportions),playerLook,proportions);
      assert.equal(frame*step*sign+pose.feet[0][0],step*2*sign);
      assert.equal(pose.feet[0][1],0);
    }
  }
  assert.equal(gaitFrame(gaitStep(playerReference)*8),0);
});

test('walking arms stay attached and keep their length through the side swing',()=>{
  for(const direction of ['left','right'])for(let frame=0;frame<8;frame++){
    const pose=humanPose(direction,'walk',frame);
    for(const [i,hand] of pose.hands.entries()){
      const shoulder=[pose.face*(i?3:-2),pose.shoulder+3];
      assert.ok(Math.abs(Math.hypot(hand[0]-shoulder[0],hand[1]-shoulder[1])-12)<.001);
      assert.ok(hand[1]>pose.shoulder+13,'walking hands stay below the chest');
    }
  }
  for(const direction of ['up','down'])for(let frame=0;frame<8;frame++){
    const pose=humanPose(direction,'walk',frame);
    assert.ok(pose.hands.every(hand=>hand[1]>=pose.shoulder+13&&hand[1]<=pose.shoulder+17));
  }
});

test('companions keep their size relative to adults in every room',()=>{
  for(const room of ['town','arcade','cabin','rooftop'])for(const y of [260,380,480]){
    assert.ok(Math.abs(companionScale(room,y)/characterScale(room,y)-.75/characterSizes.town)<.00001);
  }
});

test('reaching elbows keep both arm segments balanced without a folded wrist',()=>{
  for(const hand of [[0,12],[12,0],[-12,0],[4,-12],[-4,-12],[15,10]]){
    const elbow=reachElbow([0,0],hand,Math.sign(hand[0])||1);
    const upper=Math.hypot(...elbow),forearm=Math.hypot(hand[0]-elbow[0],hand[1]-elbow[1]);
    assert.ok(Math.abs(upper-forearm)<1e-10);
    assert.ok(upper<11);
  }
});

test('the cane hand stays on the handle through every walking frame',()=>{
  const look={...playerLook,cane:true,width:20,proportions:bodyReference};
  for(const direction of facings)for(let frame=0;frame<8;frame++){
    const pose=humanPose(direction,'walk',frame,look);
    assert.deepEqual(pose.hands[1],[pose.side?pose.face*9:pose.width/2+4,-16]);
  }
});
