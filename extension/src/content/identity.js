(function (root) {
  const MAX = 64;
  const TILE = '[data-participant-id], [data-requested-participant-id], [data-self-name]';
  const JUNK = /^(\d+|[a-z_]+|[^a-z0-9]+)$/i;
  const PRESENTING = /presenting|presentation|your screen/i;

  function clean(text) {
    return (text || '').trim().replace(/\s+/g, ' ');
  }

  function usable(text) {
    return Boolean(text) && text.length <= MAX && !JUNK.test(text);
  }

  function leafText(scope) {
    const found = [];
    for (const node of scope.querySelectorAll('div, span, h1, h2, h3')) {
      if (node.children.length) continue;
      const text = clean(node.textContent);
      if (usable(text)) found.push(text);
    }
    return found.sort((a, b) => a.length - b.length)[0] || null;
  }

  function fromAttributes(scope) {
    const label = clean(scope.getAttribute('aria-label'));
    if (usable(label)) return label;
    const self = clean(scope.getAttribute('data-self-name'));
    return usable(self) ? self : null;
  }

  function describe(el) {
    const tile = el.closest ? el.closest(TILE) : null;
    let name = null;

    if (tile) name = fromAttributes(tile) || leafText(tile);

    for (let node = el.parentElement, depth = 0; !name && node && depth < 10; depth += 1) {
      name = fromAttributes(node) || leafText(node);
      node = node.parentElement;
    }

    return {
      name,
      presenting: Boolean(name && PRESENTING.test(name)),
      participant: tile
        ? tile.getAttribute('data-participant-id') || tile.getAttribute('data-requested-participant-id')
        : null,
    };
  }

  root.MAIdentity = { describe };
})(window);
