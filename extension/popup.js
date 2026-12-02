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
  const theater = document.querySelector('[data-send="theater"]');
  theater.dataset.on = String(state.theater);
}

for (const button of buttons) {
  button.addEventListener('click', () => send(button.dataset.send));
}

refresh();
