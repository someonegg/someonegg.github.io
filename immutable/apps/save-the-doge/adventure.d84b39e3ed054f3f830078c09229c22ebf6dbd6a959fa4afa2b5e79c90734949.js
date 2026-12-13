// Design coordinates are in the 360 × 640 playfield. Platforms use their top edge.
SaveTheDoge.adventure = (() => {
  const {
    config: settings,
    meadow: { startRescue },
  } = SaveTheDoge;
  const worlds = ['河谷奇遇', '奇妙工坊', '机关乐园'];
  const bookSize = 10;
  const settleSteps = settings.simulation.stepsPerSecond * 1.5;
  const chapters = [];
  const pt = (x, y) => ({ x, y });
  const path = (...xy) => Array.from({ length: xy.length / 2 }, (_, i) => pt(xy[i * 2], xy[i * 2 + 1]));
  const ledge = (left, right, top, h = 28) => ({ x: (left + right) / 2, y: top + h / 2, w: right - left, h });
  const hills = (left, right, y = 430) => [ledge(-10, left, y, 160), ledge(right, 370, y, 160)];
  const roof = (x, y, r = 61, h = 97) =>
    path(
      x - r,
      y - 8,
      x - r,
      y - h + 18,
      x - r + 18,
      y - h,
      x + r - 18,
      y - h,
      x + r,
      y - h + 18,
      x + r,
      y - 8,
    );
  const east = path(305, 140, 265, 189, 226, 223);
  const both = path(55, 140, 104, 193, 305, 140, 256, 193);
  const catchDog = '接住小狗，别落水';
  const goal = '让小狗滚到红旗处';
  const nails = '画线穿过金钉就能固定';
  function add(name, task, hint, dogs, platforms, bees, guide, extra = {}) {
    const i = chapters.length;
    const book = Math.floor(i / bookSize);
    const spawn = bees || [];
    const hives = spawn.length ? [{ ...spawn[0], count: spawn.length }] : [];
    const size = Math.ceil(guide.reduce((v, p) => v + DogeCore.length(p), 0));
    const requires = ['switch', 'spring', 'fragile'].filter((key) => platforms.some((p) => p[key]));
    if (extra.ride) requires.push('ride');
    if (extra.balls && platforms.some((p) => p.pivot)) requires.push('pivot');
    chapters.push({
      id: 'rescue-' + i,
      name,
      task,
      hint,
      dogs,
      dog: dogs[0],
      platforms,
      spawn,
      hives,
      guide,
      book,
      pins: [],
      balls: [],
      dangerY: book === 0 ? 514 : 550,
      inkLimit: Math.max(380, Math.ceil(size * 1.8)),
      target: Math.ceil(size * 1.07),
      catch: book === 0 && !spawn.length && !extra.goal,
      requires,
      duration: (book === 2 ? 10 : 6) * settings.simulation.stepsPerSecond,
      ...extra,
    });
  }
  add('第一座桥', '一笔架桥，松手接住小狗', '桥两端要跨过河岸。', path(180, 205), hills(97, 263), null, [
    path(67, 420, 293, 420),
  ]);
  add(
    '弯弯的河',
    '有微风，画个弧线兜住它',
    '两端搭岸，中间向下弯。',
    path(125, 180),
    hills(70, 258, 388),
    null,
    [path(42, 377, 84, 377, 140, 419, 205, 419, 246, 377, 287, 377)],
    { wind: 0.55, legacy: { wind: 0 } },
  );
  add(
    '一起落下',
    '接住两只小狗',
    '桥面留宽，两端各搭住一块岩石。',
    path(112, 178, 247, 271),
    hills(54, 306),
    null,
    [path(28, 420, 334, 420)],
  );
  add(
    '高低两岸',
    catchDog,
    '右岸更低，试试在中间留个凹槽。',
    path(188, 216),
    [ledge(0, 85, 340, 220), ledge(266, 360, 420, 140)],
    null,
    [path(64, 330, 94, 330, 148, 427, 211, 427, 251, 411, 299, 411)],
  );
  add(
    '悬空金钉',
    nails,
    '穿过一颗金钉，另一端也不会掉。',
    path(175, 195),
    [],
    null,
    [path(76, 354, 175, 398, 257, 360)],
    { pins: path(76, 354) },
  );
  add(
    '顺流而下',
    goal,
    '从金钉向右下方画一条滑梯。',
    path(75, 165),
    [ledge(242, 360, 455, 130)],
    null,
    [path(37, 263, 270, 431)],
    { pins: path(37, 263), goal: pt(291, 419) },
  );
  add(
    '回到左岸',
    goal,
    '绕开高台，让小狗向左滑。',
    path(286, 175),
    [ledge(0, 100, 449, 130), ledge(100, 166, 236)],
    null,
    [path(323, 295, 68, 431)],
    { pins: path(323, 295), goal: pt(52, 413) },
  );
  add(
    '风吹过河',
    '顶住右风，接住小狗',
    '右侧画高一点，防止小狗滚出去。',
    path(134, 184),
    hills(71, 285, 408),
    null,
    [path(36, 400, 85, 400, 176, 442, 238, 442, 275, 351, 323, 400)],
    { wind: 1 },
  );
  add(
    '分开的溪谷',
    '两笔，接住两只小狗',
    '两侧分别架桥，借用中间的小岛。',
    path(93, 168, 269, 216),
    [ledge(0, 44, 375, 180), ledge(155, 205, 375, 180), ledge(315, 360, 438, 120)],
    null,
    [path(19, 365, 176, 365), path(191, 365, 216, 365, 240, 445, 281, 445, 306, 429, 343, 429)],
  );
  add(
    '飞瀑蜂群',
    '两笔，接住它再挡住蜜蜂',
    '先架桥，再把屋顶固定在金钉上。',
    path(180, 284),
    hills(82, 278, 441),
    path(46, 140, 298, 163, 80, 200),
    [path(55, 431, 302, 431), path(98, 418, 98, 216, 260, 216, 260, 418)],
    { pins: path(98, 216) },
  );

  const pad = (x, y) => ({ ...ledge(x - 38, x + 38, y, 16), switch: true });
  const bench = ledge(12, 348, 483, 35);
  const seesaw = { x: 180, y: 420, w: 276, h: 22, pivot: true };
  const drop = '挡住落下的铁球';
  add(
    '当心头顶',
    drop,
    '在两根柱子上搭起挡板。',
    path(180, 447),
    [bench, ledge(63, 103, 360, 123), ledge(257, 297, 360, 123)],
    null,
    [path(84, 352, 277, 352)],
    { balls: path(180, 132) },
  );
  add(
    '滚珠滑道',
    goal,
    '铁球会从左边掉下，快把小狗送到右边。',
    path(100, 229),
    [ledge(250, 360, 461)],
    null,
    [path(49, 309, 281, 446)],
    { pins: path(49, 309), balls: path(34, 116), goal: pt(304, 425) },
  );
  add(
    '平衡木',
    '配平木板，让指针留在绿区',
    '右边偏重，给左边的小狗画个围栏。',
    path(117, 373),
    [seesaw],
    null,
    [path(60, 397, 60, 309, 169, 309, 169, 397)],
    { weight: pt(243, 375) },
  );
  add(
    '铁雨',
    '引铁球压绿钮，撑起防护板',
    '画一段短坡，让左球先碰到绿钮。',
    path(183, 447),
    [bench, pad(105, 175), { ...ledge(106, 300, 364), shutter: true }],
    null,
    [path(16, 131, 60, 166)],
    {
      balls: path(49, 99, 197, 109, 263, 135),
      pins: path(16, 131),
      legacy: {
        platforms: [bench],
        balls: path(96, 131, 179, 170, 266, 105),
        pins: path(180, 281),
        inkLimit: 557,
        target: 331,
      },
    },
  );
  add(
    '传送台',
    '让小狗搭上木板，到达红旗',
    '从右边金钉向左下画，落到驶来的木板上。',
    path(264, 158),
    [{ ...ledge(0, 132, 432), travel: 197 }],
    null,
    [path(310, 235, 154, 322)],
    {
      pins: path(310, 235),
      goal: pt(253, 396),
      ride: true,
      legacy: {
        platforms: [{ ...ledge(0, 105, 412), travel: 178 }],
        pins: path(84, 300),
        goal: null,
        ride: false,
        inkLimit: 553,
        target: 329,
      },
    },
  );
  add(
    '逆风屋',
    '顶住左风，躲开大力蜂',
    '用金钉固定屋顶，挡住风和蜜蜂。',
    path(180, 447),
    [bench],
    east,
    [roof(180, 483, 80, 110)],
    { pins: path(118, 373), strong: true, wind: -1 },
  );
  add(
    '小小跷跷板',
    '两只一起守住平衡木',
    '画出对称的防线，让木板保持水平。',
    path(108, 373, 252, 373),
    [seesaw],
    both,
    [roof(180, 409, 122, 100)],
    { pins: path(180, 309) },
  );
  add(
    '工坊夜班',
    '两笔，分别挡住铁球和蜜蜂',
    '左边用斜顶弹开铁球，右边要封住。',
    path(79, 447, 268, 447),
    [bench],
    east,
    [roof(79, 483, 54, 107), roof(268, 483, 57, 105)],
    { balls: path(69, 150), pins: path(43, 376) },
  );
  add(
    '最后的滑梯',
    goal,
    '从右上方滑到左下方的红旗，避开移动木板。',
    path(288, 152),
    [ledge(0, 114, 471), { ...ledge(14, 106, 264), travel: 106 }],
    null,
    [path(331, 277, 72, 454)],
    { goal: pt(54, 435), pins: path(331, 277), wind: -1 },
  );
  add(
    '团圆时刻',
    '两笔，挡住蜂群和铁球',
    '把屋顶固定在金钉上，第二笔兜住两只。',
    path(103, 290, 254, 303),
    [ledge(0, 54, 465), ledge(307, 360, 465)],
    both,
    [path(50, 435, 50, 226, 310, 226, 310, 435), path(24, 455, 335, 455)],
    { balls: path(180, 119), pins: path(50, 226), strong: true },
  );

  // Park switches latch on the first impact. Distances and launch speeds use playfield units.
  const lift = (left, right, y, rise) => ({ ...ledge(left, right, y), rise });
  const spring = (left, right, y, vx, vy) => ({ ...ledge(left, right, y), spring: { x: vx, y: vy } });
  const gate = (left, right, y) => ({ ...ledge(left, right, y, 18), gate: true });
  const chute = path(26, 187, 155, 264);
  add(
    '打开大门',
    '铁球压下绿钮，打开闸门',
    '从左上金钉向右下画，送铁球到绿钮。',
    path(277, 242),
    [pad(200, 329), gate(218, 340, 278), ledge(211, 360, 485)],
    null,
    [chute],
    { pins: [chute[0]], balls: path(66, 110), goal: pt(277, 449) },
  );
  add(
    '弹弹乐',
    '送小狗上弹簧，跳到红旗',
    '沿金钉画短滑道，落在橙色弹簧上。',
    path(59, 143),
    [spring(115, 216, 467, 4, -12), ledge(256, 360, 343)],
    null,
    [path(22, 227, 127, 315)],
    { pins: path(22, 227), goal: pt(305, 307) },
  );
  add(
    '小狗电梯',
    '用铁球启动升降台',
    '从右侧金钉向左下画，瞄准绿钮。',
    path(65, 433),
    [lift(8, 125, 469, 240), pad(164, 359)],
    null,
    [path(335, 190, 218, 278)],
    { pins: path(335, 190), balls: path(298, 107), goal: pt(65, 193) },
  );
  add(
    '破墙而出',
    '用铁球砸碎裂纹木板',
    '把铁球引到木板左端，避开右边的小狗。',
    path(286, 332),
    [{ ...ledge(130, 350, 368), fragile: true }, ledge(224, 360, 497)],
    null,
    [path(21, 200, 116, 264)],
    { pins: path(21, 200), balls: path(59, 118), goal: pt(286, 461) },
  );
  add(
    '重量的秘密',
    '送铁球上跷跷板，抬起小狗',
    '向左下画短坡，让铁球落在木板左端。',
    path(274, 373),
    [seesaw, ledge(312, 335, 312, 97)],
    null,
    [path(224, 193, 132, 258)],
    { pins: path(224, 193), balls: path(190, 110), heavy: true, goal: pt(272, 303) },
  );
  add(
    '空中接力',
    '接住弹起的小狗，送到红旗',
    '从空中的金钉向右下画，接上右边高台。',
    path(54, 271),
    [spring(0, 112, 480, 4.5, -17), ledge(277, 360, 389)],
    null,
    [path(157, 304, 294, 375)],
    { pins: path(157, 304), goal: pt(316, 353) },
  );
  add(
    '兵分两路',
    '两笔，先开门再送小狗到旗边',
    '上方接铁球去绿钮，下方接小狗向左滑。',
    path(277, 207),
    [pad(167, 287), gate(225, 341, 243), ledge(0, 102, 496)],
    null,
    [path(26, 165, 129, 225), path(322, 318, 79, 480)],
    { pins: path(26, 165, 322, 318), balls: path(65, 99), goal: pt(49, 460) },
  );
  add(
    '蜂巢危机',
    '压下绿钮，封住蜂群再开门',
    '向右下引导铁球，绿钮会同时关上蜂巢。',
    path(286, 315),
    [
      pad(161, 285),
      gate(217, 353, 351),
      ledge(217, 360, 498),
      ledge(203, 219, 241, 400),
      { ...ledge(203, 219, -10, 251), shutter: true },
    ],
    path(40, 355, 81, 410, 27, 464),
    [path(19, 165, 106, 223)],
    { pins: path(19, 165), balls: path(59, 101), goal: pt(286, 462) },
  );
  add(
    '完美时机',
    '弹上移动台，搭车去红旗',
    '从左侧金钉画短坡，送小狗落到弹簧上。',
    path(68, 137),
    [{ ...ledge(225, 355, 468), travel: -219 }, spring(121, 202, 340, 3, -7)],
    null,
    [path(25, 235, 105, 298)],
    { pins: path(25, 235), ride: true, goal: pt(66, 432) },
  );
  add(
    '奇妙大冒险',
    '两笔，启动电梯，借弹簧飞向红旗',
    '左上送铁球压绿钮，右下画滑梯接到弹簧。',
    path(292, 434),
    [
      pad(139, 218),
      { ...lift(243, 350, 470, 180), eject: -5 },
      spring(90, 140, 481, -3.4, -12),
      ledge(0, 87, 363),
    ],
    null,
    [path(22, 154, 91, 192), path(239, 317, 215, 355)],
    { pins: path(22, 154, 239, 317), balls: path(59, 95), goal: pt(45, 327) },
  );

  function segmentBlocked(level, a, b) {
    const distance = (p) => DogeCore.pointSegmentDistance(p, a, b);
    if (
      level.dogs.some((p) => distance(p) < DogeCore.DOG_RADIUS + settings.stroke.width / 2 + 1) ||
      level.spawn.some((p) => distance(p) < 18) ||
      level.hives.some((p) => distance(p) < 31) ||
      level.balls.some((p) => distance(p) < 26) ||
      (level.weight && distance(level.weight) < 25)
    )
      return true;
    return level.platforms.some((p) => {
      let low = 0,
        high = 1;
      for (const axis of ['x', 'y']) {
        const half = (axis === 'x' ? p.w : p.h) / 2 + 5.9;
        const d = b[axis] - a[axis],
          offset = p[axis] - a[axis];
        if (!d) {
          if (Math.abs(offset) > half) return false;
          continue;
        }
        const t1 = (offset - half) / d,
          t2 = (offset + half) / d;
        low = Math.max(low, Math.min(t1, t2));
        high = Math.min(high, Math.max(t1, t2));
      }
      return low <= high;
    });
  }

  const minimumStroke = settings.stroke.minimumLength - settings.stroke.comparisonEpsilon;
  function finishStroke(level, paths, points, strokeStartInk) {
    const strokes = paths.map((points) => ({ points }));
    const valid = (path) => {
      const length = DogeCore.length(path);
      return (
        length >= minimumStroke &&
        strokeStartInk + length <= level.inkLimit + settings.stroke.comparisonEpsilon &&
        !path.slice(1).some((p, i) => segmentBlocked(level, path[i], p)) &&
        !DogeCore.strokeIntersectionInvalid(path, strokes)
      );
    };
    // Prefer a smooth joint, but keep the drawn route if simplification cuts through an obstacle.
    for (const candidate of [DogeCore.simplify(points), points]) {
      if (strokes.length) {
        const joined = DogeCore.snapStroke(candidate, strokes);
        if (valid(joined)) return joined;
      }
      if (valid(candidate)) return candidate;
    }
    return null;
  }

  function touchesPin(paths, pin) {
    return paths.some((path) =>
      path.some(
        (point, i) =>
          i > 0 && DogeCore.pointSegmentDistance(pin, path[i - 1], point) <= settings.stroke.pinDistance,
      ),
    );
  }

  function buildRescue(level, paths) {
    const { Body, Bodies, Composite, Events, Constraint } = Matter;
    const sim = startRescue(paths[0], level, paths);
    const add = (body) => {
      Composite.add(sim.engine.world, body);
      return body;
    };
    for (const { x, y } of level.dogs.slice(1)) {
      sim.dogs.push(add(Bodies.circle(x, y, DogeCore.DOG_RADIUS, { ...settings.dog, label: 'dog' })));
    }
    sim.balls = level.balls.map((p) =>
      add(
        Bodies.circle(p.x, p.y, 18, {
          label: 'ball',
          density: level.heavy ? 0.034 : 0.004,
          restitution: 0.32,
        }),
      ),
    );
    sim.triggered = new Set();
    sim.stableTicks = 0;
    if (level.weight)
      sim.weight = add(
        Bodies.rectangle(level.weight.x, level.weight.y, 36, 42, { density: 0.0155, friction: 1 }),
      );
    level.platforms.forEach((p, i) => {
      // Keep the terrain indices stable for collision lookup and rendering.
      if (p.shutter) {
        sim.terrain[i].isSensor = true;
        Composite.remove(sim.engine.world, sim.terrain[i]);
      }
      if (!p.pivot) return;
      Composite.remove(sim.engine.world, sim.terrain[i]);
      const body = (sim.terrain[i] = add(
        Bodies.rectangle(p.x, p.y, p.w, p.h, { friction: 1, label: 'terrain' }),
      ));
      Body.setDensity(body, 0.002);
      body.frictionAir = 0.09;
      sim.beam = body;
      add(Constraint.create({ bodyA: body, pointB: { ...body.position }, length: 0, stiffness: 1 }));
    });
    if (level.pins.length) {
      for (const body of sim.lines) {
        const lines = DogeCore.worldStrokePoints(body);
        if (level.pins.some((pin) => touchesPin(lines, pin))) Body.setStatic(body, true);
      }
    }
    if (level.strong) {
      const bee = sim.bees[0];
      Body.setDensity(bee, 0.00072);
      bee.plugin.strong = true;
    }
    Events.on(sim.engine, 'collisionStart', ({ pairs }) => {
      for (const pair of pairs) {
        const a = pair.bodyA.parent,
          b = pair.bodyB.parent;
        const i = sim.terrain.indexOf(a);
        const terrain = i >= 0 ? a : b;
        const p = level.platforms[i >= 0 ? i : sim.terrain.indexOf(b)];
        const actor = i >= 0 ? b : a;
        if (p && actor.label === 'ball') {
          if (p.switch && actor.position.y < p.y && !sim.triggered.has('switch')) {
            sim.triggered.add('switch');
            sim.latched = actor;
          }
          if (p.fragile && actor.speed > 3) sim.triggered.add('fragile');
          if (p.pivot) sim.triggered.add('pivot');
        }
        if (p && actor.label === 'dog' && actor.position.y < terrain.position.y - p.h / 2) {
          if (level.ride && p.travel) {
            sim.carrier = terrain;
            sim.boardedAt = terrain.position.x;
          }
          if (p.spring && actor.velocity.y > 0) sim.launch = p.spring;
        }
        if (a.label === 'ball' && b.label === 'dog') sim.fail('ball', b.position);
        if (b.label === 'ball' && a.label === 'dog') sim.fail('ball', a.position);
      }
    });
    return sim;
  }

  function advanceRescue(sim) {
    if (sim.result) return sim.result;
    const { level } = sim;
    level.platforms.forEach((p, i) => {
      const body = sim.terrain[i];
      if ((p.fragile && sim.triggered.has('fragile')) || (p.gate && sim.triggered.has('switch'))) {
        if (!body.isSensor) {
          body.isSensor = true;
          Matter.Composite.remove(sim.engine.world, body);
        }
      }
      if (sim.triggered.has('switch')) {
        if (p.shutter && body.isSensor) {
          body.isSensor = false;
          Matter.Composite.add(sim.engine.world, body);
        }
        if (p.rise && body.position.y <= p.y - p.rise && body.velocity.y)
          Matter.Body.setVelocity(body, { x: 0, y: 0 });
        if (p.rise && body.position.y > p.y - p.rise) {
          const y = Math.max(p.y - p.rise, body.position.y - 2.5);
          Matter.Body.setPosition(body, { x: p.x, y }, true);
          if (
            y === p.y - p.rise &&
            p.eject &&
            Math.abs(sim.dog.position.x - p.x) < p.w / 2 &&
            Math.abs(sim.dog.position.y + DogeCore.DOG_RADIUS - body.bounds.min.y) < 8
          )
            Matter.Body.setVelocity(sim.dog, { x: p.eject, y: -2 });
        }
      }
      if (p.travel)
        Matter.Body.setPosition(
          body,
          { x: p.x + (p.travel * (1 - Math.cos(sim.ticks * 0.036))) / 2, y: p.y },
          true,
        );
    });
    if (level.wind) {
      for (const body of [...sim.lines, ...sim.dogs]) {
        if (!body.isStatic)
          Matter.Body.applyForce(body, body.position, { x: body.mass * 0.00014 * level.wind, y: 0 });
      }
    }
    if (sim.beam) {
      const b = sim.beam;
      const angle = Math.max(-0.24, Math.min(0.24, b.angle));
      if (angle !== b.angle) {
        Matter.Body.setAngle(b, angle);
        Matter.Body.setAngularVelocity(b, 0);
      }
      Matter.Body.applyForce(b, { x: b.position.x + 100, y: b.position.y }, { x: 0, y: -0.12 * b.angle });
    }
    return sim.step(checkOutcome);
  }

  // Apply contact effects after Matter has finished resolving collisions for this step.
  function applyContacts(sim) {
    if (sim.latched) {
      Matter.Body.setStatic(sim.latched, true);
      sim.latched = null;
    }
    if (sim.launch) {
      Matter.Body.setVelocity(sim.dog, sim.launch);
      sim.triggered.add('spring');
      sim.launch = null;
    }
    if (sim.carrier) {
      const platform = sim.carrier;
      const dog = sim.dog;
      const riding =
        Math.abs(dog.position.x - platform.position.x) <
          (platform.bounds.max.x - platform.bounds.min.x) / 2 &&
        Math.abs(dog.position.y + DogeCore.DOG_RADIUS - platform.bounds.min.y) < 3;
      if (!riding) sim.carrier = null;
      else {
        // A grippy conveyor carries the dog even when the platform reverses direction.
        Matter.Body.setVelocity(dog, {
          x: 0.75 * dog.velocity.x + 0.25 * platform.velocity.x,
          y: dog.velocity.y,
        });
        if (Math.abs(platform.position.x - sim.boardedAt) > 55) sim.triggered.add('ride');
      }
    }
  }

  function checkOutcome(sim) {
    applyContacts(sim);
    const { level, ticks } = sim;
    const expired = ticks >= level.duration;
    if (level.catch) {
      const settled = sim.dogs.every((dog) => dog.speed < 0.35);
      sim.stableTicks = settled ? sim.stableTicks + 1 : 0;
      if (sim.stableTicks >= settleSteps) sim.result = { state: 'won', ticks };
      else if (expired) sim.fail('timeout', sim.dog.position);
    }
    if (expired && level.weight && sim.beam && Math.abs(sim.beam.angle) > 0.065)
      sim.fail('balance', sim.beam.position);
    const activated = level.requires.every((key) => sim.triggered.has(key));
    if (expired && !level.goal && !activated) sim.fail('timeout', sim.dog.position);
    if (level.goal && !sim.result) {
      const p = sim.dog.position;
      if (activated && Math.hypot(p.x - level.goal.x, p.y - level.goal.y) < 39)
        sim.result = { state: 'won', ticks };
      else if (expired) sim.fail('timeout', p);
    }
  }

  function validPoint(p) {
    return (
      Number.isFinite(p?.x) &&
      p.x >= 0 &&
      p.x <= settings.world.width &&
      Number.isFinite(p.y) &&
      p.y >= 0 &&
      p.y < 560
    );
  }

  function validPlan(plan, level) {
    if (!Array.isArray(plan) || plan.length !== level.guide.length) return false;
    // Include the starting point and a final segment shorter than the sampling distance.
    const maxPoints = Math.floor(level.inkLimit / settings.stroke.sampleDistance) + 2;
    return plan.every(
      (path) => Array.isArray(path) && path.length >= 2 && path.length <= maxPoints && path.every(validPoint),
    );
  }

  function replayLevel(level, win) {
    return win?.legacy ? { ...level, ...level.legacy, catch: false, requires: [] } : level;
  }

  // Version 1 started with ten grassland levels, and the two middle valley lessons swapped places.
  const legacyOrder = [10, 11, 13, 12, ...Array.from({ length: 16 }, (_, i) => i + 14)];
  function migrate(data) {
    const records = legacyOrder.map((old) => {
      const record = data.wins?.[old];
      return record && { ...record, legacy: true };
    });
    const wins = restoreWins(records);
    const firstMissing = wins.findIndex((win) => !win);
    const previous = legacyOrder.indexOf(data.index);
    // A completed campaign resumes at the park. Grassland saves start at the first valid gap.
    const index = previous < 0 || firstMissing === legacyOrder.length ? firstMissing : previous;
    return { wins, index, preferences: data.preferences };
  }

  function restoreWins(records) {
    return chapters.map((level, i) => {
      const win = records?.[i];
      const legacy = win?.legacy === true && i < legacyOrder.length;
      if (
        !validPlan(win?.paths, replayLevel(level, { legacy })) ||
        !Number.isFinite(win.used) ||
        win.used < 1
      )
        return null;
      return {
        ...(legacy && { legacy }),
        used: win.used,
        paths: win.paths.map((path) => path.map(({ x, y }) => ({ x, y }))),
      };
    });
  }

  return {
    minimumStroke,
    finishStroke,
    touchesPin,
    restoreWins,
    migrate,
    replayLevel,
    worlds,
    bookSize,
    settleSteps,
    chapters,
    segmentBlocked,
    buildRescue,
    advanceRescue,
  };
})();
