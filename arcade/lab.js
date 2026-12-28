const TOOLS = [
  ['grab','Grab','Drag Buddy and release to throw. Tap the floor to call.'],
  ['fist','Punch','Tap near Buddy to punch. Hold for a flurry.'],
  ['ball','Bouncer','Click to toss a ball toward Buddy. Hold for more.'],
  ['bomb','Bomb','Drop a timed bomb. Zap it to set it off early.'],
  ['frost','Freeze','Fire a freeze ray. Ice makes Buddy slide.'],
  ['flame','Torch','Hold to fire a jet of flame. Try melting ice.'],
  ['zap','Tesla','Send lightning through Buddy and nearby props.'],
  ['vortex','Vortex','Place a gravity well that pulls everything in.'],
  ['rocket','Rocket','Click to launch a rocket at the target.'],
  ['spring','Spring','Place a launch pad under Buddy or a bouncing ball.'],
  ['bubble','Bubble','Lift Buddy inside a bubble. Tap again to pop.'],
  ['magnet','Magnet','Hold to draw Buddy and loose objects toward you.'],
  ['hammer','Hammer','Smash near Buddy to bounce off the floor.'],
  ['portal','Portals','Place two linked gates. A third click starts a new pair.'],
  ['confetti','Party','Shower Buddy with confetti and cool things down.'],
  ['drone','Drone','Deploy a tractor beam. Tap again to send it home.']
].map(([id,name,hint])=>({id,name,hint}));
const TRICKS = [
  ['shatter','Ice breaker','Hit frozen Buddy with the hammer.','frost','hammer'],
  ['mist','Steam bath','Use the torch while Buddy is frozen.','frost','flame'],
  ['fuse','Short fuse','Strike a live bomb with the Tesla.','bomb','zap'],
  ['pop','Static pop','Burst a bubble with the Tesla.','bubble','zap'],
  ['orbit','In orbit','Pull a bouncer into a vortex.','ball','vortex'],
  ['warp','Air mail','Float through a portal inside a bubble.','portal','bubble'],
  ['rescue','Fire drill','Put out a fire with a party shower.','flame','confetti'],
  ['bounce','Double jump','Bounce a ball off a spring pad.','spring','ball']
];
const key = 'buddy-lab.2026.save.v1';
const $ = s => document.querySelector(s);
const clamp = (n,a,b)=> Math.min(b, Math.max(a,n));
const rand = (a,b)=>a+Math.random()*(b-a);
const pick = a=>a[Math.floor(Math.random()*a.length)];
const lengthOf = (a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const TAU = Math.PI*2;

function loadProgress() {
  let p;
  try { p = JSON.parse(localStorage.getItem(key)); } catch {}
  const suits = SUITS.filter(s=>!s.price || (Array.isArray(p?.owned) && p.owned.includes(s.id))).map(s=>s.id);
  return {
    cash: Number.isSafeInteger(p?.cash) && p.cash>=0 ? p.cash : 0,
    owned:suits, suit:suits.includes(p?.suit)?p.suit:suits[0],
    room:ROOMS.some(r=>r.id===p?.room)?p.room:'bay',
    found:TRICKS.map(t=>t[0]).filter(id=>Array.isArray(p?.found) && p.found.includes(id)),
    mute:p?.mute===true, reduced:p?.reduced??window.matchMedia('(prefers-reduced-motion: reduce)').matches
  };
}
const save = loadProgress();
let savePending = false, saveError=false;
function storeNow() {
  savePending=false;
  try {localStorage.setItem(key,JSON.stringify(save));}
  catch { if(!saveError) toast('Saving unavailable in this browser'); saveError=true; }
}
function persist() {
  if(!savePending){savePending=true; setTimeout(storeNow,200);}
}
window.addEventListener('pagehide',()=>{if(savePending)storeNow()});

// Short synthesized notes and filtered noise keep the offline edition self-contained.
let audio,master,hiss;
function wakeAudio(){
  if(save.mute || !window.AudioContext) return;
  if(!audio){
    audio=new AudioContext(); master=audio.createGain(); master.gain.value=.23;
    const limiter=audio.createDynamicsCompressor(); master.connect(limiter); limiter.connect(audio.destination);
    hiss=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
    const data=hiss.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=rand(-1,1);
  }
  if(audio.state==='suspended'||audio.state==='interrupted')audio.resume().catch(()=>{});
}
function tone(from,to,duration,volume=.5,type='sine',delay=0){
  if(!audio||save.mute||audio.state!=='running')return;
  const t=audio.currentTime+delay, env=audio.createGain(), noise=type==='noise';
  const source=noise?audio.createBufferSource():audio.createOscillator();
  let filter;
  if(noise) {
    source.buffer=hiss;filter=audio.createBiquadFilter();filter.type='lowpass';source.connect(filter);filter.connect(env);
  } else {source.type=type;source.connect(env);}
  const hz=(filter||source).frequency;
  hz.setValueAtTime(from,t);hz.exponentialRampToValueAtTime(to,t+duration);
  env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(volume,t+.005);
  env.gain.exponentialRampToValueAtTime(.0001,t+duration);env.connect(master);
  source.start(t);source.stop(t+duration+.01);
}
const sound = id=>{
  switch(id){
    case 'hit':tone(145,35,.19,.92);tone(1900,90,.12,.65,'noise');break;
    case 'boom':tone(118,25,.56,1.2);tone(2900,60,.78,1.6,'noise');break;
    case 'ice':for(let i=0;i<4;i++)tone(920+i*245,1660+i*105,.32,.18,'sine',i*.036);break;
    case 'spring':tone(126,690,.36,.75,'triangle');break;
    case 'pop':tone(450,140,.13,.5);break;
    case 'bubble':tone(210,790,.18,.5);tone(330,1020,.15,.36,'sine',.12);break;
    case 'zap':tone(240,60,.16,.35,'sawtooth');tone(5000,1400,.21,.6,'noise');break;
    case 'warp':tone(740,85,.45,.56,'triangle');tone(180,940,.35,.4,'sine',.16);break;
    case 'fuse':tone(730,640,.15,.4,'triangle');break;
    case 'win':[524,659,784,1047].forEach((f,i)=>tone(f,f*1.01,.36,.42,'triangle',i*.078));break;
    case 'jet':tone(470,2600,.32,.45,'noise');break;
    default:tone(560,815,.085,.18);
  }
};
