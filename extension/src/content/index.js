(function () {
  let room = null;
  let chatCount = 0;

  function source() {
    const stage = window.MATheater.stage();
    const list = window.MASources.collect();
    return stage ? window.MASources.pick(list, stage.id) : list[0];
  }

  function theater() {
    if (window.MATheater.isOpen()) {
      window.MATheater.close();
      return 'theater closed';
    }
    const list = window.MASources.collect();
    if (!list.length) return 'no video yet — wait for a share';
    if (list.length > 1) {
      window.MATheater.toggle();
      window.MATheater.openPicker();
      return null;
    }
    window.MATheater.toggle();
    return null;
  }

  async function float() {
    return window.MAFloat.open(source());
  }

  function mixer() {
    window.MAMixer.open();
    return window.MAMixer.isOpen() ? null : 'volume panel closed';
  }

  function openMixer() {
    if (!window.MAMixer.isOpen()) window.MAMixer.open();
    return null;
  }

  async function capture() {
    return window.MACapture.grab(source());
  }

  function chat(format) {
    return window.MAChat.save(room, format);
  }

  async function record() {
    if (window.MARecord.isRecording()) {
      const stopped = window.MARecord.stop();
      window.MAControlBar.setRecording(false);
      return stopped;
    }

    const target = await window.MAChooser.pick({
      title: 'What should be recorded?',
      note: 'Pick one stream, or record everything you see in this tab — Meet layout, tiles and all. Voices are included either way.',
      extras: [{ label: 'Everything in this tab', value: { kind: 'tab' }, primary: true }],
    });

    const result = await window.MARecord.start(target, room, true);
    window.MAControlBar.setRecording(window.MARecord.isRecording());
    return result;
  }

  function items() {
    return [
      {
        key: 'theater',
        label: () => 'Theater mode',
        hint: 'Alt+F',
        active: () => window.MATheater.isOpen(),
        onClick: theater,
      },
      {
        key: 'float',
        label: () => 'Float over other apps',
        hint: 'Alt+P',
        active: () => window.MAFloat.isOpen(),
        onClick: float,
      },
      {
        key: 'volume',
        label: () => 'Volume control (Beta)',
        hint: 'Alt+V',
        active: () => window.MAMixer.isOpen(),
        onClick: mixer,
      },
      { key: 'capture', label: () => 'Save a screenshot', hint: 'Alt+S', onClick: capture },
      { key: 'chat', label: () => `Save chat (${chatCount})`, hint: 'Alt+C', onClick: () => chat('md') },
      {
        key: 'record',
        label: () =>
          window.MARecord.isRecording() ? `Stop recording ${window.MARecord.what()}` : 'Record this call',
        hint: 'Alt+R',
        active: () => window.MARecord.isRecording(),
        onClick: record,
      },
    ];
  }

  async function perform(action) {
    const result = await action();
    if (typeof result === 'string') window.MAMenu.flash(result);
  }

  function keys(event) {
    if (event.key === 'Escape') {
      if (window.MAMenu.isOpen()) window.MAMenu.close();
      if (window.MATheater.escape()) event.stopPropagation();
      return;
    }

    if (window.MATheater.isOpen() && /^Digit[1-9]$/.test(event.code)) {
      if (window.MATheater.pickIndex(Number(event.code.slice(5)) - 1)) event.preventDefault();
      return;
    }

    if (!event.altKey || event.metaKey || event.ctrlKey) return;
    const actions = {
      KeyF: theater,
      KeyG: () => window.MATheater.openPicker() || theater(),
      KeyP: float,
      KeyV: mixer,
      KeyS: capture,
      KeyC: () => chat(event.shiftKey ? 'json' : 'md'),
      KeyR: record,
    };
    const action = actions[event.code];
    if (!action) return;
    event.preventDefault();
    event.stopPropagation();
    perform(action);
  }

  function commands() {
    window.MAExt.onMessage((msg, sender, respond) => {
      if (msg.t === 'state') {
        respond({ theater: window.MATheater.isOpen(), recording: window.MARecord.isRecording() });
        return true;
      }
      const actions = { theater, float, mixer, 'mixer.open': openMixer, capture, record, chat: () => chat('md') };
      if (actions[msg.t]) perform(actions[msg.t]);
      return false;
    });
  }

  function start() {
    window.MAControlBar.mount(
      (anchor) => window.MAMenu.open(anchor, items()),
      () => {},
    );
    window.addEventListener('keydown', keys, true);
    window.MAChat.start();
    setInterval(() => window.MAControlBar.setRecording(window.MARecord.isRecording()), 2000);
    window.MAChat.onChange((count) => {
      chatCount = count;
    });
    commands();
  }

  function startOnce() {
    if (window.top !== window) return;
    room = window.MARoom.roomFromUrl(location.href);
    if (!room || !document.body) {
      setTimeout(startOnce, 1500);
      return;
    }
    start();
  }

  startOnce();
})();
