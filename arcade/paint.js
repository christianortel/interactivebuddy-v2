const canvas=$('#world'), c=canvas.getContext('2d',{alpha:false});
const sprites={};
for(const {id} of TOOLS){
  const image=new Image();
  image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(toolIcon(id).replace('<svg ','<svg width="192" height="192" '));
  sprites[id]=image;
}
function stamp(id,x,y,size,angle=0,flip=false){
  const im=sprites[id];
  if(!im.naturalWidth)return;
  c.save();c.translate(x,y);c.rotate(angle);if(flip)c.scale(-1,1);
  c.drawImage(im,-size/2,-size/2,size,size);c.restore();
}
function line(x,y,X,Y,color,w=2){
  c.strokeStyle=color;c.lineWidth=w;
  c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
}
function oval(x,y,rx,ry,color,stroke,w=1){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);
  if(color){c.fillStyle=color;c.fill();}
  if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke();}
}
function glow(x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
function star(x,y,r,fill,stroke='#172836',w=1.6){
  c.beginPath();
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5, z=i%2?r*.48:r;c.lineTo(x+Math.sin(a)*z,y-Math.cos(a)*z);
  }
  c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke();}
}
function caption(label,x,y,size,color){
  c.save();c.fillStyle=color;c.font=size+'px Lilita, sans-serif';c.lineJoin='round';c.textAlign='center';
  c.strokeStyle='#192635';c.lineWidth=size*.22;c.strokeText(label,x,y);c.fillText(label,x,y);c.restore();
}
function sayBubble(h){
  if(!speech||speech.end<time||time<stun||time<cold||time<heat||held)return;
  c.save();c.font='1000 18px Nunito, sans-serif';c.textAlign='center';c.textBaseline='middle';
  const w=Math.ceil(c.measureText(speech.label).width)+32;
  const dir=h.x<W*.65?1:-1;
  const x=clamp(h.x+dir*71,w/2+8,W-w/2-8),y=h.y-96+2*Math.sin(time*3);
  if(y<85){c.restore();return;}
  c.globalAlpha=clamp((speech.end-time)*6,0,1);
  c.translate(x,y);
  if(!save.reduced)c.rotate(-.04*dir);
  c.fillStyle='#ffffff';c.strokeStyle='#192635';c.lineWidth=3;
  c.beginPath();c.roundRect(-w/2,-22,w,44,18);c.fill();c.stroke();
  const tail=clamp(h.x-x,-w/2+27,w/2-27);
  c.beginPath();c.moveTo(tail-10,21);c.lineTo(tail-dir*12,35);c.lineTo(tail+10,21);c.stroke();c.fill();
  c.fillStyle='#192635';c.fillText(speech.label,0,1);c.restore();
}
function fixtures(){
  const b=parts.body;
  if(pad){
    const amount=time-pad.hit,stretch=amount<.44?Math.sin(amount*24)*Math.exp(-amount*6)*20:0;
    stamp('spring',pad.x,FLOOR-34-stretch,82);
    line(pad.x-48,FLOOR-5,pad.x+48,FLOOR-5,'#192635',6);
  }
  gate.forEach((g,i)=>{
    const col=i?'#ff9845':'#38f3ff';
    glow(g.x,g.y,100,col+'9c');
    oval(g.x,g.y,38,62,'#17273cdb','#182942',11);
    oval(g.x,g.y,38,62,null,col,7);
    oval(g.x,g.y,35,58,null,'#fff',2);
    for(let j=0;j<9;j++){
      const a=time*(i?-3:3)+j*TAU/9;
      oval(g.x+Math.sin(a)*46,g.y+Math.cos(a)*72,2.5,4,col);
    }
  });
  if(well){
    const {x,y}=well;
    c.save();c.translate(x,y);c.rotate(time*4);
    glow(0,0,200,'#5b35e4b5');
    for(let i=0;i<6;i++){
      c.rotate(TAU/6);
      c.beginPath();c.moveTo(2,10);c.bezierCurveTo(75,45,110,-36,100,-105);
      c.lineWidth=i%2?3:8;c.strokeStyle=i%2?'#f1d1ffad':'#6e4ac5c4';c.stroke();
    }
    stamp('vortex',0,0,118);c.restore();
  }
  if(drone){
    const {x,y}=drone;
    c.beginPath();c.moveTo(x-16,y+7);c.lineTo(x+16,y+7);c.lineTo(b.x+60,b.y+45);c.lineTo(b.x-60,b.y+45);c.closePath();
    c.fillStyle='#72fff48c';c.fill();
    stamp('drone',x,y,94,Math.sin(time*5)*.12);
  }
  if(pointer.down&&tool==='magnet'){
    const {x,y}=pointer;
    for(let i=0;i<4;i++){
      const s=(i/4+time*1.45)%1;
      oval(x,y,146*(1-s),146*(1-s),null,'rgba(220,252,255,'+s+')',3);
    }
    line(x,y,b.x,b.y,'#8ef9ff98',4);stamp('magnet',x,y,72);
  }
}
function renderBody(){
  const {body:b,head:h}=parts;
  const velocity=Math.hypot(b.vx,b.vy), ground=b.y>FLOOR-95;
  const mood=cold>time?'cold':heat>time?'hot':stun>time?(stun-time>.37?'ouch':'dizzy'):
    held||lift>time||velocity>400?'wow':smile>time?'joy':time-rest>8?'sleep':'idle';
  const scale=clamp(1-(FLOOR-56-b.y)/620,.28,1);
  oval(b.x,FLOOR,71*scale,9*scale,'rgba(22,43,55,'+scale*.23+')');
  oval(b.x,FLOOR,46*scale,5*scale,'rgba(15,25,37,'+scale*.19+')');
  if(heat>time)glow(b.x,b.y-12,132,'#ff7c1ddd');
  if(held)line(held.x,held.y,pointer.x,pointer.y,'#ffea88',4);
  const look=pointer.inside?pointer:{x:h.x+120*Math.sin(time*1.4),y:h.y-18};
  const pose={...parts};
  if(stepTo!=null&&ground&&!held&&cold<time){
    for(const key of ['lFoot','rFoot','lHand','rHand']){
      const d=key.startsWith('l')?1:-1;
      const gait=Math.sin(time*16)*d;
      const foot=key.endsWith('Foot');
      pose[key]={...parts[key],x:parts[key].x+gait*(foot?8:-6),y:parts[key].y-(foot?Math.max(0,gait*12):gait*4)};
    }
  }
  paintBuddy(c,pose,save.suit,{time,grounded:ground,speed:velocity,mood,
    blink:time%4.2>4.055,lookX:clamp((look.x-h.x)/110,-1,1),lookY:clamp((look.y-h.y)/110,-1,1)});
  if(cold>time){
    const x=b.x,y=b.y-19;
    c.save();c.translate(x,y);c.rotate(b.angle*.55);
    c.beginPath();c.moveTo(-65,-62);c.lineTo(-45,-88);c.lineTo(45,-83);c.lineTo(67,-57);
    c.lineTo(64,53);c.lineTo(42,77);c.lineTo(-51,74);c.lineTo(-67,51);c.closePath();
    c.fillStyle='#85edff71';c.fill();c.lineWidth=5;c.strokeStyle='#488dc8';c.stroke();
    c.lineWidth=2;c.strokeStyle='#f3ffff';c.stroke();c.clip();
    line(-98,46,21,-93,'#ffffff66',15);line(-82,52,37,-87,'#ffffff90',5);
    line(15,100,110,-33,'#ffffff50',22);c.restore();
  }
  if(lift>time){
    const x=b.x,y=b.y-18;
    oval(x,y,90,90,'#87ebff33','#3d96c5',6);
    oval(x,y,90,90,null,'#c5faff',4);
    c.beginPath();c.arc(x,y,81,3.75,4.36);c.strokeStyle='white';c.lineWidth=7;c.stroke();
    c.beginPath();c.arc(x,y,86,.58,1.7);c.strokeStyle='#ffacf4';c.lineWidth=5;c.stroke();
    oval(x+61,y-43,5,6,'white');
  }
  if(stun>time)for(let i=0;i<3;i++){
    const a=time*7+TAU*i/3;star(h.x+40*Math.cos(a),h.y-57+10*Math.sin(a),9,'#ffe24e');
  }
  sayBubble(h);
}
function renderProps(){
  for(const p of objects){
    if(p.kind==='rocket'){
      if(!save.reduced)glow(p.x-Math.cos(p.angle)*32,p.y-Math.sin(p.angle)*32,38,'#ffb535d8');
      stamp('rocket',p.x,p.y,72,p.angle+.82);continue;
    }
    if(p.kind==='ball')stamp('ball',p.x,p.y,43,p.angle);
    else {
      if(Math.sin(14*time)>0)glow(p.x,p.y,60,'#ff841bb4');
      stamp('bomb',p.x+4,p.y-6,60);caption(p.life.toFixed(1),p.x,p.y-33,16,'#fff8e0');
    }
  }
}
function drawFX(p){
  const t=p.life/p.total,u=1-t,{x,y,color,r}=p;
  c.save();c.globalAlpha=Math.min(1,t*2.3);
  switch(p.kind){
    case 'flash':glow(x,y,r*(.4+u),color);oval(x,y,r*t*.65,r*t*.65,'#fff8cf');break;
    case 'ring':oval(x,y,r*(1-t*t),r*(1-t*t),null,color,t*5+.5);break;
    case 'shard':case 'spark':case 'paper':case 'star':
      c.translate(x,y);c.rotate(p.a+u*6);
      if(p.kind==='star')star(0,0,r,color);
      else if(p.kind==='shard'){
        c.fillStyle=color;c.beginPath();c.moveTo(0,-r*1.8);c.lineTo(r,0);c.lineTo(-r,r);c.fill();
      }else{c.fillStyle=color;c.fillRect(-r*.5,-r,r*(p.kind==='paper'?1:.55),2*r);}
      break;
    case 'cloud':oval(x,y,r*(1+u*2),r*(1+u*2),color+'aa');break;
    case 'ember':oval(x,y,r*t,r*1.5*t,color+'ca');break;
    case 'dot':oval(x,y,r,r,null,color,2);break;
    case 'text':caption(p.label,x,y,22,'#ffdc54');break;
    case 'marker':oval(x,y,30*(1-t*.55),6,null,color,3);break;
    case 'tool':stamp(p.id,x-24*p.dir*t,y-54*t,94+12*u,p.dir*(u-.5),p.dir===-1);break;
    case 'ray':case 'fire':case 'bolt':{
      const X=p.tx,Y=p.ty,dir=Math.atan2(Y-y,X-x);
      if(p.kind==='bolt'){
        const points=[[x,y]];
        for(let i=1;i<9;i++)points.push([x+(X-x)*i/9+rand(-19,19),y+(Y-y)*i/9+rand(-19,19)]);
        points.push([X,Y]);
        for(let i=1;i<points.length;i++){
          line(...points[i-1],...points[i],color,9);line(...points[i-1],...points[i],'white',3.3);
        }
      }else{
        line(x,y,X,Y,color+'92',p.kind==='ray'?14:25);line(x,y,X,Y,'#fff6cb',5);
        for(let i=0;i<12;i++){
          const f=(u+i/12)%1;
          const radius=2+f*(p.kind==='ray'?6:18);
          oval(x+(X-x)*f+Math.sin(i*11)*f*15,y+(Y-y)*f+Math.cos(i*11)*f*14,radius,radius,i%2?color+'cb':'#fffea9bf');
        }
      }
      stamp(p.kind==='ray'?'frost':p.kind==='bolt'?'zap':'flame',x,y,73,dir+.5);break;
    }
  }
  c.restore();
}
function draw(){
  c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
  c.lineCap=c.lineJoin='round';
  drawChamber(c,save.room,W,H,time,save.reduced);
  c.save();
  if(shake>.12)c.translate(rand(-shake,shake),rand(-shake,shake));
  fixtures();renderBody();renderProps();for(const p of fx)drawFX(p);
  c.restore();
}
