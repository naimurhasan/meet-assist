(function (root) {
  const { collect } = root.MASources;
  const CARD = [
    'display:flex;flex-direction:column;gap:6px;padding:8px;border-radius:10px',
    'background:#202124;border:2px solid transparent;cursor:pointer;width:260px',
  ].join(';');

  let node = null;
  let timer = null;
  let choose = null;

  function build() {
    const wrap = document.createElement('div');
    wrap.style.cssText = [
      'position:absolute;inset:0;display:flex;flex-direction:column;gap:18px',
      'align-items:center;justify-content:center;background:rgba(16,18,20,0.92)',
      "color:#e8eaed;font:500 13px/1.3 'Google Sans',system-ui,sans-serif",
    ].join(';');

    const title = document.createElement('div');
    title.textContent = 'Pick a source  ·  click to lock  ·  Alt+G or click away to cancel';
    title.style.cssText = 'color:#9aa0a6;font-size:13px';

    const grid = document.createElement('div');
    grid.style.cssText = 'display:flex;flex-wrap:wrap;gap:12px;justify-content:center;max-width:90vw';

    wrap.addEventListener('click', (event) => {
      if (event.target === wrap) close();
    });

    wrap.append(title, grid);
    wrap.__grid = grid;
    return wrap;
  }

  function render(currentId) {
    const grid = node.__grid;
    for (const child of grid.children) child.__video.srcObject = null;
    grid.textContent = '';
    const list = collect();
    list.forEach((source, index) =>
      grid.appendChild(root.MACard.create(source, index, source.id === currentId, (chosen) => choose(chosen.id))),
    );
    node.__list = list;
    return list;
  }

  function open(parent, currentId, onChoose) {
    close();
    choose = (id) => {
      close();
      onChoose(id);
    };
    node = build();
    parent.appendChild(node);
    render(currentId);
    timer = setInterval(() => node && render(currentId), 2500);
    return node.__list.length;
  }

  function close() {
    clearInterval(timer);
    if (!node) return;
    for (const child of node.__grid.children) child.__video.srcObject = null;
    node.remove();
    node = null;
  }

  function byIndex(index) {
    const list = node && node.__list;
    return list && list[index] ? list[index].id : null;
  }

  function isOpen() {
    return Boolean(node);
  }

  function pickIndex(index) {
    const id = byIndex(index);
    if (id) choose(id);
    return Boolean(id);
  }

  root.MAPicker = { open, close, isOpen, pickIndex };
})(window);
