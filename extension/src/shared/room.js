(function (root) {
  function roomFromUrl(href) {
    const match = /meet\.google\.com\/([a-z]{3}-[a-z]{4}-[a-z]{3})/i.exec(href);
    return match ? match[1].toLowerCase() : null;
  }

  root.MARoom = { roomFromUrl };
})(typeof self !== 'undefined' ? self : this);
