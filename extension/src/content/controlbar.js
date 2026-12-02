(function (root) {
  const MARK = 'ma-theater-button';
  const ICON = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
    <g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M3 7.5V4h3.5M20.5 7.5V4H17M3 16.5V20h3.5M20.5 16.5V20H17"/>
    </g>
    <g fill="currentColor">
      <rect x="4.6" y="8" width="9.4" height="8" rx="2.2"/>
      <path d="M15 10.7l4.2-2.4a.6.6 0 0 1 .9.5v6.4a.6.6 0 0 1-.9.5L15 13.3z"/>
    </g>
  </svg>`;
  const PREFERRED = /emoji|reaction|raise|hand|caption/i;
  const ANCHOR = /leave call|end call|hang ?up|microphone|camera|present now|share screen/i;

  let button = null;
  let recording = false;
  let keeper = null;

  function candidates() {
    return Array.from(document.querySelectorAll('button[aria-label], [role="button"][aria-label]'))
      .filter((node) => !node.closest(`.${MARK}`))
      .filter((node) => node.getBoundingClientRect().height > 16);
  }

  function climb(from, buttons) {
    for (let node = from.parentElement; node && node !== document.body; node = node.parentElement) {
      const held = buttons.filter((item) => node.contains(item));
      if (held.length >= 3) return { bar: node, buttons: held };
    }
    return null;
  }

  function findBar() {
    const buttons = candidates();
    if (buttons.length < 3) return null;

    const anchor = buttons.find((node) => ANCHOR.test(node.getAttribute('aria-label') || ''));
    if (anchor) return climb(anchor, buttons);

    const fold = window.innerHeight * 0.7;
    const low = buttons.filter((node) => node.getBoundingClientRect().top >= fold);
    return low.length >= 3 ? climb(low[0], low) : null;
  }

  function slotFor(bar, node) {
    let slot = node;
    while (slot.parentElement && slot.parentElement !== bar) slot = slot.parentElement;
    return slot;
  }

  function template(found) {
    const preferred = found.buttons.find((node) => PREFERRED.test(node.getAttribute('aria-label') || ''));
    const source = preferred || found.buttons[Math.floor(found.buttons.length / 2)];
    return { slot: slotFor(found.bar, source), source };
  }

  const COPIED = [
    'width', 'height', 'minWidth', 'minHeight', 'borderRadius', 'backgroundColor',
    'color', 'margin', 'marginLeft', 'marginRight', 'boxShadow', 'border',
  ];

  function create(reference, onClick) {
    const node = document.createElement('button');
    const style = getComputedStyle(reference);
    for (const property of COPIED) node.style[property] = style[property];
    node.style.display = 'inline-flex';
    node.style.alignItems = 'center';
    node.style.justifyContent = 'center';
    node.style.padding = '0';
    node.style.cursor = 'pointer';
    node.style.flex = '0 0 auto';
    node.className = MARK;
    node.type = 'button';
    node.innerHTML = ICON;
    node.setAttribute('aria-label', 'Meet Assist');
    node.setAttribute('title', 'Meet Assist \u2014 theater mode, volume, capture, chat, recording');
    paint(node);
    node.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      onClick(node);
    });
    return node;
  }

  function paint(node) {
    if (!node) return;
    if (node.dataset.idle === undefined) node.dataset.idle = node.style.backgroundColor || '';
    node.style.backgroundColor = recording ? '#ea4335' : node.dataset.idle;
    node.style.color = recording ? '#fff' : '#e8eaed';
    node.setAttribute(
      'title',
      recording ? 'Meet Assist — RECORDING, click to stop' : 'Meet Assist — theater, volume, capture, chat, recording',
    );
  }

  function setRecording(on) {
    recording = on;
    paint(button);
    paint(document.querySelector(`.${MARK}-orphan`));
  }

  function place(onClick) {
    const existing = Array.from(document.querySelectorAll(`.${MARK}`));
    if (existing.length) {
      button = existing[0];
      for (const extra of existing.slice(1)) extra.remove();
      if (button.getBoundingClientRect().width >= 8) return true;
      button.remove();
      button = null;
    }

    const found = findBar();
    if (!found) return false;

    const spot = template(found);
    button = create(spot.source, onClick);
    spot.slot.after(button);

    const rect = button.getBoundingClientRect();
    console.info('[meet-assist] button placed', rect.width, rect.height, rect.top);
    if (rect.width >= 8 && rect.height >= 8) return true;
    button.remove();
    button = null;
    return false;
  }

  function orphan(onClick) {
    if (document.querySelector(`.${MARK}-orphan`)) return;
    const node = document.createElement('button');
    node.className = `${MARK}-orphan`;
    node.style.cssText = [
      'position:fixed;right:18px;bottom:96px;width:44px;height:44px;z-index:2147483646',
      'display:flex;align-items:center;justify-content:center;border:0;border-radius:50%',
      'background:#3c4043;color:#e8eaed;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.45)',
    ].join(';');
    node.innerHTML = ICON;
    node.setAttribute('aria-label', 'Meet Assist');
    node.addEventListener('click', () => onClick(node));
    document.body.appendChild(node);
  }

  function mount(onClick, onFallback) {
    let failures = 0;
    const attempt = () => {
      if (failures > 12) return;
      const placed = place(onClick);
      failures = placed ? 0 : failures + 1;
      if (!placed && failures > 4) orphan(onClick);
      onFallback(!placed);
    };

    attempt();
    new MutationObserver(() => {
      if (!button || !button.isConnected) attempt();
    }).observe(document.body, { childList: true, subtree: true });

    clearInterval(keeper);
    keeper = setInterval(() => {
      if (button && button.isConnected && button.getBoundingClientRect().width >= 8) return;
      failures = 0;
      attempt();
    }, 3000);
  }

  root.MAControlBar = { mount, findBar, setRecording };
})(window);
