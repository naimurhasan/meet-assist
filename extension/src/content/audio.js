(function (root) {
  const STORE = 'volumes';
  const entries = new Map();
  let ctx = null;
  let sink = null;
  let counter = 0;
  let normalize = false;
  let saved = {};

  function context() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function elements() {
    return root.MADom.mediaElements().filter((el) => el.srcObject.getAudioTracks().length > 0);
  }

  function shape(audio, entry) {
    entry.cut.type = 'highpass';
    entry.cut.frequency.value = normalize ? 90 : 20;
    entry.press.threshold.value = normalize ? -34 : 0;
    entry.press.ratio.value = normalize ? 6 : 1;
    entry.press.knee.value = 28;
    entry.press.attack.value = 0.004;
    entry.press.release.value = 0.22;
  }

  function attach(el) {
    const key = el.srcObject.getAudioTracks()[0].id;
    const existing = entries.get(key);
    if (existing) {
      existing.el = el;
      el.muted = true;
      return existing;
    }

    const audio = context();
    const who = root.MAIdentity.describe(el);
    counter += 1;

    const entry = {
      key,
      el,
      name: who.name || `Speaker ${counter}`,
      participant: who.participant,
      source: audio.createMediaStreamSource(el.srcObject),
      cut: audio.createBiquadFilter(),
      press: audio.createDynamicsCompressor(),
      gain: audio.createGain(),
      analyser: audio.createAnalyser(),
      value: 1,
    };
    entry.analyser.fftSize = 256;
    entry.buffer = new Uint8Array(entry.analyser.fftSize);
    shape(audio, entry);

    entry.source.connect(entry.cut);
    entry.cut.connect(entry.press);
    entry.press.connect(entry.gain);
    entry.gain.connect(entry.analyser);
    entry.analyser.connect(audio.destination);
    if (sink) entry.gain.connect(sink);

    entry.value = saved[entry.name] !== undefined ? saved[entry.name] : 1;
    entry.gain.gain.value = entry.value;
    el.muted = true;

    entries.set(key, entry);
    return entry;
  }

  function prune() {
    for (const [key, entry] of entries) {
      if (entry.el.isConnected && entry.el.srcObject) continue;
      entry.gain.disconnect();
      entries.delete(key);
    }
  }

  function list() {
    context();
    for (const el of elements()) attach(el);
    prune();
    return Array.from(entries.values());
  }

  function setGain(key, value) {
    const entry = entries.get(key);
    if (!entry) return;
    entry.value = value;
    entry.gain.gain.value = value;
    entry.el.muted = true;
    saved[entry.name] = value;
    root.MAExt.set({ [STORE]: saved });
  }

  function setNormalize(on) {
    normalize = on;
    for (const entry of entries.values()) shape(ctx, entry);
  }

  function level(entry) {
    entry.analyser.getByteTimeDomainData(entry.buffer);
    let sum = 0;
    for (const sample of entry.buffer) {
      const offset = (sample - 128) / 128;
      sum += offset * offset;
    }
    return Math.min(Math.sqrt(sum / entry.buffer.length) * 3, 1);
  }

  function mixed() {
    const audio = context();
    if (!sink) {
      sink = audio.createMediaStreamDestination();
      for (const entry of entries.values()) entry.gain.connect(sink);
    }
    return sink.stream;
  }

  function release() {
    for (const entry of entries.values()) {
      entry.gain.disconnect();
      entry.el.muted = false;
    }
    entries.clear();
    sink = null;
    if (ctx) ctx.close();
    ctx = null;
  }

  root.MAExt.get({ [STORE]: {} }).then((stored) => {
    saved = stored[STORE] || {};
  });

  root.MAAudio = {
    list,
    setGain,
    setNormalize,
    level,
    mixed,
    release,
    isNormalized: () => normalize,
    count: () => entries.size,
  };
})(window);
