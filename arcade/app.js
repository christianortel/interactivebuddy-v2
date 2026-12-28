const glyphs={
  shirt:'<path d="m7 3-5 3-1 5 4 1 1-2v11h12V10l1 2 4-1-1-5-5-3h-2c0 4-6 4-6 0Z" fill="#7cd9cc"/>',
  box:'<path d="m12 2 10 5.4v10L12 23 2 17.4v-10Z" fill="#9ec7fc"/><path d="m2 7.4 10 5.4 10-5.4M12 13v10"/><path d="m2 7.4 10-5.4 10 5.4L12 13Z" fill="#deecff"/>',
  volume:'<path d="M3 8h4l5-5v18l-5-5H3Z" fill="currentColor"/><path d="M16 8q4 4 0 8M19 4q7 8 0 16"/>',
  mute:'<path d="M3 8h4l5-5v18l-5-5H3Z" fill="currentColor"/><path d="m16 9 6 6m0-6-6 6"/>',
  reset:'<path d="M4 6v6h6M4.3 12a8.4 8.4 0 1 1 2 6.3" stroke-width="2.7"/>',
  pause:'<rect x="5" y="4" width="5.3" height="16" rx="1.6" fill="currentColor" stroke="none"/><rect x="14" y="4" width="5.3" height="16" rx="1.6" fill="currentColor" stroke="none"/>',
  mouse:'<rect x="5" y="1.5" width="14" height="21" rx="7"/><path d="M12 6v4" stroke-width="3"/>',
  clock:'<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/>',
  right:'<path d="m9 5 7 7-7 7" stroke-width="3"/>',
  next:'<path d="m5 6 6 6-6 6m9-12 6 6-6 6" stroke-width="3.5"/>',
  back:'<path d="m19 6-6 6 6 6M10 6l-6 6 6 6" stroke-width="3.5"/>',
  close:'<path d="m6 6 12 12M18 6 6 18" stroke-width="3"/>',
  cup:'<g fill="#ffd039"><path d="M6 5H1q0 7 7 7M18 5h5q0 7-7 7M6 2h12v6c0 9-12 9-12 0Z"/><path d="M12 15v4m-5 2h10"/><path d="m12 5 1 2 2 .2-1.6 1.4.5 2-1.9-.9-1.9.9.5-2L9 7.2l2-.2z" fill="#af6515" stroke="none"/></g>'
};
function glyph(id){
  return '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" fill="none" aria-hidden="true">'+glyphs[id]+'</svg>';
}
document.querySelectorAll('[data-art]').forEach(el=>el.innerHTML=toolIcon(el.dataset.art));
document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',glyph(el.dataset.icon)));

const menu=$('#menu'), contents=$('#contents'),combo=$('#combo');
const touchscreen = matchMedia('(pointer: coarse)');
let bank=0,toastTimer,prevBalance=save.cash;
function updateCounters(){
  const credits=save.cash.toLocaleString('en-US');
  $('#credits').textContent=credits;
  $('#count').textContent=save.found.length+' / '+TRICKS.length;
  if(prevBalance!==save.cash&&!save.reduced){
    const w=$('#wallet');w.classList.remove('ping');void w.offsetWidth;w.classList.add('ping');
  }
  prevBalance=save.cash;
}
function toast(label){
  const el=$('#toast');el.textContent=label;el.hidden=false;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,2400);
}
function selectTool(i,play=true){
  release();bank=i>=8?1:0;tool=TOOLS[i].id;
  canvas.dataset.tool=tool;
  const hint=TOOLS[i].hint;
  $('#instruction').textContent=touchscreen.matches ? hint.replace('Click','Tap').replace('click','tap') : hint;
  if(play){sound('tap');speech=null;}
  const area=$('#tools');
  if(area.dataset.bank!==String(bank)){
    area.dataset.bank=String(bank);
    area.innerHTML=TOOLS.slice(bank*8,bank*8+8).map(({id,name,hint},j)=>
      '<button data-select="'+id+'" title="'+(j+1)+' • '+hint+'"><small aria-hidden="true">'+(j+1)+'</small>'+toolIcon(id)+'<span>'+name+'</span></button>'
    ).join('');
    const swap=$('#swap');swap.setAttribute('aria-label',bank?'Previous tools':'More tools');
    swap.innerHTML=glyph(bank?'back':'next')+(bank?'Back':'More')+'<span class="dots"><i class="'+(!bank?'on':'')+'"></i><i class="'+(bank?'on':'')+'"></i></span>';
  }
  for(const el of area.children)el.setAttribute('aria-pressed',el.dataset.select===tool);
}
$('#tools').addEventListener('click',ev=>{
  const btn=ev.target.closest('button');if(btn)selectTool(TOOLS.findIndex(t=>t.id===btn.dataset.select));
});
$('#swap').onclick=()=>selectTool(bank?0:8);
function soundLabel(){
  const btn=$('#audio');
  btn.innerHTML=glyph(save.mute?'mute':'volume');btn.title=(save.mute?'Enable':'Mute')+' sound (M)';
  btn.setAttribute('aria-label',btn.title);
}
function toggleSound(){
  save.mute=!save.mute;persist();soundLabel();wakeAudio();
  if(master)master.gain.value=save.mute?0:.23;sound('tap');
}
$('#audio').onclick=toggleSound;
$('#reset').onclick=()=>{reset();sound('pop');toast('Room reset');};
$('#slo').onclick=()=>{
  slow=!slow;$('#slo').setAttribute('aria-pressed',String(slow));tone(slow?450:160,slow?160:450,.35,.44,'triangle');
};

