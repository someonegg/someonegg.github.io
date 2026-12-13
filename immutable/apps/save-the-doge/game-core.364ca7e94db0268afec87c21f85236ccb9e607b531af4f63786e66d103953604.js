/* Shared by the browser and the deterministic simulation tests. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const config = require('/immutable/apps/save-the-doge/game-config.a23b600acda9337a0748ad0c6609412923b646f0ecd5bd5e6490f814dd512e02.js');
    const geometry = require('/immutable/apps/save-the-doge/core/geometry.df7882ce1b3eb53efb2cd47cf33f91dbe6dab9b13420fd4ce803b7c904f200b1.js');
    module.exports = (Matter, profile = config) => factory(Matter, profile, geometry);
  } else root.DogeCore = factory(root.Matter, root.SaveTheDoge.config, root.SaveTheDoge.geometry);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Matter, config, geometry) {
  'use strict';
  const { Engine, Bodies, Body, Composite, Events, Query } = Matter;
  const { world, stroke: strokeConfig, simulation: simulationConfig, dog: dogConfig,
    bee: beeConfig, terrain: terrainConfig, navigation: navigationConfig } = config;
  const WIDTH = world.width, HEIGHT = world.height, LINE_WIDTH = strokeConfig.width, DOG_RADIUS = dogConfig.radius;
  const HIVE_SPAWN_RADIUS = beeConfig.hiveSpawnRadius;
  const STEP = 1000 / simulationConfig.stepsPerSecond, TOTAL_STEPS = simulationConfig.totalSteps;
  const HASH_OFFSET_BASIS = 2166136261, HASH_PRIME = 16777619, HASH_MIX_MULTIPLIER = 0x85ebca6b;
  const HASH_INITIAL_SHIFT = 16, HASH_FINAL_SHIFT = 13;
  const { clone, distance, length, pointSegmentDistance, simplify } = geometry;

  function impactHash(levelId, beeIndex, count) {
    let hash = HASH_OFFSET_BASIS;
    for (const char of `${levelId}:${beeIndex}:${count}`) hash = Math.imul(hash ^ char.charCodeAt(0), HASH_PRIME);
    hash ^= hash >>> HASH_INITIAL_SHIFT;
    hash = Math.imul(hash, HASH_MIX_MULTIPLIER);
    return (hash ^ (hash >>> HASH_FINAL_SHIFT)) >>> 0;
  }

  function strokeBody(stroke) {
    const parts = [];
    const options = {
      friction: strokeConfig.friction,
      frictionStatic: strokeConfig.staticFriction,
      restitution: strokeConfig.restitution,
      density: strokeConfig.density
    };
    for (let i = 1; i < stroke.points.length; i++) {
      const a = stroke.points[i - 1], b = stroke.points[i], span = distance(a, b);
      if (span < strokeConfig.segmentEpsilon) continue;
      parts.push(Bodies.rectangle((a.x + b.x) / 2, (a.y + b.y) / 2, span, LINE_WIDTH, { ...options, angle: Math.atan2(b.y - a.y, b.x - a.x) }));
    }
    // Round joins overlap adjacent segments, closing collision gaps without
    // filling a loop's interior (the compound parent's hull is not a collider).
    for (const p of stroke.points) parts.push(Bodies.circle(p.x, p.y, LINE_WIDTH / 2, options, strokeConfig.joinSides));
    const body = Body.create({ ...options, parts, label: 'stroke', frictionAir: strokeConfig.airFriction });
    body.plugin.strokeId = stroke.id;
    body.plugin.localPoints = stroke.points.map(p => ({ x: p.x - body.position.x, y: p.y - body.position.y }));
    return body;
  }

  function closestOnSegment(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    return { x: a.x + t * dx, y: a.y + t * dy };
  }

  function snapStroke(points, strokes) {
    if (!points.length || !strokes.length) return clone(points);
    const result = clone(points);
    for (const index of new Set([0, result.length - 1])) {
      let nearest = strokeConfig.snapDistance, target = null;
      for (const stroke of strokes) for (let i = 1; i < stroke.points.length; i++) {
        const p = closestOnSegment(result[index], stroke.points[i - 1], stroke.points[i]);
        const d = distance(result[index], p);
        if (d <= nearest) { nearest = d; target = p; }
      }
      if (target) result[index] = target;
    }
    return result;
  }

  function endpointTouches(points, other) {
    return [points[0], points.at(-1)].some(p => other.slice(1).some((q, k) =>
      pointSegmentDistance(p, other[k], q) <= strokeConfig.segmentEpsilon));
  }

  function strokeIntersectionInvalid(points, strokes) {
    return strokes.some(stroke => pathsConflict(points, stroke.points));
  }

  function pathsConflict(points, other) {
    const epsilon = strokeConfig.comparisonEpsilon;
    const joined = endpointTouches(points, other);
    for (let i = 1; i < points.length; i++) for (let j = 1; j < other.length; j++) {
      const a = points[i - 1], b = points[i], c = other[j - 1], d = other[j];
      // Separate bodies need clearance for both round caps. A joint merges them into one body.
      if (!joined && Math.min(pointSegmentDistance(a, c, d), pointSegmentDistance(b, c, d),
        pointSegmentDistance(c, a, b), pointSegmentDistance(d, a, b)) < LINE_WIDTH - epsilon) return true;

      // Even joined paths may only meet at the new stroke's endpoints, never along a shared span.
      const rx = b.x - a.x, ry = b.y - a.y, sx = d.x - c.x, sy = d.y - c.y;
      if ((!rx && !ry) || (!sx && !sy)) continue;
      const cross = rx * sy - ry * sx, qx = c.x - a.x, qy = c.y - a.y;
      if (Math.abs(cross) < epsilon) {
        if (Math.abs(qx * ry - qy * rx) > epsilon) continue;
        const span = rx * rx + ry * ry || 1;
        const t0 = (qx * rx + qy * ry) / span, t1 = ((d.x - a.x) * rx + (d.y - a.y) * ry) / span;
        if (Math.min(1, Math.max(t0, t1)) - Math.max(0, Math.min(t0, t1)) > epsilon / Math.sqrt(span)) return true;
        continue;
      }
      const t = (qx * sy - qy * sx) / cross, u = (qx * ry - qy * rx) / cross;
      if (t < -epsilon || t > 1 + epsilon || u < -epsilon || u > 1 + epsilon) continue;
      const atStart = i === 1 && Math.abs(t) < epsilon;
      const atEnd = i === points.length - 1 && Math.abs(t - 1) < epsilon;
      if (!atStart && !atEnd) return true;
    }
    return false;
  }

  function connectedBodies(strokes) {
    const parent = strokes.map((_, i) => i);
    const find = i => parent[i] === i ? i : (parent[i] = find(parent[i]));
    for (let i = 0; i < strokes.length; i++) for (let j = 0; j < i; j++) {
      const a = strokes[i].points, b = strokes[j].points;
      if (endpointTouches(a, b) || endpointTouches(b, a)) parent[find(i)] = find(j);
    }
    const groups = new Map();
    strokes.forEach((stroke, i) => {
      const key = find(i);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(stroke);
    });
    return [...groups.values()].map(group => {
      if (group.length === 1) return strokeBody(group[0]);
      const members = group.map(strokeBody);
      const parts = members.flatMap(body => body.parts.slice(1));
      const body = Body.create({ parts, label: 'stroke', frictionAir: strokeConfig.airFriction,
        friction: strokeConfig.friction, frictionStatic: strokeConfig.staticFriction,
        restitution: strokeConfig.restitution });
      body.plugin.localStrokes = group.map(stroke => ({ id: stroke.id,
        points: stroke.points.map(p => ({ x: p.x - body.position.x, y: p.y - body.position.y })) }));
      return body;
    });
  }

  function transformPoints(body, points) {
    const c = Math.cos(body.angle), s = Math.sin(body.angle);
    return points.map(p => ({ x: body.position.x + p.x * c - p.y * s, y: body.position.y + p.x * s + p.y * c }));
  }

  function worldPoints(body) {
    return transformPoints(body, body.plugin.localPoints || body.plugin.localStrokes[0].points);
  }

  function worldStrokePoints(body) {
    const strokes = body.plugin.localStrokes;
    return strokes ? strokes.map(stroke => transformPoints(body, stroke.points)) : [worldPoints(body)];
  }

  function terrainBodies(level) {
    return level.platforms.map(p => Bodies.rectangle(p.x, p.y, p.w, p.h, {
      isStatic: true,
      label: 'terrain',
      friction: terrainConfig.friction,
      restitution: terrainConfig.restitution
    }));
  }

  class Navigation {
    constructor(blocks, goal, attackBodies = [], terrain = []) {
      this.blocks = blocks; this.goal = { ...goal };
      this.cell = navigationConfig.cellSize;
      this.cols = Math.ceil(WIDTH / this.cell);
      this.rows = Math.ceil(HEIGHT / this.cell);
      this.blocked = new Uint8Array(this.cols * this.rows);
      for (const body of blocks) for (const part of body.parts.length > 1 ? body.parts.slice(1) : [body]) {
        const minX = Math.max(0, Math.floor((part.bounds.min.x - navigationConfig.clearance) / this.cell));
        const maxX = Math.min(this.cols - 1, Math.floor((part.bounds.max.x + navigationConfig.clearance) / this.cell));
        const minY = Math.max(0, Math.floor((part.bounds.min.y - navigationConfig.clearance) / this.cell));
        const maxY = Math.min(this.rows - 1, Math.floor((part.bounds.max.y + navigationConfig.clearance) / this.cell));
        for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
          const id = y * this.cols + x, p = this.point(id);
          if (this.blocked[id]) continue;
          if (Matter.Vertices.contains(part.vertices, p) || part.vertices.some((v, i, vertices) =>
            pointSegmentDistance(p, v, vertices[(i + 1) % vertices.length]) <= navigationConfig.clearance)) this.blocked[id] = 1;
        }
      }
      // Reachable components give each bee a reachable fallback when the dog
      // is enclosed, avoiding a full failed A* search for every bee every tick.
      this.component = new Int16Array(this.blocked.length).fill(-1);
      this.targets = [];
      this.fields = new Map();
      this.fieldBuilds = 0;
      for (let id = 0; id < this.blocked.length; id++) {
        if (this.blocked[id] || this.component[id] !== -1) continue;
        const group = this.targets.length, queue = [id];
        let closest = id, best = Infinity;
        this.component[id] = group;
        for (let head = 0; head < queue.length; head++) {
          const current = queue[head], d = distance(this.point(current), goal);
          if (d < best) { best = d; closest = current; }
          for (const next of this.neighbors(current)) if (this.component[next] === -1) {
            this.component[next] = group; queue.push(next);
          }
        }
        this.targets.push(closest);
      }
      const goalX = Math.floor(goal.x / this.cell), goalY = Math.floor(goal.y / this.cell);
      const goalId = goalY * this.cols + goalX;
      this.goalGroup = goalX >= 0 && goalX < this.cols && goalY >= 0 && goalY < this.rows
        ? this.component[goalId] : -1;
      this.attacks = this.attackCandidates(attackBodies, terrain);
    }
    point(id) { return { x: (id % this.cols + 0.5) * this.cell, y: (Math.floor(id / this.cols) + 0.5) * this.cell }; }
    neighbors(id) {
      const x = id % this.cols, y = Math.floor(id / this.cols), result = [];
      for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]]) {
        const nx = x + dx, ny = y + dy, next = ny * this.cols + nx;
        if (nx < 0 || nx >= this.cols || ny < 0 || ny >= this.rows || this.blocked[next]) continue;
        if (dx && dy && (this.blocked[y * this.cols + nx] || this.blocked[ny * this.cols + x])) continue;
        result.push(next);
      }
      return result;
    }
    clear(a, b, width = navigationConfig.rayWidth) { return !Query.ray(this.blocks, a, b, width).length; }
    attackCandidates(bodies, terrain) {
      const groups = this.targets.map(() => []);
      if (this.targets.length === 1 && this.goalGroup === 0) return groups;
      for (const body of bodies) {
        const supports = Query.collides(body, terrain).flatMap(collision => collision.supports || []).filter(Boolean);
        worldStrokePoints(body).forEach((points, strokeIndex) => {
          const add = (point, key, fallback) => {
            const nearest = new Map(), cx = Math.floor(point.x / this.cell), cy = Math.floor(point.y / this.cell);
            const radius = navigationConfig.attackSearchRadiusCells;
            for (let y = Math.max(0, cy - radius); y <= Math.min(this.rows - 1, cy + radius); y++) {
              for (let x = Math.max(0, cx - radius); x <= Math.min(this.cols - 1, cx + radius); x++) {
                const id = y * this.cols + x, group = this.component[id];
                if (group < 0) continue;
                const cellPoint = this.point(id), d = distance(cellPoint, point);
                if (d > radius * this.cell || d >= (nearest.get(group)?.distance ?? Infinity)) continue;
                if (Query.ray(terrain, cellPoint, point, navigationConfig.escapeRayWidth).length) continue;
                nearest.set(group, { id, distance: d });
              }
            }
            const supported = supports.some(support => distance(support, point) < navigationConfig.supportDistance);
            for (const [group, cell] of nearest) {
              if (group === this.goalGroup) continue;
              groups[group].push({
                id: cell.id, key, body, point, fallback,
                penalty: (fallback ? navigationConfig.fallbackAttackPenalty : 0) +
                  (supported ? navigationConfig.supportedAttackPenalty : 0)
              });
            }
          };
          points.forEach((point, i) => {
            const before = points[i - 1], after = points[i + 1];
            let corner = !before || !after;
            if (before && after) {
              const ax = point.x - before.x, ay = point.y - before.y;
              const bx = after.x - point.x, by = after.y - point.y;
              corner = (ax * bx + ay * by) / (Math.hypot(ax, ay) * Math.hypot(bx, by) || 1) < navigationConfig.sharpCornerCosine;
            }
            if (corner) add(point, `${body.id}:${strokeIndex}:v${i}`, false);
          });
          for (let i = 1; i < points.length; i++) {
            const a = points[i - 1], b = points[i];
            for (const [numerator, denominator] of [[1, 3], [5, 7]]) {
              const fraction = numerator / denominator;
              add({ x: a.x + (b.x - a.x) * fraction, y: a.y + (b.y - a.y) * fraction },
                `${body.id}:${strokeIndex}:f${i}:${numerator}_${denominator}`, true);
            }
          }
        });
      }
      return groups;
    }
    chooseAttack(group, start, feedback, tick) {
      const candidates = this.attacks[group];
      const available = candidates.filter(candidate => (feedback?.get(candidate.key) ?? 0) <= tick);
      const pool = available.length ? available : candidates;
      const corners = pool.filter(candidate => !candidate.fallback);
      const choices = corners.length ? corners : pool;
      let best = null, dogDistance = Infinity, beeDistance = Infinity;
      for (const candidate of choices) {
        const toDog = distance(candidate.point, this.goal);
        const toBee = distance(candidate.point, start);
        if (toDog < dogDistance || (toDog === dogDistance && toBee < beeDistance)) {
          best = candidate; dogDistance = toDog; beeDistance = toBee;
        }
      }
      return best;
    }
    // Bees headed to the same target in a connected component share a field.
    field(group, attack, feedback, tick) {
      const cacheKey = attack ? `${group}:target:${attack.key}` : group;
      if (this.fields.has(cacheKey)) return this.fields.get(cacheKey);
      const costs = new Float64Array(this.blocked.length).fill(Infinity);
      const nextStep = new Int32Array(this.blocked.length).fill(-1);
      const heap = [];
      const less = (a, b) => a.cost < b.cost || (a.cost === b.cost && a.id < b.id);
      const push = entry => {
        let i = heap.length; heap.push(entry);
        while (i) { const p = (i - 1) >> 1; if (!less(entry, heap[p])) break; heap[i] = heap[p]; i = p; }
        heap[i] = entry;
      };
      const pop = () => {
        const top = heap[0], end = heap.pop();
        if (heap.length) {
          let i = 0;
          while (i * 2 + 1 < heap.length) {
            let child = i * 2 + 1;
            if (child + 1 < heap.length && less(heap[child + 1], heap[child])) child++;
            if (!less(heap[child], end)) break;
            heap[i] = heap[child]; i = child;
          }
          heap[i] = end;
        }
        return top;
      };
      const target = attack?.id ?? this.targets[group];
      // Preserve the initial cost because floating-point ties affect deterministic routes.
      const avoided = attack && (feedback?.get(attack.key) ?? 0) > tick;
      costs[target] = (attack?.penalty ?? 0) + (avoided ? navigationConfig.ineffectiveAttackPenalty : 0);
      push({ id: target, cost: costs[target] });
      while (heap.length) {
        const current = pop();
        if (current.cost !== costs[current.id]) continue;
        for (const neighbor of this.neighbors(current.id)) {
          const cost = current.cost + distance(this.point(current.id), this.point(neighbor));
          if (cost >= costs[neighbor]) continue;
          costs[neighbor] = cost; nextStep[neighbor] = current.id;
          push({ id: neighbor, cost });
        }
      }
      this.fieldBuilds++;
      this.fields.set(cacheKey, nextStep);
      return nextStep;
    }
    path(start) {
      return this.route(start).path;
    }
    route(start, preferred = null, feedback = null, tick = 0) {
      if (this.clear(start, this.goal)) return { path: [this.goal], attack: null, reachable: true };
      let first = -1, nearest = Infinity;
      const cx = Math.floor(start.x / this.cell), cy = Math.floor(start.y / this.cell);
      for (let y = Math.max(0, cy - navigationConfig.startSearchRadiusCells); y <= Math.min(this.rows - 1, cy + navigationConfig.startSearchRadiusCells); y++) {
        for (let x = Math.max(0, cx - navigationConfig.startSearchRadiusCells); x <= Math.min(this.cols - 1, cx + navigationConfig.startSearchRadiusCells); x++) {
          const id = y * this.cols + x, p = this.point(id), d = distance(start, p);
          // A bee already touching a wall must be able to leave its surface.
          if (!this.blocked[id] && d < nearest && this.clear(start, p, navigationConfig.escapeRayWidth)) { first = id; nearest = d; }
        }
      }
      if (first === -1) return { path: [], attack: null, reachable: false };
      const group = this.component[first];
      const retained = this.attacks[group].find(candidate => candidate.key === preferred?.key &&
        candidate.body === preferred.body && (feedback?.get(candidate.key) ?? 0) <= tick);
      const attack = retained || this.chooseAttack(group, start, feedback, tick);
      const nextStep = this.field(group, attack, feedback, tick);
      const target = attack?.id ?? this.targets[group];
      const path = [];
      for (let id = first, count = 0; id !== -1 && count < this.blocked.length; id = nextStep[id], count++) {
        path.push(this.point(id));
        if (id === target) break;
      }
      return { path, attack, reachable: group === this.goalGroup };
    }
  }

  class Simulation {
    constructor(level, strokes) {
      this.level = level; this.ticks = 0; this.result = null;
      this.engine = Engine.create({
        gravity: { x: 0, y: simulationConfig.gravityY },
        positionIterations: simulationConfig.positionIterations,
        velocityIterations: simulationConfig.velocityIterations
      });
      this.terrain = terrainBodies(level);
      this.dog = Bodies.circle(level.dog.x, level.dog.y, DOG_RADIUS, {
        label: 'dog',
        density: dogConfig.density,
        friction: dogConfig.friction,
        frictionAir: dogConfig.airFriction,
        restitution: dogConfig.restitution
      });
      this.dogs = [this.dog];
      this.lines = connectedBodies(strokes);
      this.bees = [];
      this.contacts = new Map();
      level.hives.forEach(hive => {
        for (let i = 0; i < hive.count; i++) {
          const angle = i * Math.PI * 2 / hive.count;
          const bee = Bodies.circle(
            hive.x + Math.cos(angle) * HIVE_SPAWN_RADIUS,
            hive.y + Math.sin(angle) * HIVE_SPAWN_RADIUS,
            beeConfig.radius,
            {
              label: 'bee',
              density: beeConfig.density,
              frictionAir: beeConfig.airFriction,
              restitution: beeConfig.restitution,
              friction: beeConfig.friction,
              collisionFilter: { category: beeConfig.collisionCategory, mask: beeConfig.collisionMask }
            }
          );
          bee.plugin.index = this.bees.length;
          bee.plugin.path = [];
          bee.plugin.attack = null;
          bee.plugin.attackFeedback = new Map();
          bee.plugin.impact = {
            count: 0,
            remaining: 0,
            nextTick: impactHash(level.id, this.bees.length, 0) % beeConfig.impactTimingVariants,
            speed: beeConfig.normalSpeed,
            active: false,
            point: null,
            ineffectiveKey: null,
            ineffectiveCount: 0
          };
          this.bees.push(bee);
        }
      });
      Composite.add(this.engine.world, [...this.terrain, this.dog, ...this.lines, ...this.bees]);
      Events.on(this.engine, 'collisionStart collisionActive', event => {
        for (const pair of event.pairs) {
          const a = pair.bodyA.parent, b = pair.bodyB.parent;
          const bee = a.label === 'bee' ? a : b.label === 'bee' ? b : null;
          const line = a.label === 'stroke' ? a : b.label === 'stroke' ? b : null;
          if (!bee || !line) continue;
          // One entry per bee/parent line, even when several child parts touch.
          if (!this.contacts.has(bee.plugin.index)) this.contacts.set(bee.plugin.index, new Map());
          const contacts = this.contacts.get(bee.plugin.index);
          if (!contacts.has(line)) {
            const point = pair.collision.supports[0] || bee.position;
            contacts.set(line, { x: point.x, y: point.y, line });
          }
        }
      });
      Events.on(this.engine, 'collisionStart', event => {
        for (const { bodyA, bodyB, collision } of event.pairs) {
          const a = bodyA.parent.label, b = bodyB.parent.label;
          if ((a === 'bee' && b === 'dog') || (a === 'dog' && b === 'bee')) this.fail('sting', collision.supports[0] || this.dog.position);
        }
      });
    }
    fail(reason, point) { if (!this.result) this.result = { state: 'lost', reason, point: { x: point.x, y: point.y }, ticks: this.ticks }; }
    observeImpacts() {
      for (const { plugin } of this.bees) {
        const { impact } = plugin;
        const { observation } = impact;
        if (!observation || this.ticks < observation.until) continue;
        impact.observation = null;
        if (plugin.attack?.key !== observation.key) continue;
        const body = observation.body, angle = body.angle - observation.angle;
        const cosine = Math.cos(angle), sine = Math.sin(angle);
        const rx = observation.point.x - observation.position.x;
        const ry = observation.point.y - observation.position.y;
        const moved = {
          x: body.position.x + rx * cosine - ry * sine,
          y: body.position.y + rx * sine + ry * cosine
        };
        if (distance(moved, observation.point) < beeConfig.ineffectiveImpactDistance) {
          impact.ineffectiveCount = impact.ineffectiveKey === observation.key ? impact.ineffectiveCount + 1 : 1;
          impact.ineffectiveKey = observation.key;
          if (impact.ineffectiveCount >= 2) {
            plugin.attackFeedback.set(observation.key, this.ticks + beeConfig.ineffectiveTargetSteps);
            impact.ineffectiveCount = 0;
          }
        } else {
          impact.ineffectiveCount = 0;
          impact.ineffectiveKey = null;
          plugin.attackFeedback.delete(observation.key);
        }
      }
    }
    refreshRoutes() {
      const terrain = this.terrain.filter(body => !body.isSensor);
      const blocks = [...terrain, ...this.lines];
      const routes = this.dogs.map(dog => new Navigation(blocks, dog.position, this.lines, terrain));
      this.navigation = routes[0];
      for (const bee of this.bees) {
        const { plugin } = bee;
        const previous = plugin.attack;
        const target = plugin.index % this.dogs.length;
        plugin.targetDog = this.dogs[target];
        const route = routes[target].route(bee.position, previous, plugin.attackFeedback, this.ticks);
        const continuingAttack = plugin.pushing && previous && route.attack &&
          route.attack.key === previous.key && route.attack.body === previous.body &&
          distance(route.attack.point, previous.point) < beeConfig.pathArrivalDistance &&
          distance(bee.position, route.attack.point) < beeConfig.retreatDistance + 2 * navigationConfig.cellSize;
        plugin.path = route.path;
        plugin.attack = route.attack;
        plugin.reachable = route.reachable;
        if (route.attack?.key !== previous?.key) {
          plugin.impact.ineffectiveKey = null;
          plugin.impact.ineffectiveCount = 0;
          plugin.pushing = false;
        }
        if (!route.attack && !route.reachable) plugin.pushing = false;
        if (!continuingAttack && (plugin.path.length > 1 || (plugin.path.length === 1 &&
          distance(bee.position, plugin.path[0]) >= beeConfig.pathArrivalDistance))) plugin.pushing = false;
      }
    }
    updateImpact(bee) {
      const { plugin } = bee;
      const { impact } = plugin;
      const contact = this.contacts.get(plugin.index)?.values().next().value;
      if (!contact) impact.remaining = 0;
      if (contact && !impact.remaining && this.ticks >= impact.nextTick) {
        const hash = impactHash(this.level.id, plugin.index, ++impact.count);
        impact.remaining = beeConfig.impactDurationSteps;
        impact.speed = beeConfig.impactBaseSpeed + (hash % beeConfig.impactSpeedVariants) / beeConfig.impactSpeedDivisor;
        impact.nextTick = this.ticks + beeConfig.impactDurationSteps + beeConfig.impactCooldownSteps +
          ((hash >>> beeConfig.impactHashShift) % beeConfig.impactTimingVariants);
        if (plugin.attack?.body === contact.line) impact.observation = {
          body: contact.line, key: plugin.attack.key,
          position: { ...contact.line.position }, angle: contact.line.angle,
          point: { x: contact.x, y: contact.y },
          until: this.ticks + beeConfig.impactObservationSteps
        };
        impact.lastContact = { x: contact.x, y: contact.y };
        let dx = contact.x - bee.position.x, dy = contact.y - bee.position.y;
        let span = Math.hypot(dx, dy);
        if (span < strokeConfig.comparisonEpsilon) {
          dx = bee.velocity.x; dy = bee.velocity.y;
          span = Math.hypot(dx, dy);
        }
        if (span >= strokeConfig.comparisonEpsilon) Body.applyForce(contact.line, impact.lastContact, {
          x: dx / span * beeConfig.impactStrokeForce * (plugin.strong ? 4 : 1),
          y: dy / span * beeConfig.impactStrokeForce * (plugin.strong ? 4 : 1)
        });
      }
      impact.active = !!contact && impact.remaining > 0;
      impact.point = impact.active ? { x: contact.x, y: contact.y } : null;
    }
    steer(bee) {
      const { plugin } = bee;
      const { impact, path } = plugin;
      const targetSpeed = impact.active ? impact.speed : beeConfig.normalSpeed * (plugin.strong ? 1.25 : 1);
      const propulsion = beeConfig.propulsion * (impact.active ? beeConfig.impactPropulsionMultiplier : 1);
      while (path.length > 1 && distance(bee.position, path[0]) < beeConfig.waypointDistance) path.shift();
      // Smooth only collision-free shortcuts; Matter still resolves contact.
      for (let i = Math.min(path.length - 1, beeConfig.shortcutLookahead); i > 0; i--) {
        if (this.navigation.clear(bee.position, path[i])) { path.splice(0, i); break; }
      }
      let target = path[0] || bee.position;
      // Approach the chosen surface, strike, then pull back before another attempt.
      if (path.length <= 1 && (distance(target, bee.position) || 1) < beeConfig.pathArrivalDistance &&
        (plugin.attack || plugin.reachable)) plugin.pushing = true;
      if (plugin.pushing) target = plugin.attack?.point || plugin.targetDog.position;
      if (plugin.retreat && this.ticks < plugin.retreat.until) target = plugin.retreat.point;
      else plugin.retreat = null;
      const dx = target.x - bee.position.x, dy = target.y - bee.position.y;
      const span = Math.hypot(dx, dy) || 1;
      Body.applyForce(bee, bee.position, {
        x: (dx / span * targetSpeed - bee.velocity.x) * bee.mass * propulsion,
        y: (dy / span * targetSpeed - bee.velocity.y) * bee.mass * propulsion - bee.mass * this.engine.gravity.y * this.engine.gravity.scale
      });
      const speed = Math.hypot(bee.velocity.x, bee.velocity.y);
      if (speed > targetSpeed) Body.setVelocity(bee, { x: bee.velocity.x * targetSpeed / speed, y: bee.velocity.y * targetSpeed / speed });
      if (impact.remaining && --impact.remaining === 0 && plugin.attack && impact.lastContact) {
        const awayX = bee.position.x - impact.lastContact.x;
        const awayY = bee.position.y - impact.lastContact.y;
        const away = Math.hypot(awayX, awayY) || 1;
        plugin.retreat = {
          point: { x: bee.position.x + awayX / away * beeConfig.retreatDistance,
            y: bee.position.y + awayY / away * beeConfig.retreatDistance },
          until: this.ticks + beeConfig.retreatSteps
        };
      }
    }
    step(checkOutcome) {
      if (this.result) return this.result;
      this.observeImpacts();
      if (this.bees.length && this.ticks % simulationConfig.navigationRefreshSteps === 0) this.refreshRoutes();
      for (const bee of this.bees) {
        this.updateImpact(bee);
        this.steer(bee);
      }
      this.ticks++;
      this.contacts.clear();
      Engine.update(this.engine, STEP);
      for (const { position: p } of this.dogs) {
        if (p.y + DOG_RADIUS > this.level.dangerY || p.x < -DOG_RADIUS || p.x > WIDTH + DOG_RADIUS) {
          this.fail('fall', {
            x: Math.max(DOG_RADIUS, Math.min(WIDTH - DOG_RADIUS, p.x)),
            y: Math.min(this.level.dangerY, p.y)
          });
        }
      }
      if (!this.result) checkOutcome?.(this);
      if (!this.result && this.ticks >= (this.level.duration ?? TOTAL_STEPS)) this.result = { state: 'won', ticks: this.ticks };
      return this.result;
    }
    dispose() { Events.off(this.engine); Composite.clear(this.engine.world, false); Engine.clear(this.engine); }
  }

  return {
    DOG_RADIUS, STEP, TOTAL_STEPS, length, pointSegmentDistance, simplify,
    strokeBody, worldPoints, worldStrokePoints, snapStroke, strokeIntersectionInvalid, connectedBodies, Simulation
  };
});
