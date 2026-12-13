(() => {
  const $ = (s) => document.querySelector(s);
  const canvas = $('canvas'),
    c = canvas.getContext('2d');
  c.scale(2, 2);
  const core = DogeCore;
  const { config: settings, score, scenery, geometry, adventure } = SaveTheDoge;
  const { worlds, chapters, bookSize, segmentBlocked, buildRescue, advanceRescue, restoreWins } = adventure;
  const totalStars = chapters.length * 3;
  const atlas = new Image(),
    honey = new Image(),
    moods = new Image();
  atlas.src = './assets/friends.webp';
  honey.src = './assets/honey.webp';
  moods.src = './assets/moods.webp';
  const panel = $('section'),
    message = $('output'),
    lobby = $('#lobby');
  const key = 'dog-rescue:2';
  const preferences = { music: true, sfx: true, vibration: false };
  let wins = restoreWins();
  let resume = 0,
    index = 0,
    level = chapters[0],
    phase = 'menu',
    pointer = null,
    paused = false,
    replay = false,
    sim;
  let points = [],
    paths = [],
    ghost = [],
    used = 0,
    strokeStartInk = 0,
    hints = 0,
    looks = [];
  let time = 0,
    finishTime = 0,
    acc = 0,
    previous = performance.now(),
    lastHit = 0,
    readyAt = 0,
    startledAt = 0;
  const sparks = [];
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify({ wins, index: resume, preferences }));
    } catch {}
  }
  function unlocked() {
    return Math.min(chapters.length - 1, wins.findLastIndex(Boolean) + 1);
  }
  try {
    const saved = localStorage.getItem(key);
    const data =
      saved === null
        ? adventure.migrate(JSON.parse(localStorage.getItem('dog-rescue:1')) || {})
        : JSON.parse(saved);
    if (data) {
      for (const k in preferences)
        if (typeof data.preferences?.[k] === 'boolean') preferences[k] = data.preferences[k];
      wins = saved === null ? data.wins : restoreWins(data.wins);
      if (Number.isInteger(data.index)) resume = index = Math.max(0, Math.min(data.index, unlocked()));
    }
  } catch {}
  function rating(l, ink) {
    return ink <= l.target ? 3 : ink <= l.target * 1.37 ? 2 : 1;
  }
  function earnedBetter(i, ink) {
    const earned = rating(chapters[i], ink);
    return earned > stars(i) || (earned === stars(i) && ink < wins[i].used);
  }
  function stars(i) {
    if (!wins[i]) return 0;
    return rating(adventure.replayLevel(chapters[i], wins[i]), wins[i].used);
  }
  function count(from = 0, to = chapters.length) {
    return chapters.slice(from, to).reduce((n, l, i) => n + stars(i + from), 0);
  }
  const number = (i) => String(i + 1).padStart(2, '0');
  function buzz(ms) {
    if (preferences.vibration) navigator.vibrate?.(ms);
  }
  function button(label, fn) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.onclick = fn;
    return b;
  }
  function dialog(title, detail, label, fn, actions = [], rating = '', kind = 'normal') {
    panel.dataset.kind = kind;
    $('strong').textContent = rating;
    $('h1').textContent = title;
    $('p').textContent = detail;
    $('#again').textContent = label;
    $('#again').onclick = fn;
    $('#actions').replaceChildren(...actions.map((a) => button(...a)));
    panel.hidden = false;
  }
  function configure(back) {
    const opts = [
      ['music', '背景音乐'],
      ['sfx', '游戏音效'],
    ];
    if (navigator.vibrate) opts.push(['vibration', '振动反馈']);
    dialog(
      '设置',
      '偏好保存在当前浏览器',
      '完成',
      back,
      opts.map(([k, label]) => [
        label + '　' + (preferences[k] ? '开' : '关'),
        () => {
          preferences[k] = !preferences[k];
          score.unlock();
          score.configure(preferences);
          buzz(25);
          save();
          configure(back);
        },
      ]),
      '',
      'settings',
    );
  }
  function menu() {
    sim?.dispose();
    sim = null;
    pointer = null;
    phase = 'menu';
    paused = false;
    panel.hidden = true;
    lobby.hidden = false;
    $('#library').hidden = true;
    $('#home').hidden = false;
    score.silence(false);
    const completed = wins.filter(Boolean).length;
    $('#total').textContent = `★ ${count()} / ${totalStars}　·　已救援 ${completed} / ${chapters.length}`;
    $('#start').textContent =
      completed === chapters.length ? '重温冒险' : completed ? '继续 · ' + number(resume) : '开始冒险';
  }
  function library(gallery, book = Math.floor(index / bookSize)) {
    menu();
    $('#home').hidden = true;
    $('#library').hidden = false;
    $('h2').textContent = gallery ? '最佳回放' : '世界地图';
    const books = $('#books');
    books.replaceChildren();
    worlds.forEach((name, b) => {
      const box = document.createElement('div');
      box.className = 'book';
      const title = button(name, () => library(gallery, b));
      title.style.backgroundImage =
        'linear-gradient(#25371722,#2c210d77),url(' + scenery.backgrounds[b] + ')';
      const total = document.createElement('small');
      const start = b * bookSize;
      const end = Math.min(start + bookSize, chapters.length);
      total.textContent = '★ ' + count(start, end) + ' / ' + (end - start) * 3;
      title.append(total);
      box.append(title);
      if (book === b) {
        const tiles = document.createElement('div');
        tiles.className = 'tiles';
        for (let i = start; i < end; i++) {
          const tile = button(number(i), () => enter(i, gallery));
          tile.disabled = gallery ? !wins[i] : i > unlocked();
          tile.title = chapters[i].name;
          tile.setAttribute('aria-label', number(i) + ' ' + chapters[i].name);
          if (wins[i]) {
            const star = document.createElement('small');
            star.textContent = '★'.repeat(stars(i));
            tile.append(star);
          } else if (!tile.disabled) tile.className = 'current';
          tiles.append(tile);
        }
        box.append(tiles);
      }
      books.append(box);
    });
  }
  function enter(i, watch = false) {
    score.unlock();
    index = i;
    level = chapters[i];
    lobby.hidden = true;
    const bg = 'url(' + scenery.backgrounds[level.book] + ')';
    $('main').style.backgroundImage = document.body.style.backgroundImage = bg;
    $('footer b').textContent = number(index) + ' · ' + level.name;
    reset();
    if (watch) {
      replay = true;
      level = adventure.replayLevel(level, wins[i]);
      paths = structuredClone(wins[i].paths);
      used = wins[i].used;
      meter();
      launch();
    } else {
      resume = i;
      save();
    }
  }
  function meter() {
    $('i').style.transform = 'scaleX(' + Math.max(0, 1 - used / level.inkLimit) + ')';
  }
  function reset() {
    level = chapters[index];
    sim?.dispose();
    sim = null;
    points = [];
    paths = [];
    pointer = null;
    ghost = [];
    replay = false;
    phase = 'ready';
    paused = false;
    panel.hidden = true;
    looks = level.dogs.map((_, i) => ({ facing: i ? 1 : -1, turnedAt: -Infinity, anxious: false }));
    readyAt = time;
    lastHit = startledAt = -Infinity;
    acc = used = 0;
    sparks.length = 0;
    $('#pause').disabled = false;
    $('#hint').disabled = false;
    hints = 0;
    score.silence(false);
    message.textContent = level.task;
    meter();
  }
  function cancelStroke(reason = paths.length ? '再画一笔 · 松手开始' : level.task) {
    used = strokeStartInk;
    points = [];
    pointer = null;
    phase = 'ready';
    meter();
    message.textContent = reason;
  }
  function pause() {
    if (phase === 'menu' || phase === 'lost' || phase === 'won') return;
    if (phase === 'draw') cancelStroke();
    paused = true;
    score.silence(true);
    dialog(
      '休息一下',
      worlds[level.book] + ' · ' + level.name + ' · 三星 ≤ ' + level.target,
      '继续游戏',
      () => {
        panel.hidden = true;
        paused = false;
        score.unlock();
        score.silence(false);
      },
      [
        ['首页', menu],
        ['设置', () => configure(pause)],
        ['重画', reset],
      ],
    );
  }
  function showHint(stage) {
    hints = stage;
    if (stage === 1) {
      message.textContent = level.hint;
      return;
    }
    const guide = level.guide[paths.length];
    ghost = stage === 2 ? [[guide[0]], [guide.at(-1)]] : [guide];
    message.textContent = stage === 2 ? '从一个光点画到另一个光点' : '沿虚线试试 · 三星 ≤ ' + level.target;
  }
  $('#start').onclick = () => enter(resume);
  $('#map').onclick = () => library(false);
  $('#gallery').onclick = () => library(true);
  $('#back').onclick = menu;
  $('#options').onclick = () => configure(() => (panel.hidden = true));
  $('#pause').onclick = pause;
  $('#reset').onclick = () => {
    score.unlock();
    reset();
  };
  $('#choose').onclick = () => library(false);
  $('#hint').onclick = () => {
    if (phase === 'ready' && !paused) showHint(Math.min(3, hints + 1));
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !paused) pause();
    score.silence(document.hidden || paused);
  });
  function burst(x, y, count) {
    for (let i = 0; i < count; i++) {
      const a = i * 2.4;
      sparks.push({
        x,
        y,
        vx: Math.cos(a) * 85,
        vy: Math.sin(a) * 75 - 55,
        start: time,
        color: ['#ffcf35', '#fffbe0', '#39baa2'][i % 3],
      });
    }
  }
  function finish() {
    phase = sim.result.state;
    const win = phase === 'won';
    finishTime = time;
    if (level.book === 0 && sim.result.reason === 'fall') {
      for (let i = 0; i < 5; i++) score.note(65 + 3 * i, 0.18, 0.06, 'sine', 0.04 * i, 7);
    }
    score.end(win);
    buzz(win ? 50 : 100);
    message.textContent = '';
    $('#pause').disabled = true;
    if (win) for (const d of sim.dogs) burst(d.position.x, d.position.y - 55, 35);
    if (replay) {
      dialog('回放结束', level.name + ' · 用墨 ' + used, '再看一次', () => enter(index, true), [
        ['我的作品', () => library(true)],
        ['再挑战', reset],
      ]);
      return;
    }
    if (win) {
      used = Math.ceil(used);
      if (!wins[index] || earnedBetter(index, used)) wins[index] = { used, paths };
      const earned = rating(level, used);
      const last = index === chapters.length - 1;
      const title = last ? '全程救援成功！' : (index + 1) % bookSize === 0 ? '新世界解锁！' : '小狗安全啦！';
      const next = index + 1;
      resume = last ? 0 : next;
      save();
      dialog(
        title,
        last
          ? `${wins.filter(Boolean).length} 关完成 · ${count()} / ${totalStars} ★`
          : '用墨 ' + used + ' · 最佳 ' + wins[index].used + ' · 三星 ≤ ' + level.target,
        last ? '回到首页' : '下一关',
        last ? menu : () => enter(next),
        [
          ['重玩', reset],
          ['最佳回放', () => enter(index, true)],
          ['地图', () => library(false)],
        ],
        '★'.repeat(earned) + '☆'.repeat(3 - earned),
      );
    } else {
      const titles = {
        sting: '哎呀，被蜇了！',
        fall: level.book === 0 ? '扑通，落水啦' : '小狗掉下去啦',
        timeout: '就差一点！',
        ball: '当心铁球！',
        balance: '木板歪啦',
      };
      dialog(
        titles[sim.result.reason] || '再试一次',
        level.hint,
        '再试一次',
        () => {
          const last = paths;
          reset();
          ghost = last;
        },
        [
          [
            '看提示',
            () => {
              reset();
              showHint(3);
            },
          ],
          ['选关', () => library(false)],
        ],
      );
    }
  }
  function append(e) {
    const r = canvas.getBoundingClientRect();
    const p = {
      x: Math.max(6, Math.min(354, ((e.clientX - r.left) * 360) / r.width)),
      y: Math.max(69, Math.min(level.book === 0 ? 507 : 521, ((e.clientY - r.top) * 640) / r.height)),
    };
    // Snap near the top surface so finger strokes can end on the ground.
    for (const b of level.platforms) {
      const top = b.y - b.h / 2;
      if (Math.abs(p.x - b.x) <= b.w / 2 + 5 && p.y > top - 6 && p.y < top + b.h) p.y = top - 6;
    }
    const a = points.at(-1) || p;
    if (points.length && geometry.distance(a, p) < settings.stroke.sampleDistance) return;
    const reserve = (level.guide.length - paths.length - 1) * settings.stroke.minimumLength;
    const remaining = Math.max(0, level.inkLimit - reserve - used);
    const { point, length, clipped } = geometry.clipToInk(a, p, remaining);
    if (segmentBlocked(level, a, point)) {
      message.textContent = '绕开角色和实物再画';
      return;
    }
    if (clipped) message.textContent = reserve ? '已为下一笔留出墨水' : '墨水不足，试试画短些';
    if (points.length && !length) return;
    if (Math.floor((used + length) / 48) > Math.floor(used / 48))
      score.note(81 + (points.length % 5), 0.07, 0.025);
    used += length;
    points.push(point);
    meter();
  }
  canvas.onpointerdown = (e) => {
    if (paused || phase !== 'ready' || e.button !== 0) return;
    score.unlock();
    strokeStartInk = used;
    pointer = e.pointerId;
    try {
      canvas.setPointerCapture(pointer);
    } catch (error) {
      if (error.name !== 'NotFoundError') throw error;
    }
    phase = 'draw';
    message.textContent = paths.length + 1 < level.guide.length ? '第一笔 · 松手后再画一笔' : '松手开始';
    append(e);
  };
  canvas.onpointermove = (e) => {
    if (e.pointerId === pointer) append(e);
  };
  canvas.onpointercancel = (e) => {
    if (e.pointerId === pointer) cancelStroke();
  };
  canvas.onpointerup = (e) => {
    if (e.pointerId !== pointer) return;
    append(e);
    pointer = null;
    if (core.length(points) < adventure.minimumStroke) return cancelStroke('再画长一点');
    const path = adventure.finishStroke(level, paths, points, strokeStartInk);
    if (!path)
      return cancelStroke(paths.length ? '两笔不能交叉或重叠，可以用端点连接' : '绕开角色和实物再画');
    used = Math.min(level.inkLimit, Math.max(used, strokeStartInk + core.length(path)));
    paths.push(path);
    meter();
    points = [];
    ghost = [];
    if (paths.length < level.guide.length) {
      phase = 'ready';
      message.textContent = '再画一笔 · 松手开始';
      if (hints >= 2) showHint(hints);
    } else launch();
  };
  function launch() {
    sim = buildRescue(level, paths);
    phase = 'run';
    $('#hint').disabled = true;
    score.note(65, 0.24, 0.12, 'triangle', 0, 12);
    message.textContent = level.duration / settings.simulation.stepsPerSecond + ' 秒';
    Matter.Events.on(sim.engine, 'collisionStart', ({ pairs }) => {
      if (pairs.some((p) => [p.bodyA.label, p.bodyB.label].includes('ball'))) {
        score.note(49, 0.28, 0.13, 'triangle', 0, -11);
        startledAt = time;
      }
    });
  }
  function line(path, ghost = false) {
    if (!path.length) return;
    c.save();
    c.beginPath();
    c.moveTo(path[0].x, path[0].y);
    for (let i = 1; i < path.length - 1; i++) {
      const a = path[i - 1],
        b = path[i],
        d = path[i + 1];
      const t = Math.min(0.5, 4 / Math.max(1, geometry.distance(a, b), geometry.distance(d, b)));
      c.lineTo(b.x + (a.x - b.x) * t, b.y + (a.y - b.y) * t);
      c.quadraticCurveTo(b.x, b.y, b.x + (d.x - b.x) * t, b.y + (d.y - b.y) * t);
    }
    c.lineTo(path.at(-1).x, path.at(-1).y);
    c.lineJoin = c.lineCap = 'round';
    if (ghost) {
      c.globalAlpha = 0.32;
      c.setLineDash([4, 9]);
    }
    c.lineWidth = ghost ? 3 : settings.stroke.width;
    c.strokeStyle = '#161937';
    c.shadowColor = '#13153455';
    c.shadowBlur = 6;
    c.shadowOffsetY = 5;
    c.stroke();
    if (!ghost) {
      c.shadowColor = 'transparent';
      c.translate(0, -1.2);
      c.lineWidth = 8;
      c.strokeStyle = '#2c335b';
      c.stroke();
    }
    c.restore();
  }
  function bee(x, y, i, direction) {
    c.save();
    c.translate(x, y);
    const wave = time * 35 + i;
    const heavy = i === 0 && level.strong;
    c.scale(direction, 1);
    if (heavy) {
      c.scale(1.3, 1.3);
      c.shadowColor = '#ffb000';
      c.shadowBlur = 15;
      c.fillStyle = '#ffac0f';
      c.beginPath();
      c.moveTo(0, -13);
      c.lineTo(-2, -20);
      c.lineTo(4, -16);
      c.lineTo(7, -22);
      c.lineTo(10, -16);
      c.lineTo(15, -19);
      c.lineTo(13, -12);
      c.fill();
    }
    c.rotate(0.13 * Math.sin(wave * 0.4) + 0.22);
    c.drawImage(atlas, 765, 745, 360, 380, -16, -24 + Math.sin(wave), 32, 34);
    c.restore();
  }
  function drawPuppy(pos, age, i) {
    let { facing, turnedAt, anxious } = looks[i];
    const idle = time - readyAt + i * 0.73;
    let target = pos.x;
    let face = [atlas, 80, 80];
    let duck = 0;
    if (phase === 'ready') {
      const curious = idle % 6 > 3.6;
      target = curious ? (level.spawn.at(-1)?.x ?? 310) : (level.hives[0]?.x ?? 55);
      if (curious) face = [moods, 690, 80];
      else face = idle % 3 > 2.82 ? [moods, 690, 700] : [moods, 80, 80];
    } else if (phase === 'draw') {
      target = points.at(-1)?.x ?? pos.x;
      face = [moods, 690, 80];
    } else if (phase === 'run') {
      let distance = Infinity;
      for (const { position } of [...sim.bees, ...sim.balls]) {
        const d = geometry.distance(position, pos);
        if (d < distance) {
          distance = d;
          target = position.x;
        }
      }
      anxious = distance < (anxious ? 180 : 150);
      if (!anxious) face = [moods, 690, 80];
      const elapsed = time - startledAt;
      if (elapsed < 0.28) {
        face = [moods, 80, 700];
        duck = 6 * Math.sin((Math.PI * elapsed) / 0.28);
      }
    } else if (phase === 'won') face = [atlas, 700, 80];
    else face = sim.result.reason === 'sting' ? [atlas, 80, 710] : [moods, 80, 700];

    // A dead zone and a cooldown prevent rapid flips when bees cross paths.
    if ((target - pos.x) * facing < -18 && time - turnedAt > (phase === 'draw' ? 0.12 : 0.48)) {
      facing *= -1;
      turnedAt = time;
    }
    looks[i] = { facing, turnedAt, anxious };
    if (!face[0].naturalWidth) face = [atlas, 80, 80];
    const jump = phase === 'won' ? Math.abs(Math.sin(age * 7)) * 24 * Math.exp(-age) : 0;
    const height = 84 + Math.sin(time * 4) * 1.7 - duck;
    c.save();
    c.translate(pos.x, pos.y + 39 - jump);
    c.scale(facing, 1);
    c.drawImage(...face, 470, 470, -43, -height, 86, height);
    c.restore();
  }
  function render() {
    c.clearRect(0, 0, 360, 640);
    if (!atlas.naturalWidth || !honey.naturalWidth) return;
    scenery.paint(c, level, sim, time, honey);
    const end = phase === 'won' || phase === 'lost';
    const age = time - finishTime;
    level.dogs.forEach((dog, i) => {
      const pos = sim?.dogs[i].position || dog;
      const base = level.platforms.find(
        (p) => Math.abs(pos.x - p.x) <= p.w / 2 && Math.abs(p.y - p.h / 2 - pos.y - core.DOG_RADIUS) < 5,
      );
      if (base) {
        c.fillStyle = '#50432055';
        c.beginPath();
        c.ellipse(pos.x, pos.y + core.DOG_RADIUS, 42, 5, 0, 0, Math.PI * 2);
        c.fill();
      }
      drawPuppy(pos, age, i);
    });
    if (!sim) {
      for (const path of ghost) {
        if (path.length === 1) {
          c.fillStyle = '#ffc421';
          c.beginPath();
          c.arc(path[0].x, path[0].y, 9 + Math.sin(time * 6) * 2, 0, 2 * Math.PI);
          c.fill();
        } else line(path, true);
      }
      paths.forEach((p) => line(p));
      line(points);
      level.spawn.forEach((p, i) => {
        bee(p.x + 5 * Math.sin(time * 2 + i), p.y + 5 * Math.cos(time * 3 + i), i, p.x > 180 ? -1 : 1);
      });
    } else {
      if (!end) for (const body of sim.lines) core.worldStrokePoints(body).forEach((p) => line(p));
      sim.bees.forEach((b, i) => {
        const { x, y } = b.position;
        if (!end || age < 0.8)
          bee(end ? x + (i - 1.5) * age * 125 : x, end ? y - age * 650 : y, i, b.velocity.x < -0.1 ? -1 : 1);
      });
    }
    for (const pin of level.pins) {
      if (!sim && adventure.touchesPin([...paths, points], pin)) {
        c.beginPath();
        c.arc(pin.x, pin.y, 18, 0, Math.PI * 2);
        c.strokeStyle = '#fffbd3';
        c.lineWidth = 3;
        c.stroke();
      }
      scenery.pin(c, pin);
    }
    for (const s of sparks) {
      const dt = time - s.start;
      if (dt > 0.65) continue;
      c.save();
      c.translate(s.x + s.vx * dt, s.y + s.vy * dt + 115 * dt * dt);
      c.rotate(dt * 7);
      c.globalAlpha = 1 - dt / 0.65;
      c.fillStyle = s.color;
      c.fillRect(-2, -4, 4, 8);
      c.restore();
    }
  }
  function frame(now) {
    const dt = Math.min(0.08, (now - previous) / 1000);
    previous = now;
    if (!paused && phase !== 'menu') {
      time += dt;
      if (phase === 'run') {
        acc += dt * 1000;
        while (acc >= core.STEP && !sim.result) {
          acc -= core.STEP;
          const before = sim.triggered.size;
          advanceRescue(sim);
          if (sim.triggered.size > before) {
            const trigger = Array.from(sim.triggered).at(-1);
            const at = level.platforms.find((p) => p[trigger]) ?? sim.dog.position;
            burst(at.x, at.y, 10);
            score.note(
              trigger === 'fragile' ? 44 : 79,
              0.22,
              0.09,
              'triangle',
              0,
              trigger === 'spring' ? 12 : -4,
            );
          }
          for (const b of sim.bees) {
            const hit = b.plugin.impact;
            if (hit.active && hit.point && time - lastHit > 0.16) {
              lastHit = time;
              if (time - startledAt > 0.85) startledAt = time;
              burst(hit.point.x, hit.point.y, 6);
              score.note(78, 0.13, 0.09, 'sine', 0, -15);
            }
          }
        }
        const label =
          (replay ? '回放 · ' : '') +
          (level.catch && sim.stableTicks > 0
            ? '站稳啦 · ' + Math.min(100, Math.floor((sim.stableTicks / adventure.settleSteps) * 100)) + '%'
            : Math.ceil((level.duration - sim.ticks) / settings.simulation.stepsPerSecond) + ' 秒');
        if (message.textContent !== label) message.textContent = label;
        if (sim.result) finish();
        else score.swarmSound(sim);
      }
      if (phase === 'ready' || phase === 'draw' || phase === 'run')
        score.play(phase, level.duration - (sim?.ticks || 0), level.book);
      render();
    }
    requestAnimationFrame(frame);
  }
  score.configure(preferences);
  menu();
  requestAnimationFrame(frame);
})();
