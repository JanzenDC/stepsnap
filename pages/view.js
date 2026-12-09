// Screenshot with highlight and zoom. Also copied into the exported HTML.
export function makeShot(step, canPress) {
  const frame = document.createElement('div');
  frame.className = 'shot';
  frame.style.aspectRatio = step.ratio;
  const inner = document.createElement('div');
  inner.className = 'inner';
  const img = document.createElement('img');
  img.src = step.image;
  img.alt = step.text;
  const mark = document.createElement('div');
  mark.className = 'mark';
  const b = step.box;
  Object.assign(mark.style, { left: b.x * 100 + '%', top: b.y * 100 + '%', width: b.w * 100 + '%', height: b.h * 100 + '%' });
  inner.append(img, mark);
  frame.append(inner);

  let zoomed = step.zoom;
  const draw = () => {
    // Zoom up to 2.2x, less when the clicked element is large.
    const s = zoomed ? Math.max(1, Math.min(2.2, 0.8 / Math.max(b.w, b.h))) : 1;
    const shift = (c) => Math.min(0, Math.max(1 - s, 0.5 - s * c)) * 100 + '%';
    inner.style.transform = `translate(${shift(b.x + b.w / 2)}, ${shift(b.y + b.h / 2)}) scale(${s})`;
    inner.style.setProperty('--s', s);
    frame.style.cursor = canPress() ? (zoomed ? 'zoom-out' : 'zoom-in') : 'default';
  };
  frame.onclick = () => {
    if (!canPress()) return;
    zoomed = !zoomed;
    draw();
  };
  frame.redraw = draw;
  draw();
  return frame;
}
