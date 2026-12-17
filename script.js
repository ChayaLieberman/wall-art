document.getElementById("year").textContent = new Date().getFullYear();

const navToggle = document.getElementById("nav-toggle");
const navLinks = document.getElementById("nav-links");
navToggle.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("is-open");
  navToggle.setAttribute("aria-expanded", isOpen);
});
navLinks.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => { navLinks.classList.remove("is-open"); navToggle.setAttribute("aria-expanded", "false"); });
});

const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightbox-img");
const lightboxStage = document.getElementById("lightbox-stage");

let zoomScale = 1, panX = 0, panY = 0;
function applyZoomTransform() {
  lightboxImg.style.transform = `translate(${panX}px, ${panY}px) scale(${zoomScale})`;
}
function clampPan() {
  const maxOffset = (zoomScale - 1) * 260;
  panX = Math.max(-maxOffset, Math.min(maxOffset, panX));
  panY = Math.max(-maxOffset, Math.min(maxOffset, panY));
}
function setZoom(scale) {
  zoomScale = Math.max(1, Math.min(4, scale));
  if (zoomScale === 1) { panX = 0; panY = 0; }
  clampPan();
  applyZoomTransform();
  lightboxStage.style.cursor = zoomScale > 1 ? "grab" : "zoom-in";
}

const galleryItems = [...document.querySelectorAll(".gallery-item")];
let currentGalleryIndex = 0;

function openLightboxAt(index) {
  currentGalleryIndex = (index + galleryItems.length) % galleryItems.length;
  const item = galleryItems[currentGalleryIndex];
  lightboxImg.src = item.dataset.full;
  lightboxImg.alt = item.querySelector("img").alt;
  setZoom(1);
}

galleryItems.forEach((item, index) => {
  item.addEventListener("click", () => {
    lightbox.classList.add("is-open");
    openLightboxAt(index);
  });
});
function closeLightbox() {
  lightbox.classList.remove("is-open");
  lightboxImg.src = "";
  setZoom(1);
}
document.getElementById("lightbox-close").addEventListener("click", closeLightbox);
document.getElementById("lightbox-prev").addEventListener("click", () => openLightboxAt(currentGalleryIndex - 1));
document.getElementById("lightbox-next").addEventListener("click", () => openLightboxAt(currentGalleryIndex + 1));
lightbox.addEventListener("click", (e) => {
  if (e.target === lightbox) closeLightbox();
});
document.addEventListener("keydown", (e) => {
  if (!lightbox.classList.contains("is-open")) return;
  if (e.key === "Escape") closeLightbox();
  else if (e.key === "ArrowRight") openLightboxAt(currentGalleryIndex - 1);
  else if (e.key === "ArrowLeft") openLightboxAt(currentGalleryIndex + 1);
});

lightboxStage.addEventListener("wheel", (e) => {
  e.preventDefault();
  setZoom(zoomScale - e.deltaY * 0.0015 * zoomScale);
}, { passive: false });

lightboxStage.addEventListener("dblclick", () => setZoom(zoomScale > 1 ? 1 : 2.5));

// Pointer-based drag-to-pan and pinch-to-zoom (works for mouse, touch, and pen).
const activePointers = new Map();
let pinchStartDist = 0, pinchStartScale = 1, dragStart = null;

lightboxStage.addEventListener("pointerdown", (e) => {
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  lightboxStage.setPointerCapture(e.pointerId);
  if (activePointers.size === 1 && zoomScale > 1) {
    dragStart = { x: e.clientX - panX, y: e.clientY - panY };
    lightboxStage.classList.add("is-dragging");
  } else if (activePointers.size === 2) {
    const pts = [...activePointers.values()];
    pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    pinchStartScale = zoomScale;
  }
});

lightboxStage.addEventListener("pointermove", (e) => {
  if (!activePointers.has(e.pointerId)) return;
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

  if (activePointers.size === 2) {
    const pts = [...activePointers.values()];
    const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    if (pinchStartDist > 0) setZoom(pinchStartScale * (dist / pinchStartDist));
  } else if (activePointers.size === 1 && dragStart) {
    panX = e.clientX - dragStart.x;
    panY = e.clientY - dragStart.y;
    clampPan();
    applyZoomTransform();
  }
});

function endPointer(e) {
  activePointers.delete(e.pointerId);
  dragStart = null;
  pinchStartDist = 0;
  lightboxStage.classList.remove("is-dragging");
}
lightboxStage.addEventListener("pointerup", endPointer);
lightboxStage.addEventListener("pointercancel", endPointer);
lightboxStage.addEventListener("pointerleave", endPointer);

// One recommendation at a time; pause while reading or using the controls.
(() => {
  const region = document.getElementById('recommendations');
  if (!region) return;
  const deck = region.querySelector('.testimonials-grid');
  const slides = [...deck.querySelectorAll('.testimonial-card')];
  const dots = [...region.querySelectorAll('[data-testimonial]')];
  const ROTATE_SECONDS = 9;
  let index = 0;
  let pageTurn;
  let shownFor = 0; // seconds the current recommendation has been on screen
  function show(next) {
    const outgoing = slides[index];
    const target = (next + slides.length) % slides.length;
    if (target === index && outgoing.classList.contains('is-current')) {
      shownFor = 0;
      return;
    }
    pageTurn?.cancel();
    slides.forEach(slide => slide.classList.remove('is-outgoing'));
    const turnPage = outgoing.classList.contains('is-current') &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (turnPage) outgoing.classList.add('is-outgoing');
    index = target;
    slides.forEach((slide, i) => {
      slide.classList.toggle('is-current', i === index);
      slide.setAttribute('aria-hidden', String(i !== index));
    });
    dots.forEach((dot, i) => dot.setAttribute('aria-current', String(i === index)));
    if (turnPage) {
      pageTurn = slides[index].animate([
        { clipPath: 'polygon(0 0, 0 0, 0 100%, 0 100%)' },
        { clipPath: 'polygon(0 0, 58% 0, 71% 100%, 0 100%)', offset: .6 },
        { clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%)' }
      ], { duration: 570, easing: 'ease-in-out' });
      pageTurn.onfinish = () => outgoing.classList.remove('is-outgoing');
    }
    shownFor = 0;
  }
  deck.classList.add('is-carousel');
  region.querySelector('.testimonials-controls').hidden = false;
  show(0);
  dots.forEach((dot, i) => dot.addEventListener('click', () => show(i)));
  // Count only time the section is actually visible, then advance every 7 seconds.
  setInterval(() => {
    if (document.hidden) return;
    const box = region.getBoundingClientRect();
    if (box.bottom <= 0 || box.top >= window.innerHeight) return;
    shownFor += 1;
    if (shownFor >= ROTATE_SECONDS) show(index + 1);
  }, 1000);
})();

// Work videos: a thumbnail opens its video in a full-screen overlay.
(() => {
  const modal = document.getElementById("video-modal");
  const thumbs = document.querySelectorAll(".video-thumb[data-video]");
  if (!modal || !thumbs.length) return;
  const player = modal.querySelector("video");
  const closeBtn = modal.querySelector(".video-modal-close");
  let opener = null;
  function open(thumb) {
    opener = thumb;
    player.src = thumb.dataset.video;
    modal.hidden = false;
    document.body.classList.add("video-open");
    closeBtn.focus();
    const playing = player.play();
    if (playing && playing.catch) playing.catch(() => {});
  }
  function close() {
    if (modal.hidden) return;
    player.pause();
    player.removeAttribute("src");
    player.load();
    modal.hidden = true;
    document.body.classList.remove("video-open");
    if (opener) opener.focus();
  }
  thumbs.forEach((thumb) => thumb.addEventListener("click", () => open(thumb)));
  closeBtn.addEventListener("click", close);
  modal.addEventListener("click", (event) => { if (event.target === modal) close(); });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") close(); });
})();

// ===== Free-canvas designer =====
const canvasEl = document.getElementById("designer-canvas");
const emptyHint = document.getElementById("designer-empty-hint");

let zIndexCounter = 1000; // shape/frame are pinned to low z-indexes (up to 900 for the glass frame); everything else starts safely above the highest frame tier so text and paintings always render on top of any frame
let activeLayerEl = null;
let wallPhoto = null;
// Wall photo placement: zoom is relative to "cover"; cx/cy is the photo centre as a fraction of the canvas.
const WALL_DEFAULT_VIEW = { zoom: 1, cx: .5, cy: .5 };
let wallView = { ...WALL_DEFAULT_VIEW };
let wallSize = null;
let frameLayerEl = null; // only one frame is ever on canvas; a new frame choice restyles it instead of adding another
let currentTextStyle = "carve";
let undoStack = [];
let isRebuilding = false; // true while restoring a saved/undo state, so those rebuild steps don't themselves get pushed to history
let draftSaveTimer = null;
const UNDO_LIMIT = 40;
const DRAFT_KEY = "amaDesignerDraft";
// Default square side as a share of the canvas's shorter side; it is also the 48cm reference for the size label.
const SHAPE_FRACTION = 0.4;
const frameGap = (width, height) => Math.max(20, Math.min(width, height) * 0.07);

