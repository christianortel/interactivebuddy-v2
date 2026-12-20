// Run with node --test physics.test.mjs. No browser, clock or disk saves.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Script, createContext } from "node:vm";

// Run the shipping scripts unchanged. The adapter exercises normal press,
// release and fixed-step handling, never calling the reward functions directly.
const scripts = ["suits", "chamber", "lab", "physics"].map(name => {
  const filename = name + ".js";
  return new Script(readFileSync(new URL(filename, import.meta.url), "utf8"), { filename });
});
const adapter = new Script(`({
  DT, FLOOR, TOOLS, TRICKS, ROOMS, save, pointer, reset, resizeWorld, step, release,
  get width() { return W; },
  get parts() { return parts; },
  get objects() { return objects; },
  get gates() { return gate; },
  get held() { return held; },
  get effects() { return fx; },
  press(id, x = parts.body.x, y = parts.body.y) {
    tool = id;
    Object.assign(pointer, { x, y, down: true, inside: true });
    fire(x, y);
  },
  tap(...args) { this.press(...args); release(true); },
  run(seconds) { for (let i=0; i<Math.round(seconds / DT); i++) step(); }
})`);

function game(storage = new Map()) {
  const events = {};
  const context = createContext({
    Path2D: class {}, // chamber.js predeclares background vector paths.
    addEventListener(name, handler) { events[name] = handler; },
    localStorage: {
      getItem(key) { return storage.get(key) ?? null; },
      setItem(key, value) { storage.set(key, value); }
    },
    matchMedia: () => ({ matches: false }),
    setTimeout() {}, // Only pagehide flushes pending saves in the test.
    updateCounters() {},
    toast() {}
  });
  new Script(`
    globalThis.window = globalThis;
    let rngSeed = 5483;
    Math.random = () => (rngSeed = rngSeed * 16807 % 2147483647) / 2147483647;
  `).runInContext(context);
  for (const script of scripts) script.runInContext(context);
  const g = adapter.runInContext(context);
  g.close = () => events.pagehide();
  g.resizeWorld(1200);
  g.reset();
  return g;
}

function standing(g) {
  const { head, body, lFoot, rFoot } = g.parts;
  assert.ok(head.y < body.y - 40 && Math.abs(head.x - body.x) < 10, "head above torso");
  assert.ok(Math.hypot(body.vx, body.vy) < 25, "torso at rest");
  for (const foot of [lFoot, rFoot]) {
    assert.ok(Math.abs(g.FLOOR - foot.y - foot.r) < 6, "feet on deck");
  }
}

test("idle stance stays balanced across all rooms", () => {
  const g = game();
  for (const room of g.ROOMS) {
    g.save.room = room.id;
    g.reset();
    const origin = g.parts.body.x;
    // Stop before the autonomous walk can start.
    for (let i = 0; i < 39; i++) {
      g.run(.25);
      standing(g);
      assert.ok(Math.abs(g.parts.body.x - origin) < 2, room.id);
    }
    assert.equal(g.save.cash, 0);
  }
});

test("a floor tap calls Buddy, and a head drag transfers momentum on release", () => {
  const g = game();
  g.tap("grab", 340, 525);
  g.run(2);
  assert.ok(Math.abs(g.parts.body.x - 340) < 24);
  standing(g);
  const { head, body } = g.parts;
  g.press("grab", head.x, head.y);
  assert.equal(g.held, head);
  for (let i = 0; i < 20; i++) {
    g.pointer.x += 12;
    g.pointer.y -= 10;
    g.step();
  }
  assert.ok(body.y < 460, "drag lifts Buddy");
  const x = body.x;
  g.release(true);
  assert.equal(g.held, null);
  g.run(.1);
  assert.ok(body.x > x + 40, "Buddy keeps moving");
  g.run(4);
  standing(g);
  assert.ok(g.save.cash > 0);
});

