import {rooms, classes, races, enemies} from './cards.mjs';

// All measurements are percentages of the complete, trimmed card image.
const box = (term,x,y,w,h) => ({term,x,y,w,h});
const roomTerm = icon => icon === 'Random' ? 'Encounter' : icon;
const slug = name => name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');
const tables = {room:rooms,result:rooms,hero:races,class:classes,foe:enemies};
function mapZones(name,room) {
  // A single engraving was laid out on 26%-wide centers across each map.
  const count=room.icons.length;
  const left=50-13*count-(name==='Clearing'?.65:0);
  return room.icons.map((icon,i)=>box(roomTerm(icon),left+i*26+.25,72.6,25.5,18));
}
function resultZones(name,room) {
  // Clearing's result face uses a slightly wider, left-shifted print layout.
  const clearing=name==='Clearing';
  const x=clearing?6:10;
  const rows=clearing?[7.2,30.1,52.6,74.9]:[7.2,29.6,51.6,73.4];
  const trap=room.amount===0?'Trap':room.stat==='hp'?'Health':'Energy';
  const values=[room.enemy,trap,room.random,room.loot];
  return ['Enemy','Trap','Encounter','Loot'].flatMap((row,i)=>{
    const y=rows[i];
    return [
      {...box(row,x,y,25.5,18.7),row,part:'symbol'},
      {...box(values[i],x+26,y,94-x-26,18.7),row,part:'value'}
    ];
  });
}
function classZones(cardClass) {
  return [
    ...[1,2,3].map((cost,i)=>({
      ...box('Attack',9+i*27,24,27,16),cost,bonus:cardClass.attack[cost]
    })),
    box('Health',22,40.5,28,10.5),box('Energy',50,40.5,25,10.5)
  ];
}
function foeZones(name,foe) {
  const tall=name==='Watcher'||name==='Mimic';
  const zones=['Health','Attack','Defense','Favor'].map((term,i)=>
    box(term,tall?67:63,(tall?15:18)+(tall?12.4:11.2)*i,tall?27:23,tall?12.3:10.8)
  );
  if(foe.undead)zones.push(box('Undead',73,79.5,14.5,10.5));
  return zones;
}
function trackerZones(name) {
  switch(slug(name)){
    case 'health':return [box('Health',9,6,83,75)];
    case 'favor':return [box('Favor',9,6,83,75)];
    case 'energy-food':return [box('Energy',9,4,51,91),box('Food',64,4,29,79)];
    case 'level-enemy':return [box('Level',6,3,88,40),box('Enemy health',8,44,84,52)];
    default:return [];
  }
}
export function printedZones(type,name) {
  if(typeof name!=='string')return [];
  if(type==='tracker')return trackerZones(name);
  const table=tables[type];
  if(!table)return [];
  const canonical=Object.keys(table).find(key=>slug(key)===slug(name));
  if(!canonical)return [];
  const data=table[canonical];
  switch(type){
    case 'room':return mapZones(canonical,data);
    case 'result':return resultZones(canonical,data);
    case 'hero':return ['Health','Energy','Food'].map((term,i)=>box(term,13+i*24,50.5,23.5,16.5));
    case 'class':return classZones(data);
    case 'foe':return foeZones(canonical,data);
  }
}