function updateEmptyHint() {
  emptyHint.style.display = canvasEl.querySelectorAll(".layer").length ? "none" : "flex";
}

function setActiveLayer(el) {
  document.querySelectorAll(".layer.is-active").forEach((l) => l.classList.remove("is-active"));
  activeLayerEl = el || null;
  if (el) el.classList.add("is-active");
  if (activeLayerEl && activeLayerEl.dataset.type === "text") {
    const inner = activeLayerEl.querySelector(".layer-text");
    const style = inner.classList.contains("style-raised") ? "raised" : "carve";
    document.querySelectorAll("[data-text-style]").forEach((b) => b.classList.toggle("is-active", b.dataset.textStyle === style));
  }
}
canvasEl.addEventListener("pointerdown", (e) => {
  if (e.target === canvasEl) setActiveLayer(null);
});

function placeCaretAtEnd(el) {
  const range = document.createRange();
  range.selectNodeContents(el);
  range.collapse(false);
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
}

function enterEditMode(inner, pushHistory) {
  if (pushHistory) pushUndo();
  inner.contentEditable = "true";
  inner.focus();
  placeCaretAtEnd(inner);
}

function attachDrag(el, resizeHandles, onResize, isBaseTier) {
  let mode = null;
  let corner = null;
  let start = null;

  function beginPointer(e, m, c) {
    pushUndo();
    mode = m;
    corner = c;
    el.setPointerCapture(e.pointerId);
    const rect = el.getBoundingClientRect();
    const canvasRect = canvasEl.getBoundingClientRect();
    start = {
      x: e.clientX, y: e.clientY,
      left: rect.left - canvasRect.left, top: rect.top - canvasRect.top,
      width: rect.width, height: rect.height,
    };
    setActiveLayer(el);
    if (m === "drag") el.classList.add("is-dragging");
    if (!isBaseTier) el.style.zIndex = ++zIndexCounter;
    e.preventDefault();
    e.stopPropagation();
  }

  el.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".layer-resize") || e.target.closest(".layer-del") || e.target.closest(".layer-edit")) return;
    if (e.target.isContentEditable) return;
    beginPointer(e, "drag", null);
  });
  resizeHandles.forEach(({ el: handle, corner: c }) => {
    handle.addEventListener("pointerdown", (e) => beginPointer(e, "resize", c));
  });

  el.addEventListener("pointermove", (e) => {
    if (!mode || !start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const minSize = 24;
    if (mode === "drag") {
      const newLeft = Math.max(0, Math.min(canvasEl.clientWidth - start.width, start.left + dx));
      const newTop = Math.max(0, Math.min(canvasEl.clientHeight - start.height, start.top + dy));
      el.style.left = newLeft + "px";
      el.style.top = newTop + "px";
    } else if (mode === "resize") {
      let newWidth = start.width, newHeight = start.height, newLeft = start.left, newTop = start.top;
      if (corner === "se") {
        newWidth = Math.max(minSize, start.width + dx);
        newHeight = Math.max(minSize, start.height + dy);
      } else if (corner === "sw") {
        newWidth = Math.max(minSize, start.width - dx);
        newHeight = Math.max(minSize, start.height + dy);
        newLeft = start.left + (start.width - newWidth);
      } else if (corner === "ne") {
        newWidth = Math.max(minSize, start.width + dx);
        newHeight = Math.max(minSize, start.height - dy);
        newTop = start.top + (start.height - newHeight);
      } else if (corner === "nw") {
        newWidth = Math.max(minSize, start.width - dx);
        newHeight = Math.max(minSize, start.height - dy);
        newLeft = start.left + (start.width - newWidth);
        newTop = start.top + (start.height - newHeight);
      }
      if (newLeft < 0) {
        newWidth += newLeft;
        newLeft = 0;
      }
      if (newTop < 0) {
        newHeight += newTop;
        newTop = 0;
      }
      newWidth = Math.max(minSize, Math.min(newWidth, canvasEl.clientWidth - newLeft));
      newHeight = Math.max(minSize, Math.min(newHeight, canvasEl.clientHeight - newTop));
      el.style.width = newWidth + "px";
      el.style.height = newHeight + "px";
      el.style.left = newLeft + "px";
      el.style.top = newTop + "px";
      if (onResize) onResize(newWidth, newHeight);
    }
    if (el.dataset.type === 'shape') {
      fitPaintingsToShape();
      refreshTextRelief();
    }
    if (el.dataset.type === 'text') updateTextRelief(el);
  });

  function endDrag(e) {
    if (!mode) return;
    try { el.releasePointerCapture(e.pointerId); } catch (err) { /* already released */ }
    mode = null; start = null; corner = null;
    el.classList.remove("is-dragging");
    scheduleDraftSave();
  }
  el.addEventListener("pointerup", endDrag);
  el.addEventListener("pointercancel", endDrag);
}

function createLayerShell(type, extraClass, innerEl, onResize, tierOrEditable) {
  const isBaseTier = tierOrEditable === "shape" || tierOrEditable === "frame";
  const el = document.createElement("div");
  el.className = "layer" + (extraClass ? " " + extraClass : "");
  el.dataset.type = type;
  el.appendChild(innerEl);

  if (type === "text") {
    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "layer-edit";
    editBtn.textContent = "✎";
    editBtn.setAttribute("aria-label", "עריכת כיתוב");
    editBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      editTextInPanel(el);
    });
    el.appendChild(editBtn);
  }

  const del = document.createElement("button");
  del.type = "button";
  del.className = "layer-del";
  del.textContent = "×";
  del.setAttribute("aria-label", "הסרה");
  del.addEventListener("click", (e) => {
    e.stopPropagation();
    pushUndo();
    if (el === frameLayerEl) frameLayerEl = null;
    if (el === activeLayerEl) activeLayerEl = null;
    el.remove();
    if (type === 'shape') {
      canvasEl.querySelector('.model-surface')?.remove();
      refreshTextRelief();
    }
    updateEmptyHint();
    scheduleDraftSave();
  });
  el.appendChild(del);

  const resizeHandles = ["nw", "ne", "sw", "se"].map((corner) => {
    const handle = document.createElement("div");
    handle.className = "layer-resize " + corner;
    el.appendChild(handle);
    return { el: handle, corner };
  });

  attachDrag(el, resizeHandles, onResize, isBaseTier);

  if (tierOrEditable === "shape") {
    canvasEl.insertBefore(el, canvasEl.firstChild);
    el.style.zIndex = 1;
  } else if (tierOrEditable === "frame") {
    const shapeEl = canvasEl.querySelector('.layer[data-type="shape"]');
    canvasEl.insertBefore(el, shapeEl ? shapeEl.nextSibling : canvasEl.firstChild);
    el.style.zIndex = 2;
  } else {
    canvasEl.appendChild(el);
    el.style.zIndex = ++zIndexCounter;
  }
  updateEmptyHint();
  return el;
}

function addShape(kind, geo) {
  if (!isRebuilding) pushUndo();
  const inner = document.createElement("div");
  inner.className = "layer-shape";
  const w = canvasEl.clientWidth, h = canvasEl.clientHeight;
  let width, height, left, top;
  if (geo) {
    ({ width, height, left, top } = geo);
  } else if (kind === "square") {
    width = Math.min(w, h) * SHAPE_FRACTION; height = width;
    left = (w - width) / 2; top = (h - height) / 2;
  } else {
    // Fixed 70cm x 33cm landscape rectangle.
    const baseSquarePx = Math.min(w, h) * SHAPE_FRACTION;
    const pxPerCm = baseSquarePx / 48;
    width = 70 * pxPerCm;
    height = 33 * pxPerCm;
    if (width > w * 0.9) { const scale = (w * 0.9) / width; width *= scale; height *= scale; }
    if (height > h * 0.9) { const scale = (h * 0.9) / height; width *= scale; height *= scale; }
    left = (w - width) / 2; top = (h - height) / 2;
  }
  const el = createLayerShell("shape", "", inner, (newWidth, newHeight) => {
    updateShapeDimensions(el, newWidth, newHeight);
  }, "shape");
  el.dataset.shapeKind = kind;
  el.style.width = width + "px";
  el.style.height = height + "px";
  el.style.left = left + "px";
  el.style.top = top + "px";
  const dimensions = document.createElement('span');
  dimensions.className = 'shape-dimensions';
  dimensions.setAttribute('aria-live', 'polite');
  el.appendChild(dimensions);
  updateShapeDimensions(el, width, height);
  if (!isRebuilding) scheduleDraftSave();
  return el;
}

