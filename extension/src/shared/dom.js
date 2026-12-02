(function (root) {
  function walk(node, selector, found, seen) {
    if (!node || seen.has(node)) return found;
    seen.add(node);

    if (node.querySelectorAll) {
      for (const match of node.querySelectorAll(selector)) found.push(match);
      for (const child of node.querySelectorAll('*')) {
        if (child.shadowRoot) walk(child.shadowRoot, selector, found, seen);
      }
    }
    return found;
  }

  function deepQuery(selector) {
    return walk(document, selector, [], new Set());
  }

  function mediaElements() {
    return deepQuery('audio, video').filter((el) => el.srcObject);
  }

  function audioTracks() {
    const tracks = new Map();
    for (const el of mediaElements()) {
      for (const track of el.srcObject.getAudioTracks()) tracks.set(track.id, { track, el });
    }
    return Array.from(tracks.values());
  }

  root.MADom = { deepQuery, mediaElements, audioTracks };
})(window);
