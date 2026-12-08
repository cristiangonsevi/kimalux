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
  let sourceFileName = 'documento-protegido';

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
        render();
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
      render();
    };
    img.src = offscreen.toDataURL('image/png');
  });

  function showPreview() {
    dropzone.classList.add('hidden');
    previewContainer.classList.remove('hidden');
    downloadBtn.disabled = false;
    imageMeta.textContent = `${sourceImage.naturalWidth} × ${sourceImage.naturalHeight} px`;
  }

  // Rendering
  function render() {
    if (!sourceImage) return;

    const w = sourceImage.naturalWidth;
    const h = sourceImage.naturalHeight;
    canvas.width = w;
    canvas.height = h;

    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(sourceImage, 0, 0, w, h);

    const text = state.text.trim();
    if (!text) return;

    ctx.save();
    ctx.globalAlpha = state.opacity;
    ctx.fillStyle = state.color;
    ctx.font = `600 ${state.fontSize}px ${state.fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const rad = (state.rotation * Math.PI) / 180;

    if (state.mode === 'tile') {
      const unitText = `${text} ❖ `;
      const unitWidth = Math.max(ctx.measureText(unitText).width, 40);
      const stepY = Math.max(state.fontSize * 1.25 + state.spacing * 0.45, 32);
      const diag = Math.hypot(w, h);
      const amp = state.waveAmplitude;
      const freq = 0.011;

      ctx.translate(w / 2, h / 2);
      ctx.rotate(rad);

      // Subtle outline so watermark stays legible on both dark and light areas
      ctx.lineWidth = Math.max(1, state.fontSize * 0.05);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';

      const repeatCount = Math.ceil((diag * 2.4) / unitWidth) + 2;
      const fullLine = unitText.repeat(repeatCount);

      for (let y = -diag, rowIdx = 0; y <= diag; y += stepY, rowIdx++) {
        const startX = -diag - (rowIdx % 2 === 0 ? 0 : unitWidth * 0.5);
        const phase = state.antiRemoval ? (rowIdx * 1.37) % (Math.PI * 2) : 0;
        const rowFreq = state.antiRemoval ? freq * (1 + ((rowIdx % 3) - 1) * 0.08) : freq;

        if (amp > 0) {
          drawWavyStream(ctx, fullLine, startX, y, amp, rowFreq, phase, rowIdx);
        } else {
          ctx.textAlign = 'left';
          ctx.strokeText(fullLine, startX, y);
          ctx.fillText(fullLine, startX, y);
        }
      }
    } else {
      const margin = Math.max(state.fontSize, 40);
      const posMap = {
        tl: [margin + 80, margin],
        tc: [w / 2, margin],
        tr: [w - margin - 80, margin],
        ml: [margin + 80, h / 2],
        mc: [w / 2, h / 2],
        mr: [w - margin - 80, h / 2],
        bl: [margin + 80, h - margin],
        bc: [w / 2, h - margin],
        br: [w - margin - 80, h - margin],
      };
      const [px, py] = posMap[state.position] || posMap.mc;
      ctx.translate(px, py);
      ctx.rotate(rad);
      ctx.fillText(text, 0, 0);
    }

    ctx.restore();
  }

  function drawWavyStream(context, streamText, startX, baseY, amp, freq, phase, rowIdx) {
    let cursorX = startX;
    const baseAlpha = context.globalAlpha;

    for (let i = 0; i < streamText.length; i++) {
      const ch = streamText[i];
      const chWidth = context.measureText(ch).width;
      const charX = cursorX + chWidth / 2;
      const jitterY = state.antiRemoval ? Math.sin(i * 12.9898 + rowIdx * 78.233) * 1.5 : 0;
      const charY = baseY + Math.sin(charX * freq + phase) * amp + jitterY;
      const slope = Math.cos(charX * freq + phase) * amp * freq;
      const angle = Math.atan(slope);

      context.save();
      context.translate(charX, charY);
      context.rotate(angle);

      if (state.antiRemoval) {
        // Subtle per-character opacity variation
        const alphaJitter = 0.88 + (Math.abs(Math.sin(i * 4.17 + rowIdx)) * 0.24);
        context.globalAlpha = Math.min(1, baseAlpha * alphaJitter);

        // Dual-blend pass: difference layer resists color-keying & thresholding
        context.save();
        context.globalCompositeOperation = 'difference';
        context.globalAlpha = Math.min(0.28, baseAlpha * 0.45);
        context.fillText(ch, 0.8, 0.8);
        context.restore();
      }

      context.strokeText(ch, 0, 0);
      context.fillText(ch, 0, 0);
      context.restore();

      cursorX += chWidth;
    }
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
      render();
    });
  });

  watermarkText.addEventListener('input', (e) => {
    state.text = e.target.value;
    render();
  });

  presetChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      state.text = chip.dataset.text;
      watermarkText.value = state.text;
      render();
    });
  });

  fontFamily.addEventListener('change', (e) => {
    state.fontFamily = e.target.value;
    render();
  });

  textColor.addEventListener('input', (e) => {
    state.color = e.target.value;
    render();
  });

  swatches.forEach((sw) => {
    sw.addEventListener('click', () => {
      state.color = sw.dataset.color;
      textColor.value = state.color;
      render();
    });
  });

  fontSize.addEventListener('input', (e) => {
    state.fontSize = Number(e.target.value);
    fontSizeVal.textContent = `${state.fontSize} px`;
    render();
  });

  opacity.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    state.opacity = val / 100;
    opacityVal.textContent = `${val}%`;
    render();
  });

  rotation.addEventListener('input', (e) => {
    state.rotation = Number(e.target.value);
    rotationVal.textContent = `${state.rotation}°`;
    render();
  });

  spacing.addEventListener('input', (e) => {
    state.spacing = Number(e.target.value);
    spacingVal.textContent = `${state.spacing} px`;
    render();
  });

  waveAmplitude.addEventListener('input', (e) => {
    state.waveAmplitude = Number(e.target.value);
    waveVal.textContent = `${state.waveAmplitude} px`;
    render();
  });

  antiRemoval.addEventListener('change', (e) => {
    state.antiRemoval = e.target.checked;
    render();
  });

  posBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      posBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.position = btn.dataset.pos;
      render();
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
    render();
  });

  // Download
  downloadBtn.addEventListener('click', () => {
    if (!sourceImage) return;
    const mime = exportFormat.value;
    const ext = mime.split('/')[1];
    const dataUrl = canvas.toDataURL(mime, 0.92);
    const link = document.createElement('a');
    link.download = `${sourceFileName}-safelayer.${ext}`;
    link.href = dataUrl;
    link.click();
  });
})();
