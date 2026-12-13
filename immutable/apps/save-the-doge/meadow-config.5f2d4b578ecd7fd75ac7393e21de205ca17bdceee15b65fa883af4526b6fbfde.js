SaveTheDoge.meadow = (() => {
  const meadow = {
    id: 'meadow',
    dog: { x: 180, y: 458 },
    platforms: [{ x: 180, y: 534, w: 380, h: 80 }],
    hives: [{ x: 73, y: 146, count: 4 }],
    dangerY: 560,
    inkLimit: 640,
  };
  const swarm = [
    { x: 110, y: 193 },
    { x: 158, y: 230 },
    { x: 208, y: 264 },
    { x: 75, y: 146 },
  ];
  function startRescue(points, level = meadow, paths = [points]) {
    const sim = new DogeCore.Simulation(
      level,
      paths.map((points, id) => ({ id: id + 1, points })),
    );
    sim.bees.forEach((bee, i) => Matter.Body.setPosition(bee, (level.spawn || swarm)[i]));
    // Include each segment's offset from the centre of mass (parallel axis theorem).
    for (const body of sim.lines) {
      const offset = body.parts
        .slice(1)
        .reduce(
          (sum, part) =>
            sum +
            part.mass * ((part.position.x - body.position.x) ** 2 + (part.position.y - body.position.y) ** 2),
          0,
        );
      Matter.Body.setInertia(body, body.inertia + offset);
    }
    return sim;
  }
  return { meadow, swarm, startRescue };
})();
