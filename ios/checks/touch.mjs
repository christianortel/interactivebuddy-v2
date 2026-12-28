// Local verification for a user's 1.02 file. Keeps saves and captures out of Git.
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { webkit } from 'playwright';

if (!process.argv[2]) throw Error('Pass the path to the local 1.02 SWF.');
const swf = await readFile(process.argv[2]);
const output = new URL('../output/touch/',import.meta.url);
await mkdir(output,{recursive:true});
const browser = await webkit.launch();
try {
  const page = await browser.newPage({
    isMobile:true, hasTouch:true, deviceScaleFactor:2, viewport:{width:852,height:393}
  });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on('pageerror',err=>errors.push(err.message));
  await page.route(/^https?:/,route=>{
    errors.push('Unexpected network request');
    return route.abort();
  });
  const shot = name=>page.screenshot({path:fileURLToPath(new URL(name+'.png',output)),scale:'css'});
  const launch = async () => {
    await page.evaluate(data=>window.playMovie(data),swf.toString('base64'));
    await page.waitForFunction(()=>document.querySelector('ruffle-player').ruffle().metadata);
    const meta=await page.evaluate(()=>document.querySelector('ruffle-player').ruffle().metadata);
    assert.deepEqual([meta.width,meta.height,meta.frameRate],[550,400,40]);
    assert.equal(meta.uncompressedLength,swf.readUInt32LE(4));
    await page.waitForFunction(()=>Object.keys(localStorage).some(k=>k.endsWith('/daBud')));
  };
  await page.goto(new URL('../web/index.html',import.meta.url).href);
  await launch();
  const box=await page.locator('#stage').boundingBox();
  const tap=(x,y)=>page.touchscreen.tap(box.x+box.width*x/550,box.y+box.height*y/400);
  // The submenu and store render white over the green-gray background.
  const white=(x,y)=>page.waitForFunction(([x,y])=>{
    const canvas=document.querySelector('ruffle-player').shadowRoot.querySelector('canvas');
    const [r,g,b]=canvas.getContext('2d').getImageData(x*canvas.width/550,y*canvas.height/400,1,1).data;
    return Math.min(r,g,b)>239;
  },[x,y]);
  await white(494,18);
  // Compare only the white item label, excluding the cash and animated room.
  const itemLabel=()=>page.evaluate(()=>{
    const c=document.querySelector('ruffle-player').shadowRoot.querySelector('canvas');
    const x=c.width/550,y=c.height/400;
    const pixels=c.getContext('2d').getImageData(86*x,374*y,63*x,14*y).data;
    let mask='';
    for(let i=0;i<pixels.length;i+=4) mask+=pixels[i]>220?'1':'0';
    return mask;
  });
  const initial=await itemLabel();
  await shot('launch');
  await tap(146,19);
  await white(135,121);
  await tap(192,100);
  await white(335,100);
  await shot('objects');
  await tap(301,101);
  await page.waitForTimeout(450);
  await shot('selected');
  const selected=await itemLabel();
  assert.notEqual(selected,initial);
  assert.ok(selected.includes('1'));
  for(let i=0;i<5;i++) {
    await tap(185+i*10,145);
    await page.waitForTimeout(180);
  }
  await shot('baseballs');
  await tap(145,19);
  await white(135,121);
  await tap(178,120);
  await white(330,224);
  await page.waitForTimeout(280);
  await shot('store');
  await page.setViewportSize({width:393,height:852});
  await page.waitForFunction(()=>document.querySelector('#stage').offsetWidth===393);
  await shot('portrait');
  for (const state of ['background','foreground']) {
    const playing=await page.evaluate(state=>{
      window.dispatchEvent(new Event('buddy:'+state));
      return document.querySelector('ruffle-player').ruffle().isPlaying;
    },state);
    assert.equal(playing,state==='foreground');
  }
  await page.setViewportSize({width:852,height:393});
  await page.reload();
  await launch();
  await white(494,18);
  // Returning players see a separate animated loading overlay after the title.
  const deadline=Date.now()+20000;
  while(await itemLabel()!==selected && Date.now()<deadline)await page.waitForTimeout(200);
  await shot('reopened');
  assert.equal(await itemLabel()===selected,true,'restored the selected tool');
  assert.deepEqual(errors,[]);
  console.log('Verified offline playback, nested touch menus, item selection, store, rotation, suspend, resume and saved selection.');
} finally { await browser.close(); }
