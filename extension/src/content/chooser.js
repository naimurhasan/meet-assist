(function (root) {
  let node = null;
  let settle = null;

  function build(title, note) {
    const wrap = document.createElement('div');
    wrap.style.cssText = [
      'position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column',
      'gap:14px;align-items:center;justify-content:center;background:rgba(16,18,20,0.94)',
      "color:#e8eaed;font:500 14px/1.4 'Google Sans',system-ui,sans-serif",
    ].join(';');

    const heading = document.createElement('div');
    heading.textContent = title;
    heading.style.cssText = 'font-size:17px';

    const hint = document.createElement('div');
    hint.textContent = note;
    hint.style.cssText = 'color:#9aa0a6;font-size:12px;max-width:620px;text-align:center';

    const grid = document.createElement('div');
    grid.style.cssText = 'display:flex;flex-wrap:wrap;gap:12px;justify-content:center;max-width:92vw';

    const extras = document.createElement('div');
    extras.style.cssText = 'display:flex;gap:10px;margin-top:4px';

    wrap.append(heading, hint, grid, extras);
    wrap.addEventListener('click', (event) => {
      if (event.target === wrap) finish(null);
    });

    wrap.__grid = grid;
    wrap.__extras = extras;
    return wrap;
  }

  function option(label, value, primary) {
    const button = document.createElement('button');
    button.textContent = label;
    button.style.cssText = [
      'all:unset;cursor:pointer;padding:10px 16px;border-radius:999px',
      `background:${primary ? '#8ab4f8' : '#3c4043'};color:${primary ? '#202124' : '#e8eaed'}`,
      "font:500 13px/1 'Google Sans',system-ui,sans-serif",
    ].join(';');
    button.addEventListener('click', () => finish(value));
    return button;
  }

  function finish(choice) {
    if (!node) return;
    for (const child of node.__grid.children) child.__video.srcObject = null;
    node.remove();
    node = null;
    document.removeEventListener('keydown', escape, true);
    const done = settle;
    settle = null;
    done(choice);
  }

  function escape(event) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      finish(null);
    }
  }

  function pick({ title, note, extras = [] }) {
    finish(null);
    const list = root.MASources.collect();
    const host = root.MATheater.stage();
    node = build(title, note);

    list.forEach((source, index) => {
      node.__grid.appendChild(root.MACard.create(source, index, false, (chosen) => finish({ kind: 'stream', source: chosen })));
    });

    for (const extra of extras) node.__extras.appendChild(option(extra.label, extra.value, extra.primary));
    node.__extras.appendChild(option('Cancel', null, false));

    (host ? host.host : document.body).appendChild(node);
    document.addEventListener('keydown', escape, true);
    return new Promise((resolve) => {
      settle = resolve;
    });
  }

  root.MAChooser = { pick, close: () => finish(null) };
})(window);
