// Export the in-game Pip artwork for Apple's square 1024px icon slot.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const target = join(root, 'ios/BuddyLab/Assets.xcassets/AppIcon.appiconset');
mkdirSync(target, {recursive: true});
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
try {
  const page = await browser.newPage({viewport: {width: 1024, height: 1024}});
  await page.setContent('<body style="margin:0"><canvas width="1024" height="1024"></canvas>');
  await page.addScriptTag({path: join(root, 'suits.js')});
  await page.evaluate(() => {
    const c=document.querySelector('canvas').getContext('2d',{alpha:false});
    const bg=c.createRadialGradient(555,535,80,540,500,770);
    bg.addColorStop(0,'#b2f8fa');bg.addColorStop(.68,'#5dcfef');bg.addColorStop(1,'#338dd4');
    c.fillStyle=bg;c.fillRect(0,0,1024,1024);
    c.save();c.translate(517,580);
    for(let i=0;i<16;i++){
      c.rotate(Math.PI/8);c.fillStyle='#fff2';c.beginPath();
      c.moveTo(0,0);c.lineTo(-82,900);c.lineTo(82,900);c.fill();
    }
    c.rotate(-.108);c.scale(8.6,8.6);
    const pt=(x,y,angle=0)=>({x,y,angle});
    paintBuddy(c,{head:pt(0,0), body:pt(0,54),lHand:pt(-44,48),rHand:pt(44,48),lFoot:pt(-19,98),rFoot:pt(19,98)},'pip',
      {time:0,mood:'joy',lookX:.18,lookY:-.1,grounded:false});
    c.restore();
  });
  const png=await page.screenshot({path:join(target,'AppIcon.png')});
  if(png[25]!==2)throw Error('App Store icon must use RGB without alpha');
} finally {await browser.close();}
