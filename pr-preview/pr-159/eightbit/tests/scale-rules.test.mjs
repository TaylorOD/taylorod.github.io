import test from 'node:test';
import assert from 'node:assert/strict';
import {bodyReference,playerReference,projectHeight,dimensionReport} from '../scale-rules.js';
import {humanPose,facings,characterScale} from '../character-art.js';
import {campusScale} from '../campus-life.js';
import {landmarks} from '../scale-landmarks.js';

test('Taylor has shorter legs and a longer torso at the same standing height',()=>{
  assert.deepEqual([bodyReference.heightUnits,bodyReference.headUnits,bodyReference.torsoUnits,bodyReference.legUnits],[46,17,13,16]);
  assert.deepEqual([playerReference.heightUnits,playerReference.headUnits,playerReference.torsoUnits,playerReference.legUnits],[46,17,17,12]);
  for(const direction of facings){
    const pose=humanPose(direction,'idle');
    assert.equal(pose.top,-46);assert.equal(pose.shoulder,-29);assert.equal(pose.hip,-12);
    assert.deepEqual(pose.feet.map(p=>p[1]),[0,0]);
    assert.equal(humanPose(direction,'idle',0,{}).hip,-16,'neighbor bodies are unchanged');
  }
});

test('physical height projection agrees with rendered adults through room and campus depth',()=>{
  for(const room of ['town','arcade','cabin','rooftop'])for(const y of [303,430,488,576]){
    const scale=characterScale(room,y)*(room==='town'?campusScale(420,y):1);
    const head=y+humanPose('down','idle').top*scale;
    assert.ok(Math.abs(projectHeight(room,[420,y],bodyReference.heightCm).y-head)<1e-8);
  }
});

test('the ledger exposes painted furniture mismatches at the smaller indoor scale',()=>{
  for(const item of landmarks){
    const report=dimensionReport(item);
    assert.notEqual(report.status,'unmeasured',item.id);
    if(['arcade','cabin'].includes(item.room))assert.equal(report.status,'mismatch',item.id);
    else assert.notEqual(report.status,'mismatch',item.id);
  }
  assert.equal(dimensionReport({...landmarks[0],confidence:'unknown'}).status,'unmeasured');
  assert.equal(dimensionReport(landmarks.find(item=>item.id==='bench-seat')).status,'provisional');
});

test('interior adults retain compact proportions without the previous enlargement',()=>{
  const town=46*characterScale('town'),rear=46*characterScale('arcade',260),front=46*characterScale('arcade',488),house=46*characterScale('cabin');
  assert.equal(town,42);
  assert.ok(rear/town<=2&&front/town<=2.3&&house/town<=2.5);
  assert.ok(front>rear,'the front of the arcade still has depth');
});

test('the house path changes scale continuously and meets its door reference',()=>{
  const near=projectHeight('town',[1460,558],175),far=projectHeight('town',[1416,251],175);
  assert.ok(Math.abs(558-near.y-42)<1e-8);
  assert.ok(Math.abs(251-far.y-33.6)<1e-8);
  for(let y=252;y<558;y++)assert.ok(Math.abs(campusScale(1416,y)-campusScale(1416,y-1))<.001);
});
