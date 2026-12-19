// Each motion mask uses coordinates in the original 1672 × 941 painting,
// before cover-cropping. The characters stay anchored as the sky moves.
(() => {
  const layer = document.querySelector('.landscape');
  const still = layer.querySelector('img');
  const sources = [still.src, './assets/orbit.webp', './assets/sunrise.webp'];
  const preference = 'icebear-portfolio-scene';
  let index = 0;
  try {
    const saved = Number(sessionStorage.getItem(preference));
    if (Number.isInteger(saved) && sources[saved]) index = saved;
  } catch {}
  if (index) still.src = sources[index];

  // The gallery and release notes only need the painting, not the animation.
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const world = document.querySelector('.world');
  const controls = hero.querySelector('.scenes');
  const sky = world.querySelector('#sky');
  const brush = sky.getContext('2d');
  const reduced = () => document.documentElement.classList.contains('reduced');
  let wanted = index, renderer, frame, time = 0, last = 0;
  let visible = false;
  const pointer = { x: 0, y: 0, toX: 0, toY: 0 };

  function createRenderer() {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
    if (!gl) return;
    const program = gl.createProgram();
    function shader(kind, source) {
      const s = gl.createShader(kind);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      gl.attachShader(program, s);
      gl.deleteShader(s);
    }
    shader(gl.VERTEX_SHADER, `
      attribute vec2 pos;
      varying vec2 uv;
      void main() {
        uv = vec2(.5 + .5 * pos.x, .5 - .5 * pos.y);
        gl_Position = vec4(pos, 0., 1.);
      }`);
    shader(gl.FRAGMENT_SHADER, `
      precision highp float;
      varying vec2 uv;
      uniform sampler2D scene, previous;
      uniform vec2 crop, anchor, mouse;
      uniform float t, mode, progress, direction;

      float falloff(float a, float b, float x) { return 1. - smoothstep(a, b, x); }
      void main() {
        vec2 base = (uv - anchor) * crop + anchor;
        vec2 p = (base - .5) * .982 + .5;
        p += mouse * (.002 + .006 * smoothstep(.28, .91, p.y));
        float x = p.x, y = p.y;
        float light = 1.;
        if (mode < .5) {
          // Three waves travelling along the curtain of the aurora
          float sky = falloff(.46, .59, y) * (1. - smoothstep(.54, .7, x) * smoothstep(.19, .31, y));
          float billow = sin(11.*x + 4.*y - t*.43) + .45*sin(24.*x - y*5. + t*.68);
          p.y += sky * .015 * billow;
          p.x += sky * (.012 * sin(x*5. + y*6. + t*.37) + .002 * sin(x*47. + t*.7));
          light += sky * (.075 * billow + .04*sin(110.*x + 27.*y + t));
          float water = smoothstep(.72, .76, y) * falloff(.49, .54, x + (y-.74)*.72);
          p.y += .0011 * water * sin(460.*y + 31.*x + 1.8*t);
          p.x += .00155 * water * sin(790.*y - 2.2*t + sin(24.*x + t));
        } else if (mode < 1.5) {
          float dust = falloff(.36,.5,y) * falloff(.65,.8,x);
          light += dust * (.09 * sin(22.*x - t + 19.*y));
          float fog = smoothstep(.56,.7,y) * falloff(.57,.63,x);
          p.x += fog * .008 * sin(21.*y + t*.29);
        } else {
          float meadow = smoothstep(.69, .96, y) * smoothstep(.46, .83, x);
          p.x += meadow * .0018 * sin(33.*x + 41.*y + t*2.4);
          light += .042 * sin(1.3*t) * falloff(.0, .26, distance(p,vec2(.68,.37)));
        }
        // Ripple the free end of the scarf. Its knot is pinned to the dog.
        vec2 knot = mode < .5 ? vec2(.649,.57) : mode < 1.5 ? vec2(.703,.619) : vec2(.63,.575);
        vec2 d = p - knot;
        float fabric = falloff(.073, .106, -d.x) * smoothstep(.0,.077,-d.x)
                     * falloff(.026,.059,abs(d.y + (mode == 1. ? d.x*.2 : 0.)));
        p.y += fabric * (.008 * sin(x*62. + 2.9*t) + .004*sin(112.*x + 4.*t));

        vec3 color = texture2D(scene, p).rgb * light;
        if (progress < 1.) {
          float wave = direction * (uv.x - .5) + .12*sin(uv.y * 4. + 3.*uv.x);
          float mixBy = smoothstep(-.46,.46, 2.3 * (progress - .5) + wave);
          vec2 from = (base - .5) * (.982 - progress*.07) + .5;
          color = mix(texture2D(previous, from).rgb, color, mixBy);
        }
        gl_FragColor = vec4(color, 1.);
      }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    const positions = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positions);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const pos = gl.getAttribLocation(program, 'pos');
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
    const uniform = name => gl.getUniformLocation(program, name);
    const tick = uniform('t'), mouse = uniform('mouse'), progress = uniform('progress');
    const texture = () => {
      const id = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, id);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      return id;
    };
    let current = texture(), previous = current, start = -2;
    gl.uniform1i(uniform('scene'), 0);
    gl.uniform1i(uniform('previous'), 1);
    function paint(img, direction) {
      if (direction) {
        if (previous !== current) gl.deleteTexture(previous);
        previous = current;
        current = texture();
        start = time;
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, current);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, previous);
      gl.uniform1f(uniform('mode'), index);
      gl.uniform1f(uniform('direction'), direction);
    }
    let quality = 1;
    function resize() {
      const ratio = layer.clientWidth / layer.clientHeight / (1672 / 941);
      const scale = quality * Math.min(1.5, devicePixelRatio, 2048 / layer.clientWidth);
      canvas.width = layer.clientWidth * scale;
      canvas.height = layer.clientHeight * scale;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uniform('crop'), Math.min(1, ratio), Math.min(1, 1 / ratio));
      gl.uniform2f(uniform('anchor'), parseFloat(getComputedStyle(still).objectPosition) / 100, .5);
    }
    function draw() {
      gl.uniform1f(tick, time);
      gl.uniform1f(progress, Math.min(1, (time - start) / 1.1));
      gl.uniform2f(mouse, pointer.x, pointer.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    paint(still, 0);
    resize();
    draw();
    layer.append(canvas);
    canvas.addEventListener('webglcontextlost', () => {
      canvas.remove();
      renderer = null;
    });
    return {
      canvas, paint, draw, resize,
      finish() { start = -2; },
      lighten() {
        if (quality <= .75) return;
        quality -= .125;
        resize();
      }
    };
  }

  // The sky also runs when textures are unavailable (including file:// previews).
  const motes = Array.from({length: 105}, (_, i) => ({
    x: Math.random(), y: Math.random(), r: Math.random() ** 2, phase: i * 47.2
  }));
  function drawSky() {
    const w = sky.width, h = sky.height;
    const scale = Math.min(1.5, devicePixelRatio);
    brush.clearRect(0, 0, w, h);
    brush.fillStyle = index === 2 ? '#ffe8b3' : '#eeffff';
    for (const [i, {x,y,r,phase}] of motes.entries()) {
      const pulse = Math.sin(phase + time * (1 + r));
      const star = i < 62;
      const radius = scale * (star ? .5 + r * .8 : .45 + r * 1.45);
      const left = x*w + (star ? 0 : Math.sin(time*.36 + phase)*17) - pointer.x * r * 14;
      const top = star ? y*h*.5 : ((y + time * (.012 + r*.023) * (index === 2 ? -1 : 1)) % 1 + 1) % 1 * h;
      const quiet = top < h * .105 || (top < h * .62 && (w < h || x < .53));
      brush.globalAlpha = ((star ? .43 : .28) + .22 * pulse) * (quiet ? .5 : 1);
      brush.beginPath();
      brush.arc(left, top, radius, 0, 2*Math.PI);
      brush.fill();
      if (star && r > .74 && !quiet) {
        const ray = radius * (3.1 + pulse*1.8);
        brush.beginPath();
        brush.moveTo(left, top - ray);
        brush.quadraticCurveTo(left, top, left + ray, top);
        brush.quadraticCurveTo(left, top, left, top + ray);
        brush.quadraticCurveTo(left, top, left - ray, top);
        brush.quadraticCurveTo(left, top, left, top - ray);
        brush.fill();
      }
    }
    const flight = (time + 4) % 9;
    if (flight < 1.35 && index !== 2) {
      const x = w * (.49 + .26 * Math.sin(Math.floor((time + 4) / 9) * 18) - flight * .18);
      const y = h * (.023 + flight * .16);
      const streak = brush.createLinearGradient(x,y,x+120,y-50);
      streak.addColorStop(0, '#ebffff');
      streak.addColorStop(1, '#78dfff00');
      brush.globalAlpha = .85 * Math.sin(Math.PI * flight / 1.35);
      brush.strokeStyle = streak;
      brush.lineWidth = scale * 1.7;
      brush.beginPath();
      brush.moveTo(x,y);
      brush.lineTo(x+120,y-50);
      brush.stroke();
    }
  }
  // Downsample just the backdrop if this device consistently misses frames.
  let samples = 0, elapsed = 0;
  function animate(now) {
    const dt = Math.min((now - last) / 1000, .08);
    last = now;
    time += dt;
    elapsed += dt;
    if (++samples === 90) {
      if (elapsed > 1.85) renderer?.lighten();
      samples = elapsed = 0;
    }
    const follow = 1 - Math.exp(-dt * 4);
    pointer.x += (pointer.toX - pointer.x) * follow;
    pointer.y += (pointer.toY - pointer.y) * follow;
    renderer?.draw();
    drawSky();
    frame = requestAnimationFrame(animate);
  }

  function sync() {
    cancelAnimationFrame(frame);
    const animateScene = visible && !reduced();
    sky.hidden = !animateScene;
    if (renderer) renderer.canvas.hidden = !animateScene;
    if (!animateScene || document.hidden) {
      renderer?.finish();
      return;
    }
    if (renderer === undefined && location.protocol !== 'file:' && still.complete && still.naturalWidth) {
      renderer = createRenderer() || null;
    }
    last = performance.now();
    frame = requestAnimationFrame(animate);
  }
  // Dim the same landscape as the banner gives way to the reading area.
  function shade() {
    const progress = Math.min(1, Math.max(0, scrollY / (hero.offsetHeight * .65)));
    world.style.setProperty('--away', progress);
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .12;
    shade();
    if (visible) window.addEventListener('scroll', shade, {passive: true});
    else window.removeEventListener('scroll', shade);
    sync();
  }, {threshold: .12}).observe(hero);
  new ResizeObserver(() => {
    const scale = Math.min(1.5, devicePixelRatio);
    sky.width = world.clientWidth * scale;
    sky.height = world.clientHeight * scale;
    shade();
    renderer?.resize();
  }).observe(layer);
  document.addEventListener('motionchange', sync);
  document.addEventListener('visibilitychange', sync);
  still.addEventListener('load', sync, {once: true});
  hero.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    pointer.toX = 2 * (e.clientX / innerWidth - .5);
    pointer.toY = 2 * (e.clientY / innerHeight - .5);
  });
  hero.addEventListener('pointerleave', () => { pointer.toX = pointer.toY = 0; });

  function showScene() {
    document.body.dataset.scene = index;
    controls.style.setProperty('--index', index);
    controls.querySelector('b').textContent = '0' + (index + 1);
    controls.querySelectorAll('.scene-title span').forEach((el, i) => el.hidden = i !== index);
  }
  async function change(step) {
    wanted = (wanted + step + sources.length) % sources.length;
    const target = wanted;
    const img = new Image();
    img.src = sources[target];
    try { await img.decode(); } catch {
      if (target === wanted) wanted = index;
      return;
    }
    if (target !== wanted || index === target) return;
    index = target;
    showScene();
    try { sessionStorage.setItem(preference, index); } catch {}
    if (renderer) renderer.paint(img, visible && !reduced() ? step : 0);
    else if (visible && !reduced()) {
      const previous = still.cloneNode();
      layer.append(previous);
      previous.animate([{opacity: 1}, {opacity: 0, transform:'scale(1.06)'}], {duration: 750, easing: 'ease-in-out'}).onfinish = () => previous.remove();
    }
    still.src = img.src;
  }
  showScene();
  controls.hidden = false;
  controls.querySelectorAll('button').forEach((button, i) => button.addEventListener('click', () => change(i ? 1 : -1)));
  controls.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') change(e.key === 'ArrowLeft' ? -1 : 1);
  });
  const onControl = e => e.target.closest('a, button');
  hero.addEventListener('click', e => {
    if (!onControl(e) && window.getSelection().isCollapsed) change(1);
  });

  // Count a trackpad burst once, including its inertial tail. Never trap page scroll.
  let lastWheel = 0, distance = 0;
  hero.addEventListener('wheel', e => {
    if (onControl(e) || e.ctrlKey || e.metaKey || e.deltaY <= Math.abs(e.deltaX)) return;
    if (e.timeStamp - lastWheel > 300) distance = 0;
    lastWheel = e.timeStamp;
    if (distance >= 40) return;
    distance += e.deltaMode ? 40 : e.deltaY;
    if (distance >= 40) change(1);
  }, { passive: true });

  let touch;
  hero.addEventListener('touchstart', e => {
    touch = e.touches.length === 1 && !onControl(e) ? e.touches[0] : null;
  }, { passive: true });
  hero.addEventListener('touchcancel', () => { touch = null; }, { passive: true });
  hero.addEventListener('touchend', e => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.clientX;
    const dy = e.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (dy > Math.max(55, 1.5 * Math.abs(dx))) change(1);
    else if (Math.abs(dx) > Math.max(55, 2 * Math.abs(dy))) change(dx > 0 ? -1 : 1);
    else return;
    if (e.cancelable) e.preventDefault(); // Do not also count the compatibility click.
  });
})();