function updateShapeDimensions(shape, width, height) {
  if (!shape) return;
  const canvasWidth = canvasEl.clientWidth || width;
  const baseSquarePx = Math.min(canvasWidth, canvasEl.clientHeight || width) * SHAPE_FRACTION;
  const pxPerCm = baseSquarePx / 48;
  const widthCm = width / pxPerCm;
  const heightCm = height / pxPerCm;
  const label = shape.querySelector('.shape-dimensions');
  if (label) label.textContent = `${Math.round(widthCm)} × ${Math.round(heightCm)} ס״מ`;
}


function textStyleAt(x, y) {
  const shape = canvasEl.querySelector('.model-surface') || canvasEl.querySelector('.layer[data-type="shape"]');
  if (!shape) return 'carve';
  const left = parseFloat(shape.style.left), top = parseFloat(shape.style.top);
  return x >= left && x <= left + shape.offsetWidth && y >= top && y <= top + shape.offsetHeight ? 'raised' : 'carve';
}
function updateTextRelief(layer) {
  const style = textStyleAt(parseFloat(layer.style.left) + layer.offsetWidth / 2, parseFloat(layer.style.top) + layer.offsetHeight / 2);
  const inner = layer.querySelector('.layer-text');
  inner.classList.toggle('style-raised', style === 'raised');
  inner.classList.toggle('style-carve', style === 'carve');
}
function refreshTextRelief() {
  canvasEl.querySelectorAll('.layer[data-type="text"]').forEach(updateTextRelief);
}
function addText(text, style, geo) {
  if (!isRebuilding) pushUndo();
  const inner = document.createElement("div");
  inner.className = "layer-text style-" + (style || currentTextStyle);
  inner.textContent = text || "";
  inner.contentEditable = "false";
  inner.addEventListener("dblclick", (e) => {
    e.stopPropagation();
    editTextInPanel(el);
  });
  inner.addEventListener("blur", () => {
    inner.contentEditable = "false";
    scheduleDraftSave();
  });

  const w = canvasEl.clientWidth, h = canvasEl.clientHeight;
  let width, height, left, top;
  if (geo) {
    ({ width, height, left, top } = geo);
  } else {
    // Scale the default text box with the canvas (64px tall on a ~580px-high canvas).
    height = Math.max(40, h * 0.11); width = Math.min(w * 0.5, height * 4.06);
    left = (w - width) / 2; top = (h - height) / 2;
  }

  const el = createLayerShell("text", "", inner, (nw, nh) => {
    inner.style.fontSize = Math.max(12, nh * 0.42) + "px";
  });
  el.style.width = width + "px";
  el.style.height = height + "px";
  el.style.left = left + "px";
  el.style.top = top + "px";
  inner.style.fontSize = Math.max(12, height * 0.42) + "px";
  el.tabIndex = 0;
  el.setAttribute('aria-label', 'כיתוב בהדמיה. השתמשו בחצים להזזה.');
  el.addEventListener('focus', () => setActiveLayer(el));
  el.addEventListener('keydown', event => {
    const direction = arrowMoves[event.key];
    if (event.target !== el || !direction) return;
    event.preventDefault();
    pushUndo();
    const width = el.offsetWidth, height = el.offsetHeight;
    const left = Math.min(canvasEl.clientWidth - width / 2, Math.max(-width / 2, parseFloat(el.style.left) + direction[0] * 8));
    const top = Math.min(canvasEl.clientHeight - height / 2, Math.max(-height / 2, parseFloat(el.style.top) + direction[1] * 8));
    el.style.left = left + 'px';
    el.style.top = top + 'px';
    updateTextRelief(el);
    scheduleDraftSave();
  });

  if (!geo && !isRebuilding) {
    setActiveLayer(el);
    enterEditMode(inner, false);
  }
  if (!isRebuilding) scheduleDraftSave();
  return el;
}

// Paint the square in the same stone colour as the chosen model (sampled from the top edge of the model).
function paintingBackgroundColor(img) {
  try {
    const c = document.createElement("canvas");
    const w = c.width = 40, h = c.height = Math.max(4, Math.round(40 * img.naturalHeight / img.naturalWidth));
    const cx = c.getContext("2d", { willReadFrequently: true });
    cx.drawImage(img, 0, 0, w, h);
    const strip = cx.getImageData(0, 0, w, Math.max(2, Math.round(h * 0.15))).data;
    let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < strip.length; i += 4) { r += strip[i]; g += strip[i + 1]; b += strip[i + 2]; n++; }
    const hex = v => Math.round(v / n).toString(16).padStart(2, "0");
    return "#" + hex(r) + hex(g) + hex(b);
  } catch (err) { return null; }
}
// A seamless plaster/stone grain in the model's colour, so the square reads as one stone with the model.
function stoneTileFromColor(color) {
  try {
    const size = 256;
    const tile = document.createElement("canvas");
    tile.width = tile.height = size;
    const cx = tile.getContext("2d");
    cx.fillStyle = color;
    cx.fillRect(0, 0, size, size);
    let seed = 7;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    // Soft, large blotches (drawn wrapped so the tile repeats without seams).
    for (let i = 0; i < 26; i++) {
      const x = rand() * size, y = rand() * size, r = 18 + rand() * 46;
      const light = rand() < 0.5;
      const alpha = 0.05 + rand() * 0.07;
      for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) {
        const g = cx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        g.addColorStop(0, light ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        cx.fillStyle = g;
        cx.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      }
    }
    // Fine grain and a few light specks, like the carved plaster in the models.
    const data = cx.getImageData(0, 0, size, size);
    const px = data.data;
    for (let i = 0; i < px.length; i += 4) {
      let n = (rand() - 0.5) * 34;
      if (rand() < 0.006) n += 70;
      px[i] = Math.max(0, Math.min(255, px[i] + n));
      px[i + 1] = Math.max(0, Math.min(255, px[i + 1] + n));
      px[i + 2] = Math.max(0, Math.min(255, px[i + 2] + n));
    }
    cx.putImageData(data, 0, 0);
    return { canvas: tile, widthFraction: 0.55 };
  } catch (err) { return null; }
}
function tintShapeFromPainting(img) {
  const shape = canvasEl.querySelector('.layer[data-type="shape"] .layer-shape');
  if (!shape || !img.naturalWidth) return;
  const color = paintingBackgroundColor(img);
  const tile = color ? stoneTileFromColor(color) : null;
  shape._stoneTile = tile;
  if (tile) {
    shape.style.background = (color || "#9c968a") + " url(" + tile.canvas.toDataURL("image/jpeg", 0.9) + ") left bottom / " + (tile.widthFraction * 100) + "% auto repeat";
  } else if (color) shape.style.background = color;
}

function addPainting(src, geo) {
  if (!isRebuilding) pushUndo();
  const inner = document.createElement("div");
  inner.className = "layer-painting";
  const img = document.createElement("img");
  img.src = src;
  img.alt = "ציור";
  inner.appendChild(img);
  const isModel = /(?:^|\/)images\/models\//.test(src);
  if (!isModel) img.addEventListener("load", () => tintShapeFromPainting(img));

  const w = canvasEl.clientWidth, h = canvasEl.clientHeight;
  let width, height, left, top;
  if (geo) {
    ({ width, height, left, top } = geo);
  } else {
    width = w * 0.31; height = width * 0.5;
    left = (w - width) / 2; top = (h - height) / 2;
  }

  const el = createLayerShell("painting", isModel ? "model-surface" : "", inner);
  el.style.width = width + "px";
  el.style.height = height + "px";
  el.style.left = left + "px";
  el.style.top = top + "px";

  if (!geo || isModel) {
    img.addEventListener("load", () => {
      fitGuidedPainting(el, img);
    });
  }
  if (!isRebuilding) scheduleDraftSave();
  return el;
}

