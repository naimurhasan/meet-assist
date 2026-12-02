(function (root) {
  const MAX_GAIN = 3;
  let panel = null;
  let rows = new Map();
  let frame = null;

  function build() {
    const host = document.createElement('div');
    host.style.cssText = 'position:fixed;top:0;left:0;width:0;height:0;z-index:2147483647';
    const shadow = host.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = `
      .panel { position: fixed; bottom: 150px; right: 16px; width: 290px; padding: 14px;
        border-radius: 14px; background: rgba(32,33,36,0.96); color: #e8eaed;
        font: 500 13px/1.4 'Google Sans', system-ui, sans-serif;
        box-shadow: 0 8px 28px rgba(0,0,0,0.5); }
      h2 { margin: 0 0 2px; font-size: 14px; }
      .hint { margin: 0 0 12px; font-size: 11px; color: #9aa0a6; }
      .row { margin-bottom: 14px; }
      .top { display: flex; justify-content: space-between; gap: 8px; margin-bottom: 5px; }
      .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .value { color: #9aa0a6; font-variant-numeric: tabular-nums; }
      .meter { height: 4px; border-radius: 2px; background: #3c4043; overflow: hidden; margin-bottom: 6px; }
      .fill { height: 100%; width: 0%; background: #8ab4f8; transition: width .08s linear; }
      input { width: 100%; accent-color: #8ab4f8; }
      .empty { color: #9aa0a6; font-size: 12px; }
      .close { all: unset; cursor: pointer; float: right; color: #9aa0a6; font-size: 18px; line-height: 1; }
      .toggle { display: flex; align-items: center; gap: 8px; margin: 0 0 12px;
        padding-top: 10px; border-top: 1px solid #3c4043; font-size: 12px; color: #9aa0a6; }
      .toggle input { width: auto; }
    `;

    const node = document.createElement('div');
    node.className = 'panel';
    node.innerHTML = `
      <button class="close" title="Close">&times;</button>
      <h2>Volume per person</h2>
      <p class="hint">Watch the bars to tell who is who — the one that moves is the one talking.</p>
      <div class="list"></div>
      <label class="toggle">
        <input type="checkbox" id="normalize" />
        Even out quiet and loud voices
      </label>
    `;
    node.querySelector('.close').addEventListener('click', close);
    const normalize = node.querySelector('#normalize');
    normalize.checked = root.MAAudio.isNormalized();
    normalize.addEventListener('change', () => root.MAAudio.setNormalize(normalize.checked));

    const stage = root.MATheater.stage();
    shadow.append(style, node);
    (stage ? stage.host : document.body).appendChild(host);
    host.__list = node.querySelector('.list');
    return host;
  }

  function row(entry) {
    const node = document.createElement('div');
    node.className = 'row';
    node.innerHTML = `
      <div class="top"><span class="name"></span><span class="value"></span></div>
      <div class="meter"><div class="fill"></div></div>
      <input type="range" min="0" max="${MAX_GAIN}" step="0.05" />
    `;
    node.querySelector('.name').textContent = entry.name;
    const slider = node.querySelector('input');
    slider.value = entry.value;
    slider.addEventListener('input', () => {
      root.MAAudio.setGain(entry.key, Number(slider.value));
    });
    return { node, fill: node.querySelector('.fill'), value: node.querySelector('.value'), slider };
  }

  function refresh() {
    const list = root.MAAudio.list();
    const seen = new Set();

    for (const entry of list) {
      seen.add(entry.key);
      let item = rows.get(entry.key);
      if (!item) {
        item = row(entry);
        rows.set(entry.key, item);
        panel.__list.appendChild(item.node);
      }
      item.fill.style.width = `${Math.round(root.MAAudio.level(entry) * 100)}%`;
      item.value.textContent = `${Math.round(entry.value * 100)}%`;
      if (panel && panel.shadowRoot.activeElement !== item.slider) item.slider.value = entry.value;
    }

    for (const [key, item] of rows) {
      if (seen.has(key)) continue;
      item.node.remove();
      rows.delete(key);
    }

    if (!rows.size) panel.__list.innerHTML = '<p class="empty">No one is sending audio yet.</p>';
    else if (panel.__list.querySelector('.empty')) panel.__list.querySelector('.empty').remove();

    frame = requestAnimationFrame(refresh);
  }

  function open() {
    if (panel) {
      close();
      return false;
    }
    panel = build();
    rows = new Map();
    refresh();
    return true;
  }

  function close() {
    cancelAnimationFrame(frame);
    frame = null;
    rows.clear();
    if (panel) panel.remove();
    panel = null;
  }

  function isOpen() {
    return Boolean(panel);
  }

  root.MAMixer = { open, close, isOpen };
})(window);
