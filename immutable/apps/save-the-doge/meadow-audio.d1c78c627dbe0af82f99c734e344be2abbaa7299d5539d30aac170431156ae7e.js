SaveTheDoge.score = (() => {
  let ctx,
    volume,
    nextBeat = 0,
    beat = 0,
    music = true,
    sfx = true;
  function unlock() {
    if (!window.AudioContext) return;
    if (!ctx) {
      ctx = new AudioContext();
      volume = ctx.createGain();
      volume.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
  }
  function tone(midi, duration = 0.25, gain = 0.07, type = 'sine', delay = 0, bend = 0) {
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator(),
      envelope = ctx.createGain();
    osc.type = type;
    const hz = 440 * 2 ** ((midi - 69) / 12);
    osc.frequency.setValueAtTime(hz, start);
    osc.frequency.exponentialRampToValueAtTime(hz * 2 ** (bend / 12), start + duration);
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(gain, start + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(envelope).connect(volume);
    osc.start(start);
    osc.stop(start + duration);
  }
  function note(...args) {
    if (sfx) tone(...args);
  }
  // Short rising and falling pairs give the swarm a wingbeat without a looping sample.
  let nextHum = 0;
  function swarmSound(sim) {
    if (!ctx || !sfx || !sim.bees.length || ctx.currentTime < nextHum) return;
    let near = 320;
    for (const b of sim.bees)
      for (const dog of sim.dogs) {
        near = Math.min(near, Math.hypot(b.position.x - dog.position.x, b.position.y - dog.position.y));
      }
    const power = 1 - near / 320,
      pitch = 51 + power * 6;
    for (const detune of [0, 0.65]) {
      note(pitch + detune, 0.28, 0.006 + power * 0.022, 'triangle', 0, 1.4);
      note(pitch + detune + 1.4, 0.3, 0.004 + power * 0.015, 'triangle', 0.14, -1.4);
    }
    nextHum = ctx.currentTime + 0.31;
  }
  function play(phase, left, book) {
    if (!ctx || !music || ctx.currentTime < nextBeat) return;
    const running = phase === 'run';
    const melody = [
      [76, 79, 83, 81, 79, 76, 74, 72, 74, 76, 79, 81, 79, 74, 71, 74],
      [74, 78, 81, 86, 85, 81, 78, 76, 74, 69, 76, 81, 78, 74, 73, 69],
      [67, 71, 74, 79, 74, 76, 71, 67, 72, 76, 79, 84, 81, 78, 74, 69],
    ][book];
    const bass = [
      [48, 45, 50, 43],
      [50, 47, 43, 45],
      [43, 40, 48, 50],
    ][book][Math.floor(beat / 4) % 4];
    if (beat % 4 === 0) tone(bass, 0.82, 0.11);
    if (beat % 2) tone(bass + 19, 0.28, 0.035, 'triangle');
    tone(melody[beat % 16], 0.45, 0.052, book === 1 ? 'sine' : 'triangle');
    if (book === 1 && beat % 4 === 1) tone(melody[beat % 16] + 12, 0.65, 0.024, 'sine', 0.14);
    if (book === 2 && beat % 2 === 0) tone(92, 0.07, 0.026, 'triangle', 0.11, -6);
    if (running) tone(50, 0.1, 0.06, 'sine', 0, -20);
    nextBeat = ctx.currentTime + (running ? (left < 120 ? 0.16 : 0.23) : [0.32, 0.39, 0.27][book]);
    beat++;
  }
  function end(win) {
    (win ? [72, 76, 79, 84, 88] : [69, 65, 60]).forEach((n, i) =>
      note(n, 0.6, 0.14, 'triangle', i * 0.105, win ? 0 : -3),
    );
    nextBeat = (ctx?.currentTime || 0) + 1;
  }
  return {
    unlock,
    play,
    swarmSound,
    note,
    end,
    silence(quiet) {
      if (ctx) volume.gain.setTargetAtTime(quiet ? 0 : 1, ctx.currentTime, 0.02);
    },
    configure(opts) {
      music = opts.music;
      sfx = opts.sfx;
    },
  };
})();
