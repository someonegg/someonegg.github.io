// The geometry here follows the same bodies and dimensions as the simulation.
SaveTheDoge.scenery = (() => {
  const grass = new Image();
  grass.src = './assets/meadow.webp';
  const backgrounds = ['./assets/valley.webp', './assets/shop.webp', './assets/park.svg'];
  const gradient = (c, y, h, ...colors) => {
    const g = c.createLinearGradient(0, y, 0, y + h);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  };
  function disk(c, x, y, r, fill) {
    c.beginPath();
    c.arc(x, y, r, 0, 2 * Math.PI);
    c.fillStyle = fill;
    c.fill();
  }
  function rect(c, x, y, w, h, r, color) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = color;
    c.fill();
  }
  function mechanism(c, p, active) {
    const x = -p.w / 2,
      y = -p.h / 2;
    if (p.switch) {
      rect(c, x, y, p.w, p.h, 6, '#155c49');
      rect(c, x + 3, y + 1, p.w - 6, active ? 5 : 10, 4, active ? '#baff93' : '#36d879');
      for (const dx of [-20, 0, 20]) disk(c, dx, y + 5, 2, '#ffffcf');
    }
    if (p.gate || p.shutter) {
      rect(c, x, y, p.w, p.h, 4, '#31586b');
      for (let j = x - p.h; j < -x; j += 17) {
        c.fillStyle = '#ffcb62';
        c.beginPath();
        c.moveTo(j, y);
        c.lineTo(j + 8, y);
        c.lineTo(j + 8 + p.h, -y);
        c.lineTo(j + p.h, -y);
        c.fill();
      }
    }
    if (p.fragile) {
      c.beginPath();
      for (const i of [-63, 18, 67]) {
        c.moveTo(i, y);
        c.lineTo(i - 8, -2);
        c.lineTo(i + 3, 1);
        c.lineTo(i - 4, -y);
      }
      c.lineWidth = 3;
      c.strokeStyle = '#6c391f';
      c.stroke();
    }
    if (p.spring || p.rise || p.travel) {
      const color = p.spring ? '#e96425' : '#167888';
      rect(c, x, y, p.w, p.h, 6, color);
      rect(c, x + 2, y + 1, p.w - 4, 5, 2, p.spring ? '#ffcf66' : '#77e2d1');
      c.strokeStyle = '#fff9d9';
      c.lineWidth = 3;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      for (const i of [-19, 0, 19]) {
        c.save();
        c.translate(i, 2);
        c.rotate(
          p.travel ? (Math.sign(p.travel) * Math.PI) / 2 : p.spring ? Math.sign(p.spring.x) * 0.45 : 0,
        );
        c.beginPath();
        c.moveTo(-5, 3);
        c.lineTo(0, -3);
        c.lineTo(5, 3);
        c.stroke();
        c.restore();
      }
    }
  }
  function platform(c, level, p, b, active) {
    if (b?.isSensor && !p.shutter) return;
    if (p.shutter && !active) {
      c.save();
      c.setLineDash([5, 4]);
      c.strokeStyle = '#347480';
      c.lineWidth = 2;
      c.strokeRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h);
      c.restore();
      return;
    }
    if (p.rise) {
      for (const dx of [-24, 24]) {
        rect(c, p.x + dx, p.y - p.rise, 4, p.rise, 2, '#40657177');
        disk(c, p.x + dx, p.y - p.rise, 5, '#397684');
      }
    }
    const { w, h } = p,
      x = -w / 2,
      y = -h / 2;
    c.save();
    if (p.pivot) {
      c.beginPath();
      c.moveTo(p.x, p.y - 6);
      c.lineTo(p.x - 40, 505);
      c.lineTo(p.x + 40, 505);
      c.closePath();
      c.fillStyle = '#9d5525';
      c.fill();
      c.strokeStyle = '#693515';
      c.lineWidth = 5;
      c.lineJoin = 'round';
      c.stroke();
    }
    if (p.travel) {
      rect(c, Math.min(p.x, p.x + p.travel), p.y - 3, Math.abs(p.travel), 6, 3, '#92694377');
      disk(c, p.x + p.travel, p.y, 6, '#986432');
    }
    c.translate(b?.position.x ?? p.x, b?.position.y ?? p.y);
    c.rotate(b?.angle || 0);
    c.shadowColor = '#431d124d';
    c.shadowBlur = 10;
    c.shadowOffsetY = 6;
    rect(c, x, y, w, h, 6, '#754424');
    c.shadowColor = 'transparent';
    c.clip();
    if (level.book !== 0) {
      rect(c, x, y, w, h, 6, gradient(c, y, h, '#ffe5b6', '#d68847', '#be6b3b', '#83411e'));
      for (let i = 0; i < 5; i++) {
        c.beginPath();
        const yy = y + ((i + 1) * h) / 6;
        c.moveTo(x, yy);
        c.bezierCurveTo(x + w / 4, yy + 5, 0, yy - 5, -x, yy);
        c.strokeStyle = i % 2 ? '#ffdf9f66' : '#95452344';
        c.lineWidth = 1;
        c.stroke();
      }
      for (const xx of [x + 11, -x - 11]) {
        disk(c, xx, 0, 4, '#7e4318');
        disk(c, xx, -1, 3, '#ffc76d');
      }
      if (p.pivot) {
        disk(c, 0, 0, 11, '#6e371b');
        disk(c, 0, 0, 8, '#ffc26d');
        disk(c, -2, -3, 3, '#ffecaf');
      }
      mechanism(c, p, active);
    } else if (grass.naturalWidth) {
      c.drawImage(grass, 165, 1364, 600, 180, x, y, w, h);
      c.drawImage(grass, 160, 1276, 600, 123, x, y, w, Math.min(h * 0.64, 37));
    }
    c.restore();
  }
  function pin(c, p) {
    c.save();
    c.translate(p.x, p.y);
    disk(c, 0, 0, 15, '#ffc02b66');
    disk(c, 0, 1, 10, '#aa6017');
    disk(c, 0, -1, 9, '#ffbe1d');
    disk(c, 0, -2, 6, '#ffdf5b');
    disk(c, -2, -4, 3, '#fffbe2');
    c.restore();
  }
  function paint(c, level, sim, t, honey) {
    level.platforms.forEach((p, i) => platform(c, level, p, sim?.terrain[i], sim?.triggered.has('switch')));
    if (level.hives.length) {
      const { x, y } = level.hives[0];
      c.save();
      c.translate(x - 9, y - 71);
      c.rotate(0.033 * Math.sin(t * 2));
      rect(c, -2, -80, 4, 95, 2, '#b26b27');
      c.drawImage(honey, -64, -8, 128, 118);
      c.restore();
    }
    if (level.wind) {
      for (let i = 0; i < 10; i++) {
        const x = ((t * 118 + i * 135) % 415) - 30;
        const y = 142 + i * 37 + Math.sin(i + t * 4) * 6;
        c.save();
        c.translate(level.wind > 0 ? x : 360 - x, y);
        c.scale(Math.sign(level.wind), 1);
        c.strokeStyle = 'rgba(255,255,255,.85)';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(-35, 0);
        c.lineTo(0, 0);
        c.lineTo(-7, -4);
        c.moveTo(0, 0);
        c.lineTo(-7, 4);
        c.stroke();
        c.restore();
      }
    }
    if (level.goal) {
      const { x, y } = level.goal;
      rect(c, x - 2, y - 50, 4, 86, 2, '#8c5530');
      disk(c, x, y - 51, 5, '#ffc32a');
      c.beginPath();
      c.moveTo(x + 2, y - 46);
      c.lineTo(x + 34, y - 36 + 3 * Math.sin(t * 4));
      c.lineTo(x + 2, y - 20);
      c.fillStyle = '#ec5041';
      c.fill();
      c.strokeStyle = '#fff9d9';
      c.lineWidth = 2;
      c.stroke();
    }
    if (level.weight) {
      const p = sim?.weight.position ?? level.weight;
      c.save();
      c.translate(p.x, p.y);
      c.rotate(sim?.weight.angle || 0);
      rect(c, -18, -21, 36, 42, 7, gradient(c, -21, 42, '#fff1b5', '#d68c23', '#f5ba4c', '#9c570b'));
      rect(c, -9, -26, 18, 8, 4, '#a66523');
      c.restore();
      rect(c, 111, 155, 138, 14, 7, '#b95530');
      rect(c, 160, 155, 40, 14, 3, '#32ae73');
      disk(c, 180 + Math.max(-61, Math.min(61, (sim?.beam?.angle || 0) * 300)), 162, 7, 'white');
    }
    level.balls.forEach((ball, i) => {
      const p = sim?.balls[i].position || ball;
      const g = c.createRadialGradient(p.x - 7, p.y - 9, 1, p.x, p.y, 18);
      g.addColorStop(0, '#dbefff');
      g.addColorStop(0.35, '#748196');
      g.addColorStop(1, '#233041');
      disk(c, p.x, p.y, 18, g);
    });
    if (level.book === 0) {
      c.beginPath();
      c.moveTo(0, 640);
      for (let x = 0; x <= 360; x += 3) c.lineTo(x, 514 + 3 * Math.sin(x * 0.08 + t * 3));
      c.lineTo(360, 640);
      c.fillStyle = '#0070a63d';
      c.fill();
      c.strokeStyle = '#e2fffc';
      c.lineWidth = 2;
      c.stroke();
    }
  }
  return { paint, pin, backgrounds };
})();
