// Exercise the local game with Playwright's touch input and no network.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright';

const output = fileURLToPath(new URL('../output/playwright/', import.meta.url));
await mkdir(output, { recursive: true });

async function check(engine) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({
      viewport: {width:390, height:844}, deviceScaleFactor:2,
      hasTouch:true, isMobile:true
    });
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route(/^https?:/, route => {
      errors.push('Network request '+route.request().url());
      return route.abort();
    });
    const tap = selector => page.locator(selector).tap();
    const screenshot = name => page.screenshot({
      path:output + engine.name() + '-' + name + '.png',scale:'css',animations:'disabled'
    });
    const ready = async () => {
      await page.waitForFunction(() => typeof parts === 'object' && time > 0);
      await page.evaluate(() => document.fonts.ready);
    };
    await page.goto(new URL('../index.html',import.meta.url).href);
    await ready();
    assert.equal(await page.evaluate(() => touchscreen.matches), true);
    async function resize(width,height,top=0,side=0,bottom=0) {
      await page.setViewportSize({width,height});
      await page.evaluate(([top,side,bottom]) => {
        for (const [key,val] of Object.entries({top,left:side,right:side,bottom})) {
          document.documentElement.style.setProperty('--safe-'+key,val+'px');
        }
      },[top,side,bottom]);
      await page.waitForFunction(() => canvas.width === Math.round(canvas.getBoundingClientRect().width * 2));
      const violations = await page.evaluate(([top,side,bottom]) =>
        [...document.querySelectorAll('header button,main button,footer button')].filter(el => {
          const b = el.getBoundingClientRect();
          return b.left < side || b.top < top || b.right > innerWidth-side ||
            b.bottom > innerHeight-bottom || b.width < 44 || b.height < 44;
        }).map(el => el.id || el.dataset.select || el.dataset.panel),[top,side,bottom]);
      assert.deepEqual(violations,[],width+'x'+height);
    }
    await resize(390,844,47,0,34);
    await screenshot('portrait');
    const selected = new Set();
    for(let bank=0;bank<2;bank++) {
      const ids = await page.locator('#tools button').evaluateAll(els => els.map(el => el.dataset.select));
      assert.equal(ids.length,8);
      for(const id of ids) {
        await tap('[data-select="'+id+'"]');
        assert.equal(await page.locator('#world').getAttribute('data-tool'),id);
        assert.doesNotMatch(await page.locator('#instruction').innerText(),/click/i);
        selected.add(id);
      }
      await tap('#swap');
    }
    assert.equal(selected.size,16);
    const buddy = () => page.evaluate(() => {
      const b = canvas.getBoundingClientRect();
      return [b.left+b.width*parts.body.x/W,b.top+b.height*parts.body.y/H];
    });
    await tap('#reset');
    await tap('[data-select=frost]');
    await page.touchscreen.tap(...await buddy());
    assert.equal(await page.evaluate(() => cold>time),true);
    await tap('#swap');
    await tap('[data-select=hammer]');
    await page.touchscreen.tap(...await buddy());
    assert.deepEqual(await page.evaluate(() => save.found),['shatter']);
    await tap('#experiments');
    assert.equal(await page.locator('.trick').count(),8);
    await tap('#close');
    await tap('header [data-panel=skins]');
    assert.equal(await page.locator('.skin').count(),9);
    const before = await page.evaluate(() => save.cash);
    await screenshot('skins');
    await page.locator('.skin').filter({hasText:'Bumble'}).tap();
    assert.equal(await page.evaluate(() => save.cash),before-40);
    await tap('header [data-panel=rooms]');
    assert.equal(await page.locator('.room').count(),3);
    await page.locator('.room').nth(1).tap();
    await tap('#audio');
    await tap('#slo');
    assert.equal(await page.evaluate(() => slow && save.mute),true);
    await tap('header [data-panel=pause]');
    assert.match(await page.locator('.keys').innerText(),/lift your finger/);
    await tap('#reduce');
    await tap('#resume');
    await tap('#swap');
    await tap('#reset');
    // A held pointer must clear before the first frame after an interruption.
    await page.mouse.move(...await buddy());
    await page.mouse.down();
    assert.equal(await page.evaluate(() => !!held),true);
    const stopped = await page.evaluate(() => {
      window.dispatchEvent(new Event('buddy:background'));
      return time;
    });
    await page.mouse.up();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.deepEqual(await page.evaluate(() => [time,pointer.down,held,savePending,saveError]),[stopped,false,null,false,false]);
    await page.evaluate(() => window.dispatchEvent(new Event('buddy:foreground')));
    await page.waitForFunction(t => time>t,stopped);
    await resize(844,390,0,47,21);
    await screenshot('landscape');
    await tap('[data-select=bomb]');
    await page.touchscreen.tap(...await buddy());
    assert.equal(await page.evaluate(() => objects.some(o => o.kind==='bomb')),true);
    await tap('#reset');
    for(const size of [[375,667],[667,375],[320,568],[568,320],[430,932,59,0,34],[932,430,0,59,21]]) await resize(...size);
    const progress = await page.evaluate(() => save);
    assert.equal(progress.suit,'bumble');
    assert.equal(progress.room,'orbit');
    await page.reload();
    await ready();
    assert.deepEqual(await page.evaluate(() => save),progress);
    assert.deepEqual(errors,[]);
    console.log(engine.name(), 'passed offline play, 16 tools, Ice breaker, shop, rooms, rotation, pause, background and reload');
  } finally {
    await browser.close();
  }
}

for (const engine of [webkit,chromium]) await check(engine);
