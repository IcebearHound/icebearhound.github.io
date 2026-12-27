// The cub and pup are cut from a single 1536 × 1024 drawing. Articulate the
// cels around joints, never stretch the drawing. Fur, scarf and haunches
// overlap at the cuts so a turn doesn't open a gap to the sky.
const createCompanions = (ctx, sheet, ledge, bloom) => {
  const {sin, cos, PI} = Math;
  const radians = PI / 180;
  // Light only the outside of the fur, not the seams between joints. Bake
  // both rim colours from the uncut silhouettes before cutting the cels.
  function rim(colour) {
    const mask = document.createElement('canvas');
    mask.width = sheet.naturalWidth;
    mask.height = sheet.naturalHeight;
    const paint = mask.getContext('2d');
    paint.drawImage(sheet, 0, 0);
    paint.globalCompositeOperation = 'destination-out';
    paint.globalAlpha = .52;
    for (const d of [3, 9, 20]) paint.drawImage(sheet, d, d * .6);
    paint.globalAlpha = 1;
    paint.drawImage(sheet, 37, 22);
    paint.globalCompositeOperation = 'source-in';
    paint.fillStyle = colour;
    paint.fillRect(0, 0, mask.width, mask.height);
    return mask;
  }
  const plates = [sheet, rim('#ffca79'), rim('#86edff')];
  let warmth, moonlight;
  function cel(x, y, w, h, outline) {
    const part = document.createElement('canvas');
    const scale = sheet.naturalWidth / 1536;
    const width = w * scale;
    part.width = 3 * width;
    part.height = h * scale;
    const paint = part.getContext('2d');
    const clip = new Path2D(outline);
    plates.forEach((image, i) => {
      paint.save();
      paint.scale(scale, scale);
      paint.translate(i * w - x, -y);
      paint.beginPath();
      paint.rect(x, y, w, h);
      paint.clip();
      paint.clip(clip);
      paint.drawImage(image, 0, 0, 1536, 1024);
      paint.restore();
    });
    function layer(index, alpha) {
      ctx.globalAlpha = alpha;
      ctx.drawImage(part, index * width, 0, width, part.height, x, y, w, h);
    }
    return () => {
      layer(0, 1);
      if (warmth > .002) layer(1, warmth);
      if (moonlight > .002) layer(2, moonlight);
      ctx.globalAlpha = 1;
    };
  }

  const pup = {
    tail: cel(448, 676, 308, 224, 'M462 793Q505 754 563 689L593 700L629 678H755V899H535Z'),
    paws: cel(136, 536, 492, 360, 'M139 897V713L266 570Q419 514 533 579L594 649L610 699Q616 752 572 791L506 816L497 849L509 867H455L431 892Z'),
    // The front of the ruff covers the top of the forelegs.
    chest: cel(136, 400, 500, 352, 'M135 464L229 472Q357 388 466 448L489 458L571 441L639 677L607 712Q462 593 383 649Q286 636 226 696L207 671L163 674Z'),
    neck: cel(192, 340, 340, 160, 'M235 374L479 346L498 404L484 478L230 488L208 432Z'),
    head: cel(128, 184, 464, 312, 'M127 185H343L369 218L404 239L461 237L471 278L593 255V446L486 448L442 425L451 435Q396 399 328 426L341 414L258 448L270 433L219 466L228 451L186 462L125 470Z'),
    farEar: cel(280, 128, 112, 112, 'M286 211L372 133L380 208L356 227Z'),
    ear: cel(332, 100, 168, 244, 'M344 241L385 182L432 102L482 114L484 259Q493 299 450 331L388 304L403 287L373 274L387 266Z')
  };
  const cub = {
    tail: cel(1252, 716, 216, 180, 'M1258 838L1342 762L1425 721L1463 777V890H1284Z'),
    paws: cel(844, 536, 584, 360, 'M845 893L894 673L978 580Q1169 506 1332 579L1395 641L1420 715L1396 745Q1322 758 1311 829L1284 886Z'),
    chest: cel(848, 352, 560, 364, 'M906 457L983 397L1167 359L1258 397L1264 449L1320 489L1408 614L1387 663Q1287 592 1177 599L1201 605Q1092 620 1046 705Q967 626 921 711L852 672Z'),
    head: cel(824, 136, 520, 392, 'M825 135H1342V470L1276 463L1293 476L1235 456L1246 464Q1142 421 1036 492L1056 472L978 510L989 492L922 518L941 491L897 516L827 479Z')
  };

  function hinge(x, y, angle) {
    ctx.translate(x, y);
    ctx.rotate(angle * radians);
    ctx.translate(-x, -y);
  }
  function turn(cel, x, y, angle) {
    ctx.save();
    hinge(x, y, angle);
    cel();
    ctx.restore();
  }
  function ease(x) {
    const u = Math.max(0, Math.min(1, x));
    return u * u * (3 - 2 * u);
  }
  // Attack, hold and settle have distinct durations, even for a blink.
  function gesture(t, start, peak, release, end) {
    return ease((t - start) / (peak - start)) * ease((end - t) / (end - release));
  }
  function blink(t, duration) {
    return gesture(t, 0, duration * .29, duration * .43, duration);
  }
  function eyelid(x, y, closed, light) {
    if (!closed) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-.55);
    const lid = ctx.createRadialGradient(0, 1, 11, 0, 1, 30);
    lid.addColorStop(0, light ? '#b5c1d6' : '#151c2c');
    lid.addColorStop(.48, light ? '#bfcadd' : '#131925');
    lid.addColorStop(1, light ? '#dae4f300' : '#11172800');
    ctx.fillStyle = lid;
    ctx.globalAlpha = Math.min(1, closed * 3);
    ctx.beginPath();
    ctx.moveTo(-30, -3);
    ctx.lineTo(-30, -30);
    ctx.lineTo(30, -30);
    ctx.lineTo(30, 15);
    ctx.quadraticCurveTo(1, -32 + 69 * closed, -30, -3);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-22, -1);
    ctx.quadraticCurveTo(1, -21 + 39 * closed, 21, -11 + 19 * closed);
    ctx.quadraticCurveTo(7, -33 + 43 * closed, -22, -1);
    ctx.fillStyle = '#080e1c';
    ctx.fill();
    ctx.restore();
  }

  // Both ends start at the painted knot. The leading edge takes the gust
  // first; the tips trail behind it at different lengths.
  function silk(t, end, breeze) {
    const phase = 4.5 * t + end * 1.3 + .69 * sin(t * 2);
    const bend = 13 * sin(phase) * breeze;
    const tip = (end ? 24 : -21) + 28 * sin(phase - 2.9) * breeze + 6 * sin(phase * 2.1);
    const length = (end ? 146 : 195) + 12 * sin(phase - .85);
    const fold = end * 23 + 7 - bend;
    const dye = ctx.createLinearGradient(0, 0, length, 0);
    dye.addColorStop(0, '#74120e');
    dye.addColorStop(.33, '#ac2516');
    dye.addColorStop(.69, '#72120e');
    dye.addColorStop(1, '#fb4c24');
    ctx.fillStyle = dye;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(47, bend, 80, fold - 26, length, tip);
    ctx.quadraticCurveTo(length - 43, tip + 8, length * .57, fold + 5);
    ctx.bezierCurveTo(51, fold + 19, 20, bend + 24, 0, 7);
    ctx.fill();
    ctx.fillStyle = end ? '#c0301b' : '#ff5229';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(47, bend, 80, fold - 26, length, tip);
    ctx.bezierCurveTo(80, fold - 20, 34, bend + 4, 0, 0);
    ctx.fill();
    ctx.fillStyle = '#440e0f9a';
    ctx.beginPath();
    ctx.moveTo(33, bend * .5 + 7);
    ctx.quadraticCurveTo(79, fold + 15, length - 16, tip + 4);
    ctx.quadraticCurveTo(75, fold + 7, 33, bend * .5 + 7);
    ctx.fill();
  }

  function headphones(t, playing) {
    ctx.translate(1075, 328);
    ctx.globalCompositeOperation = 'lighter';
    const beat = t * 2 * PI / 1.36;
    ctx.globalAlpha = playing ? .76 + .22 * cos(beat) : .23 + .06 * sin(t * 2.4);
    bloom(0, 0, 85, '#fa2f11');
    if (!playing) return;
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffefdc';
    for (let i = -2; i <= 2; i++) {
      const h = 10 + 27 * (.5 + .5 * sin(beat * 2 + i * 1.53));
      ctx.fillRect(i * 10 - 2.5, -h / 2, 5, h);
    }
  }

  function puppy(t, lift, dip, breeze, dawn) {
    const inhale = sin(2.22 * t + .24 * sin(1.8 * t));
    const listen = t % 7.4;
    const flick = gesture(listen, .12, .31, .34, .66) - .27 * gesture(listen, .66, .8, .85, 1.1)
      + .7 * gesture(listen, 3.85, 3.97, 4, 4.35);
    const wag = gesture(t % 8.5, .15, .75, 2.46, 3.4) + .72 * gesture(t % 8.5, 5, 5.45, 6, 6.84);
    ctx.save();
    ctx.translate(990, 463);
    ctx.scale(.373, .373);
    // Tuck the base under the haunch even at the bottom of a wag.
    ctx.save();
    ctx.translate(-14, 0);
    hinge(553, 804, -4 - wag * (18 + 16 * sin(8.7 * t)) - 3 * sin(2 * t));
    pup.tail();
    ctx.restore();
    pup.paws();
    hinge(403, 660, 1.12 * inhale - 2.1 * lift + 1.3 * dip);
    ctx.translate(0, -4 * inhale - 5 * lift);
    pup.neck();
    ctx.save();
    hinge(361, 402, 3 + 12 * lift - 13 * dip + 1.2 * sin(2 * t - .4) - 6 * dawn);
    turn(pup.farEar, 348, 213, -12 * flick);
    pup.head();
    turn(pup.ear, 420, 271, 14 * flick - 5 * lift + 2 * sin(2.3 * t));
    const closed = blink((t + 2.38) % 4.9, .21) + blink((t + 2.02) % 9.8, .16);
    eyelid(278, 282, closed, false);
    ctx.restore();
    ctx.save();
    ctx.translate(471, 464);
    silk(t, 1, breeze);
    silk(t, 0, breeze);
    ctx.restore();
    pup.chest();
    ctx.restore();
  }
  function bear(t, lift, dip, playing, dawn) {
    const inhale = sin(1.69 * t - 1.16 + .33 * sin(.92 * t));
    ctx.save();
    ctx.translate(922, 451);
    ctx.scale(.387, .387);
    turn(cub.tail, 1329, 807, -3 + 5 * sin(2.5 * t) - 9 * lift);
    cub.paws();
    hinge(1120, 654, .87 * inhale - 2 * lift - 1.4 * dip);
    ctx.translate(0, -5 * inhale - 6 * lift);
    cub.chest();
    hinge(1093, 423, .85 * sin(1.83 * t) + 11 * lift - 16 * dip - 5 * dawn);
    cub.head();
    eyelid(985, 284, blink((t + 2.12) % 5.72, .265), true);
    headphones(t, playing);
    ctx.restore();
  }
  function shadow(x, y, width) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(width, 12);
    bloom(0, 0, 1, '#010611');
    ctx.restore();
  }
  return (t, pointer, playing, weights, cloudTime, meteorTime) => {
    const [eclipse, jade, night, dawn] = weights;
    warmth = .86 * dawn + .1 * eclipse;
    moonlight = .63 * jade + .41 * night;
    // The pup spots the cloud first. The cub follows, then lowers its gaze
    // towards its companion while the cloud disperses. On other nights the
    // same heads follow the aurora and the actual shooting star.
    function notice(delay) {
      const phase = cloudTime - delay;
      const cloud = gesture(phase, 4.54, 5.25, 6.6, 8.5) + .5 * gesture(phase, 13, 13.68, 14, 15.6);
      const aurora = .42 + .44 * sin(.85 * (t - delay) - 1);
      const meteor = gesture(meteorTime - delay * .55, .06, .5, .79, 1.87);
      return cloud * eclipse + aurora * jade + meteor * night - .16 * pointer.y;
    }
    const dip = gesture(cloudTime, 9.22, 10.17, 10.45, 12.4);
    const breeze = 1 + .28 * sin(2 * t) + .34 * jade * sin(.85 * t);
    ctx.save();
    ctx.translate(9 * pointer.x + 2 * sin(.21 * t), 5 * pointer.y + 1.8 * sin(.29 * t));
    ctx.drawImage(ledge, 879, 419, 1536 * .528, 1024 * .528);
    shadow(1357, 784, 165);
    shadow(1145, 783, 148);
    bear(t, notice(.62), dip, playing, dawn);
    puppy(t, notice(0), gesture(cloudTime, 10.3, 10.8, 11.2, 12.5), breeze, dawn);
    ctx.globalCompositeOperation = 'lighter';
    if (dawn > .001) {
      ctx.globalAlpha = .46 * dawn;
      bloom(1102, 553, 368, '#ff932c');
    }
    ctx.globalAlpha = .16 * jade + .23 * night;
    bloom(1146, 568, 392, '#377bf8');
    ctx.restore();
  };
};
