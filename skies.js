// Four skies over one fixed painting. Even a rapid reversal leaves the
// ridges, the foreground and the two listeners aligned.
const createCloudSky = (ctx, range, clouds) => {
  const W = range.naturalWidth, H = range.naturalHeight;
  const tau = Math.PI * 2;
  const {sin, cos, floor, max, min} = Math;
  function smooth(a, b, value) {
    const u = max(0, min(1, (value - a) / (b - a)));
    return u * u * (3 - 2 * u);
  }
  function band(offset, width) {
    const x = offset / width;
    const a = max(0, 1 - x * x);
    return a * a;
  }
  function surface(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas.getContext('2d');
  }

  // One tile of fractal noise for the entire sky. Interpolate so the
  // ridges of vapour can drift by less than a pixel per frame without jitter.
  let seed = 8389;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const tile = new Float32Array(256 * 256);
  function noise(x, y) {
    const i = floor(x), j = floor(y);
    const dx = x - i, dy = y - j;
    const a = i & 255, b = (i + 1) & 255;
    const c = (j & 255) << 8, d = ((j + 1) & 255) << 8;
    return (1 - dy) * (tile[c + a] * (1 - dx) + tile[c + b] * dx)
              + dy * (tile[d + a] * (1 - dx) + tile[d + b] * dx);
  }
  for (let step = 64, weight = .66; step; step >>= 1, weight *= .56) {
    const row = 256 / step;
    const points = Float32Array.from({length: row * row}, () => random() * 2 - 1);
    for (let y = 0; y < 256; y++) {
      const j = floor(y / step);
      const c = j * row, d = (j + 1) % row * row;
      const v = smooth(0, step, y % step);
      for (let x = 0; x < 256; x++) {
        const i = floor(x / step), b = (i + 1) % row;
        const u = smooth(0, step, x % step);
        tile[y * 256 + x] += weight * (
          (1 - v) * (points[c + i] * (1 - u) + points[c + b] * u) +
          v * (points[d + i] * (1 - u) + points[d + b] * u));
      }
    }
  }

  // Compute transmission and scattered light on a small grid. Combining
  // the two with the full-size illustration keeps its linework sharp.
  const cell = 6;
  const cols = Math.ceil(W / cell), rows = Math.ceil(H / cell);
  const shade = surface(cols, rows), glow = surface(cols, rows);
  const filter = shade.createImageData(cols, rows), light = glow.createImageData(cols, rows);
  const curtain = new Float32Array(cols + rows), rays = new Float32Array(cols + rows);
  function air(t, weights, pointer) {
    const [day, jade, night, dawn] = weights;
    const breeze = t + pointer.x * .6;
    if (jade > .001) {
      for (let i = 0; i < curtain.length; i++) {
        const x = i * cell;
        const curl = noise(.4 * x + 18 * t, 27);
        const wave = x * .009 + 1.26 * sin(.005 * x - .67 * t) + .72 * t;
        curtain[i] = 253 + 65 * sin(wave) - .215 * (x - 1160) + 24 * curl;
        rays[i] = .92 + .33 * curl + .36 * noise(x * 1.8 + 28 * t, 83);
      }
    }
    const base = filter.data, haze = light.data;
    for (let j = 0; j < rows; j++) {
      const y = j * cell;
      const zenith = smooth(557, 60, y);
      const sky = smooth(507, 427, y);
      const lower = smooth(460, 610, y);
      const summit = smooth(427, 532, y);
      for (let i = 0; i < cols; i++) {
        const x = i * cell, k = (j * cols + i) * 4;
        const fold = noise(.118 * x + 5 * breeze, .23 * y + .72 * t);
        const plume = noise(.26 * x + 13 * breeze + 37 * fold, .92 * y + 47 * fold + t);
        const curl = noise(.46 * x + 34 * breeze + 18 * plume, 2.1 * y + 43 * fold + 16 * plume);
        const billow = 58 * fold + 34 * plume + 12 * curl + 8 * pointer.y;
        const east = smooth(282, 1006, x + billow * 1.6);
        // Keep the luminous weather behind the rightmost cliff and pine.
        const open = sky * smooth(1520, 1350, x + .22 * (y - 210));
        const backlight = east * open;
        const foreground = smooth(1074, 1176, x) * smooth(425, 553, y);
        const distance = (1 - .87 * foreground) * smooth(900, 704, y);
        const horizon = band(y - 489 + .28 * billow, 330);
        const valley = y + billow + .19 * (x - 928);
        const streams = .79 * band(valley - 620, 76) + band(valley - 758, 95);
        const depth = east * smooth(1132, 1005, x + .67 * max(0, y - 630));
        const density = smooth(-.32, .41, plume + .47 * curl + .23 * fold);
        const fog = streams * depth * lower * (.03 + .84 * density);
        const scatter = (1 - fog) * 255;
        // Dawn warms the lit ridges, but not the shadowed rock beneath them.
        const warmth = east * (.32 + .68 * horizon) * (1 - .8 * summit) * distance
          * (.22 + .78 * smooth(1660, 1310, x + .24 * (y - 157)));
        const cool = night * (.35 + .62 * sky) + jade * (.15 + .53 * sky);
        base[k] = scatter * (1 - .86 * cool - .17 * jade * distance);
        base[k + 1] = scatter * (1 - .86 * cool - (.15 + .17 * distance) * dawn);
        base[k + 2] = scatter * (1 - .65 * cool - (.12 + .45 * warmth) * dawn);
        base[k + 3] = 255;

        let r = fog * (178 - night * 97 - jade * 69 + dawn * 39);
        let g = fog * (216 - night * 124 - jade * 50 - dawn * 42);
        let b = fog * (244 - night * 82 - jade * 26 - dawn * 79);
        const gold = dawn * warmth;
        r += 222 * gold + 17 * dawn * horizon * distance;
        g += (44 + 30 * horizon) * gold;
        b += 20 * gold;
        if (jade > .001) {
          const col = i + (j >> 2), h = curtain[col] - y;
          const beam = jade * backlight * rays[col] * (band(h, h > 0 ? 163 : 28)
            + .54 * band(h + 102 - 42 * fold, 75));
          const rim = jade * backlight * band(h, 17);
          r += 43 * beam + 26 * rim;
          g += jade * (21 * open + 8 * horizon) + 157 * beam + 46 * rim;
          b += 104 * beam + 32 * rim;
        }
        if (night > .001) {
          const trail = y - 278 + .47 * (x - 1040) + billow * .97;
          const dust = night * backlight * (1 + plume) * (band(trail, 39) + .83 * band(trail, 141));
          r += 69 * dust + 41 * night * east * horizon * distance;
          g += 55 * dust;
          b += 98 * dust + 34 * night * horizon * distance;
        }
        // Delicate high cirrus stretching in from the east.
        const streak = y - 281 + .25 * (x - 1100) + billow;
        const silk = density * backlight * band(streak, 138) * (day + dawn * .68);
        haze[k] = r + 46 * silk;
        haze[k + 1] = g + 47 * silk;
        haze[k + 2] = b + 38 * silk + 8 * zenith * day;
        haze[k + 3] = 255;
      }
    }
    shade.putImageData(filter, 0, 0);
    glow.putImageData(light, 0, 0);
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(shade.canvas, 0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(glow.canvas, 0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
  }

  // A fixed lunar texture: the moon changes position, not its surface.
  const moon = surface(128, 128);
  const face = moon.createImageData(128, 128);
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      const k = (y * 128 + x) * 4;
      const grain = noise(2.5 * x, 2.5 * y) + .32 * noise(16 * x, 16 * y);
      face.data[k] = 92; face.data[k + 1] = 127; face.data[k + 2] = 171;
      face.data[k + 3] = max(0, 79 * grain + 9 + .11 * y);
    }
  }
  moon.putImageData(face, 0, 0);

  // The same light rises from behind the distant ridge and becomes a moon.
  const ridge = new Path2D('M820 0H1340V536L1148 520 1116 519 1080 503 1059 512 1042 501 1027 504 1013 486 1001 485 977 500 966 514 951 507 932 510 926 501 899 516 880 504 820 530Z');
  function luminary(t, weights) {
    const [day, jade, night, dawn] = weights;
    if (day > .9999) return;
    const x = 1072 * day + 1125 * jade + 1035 * night + 1005 * dawn + 11 * sin(.093 * t);
    const y = 324 * day + 313 * jade + 298 * night + 461 * dawn + 12 * cos(.137 * t);
    const radius = 28 * (day + jade) + 44 * night + 56 * dawn;
    ctx.save();
    ctx.globalAlpha = max(0, min(1, 1 - day));
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius * 5.2);
    glow.addColorStop(0, 'rgba(244,247,235,' + (.78 + .22 * dawn) + ')');
    glow.addColorStop(.34, `rgb(${176 + 79 * dawn} 221 ${255 - 97 * dawn} / ${.16 + .26 * dawn})`);
    glow.addColorStop(1, '#ffd59300');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 330, y - 330, 660, 660);
    ctx.clip(ridge);
    const colour = ctx.createLinearGradient(x, y - radius, x, y + radius);
    colour.addColorStop(0, '#fffefa');
    colour.addColorStop(1, 'rgb(255 ' + (247 - 17 * dawn) + ' ' + (240 - 62 * dawn) + ')');
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, tau);
    ctx.fill();
    ctx.clip();
    ctx.globalAlpha = night + .8 * jade;
    ctx.drawImage(moon.canvas, x - radius, y - radius, radius * 2, radius * 2);
    ctx.restore();
  }

  // A single field of silver dust drifts past the moon.
  const silver = surface(844, 430);
  silver.fillStyle = '#fff9e7';
  for (let i = 0; i < 2150; i++) {
    const x = random() * 844;
    const y = 370 - .46 * x + 18 * sin(x * .021) + (random() + random() - 1) * 105;
    const radius = .4 + random() ** 5 * 1.6;
    silver.globalAlpha = (.14 + .71 * random()) * smooth(84, 340, x) * smooth(844, 706, x);
    silver.fillRect(x, y, radius, radius);
  }
  const stars = Array.from({length: 470}, () => ({
    x: 80 + random() * 1360, y: random() * 407, r: .64 + random() ** 5 * 1.65
  }));
  function constellations(t, weights) {
    const [day, jade, night] = weights;
    const weight = .22 * day + .67 * jade + night;
    ctx.save();
    const drift = sin(.16 * t);
    ctx.globalAlpha = night;
    ctx.drawImage(silver.canvas, 830 - 34 * drift, 17 * drift - 10);
    ctx.fillStyle = '#fffef2';
    for (const {x, y, r} of stars) {
      const alpha = smooth(54, 933, x) * smooth(1430, 1280, x) * smooth(411, 312, y);
      ctx.globalAlpha = weight * alpha * (.64 + .32 * sin(t * 1.8 + x));
      ctx.fillRect(x - drift * 26, y + cos(.14 * t) * 7, r, r);
    }
    const p = ((t + 1) % 8.5) / 2.3;
    if (p < 1) {
      const x = 1380 - 527 * p, y = 62 + 236 * p;
      const tail = ctx.createLinearGradient(x, y, x + 144, y - 72);
      tail.addColorStop(0, '#ffffff');
      tail.addColorStop(1, '#ffffff00');
      ctx.globalAlpha = (weight + .45 * day) * sin(p * Math.PI);
      ctx.strokeStyle = tail;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 144, y - 72);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 白云苍狗: a fleeting suggestion in the edge of the mist. The mask
  // opens through the muzzle, then erodes into horizontal brush strokes.
  const cloud = surface(768, 176), mask = surface(148, 50);
  const texture = mask.createImageData(148, 50);
  function cloudHound(t, day, pointer) {
    if (day < .001 || !clouds.naturalWidth) return;
    const p = ((t + 5) % 17) / 17;
    const amount = smooth(0, .28, p) * smooth(.85, .45, p);
    if (!amount) return;
    for (let j = 0; j < 50; j++) {
      for (let i = 0; i < 148; i++) {
        const streak = noise(i * 1.7 + t * 14, j * 5 + 9 * sin(i * .05 + .65 * t));
        const distance = Math.abs(i - 34) * .004 + .24 * smooth(19, 46, j);
        const opacity = smooth(.01, .6, amount - distance + .81 * streak);
        texture.data[(j * 148 + i) * 4 + 3] = 255 * opacity * smooth(50, 37, j);
      }
    }
    mask.putImageData(texture, 0, 0);
    cloud.clearRect(0, 0, 768, 176);
    cloud.drawImage(clouds, 0, 0, 1536, 352, 0, 0, 768, 176);
    cloud.globalCompositeOperation = 'destination-in';
    cloud.drawImage(mask.canvas, 0, 0, 768, 176);
    cloud.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = .86 * day * amount;
    ctx.drawImage(cloud.canvas, 1046 - p * 390 + pointer.x * 10, 198 + p * 147 + 12 * sin(t * .59), 516, 118.25);
    ctx.globalAlpha = 1;
  }

  // Three separate cloud formations share a transparent atlas. Vary the
  // depths and speeds, never the proportions. Each pass fades at both ends.
  function drift(t, pointer, weights) {
    if (!clouds.naturalWidth) return;
    const wind = t + pointer.x * .65;
    const [day, jade, night, dawn] = weights;
    const sunlit = .85 * day + .28 * jade + .18 * night + .76 * dawn;
    function strip(row, x, y, width, alpha) {
      ctx.globalAlpha = alpha;
      ctx.drawImage(clouds, 0, row, 1536, 336, x, y, width, width * 336 / 1536);
    }
    for (let i = 0; i < 2; i++) {
      const p = ((wind + 18 * i + 9) % 36) / 36;
      const envelope = sin(Math.PI * p) ** 2;
      strip(355, 821 - p * 910, 230 + 93 * p, 570, .32 * envelope * sunlit);
      strip(688, 450 - p * 688, 485 + 96 * p, 641, .39 * envelope);
    }
    strip(688, 716 + 46 * cos(.26 * wind), 271 + 29 * sin(.32 * t), 600, .56 * sunlit);
    strip(688, 231 + 127 * sin(.25 * wind), 637 + 25 * cos(.34 * t), 574, .27);
    ctx.globalAlpha = 1;
  }

  // A distant flock: the nearer wings flex ahead of their tips.
  const flight = [[0, 0, 14], [37, -11, 10], [72, -29, 9], [102, -34, 6],
                  [41, 21, 11], [63, 35, 8], [114, 53, 6]];
  function geese(t, strength) {
    const p = ((t + 16) % 32) / 32;
    const x = 1358 - 747 * p;
    const y = 369 + 44 * sin(p * 3.6) + 21 * sin(p * 7);
    ctx.fillStyle = '#0e274a';
    ctx.globalAlpha = strength * smooth(.02, .27, p) * smooth(.97, .74, p);
    flight.forEach(([dx, dy, size], i) => {
      const beat = t * (2.25 + i * .07) + i * 2.5;
      const wing = .38 * sin(beat);
      const tip = .51 * sin(beat - .54);
      ctx.save();
      ctx.translate(x + dx + i * sin(.54 * t + i), y + dy + 6 * cos(t + i));
      ctx.scale(size * .77, size * .77);
      ctx.rotate(.12 * cos(beat * .36));
      ctx.beginPath();
      ctx.moveTo(-1, tip * .87 - .15);
      ctx.quadraticCurveTo(-.53, wing - .34, 0, 0);
      ctx.quadraticCurveTo(.39, wing - .5, 1, tip - .2);
      ctx.quadraticCurveTo(.45, wing - .26, .03, .13);
      ctx.quadraticCurveTo(-.5, wing - .1, -1, tip * .87 - .15);
      ctx.fill();
      ctx.restore();
    });
    ctx.globalAlpha = 1;
  }

  // Only new grass tips bend in the wind. Don't warp the painted ledge.
  const grass = [];
  for (const [x, y, height] of [[995, 784, 84], [1528, 735, 69], [1580, 737, 99], [1374, 892, 103]]) {
    for (let i = 0; i < 9; i++) {
      grass.push({x: x + 37 * random(), y, h: height * (.42 + .68 * random()), lean: 12 + 53 * random()});
    }
  }
  function wind(t, weights) {
    const warm = weights[0] + weights[3];
    ctx.save();
    ctx.lineCap = 'round';
    for (const {x, y, h, lean} of grass) {
      const gust = 9 * sin(t * 2.7 + x * .011) + 4 * sin(t * 5.3 + lean);
      const tip = x + lean + gust;
      const top = y - h + .55 * gust;
      const blade = ctx.createLinearGradient(x, y, tip, top);
      blade.addColorStop(0, '#07162ce0');
      blade.addColorStop(.6, '#28415bbc');
      blade.addColorStop(1, `rgba(${128 + 127 * warm},205,${255 - 120 * warm},.84)`);
      ctx.strokeStyle = blade;
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 19, top + 14, tip, top);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Mirror the existing ambience switch on the bear's headphones.
  function headphones(t, playing) {
    const phase = t * tau / 1.36;
    ctx.save();
    ctx.translate(1272.7, 524.8);
    ctx.rotate(.34);
    ctx.globalCompositeOperation = 'lighter';
    const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, 27);
    halo.addColorStop(0, '#36edff');
    halo.addColorStop(1, '#008dff00');
    ctx.fillStyle = halo;
    ctx.globalAlpha = playing ? .42 + .21 * cos(phase) : .14 + .06 * sin(t * 1.72);
    ctx.fillRect(-27, -27, 54, 54);
    if (playing) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#88fff8';
      for (let i = -2; i <= 2; i++) {
        const h = 2 + 7 * (.5 + .5 * sin(phase * 2 + i * 1.53));
        ctx.fillRect(i * 2.1 - .7, -h / 2, 1.4, h);
      }
    }
    ctx.restore();
  }

  return (time, weights, pointer, playing) => {
    const [day, , , dawn] = weights;
    ctx.setTransform(ctx.canvas.width / W, 0, 0, ctx.canvas.height / H, 0, 0);
    ctx.drawImage(range, 0, 0);
    drift(time, pointer, weights);
    air(time, weights, pointer);
    constellations(time, weights);
    luminary(time, weights);
    cloudHound(time, day, pointer);
    geese(time, .89 * day + .82 * dawn);
    wind(time, weights);
    headphones(time, playing);
  };
};
