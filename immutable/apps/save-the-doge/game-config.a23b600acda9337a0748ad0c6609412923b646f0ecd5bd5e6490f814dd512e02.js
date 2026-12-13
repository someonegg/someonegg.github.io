(function (root, factory) {
  const config = factory();
  if (typeof module === 'object' && module.exports) module.exports = config;
  else (root.SaveTheDoge || (root.SaveTheDoge = {})).config = config;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const config = {
    world: { width: 360, height: 640 },
    stroke: {
      width: 12,
      snapDistance: 12,
      pinDistance: 15,
      sampleDistance: 2,
      minimumLength: 18,
      segmentEpsilon: 0.01,
      comparisonEpsilon: 1e-8,
      simplifyTolerance: 1.6,
      friction: 0.85,
      staticFriction: 1,
      restitution: 0,
      density: 0.003,
      airFriction: 0.015,
      joinSides: 12,
    },
    simulation: {
      stepsPerSecond: 60,
      totalSteps: 360,
      gravityY: 0.8,
      positionIterations: 8,
      velocityIterations: 8,
      navigationRefreshSteps: 30,
    },
    dog: { radius: 36, density: 0.003, friction: 0.8, airFriction: 0.02, restitution: 0 },
    bee: {
      radius: 10,
      hiveSpawnRadius: 16,
      normalSpeed: 3.4,
      impactBaseSpeed: 4.9,
      impactSpeedVariants: 501,
      impactSpeedDivisor: 1000,
      impactDurationSteps: 12,
      impactCooldownSteps: 60,
      impactTimingVariants: 31,
      impactHashShift: 10,
      propulsion: 0.00065,
      impactPropulsionMultiplier: 1.5,
      impactStrokeForce: 0.0009,
      density: 0.00022,
      airFriction: 0.045,
      restitution: 0.1,
      friction: 0.02,
      collisionCategory: 2,
      collisionMask: 3,
      pathArrivalDistance: 8,
      waypointDistance: 12,
      shortcutLookahead: 8,
      ineffectiveImpactDistance: 1.5,
      impactObservationSteps: 24,
      ineffectiveTargetSteps: 180,
      retreatSteps: 18,
      retreatDistance: 46,
    },
    terrain: { friction: 0.9, restitution: 0 },
    navigation: {
      cellSize: 10,
      clearance: 11,
      rayWidth: 22,
      escapeRayWidth: 12,
      startSearchRadiusCells: 3,
      attackSearchRadiusCells: 4,
      sharpCornerCosine: 0.7,
      fallbackAttackPenalty: 5000,
      supportedAttackPenalty: 120,
      supportDistance: 36,
      ineffectiveAttackPenalty: 6000,
    },
  };
  function deepFreeze(value) {
    for (const child of Object.values(value)) {
      if (child && typeof child === 'object' && !Object.isFrozen(child)) deepFreeze(child);
    }
    return Object.freeze(value);
  }

  return deepFreeze(config);
});
