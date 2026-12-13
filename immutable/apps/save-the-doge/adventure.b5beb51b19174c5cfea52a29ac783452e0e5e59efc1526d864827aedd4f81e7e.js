// Design coordinates are in the 360 × 640 playfield. Platforms use their top edge.
SaveTheDoge.adventure = (() => {
  const {
    config: settings,
    meadow: { meadow, swarm, startRescue },
  } = SaveTheDoge;
  const worlds = ['蜂蜜草原', '河谷奇遇', '奇妙工坊'];
  const bookSize = 10;
  const chapters = [];
  const pt = (x, y) => ({ x, y });
  const path = (...xy) => Array.from({ length: xy.length / 2 }, (_, i) => pt(xy[i * 2], xy[i * 2 + 1]));
  const ledge = (left, right, top, h = 28) => ({ x: (left + right) / 2, y: top + h / 2, w: right - left, h });
  const floor = ledge(-10, 370, 494, 90);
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
  const west = path(55, 140, 98, 189, 138, 223);
  const both = path(55, 140, 104, 193, 305, 140, 256, 193);
  const protect = '护住小狗，撑过 6 秒';
  const catchDog = '接住小狗，别落水';
  const goal = '让小狗滚到红旗处';
  const nails = '画线穿过金钉就能固定';
  function add(name, task, hint, dogs, platforms, bees, guide, extra = {}) {
    const i = chapters.length;
    const book = Math.floor(i / bookSize);
    const spawn = bees || [];
    const hives = spawn.length ? [{ ...spawn[0], count: spawn.length }] : [];
    const size = Math.ceil(guide.reduce((v, p) => v + DogeCore.length(p), 0));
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
      dangerY: book === 1 ? 514 : 550,
      inkLimit: Math.max(380, Math.ceil(size * 1.8)),
      target: Math.ceil(size * 1.07),
      ...extra,
    });
  }
  add(
    '第一顶小屋',
    '一笔护住小狗，撑过 6 秒',
    '画一道拱门，两脚踩稳草地。',
    [meadow.dog],
    meadow.platforms,
    swarm,
    [roof(180, 494, 75, 113)],
    { ...meadow, target: 340 },
  );
  add(
    '草地小窝',
    protect,
    '让屋顶搭在两道矮墙上。',
    path(180, 458),
    [floor, ledge(77, 122, 401, 93), ledge(238, 283, 401, 93)],
    east,
    [path(96, 393, 262, 393)],
  );
  add(
    '半山腰',
    protect,
    '把防线的两脚收进草台边缘。',
    path(122, 357),
    [ledge(10, 235, 393), ledge(10, 31, 350, 43)],
    east,
    [roof(122, 393, 69)],
  );
  add(
    '堵住洞口',
    protect,
    '横着的草台就是屋顶，封住左侧。',
    path(249, 458),
    [floor, ledge(163, 346, 329), ledge(306, 346, 357, 137)],
    west,
    [path(182, 366, 182, 486)],
  );
  add(
    '左右夹击',
    protect,
    '金色的大力蜂撞得更重，底要宽。',
    path(180, 458),
    [floor],
    both,
    [roof(180, 494, 96)],
    { strong: true },
  );
  add('跑到一起', '两只都要保护好', '一个大屋顶，两只一起躲。', path(120, 458, 240, 458), [floor], west, [
    roof(180, 494, 126, 112),
  ]);
  add(
    '脚底嗡嗡',
    protect,
    '底下也有蜜蜂，右脚要落在缺口左边。',
    path(125, 350),
    [ledge(41, 174, 386), ledge(200, 318, 386)],
    path(271, 468, 219, 465, 95, 154),
    [roof(125, 386, 47, 91)],
  );
  add(
    '斜屋顶',
    protect,
    '左右两端可以落在不同高度。',
    path(173, 458),
    [floor, ledge(0, 102, 360, 134), ledge(245, 360, 416, 78)],
    both,
    [path(71, 350, 192, 342, 270, 407)],
  );
  add(
    '双层草甸',
    '两笔，分别保护两只',
    '先画上层，再画下层。',
    path(103, 288, 262, 458),
    [ledge(12, 194, 324), floor],
    path(307, 138, 266, 197, 46, 411),
    [roof(103, 324), roof(262, 494)],
  );
  add(
    '蜂王巡山',
    '两笔，守住两座小岛',
    '让两边的防线都站在平台内。',
    path(85, 385, 275, 357),
    [ledge(0, 168, 421), ledge(192, 360, 393), ledge(0, 10, 378, 43), ledge(350, 360, 350, 43)],
    both,
    [roof(85, 421, 56), roof(275, 393, 56)],
    { strong: true },
  );

  add('第一座桥', catchDog, '桥两端要跨过河岸。', path(180, 205), hills(97, 263), null, [
    path(67, 420, 293, 420),
  ]);
  add('弯弯的河', catchDog, '画条浅浅的弧线兜住它。', path(125, 180), hills(70, 258, 388), null, [
    path(42, 377, 84, 377, 140, 419, 205, 419, 246, 377, 287, 377),
  ]);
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
    '一起落下',
    '接住两只小狗',
    '桥面留宽，两端各搭住一块岩石。',
    path(112, 178, 247, 271),
    hills(54, 306),
    null,
    [path(28, 420, 334, 420)],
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
    drop,
    '用金钉撑住一把大伞。',
    path(183, 447),
    [bench],
    null,
    [path(44, 350, 180, 281, 320, 350)],
    { balls: path(96, 131, 179, 170, 266, 105), pins: path(180, 281) },
  );
  add(
    '传送台',
    '接住小狗，小心移动的木板',
    '固定一条吊床，让木板从下方通过。',
    path(264, 158),
    [{ ...ledge(0, 105, 412), travel: 178 }],
    null,
    [path(84, 300, 176, 365, 277, 365, 325, 286)],
    { pins: path(84, 300) },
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
      add(Bodies.circle(p.x, p.y, 18, { label: 'ball', density: 0.004, restitution: 0.32 })),
    );
    if (level.weight)
      sim.weight = add(
        Bodies.rectangle(level.weight.x, level.weight.y, 36, 42, { density: 0.0155, friction: 1 }),
      );
    level.platforms.forEach((p, i) => {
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
      if (p.travel)
        Matter.Body.setPosition(
          sim.terrain[i],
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

  function checkOutcome(sim) {
    const { level, ticks } = sim;
    const expired = ticks >= DogeCore.TOTAL_STEPS;
    if (expired && level.weight && sim.beam && Math.abs(sim.beam.angle) > 0.065)
      sim.fail('balance', sim.beam.position);
    if (level.goal && !sim.result) {
      const p = sim.dog.position;
      if (Math.hypot(p.x - level.goal.x, p.y - level.goal.y) < 39) sim.result = { state: 'won', ticks };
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

  function restoreWins(records) {
    return chapters.map((level, i) => {
      const win = records?.[i];
      if (!validPlan(win?.paths, level) || !Number.isFinite(win.used) || win.used < 1) return null;
      return {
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
    worlds,
    bookSize,
    chapters,
    segmentBlocked,
    buildRescue,
    advanceRescue,
  };
})();
