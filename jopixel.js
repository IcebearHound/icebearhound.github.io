(() => {
  const games = document.querySelector('#games');
  const $ = selector => games.querySelector(selector);
  const root = document.documentElement;
  const local = (zh, en) => root.lang === 'en' ? en : zh;

  // Keep the two games addressable without scrolling away from the tabs on every switch.
  const tabs = [...games.querySelectorAll('[role=tab]')];
  function rememberTab(tab) {
    const hash = '#' + tab.getAttribute('aria-controls');
    try { history.replaceState(history.state, '', hash); } catch {}
  }
  function showPanel(tab) {
    for (const button of tabs) {
      const selected = button === tab;
      button.setAttribute('aria-selected', selected);
      button.tabIndex = selected ? 0 : -1;
      $('#' + button.getAttribute('aria-controls')).hidden = !selected;
    }
    games.dispatchEvent(new Event('gamechange'));
  }
  function restoreTab() {
    if (location.hash === '#star-echo') showPanel(tabs[1]);
    else if (['#games', '#jopixelex', '#recipes'].includes(location.hash)) showPanel(tabs[0]);
  }
  $('.game-tabs').hidden = false;
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      showPanel(tab);
      rememberTab(tab);
    });
    tab.addEventListener('keydown', event => {
      const next = {ArrowLeft: 1 - index, ArrowRight: 1 - index, Home: 0, End: 1}[event.key];
      if (next === undefined) return;
      event.preventDefault();
      tabs[next].focus();
      tabs[next].click();
    });
  });
  window.addEventListener('hashchange', restoreTab);
  restoreTab();

  const cover = $('.mod-cover');
  const places = [...games.querySelectorAll('.places button')];
  const stories = [...games.querySelectorAll('.mod-story p')];
  function travel(place) {
    if (cover.dataset.place === place) return;
    cover.dataset.place = place;
    syncLight();
    places.forEach((button, index) => {
      const here = button.dataset.place === place;
      button.setAttribute('aria-pressed', here);
      stories[index].hidden = !here;
    });
  }
  $('.places').hidden = false;
  places.forEach(button => button.addEventListener('click', () => travel(button.dataset.place)));
  let touch;
  cover.addEventListener('touchstart', event => {
    touch = event.touches.length === 1 && !event.target.closest('button,a') ? event.touches[0] : null;
  }, {passive: true});
  cover.addEventListener('touchend', event => {
    if (!touch) return;
    const dx = event.changedTouches[0].clientX - touch.clientX;
    const dy = event.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) < Math.max(48, Math.abs(dy) * 1.5)) return;
    const at = places.indexOf($('.places [aria-pressed=true]'));
    travel(places[(at + places.length - Math.sign(dx)) % places.length].dataset.place);
  }, {passive: true});

  const art = $('.mod-art');
  cover.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || root.classList.contains('reduced')) return;
    const box = cover.getBoundingClientRect();
    art.style.setProperty('--pan', (event.clientX - box.left - box.width / 2) * -.02 + 'px');
    art.style.setProperty('--tilt', (event.clientY - box.top - box.height / 2) * -.02 + 'px');
  });
  cover.addEventListener('pointerleave', () => art.removeAttribute('style'));
  for (let n = 0; n < 34; n++) {
    const spark = document.createElement('i');
    spark.style.left = Math.random() * 100 + '%';
    spark.style.top = 16 + Math.random() * 86 + '%';
    spark.style.animationDelay = -Math.random() * 12 + 's';
    spark.style.animationDuration = 5 + Math.random() * 7 + 's';
    $('.motes').append(spark);
  }
  // A transparent overlay shares the illustration's 2.5:1 crop and pointer pan.
  // Only the lake reflections, portal light and occasional shooting star move.
  const light = $('.mod-art canvas');
  const ctx = light.getContext('2d');
  const lake = $('.mod-art img');
  let frame, lastPaint = 0;
  function glow(x, y, radius, color) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, 'transparent');
    ctx.fillStyle = gradient;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  function illuminate(now) {
    frame = requestAnimationFrame(illuminate);
    if (now - lastPaint < 40) return;
    lastPaint = now;
    const t = now / 1000;
    ctx.clearRect(0, 0, light.width, light.height);
    ctx.globalAlpha = .68;
    if (cover.dataset.place === 'home') {
      if (!lake.naturalWidth) return;
      // Work in half-resolution pixel rows; stop short of the pier and the bank.
      for (let y = 259; y < 347; y += 2) {
        const x = 474 + Math.max(0, y - 322);
        const width = (y < 301 ? 576 : 672) - x;
        const shift = Math.round(2.5 * Math.sin(y * 1.6 + t * 2) + 1.5 * Math.cos(y * .6 - t * 3));
        ctx.drawImage(lake, (x + shift) * 2, y * 2, width * 2, 4, x, y, width, 2);
      }
      glow(704, 224, 25 + 5 * Math.sin(t * 2), '#ffba4a9a');
      glow(800, 224, 36 + 8 * Math.cos(t * 1.6), '#ffba4a82');
    } else if (cover.dataset.place === 'moon') {
      glow(788, 264, 45 + 16 * Math.cos(t * 2), '#65ffffb0');
      const flight = t % 7;
      if (flight > 1.4) return;
      ctx.fillStyle = '#e6fcff';
      for (let i = 0; i < 22; i++) {
        ctx.globalAlpha = (1 - i / 22) * Math.sin(flight / 1.4 * Math.PI);
        ctx.fillRect(Math.round(600 - flight * 150) + i * 3, Math.round(flight * 75) - i, 3, 2);
      }
    } else {
      glow(762, 168, 74 + 18 * Math.sin(t * 2), '#ff553495');
      glow(660, 283, 50 + 12 * Math.cos(t * 3), '#ff972ba0');
      glow(810, 322, 62 + 15 * Math.sin(t * 2.4), '#ffb235a0');
    }
  }
  function syncLight() {
    cancelAnimationFrame(frame);
    light.hidden = document.hidden || !cover.classList.contains('in-view') || root.classList.contains('reduced');
    if (!light.hidden && ctx) {
      ctx.clearRect(0, 0, light.width, light.height);
      frame = requestAnimationFrame(illuminate);
    }
  }
  document.addEventListener('motionchange', syncLight);
  document.addEventListener('visibilitychange', syncLight);
  new IntersectionObserver(([entry]) => {
    cover.classList.toggle('in-view', entry.isIntersecting);
    syncLight();
  }).observe(cover);

  // JoPixelEX V8.0 shaped recipes. Each group of three slots is one row;
  // short patterns can be placed anywhere on the table. A dash is an empty slot.
  const shelves = [
    [
      ['hotpot', '火锅', 'Hot pot', 2, 'raw raw raw lettuce lettuce lettuce magma waterBucket magma',
        '岩浆块在两边，水桶放中间。一次出两锅，其中一锅可以拿去开门。',
        'Water between two magma blocks keeps both pots bubbling. Save one for a portal.', 'portal'],
      ['burger', 'JO 堡', 'JO burger', 5, 'bread bread bread potato steak lettuce bread bread bread',
        '面包铺满上下两排，中间夹熟牛肉。土豆和生菜左右对调也行。',
        'Bread across the top and bottom, steak in the middle. The potato and lettuce can swap sides.'],
      ['tea', '茶饮', 'Tea', 1, 'water leaves',
        '把水烧开得到纯净水，再配一片自己种的茶叶。喝下去会短暂获得「JOJO」效果。',
        'Boil water, then add homegrown tea leaves. Drinking it gives you a brief JOJO effect.'],
      ['beef', '合金牛肉', 'Alloy beef', 10, 'alloy alloy alloy alloy steak alloy alloy alloy alloy',
        'V0.2 就有了粉色合金牛肉。把熟牛肉围起来，一块变十块。',
        'Pink alloy beef goes back to V0.2. Surround one steak with ingots and out come ten.'],
      ['grinder', '研磨机', 'Grinder', 1, 'iron flint iron iron iron iron',
        '五块铁锭围住一块燧石。接下来就可以把熟肉磨成月饼馅了。',
        'Five iron ingots around a piece of flint. Now you can grind cooked meat for mooncakes.', 'floss'],
      ['floss', '肉松', 'Meat floss', 3, 'steak grinder',
        '熟牛肉和熟猪排都能磨出三份肉松，刚好够做一次肉松蛋黄馅。',
        'Cooked beef or pork yields three portions of floss, enough for a batch of mooncake filling.', 'flossCake'],
      ['oil', '食用油', 'Cooking oil', 1, 'peanut peanut peanut peanut peanut peanut peanut peanut bucket',
        '八颗花生和一个空桶。拿到一桶食用油，会跳出成就「油腻腻」。',
        'Eight peanuts and an empty bucket. Collect the oil to earn the “Greasy” achievement.', 'dough'],
      ['syrup', '糖浆', 'Syrup', 1, 'sugar potion',
        '把糖和一瓶药水并排放好，得到糖浆，也拿到了成就「甜蜜蜜」。',
        'Put sugar beside a potion bottle. The syrup comes with the “Sweet as Honey” achievement.', 'dough']
    ],
    [
      ['flour', '面粉', 'Flour', 1, 'wheat',
        '一株小麦就能做一份面粉。要做月饼，先给工作台的上下两排备足六份。',
        'One wheat makes one flour. Set aside six for the top and bottom rows of the mooncake recipe.', 'dough'],
      ['dough', '月饼胚', 'Dough', 1, 'flour flour flour oil milk syrup flour flour flour',
        '食用油、牛奶和糖浆夹在面粉里。做好月饼胚，才轮到挑馅。',
        'Sandwich oil, milk and syrup between the flour. Once the dough is ready, choose a filling.', 'beanCake'],
      ['beanCake', '豆沙月饼胚', 'Bean filling', 3, 'bean bean bean dough dough dough henEgg henEgg henEgg',
        '上面红豆，下面鸡蛋，能做三个月饼胚。吃下做好的豆沙月饼会解锁「思乡」。',
        'Red beans above and eggs below make three filled pastries. Eat a finished red bean mooncake to earn “Homesick”.'],
      ['flossCake', '肉松月饼胚', 'Floss filling', 1, 'floss floss floss dough dough dough henEgg henEgg henEgg',
        '把红豆换成肉松。虽然摆了三个胚，V8.0 的这张配方只出一个。',
        'Swap red beans for meat floss. Even with three portions of dough, this V8.0 recipe yields just one.'],
      ['egg', '彩蛋', 'Dyed egg', 1, '- dye - dye henEgg dye - dye -',
        '鸡蛋放正中，四周用染料围起来。多做几颗，就能给月饼上色。',
        'Place an egg at the center with dye on four sides. Make a few more to color a mooncake.', 'colorCake'],
      ['colorCake', '彩色月饼', 'Rainbow cake', 1, 'egg egg egg egg dough egg egg egg egg',
        '给月饼胚围上一圈彩蛋。攒够三块彩色月饼，可以换一枚奖章。',
        'Ring the dough with dyed eggs. Three rainbow mooncakes make a medal.', 'medal'],
      ['medal', '月饼奖章', 'Medal', 1, 'colorCake colorCake colorCake',
        '三块彩色月饼排成一行。还有一种做法：用八块豆沙月饼围住一块金锭。',
        'Line up three rainbow mooncakes, or surround a gold ingot with eight red bean mooncakes.'],
      ['badCake', '腐肉月饼', 'Spoiled cake', 1, 'badFloss badFloss badFloss dough dough dough henEgg henEgg henEgg',
        '把腐肉丢进研磨机，就有了坏肉松。吃掉这块月饼的成就叫「真·美味Ⅱ」。',
        'Rotten flesh in the grinder gives you spoiled floss. Eat the mooncake for “Truly Delicious II”.']
    ],
    [
      ['portal', '炼狱传送器', 'Infernal key', 1, 'hotpot',
        'V8.0 简化了配方。一锅火锅变成一把钥匙，连物品栏里的图标也没换。',
        'V8.0 simplified this to just one hot pot. The key even kept the same inventory icon.', 'ember'],
      ['lunar', '月球传送器', 'Lunar key', 1, 'flower',
        '一枝桂花就是最简单的做法。门框在 V8.0 改成了月壤，不再需要中秋宝石块。',
        'One sprig of osmanthus is the short recipe. In V8.0 lunar soil replaced blocks of festival gems in the frame.', 'moon'],
      ['helmet', '铜头盔', 'Copper helm', 1, 'copper copper copper copper - copper',
        '铜在 V7.1 加入。按当时的设定，铜比铁常见，做出的装备也比铁制的稍弱。',
        'Copper arrived in V7.1 as a common metal with gear a little weaker than iron.'],
      ['pick', '铝镐', 'Aluminum pick', 1, 'aluminum aluminum aluminum - stick - - stick -',
        '铜和铝在同一版加入。我把铝制装备放在了铁制装备的上一级。',
        'Aluminum arrived alongside copper. I put aluminum gear one tier above iron.'],
      ['chest', '中秋胸甲', 'Festival vest', 1, 'gem - gem gem gem gem gem gem gem',
        '中秋宝石不光能做工具。当时还给它做了一整套金灿灿的护甲。',
        'Festival gems went into more than tools. I made a whole set of golden armor for them.'],
      ['block', '粉色合金块', 'Alloy block', 1, 'alloy alloy alloy alloy alloy alloy alloy alloy alloy',
        '把最早加入模组的粉色合金攒成一块。需要时，放回工作台又能拆出九块锭。',
        'Pack the very first alloy in the mod into a block. It breaks back down into nine ingots.'],
      ['lettuceSeed', '生菜种子', 'Lettuce seed', 1, 'lettuce',
        '生菜最初叫「白菜」。V7.0 修复了堆叠问题，顺便给它换了名字。',
        'Lettuce used to be called cabbage. I renamed it in V7.0 while fixing a stacking bug.', 'burger'],
      ['peanutSeed', '花生种子', 'Peanut seed', 1, 'peanut',
        '留一颗花生做种子。收成里拿出八颗，就可以给下一批月饼备油了。',
        'Save a peanut for planting. Eight from the next harvest will make oil for mooncakes.', 'oil']
    ]
  ];
  const base = {
    raw: ['生牛肉', 'Raw beef'], magma: ['岩浆块', 'Magma block'], waterBucket: ['水桶', 'Water bucket'],
    bread: ['面包', 'Bread'], potato: ['土豆', 'Potato'], steak: ['熟牛肉', 'Steak'],
    iron: ['铁锭', 'Iron ingot'], flint: ['燧石', 'Flint'], bucket: ['空桶', 'Bucket'],
    sugar: ['糖', 'Sugar'], potion: ['药水', 'Potion'], wheat: ['小麦', 'Wheat'],
    milk: ['牛奶桶', 'Milk bucket'], henEgg: ['鸡蛋', 'Egg'], dye: ['染料', 'Dye'], stick: ['木棍', 'Stick']
  };
  const names = {
    ...base, lettuce: ['生菜', 'Lettuce'], water: ['纯净水', 'Purified water'], leaves: ['茶', 'Tea leaves'],
    alloy: ['粉色合金锭', 'Pink ingot'], peanut: ['花生', 'Peanut'], bean: ['红豆', 'Red bean'],
    badFloss: ['腐烂的肉松', 'Spoiled floss'], flower: ['桂花', 'Osmanthus'], copper: ['铜锭', 'Copper ingot'],
    aluminum: ['铝', 'Aluminum'], gem: ['中秋宝石', 'Festival gem']
  };
  const recipes = new Map();
  shelves.forEach((shelf, group) => {
    for (const [id, zh, en, count, pattern, note, translation, next] of shelf) {
      names[id] = [zh, en];
      recipes.set(id, {group, count, slots: pattern.split(' '), text: [note, translation], next});
    }
  });
  const label = id => local(...names[id]);
  function icon(id) {
    const image = new Image();
    image.loading = 'lazy';
    const texture = {portal: 'hotpot', lunar: 'flower'}[id] || id;
    image.src = './assets/jopixel/' + (base[id] ? 'ingredients.svg#' + id : 'items/' + texture + '.png');
    image.alt = '';
    return image;
  }
  const categories = [...games.querySelectorAll('.shelves button')];
  const items = $('.items');
  const matrix = $('.matrix');
  const result = $('.result');
  const nextStep = $('#continue-recipe');
  let current;

  function select(id, focus = false) {
    const {group, count, slots, text, next} = recipes.get(id);
    current = id;
    categories.forEach((button, index) => button.setAttribute('aria-pressed', index === group));
    if (items.dataset.group !== String(group)) {
      items.dataset.group = group;
      items.replaceChildren();
      for (const [key] of shelves[group]) {
        const button = document.createElement('button');
        button.dataset.id = key;
        button.append(icon(key), document.createElement('span'));
        button.addEventListener('click', () => select(key));
        items.append(button);
      }
    }
    for (const button of items.children) {
      const active = button.dataset.id === id;
      button.setAttribute('aria-pressed', active);
      button.lastChild.textContent = label(button.dataset.id);
      if (active && focus) button.focus({preventScroll: true});
    }
    const counts = new Map();
    matrix.replaceChildren();
    for (let i = 0; i < 9; i++) {
      const slot = document.createElement('div');
      const key = slots[i];
      if (key && key !== '-') {
        const ingredient = icon(key);
        ingredient.alt = slot.title = label(key);
        ingredient.style.animationDelay = i * 28 + 'ms';
        slot.append(ingredient);
        counts.set(key, (counts.get(key) || 0) + 1);
      }
      matrix.append(slot);
    }
    result.replaceChildren(icon(id));
    if (count > 1) {
      const number = document.createElement('b');
      number.textContent = count;
      result.append(number);
    }
    $('.ingredients').replaceChildren();
    for (const [key, quantity] of counts) {
      const linked = recipes.has(key);
      const ingredient = document.createElement(linked ? 'button' : 'span');
      ingredient.textContent = label(key) + ' ×' + quantity;
      if (linked) ingredient.addEventListener('click', () => select(key, true));
      $('.ingredients').append(ingredient);
    }
    $('.recipe-copy h4').textContent = label(id) + (count > 1 ? ' ×' + count : '');
    $('.recipe-copy p').textContent = local(...text);
    nextStep.hidden = !next;
    if (next) {
      nextStep.firstElementChild.textContent = recipes.has(next)
        ? local('接着做', 'Next: ') + label(next)
        : next === 'moon' ? local('去月球看看', 'Visit the Moon') : local('去炼狱看看', 'Visit the Underworld');
    }
  }
  nextStep.addEventListener('click', () => {
    const {next} = recipes.get(current);
    if (recipes.has(next)) return select(next, true);
    travel(next);
    rememberTab(tabs[0]);
    $('.places [aria-pressed=true]').focus({preventScroll: true});
    $('#jopixelex').scrollIntoView();
  });
  categories.forEach((button, i) => button.addEventListener('click', () => select(shelves[i][0][0])));
  $('#shuffle').addEventListener('click', () => {
    const others = [...recipes.keys()].filter(id => id !== current);
    select(others[Math.floor(Math.random() * others.length)]);
  });
  $('.mod-links .button').addEventListener('click', () => {
    select({home: 'hotpot', moon: 'lunar', ember: 'portal'}[cover.dataset.place]);
  });
  document.addEventListener('translate', () => select(current));
  $('#recipes').hidden = false;
  select('hotpot');

  const badges = [...games.querySelectorAll('.badge-list button')];
  const notes = [...games.querySelectorAll('.badge-info p')];
  function previewBadge(at) {
    badges.forEach((button, i) => {
      button.setAttribute('aria-pressed', i === at);
      notes[i].hidden = i !== at;
    });
  }
  badges.forEach((button, index) => button.addEventListener('click', () => previewBadge(index)));
  previewBadge(0);
  $('.badges').hidden = false;
})();
