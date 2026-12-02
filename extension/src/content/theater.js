(function (root) {
  const { collect, pick } = root.MASources;
  const GRACE_MS = 8000;

  let stage = null;
  let currentId = null;
  let locked = false;
  let missingSince = 0;
  let watcher = null;
  let hideAt = null;

  function build() {
    const node = document.createElement('div');
    node.style.cssText = 'position:fixed;inset:0;background:#000;z-index:2147483646';

    const video = document.createElement('video');
    video.autoplay = true;
    video.muted = true;
    video.playsInline = true;
    video.style.cssText = 'width:100%;height:100%;object-fit:contain;background:#000;display:block';

    const toast = document.createElement('div');
    toast.style.cssText = [
      'position:absolute;top:18px;left:50%;transform:translateX(-50%)',
      'padding:8px 16px;border-radius:999px;background:rgba(32,33,36,0.92);color:#e8eaed',
      "font:500 13px/1 'Google Sans',system-ui,sans-serif;pointer-events:none",
      'opacity:0;transition:opacity .25s',
    ].join(';');

    node.append(video, toast);
    node.__video = video;
    node.__toast = toast;
    return node;
  }

  function flash(text) {
    if (!stage) return;
    stage.__toast.textContent = text;
    stage.__toast.style.opacity = '1';
    clearTimeout(hideAt);
    hideAt = setTimeout(() => {
      if (stage) stage.__toast.style.opacity = '0';
    }, 2600);
  }

  function show(source, total) {
    currentId = source.id;
    missingSince = 0;
    if (stage.__video.srcObject !== source.stream) stage.__video.srcObject = source.stream;
    stage.__video.play().catch(() => {});
    const suffix = locked ? 'locked' : `auto · Alt+G to choose (${total})`;
    flash(`${source.name} · ${source.size} ${source.kind} · ${suffix}`);
  }

  function tick() {
    if (!stage) return;
    const list = collect();
    if (!list.length) return;
    const match = list.find((item) => item.id === currentId);

    if (match) {
      missingSince = 0;
      if (stage.__video.srcObject !== match.stream) stage.__video.srcObject = match.stream;
      return;
    }

    if (locked) {
      missingSince = missingSince || Date.now();
      if (Date.now() - missingSince < GRACE_MS) return;
      locked = false;
      flash('locked source ended — picking automatically');
    }

    show(pick(list, null), list.length);
  }

  function goFullscreen() {
    if (document.fullscreenElement === stage) return;
    const attempt = stage.requestFullscreen
      ? stage.requestFullscreen({ navigationUI: 'hide' })
      : Promise.reject(new Error('requestFullscreen unavailable'));

    attempt.catch((first) =>
      document.documentElement.requestFullscreen().catch((second) => {
        console.warn('[meet-assist] fullscreen refused', first, second);
        flash(`fullscreen refused: ${first.message || first.name} — press F11`);
      }),
    );
  }

  function openPicker() {
    if (!stage) return false;
    const count = root.MAPicker.open(stage, currentId, (id) => {
      const source = collect().find((item) => item.id === id);
      if (!source) return;
      locked = true;
      show(source, 1);
    });
    if (!count) flash('no sources found');
    return true;
  }

  function open() {
    const list = collect();
    if (!list.length) return false;
    stage = build();
    locked = false;
    document.body.appendChild(stage);
    show(pick(list, null), list.length);
    clearInterval(watcher);
    watcher = setInterval(tick, 2000);
    goFullscreen();
    return true;
  }

  function close() {
    clearInterval(watcher);
    clearTimeout(hideAt);
    root.MAPicker.close();
    if (stage) stage.remove();
    stage = null;
    currentId = null;
    locked = false;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }

  function toggle() {
    if (!stage) return open();
    if (root.MAPicker.isOpen()) {
      root.MAPicker.close();
      return true;
    }
    close();
    return true;
  }

  function escape() {
    if (!root.MAPicker.isOpen()) return false;
    root.MAPicker.close();
    return true;
  }

  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && stage) close();
  });

  root.MATheater = {
    stage: () => stage && { host: stage, video: stage.__video, id: currentId },
    toggle,
    close,
    escape,
    openPicker,
    pickIndex: (index) => root.MAPicker.isOpen() && root.MAPicker.pickIndex(index),
    isOpen: () => Boolean(stage),
  };
})(window);
