(function (root) {
  const CONFIRMED = 'recordingConfirmed';
  const MIME = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];

  let recorder = null;
  let chunks = [];
  let started = 0;
  let mic = null;
  let label = '';
  let tab = null;

  function codec() {
    return MIME.find((type) => MediaRecorder.isTypeSupported(type)) || '';
  }

  async function permitted() {
    const stored = await root.MAExt.get({ [CONFIRMED]: false });
    if (stored[CONFIRMED]) return true;
    const agreed = window.confirm(
      'Meet Assist will record this call to a local file.\n\n' +
        'Other participants are NOT told, unlike Meet’s own recording. ' +
        'Recording people without their knowledge is illegal in some places.\n\n' +
        'Confirm you have permission from everyone in this call.',
    );
    if (agreed) await root.MAExt.set({ [CONFIRMED]: true });
    return agreed;
  }

  async function withMic(stream) {
    try {
      mic = await navigator.mediaDevices.getUserMedia({ audio: true });
      const audio = new (window.AudioContext || window.webkitAudioContext)();
      const merge = audio.createMediaStreamDestination();
      audio.createMediaStreamSource(mic).connect(merge);
      for (const track of stream.getAudioTracks()) {
        audio.createMediaStreamSource(new MediaStream([track])).connect(merge);
      }
      return merge.stream.getAudioTracks();
    } catch {
      return stream.getAudioTracks();
    }
  }

  function callAudio() {
    root.MAAudio.list();
    if (root.MAAudio.count()) return root.MAAudio.mixed();

    const direct = root.MADom.audioTracks().map((item) => item.track);
    if (!direct.length) return new MediaStream();

    const audio = new (window.AudioContext || window.webkitAudioContext)();
    const merge = audio.createMediaStreamDestination();
    for (const track of direct) {
      audio.createMediaStreamSource(new MediaStream([track])).connect(merge);
    }
    return merge.stream;
  }

  function save(room) {
    const blob = new Blob(chunks, { type: 'video/webm' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `meet-${room}-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.webm`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 8000);
    chunks = [];
  }

  async function tabStream() {
    tab = await navigator.mediaDevices.getDisplayMedia({
      video: { displaySurface: 'browser' },
      audio: true,
      preferCurrentTab: true,
    });
    return tab;
  }

  async function start(target, room, includeMic) {
    if (!target) return null;
    if (!(await permitted())) return 'recording cancelled';

    let video;
    let extra = [];
    if (target.kind === 'tab') {
      const stream = await tabStream().catch(() => null);
      if (!stream) return 'tab recording cancelled';
      video = stream.getVideoTracks();
      extra = stream.getAudioTracks();
      label = 'everything in this tab';
    } else {
      video = target.source.stream.getVideoTracks();
      label = `${target.source.name} (${target.source.size})`;
    }
    const audio = includeMic ? await withMic(callAudio()) : callAudio().getAudioTracks();
    const stream = new MediaStream([...video, ...audio, ...extra]);

    recorder = new MediaRecorder(stream, { mimeType: codec() });
    chunks = [];
    recorder.ondataavailable = (event) => event.data.size && chunks.push(event.data);
    recorder.onstop = () => {
      save(room);
      if (mic) mic.getTracks().forEach((track) => track.stop());
      if (tab) tab.getTracks().forEach((track) => track.stop());
      mic = null;
      tab = null;
      recorder = null;
    };
    recorder.start(4000);
    started = Date.now();
    return `recording ${label}`;
  }

  function stop() {
    if (!recorder) return 'not recording';
    const seconds = Math.round((Date.now() - started) / 1000);
    recorder.stop();
    return `saved ${Math.floor(seconds / 60)}m ${seconds % 60}s of ${label}`;
  }

  function isRecording() {
    return Boolean(recorder && recorder.state === 'recording');
  }

  root.MARecord = { start, stop, isRecording, what: () => label };
})(window);
