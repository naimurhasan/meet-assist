(function (root) {
  const INPUT = 'textarea[aria-label], div[contenteditable="true"][aria-label]';
  const MESSAGE = /^(.*?)\n?$/;

  const messages = [];
  const seen = new WeakSet();
  let observer = null;
  let listeners = [];

  function panel() {
    const input = Array.from(document.querySelectorAll(INPUT)).find((node) =>
      /message|chat/i.test(node.getAttribute('aria-label') || ''),
    );
    if (!input) return null;
    let node = input.parentElement;
    for (let depth = 0; node && depth < 8; depth += 1) {
      if (node.scrollHeight > node.clientHeight + 20 || node.childElementCount > 2) return node;
      node = node.parentElement;
    }
    return input.parentElement;
  }

  function harvest(scope) {
    const added = [];
    for (const node of scope.querySelectorAll('div, span')) {
      if (node.children.length || seen.has(node)) continue;
      const text = (node.textContent || '').trim();
      if (!text || text.length < 2) continue;
      seen.add(node);
      added.push({ node, text });
    }
    return added;
  }

  function group(added) {
    const out = [];
    for (const item of added) {
      if (/^\d{1,2}:\d{2}(\s?[AP]M)?$/i.test(item.text)) continue;
      const author = root.MAIdentity.describe(item.node).name;
      out.push({
        at: new Date().toISOString(),
        author: author && author !== item.text ? author : 'Unknown',
        text: item.text.replace(MESSAGE, '$1'),
      });
    }
    return out;
  }

  function announce() {
    for (const fn of listeners) fn(messages.length);
  }

  function watch() {
    const scope = panel();
    if (!scope) return false;
    if (observer) observer.disconnect();
    harvest(scope);
    observer = new MutationObserver(() => {
      const fresh = group(harvest(scope));
      if (!fresh.length) return;
      messages.push(...fresh);
      announce();
    });
    observer.observe(scope, { childList: true, subtree: true });
    return true;
  }

  function onChange(fn) {
    listeners.push(fn);
  }

  function asMarkdown(room) {
    const lines = [`# Google Meet chat — ${room}`, '', `Saved ${new Date().toLocaleString()}`, ''];
    for (const item of messages) {
      lines.push(`**${item.author}** · ${new Date(item.at).toLocaleTimeString()}`, '', item.text, '');
    }
    return lines.join('\n');
  }

  function save(room, format) {
    if (!messages.length) return 'no chat messages captured yet';
    const payload = format === 'json' ? JSON.stringify(messages, null, 2) : asMarkdown(room);
    const blob = new Blob([payload], { type: format === 'json' ? 'application/json' : 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `meet-chat-${room}-${Date.now()}.${format === 'json' ? 'json' : 'md'}`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return `saved ${messages.length} message(s)`;
  }

  function start() {
    if (watch()) return;
    const retry = new MutationObserver(() => {
      if (watch()) retry.disconnect();
    });
    retry.observe(document.body, { childList: true, subtree: true });
  }

  root.MAChat = { start, save, onChange, count: () => messages.length, all: () => messages.slice() };
})(window);