function viewSkins(){
  $('#panel-cash').innerHTML='<div class="counter">'+toolIcon('coin')+save.cash+'</div>';
  contents.innerHTML='<p>Pick a look for Buddy. Earn credits by playing and discovering combos.</p><div class="cards"></div>';
  for(const s of SUITS){
    const owns=save.owned.includes(s.id), active=s.id===save.suit, locked=!owns&&s.price>save.cash;
    const btn=document.createElement('button');
    btn.className='skin'+(active?' active':locked?' unavailable':'');
    btn.title=s.blurb;btn.disabled=locked;
    btn.setAttribute('aria-pressed',String(active));
    btn.innerHTML='<canvas width="185" height="185"></canvas><strong>'+s.name+'</strong><small>'+(active?'Equipped':owns?'Equip':toolIcon('coin')+(locked?s.price:'Buy for '+s.price))+'</small>';
    contents.querySelector('.cards').append(btn);
    drawPortrait(btn.querySelector('canvas').getContext('2d'),s.id,92,92,185,1);
    btn.onclick=()=>{
      if(!save.owned.includes(s.id)){
        if(save.cash<s.price)return;
        save.cash-=s.price;save.owned.push(s.id);sound('win');
      }
      save.suit=s.id;smile=time+1.8;say(pick(['Looking good!','That’s the one!','Ta-da!']));
      persist();updateCounters();menu.close();
    };
  }
}
function viewRooms(){
  contents.innerHTML='<p>Change rooms to try different gravity. Your props stay in play.</p><div class="cards"></div>';
  for(const r of ROOMS){
    const btn=document.createElement('button');
    btn.className='room'+(r.id===save.room?' active':'');
    btn.setAttribute('aria-pressed',String(r.id===save.room));btn.title=r.blurb;
    btn.innerHTML='<canvas width="456" height="240"></canvas><strong>'+r.name+'</strong><small>'+({bay:'Normal gravity',orbit:'Low gravity',deep:'Light gravity'})[r.id]+'</small>';
    contents.querySelector('.cards').append(btn);
    const ctx=btn.querySelector('canvas').getContext('2d');ctx.scale(.4,.4);
    drawChamber(ctx,r.id,1140,600,0,true);
    btn.onclick=()=>{save.room=r.id;persist();menu.close();sound('warp');toast(r.name);};
  }
}
function viewTricks(){
  contents.innerHTML='<p>Try these experiments in any order. The first success earns 50 credits each.</p>';
  for(const [id,title,hint,a,b] of TRICKS){
    const found=save.found.includes(id);
    const btn=document.createElement('button');
    btn.className='setting trick';btn.title='Equip '+TOOLS.find(t=>t.id===a).name;
    btn.innerHTML='<span class="pair">'+toolIcon(a)+'+'+toolIcon(b)+'</span><span><b>'+title+'</b><small>'+hint+'</small></span><span class="tick">'+(found?'✓':'Try ›')+'</span>';
    btn.onclick=()=>{selectTool(TOOLS.findIndex(t=>t.id===a));menu.close();toast(hint);};
    contents.append(btn);
  }
}
function viewPause(){
  const controls=touchscreen.matches
    ? 'Tap a tool, then tap or hold in the room. Drag Buddy with Grab and lift your finger to throw. More and Back switch tool sets.'
    : '1–8 &nbsp; Select tool &nbsp; · &nbsp; Q &nbsp; Switch set &nbsp; · &nbsp; S &nbsp; Slow-mo<br>C &nbsp; Skins &nbsp; · &nbsp; V &nbsp; Rooms &nbsp; · &nbsp; D &nbsp; Discoveries<br>R &nbsp; Reset room &nbsp; · &nbsp; M &nbsp; Sound &nbsp; · &nbsp; Space &nbsp; Pause';
  contents.innerHTML='<p>Experiment freely. A new tool in a hit streak earns a bigger bonus.</p>'+
    '<label class="setting">Sound<input class="check" id="sounds" type="checkbox"></label>'+
    '<label class="setting">Reduce motion<input class="check" id="reduce" type="checkbox"></label>'+
    '<div class="keys">'+controls+'</div>'+
    '<button class="wide primary" id="resume">Resume</button>';
  $('#sounds').checked=!save.mute;$('#sounds').onchange=toggleSound;
  $('#reduce').checked=save.reduced;$('#reduce').onchange=()=>{save.reduced=$('#reduce').checked;shake=0;persist();};
  $('#resume').onclick=()=>menu.close();
}
function openPanel(page){
  if(menu.open)return;
  release();sound('tap');menu.dataset.page=page;
  $('#panel-title').textContent={rooms:'Rooms',skins:'Skins',pause:'Paused',tricks:'Discoveries'}[page];
  $('#panel-cash').replaceChildren();({rooms:viewRooms,skins:viewSkins,pause:viewPause,tricks:viewTricks})[page]();
  menu.showModal();menu.scrollTop=0;
}
document.querySelectorAll('[data-panel]').forEach(btn=>btn.onclick=()=>openPanel(btn.dataset.panel));
$('#close').onclick=()=>menu.close();
menu.onclick=ev=>{
  if(ev.target!==menu)return;
  const box=menu.getBoundingClientRect();
  if(ev.clientX<box.left||ev.clientX>box.right||ev.clientY<box.top||ev.clientY>box.bottom)menu.close();
};
function placePointer(ev){
  const rect=canvas.getBoundingClientRect();
  pointer.x=clamp((ev.clientX-rect.left)*W/rect.width,0,W);
  pointer.y=clamp((ev.clientY-rect.top)*H/rect.height,0,FLOOR);
  pointer.inside=true;
}
let activePointer=null;
function endTouch(thrown=false){
  activePointer=null;
  release(thrown);
}
canvas.onpointerdown=ev=>{
  if(!ev.isPrimary||ev.button!==0||menu.open||inactive)return;
  activePointer=ev.pointerId;
  canvas.setPointerCapture(ev.pointerId);
  placePointer(ev);pointer.down=true;
  speech=null;fire(pointer.x,pointer.y);
};
canvas.onpointermove=ev=>{
  if(ev.isPrimary&&(activePointer===ev.pointerId||ev.pointerType==='mouse'&&!pointer.down))placePointer(ev);
};
canvas.onpointerup=ev=>{if(ev.pointerId===activePointer)endTouch(true);};
canvas.onpointerleave=()=>pointer.inside=false;
canvas.onlostpointercapture=canvas.onpointercancel=ev=>{if(ev.pointerId===activePointer)endTouch();};
canvas.oncontextmenu=ev=>ev.preventDefault();
window.addEventListener('blur',()=>endTouch());
window.addEventListener('pointerdown',wakeAudio,{capture:true});
// iOS can interrupt Web Audio for a call and require a fresh touch to resume.
window.addEventListener('touchend',wakeAudio,{passive:true});
window.addEventListener('keydown',ev=>{
  if(ev.repeat||ev.altKey||ev.metaKey||ev.ctrlKey)return;
  const k=ev.key.toLowerCase();
  if(menu.open){
    if(k===' '&&menu.dataset.page==='pause'&&ev.target.tagName!=='INPUT'){ev.preventDefault();menu.close();}
    return;
  }
  if(k===' '||k==='escape'){ev.preventDefault();openPanel('pause');return;}
  wakeAudio();
  if(/^[1-8]$/.test(k))selectTool(8*bank+Number(k)-1);
  if(k==='q')$('#swap').click();
  if(k==='s')$('#slo').click();
  if(k==='m')toggleSound();
  if(k==='r')$('#reset').click();
  if(k==='c')openPanel('skins');
  if(k==='v')openPanel('rooms');
  if(k==='d')openPanel('tricks');
});
function sizeWorld(){
  const rect=canvas.getBoundingClientRect(),dpi=Math.min(window.devicePixelRatio||1,2);
  if(!rect.height||!rect.width)return;
  const width=Math.round(rect.width*dpi),height=Math.round(rect.height*dpi);
  if(canvas.width===width&&canvas.height===height&&parts)return;
  endTouch();pointer.inside=false;
  canvas.width=width;canvas.height=height;
  resizeWorld(H*rect.width/rect.height);
}
sizeWorld();reset();selectTool(0,false);soundLabel();updateCounters();
new ResizeObserver(()=>{sizeWorld();draw();}).observe(canvas);
let last=performance.now(),accum=0;
let inactive=false;
function updateVisibility(backgrounded){
  inactive=backgrounded;
  last=performance.now();
  if(backgrounded){
    endTouch();pointer.inside=false;
    if(savePending)storeNow();
    if(audio?.state==='running')audio.suspend().catch(()=>{});
  }else{
    sizeWorld();
    if(audio&&!save.mute)wakeAudio();
  }
}
window.addEventListener('buddy:background',()=>updateVisibility(true));
window.addEventListener('buddy:foreground',()=>updateVisibility(false));
window.addEventListener('pagehide',()=>updateVisibility(true));
window.addEventListener('pageshow',()=>updateVisibility(false));
document.addEventListener('visibilitychange',()=>updateVisibility(document.hidden));
function frame(now){
  const delta=clamp((now-last)/1000,0,.07);last=now;
  if(!menu.open&&!document.hidden&&!inactive){
    accum+=delta*(slow?.32:1);
    while(accum>=DT){step();accum-=DT;}
    combo.hidden=!(chain>1&&time<comboEnd);
    if(!combo.hidden&&combo.dataset.n!==String(chain)){
      combo.dataset.n=chain;combo.textContent='×'+chain+' COMBO';
    }
    draw();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
