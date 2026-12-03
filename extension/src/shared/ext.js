(function (root) {
  const api = root.browser && root.browser.runtime ? root.browser : root.chrome;

  function get(defaults) {
    const result = api.storage.local.get(defaults);
    return result && result.then ? result : new Promise((resolve) => api.storage.local.get(defaults, resolve));
  }

  function set(values) {
    const result = api.storage.local.set(values);
    return result && result.then ? result : new Promise((resolve) => api.storage.local.set(values, resolve));
  }

  function onMessage(handler) {
    api.runtime.onMessage.addListener(handler);
  }

  function send(tabId, message) {
    const result = api.tabs.sendMessage(tabId, message);
    return result && result.then
      ? result
      : new Promise((resolve) => api.tabs.sendMessage(tabId, message, resolve));
  }

  function sendRuntime(message) {
    const result = api.runtime.sendMessage(message);
    return result && result.then
      ? result
      : new Promise((resolve, reject) => api.runtime.sendMessage(message, (response) => {
        const error = api.runtime.lastError;
        if (error) reject(new Error(error.message));
        else resolve(response);
      }));
  }

  function onRuntimeMessage(handler) {
    api.runtime.onMessage.addListener(handler);
  }

  function tabs(query) {
    const result = api.tabs.query(query);
    return result && result.then ? result : new Promise((resolve) => api.tabs.query(query, resolve));
  }

  root.MAExt = { get, set, onMessage, onRuntimeMessage, send, sendRuntime, tabs };
})(typeof self !== 'undefined' ? self : this);
