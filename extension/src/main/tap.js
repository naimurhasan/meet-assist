(function () {
  const CHANNEL = 'meet-assist';
  const FLOOR = 0.015;
  const entries = new Map();
  const ours = new Set();
  const locals = new Set();
  const contexts = [];
  const stats = { remote: 0, webaudio: 0, element: 0, slots: 0 };
  const FRAME = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const connect = AudioNode.prototype.connect;
  const disconnect = AudioNode.prototype.disconnect;

  let fallback = null;
  let normalize = false;
  let internal = false;
  let counter = 0;

  function context() {
    const live = contexts.find((item) => item.state === 'running');
    if (live) return live;
    if (!fallback || fallback.state === 'closed') fallback = new window.AudioContext();
    if (fallback.state === 'suspended') fallback.resume();
    return fallback;
  }

  function wake() {
    for (const item of contexts) if (item.state === 'suspended') item.resume();
    if (fallback && fallback.state === 'suspended') fallback.resume();
  }

  function shape(link) {
    link.cut.type = 'highpass';
    link.cut.frequency.value = normalize ? 90 : 20;
    link.press.threshold.value = normalize ? -34 : 0;
    link.press.ratio.value = normalize ? 6 : 1;
    link.press.knee.value = 28;
    link.press.attack.value = 0.004;
    link.press.release.value = 0.22;
  }

  function tileFor(streamId) {
    if (!streamId) return null;
    const exact = document.querySelector(`[data-participant-id="${CSS.escape(streamId)}"]`);
    if (exact) return exact;
    const head = streamId.split(/[^A-Za-z0-9_-]/)[0];
    if (!head || head.length < 8) return null;
    return document.querySelector(`[data-participant-id*="${CSS.escape(head)}"]`);
  }

  function nameFor(streamId) {
    const tile = tileFor(streamId);
    return tile && window.MAIdentity ? window.MAIdentity.describe(tile).name : null;
  }

  function build(track, streamId) {
    counter += 1;
    const entry = {
      key: track.id,
      name: nameFor(streamId) || `Speaker ${counter}`,
      streamId,
      track,
      value: 1,
      links: [],
      heard: false,
    };
    entries.set(track.id, entry);
    track.addEventListener('ended', () => entries.delete(track.id));
    return entry;
  }

  function splice(entry, audio, input) {
    const link = {
      cut: audio.createBiquadFilter(),
      press: audio.createDynamicsCompressor(),
      gain: audio.createGain(),
      analyser: audio.createAnalyser(),
    };
    link.analyser.fftSize = 256;
    link.buffer = new Uint8Array(link.analyser.fftSize);
    link.gain.gain.value = entry.value;
    shape(link);

    connect.call(input, link.cut);
    connect.call(link.cut, link.press);
    connect.call(link.press, link.gain);
    connect.call(link.gain, link.analyser);

    entry.links.push(link);
    return link.analyser;
  }

  function processed(track, streamId) {
    if (ours.has(track.id) || locals.has(track.id)) return track;

    const existing = entries.get(track.id);
    if (existing && existing.out) {
      if (streamId && !existing.streamId) existing.streamId = streamId;
      return existing.out;
    }

    wake();
    const audio = context();
    const entry = existing || build(track, streamId);

    internal = true;
    const source = audio.createMediaStreamSource(new MediaStream([track]));
    const outlet = audio.createMediaStreamDestination();
    internal = false;

    entry.pre = audio.createAnalyser();
    entry.pre.fftSize = 256;
    entry.preBuffer = new Uint8Array(entry.pre.fftSize);
    connect.call(source, entry.pre);
    connect.call(splice(entry, audio, source), outlet);
    entry.out = outlet.stream.getAudioTracks()[0];
    ours.add(entry.out.id);
    return entry.out;
  }

  function learn(track, el) {
    if (!el || !window.MAIdentity) return;
    for (const entry of entries.values()) {
      if (entry.key !== track.id && (!entry.out || entry.out.id !== track.id)) continue;
      if (!entry.name.startsWith('Speaker ')) return;
      const found = window.MAIdentity.describe(el).name;
      if (found) entry.name = found;
      return;
    }
  }

  function bind(track, el) {
    for (const entry of entries.values()) {
      if (entry.key !== track.id && (!entry.out || entry.out.id !== track.id)) continue;
      entry.el = el;
      el.volume = Math.min(entry.value, 1);
      return;
    }
  }

  function attach(node, stream) {
    const track = stream.getAudioTracks()[0];
    if (!track || ours.has(track.id) || locals.has(track.id)) return;

    const entry = entries.get(track.id) || build(track, null);
    const tail = splice(entry, node.context, node);
    stats.webaudio += 1;

    node.connect = function (...args) {
      return connect.apply(tail, args);
    };
    node.disconnect = function (...args) {
      return disconnect.apply(tail, args);
    };
  }

  function reroute(stream, el) {
    const incoming = stream.getAudioTracks();
    if (!incoming.length) return stream;

    const out = new MediaStream(stream.getVideoTracks());
    let changed = false;

    for (const track of incoming) {
      const replacement = processed(track, null);
      if (replacement !== track) {
        changed = true;
        stats.element += 1;
      }
      learn(replacement, el);
      bind(replacement, el);
      out.addTrack(replacement);
    }

    return changed ? out : stream;
  }

  function remember(stream) {
    for (const track of stream.getTracks()) locals.add(track.id);
    return stream;
  }

  for (const key of ['AudioContext', 'webkitAudioContext']) {
    const Ctor = window[key];
    if (!Ctor) continue;

    const create = Ctor.prototype.createMediaStreamSource;
    if (create) {
      Ctor.prototype.createMediaStreamSource = function (stream) {
        const node = create.call(this, stream);
        if (!internal) {
          try {
            attach(node, stream);
          } catch (error) {
            console.warn('[meet-assist] tap failed', error);
          }
        }
        return node;
      };
    }

    const Wrapped = function (...args) {
      const instance = new Ctor(...args);
      contexts.push(instance);
      return instance;
    };
    Wrapped.prototype = Ctor.prototype;
    Object.setPrototypeOf(Wrapped, Ctor);
    window[key] = Wrapped;
  }

  const receiver = Object.getOwnPropertyDescriptor(window.RTCRtpReceiver.prototype, 'track');
  Object.defineProperty(window.RTCRtpReceiver.prototype, 'track', {
    configurable: true,
    enumerable: true,
    get() {
      const track = receiver.get.call(this);
      return track && track.kind === 'audio' ? processed(track, null) : track;
    },
  });

  const descriptor = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'srcObject');
  const sources = new WeakMap();

  Object.defineProperty(HTMLMediaElement.prototype, 'srcObject', {
    configurable: true,
    enumerable: true,
    get() {
      return sources.get(this) || descriptor.get.call(this);
    },
    set(value) {
      if (!value || typeof value.getAudioTracks !== 'function') {
        sources.delete(this);
        descriptor.set.call(this, value);
        return;
      }
      const replaced = reroute(value, this);
      if (replaced !== value) sources.set(this, value);
      else sources.delete(this);
      descriptor.set.call(this, replaced);
    },
  });

  if (window.RTCPeerConnection) {
    const Original = window.RTCPeerConnection;
    const Wrapped = function (...args) {
      const pc = new Original(...args);
      pc.addEventListener('track', (event) => {
        if (event.track.kind !== 'audio' || ours.has(event.track.id)) return;
        stats.remote += 1;
        const stream = event.streams[0];
        const out = processed(event.track, stream ? stream.id : null);
        if (out === event.track) return;
        for (const item of event.streams) {
          if (!item.getAudioTracks().includes(event.track)) continue;
          item.removeTrack(event.track);
          item.addTrack(out);
        }
        Object.defineProperty(event, 'track', { value: out, configurable: true });
      });
      return pc;
    };
    Wrapped.prototype = Original.prototype;
    Object.setPrototypeOf(Wrapped, Original);
    window.RTCPeerConnection = Wrapped;
    window.webkitRTCPeerConnection = Wrapped;
  }

  const media = navigator.mediaDevices;
  if (media) {
    for (const key of ['getUserMedia', 'getDisplayMedia']) {
      const original = media[key];
      if (!original) continue;
      media[key] = function (...args) {
        return original.apply(this, args).then(remember);
      };
    }
  }

  function measure(link) {
    link.analyser.getByteTimeDomainData(link.buffer);
    let sum = 0;
    for (const sample of link.buffer) {
      const offset = (sample - 128) / 128;
      sum += offset * offset;
    }
    return Math.min(Math.sqrt(sum / link.buffer.length) * 3, 1);
  }

  function level(entry) {
    let peak = 0;
    for (const link of entry.links) peak = Math.max(peak, measure(link));
    return peak;
  }

  function snapshot() {
    const out = [];
    for (const entry of entries.values()) {
      if (entry.track.readyState !== 'live') {
        entries.delete(entry.key);
        continue;
      }
      const output = level(entry);
      const input = entry.pre ? measure({ analyser: entry.pre, buffer: entry.preBuffer }) : output;
      if (Math.max(output, input) > FLOOR) entry.heard = true;
      if (!entry.heard) continue;
      if (entry.name.startsWith('Speaker ')) {
        const found = nameFor(entry.streamId);
        if (found) entry.name = found;
      }
      out.push({
        key: entry.key,
        name: entry.name,
        value: entry.value,
        level: output,
        input,
        routed: Boolean(entry.out),
      });
    }
    stats.slots = entries.size;
    return out;
  }

  function emit(msg) {
    const packet = { channel: CHANNEL, dir: 'toIsolated', frame: FRAME, msg };
    window.postMessage(packet, '*');
    if (window.top !== window) window.top.postMessage(packet, '*');
  }

  function publish() {
    const list = snapshot();
    if (!list.length && !stats.slots) return;
    emit({ t: 'levels', entries: list, stats });
  }

  setInterval(publish, 140);

  window.addEventListener('message', (event) => {
    const data = event.data;
    if (!data || data.channel !== CHANNEL || data.dir !== 'toMain') return;
    const msg = data.msg;
    for (const frame of document.querySelectorAll('iframe')) {
      try {
        if (frame.contentWindow !== event.source) frame.contentWindow.postMessage(data, '*');
      } catch (error) {
        void error;
      }
    }

    if (msg.t === 'gain') {
      const entry = entries.get(msg.key);
      if (!entry) return;
      entry.value = msg.value;
      for (const link of entry.links) link.gain.gain.value = msg.value;
      if (entry.el) entry.el.volume = Math.min(msg.value, 1);
    } else if (msg.t === 'normalize') {
      normalize = msg.on;
      for (const entry of entries.values()) for (const link of entry.links) shape(link);
    } else if (msg.t === 'poll') {
      publish();
    }
  });

  for (const type of ['pointerdown', 'keydown']) window.addEventListener(type, wake, true);

  emit({ t: 'tap', ready: true });
})();
