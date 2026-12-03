// The little flip book, the reading glass and the wax seal on the Wordlore page.
(() => {
  const sounds = ['media/flip1.m4a', 'media/flip2.m4a'].map((src) => Object.assign(new Audio(src), { volume: 0.35, preload: 'auto' }));
  let soundIndex = 0;
  const flip = () => { const s = sounds[soundIndex++ % sounds.length]; s.currentTime = 0; s.play().catch(() => {}); };

  // --- the film: muted autoplay, with a button to hear it
  const film = document.getElementById('film');
  const soundButton = document.getElementById('sound');
  soundButton.addEventListener('click', () => {
    film.muted = !film.muted;
    if (!film.muted) { film.currentTime = 0; film.play(); }
    soundButton.textContent = film.muted ? '♪ sound on' : '♪ sound off';
  });

  // --- the book: leaves hinged at the left; click/tap or drag to turn
  const book = document.getElementById('book');
  const leaves = [...book.querySelectorAll('.leaf')].sort((a, b) => a.dataset.n - b.dataset.n); // top leaf first
  leaves.forEach((leaf, i) => (leaf.style.zIndex = String(leaves.length - i)));
  let turned = 0; // leaves turned so far
  const angle = (leaf, deg) => {
    leaf.style.transform = `rotateY(${deg}deg)`;
    leaf.style.setProperty('--shade', String(Math.sin((Math.abs(deg) / 180) * Math.PI) * 0.9));
  };
  const settle = (leaf, isTurned) => {
    leaf.classList.remove('dragging');
    angle(leaf, isTurned ? -180 : 0);
    setTimeout(() => leaf.style.setProperty('--shade', '0'), 750);
    leaf.style.zIndex = isTurned ? String(10 + leaves.indexOf(leaf)) : String(leaves.length - leaves.indexOf(leaf));
  };
  const next = () => { if (turned < leaves.length) { const l = leaves[turned++]; l.style.zIndex = '50'; settle(l, true); flip(); } };
  const prev = () => { if (turned > 0) { const l = leaves[--turned]; l.style.zIndex = '50'; settle(l, false); flip(); } };

  let drag = null;
  book.addEventListener('pointerdown', (e) => {
    const r = book.getBoundingClientRect();
    const forward = e.clientX - r.left > r.width * 0.5;
    const leaf = forward ? leaves[turned] : leaves[turned - 1];
    if (!leaf) return;
    drag = { x: e.clientX, r, forward, leaf, moved: false };
    leaf.classList.add('dragging'); leaf.style.zIndex = '50';
    book.setPointerCapture(e.pointerId);
  });
  book.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 6) drag.moved = true;
    const p = Math.max(0, Math.min(1, (drag.forward ? -dx : dx) / drag.r.width));
    angle(drag.leaf, drag.forward ? -180 * p : -180 * (1 - p));
  });
  const release = (e) => {
    if (!drag) return;
    const { leaf, forward, moved, x, r } = drag;
    drag = null;
    const p = moved ? Math.abs(e.clientX - x) / r.width : 1; // a plain tap turns the page
    if (p > 0.25) { if (forward) { turned++; settle(leaf, true); } else { turned--; settle(leaf, false); } flip(); }
    else settle(leaf, !forward);
  };
  book.addEventListener('pointerup', release);
  book.addEventListener('pointercancel', release);
  book.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') next(); if (e.key === 'ArrowLeft') prev(); });
  book.tabIndex = 0;

  // --- the reading glass over the small print
  const fine = document.getElementById('fine');
  const lens = document.getElementById('lens');
  const view = document.getElementById('lensView');
  const text = document.getElementById('fineText');
  const ZOOM = 2.4;
  view.innerHTML = text.innerHTML;
  const fit = () => { view.style.width = text.offsetWidth + 'px'; };
  fit(); addEventListener('resize', fit);
  const move = (clientX, clientY) => {
    const r = fine.getBoundingClientRect();
    const t = text.getBoundingClientRect();
    const x = clientX - r.left, y = clientY - r.top;
    const R = lens.offsetWidth / 2;
    lens.style.left = x - R + 'px'; lens.style.top = y - R + 'px';
    const px = clientX - t.left, py = clientY - t.top; // the point under the glass, in the text
    view.style.transform = `translate(${R - 8 - px * ZOOM}px, ${R - 8 - py * ZOOM}px) scale(${ZOOM})`;
  };
  fine.addEventListener('pointermove', (e) => move(e.clientX, e.clientY));
  fine.addEventListener('pointerdown', (e) => { fine.classList.add('touching'); move(e.clientX, e.clientY); });
  fine.addEventListener('pointerup', () => fine.classList.remove('touching'));
  fine.addEventListener('pointerleave', () => fine.classList.remove('touching'));
  // start with the glass resting on the page, so it's visible before anyone moves over it
  requestAnimationFrame(() => { const r = fine.getBoundingClientRect(); move(r.left + r.width * 0.35, r.top + r.height * 0.45); });

  // --- the wax seal
  const sealed = document.getElementById('sealed');
  const crack = new Audio('media/cover.m4a'); crack.volume = 0.4;
  document.getElementById('seal').addEventListener('click', () => {
    if (sealed.classList.contains('open')) return;
    sealed.classList.add('open');
    crack.play().catch(() => {});
  });
})();
