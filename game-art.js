(() => {
  // Each effect uses the still's coordinates. The canvas only covers moving details.
  function glow(ctx, x, y, r, color) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, color);
    light.addColorStop(1, 'transparent');
    ctx.fillStyle = light;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }

  function reel(ctx, image, t, x, y, rx, ry) {
    ctx.save();
    ctx.translate(x, y);
    // Undo the foreshortening of the face before turning it in its own plane.
    ctx.transform(rx, -10, 0, ry, 0, 0);
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, 2 * Math.PI);
    ctx.clip();
    ctx.rotate(t * .85);
    ctx.transform(1 / rx, 10 / (rx * ry), 0, 1 / ry, 0, 0);
    ctx.drawImage(image, x - 105, y - 115, 210, 230, -105, -115, 210, 230);
    ctx.restore();
  }

  function air(ctx, image, t) {
    reel(ctx, image, t, 1597, 225, 65, 87);
    reel(ctx, image, t, 1763, 201, 85, 102);
    // Ripple of light on the CRT, bounded by the sloping screen bezel.
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(1189, 219);
    ctx.lineTo(1420, 184);
    ctx.lineTo(1416, 416);
    ctx.lineTo(1183, 421);
    ctx.closePath();
    ctx.clip();
    const y = 150 + (t * 76) % 330;
    ctx.fillStyle = '#05262b35';
    for (let row = 180; row <= 424; row += 5) ctx.fillRect(1180, row, 246, 2);
    ctx.fillStyle = '#b2fff621';
    ctx.fillRect(1180, y, 246, 7);
    ctx.globalAlpha = .15 + .07 * Math.sin(t * 7);
    glow(ctx, 1320, 323, 191, '#7ffff2');
    ctx.restore();

    // Rain is on the window behind the desk, not over the lettering or equipment.
    for (let i = 0; i < 68; i++) {
      const x = 785 + (37 * i) % 350;
      const dy = (t * (85 + i * 4) + i * 103) % 380;
      ctx.fillStyle = i % 3 ? '#efd4cb44' : '#bceeff39';
      ctx.fillRect(x, dy - 36, 1.55, 3 + i % 14);
    }
    const age = t % 5;
    if (age < 2) {
      ctx.save();
      ctx.globalAlpha = (1 - age / 2) * .84;
      const radius = 77 * (1 - Math.exp(-age * 2.5));
      const x = Math.floor(t / 5) % 2 ? 1082 : 910;
      glow(ctx, x, 117, 100, '#ff64445e');
      ctx.fillStyle = '#ffb68b';
      for (let i = 0; i < 62; i++) {
        const distance = radius * (.6 + .4 * Math.sin(i * 7) ** 2);
        ctx.fillRect(x + Math.cos(i * 2.4) * distance, 117 + Math.sin(i * 2.4) * distance + 13 * age ** 2, 2, 3);
      }
      ctx.restore();
    }
    glow(ctx, 1124, 531, 24 + 13 * Math.sin(t * 4), '#ff3d18ba');
  }

  function floor(ctx, image, t) {
    const phase = t % 8;
    const drop = Math.exp(-((phase - 4) ** 2) * 19);
    ctx.globalAlpha = .45 + .2 * Math.sin(t * 2) - .23 * drop;
    glow(ctx, 1280, 88, 305, '#b9fcc06b');
    glow(ctx, 1250, 443, 142, '#83ffc373');
    ctx.globalAlpha = .3 * drop;
    ctx.fillStyle = '#041816';
    ctx.fillRect(0, 0, 1860, 846);
    ctx.globalAlpha = 1;
    glow(ctx, 1418, 193, 8 + 15 * (.5 + .5 * Math.sin(t * 3)), '#ff3608');
    for (let i = 0; i < 54; i++) {
      const x = 920 + (i * 103) % 666 + Math.cos(t * .42 + i) * 26;
      const y = 85 + (i * 167 + t * (i % 9 + 8)) % 700;
      ctx.fillStyle = '#eeffca6b';
      ctx.fillRect(x, y, i % 3 + 1, i % 3 + 1);
    }
    // A drip disturbs the reflection under the light.
    for (let i = 0; i < 3; i++) {
      const r = ((t + i * 1.15) % 3.45) / 3.45;
      ctx.strokeStyle = 'rgba(170,255,213,' + .45 * (1 - r) + ')';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(1224, 739, 125 * r, 16 * r, 0, 0, 2 * Math.PI);
      ctx.stroke();
    }
  }

  function restaurant(ctx, image, t) {
    glow(ctx, 352, 475, 70 + 20 * Math.sin(t * 2.5), '#ffae3d98');
    glow(ctx, 574, 475, 73 + 20 * Math.cos(t * 2), '#ffc9638c');
    for (let i = 0; i < 20; i++) {
      const p = (i / 20 + t * .29) % 1;
      ctx.globalAlpha = (1 - p) * .55;
      glow(ctx, 180 + (i % 2) * 95 + 10 * Math.cos(7 * p + t * 2), 133 - p * 86, 8 + p * 25, '#ffeed7a0');
    }
  }

  function cards(ctx, image, t) {
    ctx.fillStyle = '#fffbd7';
    for (let i = 0; i < 32; i++) {
      const a = t * .36 + i * 1.71;
      const x = 486 + 381 * Math.cos(a);
      const y = 275 + 174 * Math.sin(a) - (x - 486) * .22;
      const size = 2 + 9 * Math.max(0, Math.sin(t * 2.6 + i * .95)) ** 8;
      glow(ctx, x, y, size * 2.5, '#ffbb4c9b');
      ctx.fillStyle = '#fffce4';
      ctx.fillRect(x - 1.5, y - size, 3, 2 * size);
      ctx.fillRect(x - size, y - 1.5, 2 * size, 3);
    }
  }

  function fog(ctx, image, t) {
    glow(ctx, 673, 112, 10 + (1 + Math.sin(t * 3)) * 16, '#fffebb');
    // Ripple the scarf in narrow strips, keeping the knot pinned to the robot.
    for (let x = 970; x < 1120; x += 2) {
      const f = (x - 970) / 150;
      const shift = Math.round(9 * f * Math.sin(5 * t - 7 * f));
      ctx.drawImage(image, x, 319, 2, 99, x, 319 + shift, 2, 99);
    }
  }

  const effects = {air, floor, restaurant, cards, fog};
  const layers = [];
  const visible = new Set();
  let frame, last = 0;
  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (now - last < 40) return;
    last = now;
    for (const layer of visible) {
      const {ctx, image, paint} = layer;
      if (!image.naturalWidth || (layer.film && !layer.film.classList.contains('current'))) continue;
      ctx.clearRect(0, 0, image.naturalWidth, image.naturalHeight);
      ctx.save();
      paint(ctx, image, now / 1000);
      ctx.restore();
    }
  }
  function sync() {
    cancelAnimationFrame(frame);
    const paused = document.hidden || document.documentElement.classList.contains('reduced') || !!document.querySelector('dialog[open]');
    for (const layer of layers) layer.ctx.canvas.hidden = paused;
    if (!paused && visible.size) frame = requestAnimationFrame(draw);
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const layer = layers.find(item => item.art === entry.target);
      if (entry.isIntersecting) visible.add(layer);
      else visible.delete(layer);
    }
    sync();
  });
  for (const art of document.querySelectorAll('[data-art]')) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) break;
    const image = art.querySelector('img');
    const scale = art.closest('.game-poster') ? .5 : .75;
    const width = +image.getAttribute('width');
    const height = +image.getAttribute('height');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.scale(canvas.width / width, canvas.height / height);
    layers.push({ctx, image, art, film: art.closest('.feature-film'), paint: effects[art.dataset.art]});
    art.append(canvas);
    observer.observe(art);
  }
  document.addEventListener('motionchange', sync);
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('prologuechange', sync);
})();