function createFrameLayer(kind, geo) {
  const inner = document.createElement("div");
  inner.className = "layer-frame frame-" + kind;
  const w = canvasEl.clientWidth, h = canvasEl.clientHeight;
  let width, height, left, top;
  if (geo) {
    ({ width, height, left, top } = geo);
  } else {
    const shapeEl = canvasEl.querySelector('.layer[data-type="shape"]');
    if (shapeEl) {
      const sw = parseFloat(shapeEl.style.width) || w * SHAPE_FRACTION;
      const sh = parseFloat(shapeEl.style.height) || h * 0.4;
      const sl = parseFloat(shapeEl.style.left) || 0;
      const st = parseFloat(shapeEl.style.top) || 0;
      const gap = frameGap(sw, sh); // Visible separation, including room for the cornice border.
      width = sw + gap * 2; height = sh + gap * 2;
      left = sl - gap; top = st - gap;
    } else {
      width = w * 0.6; height = h * 0.5;
      left = (w - width) / 2; top = (h - height) / 2;
    }
  }
  const el = createLayerShell("frame", "", inner, null, "frame");
  el.style.zIndex = kind === "glass" ? 900 : 2;
  el.style.width = width + "px";
  el.style.height = height + "px";
  el.style.left = left + "px";
  el.style.top = top + "px";
  return el;
}

function addFrame(kind, geo, forceNew) {
  if (!isRebuilding) pushUndo();
  if (frameLayerEl && !forceNew) {
    frameLayerEl.querySelector(".layer-frame").className = "layer-frame frame-" + kind;
    frameLayerEl.style.zIndex = kind === "glass" ? 900 : 2;
    ensureFrameSpacing();
  } else {
    const el = createFrameLayer(kind, geo);
    if (!frameLayerEl) frameLayerEl = el;
  }
  if (!isRebuilding) scheduleDraftSave();
}

function ensureFrameSpacing() {
  const shape = canvasEl.querySelector('.layer[data-type="shape"]');
  if (!shape || !frameLayerEl) return;
  const x = parseFloat(shape.style.left), y = parseFloat(shape.style.top);
  const w = parseFloat(shape.style.width), h = parseFloat(shape.style.height);
  const fx = parseFloat(frameLayerEl.style.left), fy = parseFloat(frameLayerEl.style.top);
  const right = fx + parseFloat(frameLayerEl.style.width);
  const bottom = fy + parseFloat(frameLayerEl.style.height);
  // Widen close-fitting frames while retaining larger gaps and independently positioned frames.
  if (fx > x || fy > y || right < x + w || bottom < y + h) return;
  const gap = frameGap(w, h);
  const left = Math.min(fx, x - gap), top = Math.min(fy, y - gap);
  Object.assign(frameLayerEl.style, {
    left: left + 'px', top: top + 'px',
    width: (Math.max(right, x + w + gap) - left) + 'px',
    height: (Math.max(bottom, y + h + gap) - top) + 'px'
  });
}

document.querySelectorAll("[data-add]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const kind = btn.dataset.add;
    if (kind === "shape-square") addShape("square");
    else if (kind === "shape-rect") addShape("rect");
    else if (kind === "frame-carve") addFrame("carve");
    else if (kind === "frame-led") addFrame("led");
    else if (kind === "frame-cornice") addFrame("cornice");
  });
});

document.querySelectorAll(".painting-opt").forEach((btn) => {
  btn.addEventListener("click", () => addPainting(btn.dataset.painting));
});

document.getElementById("designer-upload").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    pushUndo();
    isRebuilding = true;
    try {
      ensureGuidedSquare();
      canvasEl.querySelectorAll('.layer[data-type="painting"]').forEach(layer => layer.remove());
      addPainting(reader.result);
    } finally { isRebuilding = false; }
    updateEmptyHint();
    scheduleDraftSave();
    syncGuidedChoices();
  };
  reader.readAsDataURL(file);
  e.target.value = "";
});

function clearCanvasLayers() {
  canvasEl.querySelectorAll(".layer").forEach((l) => l.remove());
  frameLayerEl = null;
  activeLayerEl = null;
  updateEmptyHint();
}

document.getElementById("designer-clear").addEventListener("click", () => {
  if (!canvasEl.querySelector(".layer") && !wallPhoto) return;
  pushUndo();
  clearCanvasLayers();
  ++wallRequest;
  setWallPhoto(null);
  wallStatus.textContent = '';
  bindTextField(null);
  scheduleDraftSave();
});

// ---- Serialize / rebuild (used by undo and by the saved-draft restore) ----
function serializeLayer(el) {
  const type = el.dataset.type;
  const data = {
    type,
    left: parseFloat(el.style.left) || 0,
    top: parseFloat(el.style.top) || 0,
    width: parseFloat(el.style.width) || 0,
    height: parseFloat(el.style.height) || 0,
  };
  if (type === "shape") {
    data.kind = el.dataset.shapeKind || "square";
  } else if (type === "text") {
    const inner = el.querySelector(".layer-text");
    data.text = inner.textContent;
    data.style = inner.classList.contains("style-raised") ? "raised" : "carve";
  } else if (type === "painting") {
    data.src = el.querySelector("img").src;
  } else if (type === "frame") {
    data.kind = el.querySelector(".layer-frame").className.match(/frame-(\w+)/)[1];
  }
  return data;
}

function serializeCanvas() {
  const layers = [...canvasEl.querySelectorAll(".layer")].map(serializeLayer);
  if (wallPhoto) layers.unshift({ type: 'wall', src: wallPhoto, zoom: wallView.zoom, cx: wallView.cx, cy: wallView.cy });
  return layers;
}

function rebuildCanvas(state) {
  isRebuilding = true;
  clearCanvasLayers();
  const savedWall = state?.find(layer => layer.type === 'wall');
  setWallPhoto(savedWall?.src || null, savedWall);
  (state || []).forEach((d) => {
    const geo = { left: d.left, top: d.top, width: d.width, height: d.height };
    if (d.type === "shape") addShape(d.kind, geo);
    else if (d.type === "text") addText(d.text, d.style, geo);
    else if (d.type === "painting") {
      const previousModel = d.src.match(/(?:^|\/)images\/paintings\/(tower-david|temple|kotel)-painting\.jpg$/);
      const button = previousModel && document.querySelector(`[data-model="${previousModel[1]}"]`);
      if (button) addPainting(guidedModelSource(button));
      else addPainting(d.src.replace(/(images\/models\/tower-david-model)\.png$/, "$1.jpg"), geo);
    }
    else if (d.type === "frame") addFrame(d.kind, geo, true);
  });
  isRebuilding = false;
  bindTextField(null);
  updateEmptyHint();
}

// ---- Undo ----
function pushUndo() {
  if (isRebuilding) return;
  undoStack.push(serializeCanvas());
  if (undoStack.length > UNDO_LIMIT) undoStack.shift();
}
function undo() {
  if (!undoStack.length) return;
  const prev = undoStack.pop();
  rebuildCanvas(prev);
  scheduleDraftSave();
}

// ---- Draft autosave / restore ----
function scheduleDraftSave() {
  clearTimeout(draftSaveTimer);
  draftSaveTimer = setTimeout(() => {
    try {
      const state = serializeCanvas();
      if (state.length) localStorage.setItem(DRAFT_KEY, JSON.stringify(state));
      else localStorage.removeItem(DRAFT_KEY);
    } catch (err) { /* storage unavailable (private mode / quota) - safe to ignore */ }
  }, 500);
}



