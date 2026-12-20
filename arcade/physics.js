// Fixed step ragdoll. Each joint has its own position, velocity and contact radius.
// Spring motors ease the body back into a standing pose after a landing.
const DT=1/120, H=600, FLOOR=H-42;
let W=1200, time=0, tool='grab', slow=false;
let parts,joints,links,objects,fx,gate,pad,well,drone,held,slide;
let cold,heat,stun,lift,rest,stagger,lastHit,lastTool,impactAt,teleportAt;
let chain,comboEnd,shake,nextUse,stepTo,smile,speech;
const pointer={x:0,y:0,down:false,inside:false};
const offsets={body:[0,0,28],head:[0,-54,39],lHand:[-44,3,14],rHand:[44,3,14],lFoot:[-19,44,13],rFoot:[19,44,13]};
function reset(){
  parts={};
  for(const [name,[x,y,r]] of Object.entries(offsets)){
    parts[name]={name,x:W*.5+x,y:FLOOR-59+y,r,vx:0,vy:0,angle:0,baseX:x,baseY:y};
  }
  joints=Object.values(parts);
  links=[];
  for(const [a,b,k] of [
    ['head','body',.94],['body','lHand',.76],['body','rHand',.76],['body','lFoot',.9],['body','rFoot',.9],
    ['lFoot','rFoot',.52],['head','lFoot',.32],['head','rFoot',.32],
    ['head','lHand',.21],['head','rHand',.21],['lHand','lFoot',.1],['rHand','rFoot',.1],['lHand','rHand',.08]
  ])links.push([parts[a],parts[b],lengthOf(parts[a],parts[b]),k]);
  fx=[];objects=[];gate=[];pad=null;well=null;drone=null;stepTo=null;held=null;
  pointer.down=false;stun=smile=cold=heat=lift=slide=stagger=shake=chain=comboEnd=0;
  rest=time;lastHit=lastTool=impactAt=teleportAt=-10;nextUse=0;
  speech={label:pick(['Hi there!','Hey, friend!','Ready to play?']),end:time+3.6};
}
function resizeWorld(width){
  if(!parts){W=width;return;}
  const scale=width/W, dx=parts.body.x*(scale-1);
  W=width;
  for(const p of joints)p.x=clamp(p.x+dx,p.r+8,W-p.r-8);
  for(const p of [...objects,...gate,pad,well,drone].filter(Boolean)){
    p.x*=scale;if(p.target)p.target.x*=scale;
  }
  stepTo=null;fx.length=0;
}
function say(label,sec=1.9){speech={label,end:time+sec};}
function effect(kind,x,y,color,life=1,more={}){
  if(fx.length>380)fx.splice(0,40);
  fx.push({kind,x,y,color,life,total:life,vx:0,vy:0,acc:0,...more});
}
function spray(x,y,colors,n=14,power=210,kind='spark'){
  for(let i=0;i<(save.reduced?n/3:n);i++){
    const a=rand(0,TAU),v=rand(.3,1)*power;
    effect(kind,x,y,pick(colors),rand(.26,.7),{vx:v*Math.cos(a),vy:v*Math.sin(a)-power*.4,acc:490,r:rand(3,8),a});
  }
}
const ring=(x,y,r,color='#fff8ce')=>effect('ring',x,y,color,.32,{r});
const award=(n,x,y)=>{
  save.cash+=n;updateCounters();persist();
  effect('text',clamp(x,50,W-50),clamp(y,75,FLOOR-32),'#ffda52',.88,{label:'+'+n,vy:-70});
};
function discover(id){
  if(save.found.includes(id))return;
  const entry=TRICKS.find(t=>t[0]===id);
  save.found.push(id);save.cash+=50;updateCounters();persist();
  toast(entry[1]+'!   +50 credits');sound('win');smile=time+1;
  spray(parts.head.x,parts.head.y,['#ffd041','#fff6a4','#fc784b'],24,270,'star');
}
function score(id,base=2){
  if(time-lastHit<.21)return;
  chain=time<comboEnd ? Math.min(9,chain+(lastTool===id?0:1)) : 1;
  comboEnd=time+3.5;lastHit=time;lastTool=id;
  award(base+chain-1,parts.head.x+48,parts.head.y-50);
}
function impulse(x,y,spin=0){
  for(const p of joints){
    p.vx+=x-spin*p.baseY;p.vy+=y+spin*p.baseX;
  }
  stagger=Math.max(stagger,time+.28);stepTo=null;rest=time;
}
function shakeBy(n){ if(!save.reduced)shake=Math.max(shake,n); }
function resolveWall(p,bounce,friction){
  let impact=0;
  if(p.x<p.r+8||p.x>W-p.r-8){
    const left=p.x<p.r+8; p.x=left?p.r+8:W-8-p.r;
    if((left&&p.vx<0)||(!left&&p.vx>0)){impact=Math.abs(p.vx);p.vx*=-bounce;}
  }
  if(p.y<p.r+5||p.y>FLOOR-p.r){
    const top=p.y<p.r+5; p.y=top?p.r+5:FLOOR-p.r;
    if((top&&p.vy<0)||(!top&&p.vy>0)){
      impact=Math.max(impact,Math.abs(p.vy));p.vy=Math.abs(p.vy)>80?-p.vy*bounce:0;p.vx*=friction;
    }
  }
  return impact;
}
function attract(p,center,force,reach,swirl=0){
  const dx=center.x-p.x,dy=center.y-p.y,d=Math.max(20,Math.hypot(dx,dy));
  const f=DT*force*Math.max(0,1-d/reach)/d;
  p.vx+=(dx-dy*swirl)*f;p.vy+=(dy+dx*swirl)*f;
}
function warp(p,isBuddy){
  if(gate.length!==2)return;
  const i=gate.findIndex(o=>lengthOf(o,p)<(isBuddy?72:48));
  if(i<0){p.insideGate=false;return;}
  if(p.insideGate||time<(isBuddy?teleportAt:p.lock))return;
  p.insideGate=true;
  const g=gate[1-i],x=g.x-p.x,y=g.y-p.y;
  for(const j of isBuddy?joints:[p]){
    j.x+=x;j.y+=y;j.vy=lift>time?-125:-Math.max(240,Math.abs(j.vy)*.74);
    j.vx*=.85;j.lock=time+.86;
  }
  ring(g.x,g.y,112,'#66ebff');ring(gate[i].x,gate[i].y,90,'#ffb649');sound('warp');
  if(isBuddy){
    teleportAt=time+1;stepTo=null;score('portal',5);if(lift>time)discover('warp');
  }
}
function drop(kind,x,y,vx,vy,r,life,target=null){
  if(objects.length>=32)objects.shift();
  objects.push({kind,x,y,vx,vy,r,life,total:life,target,lock:0,contact:0,angle:0});
}
function shatter(){
  if(time>=cold)return;
  cold=0;slide=time+.7;
  spray(parts.body.x,parts.body.y,['#75eaff','#b7f9ff','white'],36,350,'shard');sound('ice');
}
function pop(){
  if(time>=lift)return;
  lift=0;ring(parts.body.x,parts.body.y,104,'#95f7fb');sound('pop');
  spray(parts.body.x,parts.body.y,['#85ebff','#ffbfe9','white'],22,210,'dot');
}
function explode(x,y,power,source){
  sound('boom');shakeBy(7);
  effect('flash',x,y,'#ffa127',.27,{r:135});ring(x,y,182,'#ffda6a');
  spray(x,y,['#ff8631','#ffe05a','#fff4a4','#f9563c'],32,390,'star');
  const b=parts.body,d=lengthOf({x,y},b);
  if(d<310){
    const f=power*(1-d/330);
    pop();shatter();stun=time+.75;
    impulse(clamp((b.x-x)/100,-1,1)*f*.8,clamp((b.y-y)/125-1,-1.1,.5)*f,(b.x>x?1:-1)*5);
    score(source,6);
  }
  for(const p of objects){
    if(p.life<=0)continue;
    const d=lengthOf({x,y},p);
    if(d<235){p.vx+=clamp((p.x-x)*5,-600,600);p.vy-=530;if(p.kind==='bomb')p.life=Math.min(p.life,.19);}
  }
}
function beam(kind,x,y,color){
  const b=parts.body;
  let dx=x-b.x,dy=y-b.y;
  if(Math.hypot(dx,dy)<115){dx=b.x>W*.6?-138:138;dy=-143;}
  effect(kind,clamp(b.x+dx,14,W-14),clamp(b.y+dy,30,FLOOR-10),color,.23,{tx:b.x,ty:b.y-17});
}
function fire(x,y){
  rest=time;
  const b=parts.body, d=lengthOf({x,y},b), direction=x<b.x?1:-1;
  switch(tool){
    case 'grab':{
      const nearest=joints.reduce((a,p)=>lengthOf(p,pointer)<lengthOf(a,pointer)?p:a);
      if(d<85||lengthOf(nearest,pointer)<nearest.r+21){
        held=nearest;stepTo=null;smile=time+.5;pop();sound('pop');
      }else{
        stepTo=clamp(x,64,W-64);effect('marker',stepTo,FLOOR-3,'#ffcb39',.8);smile=time+1;
      }
      break;
    }
    case 'fist':
    case 'hammer':{
      const hammer=tool==='hammer';
      effect('tool',x,y,null,.26,{id:tool,dir:direction});sound('hit');
      if(d>(hammer?185:135)&&lengthOf(parts.head,{x,y})>90){ring(x,y,45);break;}
      if(cold>time && hammer){shatter();discover('shatter');}
      pop();stun=time+.45;
      const dx=(d<24?(x<W*.5?1:-1):direction);
      if(hammer){
        impulse(dx*95,b.y>FLOOR-112?-900:880,dx*7);shakeBy(6);
        ring(b.x,b.y,145,'#ffd550');spray(b.x,b.y,['#ffc12c','#fff','#fb6748'],19,260,'star');
      } else {
        impulse(dx*390,-305,dx*5);shakeBy(2.8);
        ring(b.x,b.y,66);spray(b.x,b.y,['#ffd841','white'],8,155,'star');
      }
      score(tool,hammer?5:2);break;
    }
    case 'ball':{
      const startX=d<80?clamp(b.x+direction*152,30,W-30):x;
      const startY=d<80?b.y-160:y;
      const t=clamp(Math.hypot(startX-b.x,startY-b.y)/915,.22,.95);
      drop('ball',startX,startY,(b.x-startX)/t,(b.y-20-startY)/t-570*t,20,11);sound('pop');break;
    }
    case 'bomb':
      drop('bomb',x,Math.min(y,FLOOR-36),0,35,21,1.75);sound('fuse');break;
    case 'frost':
      cold=time+6;heat=0;beam('ray',x,y,'#98f3ff');sound('ice');
      ring(b.x,b.y,120,'#befaff');spray(b.x,b.y,['#75deff','white'],20,180,'shard');
      score(tool);break;
    case 'flame':{
      const melt=cold>time;
      if(melt){cold=0;discover('mist');spray(b.x,b.y,['#fff','#e4feff'],26,180,'cloud');}
      else heat=time+3.8;
      beam('fire',x,y,'#ff9531');sound('jet');pop();
      impulse(direction*44,-67,.35*direction);score(tool);break;
    }
    case 'zap':
      beam('bolt',x,y,'#ffe343');sound('zap');shakeBy(2);
      if(lift>time){pop();discover('pop');}
      for(const o of objects){
        if(lengthOf(b,o)>500&&lengthOf({x,y},o)>180)continue;
        effect('bolt',b.x,b.y,'#ffdc53',.33,{tx:o.x,ty:o.y});o.vy-=300;
        if(o.kind==='bomb'){o.life=.06;discover('fuse');}
      }
      stun=time+.64;impulse(rand(-74,74),-245,rand(-2,2));score(tool,3);break;
    case 'vortex':
      well={x,y:clamp(y,76,FLOOR-70),end:time+3.2};sound('warp');break;
    case 'rocket':{
      const startX=x>W*.5?0:W,startY=54;
      const duration=Math.max(.32,Math.hypot(x-startX,y-startY)/1250);
      drop('rocket',startX,startY,(x-startX)/duration,(y-startY)/duration,17,duration,{x,y});
      sound('jet');break;
    }
    case 'spring':
      pad={x:clamp(x,66,W-66),y:FLOOR-16,end:time+16,hit:-1};sound('spring');break;
    case 'bubble':
      if(lift>time)pop();
      else {lift=time+7;heat=0;smile=time+1.5;sound('bubble');score(tool);}
      break;
    case 'magnet':
      sound('warp');break;
    case 'portal':
      if(gate.length===2){
        gate=[];teleportAt=-1;
        for(const p of [b,...objects])p.insideGate=false;
      }
      gate.push({x:clamp(x,64,W-64),y:clamp(y,95,FLOOR-58)});sound('warp');
      ring(x,y,97,gate.length===1?'#73faff':'#ffaf5a');break;
    case 'confetti':
      if(heat>time){discover('rescue');heat=0;}
      spray(x,y,['#ff6585','#67e8dd','#ffd741','#a592ff','#ff9945'],70,390,'paper');
      smile=time+2;sound('win');say(pick(['Party time!','Again!','Woo-hoo!']));score(tool);break;
    case 'drone':
      drone=drone?null:{x:clamp(x,62,W-62),y:58,end:time+10};sound('bubble');break;
  }
  nextUse=time+({fist:.21,hammer:.6,flame:.145,ball:.25,bomb:.39,rocket:.47,zap:.34,confetti:.68}[tool]||999);
}
function release(throwing=false){
  if(held&&throwing){
    const v=Math.hypot(held.vx,held.vy);
    if(v>190){score('grab',3);stagger=time+.4;sound('pop');}
    else {smile=time+.9;score('grab',1);}
  }
  pointer.down=false;held=null;nextUse=0;
}

