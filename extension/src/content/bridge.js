(function (root) {
  const CHANNEL = 'meet-assist';
  const listeners = new Set();

  window.addEventListener('message', (event) => {
    const data = event.data;
    if (!data || data.channel !== CHANNEL || data.dir !== 'toIsolated') return;
    for (const fn of listeners) fn(data.msg, data.frame || 'top');
  });

  function toMain(msg) {
    const packet = { channel: CHANNEL, dir: 'toMain', msg };
    window.postMessage(packet, '*');
    for (const frame of document.querySelectorAll('iframe')) {
      try {
        frame.contentWindow.postMessage(packet, '*');
      } catch (error) {
        void error;
      }
    }
  }

  function onMain(fn) {
    listeners.add(fn);
  }

  root.MABridge = { toMain, onMain };
})(window);