async function exportDesignCanvas() {
  const scale = 1200 / canvasEl.clientWidth;
  const outW = Math.round(canvasEl.clientWidth * scale);
  const outH = Math.round(canvasEl.clientHeight * scale);
  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#eee4d5";
  ctx.fillRect(0, 0, outW, outH);
  if (wallPhoto) {
    const photo = new Image();
    photo.src = wallPhoto;
    await photo.decode();
    const r = wallRect(outW, outH, { w: photo.width, h: photo.height });
    ctx.drawImage(photo, r.left, r.top, r.w, r.h);
  }

  // Draw order matches the screen: glass frame above paintings, and text above everything.
  const drawRank = (el) => el.dataset.type === "text" ? 2 : (el.dataset.type === "frame" && el.querySelector(".frame-glass") ? 1 : 0);
  const layers = [...canvasEl.querySelectorAll(".layer")].sort((a, b) => drawRank(a) - drawRank(b));
  const hasModelSurface = Boolean(canvasEl.querySelector(".model-surface"));
  for (const layer of layers) {
    const x = parseFloat(layer.style.left) * scale;
    const y = parseFloat(layer.style.top) * scale;
    const w = parseFloat(layer.style.width) * scale;
    const h = parseFloat(layer.style.height) * scale;
    const type = layer.dataset.type;

    if (type === "shape") {
      if (hasModelSurface) continue;
      const shapeInner = layer.querySelector(".layer-shape");
      ctx.fillStyle = shapeInner.style.backgroundColor || "#9c968a";
      ctx.fillRect(x, y, w, h);
      const tile = shapeInner._stoneTile;
      if (tile) {
        const tw = w * tile.widthFraction, th = tw * tile.canvas.height / tile.canvas.width;
        ctx.save();
        ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
        for (let ty = y + h; ty > y - th; ty -= th) {
          for (let tx = x; tx < x + w; tx += tw) ctx.drawImage(tile.canvas, tx, ty - th, tw, th);
        }
        ctx.restore();
      }
    } else if (type === "text") {
      const textEl = layer.querySelector(".layer-text");
      const fontSize = parseFloat(getComputedStyle(textEl).fontSize) * scale;
      const isRaised = textEl.classList.contains("style-raised");
      ctx.font = `700 ${fontSize}px "David Libre", serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const lines = textEl.textContent.split("\n");
      const lineHeight = fontSize * 1.15;
      const startY = y + h / 2 - (lineHeight * (lines.length - 1)) / 2;
      if (isRaised) {
        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,0.5)";
        ctx.shadowBlur = 3 * scale;
        ctx.shadowOffsetY = 2 * scale;
        ctx.fillStyle = "#eee4d5";
        lines.forEach((line, i) => ctx.fillText(line, x + w / 2, startY + i * lineHeight));
        ctx.restore();
      } else {
        ctx.fillStyle = "#6f695f";
        lines.forEach((line, i) => ctx.fillText(line, x + w / 2, startY + i * lineHeight));
      }
    } else if (type === "painting") {
      const img = layer.querySelector("img");
      if (img && img.complete && img.naturalWidth) ctx.drawImage(img, x, y, w, h);
    } else if (type === "frame") {
      const kind = layer.querySelector(".layer-frame").className.match(/frame-(\w+)/)[1];
      const lineWidth = (kind === "cornice" ? 10 : kind === "led" ? 3 : 4) * scale;
      const inset = lineWidth / 2;
      if (kind === "glass") {
        ctx.save();
        ctx.fillStyle = "rgba(220, 235, 238, 0.10)";
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = "rgba(150, 160, 164, 0.72)";
        ctx.lineWidth = 2 * scale;
        ctx.strokeRect(x + scale, y + scale, w - 2 * scale, h - 2 * scale);
        const screwRadius = 5 * scale;
        [[x + 12 * scale, y + 12 * scale], [x + w - 12 * scale, y + 12 * scale], [x + 12 * scale, y + h - 12 * scale], [x + w - 12 * scale, y + h - 12 * scale]].forEach(([sx, sy]) => {
          const gradient = ctx.createRadialGradient(sx - screwRadius * .3, sy - screwRadius * .3, scale, sx, sy, screwRadius);
          gradient.addColorStop(0, "#f7f7f5"); gradient.addColorStop(.55, "#9b9b96"); gradient.addColorStop(1, "#454541");
          ctx.fillStyle = gradient; ctx.beginPath(); ctx.arc(sx, sy, screwRadius, 0, Math.PI * 2); ctx.fill();
        });
        ctx.restore();
      } else if (kind === "led") {
        ctx.save();
        ctx.shadowColor = "rgba(255,214,140,0.85)";
        ctx.shadowBlur = 14 * scale;
        ctx.strokeStyle = "#f6dfa0";
        ctx.lineWidth = lineWidth;
        ctx.strokeRect(x + inset, y + inset, w - lineWidth, h - lineWidth);
        ctx.restore();
      } else if (kind === "cornice") {
        ctx.strokeStyle = "#f5f2ea";
        ctx.lineWidth = lineWidth;
        ctx.strokeRect(x + inset, y + inset, w - lineWidth, h - lineWidth);
      } else {
        ctx.strokeStyle = "#6f695f";
        ctx.lineWidth = lineWidth;
        ctx.strokeRect(x + inset, y + inset, w - lineWidth, h - lineWidth);
      }
    }
  }
  return canvas;
}

function designBlob(canvas) {
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('empty image')), 'image/png'));
}
function downloadDesign(blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'חריטה-אמנותית-עיצוב-אישי.png';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
document.getElementById('config-save').addEventListener('click', async () => {
  if (!canvasEl.querySelector('.layer')) { alert('הוסיפו לפחות רכיב אחד לעיצוב לפני השמירה.'); return; }
  try { downloadDesign(await designBlob(await exportDesignCanvas())); }
  catch { document.getElementById('quote-status').textContent = 'לא הצלחנו להכין את התמונה. נסו שוב או צרו קשר דרך פרטי הקשר באתר.'; }
});
const quoteStatus = document.getElementById('quote-status');
const quoteSubject = 'בקשה להצעת מחיר - חריטה אומנותית בקיר';
const quoteMessage = [
  'שלום מרדכי,',
  'עיצבתי הדמיה באתר ואשמח לקבל הצעת מחיר.',
  '',
  'הפרטים שלי (נא למלא):',
  'שם: ',
  'טלפון: ',
  'עיר מגורים: ',
  '',
  'ההדמיה מצורפת לאימייל.',
  'תודה!'
].join('\r\n');
const quoteMailto = 'mailto:mlib161461@gmail.com?subject=' + encodeURIComponent(quoteSubject) + '&body=' + encodeURIComponent(quoteMessage);
document.getElementById('config-send').addEventListener('click', async () => {
  const button = document.getElementById('config-send');
  if (!canvasEl.querySelector('.layer')) { quoteStatus.textContent = 'הוסיפו לפחות רכיב אחד לעיצוב לפני בקשת הצעת מחיר.'; return; }
  button.disabled = true;
  quoteStatus.textContent = 'מכינים את ההדמיה…';
  try {
    const blob = await designBlob(await exportDesignCanvas());
    downloadDesign(blob);
    window.location.href = quoteMailto;
    quoteStatus.textContent = '';
    alert('ההדמיה הורדה. פתחנו עבורכם אימייל מוכן — מלאו בו שם, טלפון ועיר מגורים, צרפו את הקובץ שהורד ושלחו.');
  } catch {
    quoteStatus.textContent = 'לא הצלחנו להכין את ההדמיה. נסו שוב או פנו דרך יצירת הקשר באתר.';
  } finally {
    button.disabled = false;
  }
});

// The catalogue uses a direct PDF link in the HTML.

// Guided choices use the existing layers, history and draft format.

canvasEl.classList.add('advanced-open');
function guidedChange(change) {
  pushUndo();
  isRebuilding = true;
  try { change(); } finally { isRebuilding = false; }
  updateEmptyHint();
  scheduleDraftSave();
  syncGuidedChoices();
}
function ensureGuidedSquare() {
  let shape = canvasEl.querySelector('.layer[data-type="shape"]');
  if (!shape) {
    shape = addShape('square');
    if (frameLayerEl) {
      const kind = frameLayerEl.querySelector('.layer-frame').className.match(/frame-(w+)/)[1];
      frameLayerEl.remove();
      frameLayerEl = null;
      addFrame(kind);
    }
  }
  return shape;
}
function guidedModelSource(button) {
  return button.querySelector('img').getAttribute('src');
}
function setGuidedModel(button) {
  stopCarving();
  const kind = button.dataset.model === 'jerusalem-rectangular' ? 'rect' : 'square';
  let shape = canvasEl.querySelector('.layer[data-type="shape"]');
  if (shape && shape.dataset.shapeKind !== kind) {
    shape.remove();
    shape = addShape(kind);
    if (frameLayerEl) {
      const frameKind = frameLayerEl.querySelector('.layer-frame').className.match(/frame-(\w+)/)[1];
      frameLayerEl.remove();
      frameLayerEl = null;
      addFrame(frameKind);
    }
  }
  shape ||= kind === 'square' ? ensureGuidedSquare() : addShape(kind);
  canvasEl.querySelectorAll('.layer[data-type="painting"]').forEach(layer => layer.remove());
  shape.querySelector('.layer-shape').style.background = '';
  addPainting(guidedModelSource(button));
  refreshTextRelief();
  animateShapeCarving(shape);
}
function fitGuidedPainting(layer, img) {
  if (!layer.isConnected || !img.naturalWidth) return;
  const w = canvasEl.clientWidth, h = canvasEl.clientHeight;
  const shape = canvasEl.querySelector('.layer[data-type="shape"]');
  const bounds = shape ? {
    left: parseFloat(shape.style.left), top: parseFloat(shape.style.top),
    width: parseFloat(shape.style.width), height: parseFloat(shape.style.height)
  } : { left: 0, top: 0, width: w, height: h };
  const ratio = img.naturalWidth / img.naturalHeight;
  const isModel = layer.classList.contains('model-surface');
  const isStretchable = /\/images\/models\/empty-square-model\.jpg$/.test(img.src);
  const maxWidth = isModel ? Math.min(bounds.width, w) : bounds.width;
  const maxHeight = isModel ? Math.min(bounds.height, h) : bounds.height;
  const width = isStretchable ? maxWidth : Math.min(maxWidth, maxHeight * ratio);
  const height = isStretchable ? maxHeight : width / ratio;
  let left = bounds.left + (bounds.width - width) / 2;
  let top = bounds.top + (bounds.height - height) / (isModel ? 2 : 1);
  if (isModel) {
    left = Math.max(0, Math.min(left, w - width));
    top = Math.max(0, Math.min(top, h - height));
  }
  Object.assign(layer.style, { width: width + 'px', height: height + 'px', left: left + 'px', top: top + 'px' });
  if (isModel) refreshTextRelief();
  scheduleDraftSave();
}
function fitPaintingsToShape() {
  canvasEl.querySelectorAll('.layer[data-type="painting"]').forEach(layer => {
    const img = layer.querySelector('img');
    if (img) fitGuidedPainting(layer, img);
  });
}
function syncGuidedChoices() {
  const shape = canvasEl.querySelector('.layer[data-type="shape"]');
  const upload = document.getElementById('designer-upload');
  upload.disabled = false;
  upload.closest('label').classList.remove('is-disabled');
  document.querySelectorAll('[data-shape]').forEach(button => button.setAttribute('aria-pressed', String(Boolean(shape && shape.dataset.shapeKind === button.dataset.shape))));
  const painting = canvasEl.querySelector('.layer[data-type="painting"] img');
  document.querySelectorAll('[data-model]').forEach(button => {
    button.disabled = false;
    button.setAttribute('aria-pressed', String(Boolean(painting && painting.src.endsWith("/" + guidedModelSource(button)))));
  });
  const frame = canvasEl.querySelector('.layer-frame');
  document.querySelectorAll('[data-frame]').forEach(button => {
    button.setAttribute('aria-pressed', String(Boolean(frame && frame.classList.contains(`frame-${button.dataset.frame}`))));
  });
}
document.querySelectorAll('[data-model]').forEach(button => button.addEventListener('click', () => guidedChange(() => setGuidedModel(button))));
document.querySelectorAll('[data-frame]').forEach(button => button.addEventListener('click', () => guidedChange(() => {
  if (button.getAttribute('aria-pressed') === 'true') {
    canvasEl.querySelectorAll('.layer[data-type="frame"]').forEach(layer => layer.remove());
    frameLayerEl = null;
  } else addFrame(button.dataset.frame);
})));
// Hammer carving animation: disabled on request (code kept for later). Set to true to re-enable.
const ENABLE_CARVING_ANIMATION = false;
let stopCarving = () => {};
let carvingSequence = 0;
function animateShapeCarving(shape) {
  stopCarving();
  if (!ENABLE_CARVING_ANIMATION || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !shape?.isConnected) return;
  const wall = canvasEl.closest('.designer-wall-preview');
  if (!wall || !shape.animate) return;
  const wallBox = wall.getBoundingClientRect();
  const box = shape.getBoundingClientRect();
  const overlay = document.createElement('div');
  overlay.className = 'carving-scene';
  overlay.setAttribute('aria-hidden', 'true');
  Object.assign(overlay.style, {
    left: `${(box.left - wallBox.left) / wallBox.width * 100}%`,
    top: `${(box.top - wallBox.top) / wallBox.height * 100}%`,
    width: `${box.width / wallBox.width * 100}%`,
    height: `${box.height / wallBox.height * 100}%`
  });
  const handFilterId = `hand-white-cleanup-${carvingSequence + 1}`;
  overlay.innerHTML = `<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs><filter id="${handFilterId}" color-interpolation-filters="sRGB"><feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1 -1 -1 0 3"/><feComponentTransfer><feFuncA type="discrete" tableValues="0 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1"/></feComponentTransfer><feComposite in="SourceGraphic" operator="in"/></filter></defs></svg><div class="carving-tool"><img class="carving-swing" src="images/carving-hand-photo.png" alt="" draggable="false" width="340" height="321" style="filter:url(#${handFilterId})"></div>`;
  wall.appendChild(overlay);
  const tool = overlay.querySelector('.carving-tool');
  const swing = overlay.querySelector('.carving-swing');
  const inner = shape.querySelector('.layer-shape');
  const originalClip = inner.style.clipPath;
  const painting = canvasEl.querySelector('.layer[data-type="painting"] img');
  const paintingAnimation = painting?.animate([
    { opacity: 0, offset: 0 },
    { opacity: 0, offset: .48 },
    { opacity: 1, offset: 1 }
  ], { duration: 3100, fill: 'both' });
  const clipId = `carving-reveal-${++carvingSequence}`;
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  defs.setAttribute('width', '0');
  defs.setAttribute('height', '0');
  defs.innerHTML = `<defs><clipPath id="${clipId}" clipPathUnits="objectBoundingBox"></clipPath></defs>`;
  overlay.appendChild(defs);
  const clip = defs.querySelector('clipPath');
  inner.style.clipPath = `url(#${clipId})`;
  const animations = [];
  let frameId;
  let stopped = false;
  const clean = () => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frameId);
    animations.forEach(animation => animation.cancel());
    paintingAnimation?.cancel();
    inner.style.clipPath = originalClip;
    overlay.remove();
    if (stopCarving === clean) stopCarving = () => {};
  };
  stopCarving = clean;
  const duration = 3100;
  const strikes = [[.23,.2],[.7,.22],[.73,.5],[.27,.5],[.25,.8],[.72,.8]];
  tool.style.left = `${strikes[0][0] * 100}%`;
  tool.style.top = `${strikes[0][1] * 100}%`;
  let nextStrike = 0;
  let nextImpact = 0;
  const started = performance.now();
  function tick(now) {
    if (stopped) return;
    if (!shape.isConnected) { clean(); return; }
    const elapsed = now - started;
    if (nextStrike < strikes.length && elapsed >= nextStrike * 470) {
      const [x,y] = strikes[nextStrike++];
      tool.style.left = `${x * 100}%`;
      tool.style.top = `${y * 100}%`;
      animations.push(swing.animate([
        { transform: 'rotate(0deg)' },
        { transform: 'rotate(-18deg)', offset: .42, easing: 'cubic-bezier(.6,0,.9,.4)' },
        { transform: 'rotate(3deg)', offset: .72 },
        { transform: 'rotate(-4deg)', offset: .85 },
        { transform: 'rotate(0deg)' }
      ], { duration: 350, delay: 90, easing: 'ease-in-out' }));
    }
    if (nextImpact < strikes.length && elapsed >= nextImpact * 470 + 342) {
      const [x,y] = strikes[nextImpact++];
      const patch = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
      const vertices = Array.from({length: 20}, (_, i) => {
        const angle = i / 20 * Math.PI * 2;
        const radius = .38 + (i % 3) * .026;
        return `${x + Math.cos(angle) * radius},${y + Math.sin(angle) * radius}`;
      });
      patch.setAttribute('points', vertices.join(' '));
      clip.appendChild(patch);
      for (let i = 0; i < 7; i++) {
        const chip = document.createElement('span');
        chip.className = 'carving-chip';
        chip.style.left = `${x * 100}%`;
        chip.style.top = `${y * 100}%`;
        overlay.appendChild(chip);
        const flight = chip.animate([
          { transform: 'translate(0,0) rotate(0deg)', opacity: 0 },
          { opacity: .85, offset: .12 },
          { transform: `translate(${(i-3)*7}px, ${-8-i*2}px) rotate(${i*17}deg)`, opacity: .7, offset: .25 },
          { transform: `translate(${(i-3)*13}px, ${48+i*8}px) rotate(${i*65}deg)`, opacity: 0 }
        ], { duration: 520, fill: 'both', easing: 'ease-in' });
        animations.push(flight);
        flight.finished.then(() => chip.remove()).catch(() => {});
      }
    }
    if (elapsed >= duration) { clean(); return; }
    frameId = requestAnimationFrame(tick);
  }
  frameId = requestAnimationFrame(tick);
}
// Interrupt decorative motion immediately when the user edits or leaves the canvas.
canvasEl.addEventListener('pointerdown', () => stopCarving(), { capture: true });
window.addEventListener('resize', () => stopCarving());
document.addEventListener('visibilitychange', () => { if (document.hidden) stopCarving(); });
['designer-clear'].forEach(id => {
  document.getElementById(id)?.addEventListener('click', () => stopCarving(), { capture: true });
});
document.querySelectorAll('[data-shape]').forEach(button => button.addEventListener('click', () => guidedChange(() => {
  stopCarving();
  const oldShape = canvasEl.querySelector('.layer[data-type="shape"]');
  if (oldShape) oldShape.remove();
  const shape = addShape(button.dataset.shape);
  fitPaintingsToShape();
  if (frameLayerEl) {
    const kind = frameLayerEl.querySelector('.layer-frame').className.match(/frame-(\w+)/)[1];
    frameLayerEl.remove();
    frameLayerEl = null;
    addFrame(kind);
  }
  animateShapeCarving(shape);
})));
new MutationObserver(syncGuidedChoices).observe(canvasEl, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['src', 'class'] });
ensureFrameSpacing();


