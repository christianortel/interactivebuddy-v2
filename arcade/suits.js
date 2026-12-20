// Six physical parts, one cartoon rig. All coordinates are in world units.
(() => {
  "use strict";

  const ink = "#192635", cream = "#fffdf4", snow = "#f9fcff", ice = "#c6d9e6";
  const gold = "#ffca33", honey = "#f59220", rose = "#ff8488";
  const suits = [
    // Base, cel shadow, highlight, trim, trim shadow.
    ["pip",    "Pip",        0, "A pocket-sized crash test optimist.", snow, ice, "#fff", gold, honey],
    ["skid",   "Skid",       0, "Skatepark regular. Banned from the library.", "#5263ab", "#30396f", "#899cf4", "#ff5257", "#be2753"],
    ["rex",    "Rex",        0, "Fierce roar. Tiny indoor voice.", "#53dba9", "#21a890", "#9dffce", "#ff9056", "#dd5156"],
    ["bumble", "Bumble",    40, "Union rep for the worker bees.", "#ffd340", "#f5a321", "#fff095", "#3e3450", "#272539"],
    ["mayor",  "Mayor Mox", 65, "Running for a fourth lunch break.", "#963f69", "#602e59", "#d1607a", gold, honey],
    ["splash", "Puddle",    85, "An axolotl with questionable swimming skills.", "#ffa5c8", "#e36b9c", "#ffdfeb", "#fb5679", "#c33872"],
    ["orbit",  "Orbit",    120, "Took a wrong turn at the moon.", snow, "#a3bcd6", "#fff", "#69e7ff", "#3287dd"],
    ["patch",  "Patches",  160, "A prize squash with stage fright.", "#ff9636", "#e55734", "#ffd467", "#7b56c3", "#4e3978"],
    ["pixel",  "Pixel",    220, "Please insert one more quarter.", "#9f85ff", "#6658b6", "#dbccff", "#85f8df", "#20c8cc"]
  ].map(([id,name,price,blurb,base,shade,light,trim,dark]) => (
    {id,name,price,blurb,base,shade,light,trim,dark}
  ));
  const byID = new Map(suits.map(s => [s.id, s]));
  const paths = new Map();
  function path(d) {
    if (!paths.has(d)) paths.set(d, new Path2D(d));
    return paths.get(d);
  }
  function paint(c, d, fill, stroke=ink, width=3.4) {
    const p = path(d);
    if (fill) { c.fillStyle=fill; c.fill(p); }
    if (stroke) { c.lineWidth=width; c.strokeStyle=stroke; c.stroke(p); }
  }
  function tint(c,d,color) { paint(c,d,color,null); }
  function line(c,d,color=ink,width=2.4) { paint(c,d,null,color,width); }
  function oval(c,x,y,rx,ry,fill,stroke=null,w=3) {
    c.beginPath();
    c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    if (fill) { c.fillStyle=fill; c.fill(); }
    if (stroke) { c.strokeStyle=stroke; c.lineWidth=w; c.stroke(); }
  }
  function dot(c,x,y,r,fill,stroke,w) { oval(c,x,y,r,r,fill,stroke,w); }
  function pair(c,draw) {
    for (const side of [-1,1]) {
      c.save(); c.scale(side,1); draw(side); c.restore();
    }
  }
  function place(c,part) {
    c.save(); c.translate(part.x,part.y); c.rotate(part.angle || 0);
  }
  function wisp(c, x,y, tilt, tip) {
    c.save(); c.translate(x,y); c.rotate(tilt);
    line(c,"M0 0 Q-1 -9 4 -16",ink,3.5);
    dot(c,4,-16,6,tip,ink);
    dot(c,2.5,-18,2,cream);
    c.restore();
  }

  // Sleeves follow the simulation even when the hands cross the torso.
  function limb(c,body,end,side,isArm,s) {
    const a=body.angle || 0, cs=Math.cos(a), sn=Math.sin(a);
    const x=side*(isArm?18:13), y=isArm?-11:18;
    const ax=body.x+x*cs-y*sn, ay=body.y+x*sn+y*cs;
    const d=Math.hypot(end.x-ax,end.y-ay);
    const bow=side*Math.max(0,Math.min(isArm?18:7,(46-d)*0.85));
    const cx=(ax+end.x)*0.5+cs*bow, cy=(ay+end.y)*0.5+sn*bow-(isArm?Math.abs(bow):0);
    c.beginPath(); c.moveTo(ax,ay); c.quadraticCurveTo(cx,cy,end.x,end.y);
    c.lineWidth=22; c.strokeStyle=ink; c.stroke();
    c.lineWidth=16; c.strokeStyle=isArm?s.shade:s.id==="pip"?honey:s.shade; c.stroke();
    c.lineWidth=10; c.strokeStyle=isArm?s.base:s.id==="pip"?gold:s.base; c.stroke();
  }

  function accessories(c,s,t) {
    if (s.id==="rex") {
      c.rotate(.12*Math.sin(4*t));
      paint(c,"M-32 0 L-39 -10 -48 -2 -57 -11 -61 5 -42 19Z",s.trim);
      paint(c,"M-8 -2 Q-41 12 -62 -12 C-65 16 -44 29 -13 25Z",s.base);
      tint(c,"M-60 0 Q-52 17 -21 15 L-18 24 Q-51 28 -60 0",s.shade);
    } else if (s.id==="bumble") {
      pair(c,()=>{
        c.translate(15,0); c.rotate(.18*Math.sin(18*t));
        paint(c,"M0 0 C5 -46 52 -44 41 -18 Q36 -3 0 0Z","#c3f6ff");
        line(c,"M4 -2L29 -21 M20 -14L30 -13","#70c2e5");
        line(c,"M31 -29Q38 -30 38 -24",snow,3);
      });
    } else if (s.id==="patch"){
      paint(c,"M-18 -23 L-42 31 0 21 41 30 18 -23Z",s.dark);
    } else if (s.id==="orbit"){
      paint(c,"M-37 -13 Q-37 -20 -30 -20H30Q37 -20 37 -13V14Q37 20 29 20H-29Q-37 20 -37 14Z",s.dark);
    }
  }

  const belly="M0 -30 C20 -30 30 -10 29 10 Q28 30 0 30 Q-28 30 -29 10 C-30 -10 -20 -30 0 -30Z";
  function torso(c,s) {
    paint(c,belly,s.base);
    c.save(); c.clip(path(belly));
    tint(c,"M-32 -6 Q-24 31 13 18 Q21 16 30 -5 L35 35 -35 35Z",s.shade);
    switch(s.id) {
      case "pip":
        // Dungarees with stitched tabs and a lightning patch.
        paint(c,"M-31 5L-18 2 -20 -19 -9 -19 -8 -5 H8L9 -19 20 -19 18 2 31 5V36H-31Z",gold,ink,2.8);
        tint(c,"M-31 8Q-21 26 6 21Q24 19 31 8V33H-31Z",honey);
        pair(c,()=>dot(c,13.5,-1,2.4,cream,ink,1.7));
        tint(c,"M0 2L-7 12H-1L-2 19 8 7H2L5 2Z",ink);
        break;
      case "skid":
        paint(c,"M-13 -21L-7 28H6L15 -21Z",ink);
        pair(c,()=>{
          paint(c,"M8 -14L7 15 19 2 15 -3 23 -12Z",s.light,ink,2);
          line(c,"M15 13L22 10",ice,2);
        });
        line(c,"M-5 -3L4 6 M4 -3L-5 6",s.trim,3.5);
        break;
      case "rex":
        paint(c,"M-18 32Q-25 -18 0 -18Q25 -18 18 32Z","#fff0a7",ink,2.6);
        line(c,"M-14 3Q0 8 14 3 M-14 13 Q0 18 14 13","#ecb663");
        break;
      case "bumble":
        tint(c,"M-32 -20 Q0 4 32 -20V-6 Q0 16 -32 -6Z M-32 4 Q0 23 32 4V17 Q0 36 -32 17Z",s.trim);
        break;
      case "mayor":
        paint(c,"M-17 -21L0 15 17 -21Z",cream);
        paint(c,"M-5 -9L0 -4 5 -9 3 8 0 14 -3 8Z",gold,ink,1.7);
        pair(c,()=>paint(c,"M16 -14L1 15 20 1 16 -4 23 -11Z",s.light,ink,2.2));
        line(c,"M-23 -3Q-15 10 0 11Q15 10 23 -3",gold,3.6);
        dot(c,0,14,6,gold,ink,2); dot(c,-1,13,2.8,cream);
        break;
      case "splash":
        tint(c,"M-18 34 C-26 -23 26 -23 18 34",s.light);
        tint(c,"M0 13C-22 -1 -5 -7 0 1 C5 -7 22 -1 0 13",s.trim);
        break;
      case "orbit":
        paint(c,"M-17 -5 H17 V13 H-17Z","#3e587f",ink,2.6);
        line(c,"M-11 1H1 M-11 7H-5",s.trim,3.2);
        dot(c,10,4,3.7,rose);
        break;
      case "patch":
        line(c,"M0 -12 V30 M-7 17 L7 14 M-7 24L7 21","#9f3432",2.3);
        paint(c,"M0 0 Q-23 -21 -20 9 Q-19 16 0 5 Q19 16 20 9 Q23 -21 0 0Z",s.trim,ink,2.7);
        dot(c,0,2,5,s.dark,ink,2);
        break;
      case "pixel":
        paint(c,"M-21 -7H21V11H-21Z",s.dark,ink,2.5);
        line(c,"M-15 2H-5 M-10 -3V7",ink,3.5);
        dot(c,6,3,3,rose,ink,1.3); dot(c,14,0,3,s.trim,ink,1.3);
        break;
    }
    c.restore(); line(c,belly,ink,3.4);
  }

  function mitten(c,s) {
    const pale=["pip","skid","mayor","orbit","bumble"].includes(s.id);
    paint(c,"M-13 -12 Q-6 -16 5 -12 L6 -4 -11 0Z",s.id==="bumble"?s.base:s.trim,ink,2.8);
    paint(c,"M-12 -5 Q-5 -11 7 -9 C16 -8 17 10 8 13 Q-4 18 -10 9 C-18 8 -18 -2 -12 -5Z",pale?snow:s.base);
    tint(c,"M-9 8 Q8 13 12 0 Q14 12 4 13 Q-4 15 -9 8Z",pale?ice:s.shade);
    line(c,"M-11 -5Q-5 -6 -6 1",ink,2);
    oval(c,4,-4,4,2.3,"#fff9");
  }
  function shoe(c,s) {
    const top=s.id==="bumble"?s.base:s.trim;
    paint(c,"M-14 1Q-15 -13 -4 -13 Q7 -14 9 -6 Q21 -5 19 6 Q18 12 10 12 H-9Q-16 11 -14 1Z",top);
    tint(c,"M-12 4Q-5 -1 -6 -11 L-11 -8Z",s.dark);
    paint(c,"M-14 3 Q5 5 19 2 Q22 12 10 13H-9 Q-17 12 -14 3Z",snow,ink,2.9);
    line(c,"M-5 -6L-2 -2 M1 -7L4 -3",cream,2.4);
  }

  const dome="M0 -35 C30 -35 43 -23 43 2 C43 26 29 35 0 35 C-29 35 -43 26 -43 2 C-43 -23 -30 -35 0 -35Z";
  const mask="M0 -20C23 -20 34 -14 34 5Q34 28 0 28Q-34 28 -34 5C-34 -14 -23 -20 0 -20Z";
  const screen="M-27 -24H27Q35 -24 35 -15V15Q35 24 27 24H-27Q-35 24 -35 15V-15Q-35 -24 -27 -24Z";
  function hood(c,s,t) {
    const id=s.id;
    if (id==="pip") {
      wisp(c,0,-33,.22*Math.sin(t*3.8),gold);
    } else if (id==="splash") {
      pair(c,()=>{
        c.translate(35,1); c.rotate(.07*Math.sin(t*4));
        paint(c,"M0 0 C-3 -19 15 -40 20 -27 Q24 -20 14 -9 C37 -13 33 8 14 7 Q30 22 18 26 Q5 29 -3 7Z",s.trim);
        line(c,"M3 -4L13 -17 M7 -1H20 M4 4L15 16","#ffb4bf",3.2);
      });
    } else if (id==="rex") {
      paint(c,"M-32 -20 L-27 -41 -12 -35 0 -51 12 -35 27 -41 32 -20Z",s.trim);
    } else if (id==="bumble") {
      pair(c,()=>wisp(c,14,-28,.37+.14*Math.sin(t*5),s.trim));
    } else if (id==="pixel") {
      pair(c,()=>{
        c.translate(12,-31); c.rotate(.45);
        line(c,"M0 0V-18",ink,4);
        dot(c,0,-18,4,s.trim,ink,2.5);
      });
    } else if (id==="patch") {
      c.save(); c.translate(0,-30); c.rotate(.1*Math.sin(2*t));
      paint(c,"M-6 0 Q-7 -15 7 -20 L13 -12 Q5 -8 6 0Z","#68bd4b");
      paint(c,"M3 -6 Q12 -23 27 -10 Q20 0 3 -6Z","#a7e267",ink,2.7);
      c.restore();
    }
    if (id==="pip"||id==="orbit"||id==="pixel") {
      pair(c,()=>{
        paint(c,"M37 -11Q50 -13 50 -4 V6 Q50 14 37 13Z",s.trim);
        line(c,"M46 -5V1",cream,2.3);
      });
    }
    const outer=id==="pixel"?"M-29 -34H29Q44 -34 44 -18V18Q44 34 29 34H-29Q-44 34 -44 18V-18Q-44 -34 -29 -34Z":dome;
    const bare=id==="mayor"||id==="skid";
    paint(c,outer,bare?cream:s.base);
    c.save(); c.clip(path(outer));
    tint(c,"M-47 -9 C-43 42 40 37 41 -8 L49 -3 46 43 -50 46Z",bare?"#edd8c5":s.shade);
    tint(c,"M-37 -10 Q-36 -34 4 -32 Q35 -30 38 -8 Q11 -38 -37 -10Z",bare?"#fff":s.light);
    c.restore();
    line(c,outer,ink,3.6);
    switch(id) {
      case "pip":
        line(c,"M-32 -15Q-27 -24 -15 -25", "#fff",5);
        line(c,"M-6 -28H6","#738698",2.3);
        line(c,"M-3 -24H3","#738698",1.8);
        break;
      case "skid":
        c.save(); c.translate(0,-21); c.rotate(.045*Math.sin(5*t));
        paint(c,"M-39 3Q-36 -9 -45 -14L-25 -15 -36 -28 Q-17 -29 -8 -22L-10 -36Q11 -30 17 -19L31 -25 28 -16 43 -17Q38 -7 39 5L23 -3Q12 3 5 -3L-7 5 -20 -5Z",s.trim);
        tint(c,"M-39 -12L-14 -9 -20 -15 4 -9 -2 -18 17 -10 36 -14 31 -9 36 1 23 -6 12 -3 6 -6 -7 1 -19 -8 -35 -1Z",s.dark);
        line(c,"M-24 -22L-16 -20 M-5 -27Q1 -25 5 -19","#ffabaa",3);
        c.restore();
        break;
      case "rex":
      case "bumble":
        if (id==="bumble") {
          tint(c,"M-19 -32Q-25 -26 -24 -10H-10Q-12 -26 -9 -33Z M19 -32Q25 -26 24 -10H10Q12 -26 9 -33Z",s.trim);
        }
        paint(c,mask,cream,ink,2.9);
        if (id==="rex") pair(c,()=>{
          dot(c,15,-26,2.4,ink);
          paint(c,"M16 -18L21 -10 26 -15Z",snow,ink,2.2);
          dot(c,37,1,2,"#168678"); dot(c,36,7,1.4,"#168678");
        });
        break;
      case "mayor":
        paint(c,"M-41 1Q-51 -3 -46 -16Q-47 -29 -34 -31 Q-31 -42 -15 -39 Q1 -50 17 -39 Q34 -39 36 -29 Q48 -23 44 -12 Q51 -4 41 3L35 -9Q24 -10 25 -23Q9 -10 -15 -17 Q-29 -13 -30 -9L-35 -1Z","#bdced8");
        tint(c,"M-38 -29Q-28 -36 -15 -32Q3 -46 27 -34 Q14 -25 -12 -28Q-33 -24 -38 -17Z",snow);
        line(c,"M-15 -17Q-21 -25 -11 -27 M24 -23Q28 -27 27 -31","#758697");
        break;
      case "splash":
        pair(c,()=>{
          oval(c,11,-25,3,4.8,s.trim); oval(c,20,-21,2.5,3.7,s.trim);
        });
        break;
      case "orbit":
        paint(c,mask,"#224679",ink,3.6);
        tint(c,"M-31 6Q-28 29 8 25Q31 24 31 1Q29 18 0 18Q-24 16 -31 6Z","#257eb1");
        line(c,"M-22 -23Q-3 -29 22 -23","#467192",4);
        line(c,"M-20 -24Q0 -29 9 -26",s.trim,2.3);
        dot(c,30,-20,2,rose,ink,1);
        break;
      case "patch":
        pair(c,()=>{
          line(c,"M11 -33 Q34 -26 30 6 Q26 28 11 32","#d75a2b",2.8);
          line(c,"M6 -29 Q13 -26 14 -21",s.light,3.2);
        });
        break;
      case "pixel":
        paint(c,screen,"#242842");
        tint(c,"M-31 -17L-11 -21H20L-31 -7Z","#414469");
        line(c,"M-8 29H1M8 29H10M16 29H18",ink,2.5);
        dot(c,27,29,2,rose);
        break;
    }
  }

  function expression(c,s,state,t) {
    const id=s.id, mood=state.mood || "idle";
    const digital=id==="pixel"||id==="orbit";
    const eye=digital?s.trim:ink;
    const lx=state.lookX || 0, ly=state.lookY || 0;
    const smile=mood==="joy", hit=mood==="ouch", snooze=mood==="sleep", cold=mood==="cold", dizzy=mood==="dizzy";
    c.save();
    const masked=["rex","bumble","orbit"].includes(id);
    c.translate(lx*3.7,ly*2.8+(masked?4:0));
    if (masked||id==="pixel") c.scale(.83,.83);
    pair(c,side=>{
      const skew=side*lx;
      oval(c,25,12,6.3,3.7,cold?"#60c5f7":id==="splash"?"#ff5988":digital?"#fc89b3":rose);
      if (!digital) line(c,"M23 11L22 13M27 11L26 13","#ffffff8c",1.5);
      c.translate(14-skew*1.1,1);
      if (snooze || state.blink) {
        line(c,"M-6 2Q0 6 6 2",eye,3.7);
      } else if (hit) {
        line(c,"M5 -6L-4 1 5 6",eye,4.2);
      } else if (smile) {
        line(c,"M-6 2Q0 -10 6 2",eye,4);
      } else if (dizzy) {
        c.rotate(t*side*6);
        line(c,"M1 0Q1 -3 -2 -1 C-6 4 4 7 6 0 C8 -9 -8 -10 -8 0Q-8 7 -2 9",eye,2.7);
      } else if (id==="pixel") {
        tint(c,"M-5 -9H5V9H-5Z",eye);
        tint(c,"M-5 -9H5V-5H-5Z",cream);
      } else {
        const surprised=mood==="wow";
        oval(c,0,0,surprised?7:6.2, cold?7.5:surprised?10.6:9.7,eye);
        dot(c,-side*1.6+skew*1.4,-4+ly*1.6,2.6,"#fff");
        if (!digital) dot(c,side*1.9,2.1,1.45,"#8eabc2");
      }
      if (dizzy||hit||snooze||state.blink) return;
      c.translate(0,-14.6+(id==="skid"?3:0));
      if (cold||mood==="hot") line(c,"M-5 -2Q0 3 5 3",eye,2.8);
      else if (id==="skid"||id==="patch") line(c,"M-5 2L6 -2",eye,3.6);
      else if (!digital) line(c,"M-4 -1Q1 -4 5 0",eye,2.6);
    });
    c.translate(0,13.5);
    if (cold) {
      line(c,"M-8 2L-5 -1 -1 3 2 -1 6 3 9 -1",eye,2.8);
    } else if (mood==="wow" || snooze) {
      oval(c,0,2,4.6,snooze?3+Math.sin(t*3):6.5,ink,digital?eye:null,2);
    } else if (hit || dizzy) {
      line(c,"M-6 4Q-2 -3 4 1L7 3",eye,3);
    } else if (id==="pixel") {
      line(c,"M-8 -3V1H-4V4H4V1H8V-3",eye,3);
    } else if (smile || mood==="hot") {
      paint(c,"M-9 -3Q0 0 9 -3Q8 9 0 9Q-8 9 -9 -3Z",ink,digital?eye:ink,2.7);
      oval(c,0,5,5,2.8,"#ff7386");
      if (mood==="hot") paint(c,"M-3 5Q1 19 6 12Q9 11 6 4Z",rose,ink,2);
    } else if (id==="skid") {
      line(c,"M-6 1Q3 3 7 -3",eye,2.9);
    } else if (id==="splash") {
      line(c,"M-14 -1Q-8 7 0 1Q8 7 14 -1",eye,2.9);
    } else {
      line(c,"M-6 -1Q0 7 6 -1",eye,3);
    }
    c.restore();
    if (id==="mayor") {
      c.save();
      c.translate(3*lx,11+ly*2+Math.sin(t*5));
      pair(c,()=>paint(c,"M0 1 C7 -8 18 10 28 0 Q24 15 0 6Z","#d8e7ee",ink,2.5));
      c.restore();
      line(c,"M28 7Q30 22 38 16",honey,2.5);
      dot(c,15+2*lx,2+ly*2,12,"#fff2",ink,4);
      dot(c,15+2*lx,2+ly*2,12,null,gold,2.2);
    } else if (id==="skid"){
      paint(c,"M-34 10L-22 15 -24 20 -36 15Z",cream,ink,1.7);
      dot(c,-29,15,1,honey);
    } else if (id==="orbit") {
      line(c,"M-29 -5Q-27 -13 -17 -14","#fff9",3);
    }
  }

  function face(c,s,state,t) {
    const startled=state.mood==="wow";
    const alive=state.grounded!==false && (state.speed || 0)<2;
    const idle=alive?Math.sin(t*(state.mood==="sleep"?2.5:3.6)):0;
    c.translate(state.mood==="cold"?Math.cos(t*52)*1.1:0,idle*1.35);
    c.rotate(idle*.026);
    c.scale(startled?.98:1,startled?1.04:1);
    hood(c,s,t);
    expression(c,s,state,t);
  }

  function paintBuddy(c,p,suitId,state={}) {
    const s=byID.get(suitId) || suits[0], t=state.time || 0;
    c.save(); c.lineJoin=c.lineCap="round";
    place(c,p.body); accessories(c,s,t); c.restore();
    for (const side of [-1,1]) {
      limb(c,p.body,side<0?p.lFoot:p.rFoot,side,false,s);
      limb(c,p.body,side<0?p.lHand:p.rHand,side,true,s);
    }
    place(c,p.body); torso(c,s); c.restore();
    for (const side of [-1,1]) {
      place(c,side<0?p.lFoot:p.rFoot); c.scale(side,1); shoe(c,s); c.restore();
    }
    place(c,p.head); face(c,s,state,t); c.restore();
    for (const side of [-1,1]) {
      place(c,side<0?p.lHand:p.rHand); c.scale(side,1); mitten(c,s); c.restore();
    }
    c.restore();
  }

  function drawPortrait(c,suitId,cx,cy,size,time=0) {
    const s=byID.get(suitId) || suits[0];
    const scale=size/(s.id==="splash"?138:120);
    c.save(); c.lineJoin=c.lineCap="round";
    c.translate(cx,cy);
    c.beginPath(); c.rect(-size/2,-size/2,size,size); c.clip();
    c.scale(scale,scale); c.translate(0,-1);
    c.save(); c.translate(0,54); torso(c,s); c.restore();
    face(c,s,{blink:time%4.2>4.05},time);
    c.restore();
  }

  window.SUITS=suits;
  window.paintBuddy=paintBuddy;
  window.drawPortrait=drawPortrait;
})();
