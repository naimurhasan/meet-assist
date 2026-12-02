(function (root) {
  const BOX = [
    'display:flex;flex-direction:column;gap:6px;padding:8px;border-radius:10px',
    'background:#202124;border:2px solid transparent;cursor:pointer;width:260px',
    "color:#e8eaed;font:500 13px/1.3 'Google Sans',system-ui,sans-serif",
  ].join(';');

  function create(source, index, active, onPick) {
    const item = document.createElement('div');
    item.style.cssText = BOX;
    if (active) item.style.borderColor = '#8ab4f8';

    const video = document.createElement('video');
    video.autoplay = true;
    video.muted = true;
    video.playsInline = true;
    video.srcObject = source.stream;
    video.style.cssText = 'width:100%;aspect-ratio:16/9;object-fit:contain;background:#000;border-radius:6px';
    video.play().catch(() => {});

    const label = document.createElement('div');
    label.textContent = `${index + 1}. ${source.name}`;
    label.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap';

    const meta = document.createElement('div');
    meta.textContent = `${source.size} · ${source.kind}`;
    meta.style.cssText = 'color:#9aa0a6;font-size:12px';

    item.append(video, label, meta);
    item.addEventListener('click', () => onPick(source));
    item.__video = video;
    return item;
  }

  root.MACard = { create };
})(window);