const wallUpload = document.getElementById('designer-wall-upload');
const wallRemove = document.getElementById('designer-wall-remove');
const wallStatus = document.getElementById('designer-wall-status');
const wallAdjust = document.getElementById('designer-wall-adjust');
const wallZoom = document.getElementById('designer-wall-zoom');
const WALL_ZOOM_MIN = .5, WALL_ZOOM_MAX = 3;
let wallSizeRequest = 0;
function setWallPhoto(image, view) {
  wallPhoto = image;
  wallView = {
    zoom: Number.isFinite(view?.zoom) ? view.zoom : WALL_DEFAULT_VIEW.zoom,
    cx: Number.isFinite(view?.cx) ? view.cx : WALL_DEFAULT_VIEW.cx,
    cy: Number.isFinite(view?.cy) ? view.cy : WALL_DEFAULT_VIEW.cy
  };
  wallSize = null;
  canvasEl.style.backgroundImage = image ? `url("${image}")` : '';
  canvasEl.style.backgroundSize = '';
  canvasEl.style.backgroundPosition = '';
  canvasEl.style.backgroundRepeat = '';
  wallRemove.hidden = !image;
  wallAdjust.hidden = !image;
  updateWallMode();
  if (!image) return;
  const request = ++wallSizeRequest;
  const probe = new Image();
  probe.onload = () => {
    if (request !== wallSizeRequest || wallPhoto !== image) return;
    wallSize = { w: probe.naturalWidth, h: probe.naturalHeight };
    renderWall();
  };
  probe.src = image;
}
// Where the photo sits in a box of cw × ch. It always covers the box when enlarged and stays inside it when shrunk.
function wallRect(cw, ch, size = wallSize) {
  const scale = Math.max(cw / size.w, ch / size.h) * wallView.zoom;
  const w = size.w * scale, h = size.h * scale;
  const clamp = (value, span, box) => Math.max(Math.min(0, box - span), Math.min(Math.max(0, box - span), value));
  return { w, h, left: clamp(wallView.cx * cw - w / 2, w, cw), top: clamp(wallView.cy * ch - h / 2, h, ch) };
}
function renderWall() {
  wallZoom.value = Math.round(wallView.zoom * 100);
  const cw = canvasEl.clientWidth, ch = canvasEl.clientHeight;
  if (!wallPhoto || !wallSize || !cw || !ch) return;
  const r = wallRect(cw, ch);
  wallView.cx = (r.left + r.w / 2) / cw;
  wallView.cy = (r.top + r.h / 2) / ch;
  canvasEl.style.backgroundSize = `${r.w}px ${r.h}px`;
  canvasEl.style.backgroundPosition = `${r.left}px ${r.top}px`;
  canvasEl.style.backgroundRepeat = 'no-repeat';
}
function updateWallMode() {
  canvasEl.classList.toggle('moving-wall', Boolean(wallPhoto) && designStep === 0);
}
function setWallZoom(zoom) {
  wallView.zoom = Math.max(WALL_ZOOM_MIN, Math.min(WALL_ZOOM_MAX, zoom));
  renderWall();
}
function finishWallChange() {
  scheduleDraftSave();
}
new ResizeObserver(() => renderWall()).observe(canvasEl);

