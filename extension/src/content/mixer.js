(function (root) {
  const MAX_GAIN = 3;
  let panel = null;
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
      .top { display: flex; justify-content: space-between; gap: 8px; margin-bottom: 5px; }
      .value { color: #9aa0a6; font-variant-numeric: tabular-nums; }
      .meter { height: 4px; border-radius: 2px; background: #3c4043; overflow: hidden; margin-bottom: 6px; }
      .fill { height: 100%; width: 0%; background: #8ab4f8; transition: width .08s linear; }
      input { width: 100%; accent-color: #8ab4f8; }
      .status { margin: 8px 0 12px; font-size: 11px; color: #9aa0a6; }
      .empty { color: #fdd663; }
      .close { all: unset; cursor: pointer; float: right; color: #9aa0a6; font-size: 18px; line-height: 1; }
      .toggle { display: flex; align-items: center; gap: 8px; margin: 0;
        padding-top: 10px; border-top: 1px solid #3c4043; font-size: 12px; color: #9aa0a6; }
      .toggle input { width: auto; }
    `;

    const node = document.createElement('div');
    node.className = 'panel';
    node.innerHTML = `
      <button class="close" title="Close">&times;</button>
      <h2>Volume control <span>(Beta)</span></h2>
      <p class="hint">Per-person volume is not ready yet. This slider is an experimental master control for the whole Meet tab.</p>
      <div class="top"><span>Master volume</span><span class="value"></span></div>
      <div class="meter"><div class="fill"></div></div>
      <input type="range" min="0" max="${MAX_GAIN}" step="0.05" aria-label="Master volume" />
      <p class="status"></p>
      <label class="toggle">
        <input type="checkbox" id="normalize" />
        Even out quiet and loud voices
      </label>
    `;
    node.querySelector('.close').addEventListener('click', close);
    const slider = node.querySelector('input[type="range"]');
    slider.value = root.MAAudio.masterGain();
    slider.addEventListener('input', () => root.MAAudio.setMasterGain(Number(slider.value)));
    const normalize = node.querySelector('#normalize');
    normalize.checked = root.MAAudio.isNormalized();
    normalize.addEventListener('change', () => root.MAAudio.setNormalize(normalize.checked));

    const stage = root.MATheater.stage();
    shadow.append(style, node);
    (stage ? stage.host : document.body).appendChild(host);
    host.__value = node.querySelector('.value');
    host.__fill = node.querySelector('.fill');
    host.__status = node.querySelector('.status');
    host.__slider = slider;
    return host;
  }

  function refresh() {
    const entries = root.MAAudio.list();
    const level = entries.reduce((peak, entry) => Math.max(peak, root.MAAudio.level(entry)), 0);
    const stats = root.MAAudio.stats();
    const value = root.MAAudio.masterGain();
    panel.__value.textContent = `${Math.round(value * 100)}%`;
    panel.__fill.style.width = `${Math.round(level * 100)}%`;
    panel.__status.textContent = root.MAAudio.captureStatus() === 'error'
      ? `Audio control could not start: ${root.MAAudio.captureError()}`
      : root.MAAudio.captureStatus() === 'ready'
        ? entries.length
          ? `${entries.length} incoming source(s) detected · tab output is controlled`
          : 'Tab audio is captured; waiting for sound.'
        : entries.length
          ? `${entries.length} source(s) detected · start from the Meet Assist toolbar button`
          : root.MAAudio.isTapped()
            ? `${stats.slots} audio slot(s) connected · start from the Meet Assist toolbar button`
            : 'Open the Meet Assist toolbar button to start whole-tab audio control.';
    panel.__status.classList.toggle('empty', root.MAAudio.captureStatus() !== 'ready');
    if (panel.shadowRoot.activeElement !== panel.__slider) panel.__slider.value = value;
    frame = requestAnimationFrame(refresh);
  }

  function open() {
    if (panel) {
      close();
      return false;
    }
    panel = build();
    refresh();
    return true;
  }

  function close() {
    cancelAnimationFrame(frame);
    frame = null;
    if (panel) panel.remove();
    panel = null;
  }

  root.MAMixer = { open, close, isOpen: () => Boolean(panel) };
})(window);
