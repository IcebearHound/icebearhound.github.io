// A single sheet of xuan paper. Colour, mist and light change continuously;
// the mountains, pine and two companions are never displaced or cross-faded.
const createInkSky = (ctx, paper, vapour) => {
  const W = paper.naturalWidth, H = paper.naturalHeight;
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

  // A stationary source of broken ink edges. Sample between texels so the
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

  // Only the fluid washes are low resolution. The fine brushwork, sun and
  // flying geese are painted at the full display scale.
  const cell = 5, left = 352;
  const cols = Math.ceil((W - left) / cell), rows = Math.ceil(H / cell);
  const sky = surface(cols, rows), mist = surface(cols, rows);
  const skyPixels = sky.createImageData(cols, rows);
  const fogPixels = mist.createImageData(cols, rows);
  const curtain = new Float32Array(cols + 64);
  const light = new Float32Array(cols + 64);
  function washes(t, weights, pointer) {
    const [day, jade, night, dawn] = weights;
    const inkR = 34 * day + 211 * jade + 228 * night + 2 * dawn;
    const inkG = 20 * day + 161 * jade + 201 * night + 83 * dawn;
    const inkB = 8 * day + 147 * jade + 169 * night + 102 * dawn;
    const fogR = jade * 100 + night * 127;
    const fogG = jade * 46 + night * 100 + dawn * 25;
    const fogB = jade * 28 + night * 72 + dawn * 46;
    const breeze = t + pointer.x * .6;
    if (jade > .001) {
      for (let i = 0; i < curtain.length; i++) {
        const x = left + i * cell;
        const wave = x * .009 + 1.3 * sin(x * .005 - .72 * t) + .58 * t;
        const curl = noise(.44 * x + t * 18, 27);
        curtain[i] = 242 + 59 * sin(wave) - .183 * (x - 1160) + 24 * curl;
        light[i] = .9 + .31 * curl + .22 * noise(x * 2 + t * 53, 83);
      }
    }
    const colour = skyPixels.data, veil = fogPixels.data;
    for (let j = 0; j < rows; j++) {
      const y = j * cell;
      const bottom = smooth(813, 675, y);
      const edge = 1.55 * max(0, 237 - y) + .25 * max(0, y - 250);
      const pine = smooth(325, 507, y);
      const ledge = smooth(551, 610, y);
      for (let i = 0; i < cols; i++) {
        const x = left + i * cell, k = (j * cols + i) * 4;
        const fold = noise(.12 * x + 4.25 * breeze, .24 * y + .68 * t);
        const plume = noise(.23 * x + 10.6 * breeze + fold * 34, .92 * y + fold * 46 + 1.2 * t);
        const curl = noise(.49 * x + 28 * breeze + 14 * plume, 2.3 * y + 39 * fold + 19 * plume);
        const billow = 65 * fold + 42 * plume + 14 * curl + 8 * pointer.y;
        const spread = smooth(624, 1115, x - edge + 164 * fold + 56 * plume);
        const pigment = spread * (.27 + .73 * smooth(750, 200, y + 1.4 * billow));
        const opacity = pigment * (1 - .21 * fold - .084 * plume);
        let r = 255 - inkR * opacity;
        let g = 255 - inkG * opacity;
        let b = 255 - inkB * opacity;

        if (jade > .001 && y < 545) {
          const col = i + (j >> 2), h = curtain[col] - y;
          const ray = jade * pigment * light[col] * (
            band(h, h > 0 ? 149 : 28) + .61 * band(h + 93 - 39 * fold, 63));
          const rim = jade * pigment * band(h, 18);
          r += 52 * ray + 32 * rim; g += 123 * ray + 39 * rim; b += 90 * ray + 28 * rim;
        }
        if (night > .001) {
          const nebula = y - 290 + .46 * (x - 1024) + billow * .93;
          const dust = night * pigment * (1 + .82 * plume) * (band(nebula, 29) + .64 * band(nebula, 108));
          r += 51 * dust; g += 56 * dust; b += 66 * dust;
        }
        colour[k] = r; colour[k + 1] = g; colour[k + 2] = b; colour[k + 3] = 255;

        // Three depths of cloud follow the valleys, through the sun and in
        // front of the distant ridges, but behind the pine and the ledge.
        const slope = y + .225 * (x - 1010) + billow;
        const valley = band(slope - 441, 105) + band(slope - 604, 136);
        const stream = band(y - 253 + .04 * (x - 1000) + billow * .55, 42);
        const near = band(y - 697 + billow * .92, 96);
        const depth = (1 - pine * smooth(1110, 1370, x)) * (1 - ledge * smooth(837, 1110, x));
        const density = smooth(-.36, .32, plume + .5 * curl + .23 * fold);
        const fog = valley * (.11 + .85 * density) + stream * .8 * density + near * .7 * density;
        const shade = (1 - density) * 53 + 16 * fold;
        veil[k] = 254 - fogR * spread - shade;
        veil[k + 1] = 250 - fogG * spread - .76 * shade;
        veil[k + 2] = 243 - fogB * spread - .5 * shade;
        veil[k + 3] = 255 * fog * bottom * depth * smooth(465, 872, x);
      }
    }
    sky.putImageData(skyPixels, 0, 0);
    mist.putImageData(fogPixels, 0, 0);
  }

  // A ragged brush edge rather than a geometric sticker. Keep its grain
  // constant while the same disc travels from vermilion sun to silver moon.
  const disc = new Path2D();
  for (let i = 0; i <= 450; i++) {
    const a = i * tau / 450;
    const r = 1 + random() * .016 + .006 * cos(23 * a);
    disc.lineTo(cos(a) * r, sin(a) * r);
  }
  disc.closePath();
  const flecks = new Path2D();
  for (let i = 0; i < 1150; i++) {
    const y = random() * 2 - 1;
    flecks.rect(random() * 2 - 1, y, random() * .09, .007);
  }
  // The far ridge covers the lower limb as the sun moves down at dawn.
  const ridge = new Path2D('M820 0H1250V370L1136 361L1112 351L1080 346L1075 350L1055 344L1047 339L1031 335L1017 338L1012 343L1001 347L994 346L988 347L986 353L974 360L964 363L959 360L950 363L938 375L932 388L920 402L900 405L887 407L850 424H820Z');
  function luminary(t, weights) {
    const [day, jade, night, dawn] = weights;
    const x = 1028 * day + 1145 * jade + 1068 * night + 999 * dawn + 11 * sin(.105 * t);
    const y = 221 * day + 181 * jade + 196 * night + 308 * dawn + 13 * cos(.154 * t);
    const radius = 51 * day + 31 * jade + 53 * night + 65 * dawn;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius * 4.2);
    glow.addColorStop(0, 'rgba(255,243,198,' + (.13 + .51 * (night + dawn)) + ')');
    glow.addColorStop(.36, 'rgba(255,221,166,' + (.18 * night + .42 * dawn) + ')');
    glow.addColorStop(1, '#ffd29300');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 320, y - 320, 640, 640);
    ctx.save();
    ctx.clip(ridge);
    ctx.translate(x, y);
    ctx.scale(radius, radius);
    ctx.clip(disc);
    const r = 211 * day + 229 * jade + 255 * (night + dawn);
    const g = 65 * day + 254 * (jade + night) + 198 * dawn;
    const b = 42 * day + 255 * (jade + night) + 109 * dawn;
    const pigment = ctx.createLinearGradient(-.2, -1, .16, 1);
    pigment.addColorStop(0, `rgb(${r - day * 19} ${g} ${b})`);
    pigment.addColorStop(1, `rgb(${r + 24} ${g + 48} ${b + 33})`);
    ctx.fillStyle = pigment;
    ctx.fillRect(-1.04, -1.04, 2.08, 2.08);
    ctx.fillStyle = '#fff4d923';
    ctx.fill(flecks);
    ctx.restore();
  }

  // Spatter the silver dust once, then let the whole wash sail past the moon.
  const silver = surface(844, 430);
  silver.fillStyle = '#fff9e7';
  for (let i = 0; i < 2150; i++) {
    const x = random() * 844;
    const y = 370 - .46 * x + 18 * sin(x * .021) + (random() + random() - 1) * 105;
    const radius = .4 + random() ** 5 * 1.6;
    silver.globalAlpha = (.14 + .71 * random()) * smooth(84, 340, x) * smooth(844, 706, x);
    silver.fillRect(x, y, radius, radius);
  }
  const stars = Array.from({length: 360}, () => ({
    x: 733 + random() * 934, y: random() * 345, r: .64 + random() ** 5 * 1.65
  }));
  function constellations(t, weight) {
    if (weight < .001) return;
    ctx.save();
    const drift = sin(.16 * t);
    ctx.globalAlpha = weight;
    ctx.drawImage(silver.canvas, 830 - 34 * drift, 17 * drift - 10);
    ctx.fillStyle = '#fffef2';
    for (const {x, y, r} of stars) {
      const alpha = smooth(854, 1190, x) * smooth(385, 260, y);
      ctx.globalAlpha = weight * alpha * (.64 + .32 * sin(t * 1.8 + x));
      ctx.fillRect(x - drift * 26, y + cos(.14 * t) * 7, r, r);
    }
    const p = (t % 7) / 2.2;
    if (p < 1) {
      const x = 1330 - 450 * p, y = 88 + 226 * p;
      const tail = ctx.createLinearGradient(x, y, x + 144, y - 72);
      tail.addColorStop(0, '#ffffff');
      tail.addColorStop(1, '#ffffff00');
      ctx.globalAlpha = weight * sin(p * Math.PI);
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
  const cloud = surface(444, 148), mask = surface(148, 50);
  const texture = mask.createImageData(148, 50);
  function cloudHound(t, day, pointer) {
    if (day < .001 || !vapour.naturalWidth) return;
    const p = ((t + 5) % 17) / 17;
    const amount = smooth(0, .28, p) * smooth(.85, .45, p);
    if (!amount) return;
    for (let j = 0; j < 50; j++) {
      for (let i = 0; i < 148; i++) {
        const streak = noise(i * 1.7 + t * 14, j * 5 + 9 * sin(i * .05 + .65 * t));
        const distance = Math.abs(i - 35) * .005 + .55 * smooth(18, 46, j);
        const opacity = smooth(.01, .6, amount - distance + .81 * streak);
        texture.data[(j * 148 + i) * 4 + 3] = 255 * opacity * smooth(48, 23, j);
      }
    }
    mask.putImageData(texture, 0, 0);
    cloud.clearRect(0, 0, 444, 148);
    cloud.drawImage(vapour, 0, 0, 444, 148);
    cloud.globalCompositeOperation = 'destination-in';
    cloud.drawImage(mask.canvas, 0, 0, 444, 148);
    cloud.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = .86 * day * amount;
    ctx.drawImage(cloud.canvas, 1072 - p * 375 + pointer.x * 7, 244 + p * 117 + 11 * sin(t * .59), 522, 174);
    ctx.globalAlpha = 1;
  }

  // A formation of brush marks: the nearer wings flex ahead of their tips.
  const flight = [[0, 0, 14], [37, -11, 10], [72, -29, 9], [102, -34, 6],
                  [41, 21, 11], [63, 35, 8], [114, 53, 6]];
  function geese(t, strength) {
    const p = ((t + 16) % 32) / 32;
    const x = 1488 - 1250 * p;
    const y = 161 + 49 * sin(p * 3.6) + 13 * sin(p * 7);
    ctx.fillStyle = '#172226';
    ctx.globalAlpha = strength * smooth(.02, .27, p) * smooth(.97, .74, p);
    flight.forEach(([dx, dy, size], i) => {
      const beat = t * (2.25 + i * .07) + i * 2.5;
      const wing = .38 * sin(beat);
      const tip = .51 * sin(beat - .54);
      ctx.save();
      ctx.translate(x + dx + i * sin(.54 * t + i), y + dy + 6 * cos(t + i));
      ctx.scale(size, size);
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

  return (time, weights, pointer) => {
    const [day, jade, night, dawn] = weights;
    ctx.setTransform(ctx.canvas.width / W, 0, 0, ctx.canvas.height / H, 0, 0);
    washes(time, weights, pointer);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, W, H);
    ctx.drawImage(sky.canvas, left, 0, cols * cell, rows * cell);
    constellations(time, night + .32 * jade);
    luminary(time, weights);
    geese(time, .92 * day + .74 * dawn);
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(paper, 0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    cloudHound(time, day, pointer);
    ctx.drawImage(mist.canvas, left, 0, cols * cell, rows * cell);
  };
};
