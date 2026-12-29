/* Portrait banner designer: 36 in x 72 in, PNG / PDF export */
(function () {
  'use strict';
  const App = window.App, E = App.esc;
  App.ui.banner = { sel: 'bt1', dragMode: 'image' };
  const BLEED_IN = 0.5;
  const FONTS = {
    'Playfair Display': (s) => `700 ${s}px "Playfair Display", Georgia, "Times New Roman", serif`,
    'Cormorant Garamond': (s) => `600 ${s}px "Cormorant Garamond", Georgia, "Times New Roman", serif`,
    'Lato': (s) => `400 ${s}px Lato, "Helvetica Neue", Arial, sans-serif`
  };
  const SHAPES = [['arch', 'Arch'], ['rect', 'Rectangle'], ['rounded', 'Rounded rectangle'], ['oval', 'Oval']];
  const DPIS = [[50, '50 dpi (fast draft)'], [75, '75 dpi'], [100, '100 dpi (standard banner)'], [150, '150 dpi (very large file)']];
  let img = null, imgSrc = null, boxes = [], fontsReady = false;

  const B = () => App.state.banner;
  const dims = () => { const b = B(), bl = b.bleed ? BLEED_IN : 0; return { W: b.widthIn + 2 * bl, H: b.heightIn + 2 * bl, bl }; };

  /* ---------- drawing ---------- */
  function metal(ctx, kind, x0, y0, x1, y1) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    const stops = kind === 'silver'
      ? [[0, '#f4f6f8'], [0.35, '#c0c4ca'], [0.55, '#8f949b'], [0.8, '#d9dce1'], [1, '#a5aab1']]
      : [[0, '#f7e28c'], [0.35, '#d4af37'], [0.6, '#9c7a1d'], [0.85, '#e6c65a'], [1, '#b8962e']];
    stops.forEach(([o, c]) => g.addColorStop(o, c));
    return g;
  }
  function framePath(ctx, f) {
    ctx.beginPath();
    if (f.shape === 'oval') ctx.ellipse(f.x + f.w / 2, f.y + f.h / 2, f.w / 2, f.h / 2, 0, 0, Math.PI * 2);
    else if (f.shape === 'rounded') {
      const r = Math.min(1.5, f.w / 4, f.h / 4);
      ctx.moveTo(f.x + r, f.y); ctx.arcTo(f.x + f.w, f.y, f.x + f.w, f.y + f.h, r); ctx.arcTo(f.x + f.w, f.y + f.h, f.x, f.y + f.h, r);
      ctx.arcTo(f.x, f.y + f.h, f.x, f.y, r); ctx.arcTo(f.x, f.y, f.x + f.w, f.y, r); ctx.closePath();
    } else if (f.shape === 'arch') {
      const r = Math.min(f.w / 2, f.h);
      ctx.moveTo(f.x, f.y + f.h); ctx.lineTo(f.x, f.y + r); ctx.arc(f.x + f.w / 2, f.y + r, f.w / 2, Math.PI, 0); ctx.lineTo(f.x + f.w, f.y + f.h); ctx.closePath();
    } else ctx.rect(f.x, f.y, f.w, f.h);
  }
  function photoGeom(f, p) {
    if (!img) return null;
    const s = Math.max(f.w / img.naturalWidth, f.h / img.naturalHeight) * Math.max(1, p.zoom);
    const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
    const maxX = Math.max(0, (dw - f.w) / 2 / f.w), maxY = Math.max(0, (dh - f.h) / 2 / f.h);
    const ox = Math.max(-maxX, Math.min(maxX, p.ox)), oy = Math.max(-maxY, Math.min(maxY, p.oy));
    return { s, dw, dh, ox, oy, maxX, maxY, ppi: 1 / s, cx: f.x + f.w / 2 + ox * f.w, cy: f.y + f.h / 2 + oy * f.h };
  }
  function wrap(ctx, text, maxW) {
    const out = [];
    String(text).split('\n').forEach((para) => {
      const words = para.split(/\s+/).filter(Boolean);
      if (!words.length) { out.push(''); return; }
      let line = words[0];
      for (let i = 1; i < words.length; i++) {
        const t = line + ' ' + words[i];
        if (ctx.measureText(t).width <= maxW) line = t; else { out.push(line); line = words[i]; }
      }
      out.push(line);
    });
    return out;
  }
  function drawText(ctx, t) {
    ctx.font = (FONTS[t.font] || FONTS['Playfair Display'])(t.size);
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    const lines = wrap(ctx, t.text, t.w), lh = t.size * 1.18, h = lines.length * lh;
    let maxLine = 0;
    ctx.fillStyle = t.color === 'silver' ? metal(ctx, 'silver', 0, t.y, 0, t.y + h) : t.color === 'ivory' ? '#f3efe2' : t.color === 'white' ? '#ffffff' : metal(ctx, 'gold', 0, t.y, 0, t.y + h);
    lines.forEach((l, i) => { ctx.fillText(l, t.x, t.y + i * lh); maxLine = Math.max(maxLine, ctx.measureText(l).width); });
    return { id: t.id, x: t.x - maxLine / 2, y: t.y, w: maxLine, h };
  }
  function divider(ctx, cx, y, w) {
    ctx.save();
    ctx.strokeStyle = metal(ctx, 'gold', cx - w / 2, y, cx + w / 2, y); ctx.lineWidth = 0.07;
    ctx.beginPath(); ctx.moveTo(cx - w / 2, y); ctx.lineTo(cx - 1, y); ctx.moveTo(cx + 1, y); ctx.lineTo(cx + w / 2, y); ctx.stroke();
    ctx.fillStyle = metal(ctx, 'gold', cx - 0.6, y - 0.6, cx + 0.6, y + 0.6);
    ctx.beginPath(); ctx.moveTo(cx, y - 0.6); ctx.lineTo(cx + 0.6, y); ctx.lineTo(cx, y + 0.6); ctx.lineTo(cx - 0.6, y); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  /** Draw the whole banner. 1 drawing unit = 1 inch. */
  function drawBanner(ctx, ppi, guides) {
    const b = B(), { W, H, bl } = dims();
    ctx.save();
    ctx.setTransform(ppi, 0, 0, ppi, 0, 0);
    ctx.fillStyle = '#080808'; ctx.fillRect(0, 0, W, H);
    const bg = ctx.createRadialGradient(W / 2, H * 0.35, 2, W / 2, H * 0.35, H * 0.75);
    bg.addColorStop(0, '#222222'); bg.addColorStop(1, '#080808');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.translate(bl, bl);
    const w = b.widthIn, h = b.heightIn;
    // double metallic border
    ctx.lineJoin = 'miter';
    ctx.strokeStyle = metal(ctx, 'gold', 0, 0, w, h); ctx.lineWidth = 0.16; ctx.strokeRect(1.2, 1.2, w - 2.4, h - 2.4);
    ctx.strokeStyle = metal(ctx, 'silver', w, 0, 0, h); ctx.lineWidth = 0.05; ctx.strokeRect(1.6, 1.6, w - 3.2, h - 3.2);
    [[1.2, 1.2], [w - 1.2, 1.2], [1.2, h - 1.2], [w - 1.2, h - 1.2]].forEach(([cx, cy]) => {
      ctx.fillStyle = metal(ctx, 'gold', cx - 0.8, cy - 0.8, cx + 0.8, cy + 0.8);
      ctx.beginPath(); ctx.moveTo(cx, cy - 0.8); ctx.lineTo(cx + 0.8, cy); ctx.lineTo(cx, cy + 0.8); ctx.lineTo(cx - 0.8, cy); ctx.closePath(); ctx.fill();
    });
    // photo
    const f = b.frame;
    ctx.save();
    framePath(ctx, f); ctx.fillStyle = '#141414'; ctx.fill();
    ctx.clip();
    const g = photoGeom(f, b.photo);
    if (g) { ctx.drawImage(img, g.cx - g.dw / 2, g.cy - g.dh / 2, g.dw, g.dh); }
    else {
      ctx.fillStyle = '#b8bcc2'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = FONTS.Lato(1.1);
      ctx.fillText('Upload a photograph', f.x + f.w / 2, f.y + f.h / 2);
    }
    ctx.restore();
    framePath(ctx, f); ctx.strokeStyle = metal(ctx, 'gold', f.x, f.y, f.x + f.w, f.y + f.h); ctx.lineWidth = 0.28; ctx.stroke();
    ctx.save(); framePath(ctx, f); ctx.strokeStyle = metal(ctx, 'silver', f.x + f.w, f.y, f.x, f.y + f.h); ctx.lineWidth = 0.07;
    ctx.translate(0, 0); ctx.stroke(); ctx.restore();
    divider(ctx, w / 2, Math.max(2.5, f.y - 1.2), 14);
    divider(ctx, w / 2, Math.min(h - 2.5, f.y + f.h + 1.8), 14);
    if (b.badge !== false) {
      const r = 3.1, cx = Math.min(w - 4.5, f.x + f.w - 1.2), cy = f.y + f.h - 0.4;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = '#0b0b0b'; ctx.fill();
      ctx.lineWidth = 0.18; ctx.strokeStyle = metal(ctx, 'gold', cx - r, cy - r, cx + r, cy + r); ctx.stroke();
      ctx.font = FONTS['Playfair Display'](3.4); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = metal(ctx, 'gold', cx, cy - r, cx, cy + r);
      ctx.fillText('70', cx, cy + 0.15);
    }
    boxes = b.texts.map((t) => drawText(ctx, t));
    if (guides) {
      ctx.save(); ctx.setLineDash([0.5, 0.4]); ctx.lineWidth = 0.08;
      ctx.strokeStyle = 'rgba(80,200,255,.9)'; ctx.strokeRect(1.5, 1.5, w - 3, h - 3);
      if (bl) { ctx.strokeStyle = 'rgba(255,80,80,.9)'; ctx.strokeRect(0, 0, w, h); }
      const sel = App.ui.banner.sel;
      ctx.strokeStyle = 'rgba(255,255,255,.85)';
      if (sel === 'photo') ctx.strokeRect(f.x - 0.3, f.y - 0.3, f.w + 0.6, f.h + 0.6);
      else { const bx = boxes.find((q) => q.id === sel); if (bx) ctx.strokeRect(bx.x - 0.4, bx.y - 0.3, bx.w + 0.8, bx.h + 0.6); }
      ctx.restore();
    }
    ctx.restore();
  }

  /* ---------- preview ---------- */
  function preview() {
    const cv = document.getElementById('bannerCanvas');
    if (!cv) return;
    const { W, H } = dims();
    const ppi = 14 * Math.min(2, window.devicePixelRatio || 1);
    const pw = Math.round(W * ppi), ph = Math.round(H * ppi);
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    drawBanner(cv.getContext('2d'), ppi, B().guides);
    const info = document.getElementById('photoInfo');
    if (info) info.innerHTML = photoInfoHTML();
  }
  function photoInfoHTML() {
    const g = img && photoGeom(B().frame, B().photo);
    if (!g) return '<span class="muted">No photo uploaded yet.</span>';
    const ppi = Math.round(g.ppi);
    const kind = ppi >= 150 ? 'good' : ppi >= 100 ? 'warn-ok' : 'bad';
    return `Photo ${img.naturalWidth}\u00d7${img.naturalHeight}px. At this size and crop it prints at about <b>${ppi} ppi</b> ` + (kind === 'good' ? App.badge('Excellent', 'good') : kind === 'warn-ok' ? App.badge('Good for a banner viewed from a distance', 'warn') : App.badge('Low resolution: may look soft. Use a larger original or zoom out.', 'bad'));
  }
  const ensureFonts = () => {
    if (fontsReady) return Promise.resolve();
    const load = (f) => (document.fonts && document.fonts.load ? document.fonts.load(f).catch(() => null) : Promise.resolve());
    return Promise.race([
      Promise.all([load('700 40px "Playfair Display"'), load('600 40px "Cormorant Garamond"'), load('400 40px Lato')]),
      new Promise((r) => setTimeout(r, 2500))
    ]).then(() => { fontsReady = true; });
  };
  function ensureImage() {
    const src = App.bannerPhotoData;
    if (!src) { img = null; imgSrc = null; return Promise.resolve(); }
    if (img && imgSrc === src) return Promise.resolve();
    return new Promise((res) => {
      const im = new Image();
      im.onload = () => { img = im; imgSrc = src; res(); };
      im.onerror = () => { img = null; imgSrc = null; App.toast('The saved photo could not be read.', 'error'); res(); };
      im.src = src;
    });
  }

  /* ---------- panel ---------- */
  const sel = () => App.ui.banner.sel;
  const selText = () => B().texts.find((t) => t.id === sel());
  const slider = (path, label, min, max, step, val, unit) => `<label class="slider"><span>${label}</span><input type="range" data-b="${path}" min="${min}" max="${max}" step="${step}" value="${val}" aria-label="${label}"><output>${Math.round(val * 100) / 100}${unit || ''}</output></label>`;

  function render() {
    const b = B(), t = selText(), f = b.frame, { W, H } = dims();
    const picker = [`<button class="pill ${sel() === 'photo' ? 'on' : ''}" data-action="bannerSel" data-id="photo">Photo</button>`].concat(b.texts.map((x, i) => `<button class="pill ${sel() === x.id ? 'on' : ''}" data-action="bannerSel" data-id="${x.id}">${E((x.text || 'Text ' + (i + 1)).slice(0, 18))}</button>`)).join('');
    const photoCtl = `<div class="field"><label class="btn gold sm file-btn" for="bannerFile">Upload photograph</label><input type="file" id="bannerFile" accept="image/png,image/jpeg,image/webp" class="sr-only"> ${App.bannerPhotoData ? '<button class="btn sm danger-o" data-action="bannerRemovePhoto">Remove photo</button>' : ''}</div>
      <p class="small" id="photoInfo">${photoInfoHTML()}</p>
      ${slider('photo.zoom', 'Zoom', 1, 4, 0.01, b.photo.zoom, '\u00d7')}
      <div class="field"><label>Dragging on the banner moves</label><select data-b-mode aria-label="Drag mode"><option value="image" ${App.ui.banner.dragMode === 'image' ? 'selected' : ''}>The photo inside the frame</option><option value="frame" ${App.ui.banner.dragMode === 'frame' ? 'selected' : ''}>The frame itself</option></select></div>
      <div class="field"><label>Frame shape</label><select data-b="frame.shape" aria-label="Frame shape">${App.opts(SHAPES, f.shape)}</select></div>
      ${slider('frame.w', 'Frame width (in)', 8, b.widthIn - 6, 0.5, f.w)}${slider('frame.h', 'Frame height (in)', 8, 40, 0.5, f.h)}${slider('frame.x', 'Frame left (in)', 0, b.widthIn - f.w, 0.25, f.x)}${slider('frame.y', 'Frame top (in)', 0, b.heightIn - f.h, 0.25, f.y)}
      <label class="chk"><input type="checkbox" data-b="badge" ${b.badge !== false ? 'checked' : ''}><span>Show the \u201c70\u201d badge</span></label>
      <div class="btn-row"><button class="btn ghost sm" data-action="bannerResetPhoto">Reset photo position</button></div>`;
    const textCtl = t ? `<div class="field"><label>Text</label><textarea data-b="text.text" rows="3" aria-label="Banner text">${E(t.text)}</textarea></div>
      <div class="form-grid"><div class="field"><label>Font</label><select data-b="text.font" aria-label="Font">${App.opts(Object.keys(FONTS), t.font)}</select></div>
      <div class="field"><label>Color</label><select data-b="text.color" aria-label="Color">${App.opts([['gold', 'Metallic gold'], ['silver', 'Metallic silver'], ['ivory', 'Ivory'], ['white', 'White']], t.color)}</select></div></div>
      ${slider('text.size', 'Size (in)', 1, 9, 0.1, t.size)}${slider('text.w', 'Wrap width (in)', 8, b.widthIn - 4, 0.5, t.w)}${slider('text.x', 'Center position (in)', 0, b.widthIn, 0.25, t.x)}${slider('text.y', 'Top position (in)', 0, b.heightIn, 0.25, t.y)}
      <div class="btn-row"><button class="btn sm danger-o" data-action="bannerDelText">Delete this text</button></div>` : '<p class="muted">Select Photo or a text item above.</p>';
    return `${App.sectionHead('Portrait banner designer', `Print size ${b.widthIn} \u00d7 ${b.heightIn} inches (3 \u00d7 6 feet). Drag on the preview to reposition. The photo is never stretched.`,
      `<button class="btn gold" data-action="bannerPNG">Download PNG</button><button class="btn gold" data-action="bannerPDF">Download PDF</button>`)}
    <div class="banner-layout">
      <section class="card banner-stage"><canvas id="bannerCanvas" aria-label="Banner preview, ${W} by ${H} inches" role="img"></canvas>
        <p class="muted small">Blue dashed line: keep important text inside. ${b.bleed ? 'Red dashed line: trim edge.' : ''} Guides do not print.</p></section>
      <div class="banner-ctl">
        <section class="card"><h3>Edit</h3><div class="pills">${picker}<button class="pill add" data-action="bannerAddText">+ Add text</button></div>
          <div class="ctl">${sel() === 'photo' ? photoCtl : textCtl}</div></section>
        <section class="card"><h3>Print settings</h3>
          <div class="field"><label>Export resolution</label><select data-b="dpi" data-n="1" aria-label="Export resolution">${App.opts(DPIS, b.dpi)}</select></div>
          <p class="small muted">Output: <b>${Math.round(W * b.dpi)} \u00d7 ${Math.round(H * b.dpi)} px</b> (${(W * H * b.dpi * b.dpi / 1e6).toFixed(0)} megapixels). Very large sizes may fail on phones and tablets; use 50\u2013100 dpi there.</p>
          <label class="chk"><input type="checkbox" data-b="bleed" ${b.bleed ? 'checked' : ''}><span>Add 0.5 in bleed on every side (${b.widthIn + 1} \u00d7 ${b.heightIn + 1} in)</span></label>
          <label class="chk"><input type="checkbox" data-b="guides" ${b.guides ? 'checked' : ''}><span>Show guides in preview</span></label>
          <p class="muted small">Ask your printer for their required file size, bleed and resolution. Many large-format printers accept 36 \u00d7 72 in at 100 dpi.</p>
          <div class="btn-row"><button class="btn ghost sm" data-action="bannerReset">Reset design</button></div></section>
      </div>
    </div>`;
  }

  /* ---------- controls (live) ---------- */
  function applyControl(el) {
    const b = B(), path = el.dataset.b;
    let v = el.type === 'checkbox' ? el.checked : el.value;
    if (el.type === 'range' || el.dataset.n) v = parseFloat(v);
    if (path.startsWith('text.')) { const t = selText(); if (t) t[path.slice(5)] = v; }
    else App.setPath(b, path, v);
    if (path === 'frame.w' || path === 'frame.h') {
      const f = b.frame; f.x = Math.max(0, Math.min(f.x, b.widthIn - f.w)); f.y = Math.max(0, Math.min(f.y, b.heightIn - f.h));
    }
    const g = img && photoGeom(b.frame, b.photo);
    if (g) { b.photo.ox = g.ox; b.photo.oy = g.oy; }
    const out = el.parentElement.querySelector('output');
    if (out) out.textContent = Math.round(v * 100) / 100 + (path === 'photo.zoom' ? '\u00d7' : '');
    preview();
  }
  let saveT = null;
  const saveSoon = () => { clearTimeout(saveT); saveT = setTimeout(App.save, 300); };
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (!el.dataset || el.dataset.b == null) return;
    if (el.type === 'checkbox' || el.tagName === 'SELECT') return; // handled on change
    applyControl(el); saveSoon();
  });
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.id === 'bannerFile') { uploadPhoto(el.files && el.files[0]); el.value = ''; return; }
    if (el.dataset && el.dataset.bMode !== undefined) { App.ui.banner.dragMode = el.value; return; }
    if (!el.dataset || el.dataset.b == null) return;
    applyControl(el); App.save();
    if (el.type !== 'textarea') App.scheduleRefresh();
  });
  App.actions.bannerSel = (el) => { App.ui.banner.sel = el.dataset.id; App.refresh(); };
  App.actions.bannerAddText = () => {
    const b = B(), id = App.uid('bt');
    b.texts.push({ id, text: 'New text', x: b.widthIn / 2, y: b.heightIn / 2, w: 24, size: 2.5, color: 'silver', font: 'Cormorant Garamond' });
    App.ui.banner.sel = id; App.commitNow();
  };
  App.actions.bannerDelText = () => {
    const t = selText(); if (!t) return;
    if (!App.confirm('Delete this text from the banner?')) return;
    App.removeItem('bannerTexts', t.id); App.ui.banner.sel = 'photo'; App.commitNow();
  };
  App.actions.bannerResetPhoto = () => { B().photo = { zoom: 1, ox: 0, oy: 0 }; App.commitNow(); };
  App.actions.bannerReset = () => {
    if (!App.confirm('Reset the banner layout and text to the original design? Your photo is kept.')) return;
    App.state.banner = App.defaults().banner; App.ui.banner.sel = 'bt1'; App.commitNow();
  };
  App.actions.bannerRemovePhoto = async () => {
    if (!App.confirm('Remove the uploaded photo from this browser?')) return;
    await App.idb.del('bannerPhoto'); App.bannerPhotoData = null; img = null; imgSrc = null; B().photo = { zoom: 1, ox: 0, oy: 0 }; App.commitNow();
  };

  function uploadPhoto(file) {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { App.toast('Please choose a PNG, JPEG or WebP image.', 'error'); return; }
    const fr = new FileReader();
    fr.onload = async () => {
      App.bannerPhotoData = fr.result;
      const ok = await App.idb.set('bannerPhoto', fr.result);
      B().photo = { zoom: 1, ox: 0, oy: 0 }; App.ui.banner.sel = 'photo';
      await ensureImage();
      App.commitNow();
      App.toast(ok ? 'Photo added and saved in this browser.' : 'Photo added, but the browser could not store it. Keep your original file.', ok ? '' : 'error');
    };
    fr.onerror = () => App.toast('Could not read that file.', 'error');
    fr.readAsDataURL(file);
  }

  /* ---------- dragging on the preview ---------- */
  let drag = null;
  const toInches = (cv, ev) => {
    const r = cv.getBoundingClientRect(), { W, H, bl } = dims();
    return { x: ((ev.clientX - r.left) / r.width) * W - bl, y: ((ev.clientY - r.top) / r.height) * H - bl };
  };
  document.addEventListener('pointerdown', (ev) => {
    const cv = ev.target.id === 'bannerCanvas' ? ev.target : null;
    if (!cv || ev.button > 0) return;
    ev.preventDefault();
    const p = toInches(cv, ev), b = B();
    let hit = null;
    for (let i = boxes.length - 1; i >= 0; i--) { const q = boxes[i]; if (p.x >= q.x - 0.6 && p.x <= q.x + q.w + 0.6 && p.y >= q.y - 0.5 && p.y <= q.y + q.h + 0.5) { hit = q.id; break; } }
    if (!hit) { const f = b.frame; if (p.x >= f.x && p.x <= f.x + f.w && p.y >= f.y && p.y <= f.y + f.h) hit = 'photo'; }
    if (!hit) return;
    const prev = App.ui.banner.sel;
    App.ui.banner.sel = hit;
    const t = hit === 'photo' ? null : b.texts.find((x) => x.id === hit);
    drag = { cv, id: ev.pointerId, hit, last: p, t, mode: hit === 'photo' ? App.ui.banner.dragMode : 'text', moved: false, changedSel: prev !== hit };
    try { cv.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
    preview();
  });
  document.addEventListener('pointermove', (ev) => {
    if (!drag || ev.pointerId !== drag.id) return;
    const p = toInches(drag.cv, ev), dx = p.x - drag.last.x, dy = p.y - drag.last.y, b = B(), f = b.frame;
    drag.last = p; drag.moved = true;
    if (drag.mode === 'text' && drag.t) { drag.t.x = Math.max(0, Math.min(b.widthIn, drag.t.x + dx)); drag.t.y = Math.max(0, Math.min(b.heightIn - 1, drag.t.y + dy)); }
    else if (drag.mode === 'frame') { f.x = Math.max(0, Math.min(b.widthIn - f.w, f.x + dx)); f.y = Math.max(0, Math.min(b.heightIn - f.h, f.y + dy)); }
    else if (img) { b.photo.ox += dx / f.w; b.photo.oy += dy / f.h; const g = photoGeom(f, b.photo); b.photo.ox = g.ox; b.photo.oy = g.oy; }
    requestAnimationFrame(preview);
  });
  const endBannerDrag = (ev) => {
    if (!drag || ev.pointerId !== drag.id) return;
    const d = drag; drag = null;
    if (d.moved) App.save();
    if (d.moved || d.changedSel) App.refresh(); // refresh the side panel values
  };
  document.addEventListener('pointerup', endBannerDrag);
  document.addEventListener('pointercancel', endBannerDrag);

  /* ---------- export ---------- */
  const crcTable = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (buf) => { let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  async function pngWithDpi(blob, dpi) {
    const buf = new Uint8Array(await blob.arrayBuffer());
    const ppm = Math.round(dpi / 0.0254), chunk = new Uint8Array(21), dv = new DataView(chunk.buffer);
    dv.setUint32(0, 9); chunk.set([0x70, 0x48, 0x59, 0x73], 4); dv.setUint32(8, ppm); dv.setUint32(12, ppm); chunk[16] = 1;
    dv.setUint32(17, crc32(chunk.subarray(4, 17)));
    const out = new Uint8Array(buf.length + 21);
    out.set(buf.subarray(0, 33), 0); out.set(chunk, 33); out.set(buf.subarray(33), 54);
    return new Blob([out], { type: 'image/png' });
  }
  function buildPDF(jpeg, pw, ph, wpt, hpt) {
    const enc = new TextEncoder(), parts = [], offs = [];
    let len = 0;
    const push = (x) => { const bts = typeof x === 'string' ? enc.encode(x) : x; parts.push(bts); len += bts.length; };
    push('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n');
    const obj = (n, body, stream) => {
      offs[n] = len; push(`${n} 0 obj\n${body}\n`);
      if (stream) { push('stream\n'); push(stream); push('\nendstream\n'); }
      push('endobj\n');
    };
    const content = `q ${wpt.toFixed(2)} 0 0 ${hpt.toFixed(2)} 0 0 cm /Im0 Do Q`;
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wpt.toFixed(2)} ${hpt.toFixed(2)}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
    obj(4, `<< /Type /XObject /Subtype /Image /Width ${pw} /Height ${ph} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`, jpeg);
    obj(5, `<< /Length ${content.length} >>`, content);
    const xref = len;
    push('xref\n0 6\n0000000000 65535 f \n');
    for (let i = 1; i <= 5; i++) push(String(offs[i]).padStart(10, '0') + ' 00000 n \n');
    push(`trailer\n<< /Size 6 /Root 1 0 R /Info << /Title (Boo Boo 70th Birthday Banner) >> >>\nstartxref\n${xref}\n%%EOF`);
    const out = new Uint8Array(len); let p = 0;
    parts.forEach((x) => { out.set(x, p); p += x.length; });
    return new Blob([out], { type: 'application/pdf' });
  }
  const toBlob = (cv, type, q) => new Promise((res) => cv.toBlob(res, type, q));
  async function renderExport() {
    await ensureFonts(); await ensureImage();
    const b = B(), { W, H } = dims(), dpi = b.dpi;
    const pw = Math.round(W * dpi), ph = Math.round(H * dpi);
    if (pw * ph > 200e6) throw new Error('That resolution is too large for this browser. Choose a lower dpi.');
    const cv = document.createElement('canvas'); cv.width = pw; cv.height = ph;
    const ctx = cv.getContext('2d');
    if (!ctx) throw new Error('This browser could not create a canvas that large. Choose a lower dpi.');
    drawBanner(ctx, dpi, false);
    return { cv, pw, ph, dpi, W, H };
  }
  const nameBase = () => `boo-boo-70th-banner-${B().widthIn}x${B().heightIn}in-${B().dpi}dpi`;
  App.actions.bannerPNG = async () => {
    App.toast('Rendering PNG. This can take a few seconds for large sizes\u2026');
    await new Promise((r) => setTimeout(r, 50));
    try {
      const x = await renderExport();
      const blob = await toBlob(x.cv, 'image/png');
      if (!blob) throw new Error('The browser could not create the image at this size. Choose a lower dpi.');
      App.download(nameBase() + '.png', await pngWithDpi(blob, x.dpi));
      App.toast(`PNG downloaded (${x.pw} \u00d7 ${x.ph} px).`);
    } catch (e) { App.toast(e.message || 'Export failed.', 'error'); }
  };
  App.actions.bannerPDF = async () => {
    App.toast('Rendering PDF. This can take a few seconds for large sizes\u2026');
    await new Promise((r) => setTimeout(r, 50));
    try {
      const x = await renderExport();
      const jb = await toBlob(x.cv, 'image/jpeg', 0.95);
      if (!jb) throw new Error('The browser could not create the image at this size. Choose a lower dpi.');
      const jpeg = new Uint8Array(await jb.arrayBuffer());
      App.download(nameBase() + '.pdf', buildPDF(jpeg, x.pw, x.ph, x.W * 72, x.H * 72));
      App.toast(`PDF downloaded (${x.W} \u00d7 ${x.H} in at ${x.dpi} dpi).`);
    } catch (e) { App.toast(e.message || 'Export failed.', 'error'); }
  };
  App.bannerExport = { skipFontWait: () => { fontsReady = true; }, buildPDF, crc32, pngWithDpi, renderExport, drawBanner, photoGeom };

  // Print a one-page preview of the banner (not the print file: use Download PDF / PNG for the printer).
  App.actions.printBanner = async () => {
    await ensureFonts(); await ensureImage();
    const { W, H } = dims(), ppi = 12, cv = document.createElement('canvas');
    cv.width = Math.round(W * ppi); cv.height = Math.round(H * ppi);
    drawBanner(cv.getContext('2d'), ppi, false);
    App.print('Banner preview', `<p>Preview of the ${B().widthIn} \u00d7 ${B().heightIn} inch banner, scaled to fit one page. To send it to a printer, use Download PDF or Download PNG on the Banner designer page.</p><img alt="Banner preview" src="${cv.toDataURL('image/png')}" style="display:block;margin:0 auto;max-height:215mm;max-width:100%;border:1px solid #999">`);
  };

  function after() {
    preview();
    ensureImage().then(preview);
    ensureFonts().then(preview);
  }
  App.registerSection('banner', 'Banner designer', 'Create', { render, after }, null);
})();
