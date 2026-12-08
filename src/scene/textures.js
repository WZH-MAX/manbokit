import * as THREE from 'three';

export function createCuttingMatTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 704;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#317660';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const pad = 32;
  const cols = 30;
  const rows = 20;
  const cw = (canvas.width - pad * 2) / cols;
  const ch = (canvas.height - pad * 2) / rows;

  ctx.strokeStyle = 'rgba(235, 245, 240, 0.22)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= cols; i++) {
    const x = pad + i * cw;
    ctx.beginPath();
    ctx.moveTo(x, pad);
    ctx.lineTo(x, canvas.height - pad);
    ctx.stroke();
  }
  for (let j = 0; j <= rows; j++) {
    const y = pad + j * ch;
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(canvas.width - pad, y);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(245, 250, 248, 0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= cols; i += 5) {
    const x = pad + i * cw;
    ctx.beginPath();
    ctx.moveTo(x, pad);
    ctx.lineTo(x, canvas.height - pad);
    ctx.stroke();
  }
  for (let j = 0; j <= rows; j += 5) {
    const y = pad + j * ch;
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(canvas.width - pad, y);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 3;
  ctx.strokeRect(pad, pad, canvas.width - pad * 2, canvas.height - pad * 2);

  ctx.fillStyle = 'rgba(245, 252, 248, 0.85)';
  ctx.font = 'bold 18px "Oswald", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 5; i <= 25; i += 5) {
    ctx.fillText(String(i), pad + i * cw, canvas.height - pad / 2);
  }
  ctx.font = 'bold 14px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('MANBOKIT · CM', pad + 6, pad - 14);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createOledFace() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  let lastKey = '';

  function draw(mood = 'happy', blink = false) {
    const key = `${mood}:${blink ? 1 : 0}`;
    if (key === lastKey) return;
    lastKey = key;

    // Deep OLED glass with subtle vignette
    const grad = ctx.createRadialGradient(128, 64, 16, 128, 64, 140);
    grad.addColorStop(0, '#0c182c');
    grad.addColorStop(1, '#060c17');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);

    // Subtle pixel scanlines
    ctx.fillStyle = 'rgba(120, 235, 255, 0.04)';
    for (let y = 0; y < 128; y += 3) {
      ctx.fillRect(0, y, 256, 1);
    }

    ctx.strokeStyle = '#7ef9ff';
    ctx.fillStyle = '#7ef9ff';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = '#3de8ff';
    ctx.shadowBlur = 10;

    const effectiveMood = blink && mood !== 'sleep' && mood !== 'alert' ? 'blink' : mood;

    if (effectiveMood === 'blink') {
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(46, 58);
      ctx.lineTo(96, 58);
      ctx.moveTo(160, 58);
      ctx.lineTo(210, 58);
      ctx.stroke();
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(128, 86, 14, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else if (effectiveMood === 'mambo') {
      const drawHeart = (cx, cy, s) => {
        ctx.beginPath();
        ctx.moveTo(cx, cy + s * 0.35);
        ctx.bezierCurveTo(cx - s, cy - s * 0.3, cx - s * 0.5, cy - s, cx, cy - s * 0.35);
        ctx.bezierCurveTo(cx + s * 0.5, cy - s, cx + s, cy - s * 0.3, cx, cy + s * 0.35);
        ctx.fill();
      };
      ctx.fillStyle = '#ff7eb6';
      ctx.shadowColor = '#ff5ea3';
      drawHeart(72, 54, 24);
      drawHeart(184, 54, 24);
      // Rosy cheeks
      ctx.fillStyle = 'rgba(255, 126, 182, 0.45)';
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.ellipse(42, 82, 13, 6, 0, 0, Math.PI * 2);
      ctx.ellipse(214, 82, 13, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7ef9ff';
      ctx.shadowColor = '#3de8ff';
      ctx.shadowBlur = 8;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(120, 88, 9, 0, Math.PI);
      ctx.arc(138, 88, 9, 0, Math.PI);
      ctx.stroke();
    } else if (effectiveMood === 'pet') {
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(52, 40);
      ctx.lineTo(86, 56);
      ctx.lineTo(52, 72);
      ctx.moveTo(204, 40);
      ctx.lineTo(170, 56);
      ctx.lineTo(204, 72);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 126, 182, 0.72)';
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.ellipse(44, 84, 14, 7, 0, 0, Math.PI * 2);
      ctx.ellipse(212, 84, 14, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(128, 84, 16, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    } else if (effectiveMood === 'alert') {
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#ffd166';
      ctx.shadowColor = '#ffb703';
      ctx.beginPath();
      ctx.arc(72, 54, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(184, 54, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(72, 54, 8, 0, Math.PI * 2);
      ctx.arc(184, 54, 8, 0, Math.PI * 2);
      ctx.fill();
      // Glossy pupil highlight
      ctx.fillStyle = '#ffffff';
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(68, 49, 3, 0, Math.PI * 2);
      ctx.arc(180, 49, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(128, 94, 8, 0, Math.PI * 2);
      ctx.stroke();
    } else if (effectiveMood === 'sleep') {
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(72, 56, 18, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(184, 56, 18, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.font = 'bold 24px "JetBrains Mono", monospace';
      ctx.fillText('Zzz', 194, 30);
    } else {
      // Kawaii happy eyes with glossy highlights + rosy cheeks + w-mouth
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(72, 62, 22, 1.12 * Math.PI, 1.88 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(184, 62, 22, 1.12 * Math.PI, 1.88 * Math.PI);
      ctx.stroke();
      // Rosy cheeks
      ctx.fillStyle = 'rgba(255, 130, 175, 0.42)';
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.ellipse(44, 82, 13, 6, 0, 0, Math.PI * 2);
      ctx.ellipse(212, 82, 13, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7ef9ff';
      ctx.shadowColor = '#3de8ff';
      ctx.shadowBlur = 8;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(120, 86, 8, 0.05 * Math.PI, 0.95 * Math.PI);
      ctx.arc(136, 86, 8, 0.05 * Math.PI, 0.95 * Math.PI);
      ctx.stroke();
    }

    ctx.shadowBlur = 0;
    tex.needsUpdate = true;
  }

  draw('happy', false);
  return { canvas, texture: tex, draw };
}

export function createPcbTexture(type = 'stm32') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const drawGoldPad = (x, y, r = 5) => {
    ctx.fillStyle = '#e6bd53';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b2028';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
  };

  if (type === 'stm32') {
    ctx.fillStyle = '#14509e';
    ctx.fillRect(0, 0, 512, 256);
    // Copper traces
    ctx.strokeStyle = 'rgba(72, 145, 224, 0.45)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 20; i++) {
      const px = 42 + i * 21.5;
      drawGoldPad(px, 18, 5.5);
      drawGoldPad(px, 238, 5.5);
      ctx.beginPath();
      ctx.moveTo(px, 24);
      ctx.lineTo(256 + (i - 9.5) * 4, 128);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = 'bold 16px "JetBrains Mono", monospace';
    ctx.fillText('STM32F103C8T6', 36, 56);
    ctx.font = '12px "JetBrains Mono", monospace';
    ctx.fillText('PB6 PB7 PA8 PA9 3V3 GND', 36, 212);
    ctx.fillText('BOOT0  BOOT1', 350, 56);
  } else if (type === 'esp32') {
    ctx.fillStyle = '#1d232f';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = 'rgba(95, 112, 138, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 15; i++) {
      const px = 46 + i * 28;
      drawGoldPad(px, 18, 6);
      drawGoldPad(px, 238, 6);
    }
    // Gold meander Wi-Fi antenna trace at front
    ctx.strokeStyle = '#e5b84b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(46, 60);
    ctx.lineTo(46, 196);
    ctx.lineTo(66, 196);
    ctx.lineTo(66, 80);
    ctx.lineTo(86, 80);
    ctx.lineTo(86, 196);
    ctx.stroke();
    ctx.fillStyle = '#dbe4f0';
    ctx.font = 'bold 16px "JetBrains Mono", monospace';
    ctx.fillText('ESP32-DEVKIT V1', 110, 56);
    ctx.font = '12px "JetBrains Mono", monospace';
    ctx.fillText('IO21 IO22 IO18 IO19 VIN', 110, 212);
  } else if (type === 'pca9685') {
    ctx.fillStyle = '#143c70';
    ctx.fillRect(0, 0, 512, 256);
    // 4 corner mounting holes
    for (const [hx, hy] of [
      [20, 20],
      [492, 20],
      [20, 236],
      [492, 236],
    ]) {
      drawGoldPad(hx, hy, 10);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, 492, 236);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px "JetBrains Mono", monospace';
    ctx.fillText('PCA9685 16-CH 12-BIT PWM', 110, 224);
    ctx.font = '13px "JetBrains Mono", monospace';
    ctx.fillText('V+  GND', 22, 165);
    ctx.fillText('PWM  V+  GND', 380, 145);
  } else if (type === 'hcsr04') {
    ctx.fillStyle = '#165a9c';
    ctx.fillRect(0, 0, 512, 256);
    for (const [hx, hy] of [
      [22, 22],
      [490, 22],
      [22, 234],
      [490, 234],
    ]) {
      drawGoldPad(hx, hy, 9);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px "JetBrains Mono", monospace';
    ctx.fillText('HC-SR04', 214, 34);
    ctx.font = '14px "JetBrains Mono", monospace';
    ctx.fillText('VCC  TRIG  ECHO  GND', 168, 236);
  } else if (type === 'buck') {
    ctx.fillStyle = '#1a5a92';
    ctx.fillRect(0, 0, 512, 256);
    drawGoldPad(24, 24, 9);
    drawGoldPad(488, 232, 9);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px "JetBrains Mono", monospace';
    ctx.fillText('LM2596 / 5V 3A BUCK', 142, 34);
    ctx.font = '14px "JetBrains Mono", monospace';
    ctx.fillText('IN+  IN-', 24, 230);
    ctx.fillText('OUT+ OUT-', 390, 230);
  } else {
    // ttp223
    ctx.fillStyle = '#b93232';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#e5b84b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(256, 128, 72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px "JetBrains Mono", monospace';
    ctx.fillText('TTP223 TOUCH', 188, 236);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createBatteryWrapTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#2563d4';
  ctx.fillRect(0, 0, 256, 256);
  // Subtle metallic highlight band
  const g = ctx.createLinearGradient(0, 0, 256, 0);
  g.addColorStop(0, 'rgba(255,255,255,0.05)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.22)');
  g.addColorStop(0.7, 'rgba(0,0,0,0.12)');
  g.addColorStop(1, 'rgba(0,0,0,0.04)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#13203a';
  ctx.fillRect(0, 28, 256, 36);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px "JetBrains Mono", monospace';
  ctx.fillText('18650 3.7V 2600mAh', 24, 52);
  ctx.font = 'bold 15px "Roboto Condensed", sans-serif';
  ctx.fillText('LI-ION · PROTECTED', 58, 138);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTransducerMeshTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1f2633';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#8b95a5';
  for (let y = 12; y < 120; y += 12) {
    for (let x = 12; x < 120; x += 12) {
      if (Math.hypot(x - 64, y - 64) < 52) {
        ctx.beginPath();
        ctx.arc(x, y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.strokeStyle = '#c8d0dc';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(64, 64, 58, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
