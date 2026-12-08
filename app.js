(() => {
  const DEFAULT_STATE = {
    mode: 'tile',
    text: 'SOLO PARA VERIFICACIÓN',
    fontFamily: 'Outfit, sans-serif',
    color: '#ffffff',
    fontSize: 28,
    opacity: 0.42,
    rotation: 12,
    spacing: 56,
    waveAmplitude: 24,
    antiRemoval: true,
    position: 'mc',
  };

  let state = { ...DEFAULT_STATE };
  let sourceImage = null;
  let previewBaseCanvas = null;
  let sourceFileName = 'documento-protegido';
  let renderRafId = null;

  const MAX_PREVIEW_DIM = 900;

  // DOM Elements
  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('fileInput');
  const browseBtn = document.getElementById('browseBtn');
  const sampleBtn = document.getElementById('sampleBtn');
  const changeImageBtn = document.getElementById('changeImageBtn');
  const resetBtn = document.getElementById('resetBtn');
  const previewContainer = document.getElementById('previewContainer');
  const canvas = document.getElementById('previewCanvas');
  const ctx = canvas.getContext('2d');
  const imageMeta = document.getElementById('imageMeta');
  const downloadBtn = document.getElementById('downloadBtn');
  const exportFormat = document.getElementById('exportFormat');

  // Controls
  const modeBtns = document.querySelectorAll('.seg-btn');
  const watermarkText = document.getElementById('watermarkText');
  const presetChips = document.querySelectorAll('.chip');
  const fontFamily = document.getElementById('fontFamily');
  const textColor = document.getElementById('textColor');
  const swatches = document.querySelectorAll('.swatch');
  const fontSize = document.getElementById('fontSize');
  const fontSizeVal = document.getElementById('fontSizeVal');
  const opacity = document.getElementById('opacity');
  const opacityVal = document.getElementById('opacityVal');
  const rotation = document.getElementById('rotation');
  const rotationVal = document.getElementById('rotationVal');
  const spacing = document.getElementById('spacing');
  const spacingVal = document.getElementById('spacingVal');
  const spacingControl = document.getElementById('spacingControl');
  const waveAmplitude = document.getElementById('waveAmplitude');
  const waveVal = document.getElementById('waveVal');
  const waveControl = document.getElementById('waveControl');
  const antiRemoval = document.getElementById('antiRemoval');
  const positionControl = document.getElementById('positionControl');
  const posBtns = document.querySelectorAll('.pos-btn');

  // File Upload & Drag-and-Drop
  browseBtn.addEventListener('click', () => fileInput.click());
  changeImageBtn.addEventListener('click', () => fileInput.click());

  fileInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) loadImageFile(file);
    fileInput.value = '';
  });

  ['dragenter', 'dragover'].forEach((evt) => {
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.add('drag-over');
    });
  });

  ['dragleave', 'drop'].forEach((evt) => {
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.remove('drag-over');
    });
  });

  dropzone.addEventListener('drop', (e) => {
    const file = e.dataTransfer?.files?.[0];
    if (file && file.type.startsWith('image/')) {
      loadImageFile(file);
    }
  });

  function loadImageFile(file) {
    sourceFileName = file.name.replace(/\.[^/.]+$/, '') || 'imagen';
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        sourceImage = img;
        showPreview();
        scheduleRender();
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  // Generate a clean sample ID-style document in memory
  sampleBtn.addEventListener('click', () => {
    const offscreen = document.createElement('canvas');
    offscreen.width = 1000;
    offscreen.height = 640;
    const octx = offscreen.getContext('2d');

    // Background card
    const grad = octx.createLinearGradient(0, 0, 1000, 640);
    grad.addColorStop(0, '#f3f4f6');
    grad.addColorStop(1, '#e5e7eb');
    octx.fillStyle = grad;
    octx.fillRect(0, 0, 1000, 640);

    // Header band
    octx.fillStyle = '#1e3a8a';
    octx.fillRect(0, 0, 1000, 96);
    octx.fillStyle = '#ffffff';
    octx.font = 'bold 28px Outfit, sans-serif';
    octx.fillText('DOCUMENTO DE IDENTIDAD · EJEMPLO', 44, 58);

    // Photo placeholder
    octx.fillStyle = '#cbd5e1';
    octx.fillRect(50, 145, 230, 290);
    octx.fillStyle = '#64748b';
    octx.beginPath();
    octx.arc(165, 250, 52, 0, Math.PI * 2);
    octx.fill();
    octx.beginPath();
    octx.arc(165, 395, 85, Math.PI, 0);
    octx.fill();

    // Sample fields
    const lines = [
      ['NOMBRE', 'ALEJANDRA MARTÍNEZ LÓPEZ'],
      ['FOLIO', 'SL-2026-88412-MX'],
      ['VIGENCIA', '2026 — 2036'],
      ['ESTADO', 'DOCUMENTO DE PRUEBA LOCAL'],
    ];
    let y = 175;
    lines.forEach(([label, val]) => {
      octx.fillStyle = '#64748b';
      octx.font = '600 15px IBM Plex Mono, monospace';
      octx.fillText(label, 330, y);
      octx.fillStyle = '#0f172a';
      octx.font = '600 24px Outfit, sans-serif';
      octx.fillText(val, 330, y + 32);
      y += 88;
    });

    const img = new Image();
    img.onload = () => {
      sourceImage = img;
      sourceFileName = 'ejemplo-documento';
      showPreview();
      scheduleRender();
    };
    img.src = offscreen.toDataURL('image/png');
  });

  function showPreview() {
    dropzone.classList.add('hidden');
    previewContainer.classList.remove('hidden');
    downloadBtn.disabled = false;
    imageMeta.textContent = `${sourceImage.naturalWidth} × ${sourceImage.naturalHeight} px`;

    // Pre-scale source image once for instant preview redraws
    const natW = sourceImage.naturalWidth;
    const natH = sourceImage.naturalHeight;
    const scale = Math.min(1, MAX_PREVIEW_DIM / Math.max(natW, natH));
    const pw = Math.max(1, Math.round(natW * scale));
    const ph = Math.max(1, Math.round(natH * scale));
    previewBaseCanvas = document.createElement('canvas');
    previewBaseCanvas.width = pw;
    previewBaseCanvas.height = ph;
    previewBaseCanvas.getContext('2d').drawImage(sourceImage, 0, 0, pw, ph);
  }

  function scheduleRender() {
    if (!sourceImage) return;
    if (renderRafId !== null) return;
    renderRafId = requestAnimationFrame(() => {
      renderRafId = null;
      renderPreview();
    });
  }

  function renderPreview() {
    if (!sourceImage || !previewBaseCanvas) return;
    const w = previewBaseCanvas.width;
    const h = previewBaseCanvas.height;
    const scale = w / sourceImage.naturalWidth;

    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    renderWatermark(ctx, previewBaseCanvas, w, h, scale);
  }

  // Rendering (works for both fast preview and full-resolution export)
  function renderWatermark(targetCtx, imgSource, w, h, scale) {
    targetCtx.clearRect(0, 0, w, h);
    targetCtx.drawImage(imgSource, 0, 0, w, h);

    const text = state.text.trim();
    if (!text) return;

    // Scale relative to a 1000px baseline so 2868px images don't get microscopic text
    const baseScale = Math.max(w, h) / 1000;
    const scaledFontSize = Math.max(8, state.fontSize * baseScale);
    const scaledSpacing = state.spacing * baseScale;
    const scaledAmp = state.waveAmplitude * baseScale;
    const rad = (state.rotation * Math.PI) / 180;

    targetCtx.save();

    if (state.mode === 'tile') {
      const stepY = Math.max(scaledFontSize * 1.3 + scaledSpacing * 0.45, 24 * baseScale);
      const unitText = `${text} ❖ `;

      // Build a small seamless offscreen tile (4 distinct wavy rows) and repeat it via GPU pattern
      const tileCanvas = buildWaveTile(unitText, scaledFontSize, stepY, scaledAmp, baseScale, false);
      const diag = Math.hypot(w, h);

      targetCtx.translate(w / 2, h / 2);
      targetCtx.rotate(rad);

      if (state.antiRemoval) {
        const diffTile = buildWaveTile(unitText, scaledFontSize, stepY, scaledAmp, baseScale, true);
        const diffPattern = targetCtx.createPattern(diffTile, 'repeat');
        if (diffPattern) {
          targetCtx.save();
          targetCtx.globalCompositeOperation = 'difference';
          targetCtx.globalAlpha = Math.min(0.28, state.opacity * 0.45);
          targetCtx.fillStyle = diffPattern;
          targetCtx.fillRect(-diag, -diag, diag * 2, diag * 2);
          targetCtx.restore();
        }
      }

      const mainPattern = targetCtx.createPattern(tileCanvas, 'repeat');
      if (mainPattern) {
        targetCtx.globalAlpha = state.opacity;
        targetCtx.fillStyle = mainPattern;
        targetCtx.fillRect(-diag, -diag, diag * 2, diag * 2);
      }
    } else {
      targetCtx.globalAlpha = state.opacity;
      targetCtx.fillStyle = state.color;
      targetCtx.font = `600 ${scaledFontSize}px ${state.fontFamily}`;
      targetCtx.textAlign = 'center';
      targetCtx.textBaseline = 'middle';

      const margin = Math.max(scaledFontSize, 40 * baseScale);
      const posMap = {
        tl: [margin + 80 * baseScale, margin],
        tc: [w / 2, margin],
        tr: [w - margin - 80 * baseScale, margin],
        ml: [margin + 80 * baseScale, h / 2],
        mc: [w / 2, h / 2],
        mr: [w - margin - 80 * baseScale, h / 2],
        bl: [margin + 80 * baseScale, h - margin],
        bc: [w / 2, h - margin],
        br: [w - margin - 80 * baseScale, h - margin],
      };
      const [px, py] = posMap[state.position] || posMap.mc;
      targetCtx.translate(px, py);
      targetCtx.rotate(rad);
      targetCtx.fillText(text, 0, 0);
    }

    targetCtx.restore();
  }

  function buildWaveTile(unitText, fontSize, stepY, amp, baseScale, isDiffPass) {
    const tmp = document.createElement('canvas');
    const tctx = tmp.getContext('2d');
    const fontStr = `600 ${fontSize}px ${state.fontFamily}`;
    tctx.font = fontStr;

    const charWidths = new Map();
    let unitWidth = 0;
    for (let i = 0; i < unitText.length; i++) {
      const ch = unitText[i];
      let cw = charWidths.get(ch);
      if (cw === undefined) {
        cw = tctx.measureText(ch).width;
        charWidths.set(ch, cw);
      }
      unitWidth += cw;
    }
    unitWidth = Math.max(unitWidth, 40 * baseScale);

    // Tile width = exact multiple of unitWidth so horizontal wrap is seamless
    const targetWaveLen = Math.max(320 * baseScale, unitWidth);
    const repeats = Math.max(1, Math.round(targetWaveLen / unitWidth));
    const tileW = Math.max(1, Math.round(unitWidth * repeats));
    const numRows = 4;
    const tileH = Math.max(1, Math.round(stepY * numRows));

    tmp.width = tileW;
    tmp.height = tileH;

    tctx.font = fontStr;
    tctx.textAlign = 'center';
    tctx.textBaseline = 'middle';
    tctx.fillStyle = state.color;
    tctx.lineWidth = Math.max(0.75, fontSize * 0.05);
    tctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';

    // Frequency locked to tileW so sine wave wraps seamlessly across tile boundaries
    const freq = (Math.PI * 2) / tileW;
    const lineText = unitText.repeat(repeats + 2);
    const offset = isDiffPass ? 0.8 * baseScale : 0;

    // Draw rows (including -1 and +numRows overflow so wave crests never clip at top/bottom)
    for (let rowIdx = -1; rowIdx <= numRows; rowIdx++) {
      const baseY = (rowIdx + 0.5) * stepY;
      const wrappedRow = ((rowIdx % numRows) + numRows) % numRows;
      const startX = -(wrappedRow % 2 === 0 ? 0 : unitWidth * 0.5) - unitWidth;
      // Limit phase shift when rows are tight so adjacent waves never collide
      const maxSafePhase = amp > 0 ? Math.min(0.45, Math.max(0.08, (stepY - fontSize * 1.15) / (amp * 3))) : 0;
      const phase = state.antiRemoval ? (wrappedRow % 2 === 0 ? 0 : maxSafePhase) : 0;

      let cursorX = startX;
      for (let i = 0; i < lineText.length; i++) {
        const ch = lineText[i];
        const chWidth = charWidths.get(ch) || 0;
        const charX = cursorX + chWidth / 2;
        cursorX += chWidth;

        if (charX < -fontSize || charX > tileW + fontSize || ch === ' ') continue;

        const jitterY = state.antiRemoval ? Math.sin(i * 12.9898 + wrappedRow * 78.233) * (1.4 * baseScale) : 0;
        const charY = baseY + Math.sin(charX * freq + phase) * amp + jitterY;
        const slope = Math.cos(charX * freq + phase) * amp * freq;
        const angle = Math.atan(slope);

        tctx.save();
        tctx.translate(charX, charY);
        tctx.rotate(angle);
        if (isDiffPass) {
          tctx.fillText(ch, offset, offset);
        } else {
          if (state.antiRemoval) {
            tctx.globalAlpha = 0.88 + (Math.abs(Math.sin(i * 4.17 + wrappedRow)) * 0.24);
          }
          tctx.strokeText(ch, 0, 0);
          tctx.fillText(ch, 0, 0);
        }
        tctx.restore();
      }
    }

    return tmp;
  }

  // Controls Binding
  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      modeBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.mode = btn.dataset.mode;

      const isTile = state.mode === 'tile';
      spacingControl.classList.toggle('hidden', !isTile);
      waveControl.classList.toggle('hidden', !isTile);
      positionControl.classList.toggle('hidden', isTile);
      scheduleRender();
    });
  });

  watermarkText.addEventListener('input', (e) => {
    state.text = e.target.value;
    scheduleRender();
  });

  presetChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      state.text = chip.dataset.text;
      watermarkText.value = state.text;
      scheduleRender();
    });
  });

  fontFamily.addEventListener('change', (e) => {
    state.fontFamily = e.target.value;
    scheduleRender();
  });

  textColor.addEventListener('input', (e) => {
    state.color = e.target.value;
    scheduleRender();
  });

  swatches.forEach((sw) => {
    sw.addEventListener('click', () => {
      state.color = sw.dataset.color;
      textColor.value = state.color;
      scheduleRender();
    });
  });

  fontSize.addEventListener('input', (e) => {
    state.fontSize = Number(e.target.value);
    fontSizeVal.textContent = `${state.fontSize} px`;
    scheduleRender();
  });

  opacity.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    state.opacity = val / 100;
    opacityVal.textContent = `${val}%`;
    scheduleRender();
  });

  rotation.addEventListener('input', (e) => {
    state.rotation = Number(e.target.value);
    rotationVal.textContent = `${state.rotation}°`;
    scheduleRender();
  });

  spacing.addEventListener('input', (e) => {
    state.spacing = Number(e.target.value);
    spacingVal.textContent = `${state.spacing} px`;
    scheduleRender();
  });

  waveAmplitude.addEventListener('input', (e) => {
    state.waveAmplitude = Number(e.target.value);
    waveVal.textContent = `${state.waveAmplitude} px`;
    scheduleRender();
  });

  antiRemoval.addEventListener('change', (e) => {
    state.antiRemoval = e.target.checked;
    scheduleRender();
  });

  posBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      posBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.position = btn.dataset.pos;
      scheduleRender();
    });
  });

  resetBtn.addEventListener('click', () => {
    state = { ...DEFAULT_STATE };
    watermarkText.value = state.text;
    fontFamily.value = state.fontFamily;
    textColor.value = state.color;
    fontSize.value = state.fontSize;
    fontSizeVal.textContent = `${state.fontSize} px`;
    opacity.value = Math.round(state.opacity * 100);
    opacityVal.textContent = `${Math.round(state.opacity * 100)}%`;
    rotation.value = state.rotation;
    rotationVal.textContent = `${state.rotation}°`;
    spacing.value = state.spacing;
    spacingVal.textContent = `${state.spacing} px`;
    waveAmplitude.value = state.waveAmplitude;
    waveVal.textContent = `${state.waveAmplitude} px`;
    antiRemoval.checked = state.antiRemoval;

    modeBtns.forEach((b) => b.classList.toggle('active', b.dataset.mode === state.mode));
    spacingControl.classList.remove('hidden');
    waveControl.classList.remove('hidden');
    positionControl.classList.add('hidden');
    posBtns.forEach((b) => b.classList.toggle('active', b.dataset.pos === state.position));
    scheduleRender();
  });

  // Download at full original resolution
  downloadBtn.addEventListener('click', () => {
    if (!sourceImage) return;
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = sourceImage.naturalWidth;
    exportCanvas.height = sourceImage.naturalHeight;
    const exportCtx = exportCanvas.getContext('2d');
    renderWatermark(exportCtx, sourceImage, exportCanvas.width, exportCanvas.height, 1);

    const mime = exportFormat.value;
    const ext = mime.split('/')[1];
    const dataUrl = exportCanvas.toDataURL(mime, 0.92);
    const link = document.createElement('a');
    link.download = `${sourceFileName}-ondasello.${ext}`;
    link.href = dataUrl;
    link.click();
  });
})();
