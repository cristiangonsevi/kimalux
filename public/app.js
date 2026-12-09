(() => {
  const PRESETS_KEY = 'kimalux_presets_v1';
  const DEFAULT_STATE = {
    mode: 'tile',
    text: 'SOLO PARA VERIFICACIÓN',
    fontFamily: 'Outfit, sans-serif',
    color: '#ffffff',
    fontSize: 28,
    opacity: 0.6,
    rotation: -17,
    spacing: 30,
    waveAmplitude: 60,
    grayscale: 50,
    antiRemoval: true,
    position: 'mc',
  };

  let state = { ...DEFAULT_STATE };
  let batchItems = []; // { name, img, previewCanvas }
  let activeIndex = 0;
  let brushStrokes = []; // normalized { x, y, r }
  let brushMode = false;
  let isPainting = false;
  let brushRadiusPx = 20;
  let brushFade = 0.6;
  let compareMode = false;
  let compareRatio = 0.5;
  let isDraggingCompare = false;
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
  const canvasWrapper = document.getElementById('canvasWrapper');
  const canvas = document.getElementById('previewCanvas');
  const ctx = canvas.getContext('2d');
  const imageMeta = document.getElementById('imageMeta');
  const downloadBtn = document.getElementById('downloadBtn');
  const downloadBtnText = document.getElementById('downloadBtnText');
  const exportFormat = document.getElementById('exportFormat');
  const batchStrip = document.getElementById('batchStrip');

  // Compare & Brush
  const compareBtn = document.getElementById('compareBtn');
  const compareDivider = document.getElementById('compareDivider');
  const brushBtn = document.getElementById('brushBtn');
  const clearBrushBtn = document.getElementById('clearBrushBtn');
  const brushCursor = document.getElementById('brushCursor');
  const brushSizeControl = document.getElementById('brushSizeControl');
  const brushSize = document.getElementById('brushSize');
  const brushSizeVal = document.getElementById('brushSizeVal');
  const brushStrengthControl = document.getElementById('brushStrengthControl');
  const brushStrength = document.getElementById('brushStrength');
  const brushStrengthVal = document.getElementById('brushStrengthVal');

  // Controls
  const modeBtns = document.querySelectorAll('.seg-btn');
  const watermarkText = document.getElementById('watermarkText');
  const presetChips = document.querySelectorAll('.chip[data-text]');
  const insertDateChip = document.getElementById('insertDateChip');
  const insertTimeChip = document.getElementById('insertTimeChip');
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
  const grayscale = document.getElementById('grayscale');
  const grayscaleVal = document.getElementById('grayscaleVal');
  const waveVal = document.getElementById('waveVal');
  const waveControl = document.getElementById('waveControl');
  const antiRemoval = document.getElementById('antiRemoval');
  const positionControl = document.getElementById('positionControl');
  const posBtns = document.querySelectorAll('.pos-btn');

  // Presets
  const presetNameInput = document.getElementById('presetNameInput');
  const savePresetBtn = document.getElementById('savePresetBtn');
  const presetsList = document.getElementById('presetsList');

  // File Upload & Drag-and-Drop (supports multiple files for batch)
  browseBtn.addEventListener('click', () => fileInput.click());
  changeImageBtn.addEventListener('click', () => fileInput.click());

  fileInput.addEventListener('change', (e) => {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
    if (files.length) loadImageFiles(files);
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
    const files = Array.from(e.dataTransfer?.files || []).filter((f) => f.type.startsWith('image/'));
    if (files.length) loadImageFiles(files);
  });

  function loadImageFiles(files) {
    Promise.all(files.map(readFileAsItem)).then((items) => {
      batchItems = items;
      activeIndex = 0;
      brushStrokes = [];
      updateClearBrushVisibility();
      showPreview();
      renderBatchStrip();
      scheduleRender();
    });
  }

  function readFileAsItem(file) {
    return new Promise((resolve) => {
      const name = file.name.replace(/\.[^/.]+$/, '') || 'imagen';
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          resolve({ name, img, previewCanvas: createPreviewBase(img) });
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function createPreviewBase(img) {
    const natW = img.naturalWidth;
    const natH = img.naturalHeight;
    const scale = Math.min(1, MAX_PREVIEW_DIM / Math.max(natW, natH));
    const pw = Math.max(1, Math.round(natW * scale));
    const ph = Math.max(1, Math.round(natH * scale));
    const c = document.createElement('canvas');
    c.width = pw;
    c.height = ph;
    c.getContext('2d').drawImage(img, 0, 0, pw, ph);
    return c;
  }

  // Generate sample El Salvador DUI-style document
  sampleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const offscreen = document.createElement('canvas');
    offscreen.width = 1000;
    offscreen.height = 640;
    const octx = offscreen.getContext('2d');

    // Background gradient (soft blue/cream security card look)
    const grad = octx.createLinearGradient(0, 0, 1000, 640);
    grad.addColorStop(0, '#dbeafe');
    grad.addColorStop(0.45, '#fef3c7');
    grad.addColorStop(1, '#dbeafe');
    octx.fillStyle = grad;
    octx.fillRect(0, 0, 1000, 640);

    // Subtle guilloche wave lines
    octx.strokeStyle = 'rgba(30, 64, 175, 0.08)';
    octx.lineWidth = 1.5;
    for (let i = -40; i < 680; i += 18) {
      octx.beginPath();
      for (let x = 0; x <= 1000; x += 25) {
        const y = i + Math.sin(x * 0.015 + i * 0.05) * 14;
        if (x === 0) octx.moveTo(x, y);
        else octx.lineTo(x, y);
      }
      octx.stroke();
    }

    // Emblem placeholder (top-left)
    octx.fillStyle = '#1e3a8a';
    octx.beginPath();
    octx.arc(82, 72, 34, 0, Math.PI * 2);
    octx.fill();
    octx.fillStyle = '#fbbf24';
    octx.beginPath();
    octx.arc(82, 72, 22, 0, Math.PI * 2);
    octx.fill();
    octx.fillStyle = '#1e3a8a';
    octx.beginPath();
    octx.moveTo(82, 56);
    octx.lineTo(96, 82);
    octx.lineTo(68, 82);
    octx.closePath();
    octx.fill();

    // El Salvador flag (top-left next to emblem)
    octx.fillStyle = '#0f47af';
    octx.fillRect(150, 46, 86, 17);
    octx.fillStyle = '#ffffff';
    octx.fillRect(150, 63, 86, 17);
    octx.fillStyle = '#0f47af';
    octx.fillRect(150, 80, 86, 17);
    octx.fillStyle = '#fbbf24';
    octx.beginPath();
    octx.arc(193, 71.5, 5, 0, Math.PI * 2);
    octx.fill();

    // Header text
    octx.fillStyle = '#0f172a';
    octx.font = 'bold 24px Outfit, sans-serif';
    octx.fillText('REPÚBLICA DE EL SALVADOR', 252, 68);
    octx.fillStyle = '#1e293b';
    octx.font = '600 20px Outfit, sans-serif';
    octx.fillText('Documento Único de Identidad / ID', 252, 96);

    // Main photo box (left)
    octx.fillStyle = '#cbd5e1';
    octx.fillRect(42, 138, 225, 295);
    octx.strokeStyle = 'rgba(15, 23, 42, 0.15)';
    octx.lineWidth = 2;
    octx.strokeRect(42, 138, 225, 295);
    octx.fillStyle = '#64748b';
    octx.beginPath();
    octx.arc(154.5, 248, 52, 0, Math.PI * 2);
    octx.fill();
    octx.beginPath();
    octx.arc(154.5, 398, 86, Math.PI, 0);
    octx.fill();

    // Ghost photo (top-right)
    octx.save();
    octx.globalAlpha = 0.35;
    octx.fillStyle = '#94a3b8';
    octx.beginPath();
    octx.arc(900, 88, 42, 0, Math.PI * 2);
    octx.fill();
    octx.fillStyle = '#475569';
    octx.beginPath();
    octx.arc(900, 78, 16, 0, Math.PI * 2);
    octx.fill();
    octx.beginPath();
    octx.arc(900, 120, 26, Math.PI, 0);
    octx.fill();
    octx.restore();

    // Vertical document code (right edge)
    octx.save();
    octx.translate(955, 210);
    octx.rotate(Math.PI / 2);
    octx.fillStyle = '#1e293b';
    octx.font = '600 20px IBM Plex Mono, monospace';
    octx.fillText('C00123456', 0, 0);
    octx.restore();

    // Helper for DUI fields
    const drawField = (label, value, x, y, valSize = 20) => {
      octx.fillStyle = '#475569';
      octx.font = '500 13px Outfit, sans-serif';
      octx.fillText(label, x, y);
      octx.fillStyle = '#0f172a';
      octx.font = `bold ${valSize}px Outfit, sans-serif`;
      octx.fillText(value, x, y + 23);
    };

    drawField('Apellidos / Surname', 'MARTÍNEZ LÓPEZ', 300, 145, 21);
    drawField('Nombre / Given Names', 'CARLOS EDUARDO', 300, 205, 21);
    drawField('Conocido por / Known by', '-', 300, 260, 18);

    drawField('Género / Gender', 'M', 300, 315, 19);
    drawField('Salvadoreño por / Salvadorean by', 'NACIMIENTO', 445, 315, 19);

    drawField('Lugar y Fecha de Nacimiento / Place and Date of Birth', 'SAN SALVADOR, SAN SALVADOR 15/05/1995', 300, 375, 19);
    drawField('Lugar y Fecha de Expedición / Place and Date of Issuance', 'SAN SALVADOR, SAN SALVADOR 10/03/2023', 300, 435, 19);
    drawField('Fecha de Expiración / Date of Expiration', '10/03/2031', 300, 495, 20);

    // Bottom-left DUI number
    octx.fillStyle = '#334155';
    octx.font = '500 14px Outfit, sans-serif';
    octx.fillText('Número Único de Identidad /', 42, 470);
    octx.fillText('Unique ID number', 42, 487);
    octx.fillStyle = '#0f172a';
    octx.font = 'bold 34px IBM Plex Mono, monospace';
    octx.fillText('04829103-7', 42, 530);

    // Bottom-center signature & RNPN
    octx.strokeStyle = '#1e293b';
    octx.lineWidth = 2;
    octx.beginPath();
    octx.moveTo(310, 565);
    octx.bezierCurveTo(335, 535, 365, 580, 405, 548);
    octx.bezierCurveTo(425, 532, 445, 568, 470, 552);
    octx.stroke();

    octx.fillStyle = '#475569';
    octx.font = '500 13px Outfit, sans-serif';
    octx.fillText("Firma o Huella del Titular /", 300, 588);
    octx.fillText("Holder's Signature", 300, 604);

    octx.fillText('Registro Nacional de', 540, 588);
    octx.fillText('las Personas Naturales', 540, 604);

    const img = new Image();
    img.onload = () => {
      batchItems = [{ name: 'ejemplo-dui-sv', img, previewCanvas: createPreviewBase(img) }];
      activeIndex = 0;
      brushStrokes = [];
      updateClearBrushVisibility();
      showPreview();
      renderBatchStrip();
      resetZoom();
      scheduleRender();
    };
    img.src = offscreen.toDataURL('image/png');
  });

  function showPreview() {
    const active = batchItems[activeIndex];
    if (!active) return;
    dropzone.classList.add('hidden');
    previewContainer.classList.remove('hidden');
    downloadBtn.disabled = false;
    imageMeta.textContent = `${active.img.naturalWidth} × ${active.img.naturalHeight} px`;
    downloadBtnText.textContent = batchItems.length > 1 ? `Descargar ZIP (${batchItems.length})` : 'Descargar';
  }

  function renderBatchStrip() {
    if (batchItems.length <= 1) {
      batchStrip.classList.add('hidden');
      batchStrip.innerHTML = '';
      return;
    }
    batchStrip.classList.remove('hidden');
    batchStrip.innerHTML = '';
    batchItems.forEach((item, idx) => {
      const thumb = document.createElement('img');
      thumb.src = item.previewCanvas.toDataURL('image/jpeg', 0.6);
      thumb.className = `batch-thumb${idx === activeIndex ? ' active' : ''}`;
      thumb.title = item.name;
      thumb.addEventListener('click', () => {
        activeIndex = idx;
        showPreview();
        renderBatchStrip();
        scheduleRender();
      });
      batchStrip.appendChild(thumb);
    });
  }

  function resolveText(raw) {
    const now = new Date();
    const fecha = now.toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const hora = now.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
    return raw.replace(/\{FECHA\}/gi, fecha).replace(/\{HORA\}/gi, hora);
  }

  function scheduleRender() {
    if (!batchItems.length) return;
    if (renderRafId !== null) return;
    renderRafId = requestAnimationFrame(() => {
      renderRafId = null;
      renderPreview();
    });
  }

  function getFooterHeight(imgW, imgH) {
    const baseScale = Math.max(imgW, imgH) / 1000;
    return Math.max(24, Math.round(34 * baseScale));
  }

  function renderPreview() {
    const active = batchItems[activeIndex];
    if (!active) return;
    const base = active.previewCanvas;
    const w = base.width;
    const imgH = base.height;
    const footerH = getFooterHeight(w, imgH);
    const totalH = imgH + footerH;

    if (canvas.width !== w || canvas.height !== totalH) {
      canvas.width = w;
      canvas.height = totalH;
    }

    if (compareMode) {
      renderComposite(ctx, base, w, imgH, footerH);
      const splitX = Math.round(w * compareRatio);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, splitX, imgH);
      ctx.clip();
      ctx.drawImage(base, 0, 0, w, imgH);
      ctx.restore();
    } else {
      renderComposite(ctx, base, w, imgH, footerH);
    }
  }

  function renderComposite(targetCtx, imgSource, w, imgH, footerH) {
    targetCtx.clearRect(0, 0, w, imgH + footerH);
    targetCtx.save();
    targetCtx.filter = state.grayscale > 0 ? `grayscale(${state.grayscale}%)` : 'none';
    targetCtx.drawImage(imgSource, 0, 0, w, imgH);
    targetCtx.restore();

    const text = resolveText(state.text.trim());
    if (text) {
      const wmLayer = document.createElement('canvas');
      wmLayer.width = w;
      wmLayer.height = imgH;
      const wmCtx = wmLayer.getContext('2d');
      drawWatermarkLayer(wmCtx, text, w, imgH);

      if (brushStrokes.length > 0) {
        const baseScale = Math.max(w, imgH) / 1000;
        const maskCanvas = document.createElement('canvas');
        maskCanvas.width = w;
        maskCanvas.height = imgH;
        const mCtx = maskCanvas.getContext('2d');

        brushStrokes.forEach((s) => {
          const cx = s.x * w;
          const cy = s.y * imgH;
          const r = s.r * baseScale;
          const grad = mCtx.createRadialGradient(cx, cy, r * 0.25, cx, cy, r);
          grad.addColorStop(0, 'rgba(0,0,0,1)');
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          mCtx.fillStyle = grad;
          mCtx.beginPath();
          mCtx.arc(cx, cy, r, 0, Math.PI * 2);
          mCtx.fill();
        });

        wmCtx.save();
        wmCtx.globalCompositeOperation = 'destination-out';
        wmCtx.globalAlpha = brushFade;
        wmCtx.drawImage(maskCanvas, 0, 0, w, imgH);
        wmCtx.restore();
      }

      targetCtx.drawImage(wmLayer, 0, 0, w, imgH);
    }

    drawFooterBar(targetCtx, w, imgH, footerH);
  }

  function drawWatermarkLayer(targetCtx, text, w, h) {
    const baseScale = Math.max(w, h) / 1000;
    const scaledFontSize = Math.max(8, state.fontSize * baseScale);
    const scaledSpacing = state.spacing * baseScale;
    const scaledAmp = state.waveAmplitude * baseScale;
    const rad = (state.rotation * Math.PI) / 180;

    targetCtx.save();

    if (state.mode === 'tile') {
      const stepY = Math.max(scaledFontSize * 1.3 + scaledSpacing * 0.45, 24 * baseScale);
      const unitText = `${text} ❖ `;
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

  function drawFooterBar(targetCtx, w, imgH, footerH) {
    const baseScale = Math.max(w, imgH) / 1000;
    const fontSizePx = Math.max(10, Math.round(13 * baseScale));

    targetCtx.save();
    targetCtx.fillStyle = '#0c0e12';
    targetCtx.fillRect(0, imgH, w, footerH);
    targetCtx.fillStyle = '#e5e7eb';
    targetCtx.font = `500 ${fontSizePx}px 'IBM Plex Mono', monospace`;
    targetCtx.textBaseline = 'middle';
    targetCtx.textAlign = 'left';
    targetCtx.fillText('Hecho con KimaLux · v1.0', Math.round(14 * baseScale), imgH + footerH / 2);
    targetCtx.textAlign = 'right';
    targetCtx.fillText(resolveText(''), w - Math.round(14 * baseScale), imgH + footerH / 2);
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

    const freq = (Math.PI * 2) / tileW;
    const lineText = unitText.repeat(repeats + 2);
    const offset = isDiffPass ? 0.8 * baseScale : 0;

    for (let rowIdx = -1; rowIdx <= numRows; rowIdx++) {
      const baseY = (rowIdx + 0.5) * stepY;
      const wrappedRow = ((rowIdx % numRows) + numRows) % numRows;
      const startX = -(wrappedRow % 2 === 0 ? 0 : unitWidth * 0.5) - unitWidth;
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

  // Compare Mode
  compareBtn.addEventListener('click', () => {
    compareMode = !compareMode;
    compareBtn.classList.toggle('btn-active', compareMode);
    compareDivider.classList.toggle('hidden', !compareMode);
    if (compareMode && brushMode) toggleBrushMode(false);
    updateCompareDividerPosition();
    scheduleRender();
  });

  function updateCompareDividerPosition() {
    const rect = canvas.getBoundingClientRect();
    const wrapRect = canvasWrapper.getBoundingClientRect();
    const leftPx = rect.left - wrapRect.left + rect.width * compareRatio;
    compareDivider.style.left = `${leftPx}px`;
  }

  compareDivider.addEventListener('pointerdown', (e) => {
    isDraggingCompare = true;
    compareDivider.setPointerCapture(e.pointerId);
  });

  window.addEventListener('pointermove', (e) => {
    if (!isDraggingCompare) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0) return;
    compareRatio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    updateCompareDividerPosition();
    scheduleRender();
  });

  window.addEventListener('pointerup', () => {
    isDraggingCompare = false;
    isPainting = false;
    if (isPanning) {
      isPanning = false;
      applyCanvasTransform();
    }
  });

  // Zoom & Pan on Preview Canvas
  const MIN_ZOOM = 1;
  const MAX_ZOOM = 8;
  let zoom = 1;
  let panX = 0;
  let panY = 0;
  let isPanning = false;
  let panStartX = 0;
  let panStartY = 0;
  let panOriginX = 0;
  let panOriginY = 0;

  function applyCanvasTransform() {
    if (zoom <= MIN_ZOOM) {
      zoom = MIN_ZOOM;
      panX = 0;
      panY = 0;
    }
    canvas.style.transform =
      zoom === 1 && panX === 0 && panY === 0
        ? ''
        : `translate(${panX}px, ${panY}px) scale(${zoom})`;

    if (!brushMode) {
      canvas.style.cursor = zoom > 1 ? (isPanning ? 'grabbing' : 'grab') : 'default';
    }
    if (compareMode) {
      updateCompareDividerPosition();
    }
  }

  function resetZoom() {
    zoom = MIN_ZOOM;
    panX = 0;
    panY = 0;
    isPanning = false;
    applyCanvasTransform();
  }

  canvasWrapper.addEventListener(
    'wheel',
    (e) => {
      if (!batchItems.length) return;
      e.preventDefault();

      const direction = -Math.sign(e.deltaY);
      if (direction === 0) return;

      const factor = direction > 0 ? 1.15 : 1 / 1.15;
      const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom * factor));
      if (nextZoom === zoom) return;

      const wrapRect = canvasWrapper.getBoundingClientRect();
      const cursorX = e.clientX - (wrapRect.left + wrapRect.width / 2);
      const cursorY = e.clientY - (wrapRect.top + wrapRect.height / 2);
      const scaleRatio = nextZoom / zoom;

      panX = cursorX - (cursorX - panX) * scaleRatio;
      panY = cursorY - (cursorY - panY) * scaleRatio;
      zoom = nextZoom;

      applyCanvasTransform();
    },
    { passive: false }
  );

  canvasWrapper.addEventListener('dblclick', () => {
    if (zoom > 1) resetZoom();
  });

  // Selective Lighten Brush
  function toggleBrushMode(force) {
    brushMode = typeof force === 'boolean' ? force : !brushMode;
    brushBtn.classList.toggle('btn-active', brushMode);
    brushSizeControl.classList.toggle('hidden', !brushMode);
    brushStrengthControl.classList.toggle('hidden', !brushMode);
    canvas.style.cursor = brushMode ? 'none' : zoom > 1 ? 'grab' : 'default';
    if (!brushMode) brushCursor.classList.add('hidden');
    if (brushMode && compareMode) {
      compareMode = false;
      compareBtn.classList.remove('btn-active');
      compareDivider.classList.add('hidden');
      scheduleRender();
    }
  }

  brushBtn.addEventListener('click', () => toggleBrushMode());

  clearBrushBtn.addEventListener('click', () => {
    brushStrokes = [];
    updateClearBrushVisibility();
    scheduleRender();
  });

  function updateClearBrushVisibility() {
    clearBrushBtn.classList.toggle('hidden', brushStrokes.length === 0);
  }

  brushSize.addEventListener('input', (e) => {
    brushRadiusPx = Number(e.target.value);
    brushSizeVal.textContent = `${brushRadiusPx} px`;
  });

  brushStrength.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    brushFade = val / 100;
    brushStrengthVal.textContent = `${val}%`;
    scheduleRender();
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (brushMode) {
      isPainting = true;
      updateBrushCursor(e);
      addBrushStroke(e);
      return;
    }
    if (zoom > 1 && e.button === 0) {
      isPanning = true;
      panStartX = e.clientX;
      panStartY = e.clientY;
      panOriginX = panX;
      panOriginY = panY;
      canvas.setPointerCapture(e.pointerId);
      applyCanvasTransform();
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (brushMode) {
      updateBrushCursor(e);
      if (isPainting) addBrushStroke(e);
      return;
    }
    if (isPanning) {
      panX = panOriginX + (e.clientX - panStartX);
      panY = panOriginY + (e.clientY - panStartY);
      applyCanvasTransform();
    }
  });

  canvas.addEventListener('pointerleave', () => {
    brushCursor.classList.add('hidden');
  });

  function updateBrushCursor(e) {
    const rect = canvas.getBoundingClientRect();
    const wrapRect = canvasWrapper.getBoundingClientRect();
    if (rect.width <= 0 || canvas.width <= 0) return;

    const active = batchItems[activeIndex];
    const imgH = active ? active.previewCanvas.height : canvas.height;
    const baseScale = Math.max(canvas.width, imgH) / 1000;
    const displayScale = rect.width / canvas.width;
    const diameter = Math.max(8, brushRadiusPx * baseScale * displayScale * 2);

    brushCursor.style.width = `${diameter}px`;
    brushCursor.style.height = `${diameter}px`;
    brushCursor.style.left = `${e.clientX - wrapRect.left}px`;
    brushCursor.style.top = `${e.clientY - wrapRect.top}px`;
    brushCursor.classList.remove('hidden');
  }

  function addBrushStroke(e) {
    const active = batchItems[activeIndex];
    if (!active) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const imgH = active.previewCanvas.height;
    const imgDisplayHeight = rect.height * (imgH / canvas.height);
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / imgDisplayHeight;
    if (x < 0 || x > 1 || y < 0 || y > 1) return;
    brushStrokes.push({ x, y, r: brushRadiusPx });
    updateClearBrushVisibility();
    scheduleRender();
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

  insertDateChip.addEventListener('click', () => {
    state.text = `${state.text.trim()} · {FECHA}`.trim();
    watermarkText.value = state.text;
    scheduleRender();
  });

  insertTimeChip.addEventListener('click', () => {
    state.text = `${state.text.trim()} {HORA}`.trim();
    watermarkText.value = state.text;
    scheduleRender();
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

  grayscale.addEventListener('input', (e) => {
    state.grayscale = Number(e.target.value);
    grayscaleVal.textContent = `${state.grayscale}%`;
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

  function syncUIFromState() {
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
    grayscale.value = state.grayscale ?? 0;
    grayscaleVal.textContent = `${state.grayscale ?? 0}%`;
    antiRemoval.checked = state.antiRemoval;

    const isTile = state.mode === 'tile';
    modeBtns.forEach((b) => b.classList.toggle('active', b.dataset.mode === state.mode));
    spacingControl.classList.toggle('hidden', !isTile);
    waveControl.classList.toggle('hidden', !isTile);
    positionControl.classList.toggle('hidden', isTile);
    posBtns.forEach((b) => b.classList.toggle('active', b.dataset.pos === state.position));
  }

  resetBtn.addEventListener('click', () => {
    state = { ...DEFAULT_STATE };
    brushStrokes = [];
    updateClearBrushVisibility();
    syncUIFromState();
    scheduleRender();
  });

  // Presets in localStorage
  function loadPresets() {
    try {
      return JSON.parse(localStorage.getItem(PRESETS_KEY) || '[]');
    } catch {
      return [];
    }
  }

  function savePresets(list) {
    localStorage.setItem(PRESETS_KEY, JSON.stringify(list));
  }

  function renderPresetsList() {
    const list = loadPresets();
    presetsList.innerHTML = '';
    list.forEach((preset, idx) => {
      const row = document.createElement('div');
      row.className = 'preset-item';

      const loadBtn = document.createElement('button');
      loadBtn.type = 'button';
      loadBtn.className = 'preset-load-btn';
      loadBtn.textContent = preset.name;
      loadBtn.addEventListener('click', () => {
        state = { ...DEFAULT_STATE, ...preset.state };
        syncUIFromState();
        scheduleRender();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'preset-del-btn';
      delBtn.textContent = '✕';
      delBtn.title = 'Eliminar preset';
      delBtn.addEventListener('click', () => {
        const updated = loadPresets().filter((_, i) => i !== idx);
        savePresets(updated);
        renderPresetsList();
      });

      row.appendChild(loadBtn);
      row.appendChild(delBtn);
      presetsList.appendChild(row);
    });
  }

  savePresetBtn.addEventListener('click', () => {
    const name = presetNameInput.value.trim();
    if (!name) return;
    const list = loadPresets().filter((p) => p.name !== name);
    list.unshift({ name, state: { ...state } });
    savePresets(list.slice(0, 12));
    presetNameInput.value = '';
    renderPresetsList();
  });

  renderPresetsList();

  // Export (Single or Batch ZIP at full native resolution)
  downloadBtn.addEventListener('click', async () => {
    if (!batchItems.length) return;
    const mime = exportFormat.value;
    const ext = mime.split('/')[1];

    if (batchItems.length === 1) {
      const item = batchItems[0];
      const blob = await renderItemToBlob(item.img, mime);
      triggerDownload(blob, `${item.name}-kimalux.${ext}`);
      return;
    }

    downloadBtn.disabled = true;
    downloadBtnText.textContent = 'Empaquetando...';
    try {
      const entries = [];
      for (const item of batchItems) {
        const blob = await renderItemToBlob(item.img, mime);
        const bytes = new Uint8Array(await blob.arrayBuffer());
        entries.push({ name: `${item.name}-kimalux.${ext}`, data: bytes });
      }
      const zipBlob = buildZipBlob(entries);
      triggerDownload(zipBlob, 'kimalux-lote.zip');
    } finally {
      downloadBtn.disabled = false;
      downloadBtnText.textContent = `Descargar ZIP (${batchItems.length})`;
    }
  });

  function renderItemToBlob(img, mime) {
    return new Promise((resolve) => {
      const c = document.createElement('canvas');
      const w = img.naturalWidth;
      const imgH = img.naturalHeight;
      const footerH = getFooterHeight(w, imgH);
      c.width = w;
      c.height = imgH + footerH;
      renderComposite(c.getContext('2d'), img, w, imgH, footerH);
      c.toBlob((blob) => resolve(blob), mime, 0.92);
    });
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = filename;
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // Zero-dependency pure-JS ZIP (STORE mode) for 100% offline batch export
  function buildZipBlob(entries) {
    const encoder = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const entry of entries) {
      const nameBytes = encoder.encode(entry.name);
      const crc = crc32(entry.data);
      const size = entry.data.length;

      const localHeader = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(localHeader.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(8, 0, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, size, true);
      lv.setUint32(22, size, true);
      lv.setUint16(26, nameBytes.length, true);
      localHeader.set(nameBytes, 30);

      localParts.push(localHeader, entry.data);

      const centralHeader = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(centralHeader.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, size, true);
      cv.setUint32(24, size, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint32(42, offset, true);
      centralHeader.set(nameBytes, 46);

      centralParts.push(centralHeader);
      offset += localHeader.length + size;
    }

    const centralSize = centralParts.reduce((acc, p) => acc + p.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);

    return new Blob([...localParts, ...centralParts, eocd], { type: 'application/zip' });
  }

  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[i] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  // Interactive Onboarding Tour
  const TOUR_KEY = 'kimalux_tour_done_v1';
  const tourBtn = document.getElementById('tourBtn');
  const tourOverlay = document.getElementById('tourOverlay');
  const tourSpotlight = document.getElementById('tourSpotlight');
  const tourPopover = document.getElementById('tourPopover');
  const tourStepBadge = document.getElementById('tourStepBadge');
  const tourTitle = document.getElementById('tourTitle');
  const tourDesc = document.getElementById('tourDesc');
  const tourProgressBar = document.getElementById('tourProgressBar');
  const tourCloseBtn = document.getElementById('tourCloseBtn');
  const tourSkipBtn = document.getElementById('tourSkipBtn');
  const tourPrevBtn = document.getElementById('tourPrevBtn');
  const tourNextBtn = document.getElementById('tourNextBtn');

  const TOUR_STEPS = [
    {
      target: () => (batchItems.length ? document.getElementById('changeImageBtn') : sampleBtn),
      title: '1. Carga o prueba una imagen',
      desc: 'Usa "Probar con imagen de ejemplo" o arrastra tus fotos. Todo se procesa 100% en tu navegador sin subir nada a servidores.',
    },
    {
      target: () => canvasWrapper,
      title: '2. Vista previa y Zoom',
      desc: 'Haz zoom con la rueda del mouse y arrastra la imagen para inspeccionar detalles. Haz doble clic para restablecer el zoom.',
      ensureSample: true,
    },
    {
      target: () => document.querySelector('.stage-toolbar-actions'),
      title: '3. Comparar y Aclarar zona',
      desc: 'Usa "Comparar" para ver el antes y después, o "Aclarar zona" para suavizar áreas específicas con el pincel.',
      ensureSample: true,
    },
    {
      target: () => watermarkText.closest('.control-section'),
      title: '4. Texto y variables dinámicas',
      desc: 'Escribe tu texto o usa los accesos rápidos. Puedes insertar {FECHA} y {HORA} automáticamente.',
      ensureSample: true,
    },
    {
      target: () => fontSize.closest('.control-section'),
      title: '5. Estilo y Color',
      desc: 'Elige la tipografía, el color, el tamaño y la opacidad de tu marca de agua.',
      ensureSample: true,
    },
    {
      target: () => rotation.closest('.control-section'),
      title: '6. Geometría',
      desc: 'Controla la rotación, el espaciado, las ondas de seguridad o la posición rápida en modo marca única.',
      ensureSample: true,
    },
    {
      target: () => grayscale.closest('.control-section'),
      title: '7. Blanco y negro regulable',
      desc: 'Convierte la imagen base a blanco y negro de 0% a 100% sin afectar el color de tu marca de agua.',
      ensureSample: true,
    },
    {
      target: () => antiRemoval.closest('.control-section'),
      title: '8. Seguridad y retoque',
      desc: 'Activa la protección anti-borrado y ajusta el tamaño y nivel del pincel de aclarado.',
      ensureSample: true,
    },
    {
      target: () => document.getElementById('presetNameInput').closest('.control-section'),
      title: '9. Guarda tus Presets',
      desc: 'Guarda tus configuraciones favoritas en el navegador para reutilizarlas con un solo clic.',
      ensureSample: true,
    },
    {
      target: () => document.getElementById('downloadBtn'),
      title: '10. Exporta sin metadatos EXIF',
      desc: 'Elige PNG, JPEG o WebP y descarga tu imagen protegida. Los metadatos EXIF y GPS se eliminan automáticamente.',
      ensureSample: true,
    },
  ];

  let tourIndex = 0;

  function positionTourStep() {
    if (tourOverlay.classList.contains('hidden')) return;
    const step = TOUR_STEPS[tourIndex];
    const el = step.target();
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const pad = 6;
    const top = Math.max(4, rect.top - pad);
    const left = Math.max(4, rect.left - pad);
    const width = Math.min(window.innerWidth - 8, rect.width + pad * 2);
    const height = Math.min(window.innerHeight - 8, rect.height + pad * 2);

    tourSpotlight.style.top = `${top}px`;
    tourSpotlight.style.left = `${left}px`;
    tourSpotlight.style.width = `${width}px`;
    tourSpotlight.style.height = `${height}px`;

    const popRect = tourPopover.getBoundingClientRect();
    const gap = 12;
    let popTop = top + height + gap;
    let popLeft = left;

    if (popTop + popRect.height > window.innerHeight - 12) {
      popTop = top - popRect.height - gap;
    }
    if (popTop < 12) {
      popTop = Math.max(12, Math.min(window.innerHeight - popRect.height - 12, top + 12));
    }
    if (popLeft + popRect.width > window.innerWidth - 12) {
      popLeft = window.innerWidth - popRect.width - 12;
    }
    popLeft = Math.max(12, popLeft);

    tourPopover.style.top = `${popTop}px`;
    tourPopover.style.left = `${popLeft}px`;
  }

  function renderTourStep() {
    const step = TOUR_STEPS[tourIndex];
    if (step.ensureSample && batchItems.length === 0) {
      sampleBtn.click();
    }

    const el = step.target();
    if (el && el.scrollIntoView) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    }

    tourStepBadge.textContent = `Paso ${tourIndex + 1} de ${TOUR_STEPS.length}`;
    tourTitle.textContent = step.title;
    tourDesc.textContent = step.desc;
    tourProgressBar.style.width = `${((tourIndex + 1) / TOUR_STEPS.length) * 100}%`;
    tourPrevBtn.disabled = tourIndex === 0;
    tourNextBtn.textContent = tourIndex === TOUR_STEPS.length - 1 ? 'Finalizar' : 'Siguiente';

    requestAnimationFrame(() => {
      positionTourStep();
      setTimeout(positionTourStep, 260);
    });
  }

  function startTour() {
    tourIndex = 0;
    tourOverlay.classList.remove('hidden');
    renderTourStep();
  }

  function endTour() {
    tourOverlay.classList.add('hidden');
    try {
      localStorage.setItem(TOUR_KEY, '1');
    } catch (_) {}
  }

  tourBtn.addEventListener('click', startTour);
  tourCloseBtn.addEventListener('click', endTour);
  tourSkipBtn.addEventListener('click', endTour);
  tourPrevBtn.addEventListener('click', () => {
    if (tourIndex > 0) {
      tourIndex -= 1;
      renderTourStep();
    }
  });
  tourNextBtn.addEventListener('click', () => {
    if (tourIndex < TOUR_STEPS.length - 1) {
      tourIndex += 1;
      renderTourStep();
    } else {
      endTour();
    }
  });

  window.addEventListener('resize', positionTourStep);
  window.addEventListener('keydown', (e) => {
    if (tourOverlay.classList.contains('hidden')) return;
    if (e.key === 'Escape') endTour();
    if (e.key === 'ArrowRight') tourNextBtn.click();
    if (e.key === 'ArrowLeft' && tourIndex > 0) tourPrevBtn.click();
  });

  try {
    if (!localStorage.getItem(TOUR_KEY)) {
      setTimeout(startTour, 450);
    }
  } catch (_) {}
})();
