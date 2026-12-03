let stream = null;
let context = null;
let source = null;
let gain = null;

function clamp(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, Math.min(3, number)) : 1;
}

async function stop() {
  if (source) source.disconnect();
  if (gain) gain.disconnect();
  if (stream) stream.getTracks().forEach((track) => track.stop());
  if (context && context.state !== 'closed') await context.close();
  stream = null;
  context = null;
  source = null;
  gain = null;
}

async function start(streamId, value) {
  await stop();
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        mandatory: {
          chromeMediaSource: 'tab',
          chromeMediaSourceId: streamId,
        },
      },
      video: false,
    });
    context = new AudioContext();
    source = context.createMediaStreamSource(stream);
    gain = context.createGain();
    gain.gain.value = clamp(value);
    source.connect(gain);
    gain.connect(context.destination);
    if (context.state === 'suspended') await context.resume();
    return { ok: true };
  } catch (error) {
    await stop();
    return { ok: false, error: error.message };
  }
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (!message || message.target !== 'meet-assist-offscreen') return;
  if (message.type === 'start') {
    start(message.streamId, message.masterGain).then(respond);
    return true;
  }
  if (message.type === 'gain') {
    if (gain && context) gain.gain.setTargetAtTime(clamp(message.value), context.currentTime, 0.015);
    respond({ ok: Boolean(gain) });
    return false;
  }
  if (message.type === 'stop') {
    stop().then(() => respond({ ok: true }));
    return true;
  }
});
