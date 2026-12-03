(function (root) {
  const STORE = 'volumes';
  let snapshot = [];
  let tapped = false;
  let stats = { remote: 0, webaudio: 0, element: 0, slots: 0 };
  let normalize = false;
  let masterGain = 1;
  let captureStatus = 'idle';
  let captureError = '';
  let saved = {};
  const applied = new Set();
  const PLACEHOLDER = /^Speaker \d+$/;

  const frames = new Map();
  const labels = new Map();

  function label(entry) {
    if (!PLACEHOLDER.test(entry.name)) {
      labels.delete(entry.key);
      return entry;
    }
    if (!labels.has(entry.key)) labels.set(entry.key, `Speaker ${labels.size + 1}`);
    return { ...entry, name: labels.get(entry.key) };
  }

  function merge() {
    const list = [];
    const totals = { remote: 0, webaudio: 0, element: 0, slots: 0 };
    const cutoff = Date.now() - 2000;
    for (const [id, frame] of frames) {
      if (frame.seen < cutoff) {
        frames.delete(id);
        continue;
      }
      list.push(...frame.entries.map(label));
      for (const field of Object.keys(totals)) totals[field] += frame.stats[field] || 0;
    }
    snapshot = list;
    stats = totals;
  }

  function restore() {
    for (const entry of snapshot) {
      const wanted = saved[entry.name];
      if (wanted === undefined || PLACEHOLDER.test(entry.name) || applied.has(entry.key)) continue;
      applied.add(entry.key);
      entry.value = wanted;
      root.MABridge.toMain({ t: 'gain', key: entry.key, value: wanted });
    }
  }

  root.MABridge.onMain((msg, frame) => {
    if (msg.t === 'tap') {
      tapped = true;
      return;
    }
    if (msg.t !== 'levels') return;
    tapped = true;
    frames.set(frame, { entries: msg.entries, stats: msg.stats || {}, seen: Date.now() });
    merge();
    restore();
  });

  root.MAExt.onRuntimeMessage((msg) => {
    if (msg.type !== 'meet-assist-audio-status') return;
    captureStatus = msg.state;
    captureError = msg.error || '';
  });

  root.MAExt.sendRuntime({ target: 'meet-assist-worker', type: 'status' }).then((result) => {
    if (result && result.state) captureStatus = result.state;
  }).catch(() => {});

  root.MAExt.onRuntimeMessage((msg) => {
    if (msg.type === 'meet-assist-audio-status') captureStatus = msg.state;
  });

  function list() {
    root.MABridge.toMain({ t: 'poll' });
    return snapshot;
  }

  function setGain(key, value) {
    const entry = snapshot.find((item) => item.key === key);
    if (!entry) return;
    entry.value = value;
    if (!PLACEHOLDER.test(entry.name)) saved[entry.name] = value;
    root.MABridge.toMain({ t: 'gain', key, value });
    root.MAExt.set({ [STORE]: saved });
  }

  function setNormalize(on) {
    normalize = on;
    root.MABridge.toMain({ t: 'normalize', on });
  }

  function setMasterGain(value) {
    masterGain = Math.max(0, Math.min(3, Number(value)));
    root.MAExt.set({ masterGain });
    if (captureStatus === 'ready') {
      root.MAExt.sendRuntime({ target: 'meet-assist-worker', type: 'gain', value: masterGain }).catch(() => {});
    }
  }

  function level(entry) {
    return entry.level || 0;
  }

  function mixed() {
    return new MediaStream();
  }

  root.MAExt.get({ [STORE]: {}, masterGain: 1 }).then((stored) => {
    saved = stored[STORE] || {};
    for (const name of Object.keys(saved)) if (PLACEHOLDER.test(name)) delete saved[name];
    const value = Number(stored.masterGain);
    masterGain = Number.isFinite(value) ? Math.max(0, Math.min(3, value)) : 1;
    root.MAExt.set({ [STORE]: saved, masterGain });
  });

  root.MAAudio = {
    list,
    setGain,
    setMasterGain,
    masterGain: () => masterGain,
    captureStatus: () => captureStatus,
    captureError: () => captureError,
    setNormalize,
    level,
    mixed,
    release: () => {},
    isNormalized: () => normalize,
    isTapped: () => tapped,
    stats: () => stats,
    count: () => snapshot.length,
  };
})(window);
