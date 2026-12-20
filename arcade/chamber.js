// Room art. The scene uses a 600-unit drawing grid, including a 42-unit deck.
// Only the background is cached. The fan, fish, particles and lamps stay live.
(() => {
  "use strict";
  window.ROOMS = [
    { id: "bay", name: "Test Bay", blurb: "Steel walls and bright work lights." },
    { id: "orbit", name: "Moonbase", blurb: "A front row seat for the rings." },
    { id: "deep", name: "Deep Sea", blurb: "Watch the shoals drift past the glass." }
  ];
  const floor = 558;
  const tau = 2 * Math.PI;
  const cache = new Map();
  const palettes = {
    bay:   ["#253a4b", "#455d71", "#688699", "#95afbe", "#c6d9df", "#f1fffd", "#ffd05a"],
    orbit: ["#11172d", "#24314e", "#46597f", "#788db7", "#b1c6e0", "#cdf7ff", "#97ddff"],
    deep:  ["#0c2534", "#1c4151", "#396474", "#5f94a1", "#a6ccd0", "#dbfff4", "#ffb654"]
  };

  function seed(n) {
    return () => ((n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296);
  }
  function ramp(g, colors) {
    colors.forEach((s, i) => g.addColorStop(i / (colors.length - 1), s));
    return g;
  }
  function vertical(c, y, h, ...colors) {
    return ramp(c.createLinearGradient(0, y, 0, y + h), colors);
  }
  function horizontal(c, x, w, ...colors) {
    return ramp(c.createLinearGradient(x, 0, x + w, 0), colors);
  }
  function rect(c, x, y, w, h, fill, radius = 0) {
    c.fillStyle = fill;
    if (!radius) return c.fillRect(x, y, w, h);
    c.beginPath(); c.roundRect(x, y, w, h, radius); c.fill();
  }
  function oval(c, x, y, a, b, color, angle = 0) {
    c.fillStyle = color;
    c.beginPath(); c.ellipse(x, y, a, b, angle, 0, tau); c.fill();
  }
  function poly(c, points, fill) {
    c.beginPath();
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.closePath(); c.fillStyle = fill; c.fill();
  }
  function light(c, x, y, a, b, color) {
    c.save(); c.translate(x, y); c.scale(a, b);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, color); g.addColorStop(1, color.slice(0, 7) + "00");
    rect(c, -1, -1, 2, 2, g); c.restore();
  }
  function bolt(c, x, y, r, pale = false) {
    oval(c, x, y + 1, r + 0.4, r, "#edfcff83");
    oval(c, x, y, r, r, pale ? "#809dab" : "#172737");
    oval(c, x, y + 0.35, r * 0.68, r * 0.67, pale ? "#a8bcc6" : "#66808f");
    if (r > 2.5) oval(c, x, y, r * 0.62, 0.72, "#203c50aa", -0.8);
  }
  function both(c, w, draw) {
    c.save(); draw(); c.translate(w, 0); c.scale(-1, 1); draw(); c.restore();
  }

  function bay(c, w) {
    // Inset enamel wall panels. Keep the center panel continuous across Buddy.
    rect(c, 0, 0, w, floor, vertical(c, 0, floor, "#7996a9", "#acc4d2", "#c3d6dc", "#a8bdc8"));
    const count = Math.max(3, Math.floor(w / 540) * 2 + 1);
    const col = (w - 46) / count;
    const seams = [27, 146, 386, 528];
    for (let i = 0; i < count; i++) {
      const x = 23 + col * i;
      for (let j = 0; j < seams.length - 1; j++) {
        const y = seams[j], h = seams[j + 1] - y;
        rect(c, x, y, col, h, "#55748466", 3);
        rect(c, x + 1.7, y + 2, col - 2.5, h - 2.6, "#ebfcff", 4);
        rect(c, x + 2, y + 3.4, col - 3.6, h - 4.3,
          vertical(c, y, h, "#c9dbe3", "#d0e1e7", "#bfd2db"), 3);
        rect(c, x + 2, y + 4, col - 3.5, h - 4,
          horizontal(c, x, col, "#668da00f", "#f8feff13", "#42637810"));
        if (col > 130) {
          for (const bx of [x + 11, x + col - 10]) {
            bolt(c, bx, y + 12, 2.1, true);
            bolt(c, bx, y + h - 10, 2.1, true);
          }
        }
      }
    }
    // Cut stencil with bridges, rather than a system font.
    c.save();
    c.translate(23 + col / 2, 265);
    const size = Math.min(1, (col - 50) / 140);
    c.scale(size, size);
    c.fillStyle = "#62879951";
    c.fill(new Path2D("M-52 -42H-18L-4 -28V28L-18 42H-52L-66 28V-28Z M-40 -22H-30L-26 -18V18L-30 22H-40L-44 18V-18Z M-66 -3H-44V3H-66Z M-26 -3H-4V3H-26Z M7 -25L31 -42H48V-3H26V-16L7 -4Z M26 3H48V42H26Z"), "evenodd");
    c.restore();

    // Low-contrast calibration ticks on the far wall.
    for (let i = 0; i < 28; i++) {
      const y = 496 - i * 15;
      const len = i % 5 === 0 ? 36 : i % 5 === 2 ? 22 : 14;
      rect(c, w - 56 - len, y, len, i % 5 === 0 ? 3 : 2, "#4f728676", 1);
      if (!(i % 5)) oval(c, w - 101, y + 1.5, 2.5, 2.5, "#4f728676");
    }
    rect(c, 0, 0, w, floor, vertical(c, 0, floor, "#42627a65", "#91aabd00", "#bdcfdd09", "#526c8147"));
    rect(c, 0, 0, w, floor, horizontal(c, 0, w, "#36557238", "#41698400", "#41698400", "#41698400", "#36557238"));
    light(c, w * 0.5, 355, w * 0.44, 305, "#f5fdff59");
    rect(c, 0, 493, w, 40, vertical(c, 493, 40, "#34475800", "#283e5548"));
    rect(c, 0, 527, w, 32, "#4a6376");
    rect(c, 0, 529, w, 26, vertical(c, 529, 26, "#bcd1d8", "#96abba", "#7995a6"));
    rect(c, 0, 532, w, 2, "#d6e7ed92");
    for (let x = 23 + col; x < w - 26; x += col) {
      rect(c, x, 529, 2, 26, "#61798b");
      rect(c, x + 2, 529, 1, 25, "#d1e2e8");
    }
    const x = Math.min(157, 23 + col / 2);
    const scale = Math.max(0.4, Math.min(1, (x - 47) / 53));
    c.save(); c.translate(x, 457); c.scale(scale, scale);
    rect(c, -53, -51, 106, 106, "#68869778", 12);
    rect(c, -53, -53, 106, 106, "#587284", 11);
    rect(c, -51, -51, 102, 102, vertical(c, -51, 102, "#dce9ef", "#94afbd"), 9);
    for (const x of [-42, 42]) for (const y of [-42, 42]) bolt(c, x, y, 3);
    oval(c, 0, 2, 45, 45, "#d4e4ec");
    oval(c, 0, 0, 45, 45, "#738f9d");
    oval(c, 0, 0, 42, 42, vertical(c, -42, 84, "#2d4558", "#48687e"));
    c.restore();
    return { x, scale };
  }

  const blade = new Path2D("M-3 -6Q-21 -15 -16 -31Q-11 -39 5 -37Q-3 -23 4 -9Z");
  function vent(c, { x, scale }, t) {
    c.save(); c.translate(x, 457); c.scale(scale, scale);
    c.save(); c.rotate(t * 0.68);
    c.fillStyle = "#668495";
    for (let i = 0; i < 5; i++) {
      c.fill(blade); c.rotate(tau / 5);
    }
    c.restore();
    oval(c, 0, 0, 11, 11, "#334e64");
    oval(c, 0, 0, 7, 7, "#7691a1");
    for (let i = -3; i <= 3; i++) {
      const y = 10.5 * i, a = Math.sqrt(42 * 42 - y * y);
      rect(c, -a, y - 1, a * 2, 4, "#2b4254", 1);
      rect(c, -a, y - 2, a * 2, 2, "#8aa3b3", 1);
    }
    c.restore();
  }
  function terrain(c, w, y, height, color, rand) {
    const points = [-45, floor];
    for (let x = -45; x < w + 45; x += 16 + rand() * 42) {
      const edge = Math.abs(x / w * 2 - 1);
      points.push(x, y - height * (rand() * 0.52 + edge * edge * 0.48));
    }
    poly(c, [...points, w + 45, y, w + 45, floor], color);
  }
  const baseX = w => Math.max(116, w * 0.191);
  function stars(c, w) {
    const rand = seed(303);
    rect(c, 0, 0, w, floor, vertical(c, 0, 520, "#101733", "#292555", "#523f85", "#b583be", "#ffd0b1"));
    light(c, w * 0.13, 259, w * 0.49, 260, "#4a9af988");
    light(c, w * 0.87, 174, w * 0.26, 235, "#ff68c23f");
    for (let i = 0; i < w / 4; i++) {
      const x = rand() * w;
      const y = 348 - 276 * x / w + (rand() + rand() - 1) * 150;
      light(c, x, y, 50 * rand() + 4, 33 * rand() + 2, "#c3c9ff0d");
    }
    for (let i = 0; i < w * 0.46; i++) {
      const x = rand() * w, y = 30 + rand() * 363;
      const r = Math.pow(rand(), 3) * 1.15 + 0.36;
      oval(c, x, y, r, r, i % 4 ? "#e4f0ff9f" : "#fff4dabf");
    }
    // Planet as seen from the highlands, with the near half of its rings in front.
    c.save();
    c.translate(w * 0.737, 200);
    const s = Math.min((w * 0.263 - 48) / 152, w / 880, 1.12);
    c.scale(s, s); c.rotate(-0.29);
    light(c, 0, 0, 185, 140, "#ff967864");
    const rings = front => {
      for (const [radius, width, color] of [[136, 15, "#b98ee4cb"], [142, 6, "#eab7df"], [151, 2, "#ffdcce"], [121, 4, "#e2b3ed9c"]]) {
        c.beginPath();
        c.ellipse(0, 0, radius, radius * 0.185, 0, front ? 0 : Math.PI, front ? Math.PI : tau);
        c.strokeStyle = color; c.lineWidth = width; c.stroke();
      }
    };
    rings(false);
    c.save();
    c.beginPath(); c.arc(0, 0, 82, 0, tau); c.clip();
    rect(c, -83, -83, 166, 166, vertical(c, -83, 166, "#fff3ca", "#ffbe83", "#ff8795", "#ac5a9a", "#733f89"));
    for (let i = -75; i < 88; i += rand() * 11 + 3) {
      c.strokeStyle = rand() > 0.4 ? "#ffe0a638" : "#c95a8150";
      c.lineWidth = rand() * 10 + 1;
      c.beginPath(); c.moveTo(-94, i); c.quadraticCurveTo(-30, i + 25, 94, i + 4); c.stroke();
    }
    const shade = ramp(c.createRadialGradient(-48, -42, 23, -38, -23, 129),
      ["#ffefba00", "#872f7000", "#50296a79", "#392d65c4"]);
    rect(c, -83, -83, 166, 166, shade);
    c.strokeStyle = "#ffd6b88c"; c.lineWidth = 5;
    c.beginPath(); c.arc(0, 0, 82, 0, tau); c.stroke();
    c.restore(); rings(true); c.restore();
    const mx = w * 0.245;
    light(c, mx, 138, 50, 50, "#acdefd38");
    oval(c, mx, 138, 20, 20, ramp(c.createRadialGradient(mx - 10, 126, 2, mx - 7, 131, 27),
      ["#b6e7fe", "#84a0e4", "#454797", "#3c4686"]));
    terrain(c, w, 470, 110, "#8e75ac", rand);
    terrain(c, w, 482, 91, "#61588c", rand);
    terrain(c, w, 505, 73, "#393e70", rand);
    const bx = baseX(w);
    for (let i = 0; i < 8; i++) {
      const x = bx - 99 + rand() * 155;
      const y = 465 - rand() * 30;
      rect(c, x, y, 22, 60, "#30375f");
      rect(c, x + 2, y + 4, 18, 3, "#8cb0e4");
    }
    oval(c, bx, 464, 49, 45, "#343864");
    oval(c, bx, 462, 44, 39, "#495084");
    rect(c, bx - 48, 453, 96, 24, "#2d335c");
    for (let i = 0; i < 9; i++) rect(c, bx - 42 + i * 10, 457, 5, 4, "#ffc794");
    rect(c, bx - 62, 388, 2, 60, "#292d55");
    poly(c, [bx - 76, 447, bx - 61, 402, bx - 46, 447], "#292d55");
    terrain(c, w, 513, 45, "#212947", rand);
  }
  function glints(c, w, t) {
    for (let i = 0; i < 15; i++) {
      const d = 0.5 + 0.45 * Math.cos(3.51 * i + t * (1 + i % 3 * 0.4));
      const x = (0.11 + ((i * 0.618) % 1) * 0.78) * w;
      const y = 99 + (i * 101) % 231;
      if (x < 58 || x > w - 58 || Math.hypot(x - w * 0.737, y - 200) < 98) continue;
      c.globalAlpha = d;
      oval(c, x, y, 5, 0.8, "#e1eeff");
      oval(c, x, y, 0.8, 6, "#ffffff");
    }
    c.globalAlpha = 1;
    light(c, baseX(w) - 61, 388, 9, 9, "#ff557b86");
    oval(c, baseX(w) - 61, 388, 2, 2, Math.sin(t * 3) > 0.35 ? "#fff1b7" : "#c45783");
  }

  function kelp(c, x, h, color) {
    c.save(); c.translate(x, 518); c.scale(h / 100, h / 100);
    c.fillStyle = color;
    for (let i = -2; i <= 2; i++) {
      c.save(); c.rotate(i * 0.29); c.scale(1, 1 - Math.abs(i) * 0.18);
      c.beginPath(); c.moveTo(-6, 4);
      c.bezierCurveTo(7, -38, -36, -45, 3, -100);
      c.bezierCurveTo(-4, -61, 20, -48, 4, 4);
      c.fill(); c.restore();
    }
    c.restore();
  }
  function ocean(c, w) {
    const rand = seed(7118);
    rect(c, 0, 0, w, floor, vertical(c, 0, 525, "#89eddb", "#1bb2c0", "#0d85a8", "#145683", "#122f55"));
    light(c, w * 0.3, 40, w * 0.5, 410, "#aefff589");
    for (let i = 0; i < 19; i++) {
      const x = rand() * w;
      const width = 8 + rand() * 50;
      const offset = x * 0.31 - w * 0.25;
      poly(c, [x, 0, x + width, 0, x + offset + width * 1.65, 480, x + offset - width * 0.6, 480],
        vertical(c, 0, 467, "#e7fff646", "#e7fff61a", "#e7fff600"));
    }
    for (let i = 0; i < w / 4; i++) {
      const x = rand() * w, y = 33 + rand() * 31;
      oval(c, x, y, 3 + rand() * 27, rand() * 1.8, "#dcfff537", rand() * 0.12 - 0.06);
    }
    for (let i = 0; i < w * 0.45; i++) {
      const r = 0.25 + rand() * 1.9;
      oval(c, rand() * w, 31 + rand() * 445, r, r, "#d3fffc35");
    }
    terrain(c, w, 437, 145, "#16527590", rand);
    terrain(c, w, 472, 114, "#154461bf", rand);
    both(c, w, () => {
      for (let i = 0; i < 16; i++) {
        const k = rand();
        kelp(c, 63 + k * w * 0.29, (1.3 - k) * (rand() * 110 + 84), "#113653af");
      }
      kelp(c, 120, 146, "#105763");
      kelp(c, 142, 108, "#147274");
      for (let i = 0; i < 13; i++) {
        const x = w * 0.16 + 18 + rand() * 75;
        const y = 433 + rand() * 38;
        const base = x + (rand() - 0.7) * 22;
        poly(c, [x - 7, y, x + 7, y, base + 8, 509, base - 5, 509],
          vertical(c, y, 78, "#c37295", "#663876"));
        oval(c, x, y, 7, 3.5, "#e79ca9"); oval(c, x, y, 4.6, 2, "#874076");
      }
    });
    terrain(c, w, 521, 64, "#102f48", rand);
    terrain(c, w, 536, 53, "#09243a", rand);
  }
  function shoals(c, w, t) {
    for (let j = 0; j < 3; j++) {
      const dir = j === 1 ? -1 : 1, scale = [1.05, 0.76, 0.5][j];
      const y0 = [273, 170, 338][j];
      const x0 = ((t * (17 + j * 6) + w * (0.41 + 0.21 * j)) % (w + 430)) - 84;
      c.save();
      c.globalAlpha = [0.55, 0.42, 0.26][j];
      if (dir < 0) { c.translate(w, 0); c.scale(-1, 1); }
      for (let i = 0; i < 9; i++) {
        const x = x0 - i * 26 * scale;
        const y = y0 + Math.sin(0.85 * t - i * 0.34) * 14 + Math.sin(10.12 * i) * (24 + 3 * i) * scale;
        const r = scale * (9 + Math.cos(5 * i) * 3);
        const tail = x - r * (1.56 + Math.cos(8 * t + i) * 0.17);
        const color = "#0b405f";
        poly(c, [x - r * 0.57, y, tail, y - r * 0.45, tail, y + r * 0.45], color);
        oval(c, x, y, r, r * 0.42, color);
        poly(c, [x - r * 0.43, y - r * 0.2, x - r * 0.37, y - r * 0.74, x + r * 0.52, y - r * 0.26], color);
      }
      c.restore();
    }
    for (let i = 0; i < 35; i++) {
      const r = 1.6 + i % 5 * 0.75;
      const x = w * (i % 2 ? 0.176 : 0.825) + Math.sin(i * 13.98) * 52 + Math.cos(t + i) * 8;
      const y = 452 - ((t * (12 + r * 2.5) + i * 155.42) % 416);
      c.beginPath(); c.arc(x, y, r, 0, tau);
      c.strokeStyle = "#b5fff960"; c.lineWidth = 1; c.stroke();
      oval(c, x - r * 0.3, y - r * 0.45, r * 0.31, r * 0.2, "#defffdab", -0.54);
    }
  }

  function port(c, w, p) {
    // A continuous window, held by four diagonal braces.
    for (let i = 0; i < 3; i++) {
      const a = [42, 37, 32][i], b = 545 - a;
      const path = [a, 102, 110, a, w - 110, a, w - a, 102, w - a, b - 62,
        w - 110, b, 110, b, a, b - 62, a, 102, 0, 102, 0, floor, w, floor, w, 0, 0, 0, 0, 102];
      poly(c, path, [p[0], p[2], p[1]][i]);
    }
    rect(c, 0, 518, w, 40, p[0]);
    rect(c, 0, 521, w, 37, vertical(c, 521, 37, p[2], p[1], p[1]));
    rect(c, 0, 521, w, 2, p[3]);
    both(c, w, () => {
      for (const y of [0, 545]) {
        c.save(); c.translate(0, y); if (y) c.scale(1, -1);
        poly(c, [26, 25, 105, 25, 26, 98], p[2]);
        poly(c, [26, 25, 91, 25, 26, 84], p[1]);
        bolt(c, 48, 45, 4); c.restore();
      }
      for (const x of [w * 0.17, w * 0.43]) {
        rect(c, x - 27, 533, 54, 12, p[0], 5);
        rect(c, x - 24, 536, 48, 4, p[5], 2);
        light(c, x, 538, 42, 24, p[5] + "51");
      }
    });
  }

  function rails(c, w, id) {
    const p = palettes[id];
    rect(c, 0, 0, w, 34, p[0]);
    rect(c, 0, 2, w, 26, vertical(c, 2, 26, p[1], p[2], p[1]));
    rect(c, 0, 27, w, 2, p[3]);
    rect(c, 0, 33, w, 34, vertical(c, 33, 34, "#14243546", "#14243500"));
    const lights = Math.max(2, Math.min(5, Math.round(w / 450)));
    const len = Math.min(w / lights * 0.53, 253);
    for (let i = 0; i < lights; i++) {
      const x = (i + 0.5) * w / lights;
      if (id === "bay") {
        const a = len / 2, b = a * 2.8;
        poly(c, [x - a, 28, x + a, 28, x + b, 495, x - b, 495],
          vertical(c, 28, 440, "#f3fffeb0", "#edfcff39", "#dcfdff00"));
        light(c, x, 91, a * 2.45, 182, "#e6ffff6e");
      }
      rect(c, x - len / 2 - 17, 7, len + 34, 27, p[0], 8);
      rect(c, x - len / 2 - 10, 11, len + 20, 19, p[2], 5);
      rect(c, x - len / 2 - 4, 14, len + 8, 16, p[4], 4);
      rect(c, x - len / 2, 15, len, 13, p[5], 4);
      rect(c, x - len / 2, 16, len, 8, "#ffffff", 3);
      light(c, x, 22, len * 0.88, 48, p[5] + "93");
    }
    both(c, w, () => {
      rect(c, 0, 0, 31, floor, p[0]);
      rect(c, 2, 0, 25, floor, horizontal(c, 2, 25, p[2], p[1], p[2]));
      rect(c, 25, 0, 2, floor, p[3]);
      rect(c, 30, 0, 26, floor, horizontal(c, 30, 26, p[0] + "36", p[0] + "00"));
      for (const y of [15, 288, 435]) bolt(c, 15, y, 4);
      rect(c, 7, 157, 14, 99, p[0], 6);
      rect(c, 11, 162, 6, 89, p[5], 3);
      light(c, 14, 206, 29, 74, p[5] + "81");
      poly(c, [0, 447, 32, 447, 42, 460, 42, floor, 0, floor], p[0]);
      poly(c, [2, 450, 30, 450, 39, 462, 39, floor, 2, floor], p[2]);
      rect(c, 7, 457, 25, 88, p[0], 3);
      c.save(); c.beginPath(); c.rect(8, 458, 23, 86); c.clip();
      for (let y = 449; y < 570; y += 28) {
        poly(c, [8, y, 31, y - 14, 31, y, 8, y + 14], p[6]);
      }
      c.restore();
      bolt(c, 19, 551, 3);
    });

    // The bright lip is the physical contact line. The darker panels face the viewer.
    rect(c, 0, floor - 3, w, 45, p[0]);
    rect(c, 0, floor, w, 11, vertical(c, floor, 11, p[5], p[3], p[4]));
    rect(c, 0, floor, w, 2, p[5]);
    rect(c, 0, floor + 14, w, 28, vertical(c, floor + 14, 28, p[2], p[1], p[0]));
    rect(c, 0, floor + 14, w, 2, p[3]);
    const n = 1 + 2 * Math.floor(w / 450);
    for (let i = 1; i < n; i++) {
      const x = w * i / n, dx = 9 * (i / n - 0.5);
      poly(c, [x - dx, floor, x + 2 - dx, floor, x + 2, floor + 11, x, floor + 11], p[1]);
      rect(c, x, floor + 14, 3, 28, p[0]);
      rect(c, x + 3, floor + 14, 1, 28, p[3]);
      bolt(c, x - 12, floor + 26, 3.4); bolt(c, x + 14, floor + 26, 3.4);
    }
  }

  function paint(id, w, scale) {
    const sheet = document.createElement("canvas");
    sheet.width = Math.ceil(w * scale); sheet.height = Math.ceil(600 * scale);
    const c = sheet.getContext("2d", { alpha: false });
    c.scale(sheet.width / w, sheet.height / 600);
    let fan;
    if (id === "bay") fan = bay(c, w);
    else {
      if (id === "deep") ocean(c, w);
      else stars(c, w);
      port(c, w, palettes[id]);
    }
    rails(c, w, id);
    return { sheet, fan };
  }

  window.drawChamber = (c, roomId, W, H, timeSeconds = 0, reducedMotion = false) => {
    if (!(W > 0 && H > 42)) return;
    const id = roomId === "orbit" || roomId === "deep" ? roomId : "bay";
    const t = reducedMotion ? 0 : timeSeconds;
    const unit = (H - 42) / floor, w = W / unit;
    const m = c.getTransform();
    const scale = Math.min(2, Math.sqrt(5400000 / (w * 600)),
      Math.max(0.5, Math.ceil(4 * unit * Math.hypot(m.a, m.b)) / 4));
    const key = [id, w, scale].join(":");
    if (!cache.has(key)) {
      if (cache.size >= 4) cache.delete(cache.keys().next().value);
      cache.set(key, paint(id, w, scale));
    }
    const { sheet, fan } = cache.get(key);
    if (H === 600) {
      c.drawImage(sheet, 0, 0, W, H);
    } else {
      const seam = sheet.height * floor / 600;
      c.drawImage(sheet, 0, 0, sheet.width, seam, 0, 0, W, H - 42);
      c.drawImage(sheet, 0, seam, sheet.width, sheet.height - seam, 0, H - 42, W, 42);
    }
    c.save();
    c.scale(unit, unit);
    if (id === "bay") vent(c, fan, t);
    if (id === "orbit") glints(c, w, t);
    if (id === "deep") {
      c.beginPath(); c.rect(42, 73, w - 84, 364); c.clip();
      shoals(c, w, t);
    }
    c.restore();
  };
})();
