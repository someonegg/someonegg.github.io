(function (root, factory) {
  const config = typeof module === 'object' && module.exports
    ? require('/immutable/apps/save-the-doge/game-config.957bb6d1035522ff5bae9914573eaa43fc822c95ab2547f5fd4ae04dec965aa3.js')
    : root.SaveTheDoge.config;
  const api = factory(config);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else (root.SaveTheDoge || (root.SaveTheDoge = {})).geometry = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (config) {
  'use strict';
  const { stroke } = config;

  const clone = value => JSON.parse(JSON.stringify(value));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const length = points => points.slice(1).reduce((sum, point, index) => sum + distance(points[index], point), 0);
  function pointSegmentDistance(point, start, end) {
    const dx = end.x - start.x, dy = end.y - start.y;
    const denominator = dx * dx + dy * dy || 1;
    const ratio = ((point.x - start.x) * dx + (point.y - start.y) * dy) / denominator;
    const t = Math.max(0, Math.min(1, ratio));
    return Math.hypot(point.x - start.x - t * dx, point.y - start.y - t * dy);
  }

  function simplify(points, tolerance = stroke.simplifyTolerance) {
    if (points.length <= 2) return clone(points);
    let maximumDistance = 0, splitIndex = 0;
    for (let index = 1; index < points.length - 1; index++) {
      const candidateDistance = pointSegmentDistance(points[index], points[0], points.at(-1));
      if (candidateDistance > maximumDistance) {
        maximumDistance = candidateDistance;
        splitIndex = index;
      }
    }
    if (maximumDistance <= tolerance) return [clone(points[0]), clone(points.at(-1))];
    return simplify(points.slice(0, splitIndex + 1), tolerance).slice(0, -1)
      .concat(simplify(points.slice(splitIndex), tolerance));
  }

  return { clone, distance, length, pointSegmentDistance, simplify };
});
