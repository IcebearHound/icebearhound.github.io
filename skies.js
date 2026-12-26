// The four paintings share a 1672 × 941 coordinate system. This file draws
// atmosphere only; the DOM keeps the original mountains and animals intact.
const createSky = (() => {
  const W = 1672, H = 941, tau = Math.PI * 2;
  const { sin, cos } = Math;
  const clamp = value => Math.max(0, Math.min(1, value));
  const wrap = (x, period) => x - period * Math.floor(x / period);
  function smooth(a, b, x) {
    const u = clamp((x - a) / (b - a));
    return u * u * (3 - 2 * u);
  }
  function surface(width, height, options) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas.getContext('2d', options);
  }
  function glow(c, x, y, r, color) {
    const light = c.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, color);
    light.addColorStop(1, color.slice(0, 7) + '00');
    c.fillStyle = light;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }

  // Each pair belongs to the skyline of one illustration. A feathered matte
  // lets the unmodified rim light show through around the ears and peaks.
  function horizon(points, feather) {
    const mask = surface(W / 4, Math.ceil(H / 4));
    const fade = mask.createLinearGradient(0, -feather, 0, 0);
    fade.addColorStop(0, '#fff');
    fade.addColorStop(1, 'transparent');
    mask.fillStyle = fade;
    mask.scale(.25, .25);
    let i = 1;
    for (let x = 0; x < W; x += 4) {
      while (x > points[i][0]) i++;
      const [x0, y0] = points[i - 1], [x1, y1] = points[i];
      const y = y0 + (x - x0) / (x1 - x0) * (y1 - y0);
      mask.save();
      mask.translate(x, y);
      mask.fillRect(0, -H, 4, H);
      mask.restore();
    }
    return c => {
      c.globalCompositeOperation = 'destination-in';
      c.drawImage(mask.canvas, 0, 0, W, H);
      c.globalCompositeOperation = 'source-over';
    };
  }

  // Cumulus, cirrus and a rolling bank of cloud, with transparent gutters.
  const rows = [[0, 196], [200, 170], [374, 218]];
  function cloud(c, sheet, row, x, y, width, opacity) {
    const [top, height] = rows[row];
    c.globalAlpha = opacity;
    c.drawImage(sheet, 0, top, 1184, height, x, y, width, width * height / 1184);
    c.globalAlpha = 1;
  }
  function drift(c, sheet, row, x, y, width, opacity) {
    // Start the next bank before the previous one has left the frame.
    const spacing = width * .94;
    for (let left = wrap(x, spacing) - spacing; left < W; left += spacing) {
      cloud(c, sheet, row, left, y, width, opacity);
    }
  }

  // Articulate only the transparent cloud sprite. Its windblown tail and
  // outstretched paws turn around fixed joints beneath a feathered torso.
  function cloudShape(hound) {
    const body = surface(1176, 380);
    body.drawImage(hound, 0, 0);
    body.globalCompositeOperation = 'destination-out';
    function soften(x, end, y) {
      const fade = body.createLinearGradient(x, 0, end, 0);
      fade.addColorStop(0, '#fff');
      fade.addColorStop(1, 'transparent');
      body.fillStyle = fade;
      body.fillRect(x < end ? 0 : end, y, x < end ? end : 1176 - end, 380);
    }
    soften(329, 413, 0);
    soften(970, 895, 183);
    const tail = new Path2D('M0 0H418V190L315 188L225 164H0Z');
    const rear = new Path2D('M0 168H278L328 209L420 190V380H0Z');
    const front = new Path2D('M889 183H1176V380H889Z');
    const shape = surface(784, 336);
    function turn(path, x, y, angle) {
      shape.save();
      shape.translate(x, y);
      shape.rotate(angle);
      shape.translate(-x, -y);
      shape.clip(path);
      shape.drawImage(hound, 0, 0);
      shape.restore();
    }

    // A turbulent alpha front gathers the cloud muzzle first, then
    // progressively lets it break back into its passing bank of cumulus.
    const mask = surface(196, 84);
    const pixels = mask.createImageData(196, 84);
    const field = new Float32Array(196 * 84);
    for (let i = 0; i < field.length; i++) {
      const x = i % 196, y = Math.floor(i / 196);
      const curl = sin(x * .11 + cos(y * .31)) + sin(y * .23 + sin(x * .43))
                 + .6 * cos(x * .44 + y * .37) + .34 * sin(x * 1.7 - y);
      field[i] = .67 - x * .0028 + .072 * curl;
    }
    return (amount, t) => {
      const stride = t * 1.96;
      shape.clearRect(0, 0, 784, 336);
      shape.save();
      shape.scale(2 / 3, 2 / 3);
      shape.translate(0, 62);
      turn(tail, 376, 134, .12 * sin(stride - 1));
      turn(rear, 369, 250, -.11 * sin(stride));
      turn(front, 923, 245, .12 * sin(stride + .74));
      shape.drawImage(body.canvas, 0, 0);
      shape.restore();
      if (amount < 1) {
        for (let i = 0; i < field.length; i++) {
          pixels.data[i * 4 + 3] = 255 * smooth(field[i] - .07, field[i] + .13, amount);
        }
        mask.putImageData(pixels, 0, 0);
        shape.save();
        shape.globalCompositeOperation = 'destination-in';
        shape.drawImage(mask.canvas, 0, 0, 784, 336);
        shape.restore();
      }
      return shape.canvas;
    };
  }

  function cloudSea(c, clouds, hound) {
    const form = cloudShape(hound);
    const clip = horizon([[0, 890], [490, 815], [767, 724], [861, 680], [876, 545],
      [1052, 525], [1108, 457], [1200, 454], [1285, 345], [1408, 329], [1450, 486],
      [1496, 625], [W, 532]], 54);
    return (t, pointer) => {
      const wind = pointer.x * 12;
      cloud(c, clouds, 1, wrap(2370 + 16 * t, W + 1170) - 1170, 42, 1170, .13);
      cloud(c, clouds, 0, wrap(1120 + 22 * t + wind, W + 764) - 764, 347, 764, .29);
      cloud(c, clouds, 1, wrap(2280 + 28 * t, W + 923) - 923, 274, 923, .33);
      drift(c, clouds, 2, 120 - t * 17, 540, 868, .46);
      drift(c, clouds, 2, 340 - t * 37 + wind, 625, 1190, .65);

      const phase = (t + 2.27) % 15;
      // The bank arriving from the left overlaps the departing vapour.
      for (const p of [phase - 15, phase, phase + 15]) {
        if (p < -6 || p > 21) continue;
        const amount = smooth(0, 3.65, p) * (1 - smooth(10.3, 14.8, p));
        const opacity = smooth(-6, 0, p) * (1 - smooth(15, 21, p));
        const x = 1137 + p * 15.6 + wind;
        const y = 226 + 11 * cos(p * .53) + 8 * sin(t * 1.96) + pointer.y * 7;
        const mist = (1 - amount) * opacity;
        cloud(c, clouds, 2, x - 312, y - 36, 665, mist * .86);
        cloud(c, clouds, 0, x - 136 - 75 * amount, y - 71, 474, mist * .93);
        cloud(c, clouds, 1, x - 523 + 35 * sin(p * .76), y - 62, 401, opacity * .45);
        if (amount > 0) {
          c.save();
          c.translate(x, y);
          c.rotate(-.055 + .033 * sin(t * 1.96 + .37));
          const width = 522 + 23 * sin(p * .26);
          const height = width * 336 / 784;
          c.drawImage(form(amount, t), -width / 2, -height / 2, width, height);
          c.restore();
          cloud(c, clouds, 1, x - 385 + 38 * sin(p), y + 2, 387, .33 * amount);
        }
      }
      clip(c);
      sunshine(c, 1700 + 140 * sin(t * .19), 18, t, .52);
      meadow(c, t, 60);
    };
  }

  function sunshine(c, x, y, t, strength) {
    c.save();
    c.translate(x, y);
    c.rotate(.47 + .12 * sin(t * .45));
    const light = c.createLinearGradient(0, 0, 0, 960);
    light.addColorStop(0, '#ffeda2');
    light.addColorStop(.47, '#fff3b8aa');
    light.addColorStop(1, '#fff3b800');
    c.fillStyle = light;
    for (let i = 0; i < 13; i++) {
      const a = i * .078 - .42 + .044 * sin(t * .72 + i * 2);
      c.globalAlpha = strength * (.036 + .06 * sin(t * .73 + i) ** 2);
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(960 * a, 960);
      c.lineTo(960 * (a + .05 + .09 * sin(i) ** 2), 960);
      c.fill();
    }
    c.restore();
  }

  function meadow(c, t, offset) {
    // Wind runs through the seed heads in waves, from right to left.
    for (let i = 0; i < 108; i++) {
      const x = 570 + (i * 197) % 1120;
      const y = 931 - .194 * (x - 570) + offset + 84 * sin(i * 7.21);
      const length = 14 + 35 * sin(33 * i) ** 4;
      const bend = .57 + .36 * sin(x * .017 + t * 2.4) + .15 * sin(i + 4 * t);
      const tip = x + bend * length;
      c.lineWidth = 1.2;
      c.strokeStyle = '#fdb84177';
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + 6, y - length * .8, tip, y - length);
      c.stroke();
      c.fillStyle = '#ffeb9ca8';
      c.beginPath();
      c.ellipse(tip, y - length, length * .15, 1.3, bend * .45 - .96, 0, tau);
      c.fill();
    }
    for (let i = 0; i < 32; i++) {
      const p = wrap(i * .618 + t * (.036 + (i % 7) * .004), 1);
      const x = 1740 - 1030 * p, y = 830 - 284 * p + sin(45 * i + p * 10) * 116;
      c.globalAlpha = sin(p * Math.PI) ** 2 * (.6 + .4 * sin(3 * t + i));
      glow(c, x, y, 7, '#ffcb607a');
      c.fillStyle = '#fff1c4';
      c.beginPath();
      c.ellipse(x, y, 2.8, 1.2, t + i, 0, tau);
      c.fill();
    }
    c.globalAlpha = 1;
  }

  // A light curtain is a family of vertical rays, not a warped photograph.
  // Project three moving ridges into a half-size buffer, then reflect only
  // their light in horizontal strips between the rocks and ice floes.
  function aurora(c) {
    const clip = horizon([[0, 596], [550, 576], [780, 543], [914, 566], [1050, 504],
      [1110, 449], [1176, 474], [1245, 394], [1360, 359], [1424, 299],
      [1538, 272], [1592, 488], [W, 472]], 101);
    const rays = surface(900, 310);
    const frame = rays.createImageData(900, 310);
    const data = frame.data;
    const beam = surface(1, 256, {willReadFrequently: true});
    const lagoon = new Path2D('M0 681H977L849 722L799 780L740 800L683 844L481 907H0Z M597 761L795 751L799 772H602Z M30 750H195V772H30Z');
    const profiles = [
      ['#15073e', '#0d4965', '#0dba78', '#68ffa5', '#01725f'],
      ['#120738', '#0a5169', '#10d984', '#a1ffdb', '#018670'],
      ['#050418', '#071947', '#043970', '#09a9cd', '#023579']
    ].map(colors => {
      const gradient = beam.createLinearGradient(0, 0, 0, 256);
      gradient.addColorStop(0, '#000');
      colors.forEach((color, i) => gradient.addColorStop([.16, .47, .63, .71, .78][i], color));
      gradient.addColorStop(1, '#000');
      beam.fillStyle = gradient;
      beam.fillRect(0, 0, 1, 256);
      return beam.getImageData(0, 0, 1, 256).data;
    });

    // Advect light along the folds at three different scales. Interpolated
    // noise gives the strands irregular spacing, without frame-to-frame jitter.
    const seed = Float32Array.from({length: 1024}, (_, i) => sin(i * 971.173) * 8791 % 1);
    function noise(x) {
      const i = Math.floor(x);
      const a = seed[i & 1023], b = seed[(i + 1) & 1023];
      return a + (b - a) * smooth(0, 1, x - i);
    }
    function ribbon(band, t) {
      const colors = profiles[band];
      const phase = t * (.46 - .08 * band) + 3.9 * band;
      const slope = [.425, .444, .33][band];
      const start = [343, 545, 674][band];
      for (let x = 190; x < 900; x++) {
        const u = x * 2 - 539;
        const fold = u * .007 + 1.2 * sin(.004 * u - phase) + phase;
        const v = u + 64 * sin(fold) - 39 * t + band * 1133;
        const curl = noise(v * .009);
        const strands = noise(v * .087) + .52 * noise((v - t * 8) * .29);
        const ridge = .5 * (start - u * slope + 56 * sin(fold)
          + 29 * curl + 11 * noise(v * .024) + 3 * strands);
        const height = 169 + 44 * sin(fold + .3) + 19 * curl + 9 * strands;
        const power = smooth(-98, 357, u) * (.91 + .22 * cos(fold + phase)
          + .32 * noise(v * .016) + .19 * noise(v * .041) + .11 * strands);
        const top = ridge - height * .71;
        const end = Math.min(310, top + height);
        for (let y = Math.max(0, Math.ceil(top)); y < end; y++) {
          const q = Math.floor((y - top) * 256 / height) * 4;
          const k = (y * 900 + x) * 4;
          data[k] += colors[q] * power;
          data[k + 1] += colors[q + 1] * power;
          data[k + 2] += colors[q + 2] * power;
          data[k + 3] = 255;
        }
      }
    }

    const night = c.createLinearGradient(0, 0, 0, 598);
    night.addColorStop(0, '#010729');
    night.addColorStop(.55, '#031438');
    night.addColorStop(1, '#043663');
    return (t, pointer) => {
      data.fill(0);
      for (let band = 0; band < 3; band++) ribbon(band, t);
      rays.putImageData(frame, 0, 0);
      c.fillStyle = night;
      c.fillRect(0, 0, W, 602);
      glow(c, 1220 + 211 * sin(t * .34), 500, 610, '#0081b6a6');
      c.save();
      c.globalCompositeOperation = 'screen';
      c.transform(1, 0, -.165, 1, 60 + pointer.x * 16, pointer.y * 6 - 7);
      c.drawImage(rays.canvas, 0, 0, 1800, 620);
      c.restore();
      stars(c, t, pointer.x * 8);
      clip(c);

      c.save();
      c.clip(lagoon, 'evenodd');
      for (let y = 682; y < 900; y += 2) {
        const d = (y - 682) / 218;
        const wave = sin(.54 * y - t * 2 + 3 * sin(y * .19 + t * 1.6));
        const shift = (12 + d * 33) * wave;
        c.globalAlpha = (.42 + .31 * wave) * (1 - d);
        c.drawImage(rays.canvas, 0, 251 - d * 216, 880, 3, shift - 260, y, 1660, 2);
      }
      for (let i = 0; i < 72; i++) {
        const x = 294 + (73 * i) % 587, y = 688 + (47 * i) % 169;
        c.globalAlpha = .78 * Math.max(0, sin(t * 2.3 + i * 4.7 + y * .14)) ** 4;
        c.fillStyle = '#91fff6';
        c.fillRect(x + 10 * sin(t + i), y, 6 + i % 28, 1.1);
      }
      c.restore();
    };
  }

  function stars(c, t, offset) {
    c.fillStyle = '#dcfaff';
    for (let i = 1; i <= 395; i++) {
      const x = wrap(sin(i * 421) * 75008 + offset, W);
      const y = wrap(cos(i * 51) * 56892, 548);
      const r = .55 + sin(i * 7) ** 12 * 1.18;
      c.globalAlpha = .52 + .4 * sin(t * 1.4 + i * 2.31);
      c.fillRect(x, y, r, r);
      if (!(i % 47)) {
        const size = 3.3 + 2 * sin(t * 2 + i);
        glow(c, x, y, size * 2, '#9ccfff88');
        c.fillStyle = '#dcfaff';
        c.fillRect(x - size, y, size * 2, .8);
        c.fillRect(x, y - size, .8, size * 2);
      }
    }
    c.globalAlpha = 1;
  }

  function tinted(clouds, color) {
    const sheet = surface(clouds.width, clouds.height);
    sheet.drawImage(clouds, 0, 0);
    sheet.globalCompositeOperation = 'source-atop';
    sheet.fillStyle = color;
    sheet.fillRect(0, 0, clouds.width, clouds.height);
    return sheet.canvas;
  }

  function meteor(c, age, start, y, length, slope) {
    if (age >= 1) return;
    const x = start - length * age;
    y += slope * length * age;
    const tail = Math.min(1, age * 4) * 272;
    c.globalAlpha = Math.sin(Math.PI * age);
    const flame = c.createLinearGradient(x, y, x + tail, y - slope * tail);
    flame.addColorStop(0, '#fff');
    flame.addColorStop(.14, '#f2c0ff');
    flame.addColorStop(1, '#ba86ff00');
    c.fillStyle = flame;
    c.beginPath();
    c.moveTo(x, y - 1.6);
    c.lineTo(x + tail, y - slope * tail);
    c.lineTo(x, y + 1.6);
    c.fill();
    glow(c, x, y, 14, '#b588ff');
    glow(c, x, y, 5, '#ffffff');
    c.globalAlpha = 1;
  }

  function stargazing(c, clouds, galaxy, painting) {
    const clip = horizon([[0, 560], [845, 529], [977, 494], [1076, 548], [1145, 498],
      [1243, 445], [1331, 324], [1392, 363], [1510, 489], [W, 442]], 86);
    const mist = tinted(clouds, '#6035bd9c');
    // Keep the painted lunar surface on a separate orbit from the star field.
    const moon = surface(354, 354);
    moon.drawImage(painting, 177 - 1412, 177 - 115);
    moon.globalCompositeOperation = 'destination-in';
    const shade = moon.createRadialGradient(177, 177, 129, 177, 177, 174);
    shade.addColorStop(0, '#fff');
    shade.addColorStop(1, 'transparent');
    moon.fillStyle = shade;
    moon.fillRect(0, 0, 354, 354);
    // Only the lit crescent is in the source image. Complete the dark
    // hemisphere so the painting's top edge never travels with the moon.
    const rim = moon.createLinearGradient(162, 162, 211, 211);
    rim.addColorStop(0, 'transparent');
    rim.addColorStop(1, '#fff');
    moon.fillStyle = rim;
    moon.fillRect(0, 0, 354, 354);
    moon.globalCompositeOperation = 'destination-over';
    const night = moon.createLinearGradient(72, 64, 226, 285);
    night.addColorStop(0, '#130c40bf');
    night.addColorStop(1, '#161953');
    moon.fillStyle = night;
    moon.beginPath();
    moon.arc(177, 177, 129, 0, tau);
    moon.fill();

    return (t, pointer) => {
      c.save();
      c.translate(993 + 63 * sin(t * .168) + pointer.x * 12, 296 + 32 * sin(t * .21));
      c.rotate(.133 * sin(t * .127));
      c.scale(1.36, 1.36);
      c.drawImage(galaxy, -1050, -390);
      c.restore();
      glow(c, 976 + sin(t * .61) * 144, 311 + cos(t * .61) * 118, 266, '#ee83ff50');
      stars(c, t, sin(t * .13) * 76);
      const x = 1414 - 47 * sin(t * .165) - pointer.x * 9;
      const y = 148 + 29 * cos(t * .175) + pointer.y * 6;
      glow(c, x, y, 253, '#a993ff6b');
      c.drawImage(moon.canvas, x - 165, y - 165, 330, 330);
      meteor(c, (t + .34) % 5.7 / 1.85, 1306, -30, 681, .52);
      meteor(c, (t + 5.29) % 5.7 / 1.4, 1630, 118, 528, .46);
      meteor(c, (t + .07) % 3.8 / 1.58, 1850, 126, 660, .47);
      cloud(c, mist, 1, wrap(1760 - 23 * t, W + 1110) - 1110, 365, 1110, .12);
      clip(c);
      cloud(c, mist, 2, 65 + 96 * sin(t * .23), 638, 778, .42);
      cloud(c, mist, 1, 236 - 113 * sin(t * .32), 675, 635, .33);
      glow(c, 982, 534, 36 + 11 * sin(2 * t), '#ffbb713f');
    };
  }

  function flock(c, t) {
    c.fillStyle = '#472c47';
    for (let i = 0; i < 14; i++) {
      const p = wrap(t + 8, 22) / 22;
      const x = 1780 - p * 1400 + i * 24 + 14 * sin(43 * i);
      const y = 165 + 87 * sin(p * 5) + 9 * Math.abs(i - 6) + 24 * sin(i * 9 + t * .46);
      const flap = sin(t * (3.4 + i % 4) + i * 2) * .48;
      const size = 6 + i % 7;
      c.globalAlpha = .66 * smooth(0, .1, p) * (1 - smooth(.73, 1, p));
      c.save();
      c.translate(x, y);
      c.scale(size, size);
      c.rotate(.25 * cos(i + t * .57));
      c.beginPath();
      c.moveTo(-1, flap);
      c.quadraticCurveTo(-.43, -.45, 0, 0);
      c.quadraticCurveTo(.32, -.45, 1, flap - .12);
      c.quadraticCurveTo(.34, -.24, 0, .17);
      c.quadraticCurveTo(-.4, -.25, -1, flap);
      c.fill();
      c.restore();
    }
    c.globalAlpha = 1;
  }

  function daybreak(c, clouds, dawn) {
    const clip = horizon([[0, 493], [575, 447], [819, 414], [1130, 419],
      [1300, 398], [1470, 358], [1583, 412], [W, 395]], 47);
    const mist = tinted(clouds, '#ff985e94');
    return (t, pointer) => {
      const x = 1116 + 87 * sin(t * .14);
      const y = 314 + 38 * cos(t * .21);
      c.drawImage(dawn, -244 - 197 * sin(t * .12) + pointer.x * 18, -216 + 12 * cos(t * .16));
      glow(c, x, y, 319, '#ff9739cd');
      glow(c, x, y, 157, '#ffef97e6');
      glow(c, x, y, 67, '#fff8ab');
      c.fillStyle = '#fffde0';
      c.beginPath();
      c.arc(x, y, 22, 0, tau);
      c.fill();
      cloud(c, mist, 1, wrap(2180 - 41 * t, W + 935) - 935, 241 + 19 * sin(.25 * t), 935, .45);
      flock(c, t);
      clip(c);
      sunshine(c, x, y, t, .97);
      glow(c, x, y + 55, 431, '#ffb34129');
      cloud(c, mist, 1, 195 - 134 * sin(t * .23), 523, 620, .24);
      cloud(c, mist, 2, 3 + 98 * sin(t * .25), 583, 633, .19);
      meadow(c, t, 0);
    };
  }

  // Fit a little piece of the neighbouring sky behind the old scarf ends.
  // The knot stays put. Only the two new lengths of silk catch the wind.
  function scarf(name, image) {
    const settings = {
      'cloud-sea': [1075, 564, 185, .079, 1, -214, '#bfdaff30',
        'M1076 555L1057 549Q1017 542 987 542Q936 522 896 548L874 584L881 595L860 617L884 648L954 625L998 605L1044 599L1064 582L1073 569Z'],
      aurora: [1081, 535, 125, .031, .76, -157, '#02dabe44',
        'M1082 527L1050 525Q1002 498 957 520L930 568L951 583L993 570L1018 555Q1056 562 1080 540Z'],
      orbit: [1178, 555, 113, .42, .91, 490, '#c88ff344',
        'M1179 549L1154 547L1108 546L1062 561L1047 637L1075 652L1116 635L1140 607L1174 565Z'],
      sunrise: [1060, 542, 170, -.02, 1, -224, '#ff985167',
        'M1061 538L1012 531Q930 494 894 528L885 545L870 563L881 581L944 575L986 551Q1035 562 1059 547Z']
    };
    const [x, y, length, slope, scale, shift, tint, outline] = settings[name];
    const plate = surface(240, 166);
    plate.translate(223 - x, 55 - y);
    plate.drawImage(image, -shift, name === 'orbit' ? 24 : 0);
    if (name === 'aurora') {
      const blue = plate.createLinearGradient(985, 505, 1010, 569);
      blue.addColorStop(0, '#0da6bc');
      blue.addColorStop(.56, '#21b7c5');
      blue.addColorStop(1, '#3cecd8');
      plate.fillStyle = blue;
    } else plate.fillStyle = tint;
    plate.fillRect(x - 223, y - 55, 240, 166);
    plate.globalCompositeOperation = 'destination-in';
    plate.fillStyle = '#fff';
    plate.filter = 'blur(3px)';
    plate.fill(new Path2D(outline));

    const sun = name === 'sunrise';
    return (c, t) => {
      c.save();
      c.translate(x, y);
      c.drawImage(plate.canvas, -223, -55);
      c.scale(-length / 180, scale);
      for (const side of [1, -1]) {
        const span = side > 0 ? 180 : 161;
        const silk = c.createLinearGradient(0, 0, span, 0);
        const top = new Path2D();
        const fold = [], bottom = [];
        top.moveTo(-9, -2);
        for (let i = 0; i <= 36; i++) {
          const u = i / 36, x = span * u;
          const turn = u * 7.6 - 3.17 * t + side * .84 + .42 * sin(5 * u + t * 2);
          const flutter = smooth(0, .8, u) * (12 * sin(turn) + 5 * sin(3 * u - t * 2.1 + side));
          const mid = x * slope + 7 * sin(u * Math.PI) + side * (18 * u - 3 * sin(turn) * u) + flutter;
          const w = (5.6 + u * 5.1 + 2.3 * sin(turn + 1)) * (1 - .56 * u ** 6);
          top.lineTo(x, mid - w);
          fold.push([x, mid - w * (.4 + .35 * cos(turn * 1.25))]);
          bottom.push([x, mid + w]);
          if (i % 3 === 0) {
            const light = 24 * sin(turn + 2.18) + u * 16 - side * 8;
            silk.addColorStop(u, sun ? `rgb(${117 + light} 16 31)` : `rgb(${79 + light} 12 38)`);
          }
        }
        const cloth = new Path2D(top);
        const [end, b] = bottom[36];
        const tilt = (b - bottom[34][1]) / 10;
        cloth.quadraticCurveTo(end + 11, b - 10 + tilt * 5, end + 20, b - 5 + tilt * 16);
        cloth.lineTo(end, b - 4);
        cloth.lineTo(end + 6, b - 5 + 11 * tilt);
        cloth.lineTo(end - 6, b - 2);
        cloth.quadraticCurveTo(end + 8, b - 6 + 8 * tilt, end + 12, b + 3 + 12 * tilt);
        bottom.reverse().forEach(p => cloth.lineTo(...p));
        cloth.lineTo(-8, 2);
        cloth.closePath();
        c.fillStyle = silk;
        c.fill(cloth);
        c.strokeStyle = '#36032186';
        c.lineWidth = .9;
        c.stroke(cloth);
        const sheen = new Path2D(top);
        fold.reverse().forEach(p => sheen.lineTo(...p));
        c.fillStyle = sun ? '#ff552955' : '#ec2b4944';
        c.fill(sheen);
        c.lineWidth = 1.25;
        c.strokeStyle = sun ? '#ff9c46' : '#ff738568';
        c.stroke(top);
      }
      c.restore();
    };
  }

  const skies = {
    'cloud-sea': [cloudSea, 'cloud-hound'],
    aurora: [aurora],
    orbit: [stargazing, 'milky-way'],
    sunrise: [daybreak, 'dawn-sky']
  };
  return async (name, ctx, load) => {
    const [build, texture] = skies[name];
    const [painting, clouds, detail] = await Promise.all([
      load(name),
      name === 'aurora' ? null : load('clouds'),
      texture ? load(texture) : null
    ]);
    const draw = build(ctx, clouds, detail, painting);
    const wind = scarf(name, painting);
    return (time, pointer) => {
      ctx.clearRect(0, 0, W, H);
      draw(time, pointer);
      wind(ctx, time);
    };
  };
})();
