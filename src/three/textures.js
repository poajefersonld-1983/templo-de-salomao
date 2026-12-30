import * as THREE from 'three';

function makeCanvas(width, height, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  return canvas;
}

function makeTexture(canvas, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createTempleMaterials() {
  // 1. Calcário de Jerusalém (blocos ashlar)
  const limestoneColor = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#d7c39f';
    ctx.fillRect(0, 0, w, h);

    const rows = 8;
    const cols = 4;
    const rowH = h / rows;
    const colW = w / cols;

    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (colW * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x = c * colW + offset;
        const y = r * rowH;
        const shade = ((r * 7 + c * 13) % 15) - 7;
        const baseR = 216 + shade;
        const baseG = 195 + shade;
        const baseB = 158 + Math.floor(shade * 0.8);
        ctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
        ctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);

        // Textura mineral sutil
        ctx.fillStyle = 'rgba(130, 108, 76, 0.08)';
        for (let k = 0; k < 18; k++) {
          const px = x + 6 + ((k * 37 + r * 19) % (colW - 12));
          const py = y + 6 + ((k * 53 + c * 23) % (rowH - 12));
          ctx.fillRect(px, py, 3, 2);
        }
      }
      // Junta horizontal
      ctx.fillStyle = 'rgba(92, 76, 52, 0.35)';
      ctx.fillRect(0, r * rowH, w, 2);
    }
  });

  const limestoneBump = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#c8c8c8';
    ctx.fillRect(0, 0, w, h);
    const rows = 8;
    const cols = 4;
    const rowH = h / rows;
    const colW = w / cols;
    ctx.fillStyle = '#4a4a4a';
    for (let r = 0; r < rows; r++) {
      ctx.fillRect(0, r * rowH, w, 3);
      const offset = (r % 2) * (colW * 0.5);
      for (let c = -1; c <= cols; c++) {
        ctx.fillRect(c * colW + offset, r * rowH, 3, rowH);
      }
    }
  });

  // 2. Madeira de Cedro do Líbano
  const cedarCanvas = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#6f3e22';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      const v = Math.sin(y * 0.14) * 14 + Math.cos(y * 0.43) * 8;
      ctx.fillStyle = `rgba(${105 + v}, ${55 + v * 0.5}, ${30 + v * 0.3}, 0.55)`;
      ctx.fillRect(0, y, w, 2);
    }
    ctx.strokeStyle = 'rgba(42, 20, 10, 0.45)';
    ctx.lineWidth = 2;
    for (let i = 1; i < 6; i++) {
      const y = (h / 6) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  });

  // 3. Soalho de Cipreste Dourado
  const cypressCanvas = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#b98643';
    ctx.fillRect(0, 0, w, h);
    const planks = 8;
    const ph = h / planks;
    for (let p = 0; p < planks; p++) {
      ctx.fillStyle = p % 2 === 0 ? 'rgba(220, 175, 95, 0.25)' : 'rgba(140, 95, 40, 0.2)';
      ctx.fillRect(0, p * ph, w, ph - 2);
      ctx.fillStyle = 'rgba(70, 45, 16, 0.45)';
      ctx.fillRect(0, (p + 1) * ph - 2, w, 2);
    }
  });

  // 4. Ouro Entalhado (palmeiras, flores abertas e querubins estilizados - 1 Rs 6:29)
  const carvedGoldCanvas = makeCanvas(512, 512, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#dfb147');
    grad.addColorStop(0.5, '#f2ca63');
    grad.addColorStop(1, '#c8952e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const cells = 4;
    const cw = w / cells;
    const ch = h / cells;
    ctx.strokeStyle = 'rgba(130, 82, 12, 0.45)';
    ctx.fillStyle = 'rgba(255, 232, 150, 0.32)';
    ctx.lineWidth = 2;

    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        const cx = (c + 0.5) * cw;
        const cy = (r + 0.5) * ch;
        ctx.strokeRect(c * cw + 5, r * ch + 5, cw - 10, ch - 10);

        // Palmeira / flor estilizada
        ctx.beginPath();
        ctx.arc(cx, cy - 16, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(cx, cy - 4);
        ctx.lineTo(cx, cy + 32);
        ctx.stroke();

        for (let a = -2; a <= 2; a++) {
          ctx.beginPath();
          ctx.moveTo(cx, cy - 14);
          ctx.quadraticCurveTo(cx + a * 18, cy - 34, cx + a * 26, cy - 18);
          ctx.stroke();
        }
      }
    }
  });

  // 5. Bronze Fundido
  const bronzeCanvas = makeCanvas(512, 512, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#8b5a2b');
    grad.addColorStop(0.5, '#a87139');
    grad.addColorStop(1, '#6f441e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) {
      const x = (i * 79) % w;
      const y = (i * 131) % h;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,210,145,0.08)' : 'rgba(35,18,5,0.12)';
      ctx.beginPath();
      ctx.arc(x, y, 4 + (i % 5), 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // 6. Véu do Templo (azul, púrpura, carmesim, linho e ouro - 2 Cr 3:14)
  const veilCanvas = makeCanvas(512, 512, (ctx, w, h) => {
    const bandW = w / 8;
    const colors = ['#1e3d78', '#5c2168', '#8d1f2d', '#d8cba8'];
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(i * bandW, 0, bandW, h);
    }
    // Fios de ouro e motivos de querubins bordados
    ctx.strokeStyle = 'rgba(235, 195, 86, 0.72)';
    ctx.lineWidth = 3;
    for (let y = 40; y < h; y += 85) {
      for (let x = 42; x < w; x += 85) {
        ctx.beginPath();
        ctx.moveTo(x - 24, y);
        ctx.quadraticCurveTo(x, y - 22, x + 24, y);
        ctx.quadraticCurveTo(x, y + 14, x - 24, y);
        ctx.stroke();
      }
    }
  });

  // 7. Lajes do Pátio
  const courtCanvas = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#c8b698';
    ctx.fillRect(0, 0, w, h);
    const step = 64;
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const d = ((x / step * 11 + y / step * 17) % 12) - 6;
        ctx.fillStyle = `rgb(${202 + d}, ${184 + d}, ${152 + d})`;
        ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
      }
    }
  });

  const limestoneTex = makeTexture(limestoneColor, { repeatX: 4, repeatY: 3 });
  const limestoneBumpTex = makeTexture(limestoneBump, { repeatX: 4, repeatY: 3, srgb: false });
  const cedarTex = makeTexture(cedarCanvas, { repeatX: 3, repeatY: 2 });
  const cypressTex = makeTexture(cypressCanvas, { repeatX: 4, repeatY: 4 });
  const carvedGoldTex = makeTexture(carvedGoldCanvas, { repeatX: 3, repeatY: 2 });
  const bronzeTex = makeTexture(bronzeCanvas, { repeatX: 2, repeatY: 2 });
  const veilTex = makeTexture(veilCanvas, { repeatX: 1, repeatY: 1 });
  const courtTex = makeTexture(courtCanvas, { repeatX: 16, repeatY: 10 });

  const shellMaterials = [];
  function registerShell(mat) {
    shellMaterials.push(mat);
    return mat;
  }

  const materials = {
    limestone: registerShell(
      new THREE.MeshStandardMaterial({
        map: limestoneTex,
        bumpMap: limestoneBumpTex,
        bumpScale: 0.12,
        roughness: 0.85,
        metalness: 0.04,
      })
    ),
    limestoneSolid: new THREE.MeshStandardMaterial({
      map: limestoneTex,
      bumpMap: limestoneBumpTex,
      bumpScale: 0.12,
      roughness: 0.85,
      metalness: 0.04,
    }),
    cedarShell: registerShell(
      new THREE.MeshStandardMaterial({
        map: cedarTex,
        roughness: 0.72,
        metalness: 0.05,
      })
    ),
    cedar: new THREE.MeshStandardMaterial({
      map: cedarTex,
      roughness: 0.72,
      metalness: 0.05,
    }),
    cypressFloor: new THREE.MeshStandardMaterial({
      map: cypressTex,
      roughness: 0.45,
      metalness: 0.25,
    }),
    carvedGoldShell: registerShell(
      new THREE.MeshStandardMaterial({
        map: carvedGoldTex,
        roughness: 0.34,
        metalness: 0.78,
      })
    ),
    gold: new THREE.MeshStandardMaterial({
      map: carvedGoldTex,
      color: 0xffd56b,
      roughness: 0.26,
      metalness: 0.88,
    }),
    pureGold: new THREE.MeshStandardMaterial({
      color: 0xffcf4d,
      roughness: 0.2,
      metalness: 0.94,
    }),
    bronze: new THREE.MeshStandardMaterial({
      map: bronzeTex,
      color: 0xc28542,
      roughness: 0.36,
      metalness: 0.82,
    }),
    darkBronze: new THREE.MeshStandardMaterial({
      map: bronzeTex,
      color: 0x7e5025,
      roughness: 0.45,
      metalness: 0.78,
    }),
    veil: new THREE.MeshStandardMaterial({
      map: veilTex,
      roughness: 0.82,
      metalness: 0.08,
      side: THREE.DoubleSide,
    }),
    courtFloor: new THREE.MeshStandardMaterial({
      map: courtTex,
      roughness: 0.88,
      metalness: 0.03,
    }),
    water: new THREE.MeshStandardMaterial({
      color: 0x1d6c94,
      emissive: 0x062333,
      roughness: 0.12,
      metalness: 0.45,
      transparent: true,
      opacity: 0.88,
    }),
    flame: new THREE.MeshBasicMaterial({
      color: 0xffb338,
    }),
    ember: new THREE.MeshStandardMaterial({
      color: 0xff4500,
      emissive: 0xff3b00,
      emissiveIntensity: 1.8,
      roughness: 0.9,
    }),
    bread: new THREE.MeshStandardMaterial({
      color: 0xdba95c,
      roughness: 0.85,
      metalness: 0.02,
    }),
    shellMaterials,
  };

  return materials;
}
