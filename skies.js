// The mountains, sky and near ledge are separate planes. All coordinates
// are in the original 1672 × 941 composition, never in viewport pixels.
const createCloudSky = (ctx, range, pair, hound) => {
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

  // Atmospheric transmission and scattered light are low-frequency fields.
  // Tint the original painting through them instead of resampling its edges.
  const cols = 232, rows = 131;
  const shade = surface(cols, rows), glow = surface(cols, rows);
  const filter = shade.createImageData(cols, rows), light = glow.createImageData(cols, rows);
  const curtain = new Float32Array(cols + rows), rays = new Float32Array(cols + rows);
  function air(t, weights) {
    const [eclipse, jade, night, dawn] = weights;
    if (jade > .001) {
      for (let i = 0; i < curtain.length; i++) {
        const x = i * W / cols;
        const curl = noise(.43 * x + 23 * t, 27);
        const wave = .009 * x + 1.55 * sin(.005 * x - .67 * t) + .85 * t;
        curtain[i] = 257 + 88 * sin(wave) - .23 * (x - 1160) + 27 * curl;
        rays[i] = 1 + .4 * curl + .48 * noise(x * 1.8 + 32 * t, 83);
      }
    }
    const base = filter.data, haze = light.data;
    for (let j = 0; j < rows; j++) {
      const y = j * H / rows;
      const sky = smooth(605, 493, y);
      const cloudSea = smooth(555, 650, y);
      const ambient = smooth(18, 550, y);
      const veil = .64 * night + .44 * jade + .2 * eclipse;
      for (let i = 0; i < cols; i++) {
        const x = i * W / cols, k = (j * cols + i) * 4;
        const distance = smooth(335, 930, x) * smooth(1572, 1430, x + .17 * (y - 260));
        const open = sky * distance;
        const wind = y + .34 * (x - 1090);
        const fold = noise(.115 * x - 7 * t, .27 * wind + 2 * t);
        const plume = noise(.26 * x - 16 * t + 21 * fold, .86 * wind + 43 * fold + t);
        const curl = noise(.61 * x - 37 * t + 23 * plume, 1.7 * wind + 56 * fold + 16 * plume);
        const gust = 66 * fold + 31 * plume + 15 * curl;
        const horizon = band(y - 580 + .32 * gust, 283);
        const density = smooth(-.46, .46, plume + .5 * curl + .26 * fold);
        const stream = wind + gust;
        const fog = (.04 + .81 * density) * cloudSea * smooth(193, 876, x)
          * (band(stream - 654, 91) + .81 * band(stream - 807, 111));
        const trans = 255 * (1 - fog);
        const fire = dawn * distance * (.37 + .63 * horizon);
        const dim = 1 - veil * (.53 + .47 * sky) - .13 * (1 - ambient);
        base[k] = trans * (dim - .26 * jade + .28 * dawn);
        base[k + 1] = trans * (dim - .17 * night - .22 * dawn - .11 * eclipse);
        base[k + 2] = trans * (1 - .43 * night - .31 * jade - .18 * dawn - .56 * fire - .13 * eclipse);

        const trail = wind - 331 + gust;
        const silk = open * density * band(trail, 229);
        const ember = eclipse * distance * (.23 + .77 * density) * band(y - 565 + gust * .7, 91);
        let r = fog * (159 - night * 89 - jade * 102) + 235 * fire + 93 * ember + 24 * silk;
        let g = fog * (198 - night * 115 - jade * 44 - dawn * 76) + 53 * fire + 29 * ember + 43 * silk;
        let b = fog * (255 - night * 110 - jade * 60 - dawn * 174) + 62 * silk + 10 * horizon;
        if (jade > .001) {
          // Interpolate oblique curtains to avoid stair steps as the wind turns.
          const column = i + j * .23, a = floor(column), mix = column - a;
          const h = curtain[a] * (1 - mix) + curtain[a + 1] * mix - y;
          const stripe = rays[a] * (1 - mix) + rays[a + 1] * mix;
          const beam = jade * open * stripe * (band(h, h > 0 ? 205 : 27)
            + .49 * band(h + 118 - 51 * fold, 73));
          const rim = jade * open * band(h, 18);
          r += 26 * beam + 35 * rim;
          g += jade * (16 * open + 12 * horizon) + 178 * beam + 50 * rim;
          b += 110 * beam + 36 * rim;
        }
        if (night > .001) {
          const axis = trail + .23 * (x - 1100) + 26 * fold;
          const dust = night * open * (1 + plume) * (band(axis, 48) + .94 * band(axis, 186));
          r += 86 * dust + 63 * night * horizon * distance;
          g += 56 * dust + 6 * night * horizon;
          b += 123 * dust + 43 * night * horizon * distance;
        }
        haze[k] = r; haze[k + 1] = g; haze[k + 2] = b;
        haze[k + 3] = base[k + 3] = 255;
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

  function disc(radius, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, tau);
    ctx.fill();
  }
  function bloom(x, y, radius, colour) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, colour);
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
  }

  // Two slowly counter-rotating passes of the same turbulent corona.
  // Generate the filaments once, not hundreds of thousands of times per frame.
  const corona = surface(608, 608);
  const fire = corona.createImageData(608, 608);
  for (let y = -304; y < 304; y++) {
    for (let x = -304; x < 304; x++) {
      const k = ((304 + y) * 608 + 304 + x) * 4;
      const r = Math.sqrt(x * x + y * y);
      const d = r - 156;
      if (d < -6 || d >= 148) continue;
      const u = 214 * x / r, v = 214 * y / r;
      const swirl = noise(u + .51 * d, v + .28 * d);
      const knots = noise(4 * x + 20 * swirl, 4 * y - 12 * swirl);
      const gas = max(.05, .52 + swirl + .47 * knots);
      const rays = gas * band(d, 146) * .29 + gas * band(d, 71 * gas + 19);
      const heat = band(d, 3.5 + gas * 14) + .71 * band(d, 5);
      fire.data[k] = 255;
      fire.data[k + 1] = 34 + 48 * heat + 87 * band(d, 4);
      fire.data[k + 2] = 14 + 12 * heat + 100 * band(d, 2);
      fire.data[k + 3] = 193 * rays + 186 * heat;
    }
  }
  corona.putImageData(fire, 0, 0);

  const moon = surface(230, 230);
  const face = moon.createImageData(230, 230);
  for (let y = 0; y < 230; y++) {
    for (let x = 0; x < 230; x++) {
      const k = (y * 230 + x) * 4;
      const grain = noise(.68 * x + 42, .87 * y + 19) + .65 * noise(2.1 * x, 2.1 * y) + .31 * noise(11 * x, 11 * y);
      face.data[k] = 64; face.data[k + 1] = 79; face.data[k + 2] = 165;
      face.data[k + 3] = max(0, 86 * grain + 10 + .17 * y);
    }
  }
  moon.putImageData(face, 0, 0);

  // One celestial body changes altitude, scale, phase and colour over all four
  // scenes. The silhouette is clipped to the painted horizon at daybreak.
  function luminary(t, weights, crop) {
    const [eclipse, jade, night, dawn] = weights;
    const x = 1058 * eclipse + 1165 * jade + 1042 * night + 1097 * dawn + 8 * sin(.22 * t);
    const y = (317 + 20 * crop) * eclipse + 272 * jade + 306 * night + 549 * dawn + 7 * sin(.14 * t);
    const radius = (147 - 25 * crop) * eclipse + 52 * jade + 87 * night + 104 * dawn;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(radius / 156, radius / 156);
    const horizon = (585 - y) * 156 / radius;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 1 - eclipse;
    bloom(0, 0, 464, 'rgba(153,181,255,.43)');
    bloom(0, 0, 285, 'rgba(215,251,255,.62)');
    ctx.globalAlpha = dawn;
    bloom(0, 6, 670, 'rgba(255,95,36,.67)');
    ctx.globalAlpha = eclipse;
    ctx.save();
    ctx.rotate(t * .084);
    ctx.drawImage(corona.canvas, -304, -304);
    ctx.rotate(-t * .174 + 1.63);
    ctx.globalAlpha = (.57 + .18 * cos(t * 1.61)) * eclipse;
    ctx.drawImage(corona.canvas, -304, -304);
    ctx.restore();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.beginPath();
    ctx.rect(-160, -160, 320, 160 + horizon);
    ctx.clip();
    const white = ctx.createLinearGradient(-31, -156, 15, 156);
    white.addColorStop(0, '#fffffa');
    white.addColorStop(1, 'rgb(' + (180 + 75 * dawn) + ' 222 ' + (255 - 128 * dawn) + ')');
    disc(156, white);
    ctx.clip();
    ctx.globalAlpha = night + jade * .36;
    ctx.drawImage(moon.canvas, -156, -156, 312, 312);
    const dark = ctx.createRadialGradient(-32, -42, 18, 0, 0, 157);
    dark.addColorStop(0, '#040610');
    dark.addColorStop(.67, '#090e20');
    dark.addColorStop(.93, '#141b37');
    dark.addColorStop(1, 'rgb(' + (27 + 38 * eclipse) + ' 38 ' + (66 - 12 * eclipse) + ')');
    ctx.globalAlpha = eclipse + jade * .93;
    ctx.translate(-44 * jade, -17 * jade);
    disc(154.15 + 7 * jade, dark);
    ctx.restore();

    // A moving bead of light on the rim, caught in the ice crystals.
    const angle = .21 + .82 * sin(.46 * t);
    const pulse = (.5 + .5 * cos(t * 1.34)) ** 6;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = eclipse * (.65 + .35 * pulse);
    ctx.translate(155 * cos(angle), 155 * sin(angle));
    bloom(0, 0, 103, 'rgba(255,60,17,.66)');
    bloom(0, 0, 40, '#ff7e39');
    bloom(0, 0, 15, '#fff5d5');
    ctx.scale(1, .018);
    bloom(0, 0, 97 + 138 * pulse, '#ff9163');
    ctx.scale(1, .35);
    bloom(0, 0, 138 + 109 * pulse, '#fff6dd');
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
  const stars = Array.from({length: 610}, () => ({
    x: 80 + random() * 1360, y: random() * 519, r: .64 + random() ** 5 * 1.65
  }));
  function constellations(t, weights) {
    const [eclipse, jade, night] = weights;
    const weight = .07 * eclipse + .67 * jade + night;
    ctx.save();
    const drift = sin(.16 * t);
    ctx.globalAlpha = night;
    ctx.drawImage(silver.canvas, 744 - 34 * drift, 41 + 17 * drift);
    ctx.fillStyle = '#fffef2';
    for (const {x, y, r} of stars) {
      const alpha = smooth(54, 933, x) * smooth(1430, 1280, x) * smooth(517, 351, y);
      ctx.globalAlpha = weight * alpha * (.64 + .32 * sin(t * 1.8 + x));
      ctx.fillRect(x - drift * 26, y + cos(.14 * t) * 7, r, r);
    }
    const p = ((t + 2) % 6.7) / 1.36;
    if (p < 1) {
      const x = 1380 - 527 * p, y = 62 + 236 * p;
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

  // 白云苍狗. A front of vapour first gathers into a muzzle, crosses the
  // dark disc, then shears apart from the trailing edge. No looping sprite.
  const cloud = surface(768, 384), mask = surface(168, 84);
  const texture = mask.createImageData(mask.canvas.width, mask.canvas.height);
  function cloudHound(t, strength, pointer, crop) {
    if (strength < .001 || !hound.complete || !hound.naturalWidth) return;
    const p = (t + 4.3) % 17;
    const amount = smooth(0, 4, p) * smooth(15.2, 8, p);
    if (!amount) return;
    const {width, height} = texture;
    for (let j = 0; j < height; j++) {
      for (let i = 0; i < width; i++) {
        const u = i / width, v = j / height;
        const wave = noise(u * 252 - t * 15, v * 293 - t);
        const streak = noise(u * 451 - t * 27, v * 808 + wave * 19);
        const distance = .62 * (1 - u) + .36 * smooth(.57, .88, v);
        const reveal = smooth(.04, .92, amount - distance + .53 * wave + .56 * streak);
        const feather = smooth(.3, .79, u) * smooth(.93, .48, v);
        texture.data[(j * width + i) * 4 + 3] = 255 * feather * reveal;
      }
    }
    mask.putImageData(texture, 0, 0);
    cloud.globalCompositeOperation = 'copy';
    cloud.drawImage(hound, 0, 0, 768, 384);
    cloud.globalCompositeOperation = 'destination-in';
    cloud.drawImage(mask.canvas, 0, 0, 768, 384);
    const x = 151 + 19 * p + 7 * pointer.x;
    const y = 75 + 24 * crop + 14 * sin(t * .54) + 2.2 * p;
    ctx.save();
    ctx.globalAlpha = .61 * strength * amount;
    ctx.drawImage(cloud.canvas, x, y, 880, 440);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = strength * smooth(.76, .99, amount) * (.63 + .31 * cos(t * 1.34));
    ctx.translate(x + 756, y + 222);
    ctx.rotate(.59);
    ctx.scale(1, .36);
    bloom(0, 0, 20, '#e0faff');
    ctx.restore();
  }

  // Stretch a brush of mist along the wind, not the painting underneath.
  // The high pass occasionally veils the disc; the lower passes cross the
  // mountain silhouettes. Their envelopes vanish before they wrap.
  const mist = surface(704, 192);
  const stroke = mist.createImageData(704, 192);
  for (let j = 0; j < 192; j++) {
    for (let i = 0; i < 704; i++) {
      const k = 4 * (j * 704 + i);
      const flow = noise(.31 * i, .54 * j);
      const wisp = noise(.93 * i + 24 * flow, 3.2 * j + 51 * flow);
      const grain = noise(2.5 * i + 19 * wisp, 7 * j);
      const edge = band(i - 352, 352) * band(j - 96 - 34 * flow, 63);
      const alpha = edge * smooth(-.5, .7, .85 * flow + wisp + .41 * grain);
      stroke.data[k] = 166;
      stroke.data[k + 1] = 202;
      stroke.data[k + 2] = 248;
      stroke.data[k + 3] = 255 * alpha;
    }
  }
  mist.putImageData(stroke, 0, 0);

  function veils(t, weights) {
    const [eclipse, jade, night, dawn] = weights;
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const p = ((t + i * 10 + 5) % 30) / 30;
      const upper = 492 + 1107 * p;
      ctx.save();
      ctx.translate(upper, 494 - 231 * p + 41 * sin(i * 3 + .42 * t));
      ctx.rotate(-.18);
      ctx.globalAlpha = sin(p * Math.PI) ** 2 * (.37 * eclipse + .22 * jade + .53 * night + .3 * dawn);
      ctx.drawImage(mist.canvas, -589, -92, 1178, 184);
      ctx.restore();
      ctx.save();
      ctx.translate(200 + 1291 * p, 1020 - 453 * p + 36 * sin(.31 * t + i));
      ctx.rotate(-.34);
      ctx.globalAlpha = (.58 - .19 * night - .12 * jade) * sin(p * Math.PI) ** 2;
      ctx.drawImage(mist.canvas, -603, -179, 1206, 358);
      ctx.restore();
    }
    ctx.restore();
  }

  // Short trails at different depths. The same gust lifts sparks, snow and ash
  // from the valley; the near ones occasionally cross the ledge.
  const motes = Array.from({length: 102}, () => ({
    x: random(), y: random(), depth: random() ** 3, phase: random() * tau
  }));
  function spindrift(t, weights, near) {
    const [eclipse, jade, night, dawn] = weights;
    const heat = eclipse + dawn;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgb(' + (149 + 106 * heat) + ' ' + (216 - 142 * eclipse - 78 * dawn) + ' ' + (255 - 225 * heat) + ')';
    for (const {x, y, depth, phase} of motes) {
      if ((depth > .69) !== near) continue;
      const age = (x + t * (.052 + .27 * depth)) % 1;
      const u = 291 + age * 1400;
      const v = 640 + 530 * y - 535 * age + 31 * sin(phase + age * 7);
      const opacity = (.24 + .74 * sin(t * 3.8 + phase) ** 2) * sin(Math.PI * age);
      ctx.globalAlpha = opacity * (.5 + .48 * heat + .23 * jade - .24 * night);
      const size = .47 + 1.25 * depth;
      const length = size * (2 + (3 + sin(phase)) * 6 * depth * heat);
      ctx.beginPath();
      ctx.moveTo(u - length, v + .42 * length);
      ctx.lineTo(u, v - size);
      ctx.lineTo(u + 3, v - 1);
      ctx.lineTo(u, v + size);
      ctx.fill();
    }
    ctx.restore();
  }

  // Replace just the loose ends beyond the knot. Keep the two separate
  // folds attached to the painted neck, even at the peak of a gust.
  const ledge = surface(pair.naturalWidth, pair.naturalHeight);
  ledge.drawImage(pair, 0, 0);
  ledge.scale(pair.naturalWidth / 1536, pair.naturalHeight / 1024);
  ledge.globalCompositeOperation = 'destination-out';
  ledge.fill(new Path2D('M499 349L541 329H617V414H526L508 389L499 371Z'));

  // Sunlight and moonlight trace the same silhouette. Build the two feathered
  // rims once from the plate's alpha rather than clipping a full frame per tick.
  function backlight(colour) {
    const rim = surface(pair.naturalWidth, pair.naturalHeight);
    rim.drawImage(ledge.canvas, 0, 0);
    rim.globalCompositeOperation = 'destination-out';
    rim.globalAlpha = .5;
    for (const d of [3, 8, 17]) rim.drawImage(ledge.canvas, d, .48 * d);
    rim.globalAlpha = 1;
    rim.drawImage(ledge.canvas, 33, 16);
    rim.globalCompositeOperation = 'source-in';
    rim.fillStyle = colour;
    rim.fillRect(0, 0, pair.naturalWidth, pair.naturalHeight);
    return rim.canvas;
  }
  const ember = backlight('#ff9d62'), ice = backlight('#86e8ff');

  function scarf(t, tail) {
    const phase = 4.5 * t + tail * 1.3 + .69 * sin(t * 2);
    const gust = 1 + .28 * sin(2 * t);
    const bend = 13 * sin(phase) * gust;
    const tip = (tail ? 26 : -20) + 27 * sin(phase - 2.9) * gust + 7 * sin(phase * 2.1);
    const length = (tail ? 109 : 165) + 12 * sin(phase - .85);
    const fold = tail * 22 + 6 - bend;
    const shade = ctx.createLinearGradient(0, 0, length, 0);
    shade.addColorStop(0, '#751818');
    shade.addColorStop(.34, '#bc2719');
    shade.addColorStop(.67, '#a31b14');
    shade.addColorStop(1, '#ff5532');
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(42, bend, 74, fold - 21, length, tip);
    ctx.quadraticCurveTo(length - 46, tip + 8, length * .57, fold + 5);
    ctx.bezierCurveTo(51, fold + 18, 20, bend + 24, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#ff4d22';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(42, bend, 74, fold - 21, length, tip);
    ctx.bezierCurveTo(74, fold - 11, 46, bend + 6, 0, 0);
    ctx.fill();
  }

  // Anchor the foreground accents in the original drawing units.
  function watchers(t, pointer, playing, weights) {
    const [eclipse, jade, night, dawn] = weights;
    ctx.save();
    ctx.translate(879 + 9 * pointer.x + 2 * sin(.21 * t), 419 + 5 * pointer.y + 1.8 * sin(.29 * t));
    ctx.scale(.528, .528);
    ctx.drawImage(ledge.canvas, 0, 0, 1536, 1024);
    ctx.globalAlpha = (.12 + .05 * cos(1.34 * t)) * eclipse + .7 * dawn;
    ctx.drawImage(ember, 0, 0, 1536, 1024);
    ctx.globalAlpha = .55 * jade + .28 * night;
    ctx.drawImage(ice, 0, 0, 1536, 1024);
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(495, 361);
    scarf(t, 1);
    ctx.translate(0, -6);
    scarf(t, 0);
    ctx.restore();

    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = .4 * dawn;
    bloom(286, 317, 607, '#ff932c');
    ctx.globalAlpha = .16 * jade + .23 * night;
    bloom(429, 280, 770, '#377bf8');
    ctx.translate(763, 105);
    ctx.rotate(.29);
    const beat = t * tau / 1.36;
    ctx.globalAlpha = playing ? .77 + .22 * cos(beat) : .32 + .09 * sin(t * 2.4);
    bloom(0, 0, 58, '#ff2f12');
    if (playing) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffefdc';
      for (let i = -2; i <= 2; i++) {
        const h = 6 + 14 * (.5 + .5 * sin(beat * 2 + i * 1.53));
        ctx.fillRect(i * 5.3 - 1.5, -h / 2, 3, h);
      }
    }
    ctx.restore();
  }

  return (t, weights, pointer, playing, crop) => {
    ctx.setTransform(ctx.canvas.width / W, 0, 0, ctx.canvas.height / H, 0, 0);
    // A uniform, slow push into the valley, in counterpoint to the ledge.
    const push = smooth(0, 2.6, t);
    const zoom = 1 + push * (.03 + .013 * sin(.25 * t));
    ctx.save();
    ctx.translate(W / 2 - pointer.x * 7 * push, H / 2 - pointer.y * 5 * push);
    ctx.scale(zoom, zoom);
    ctx.translate(-W / 2, -H / 2);
    ctx.drawImage(range, 0, 0);
    air(t, weights);
    constellations(t, weights);
    luminary(t, weights, crop);
    cloudHound(t, weights[0], pointer, crop);
    veils(t, weights);
    spindrift(t, weights, false);
    ctx.restore();
    watchers(t, pointer, playing, weights);
    spindrift(t, weights, true);
  };
};
