const OFFSCREEN_URL = 'offscreen.html';
let creatingOffscreen = null;

async function ensureOffscreen() {
  const url = chrome.runtime.getURL(OFFSCREEN_URL);
  const contexts = await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT'],
    documentUrls: [url],
  });
  if (contexts.length) return;
  if (!creatingOffscreen) {
    creatingOffscreen = chrome.offscreen.createDocument({
      url: OFFSCREEN_URL,
      reasons: ['USER_MEDIA'],
      justification: 'Capture and locally adjust the current Meet tab audio.',
    }).finally(() => {
      creatingOffscreen = null;
    });
  }
  await creatingOffscreen;
}

async function notifyStatus(tabId, state, error) {
  await chrome.tabs.sendMessage(tabId, { type: 'meet-assist-audio-status', state, error }).catch(() => {});
}

async function startCapture(tabId) {
  const captured = await chrome.tabCapture.getCapturedTabs();
  if (captured.some((item) => item.tabId === tabId && item.status === 'active')) {
    await notifyStatus(tabId, 'ready');
    return { ok: true, state: 'ready' };
  }

  await ensureOffscreen();
  const streamId = await chrome.tabCapture.getMediaStreamId({ targetTabId: tabId });
  const { masterGain = 1 } = await chrome.storage.local.get({ masterGain: 1 });
  const result = await chrome.runtime.sendMessage({
    target: 'meet-assist-offscreen',
    type: 'start',
    streamId,
    masterGain,
  });
  if (!result || !result.ok) throw new Error(result && result.error || 'Could not start tab audio capture.');
  await notifyStatus(tabId, 'ready');
  return { ok: true, state: 'ready' };
}

async function stopCapture(tabId) {
  const url = chrome.runtime.getURL(OFFSCREEN_URL);
  const contexts = await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT'],
    documentUrls: [url],
  });
  if (contexts.length) {
    await chrome.runtime.sendMessage({ target: 'meet-assist-offscreen', type: 'stop' }).catch(() => {});
    await chrome.offscreen.closeDocument();
  }
  await notifyStatus(tabId, 'idle');
  return { ok: true, state: 'idle' };
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (!message || message.target !== 'meet-assist-worker') return;

  if (message.type === 'status') {
    chrome.tabCapture.getCapturedTabs().then((captured) => {
      const tabId = sender.tab && sender.tab.id;
      const active = captured.some((item) => item.tabId === tabId && item.status === 'active');
      respond({ ok: true, state: active ? 'ready' : 'idle' });
    }).catch(() => respond({ ok: true, state: 'idle' }));
    return true;
  }

  if (message.type === 'toggle') {
    const action = async () => {
      const captured = await chrome.tabCapture.getCapturedTabs();
      return captured.some((item) => item.tabId === message.tabId && item.status === 'active')
        ? stopCapture(message.tabId)
        : startCapture(message.tabId);
    };
    action().then(respond).catch(async (error) => {
      await notifyStatus(message.tabId, 'error', error.message);
      respond({ ok: false, error: error.message });
    });
    return true;
  }

  if (message.type === 'gain') {
    chrome.runtime.sendMessage({
      target: 'meet-assist-offscreen',
      type: 'gain',
      value: message.value,
    }).then(respond).catch(() => respond({ ok: false }));
    return true;
  }
});

chrome.tabCapture.onStatusChanged.addListener((info) => {
  if (info.status === 'stopped' || info.status === 'error') notifyStatus(info.tabId, 'idle');
});
