const note = document.getElementById('note');
const record = document.getElementById('record');
const buttons = Array.from(document.querySelectorAll('[data-send]'));

async function activeTab() {
  const [tab] = await MAExt.tabs({ active: true, currentWindow: true });
  return tab && /^https:\/\/meet\.google\.com\//.test(tab.url || '') ? tab : null;
}

async function send(action) {
  const tab = await activeTab();
  if (!tab) return;
  if (action === 'mixer') {
    try {
      if (!window.chrome || !window.chrome.tabCapture) {
        throw new Error('Whole-tab audio control is currently available in Chrome only.');
      }
      const result = await MAExt.sendRuntime({ target: 'meet-assist-worker', type: 'toggle', tabId: tab.id });
      if (!result || !result.ok) throw new Error(result && result.error);
      if (result.state === 'ready') await MAExt.send(tab.id, { t: 'mixer.open' }).catch(() => {});
    } catch (error) {
      note.textContent = error.message || 'Could not start audio control. Reload Meet Assist and try again.';
      return;
    }
    window.close();
    return;
  }
  MAExt.send(tab.id, { t: action }).catch(() => {});
  window.close();
}

async function refresh() {
  const tab = await activeTab();
  if (!tab) {
    note.textContent = 'Open a Google Meet call first, then come back here.';
    for (const button of buttons) button.disabled = true;
    return;
  }
  const state = await MAExt.send(tab.id, { t: 'state' }).catch(() => null);
  if (!state) return;
  record.dataset.recording = String(state.recording);
  record.firstElementChild.textContent = state.recording ? 'Stop recording' : 'Record this call';
  const mixer = document.querySelector('[data-send="mixer"]');
  if (window.chrome && window.chrome.tabCapture) {
    const captures = await window.chrome.tabCapture.getCapturedTabs().catch(() => []);
    const active = captures.some((capture) => capture.tabId === tab.id && capture.status === 'active');
    mixer.firstElementChild.textContent = active ? 'Stop audio control' : 'Start audio control';
  }
  const theater = document.querySelector('[data-send="theater"]');
  theater.dataset.on = String(state.theater);
}

for (const button of buttons) {
  button.addEventListener('click', () => send(button.dataset.send));
}

refresh();
