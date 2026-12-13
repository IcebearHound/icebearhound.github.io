(() => {
  const preview = document.querySelector('.wardrobe');
  const stage = preview.querySelector('.turntable');
  const suit = preview.querySelector('.suit');
  const outfits = preview.querySelectorAll('button');
  const parts = [];

  // Unfold each box onto the two original armor layers. Boots and the belt
  // share a box with the leggings; the opaque underlayer is the display stand.
  function box(part, x, y, width, height, depth, u, v, pose = new DOMMatrix()) {
    const limb = document.createElement('div');
    const faces = [];
    parts.push({limb, faces, position: new DOMMatrix().translate(x, y).multiply(pose)});
    if (part === 'leg' || part === 'body') {
      limb.style.setProperty('--layers', 'var(--outer),var(--inner)');
    }
    suit.append(limb);
    function face(w, h, left, top, pitch, yaw, offset, shade) {
      const tile = document.createElement('i');
      tile.style.width = w + 'em';
      tile.style.height = h + 'em';
      faces.push({tile, normal: new DOMMatrix().rotate(pitch, yaw, 0).translate(0, 0, offset)});
      tile.style.backgroundPosition = `-${left}em -${top}em`;
      if (shade !== 1) tile.style.filter = `brightness(${shade})`;
      limb.append(tile);
      return tile;
    }
    const front = face(width, height, u + depth, v + depth, 0, 0, depth / 2, 1);
    if (part === 'head') {
      front.className = 'visor';
      front.style.backgroundPosition += ', center';
    }
    face(width, height, u + depth * 2 + width, v + depth, 0, 180, depth / 2, .92);
    face(depth, height, u, v + depth, 0, -90, width / 2, .85);
    face(depth, height, u + depth + width, v + depth, 0, 90, width / 2, .76);
    face(width, depth, u + depth, v, 90, 0, height / 2, 1.16);
    face(width, depth, u + depth + width, v, -90, 0, height / 2, .62);
  }
  suit.style.setProperty('--layers', 'var(--outer)');
  box('head', 0, -12.45, 8, 8, 8, 0, 0, new DOMMatrix().rotate(0, 10, 0).scale3d(1.12));
  box('body', 0, -2, 8, 12, 4, 16, 16);
  for (const side of [-1, 1]) {
    box('arm', side * 6.65, -2, 4, 12, 4, 40, 16, new DOMMatrix().rotate(side * 8, 0, -side * 6));
    box('leg', side * 2.1, 10, 4, 12, 4, 0, 16);
  }

  function equip(button) {
    for (const option of outfits) option.setAttribute('aria-pressed', option === button);
    const path = './assets/jopixel/armor/' + button.dataset.suit;
    suit.style.setProperty('--outer', `url("${path}_layer_1.png")`);
    suit.style.setProperty('--inner', `url("${path}_layer_2.png")`);
  }
  for (const button of outfits) button.addEventListener('click', () => equip(button));
  equip(preview.querySelector('[aria-pressed=true]'));
  preview.hidden = false;

  let angle = -25;
  let start;
  function rotate(value) {
    angle = value % 360;
    // Project each face directly: some renderers flatten nested CSS 3D boxes.
    const camera = new DOMMatrix().rotate(-9, 0, 0).rotate(0, angle, 0);
    for (const {limb, faces, position} of parts) {
      const view = camera.multiply(position);
      limb.style.zIndex = Math.round(100 * view.m43);
      for (const {tile, normal} of faces) {
        const m = view.multiply(normal);
        tile.hidden = m.m33 <= .001;
        if (!tile.hidden) {
          tile.style.transform = `translate(-50%,-50%) translate(${m.e}em,${m.f}em) matrix(${m.a},${m.b},${m.c},${m.d},0,0)`;
        }
      }
    }
  }
  rotate(angle);
  stage.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    stage.setPointerCapture(event.pointerId);
    start = {x: event.clientX, angle};
  });
  stage.addEventListener('pointermove', event => {
    if (start && stage.hasPointerCapture(event.pointerId)) {
      rotate(start.angle + (event.clientX - start.x) * 360 / stage.clientWidth);
    }
  });
  stage.addEventListener('lostpointercapture', () => { start = null; });
  stage.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    rotate(angle + (event.key === 'ArrowLeft' ? -30 : 30));
  });
})();