test("the same hammer launch travels farther under weaker gravity", () => {
  const g = game(), height = {};
  for (const id of ["bay", "orbit", "deep"]) {
    g.save.room = id;
    g.reset();
    g.tap("hammer");
    g.run(.5);
    height[id] = g.FLOOR - g.parts.body.y;
    g.run(5);
    standing(g);
  }
  assert.ok(height.orbit > height.deep && height.deep > height.bay);
});

test("ice preserves a slide without adding momentum", () => {
  const g = game();
  g.tap("frost");
  g.tap("fist");
  g.run(.25);
  const speed = Math.abs(g.parts.body.vx);
  assert.ok(speed > 150);
  g.run(.75);
  assert.ok(Math.abs(g.parts.body.vx) < speed, "an unpowered slide slows down");
  g.run(7);
  standing(g);
});

test("resting at a portal exit does not trigger another warp", () => {
  const g = game();
  g.tap("portal", 600, 500);
  g.tap("portal", 900, 500);
  g.run(.5);
  assert.ok(Math.abs(g.parts.body.x - 900) < 10);
  const earned = g.save.cash;
  assert.ok(earned > 0);
  g.run(5);
  assert.equal(g.save.cash, earned);
  assert.ok(Math.abs(g.parts.body.x - 900) < 10);
  g.tap("portal", 300, 240);
  assert.equal(g.gates.length, 1);
});

const discoveries = {
  shatter: [["frost"], ["hammer"]],
  mist: [["frost"], ["flame"]],
  fuse: [["bomb"], ["zap"]],
  pop: [["bubble"], ["zap"]],
  orbit: [["vortex", 300, 200], ["ball", 300, 200]],
  warp: [["portal", 600, 250], ["portal", 910, 420], ["bubble"]],
  rescue: [["flame"], ["confetti"]],
  bounce: [["spring", 300, 500], ["ball", 310, 510]]
};

test("every discovery is reachable, rewards once and survives a reload", () => {
  const storage = new Map(), g = game(storage);
  assert.deepEqual(Array.from(g.TRICKS, entry => entry[0]).sort(), Object.keys(discoveries).sort());
  for (const [id, inputs] of Object.entries(discoveries)) {
    for (let attempt = 0; attempt < 2; attempt++) {
      g.reset();
      const before = g.save.cash;
      for (const args of inputs) {
        g.tap(...args);
        g.run(.25);
      }
      g.run(2.5);
      assert.equal(g.save.found.filter(v => v === id).length, 1, id);
      assert.equal(g.save.cash - before >= 50, attempt === 0, id + " first-time bonus");
    }
  }
  g.close();
  const restored = game(storage);
  assert.deepEqual([...restored.save.found].sort(), Object.keys(discoveries).sort());
  assert.equal(restored.save.cash, g.save.cash);
});

test("held tools repeat, release stops firing and expired props disappear", () => {
  const g = game();
  g.press("ball", 190, 320);
  g.run(1);
  g.release();
  const count = g.objects.length;
  assert.ok(count >= 2 && count < 10, "limited rate of fire");
  g.run(1);
  assert.equal(g.objects.length, count);
  g.run(12);
  assert.equal(g.objects.length, 0);
});

test("mixed tools and live resizes keep all joints finite and inside the room", () => {
  const g = game();
  for (const width of [350, 1200, 2450]) {
    g.resizeWorld(width);
    for (const { id } of g.TOOLS) {
      g.press(id);
      for (let i = 0; i < 45; i++) {
        if (i === 20) g.release(true);
        g.step();
        for (const p of Object.values(g.parts)) {
          assert.ok(Number.isFinite(p.vx + p.vy + p.angle), id + " finite velocity and angle");
          assert.ok(p.x >= 0 && p.x <= g.width && p.y >= 0 && p.y <= g.FLOOR, id + " in bounds");
        }
        for (const p of g.objects) assert.ok(Number.isFinite(p.x+p.y+p.vx+p.vy), id);
      }
    }
  }
  const cash = g.save.cash;
  g.reset();
  assert.equal(g.held, null);
  assert.equal(g.objects.length + g.gates.length + g.effects.length, 0);
  assert.equal(g.save.cash, cash);
  g.run(1);
  standing(g);
});
