'use strict';
(() => {
  // A deterministic, procedural 3D character. This is a teaching illustration,
  // not a reconstruction or a physically complete Gaussian rasterizer.
  const canvas = document.getElementById('splat-canvas');
  const ctx = canvas.getContext('2d');
  const poseInput = document.getElementById('pose');
  const cameraInput = document.getElementById('camera');
  let view = 'splats';
  let seed = 7247;
  function random() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const samples = [];
  function ellipsoid(center, radii, count, color, moving = false) {
    for (let i = 0; i < count; i++) {
      const y = random() * 2 - 1;
      const angle = random() * Math.PI * 2;
      const r = Math.sqrt(1 - y * y);
      const volume = 0.85 + random() * 0.15;
      samples.push({
        x: center[0] + radii[0] * Math.cos(angle) * r * volume,
        y: center[1] + radii[1] * y * volume,
        z: center[2] + radii[2] * Math.sin(angle) * r * volume,
        color,
        moving,
        radius: 2.2 + random() * 1.2,
      });
    }
  }
  ellipsoid([0, 0.45, 0], [0.32, 0.57, 0.21], 390, [74, 113, 91]);
  ellipsoid([0, 1.24, 0], [0.235, 0.27, 0.215], 240, [173, 144, 107]);
  ellipsoid([-0.19, -0.43, 0], [0.115, 0.48, 0.13], 150, [94, 113, 96]);
  ellipsoid([0.19, -0.43, 0], [0.115, 0.48, 0.13], 150, [94, 113, 96]);
  ellipsoid([-0.43, 0.38, 0], [0.1, 0.41, 0.115], 160, [74, 113, 91]);
  ellipsoid([0.53, 0.63, 0], [0.28, 0.1, 0.11], 170, [74, 113, 91], true);
  ellipsoid([0.86, 0.63, 0], [0.11, 0.11, 0.085], 65, [173, 144, 107], true);
  ellipsoid([-0.19, -0.94, 0.07], [0.14, 0.08, 0.22], 55, [63, 82, 70]);
  ellipsoid([0.19, -0.94, 0.07], [0.14, 0.08, 0.22], 55, [63, 82, 70]);
  document.getElementById('primitive-count').textContent = samples.length.toLocaleString('zh-CN');

  function render() {
    const w = 920,
      h = 420;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== w * pixelRatio || canvas.height !== h * pixelRatio) {
      canvas.width = w * pixelRatio;
      canvas.height = h * pixelRatio;
    }
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#edf1e8';
    ctx.fillRect(0, 0, w, h);
    const yaw = (Number(cameraInput.value) * Math.PI) / 180;
    const pose = Number(poseInput.value) / 100;
    const tilt = 0.12;
    function project(x, y, z) {
      const rx = x * Math.cos(yaw) + z * Math.sin(yaw);
      const rz = -x * Math.sin(yaw) + z * Math.cos(yaw);
      const py = y * Math.cos(tilt) - rz * Math.sin(tilt);
      const depth = y * Math.sin(tilt) + rz * Math.cos(tilt);
      const scale = 138 * (5 / (5 - depth));
      return { x: w / 2 + rx * scale, y: h * 0.59 - py * scale, scale, depth };
    }
    ctx.strokeStyle = '#d9e1d2';
    ctx.lineWidth = 1;
    for (let n = -6; n <= 6; n++) {
      const p = project(n * 0.45, -1.03, -2.7),
        q = project(n * 0.45, -1.03, 2.7);
      const a = project(-2.7, -1.03, n * 0.45),
        b = project(2.7, -1.03, n * 0.45);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.font = '11px -apple-system, sans-serif';
    ctx.fillStyle = '#81907b';
    ctx.fillText('动作更新 → 基元参数 → 当前相机投影', 30, 33);
    ctx.fillText(view === 'splats' ? '颜色与透明度叠加' : '仅显示基元中心位置', 30, 53);
    ctx.fillText('同一份三维资产', 780, 387);
    const transformed = samples
      .map((sample) => {
        let x = sample.x,
          y = sample.y;
        if (sample.moving) {
          const angle = pose * 1.75 - 0.65;
          const dx = x - 0.29,
            dy = y - 0.7;
          x = 0.29 + dx * Math.cos(angle) - dy * Math.sin(angle);
          y = 0.7 + dx * Math.sin(angle) + dy * Math.cos(angle);
        }
        return { ...sample, ...project(x, y, sample.z) };
      })
      .sort((a, b) => a.depth - b.depth);
    transformed.forEach((sample) => {
      const [r, g, b] = sample.color;
      if (view === 'points') {
        ctx.beginPath();
        ctx.arc(sample.x, sample.y, 1.2, 0, 2 * Math.PI);
        ctx.fillStyle = `rgba(${r},${g},${b},.75)`;
        ctx.fill();
      } else {
        const radius = ((sample.radius * sample.scale) / 138) * 2;
        const gradient = ctx.createRadialGradient(sample.x, sample.y, 0, sample.x, sample.y, radius);
        gradient.addColorStop(0, `rgba(${r},${g},${b},.55)`);
        gradient.addColorStop(0.4, `rgba(${r},${g},${b},.3)`);
        gradient.addColorStop(1, `rgba(${r},${g},${b},0)`);
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.ellipse(sample.x, sample.y, radius, radius * 0.82, -0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    document.getElementById('pose-value').textContent = `${poseInput.value}%`;
    document.getElementById('camera-value').textContent = `${cameraInput.value}°`;
    canvas.setAttribute(
      'aria-label',
      `由 ${samples.length} 个三维基元组成的简化人物；抬手进度 ${poseInput.value}%，相机方位 ${cameraInput.value} 度，当前显示${view === 'splats' ? '高斯叠加' : '基元中心'}。`,
    );
  }
  let framePending = false;
  function scheduleRender() {
    if (framePending) return;
    framePending = true;
    requestAnimationFrame(() => {
      framePending = false;
      render();
    });
  }
  [poseInput, cameraInput].forEach((input) => input.addEventListener('input', scheduleRender));
  document.querySelectorAll('[data-view]').forEach((button) =>
    button.addEventListener('click', () => {
      view = button.dataset.view;
      document
        .querySelectorAll('[data-view]')
        .forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
      scheduleRender();
    }),
  );
  document.getElementById('reset-demo').addEventListener('click', () => {
    poseInput.value = 25;
    cameraInput.value = -15;
    scheduleRender();
  });
  render();
})();
