(function (root) {
  const STYLE = `
    .sheet { position: fixed; min-width: 232px; padding: 6px; border-radius: 12px;
      background: #28292c; color: #e8eaed; box-shadow: 0 10px 30px rgba(0,0,0,0.55);
      font: 500 13px/1 'Google Sans', system-ui, sans-serif; }
    button { all: unset; display: flex; align-items: center; justify-content: space-between;
      gap: 16px; width: calc(100% - 24px); padding: 10px 12px; border-radius: 8px; cursor: pointer; }
    button:hover { background: #3c4043; }
    .on { color: #8ab4f8; }
    .tag { color: #9aa0a6; font-size: 11px; }
    .toast { position: fixed; padding: 8px 14px; border-radius: 999px; background: #28292c;
      color: #e8eaed; font: 500 12px/1 'Google Sans', system-ui, sans-serif;
      box-shadow: 0 6px 18px rgba(0,0,0,0.45); }
  `;

  let host = null;
  let shadow = null;
  let sheet = null;
  let toastAt = null;

  function surface() {
    if (host && host.isConnected) return;
    host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:2147483647';
    shadow = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = STYLE;
    shadow.appendChild(style);
    document.body.appendChild(host);
  }

  function place(node, anchor) {
    const rect = anchor.getBoundingClientRect();
    node.style.visibility = 'hidden';
    const size = node.getBoundingClientRect();
    const left = Math.min(Math.max(rect.left + rect.width / 2 - size.width / 2, 12), window.innerWidth - size.width - 12);
    node.style.left = `${left}px`;
    node.style.top = `${Math.max(rect.top - size.height - 12, 12)}px`;
    node.style.visibility = 'visible';
  }

  function close() {
    if (!sheet) return;
    sheet.remove();
    sheet = null;
    document.removeEventListener('pointerdown', away, true);
  }

  function away(event) {
    if (!event.composedPath().includes(host)) close();
  }

  async function run(item) {
    close();
    const result = await item.onClick();
    if (typeof result === 'string') flash(result);
  }

  function open(anchor, items) {
    surface();
    if (sheet) {
      close();
      return;
    }
    sheet = document.createElement('div');
    sheet.className = 'sheet';

    for (const item of items) {
      const active = item.active ? item.active() : false;
      const button = document.createElement('button');
      if (active) button.classList.add('on');
      const label = document.createElement('span');
      label.textContent = item.label();
      const tag = document.createElement('span');
      tag.className = 'tag';
      tag.textContent = active ? 'on' : item.hint || '';
      button.append(label, tag);
      button.addEventListener('click', () => run(item));
      sheet.appendChild(button);
    }

    shadow.appendChild(sheet);
    place(sheet, anchor);
    document.addEventListener('pointerdown', away, true);
  }

  function flash(text) {
    surface();
    const node = document.createElement('div');
    node.className = 'toast';
    node.textContent = text;
    shadow.appendChild(node);
    const size = node.getBoundingClientRect();
    node.style.left = `${(window.innerWidth - size.width) / 2}px`;
    node.style.bottom = '104px';
    clearTimeout(toastAt);
    toastAt = setTimeout(() => node.remove(), 2600);
  }

  root.MAMenu = { open, close, flash, isOpen: () => Boolean(sheet) };
})(window);
