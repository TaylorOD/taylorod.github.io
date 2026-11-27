import test from 'node:test';
import assert from 'node:assert/strict';
import {bodyReference,projectHeight,dimensionReport} from '../scale-rules.js';
import {humanPose,facings,characterScale} from '../character-art.js';
import {campusScale} from '../campus-life.js';
import {landmarks} from '../scale-landmarks.js';

test('the original compact body stays fixed in every standing facing',()=>{
  assert.deepEqual([bodyReference.heightUnits,bodyReference.headUnits,bodyReference.torsoUnits,bodyReference.legUnits],[46,17,13,16]);
  for(const direction of facings){
    const pose=humanPose(direction,'idle');
    assert.equal(pose.top,-46);assert.equal(pose.shoulder,-29);assert.equal(pose.hip,-16);
    assert.deepEqual(pose.feet.map(p=>p[1]),[0,0]);
  }
});

test('physical height projection agrees with rendered adults through room and campus depth',()=>{
  for(const room of ['town','arcade','cabin','rooftop'])for(const y of [303,430,488,576]){
    const scale=characterScale(room,y)*(room==='town'?campusScale(420,y):1);
    const head=y+humanPose('down','idle').top*scale;
    assert.ok(Math.abs(projectHeight(room,[420,y],bodyReference.heightCm).y-head)<1e-8);
  }
});

test('every scene reference fits while uncertain anchors remain provisional',()=>{
  for(const item of landmarks){assert.notEqual(dimensionReport(item).status,'mismatch',item.id);assert.notEqual(dimensionReport(item).status,'unmeasured',item.id);}
  assert.equal(dimensionReport({...landmarks[0],confidence:'unknown'}).status,'unmeasured');
  assert.equal(dimensionReport(landmarks.find(item=>item.id==='keyboard')).status,'provisional');
  assert.equal(dimensionReport(landmarks.find(item=>item.id==='desk')).status,'within range');
});

test('the house path changes scale continuously and meets its door reference',()=>{
  const near=projectHeight('town',[1460,558],175),far=projectHeight('town',[1416,251],175);
  assert.ok(Math.abs(558-near.y-42)<1e-8);
  assert.ok(Math.abs(251-far.y-33.6)<1e-8);
  for(let y=252;y<558;y++)assert.ok(Math.abs(campusScale(1416,y)-campusScale(1416,y-1))<.001);
});
