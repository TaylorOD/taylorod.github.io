// Scene geometry stays in world pixels so the background and foreground masks agree.
export const roofRail = {left:48,right:718,top:356,floor:403,posts:[48,132,218,304,389,476,562,648,718]};
export const pokerTop = [[493,296],[509,281],[544,274],[595,271],[645,276],[677,288],[696,305],[693,319],[669,331],[626,340],[552,340],[516,330],[493,316]];
export const pokerSeats={player:{x:480,seatY:314,floorY:338},regular:{x:626,seatY:244,floorY:266}};
export const pokerLegs=[[510,329],[548,348],[641,348],[681,329]];
const polygon=(ctx,points,color)=>{ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();if(color){ctx.fillStyle=color;ctx.fill();}};
function copyShape(ctx,image,points,dy=0,dx=0){ctx.save();polygon(ctx,points.map(([x,y])=>[x+dx,y+dy]));ctx.clip();ctx.drawImage(image,dx,dy,768,512);ctx.restore();}

function pokerChair(ctx,{x,seatY,floorY},side=false){
  const rect=(dx,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x+dx,y,w,h);};
  for(const dx of [-17,14]){rect(dx,seatY,4,floorY-seatY,'#79522d');rect(dx,seatY,1,floorY-seatY,'#d7a14e');}
  if(side){
    polygon(ctx,[[x-20,seatY-4],[x-4,seatY-10],[x+20,seatY-2],[x+5,seatY+5]],'#d7a14e');
    polygon(ctx,[[x-15,seatY-4],[x-3,seatY-7],[x+14,seatY-2],[x+4,seatY+1]],'#31574b');
    rect(-23,seatY-36,5,40,'#b58238');rect(-22,seatY-35,2,37,'#e3c980');
    polygon(ctx,[[x-20,seatY-35],[x-10,seatY-31],[x-10,seatY-10],[x-20,seatY-14]],'#31574b');
    rect(-12,seatY-31,3,24,'#d7a14e');
  }else{
    rect(-21,seatY-39,42,40,'#b58238');rect(-18,seatY-36,36,30,'#31574b');rect(-15,seatY-33,30,2,'#729174');
    rect(-21,seatY-2,42,6,'#d7a14e');rect(-18,seatY-2,36,3,'#31574b');
  }
}

export function paintFixtures(ctx,id,image){
  if(id==='rooftop'){
    const {left,right,top,floor,posts}=roofRail;
    // Raise the front guard to the same physical height as the rear guard.
    for(const x of posts){ctx.fillStyle='#244b42';ctx.fillRect(x-2,top,5,floor-top);ctx.fillStyle='#729174';ctx.fillRect(x-2,top,1,floor-top);ctx.fillStyle='#a0a582';ctx.fillRect(x-3,top-2,7,3);}
    ctx.fillStyle='#244b42';ctx.fillRect(left,top,right-left,5);ctx.fillStyle='#729174';ctx.fillRect(left,top,right-left,1);
  }
  if(id==='arcade'){
    // Each deck, case and leg shares a floor anchor. The painted backglass is retained.
    for(const [dx,dy,color] of [[0,0,'#31574b'],[-30,48,'#433b67'],[-55,96,'#713d32']]){
      const pts=points=>points.map(([x,y])=>[x+dx,y+dy]);
      polygon(ctx,pts([[62,177],[104,215],[147,202],[147,231],[104,245],[62,207]]),color);
      polygon(ctx,pts([[104,215],[147,202],[147,231],[104,245]]),'#343b35');
      for(const [x,y,ground] of [[65,207,237],[104,241,270],[144,229,261]]){
        ctx.fillStyle='#34473c';ctx.fillRect(x+dx,y+dy,5,ground-y);ctx.fillStyle='#bfaa74';ctx.fillRect(x+dx,y+dy,2,ground-y-3);ctx.fillStyle='#e3c980';ctx.fillRect(x+dx-1,ground+dy-4,7,3);
      }
      polygon(ctx,pts([[62,177],[104,164],[147,202],[104,215]]),'#d7a14e');
      polygon(ctx,pts([[66,178],[103,168],[141,201],[104,211]]),'#283c3b');
      for(const [x,y] of [[97,180],[112,190],[99,198]]){
        ctx.fillStyle=color;ctx.fillRect(x+dx-5,y+dy-3,10,6);ctx.fillStyle='#e6b862';ctx.fillRect(x+dx-3,y+dy-2,6,4);ctx.fillStyle='#f8e7bd';ctx.fillRect(x+dx-2,y+dy-2,3,2);
      }
      polygon(ctx,pts([[71,180],[76,180],[99,206],[95,207]]),'#779d95');
      for(const [x,y] of [[110,204],[121,200]]){ctx.fillStyle='#efb56d';ctx.fillRect(x+dx,y+dy,9,2);}
      for(let i=0;i<4;i++){ctx.fillStyle='#a48b55';ctx.fillRect(110+dx+i*6,223+dy-i*2,3,6);}
      if(!dy)copyShape(ctx,image,[[61,167],[104,155],[106,204],[61,217]],-40);
      else if(dy===48)copyShape(ctx,image,[[29,198],[72,185],[76,237],[29,249]],-23,2);
      else copyShape(ctx,image,[[6,237],[49,220],[53,276],[6,288]],-12);
    }
    // Keep the painted felt, rim and lettering. Rebuild the exposed rug and legs
    // beneath it instead of stretching the seated people to a low tabletop.
    ctx.fillStyle='#713c37';ctx.fillRect(482,274,218,88);
    ctx.strokeStyle='#c39246';ctx.lineWidth=2;ctx.strokeRect(486,278,210,80);
    for(let x=489;x<695;x+=6)for(const y of [282,354]){ctx.fillStyle='#d7a44f';ctx.fillRect(x,y,3,2);}
    pokerChair(ctx,pokerSeats.regular);
    for(const [x,y] of pokerLegs){
      ctx.fillStyle='#4f392b';ctx.fillRect(x-4,y-48,8,48);ctx.fillStyle='#b58238';ctx.fillRect(x-3,y-47,3,46);ctx.fillStyle='#d5ac57';ctx.fillRect(x-4,y-4,9,3);
    }
    copyShape(ctx,image,pokerTop,-21);
    // The source table overlaps its old near chair. Replace that small section
    // of felt and rim so moving the chair cannot leave a second chair behind.
    ctx.save();ctx.beginPath();ctx.rect(490,250,46,78);ctx.clip();
    polygon(ctx,pokerTop.map(([x,y])=>[x,y-21]),'#bd8738');
    polygon(ctx,[[499,276],[513,264],[544,257],[595,254],[645,259],[679,273],[688,286],[676,300],[625,312],[553,312],[520,302],[500,290]],'#354b28');
    polygon(ctx,[[493,288],[516,304],[536,310],[536,316],[516,309],[493,295]],'#94602d');
    ctx.restore();
    // The seat and hip share one anchor. A pulled out chair faces the table.
    pokerChair(ctx,pokerSeats.player,true);
    // Preserve the spiral stair that crosses the far right of the table.
    copyShape(ctx,image,[[682,271],[700,271],[700,362],[663,362],[668,344],[685,327]]);
  }
}

export function fixtureSurface(image,id){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=512;
  const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(image,0,0,768,512);paintFixtures(ctx,id,image);
  return canvas;
}