function tickObjects(){
  const b=parts.body;
  for(const p of objects){
    p.life-=DT;
    if(p.kind==='rocket'){
      p.x+=p.vx*DT;p.y+=p.vy*DT;p.angle=Math.atan2(p.vy,p.vx);
      if(Math.random()<.65)effect('cloud',p.x,p.y,'#fff4dd',.32,{r:6,vx:-p.vx*.17,vy:-p.vy*.17});
      if(p.life<=0||lengthOf(b,p)<48){p.life=0;explode(p.x,p.y,990,'rocket');}
      continue;
    }
    if(well){
      attract(p,well,5900,940,.38);
      if(p.kind==='ball'&&lengthOf(well,p)<126)discover('orbit');
    }
    if(pointer.down&&tool==='magnet')attract(p,pointer,5800,1400);
    p.vy+=1140*DT;p.vx*=.998;p.vy*=.998;
    p.x+=p.vx*DT;p.y+=p.vy*DT;p.angle+=p.vx*DT/24;
    warp(p,false);
    const ball=p.kind==='ball';
    if(pad&&Math.abs(p.x-pad.x)<64&&p.y>FLOOR-52&&p.vy>=0){
      p.vy=-1040;pad.hit=time;sound('spring');if(ball)discover('bounce');
    }
    const impact=resolveWall(p,ball?.85:.32,ball?.96:.76);
    if(impact>290)sound('pop');
    for(const j of joints){
      const d=Math.max(.1,lengthOf(j,p)),overlap=p.r+j.r-d;
      if(overlap<=0)continue;
      const nx=(p.x-j.x)/d,ny=(p.y-j.y)/d;
      p.x+=nx*overlap;p.y+=ny*overlap;
      const approach=(p.vx-j.vx)*nx+(p.vy-j.vy)*ny;
      if(approach<0){
        const v=Math.min(1400,-approach*(ball?1.5:1.1));p.vx+=nx*v;p.vy+=ny*v;
        if(v>135 && p.contact<time){
          impulse(-nx*v*.14,-ny*v*.12-54,-nx*1.2);p.contact=time+.24;
          ring(p.x,p.y,35);smile=time+.6;score(p.kind);sound('pop');
        }
      }
    }
    if(!ball&&p.life<=0)explode(p.x,p.y,835,'bomb');
  }
  objects=objects.filter(p=>p.life>0);
}
function integrate(){
  const b=parts.body;
  const icy=cold>time, floating=lift>time;
  if(well&&time>well.end){
    const v=well;well=null;
    ring(v.x,v.y,178,'#b57bff');sound('warp');
    if(lengthOf(v,b)<310){impulse(v.x<W/2?480:-480,-480,4);score('vortex',5);}
  }
  if(drone){
    if(time>drone.end)drone=null;
    else {
      drone.x+=(clamp(b.x+Math.cos(time*2)*85,72,W-72)-drone.x)*.038;
      drone.y=78+Math.cos(time*4)*12;
    }
  }
  if(pad && pad.end<time)pad=null;
  if(pad && Math.abs(b.x-pad.x)<75 && b.y>FLOOR-88 && b.vy> -100 && time>pad.hit+.42){
    pad.hit=time;impulse(rand(-100,100),-1110-b.vy,rand(-5,5));score('spring',3);sound('spring');
  }
  if(floating&&b.y<98)pop();
  warp(b,true);
  const magnet=pointer.down&&tool==='magnet';
  const stand=!held&&!well&&!magnet&&!drone&&!floating&&time>stagger;
  const nearGround=b.y>FLOOR-105;
  let drive=0;
  if(stand&&nearGround&&stepTo!=null){
    drive=clamp((stepTo-b.x)*6,-288,288);if(Math.abs(stepTo-b.x)<7)stepTo=null;
  }
  const bob=nearGround&&stand?Math.sin(time*3)*1.9:0;
  const gait=drive?Math.sin(time*15):0;
  const targetY=FLOOR-57;
  const gravity=save.room==='orbit'?620:save.room==='deep'?870:1430;
  const anchor=stand&&nearGround&&Math.abs(b.vy)<400;
  const support=anchor?clamp((targetY-b.y)*105-b.vy*15,-3900,3800):0;
  const speed=stand&&nearGround?(icy||slide>time?.47:11):.38;
  // Every spring must read the same pose, before any joint is advanced.
  const {x:bx,y:by,vx:bvx,vy:bvy}=b;
  for(const p of joints){
    const side=Math.sign(p.baseX),foot=p.name.endsWith('Foot');
    p.vx+=(drive-p.vx)*speed*DT;
    p.vy+=(anchor?support:gravity)*DT;
    if(icy&&stand&&!nearGround)p.vx*=.999;
    if(well){attract(p,well,4800,Math.max(W*1.4,1020),.55);p.vx*=.982;p.vy*=.982;}
    if(magnet){
      attract(p,pointer,5500,Math.max(W*1.5,1200));p.vx*=.962;p.vy*=.962;
    }
    if(held===p){
      p.vx+=(clamp((pointer.x-p.x)*30,-2950,2950)-p.vx)*.57;
      p.vy+=(clamp((pointer.y-p.y)*30,-2950,2950)-p.vy)*.57;
    }
    if(floating){
      p.vy+=(-123-p.vy)*.17-gravity*DT;p.vx+=(Math.sin(time*2.5)*64-p.vx)*.04;
    }
    if(drone){
      p.vy+=((drone.y+149-b.y)*6-p.vy)*.08-gravity*DT;
      p.vx+=((drone.x-b.x)*3-p.vx)*.04;
    }
    if(p!==b){
      const k=icy?390:held?7:stand?(nearGround?255:52):14;
      const damp=Math.sqrt(k)*1.5;
      const tx=p.baseX+(foot?side*gait*10:0), ty=p.baseY+(foot?-Math.max(side*gait*13,0):bob);
      p.vx+=((bx+tx-p.x)*k+(bvx-p.vx)*damp)*DT;
      p.vy+=((by+ty-p.y)*k+(bvy-p.vy)*damp)*DT;
    }
    p.vx=clamp(p.vx,-2200,2200);p.vy=clamp(p.vy,-1950,1950);
    p.x+=p.vx*DT;p.y+=p.vy*DT;
  }
  // Distribute spring correction and conserve momentum across each link.
  for(let n=0;n<4;n++)for(const [a,c,dist,k] of links){
    const d=Math.max(lengthOf(a,c),.001);
    const m=(d-dist)*k/d*.5;
    const x=(c.x-a.x)*m,y=(c.y-a.y)*m;
    a.x+=x;a.y+=y;c.x-=x;c.y-=y;
    a.vx+=x*55;a.vy+=y*55;c.vx-=x*55;c.vy-=y*55;
  }
  let bump=0,hitter;
  const tilt=Math.atan2(parts.head.x-b.x,b.y-parts.head.y);
  for(const p of joints){
    const v=resolveWall(p,icy?.14:.44,icy?.995:.87);
    if(v>bump){bump=v;hitter=p;}
    p.angle=tilt*(p.name==='head'?.68:1);
    if(p.name.endsWith('Hand'))p.angle+=Math.sin(time*3+p.baseX)*.12;
  }
  if(bump>370&&time>impactAt+.29){
    impactAt=time;shakeBy(Math.min(5,bump/195));sound('hit');
    spray(hitter.x,hitter.y,['#fff7cb','#ffdd43'],7,140,'star');
    score('impact',Math.floor(bump/250));stun=time+.5;
  }
  if(well&&lengthOf(well,b)<105&&time>lastHit+.8)score('vortex');
  if(magnet&&lengthOf(pointer,b)<94&&time>lastHit+.85)score('magnet');
  if(heat>time && Math.random()<.36)effect('ember',b.x+rand(-33,33),b.y+rand(-30,23),pick(['#ff7d28','#ffcc25','#ff5d31']),.52,{vx:rand(-28,28),vy:rand(-235,-116),r:rand(7,18)});
  if(time>rest+10&&!held&&stand&&nearGround){
    rest=time;
    if(Math.random()<.44) {stepTo=clamp(b.x+rand(-128,128),95,W-95);smile=time+1;}
    else say(pick(['Catch me?','What’s that button do?','Try a combo!','Nice place.','Still here!']));
  }
}
function step(){
  time+=DT;
  if(pointer.down&&nextUse<=time)fire(pointer.x,pointer.y);
  integrate();tickObjects();
  for(const p of fx){p.life-=DT;p.x+=p.vx*DT;p.vy+=p.acc*DT;p.y+=p.vy*DT;}
  fx=fx.filter(p=>p.life>0);shake*=.906;
}