let wallZoomEditing = false;
wallZoom.addEventListener('input', () => {
  if (!wallZoomEditing) { pushUndo(); wallZoomEditing = true; }
  setWallZoom(wallZoom.value / 100);
});
wallZoom.addEventListener('change', () => { wallZoomEditing = false; finishWallChange(); });
[['designer-wall-zoom-in', 1.15], ['designer-wall-zoom-out', 1 / 1.15]].forEach(([id, factor]) => {
  document.getElementById(id).addEventListener('click', () => {
    pushUndo();
    setWallZoom(wallView.zoom * factor);
    finishWallChange();
  });
});
document.getElementById('designer-wall-reset').addEventListener('click', () => {
  pushUndo();
  wallView = { ...WALL_DEFAULT_VIEW };
  renderWall();
  finishWallChange();
});

// In the wall step, dragging the preview moves the photo and pinching (or the mouse wheel) resizes it.
const wallPointers = new Map();
let wallGesture = null;
function startWallGesture() {
  const points = [...wallPointers.values()];
  wallGesture = { cx: wallView.cx, cy: wallView.cy, zoom: wallView.zoom, x: points[0].x, y: points[0].y };
  if (points.length > 1) wallGesture.distance = Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y) || 1;
}
canvasEl.addEventListener('pointerdown', event => {
  if (!canvasEl.classList.contains('moving-wall') || !wallSize) return;
  event.preventDefault();
  if (!wallPointers.size) pushUndo();
  canvasEl.setPointerCapture(event.pointerId);
  wallPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  startWallGesture();
});
canvasEl.addEventListener('pointermove', event => {
  if (!wallPointers.has(event.pointerId) || !wallGesture) return;
  wallPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  const points = [...wallPointers.values()];
  if (points.length > 1 && wallGesture.distance) {
    const distance = Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y);
    setWallZoom(wallGesture.zoom * distance / wallGesture.distance);
    return;
  }
  wallView.cx = wallGesture.cx + (points[0].x - wallGesture.x) / canvasEl.clientWidth;
  wallView.cy = wallGesture.cy + (points[0].y - wallGesture.y) / canvasEl.clientHeight;
  renderWall();
});
function endWallPointer(event) {
  if (!wallPointers.delete(event.pointerId)) return;
  if (wallPointers.size) startWallGesture();
  else { wallGesture = null; finishWallChange(); }
}
canvasEl.addEventListener('pointerup', endWallPointer);
canvasEl.addEventListener('pointercancel', endWallPointer);
let wallWheelTimer;
canvasEl.addEventListener('wheel', event => {
  if (!canvasEl.classList.contains('moving-wall') || !wallSize) return;
  event.preventDefault();
  if (!wallWheelTimer) pushUndo();
  clearTimeout(wallWheelTimer);
  wallWheelTimer = setTimeout(() => { wallWheelTimer = null; finishWallChange(); }, 400);
  setWallZoom(wallView.zoom * (event.deltaY < 0 ? 1.08 : 1 / 1.08));
}, { passive: false });
canvasEl.addEventListener('keydown', event => {
  if (event.target !== canvasEl || !canvasEl.classList.contains('moving-wall') || !wallSize) return;
  const direction = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
  if (!direction && !['+', '=', '-'].includes(event.key)) return;
  event.preventDefault();
  pushUndo();
  if (direction) {
    wallView.cx += direction[0] * .02;
    wallView.cy += direction[1] * .02;
    renderWall();
  } else setWallZoom(wallView.zoom * (event.key === '-' ? 1 / 1.1 : 1.1));
  finishWallChange();
});
let wallRequest = 0;
wallUpload.addEventListener('change', async () => {
  const file = wallUpload.files[0];
  if (!file) return;
  wallUpload.value = '';
  const request = ++wallRequest;
  const url = URL.createObjectURL(file);
  wallStatus.textContent = 'טוען תמונת קיר…';
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (request !== wallRequest) return;
    const photo = document.createElement('canvas');
    const scale = Math.min(1, 1440 / Math.max(image.width, image.height));
    photo.width = Math.max(1, Math.round(image.width * scale));
    photo.height = Math.max(1, Math.round(image.height * scale));
    const ctx = photo.getContext('2d');
    ctx.fillStyle = '#eee4d5';
    ctx.fillRect(0, 0, photo.width, photo.height);
    ctx.drawImage(image, 0, 0, photo.width, photo.height);
    pushUndo();
    setWallPhoto(photo.toDataURL('image/jpeg', .86));
    scheduleDraftSave();
    wallStatus.textContent = 'תמונת הקיר נוספה להדמיה.';
  } catch {
    if (request === wallRequest) wallStatus.textContent = 'לא הצלחנו לפתוח את התמונה. נסו קובץ JPG או PNG.';
  } finally {
    URL.revokeObjectURL(url);
  }
});
wallRemove.addEventListener('click', () => {
  ++wallRequest;
  pushUndo();
  setWallPhoto(null);
  scheduleDraftSave();
  wallStatus.textContent = 'הקיר הרגיל חזר להדמיה.';
  wallUpload.focus();
});

