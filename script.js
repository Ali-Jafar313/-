(function () {
  const canvas = document.getElementById('studioCanvas');
  const ctx = canvas.getContext('2d');

  const textInput = document.getElementById('textInput');
  const fontSelect = document.getElementById('fontSelect');
  const fontSizeInput = document.getElementById('fontSize');
  const inkColorInput = document.getElementById('inkColor');
  const glowStrengthInput = document.getElementById('glowStrength');
  const glowColorInput = document.getElementById('glowColor');
  const bgModeSelect = document.getElementById('bgMode');

  const blankCanvasBtn = document.getElementById('blankCanvasBtn');
  const toggleEditBtn = document.getElementById('toggleEditBtn');
  const undoBtn = document.getElementById('undoBtn');
  const redoBtn = document.getElementById('redoBtn');
  const exportBtn = document.getElementById('exportBtn');

  const charStrip = document.getElementById('charStrip');
  const selectedBadge = document.getElementById('selectedBadge');
  const emptyCharNote = document.getElementById('emptyCharNote');
  const charEditor = document.getElementById('charEditor');
  const activeCharPreview = document.getElementById('activeCharPreview');
  const variantsList = document.getElementById('variantsList');

  const dxRange = document.getElementById('dxRange');
  const dyRange = document.getElementById('dyRange');
  const rotRange = document.getElementById('rotRange');
  const charColorInput = document.getElementById('charColorInput');
  const resetOneBtn = document.getElementById('resetOneBtn');

  const densityPad = document.getElementById('densityPad');
  const densityKnob = document.getElementById('densityKnob');
  const diacriticDensityLabel = document.getElementById('diacriticDensityLabel');

  const DIACRITICS_POOL = ['َ', 'ُ', 'ِ', 'ّ', 'ْ', 'ً', 'ٌ', 'ٍ', 'ٰ'];

  const VARIANTS_MAP = {
    'ا': ['ا', 'أ', 'إ', 'آ', 'اـ'],
    'ب': ['ب', 'بـ', 'ـبـ', 'ـب'],
    'ت': ['ت', 'تـ', 'ـتـ', 'ـت'],
    'ث': ['ث', 'ثـ', 'ـثـ', 'ـث'],
    'ج': ['ج', 'جـ', 'ـجـ', 'ـج'],
    'ح': ['ح', 'حـ', 'ـحـ', 'ـح'],
    'خ': ['خ', 'خـ', 'ـخـ', 'ـخ'],
    'د': ['د', 'ـد'],
    'ذ': ['ذ', 'ـذ'],
    'ر': ['ر', 'ـر'],
    'ز': ['ز', 'ـز'],
    'س': ['س', 'سـ', 'ـسـ', 'ـس'],
    'ش': ['ش', 'شـ', 'ـشـ', 'ـش'],
    'ص': ['ص', 'صـ', 'ـصـ', 'ـص'],
    'ض': ['ض', 'ضـ', 'ـضـ', 'ـض'],
    'ط': ['ط', 'طـ', 'ـطـ', 'ـط'],
    'ظ': ['ظ', 'ظـ', 'ـظـ', 'ـظ'],
    'ع': ['ع', 'عـ', 'ـعـ', 'ـع'],
    'غ': ['غ', 'غـ', 'ـغـ', 'ـغ'],
    'ف': ['ف', 'فـ', 'ـفـ', 'ـف'],
    'ق': ['ق', 'قـ', 'ـقـ', 'ـق'],
    'ك': ['ك', 'كـ', 'ـكـ', 'ـك'],
    'ل': ['ل', 'لـ', 'ـلـ', 'ـل', 'لا'],
    'م': ['م', 'مـ', 'ـمـ', 'ـم'],
    'ن': ['ن', 'نـ', 'ـنـ', 'ـن'],
    'ه': ['ه', 'هـ', 'ـهـ', 'ـه', 'ة'],
    'و': ['و', 'ـو', 'ؤ'],
    'ي': ['ي', 'يـ', 'ـيـ', 'ـي', 'ى', 'ئ']
  };

  let editingEnabled = true;
  let selectedIndex = null;
  let charStates = {};

  let densityX = 0.45;
  let densityY = 0.5;

  let panX = 0;
  let panY = 0;
  let isDraggingCanvas = false;
  let dragStartX = 0;
  let dragStartY = 0;

  let history = [];
  let redoStack = [];
  let rafId = null;

  function scheduleRender(exportTransparent = false) {
    if (exportTransparent) {
      renderCanvas(true);
      return;
    }
    if (rafId !== null) return;
    rafId = requestAnimationFrame(() => {
      rafId = null;
      renderCanvas(false);
    });
  }

  function defaultState(ch) {
    return { ch, shape: ch, dx: 0, dy: 0, rot: 0, color: '' };
  }

  function getState(idx, ch) {
    if (!charStates[idx] || charStates[idx].ch !== ch) {
      charStates[idx] = defaultState(ch);
    }
    return charStates[idx];
  }

  function snapshot() {
    history.push(JSON.stringify({
      text: textInput.value,
      charStates,
      panX,
      panY,
      densityX,
      densityY
    }));
    if (history.length > 50) history.shift();
    redoStack = [];
  }

  function restoreSnapshot(raw) {
    const data = JSON.parse(raw);
    textInput.value = data.text;
    charStates = data.charStates || {};
    panX = data.panX || 0;
    panY = data.panY || 0;
    densityX = data.densityX ?? 0.45;
    densityY = data.densityY ?? 0.5;
    updateKnobPosition();
    renderStrip();
    syncEditor();
    scheduleRender();
  }

  function updateKnobPosition() {
    densityKnob.style.left = `${densityX * 100}%`;
    densityKnob.style.top = `${densityY * 100}%`;
    diacriticDensityLabel.textContent = `${Math.round(densityX * 100)}%`;
  }

  function setDensityFromPointer(clientX, clientY) {
    const rect = densityPad.getBoundingClientRect();
    densityX = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    densityY = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
    updateKnobPosition();
    scheduleRender();
  }

  let padDragging = false;
  densityPad.addEventListener('pointerdown', (e) => {
    padDragging = true;
    densityPad.setPointerCapture(e.pointerId);
    setDensityFromPointer(e.clientX, e.clientY);
  });
  densityPad.addEventListener('pointermove', (e) => {
    if (!padDragging) return;
    setDensityFromPointer(e.clientX, e.clientY);
  });
  densityPad.addEventListener('pointerup', () => {
    if (!padDragging) return;
    padDragging = false;
    snapshot();
  });

  function applyDiacriticDensity(chars) {
    if (densityX <= 0.04) {
      return chars.map((ch, idx) => getState(idx, ch).shape).join('');
    }
    const activeCount = Math.max(1, Math.round(densityX * DIACRITICS_POOL.length));
    const step = Math.max(1, Math.floor(1 / Math.max(0.15, densityX)));

    return chars.map((ch, idx) => {
      const st = getState(idx, ch);
      const base = st.shape;
      if (!base.trim() || idx % step !== 0) return base;
      const mark = DIACRITICS_POOL[(idx + Math.round(densityY * 6)) % activeCount];
      return base + mark;
    }).join('');
  }

  function renderStrip() {
    const chars = Array.from(textInput.value);
    const frag = document.createDocumentFragment();

    chars.forEach((ch, idx) => {
      const st = getState(idx, ch);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'char-btn';
      if (idx === selectedIndex) btn.classList.add('active');
      btn.style.fontFamily = fontSelect.value;
      btn.textContent = ch === ' ' ? '␣' : st.shape;

      btn.addEventListener('click', () => {
        if (!editingEnabled) return;
        selectedIndex = idx;
        renderStrip();
        syncEditor();
        scheduleRender();
      });

      frag.appendChild(btn);
    });

    charStrip.innerHTML = '';
    charStrip.appendChild(frag);
  }

  function syncEditor() {
    const chars = Array.from(textInput.value);
    if (!editingEnabled || selectedIndex === null || selectedIndex >= chars.length) {
      emptyCharNote.classList.remove('hidden');
      charEditor.classList.add('hidden');
      selectedBadge.textContent = editingEnabled ? 'لا يوجد حرف محدد' : 'التعديل متوقف';
      return;
    }

    const baseChar = chars[selectedIndex];
    const st = getState(selectedIndex, baseChar);

    emptyCharNote.classList.add('hidden');
    charEditor.classList.remove('hidden');
    selectedBadge.textContent = `حرف #${selectedIndex + 1}: "${baseChar === ' ' ? 'مسافة' : baseChar}"`;

    activeCharPreview.style.fontFamily = fontSelect.value;
    activeCharPreview.textContent = st.shape;

    dxRange.value = st.dx;
    dyRange.value = st.dy;
    rotRange.value = st.rot;
    charColorInput.value = st.color || inkColorInput.value;

    document.getElementById('dxVal').textContent = st.dx;
    document.getElementById('dyVal').textContent = st.dy;
    document.getElementById('rotVal').textContent = st.rot;

    const list = VARIANTS_MAP[baseChar] || [baseChar, baseChar + 'ـ', 'ـ' + baseChar];
    const frag = document.createDocumentFragment();
    list.forEach(variant => {
      const vBtn = document.createElement('button');
      vBtn.type = 'button';
      vBtn.className = 'variant-btn';
      if (st.shape === variant) vBtn.classList.add('active');
      vBtn.style.fontFamily = fontSelect.value;
      vBtn.textContent = variant;
      vBtn.addEventListener('click', () => {
        snapshot();
        st.shape = variant;
        renderStrip();
        syncEditor();
        scheduleRender();
      });
      frag.appendChild(vBtn);
    });

    variantsList.innerHTML = '';
    variantsList.appendChild(frag);
  }

  function renderCanvas(exportTransparent = false) {
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (!exportTransparent && bgModeSelect.value !== 'transparent') {
      ctx.fillStyle = bgModeSelect.value;
      ctx.fillRect(0, 0, w, h);
    }

    const chars = Array.from(textInput.value);
    if (!chars.length) return;

    const composedText = applyDiacriticDensity(chars);
    if (!composedText.trim()) return;

    const size = parseInt(fontSizeInput.value, 10);
    const glow = parseInt(glowStrengthInput.value, 10);
    const glowColor = glowColorInput.value;
    const defaultInk = inkColorInput.value;
    const fontFamily = fontSelect.value;

    document.getElementById('fontSizeVal').textContent = size;
    document.getElementById('glowStrengthVal').textContent = glow;
    textInput.style.fontFamily = fontFamily;

    let extraDx = 0;
    let extraDy = 0;
    let extraRot = 0;
    let customInk = '';

    if (selectedIndex !== null && selectedIndex < chars.length) {
      const st = getState(selectedIndex, chars[selectedIndex]);
      extraDx = st.dx;
      extraDy = st.dy;
      extraRot = st.rot;
      customInk = st.color;
    }

    const verticalSpread = (densityY - 0.5) * 24;
    const isNastaliq = fontFamily.includes('Nastaliq');
    const baseY = h / 2 + (isNastaliq ? -size * 0.12 : size * 0.25) + verticalSpread;

    ctx.save();
    ctx.direction = 'rtl';
    ctx.translate(w / 2 + panX + extraDx, baseY + panY + extraDy);
    ctx.rotate((extraRot * Math.PI) / 180);
    ctx.font = `${size}px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';

    if (glow > 0) {
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = isNastaliq ? Math.min(glow, 24) : glow;
    } else {
      ctx.shadowBlur = 0;
    }

    ctx.fillStyle = customInk || defaultInk;
    ctx.fillText(composedText, 0, 0);
    ctx.restore();
  }

  fontSelect.addEventListener('change', () => {
    renderStrip();
    syncEditor();
    scheduleRender();
    if (document.fonts && document.fonts.load) {
      document.fonts.load(`80px ${fontSelect.value}`).then(() => {
        renderStrip();
        syncEditor();
        scheduleRender();
      });
    }
  });

  canvas.style.cursor = 'grab';
  canvas.addEventListener('mousedown', (e) => {
    if (!editingEnabled) return;
    isDraggingCanvas = true;
    dragStartX = e.clientX - panX;
    dragStartY = e.clientY - panY;
    canvas.style.cursor = 'grabbing';
  });

  window.addEventListener('mousemove', (e) => {
    if (!isDraggingCanvas) return;
    panX = e.clientX - dragStartX;
    panY = e.clientY - dragStartY;
    scheduleRender();
  });

  window.addEventListener('mouseup', () => {
    if (!isDraggingCanvas) return;
    isDraggingCanvas = false;
    canvas.style.cursor = editingEnabled ? 'grab' : 'default';
    snapshot();
  });

  blankCanvasBtn.addEventListener('click', () => {
    snapshot();
    textInput.value = '';
    charStates = {};
    selectedIndex = null;
    panX = 0;
    panY = 0;
    renderStrip();
    syncEditor();
    scheduleRender();
    textInput.focus();
  });

  toggleEditBtn.addEventListener('click', () => {
    editingEnabled = !editingEnabled;
    if (editingEnabled) {
      toggleEditBtn.textContent = '✓ التعديل مُمكّن';
      toggleEditBtn.classList.remove('locked-toggle');
      toggleEditBtn.classList.add('active-toggle');
      canvas.style.cursor = 'grab';
    } else {
      toggleEditBtn.textContent = '🔒 تمكين التعديل';
      toggleEditBtn.classList.remove('active-toggle');
      toggleEditBtn.classList.add('locked-toggle');
      selectedIndex = null;
      canvas.style.cursor = 'default';
    }
    renderStrip();
    syncEditor();
    scheduleRender();
  });

  [
    [dxRange, 'dx', 'dxVal'],
    [dyRange, 'dy', 'dyVal'],
    [rotRange, 'rot', 'rotVal']
  ].forEach(([el, prop, lblId]) => {
    el.addEventListener('input', () => {
      if (!editingEnabled || selectedIndex === null) return;
      const chars = Array.from(textInput.value);
      const st = getState(selectedIndex, chars[selectedIndex]);
      st[prop] = Number(el.value);
      document.getElementById(lblId).textContent = el.value;
      scheduleRender();
    });
    el.addEventListener('change', snapshot);
  });

  charColorInput.addEventListener('input', () => {
    if (!editingEnabled || selectedIndex === null) return;
    const chars = Array.from(textInput.value);
    const st = getState(selectedIndex, chars[selectedIndex]);
    st.color = charColorInput.value;
    scheduleRender();
  });
  charColorInput.addEventListener('change', snapshot);

  resetOneBtn.addEventListener('click', () => {
    if (selectedIndex === null) return;
    const chars = Array.from(textInput.value);
    snapshot();
    charStates[selectedIndex] = defaultState(chars[selectedIndex]);
    renderStrip();
    syncEditor();
    scheduleRender();
  });

  undoBtn.addEventListener('click', () => {
    if (!history.length) return;
    redoStack.push(JSON.stringify({
      text: textInput.value,
      charStates,
      panX,
      panY,
      densityX,
      densityY
    }));
    restoreSnapshot(history.pop());
  });

  redoBtn.addEventListener('click', () => {
    if (!redoStack.length) return;
    history.push(JSON.stringify({
      text: textInput.value,
      charStates,
      panX,
      panY,
      densityX,
      densityY
    }));
    restoreSnapshot(redoStack.pop());
  });

  [textInput, fontSizeInput, inkColorInput, glowStrengthInput, glowColorInput, bgModeSelect].forEach(el => {
    el.addEventListener('input', () => {
      if (el === textInput && selectedIndex !== null && selectedIndex >= Array.from(textInput.value).length) {
        selectedIndex = null;
      }
      renderStrip();
      syncEditor();
      scheduleRender();
    });
  });

  exportBtn.addEventListener('click', () => {
    const isTrans = bgModeSelect.value === 'transparent';
    scheduleRender(isTrans);
    const link = document.createElement('a');
    link.download = 'modern-calligraphy.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
    scheduleRender(false);
  });

  document.fonts.ready.then(() => {
    updateKnobPosition();
    renderStrip();
    syncEditor();
    scheduleRender();
  });
})();