const stepButtons = [...document.querySelectorAll('[data-design-step]')];
const nextDesignStep = document.getElementById('design-next');
const nextLabels = [
  'ממשיכים לבחירת דגם',
  'ממשיכים לבחירת כיתוב',
  'ממשיכים לבחירת מסגרת'
];
let designStep = 0;
let lastVisitedStep = 0;
function showDesignStep(index, focusHeading = true) {
  designStep = index;
  lastVisitedStep = Math.max(lastVisitedStep, index);
  updateWallMode();
  stepButtons.forEach((button, step) => {
    button.disabled = step > lastVisitedStep;
    if (step === index) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
    document.getElementById(button.getAttribute('aria-controls')).hidden = step !== index;
  });
  nextDesignStep.hidden = index === stepButtons.length - 1;
  document.getElementById('config-send').hidden = index !== stepButtons.length - 1;
  nextDesignStep.firstElementChild.textContent = nextLabels[index] || '';
  if (focusHeading) document.querySelector(`#design-step-${index} h3`).focus();
}
stepButtons.forEach((button, index) => button.addEventListener('click', () => showDesignStep(index)));
nextDesignStep.addEventListener('click', () => {
  if (designStep < stepButtons.length - 1) showDesignStep(designStep + 1);
});

const arrowMoves = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

// ---- Text: typed in the panel field, shown live on the wall, moved by dragging ----
const textInput = document.getElementById('designer-text-input');
const addLineButton = document.getElementById('designer-add-line');
let editingTextLayer = null;
let textTyping = false;
const textMeasure = document.createElement('canvas').getContext('2d');
// Keep the text box as wide as its words, centred where it was.
function fitTextLayer(layer) {
  const inner = layer.querySelector('.layer-text');
  const fontSize = parseFloat(inner.style.fontSize) || 24;
  textMeasure.font = `700 ${fontSize}px "David Libre", "Frank Ruhl Libre", serif`;
  const height = layer.offsetHeight;
  const width = Math.min(canvasEl.clientWidth, Math.max(height * 1.5, textMeasure.measureText(inner.textContent).width + fontSize));
  const centre = parseFloat(layer.style.left) + layer.offsetWidth / 2;
  layer.style.width = width + 'px';
  layer.style.left = Math.max(0, Math.min(canvasEl.clientWidth - width, centre - width / 2)) + 'px';
}
// A new line goes under the last line of text, or under the model (above it if there is no room).
function newTextGeometry() {
  const w = canvasEl.clientWidth, h = canvasEl.clientHeight;
  const height = Math.max(40, h * .11);
  const lines = [...canvasEl.querySelectorAll('.layer[data-type="text"]')].filter(layer => layer !== editingTextLayer);
  const last = lines[lines.length - 1];
  const base = canvasEl.querySelector('.layer[data-type="frame"]') || canvasEl.querySelector('.layer[data-type="shape"]');
  let top = (h - height) / 2;
  if (last) top = parseFloat(last.style.top) + last.offsetHeight + 4;
  else if (base) {
    const baseTop = parseFloat(base.style.top), baseBottom = baseTop + base.offsetHeight;
    if (baseBottom + 30 + height <= h) top = baseBottom + 30;
    else if (baseTop - 8 - height >= 0) top = baseTop - 8 - height;
    else top = baseTop + (base.offsetHeight - height) / 2;
  }
  top = Math.max(0, Math.min(h - height, top));
  return { left: w / 4, top, width: w / 2, height };
}
function bindTextField(layer) {
  editingTextLayer = layer;
  textInput.value = layer ? layer.querySelector('.layer-text').textContent : '';
  textTyping = false;
  addLineButton.disabled = !textInput.value.trim();
}
function editTextInPanel(layer) {
  if (designStep !== 2) showDesignStep(2, false);
  setActiveLayer(layer);
  bindTextField(layer);
  textInput.focus();
}
textInput.addEventListener('input', () => {
  if (!textTyping) { pushUndo(); textTyping = true; }
  const text = textInput.value;
  if (editingTextLayer && !editingTextLayer.isConnected) editingTextLayer = null;
  isRebuilding = true;
  try {
    if (!text.trim()) {
      if (editingTextLayer) {
        if (editingTextLayer === activeLayerEl) activeLayerEl = null;
        editingTextLayer.remove();
        editingTextLayer = null;
      }
    } else {
      if (!editingTextLayer) {
        editingTextLayer = addText('', 'carve', newTextGeometry());
        setActiveLayer(editingTextLayer);
      }
      editingTextLayer.querySelector('.layer-text').textContent = text;
      fitTextLayer(editingTextLayer);
      updateTextRelief(editingTextLayer);
    }
  } finally { isRebuilding = false; }
  addLineButton.disabled = !text.trim();
  updateEmptyHint();
  scheduleDraftSave();
});
textInput.addEventListener('change', () => { textTyping = false; });
textInput.addEventListener('keydown', event => {
  if (event.key === 'Enter') { event.preventDefault(); textInput.blur(); }
});
addLineButton.addEventListener('click', () => {
  bindTextField(null);
  setActiveLayer(null);
  textInput.focus();
});
// Choosing a line on the wall loads it into the field.
canvasEl.addEventListener('pointerdown', event => {
  const layer = event.target.closest?.('.layer[data-type="text"]');
  if (layer && !event.target.closest('.layer-del')) bindTextField(layer);
});
canvasEl.addEventListener('focusin', event => {
  if (event.target.matches?.('.layer[data-type="text"]')) bindTextField(event.target);
});

showDesignStep(0, false);

(function loadDraftOnStart() {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null"); } catch (err) { saved = null; }
  if (saved && Array.isArray(saved) && saved.length) {
    rebuildCanvas(saved);
  }
})();

// Reveal gallery works gently as they enter the viewport.
const galleryGrid = document.querySelector('.featured-gallery .gallery-grid');
if (galleryGrid) {
  const galleryItems = [...galleryGrid.querySelectorAll('.gallery-item')];
  galleryItems.forEach((item, index) => {
    item.style.setProperty('--gallery-delay', `${(index % 3) * 90}ms`);
  });
  galleryGrid.classList.add('gallery-animate-ready');
  if ('IntersectionObserver' in window) {
    const galleryObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.14 });
    galleryItems.forEach((item) => galleryObserver.observe(item));
  } else {
    galleryItems.forEach((item) => item.classList.add('is-visible'));
  }
}
syncGuidedChoices();

const processSection = document.querySelector('.how-it-works');
if (processSection) {
  const processItems = [...processSection.querySelectorAll('.process-steps li')];
  processItems.forEach((item, index) => item.style.setProperty('--process-delay', `${index * 110}ms`));
  processSection.classList.add('process-motion-ready');
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if ('IntersectionObserver' in window) {
      const processObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          processItems.forEach((item) => item.classList.add('is-visible'));
          observer.disconnect();
        });
      }, { threshold: .2 });
      processObserver.observe(processSection);
    } else {
      processItems.forEach((item) => item.classList.add('is-visible'));
    }
  }));
}

// Scroll reveal: each part of the page enters with its own gentle movement as it comes into view.
(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const plan = [
    ['#about-me .about-me-text', 'start'],
    ['#about-me .video-thumb', 'end'],
    ['#gallery .section-head', 'up'],
    ['#catalog .catalog-card', 'zoom'],
    ['#how-it-works .catalog-process-visual', 'up'],
    ['#customize .section-head', 'up'],
    ['#customize .designer', 'rise'],
    ['#halacha .container > *', 'up'],
    ['#recommendations .section-head', 'up'],
    ['#recommendations .testimonials-grid', 'zoom'],
    ['#contact .contact-layout > *', 'up']
  ];
  const items = [];
  plan.forEach(([selector, kind]) => {
    document.querySelectorAll(selector).forEach((el, i) => {
      if (el.dataset.reveal) return;
      el.dataset.reveal = kind;
      el.style.setProperty('--reveal-delay', `${Math.min(i, 4) * 140}ms`);
      items.push(el);
    });
  });
  if (!items.length) return;
  document.documentElement.classList.add('reveal-on');
  // Check positions on scroll (throttled to animation frames) so nothing can stay hidden.
  let pending = items.slice();
  let queued = false;
  function check() {
    queued = false;
    const limit = window.innerHeight * 0.94;
    pending = pending.filter((el) => {
      const box = el.getBoundingClientRect();
      if (box.top < limit && box.bottom > 0) { el.classList.add('is-revealed'); return false; }
      if (box.bottom <= 0) { el.classList.add('is-revealed'); return false; } // already scrolled past
      return true;
    });
    if (!pending.length) { window.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule); }
  }
  function schedule() { if (!queued) { queued = true; requestAnimationFrame(check); setTimeout(() => { if (queued) check(); }, 120); } }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('load', check);
  check();
  setTimeout(check, 400);
})();
