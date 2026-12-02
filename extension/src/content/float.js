(function (root) {
  let video = null;

  function ensure() {
    if (video) return video;
    video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.style.cssText = 'position:fixed;left:-9999px;top:0;width:320px;pointer-events:none';
    video.addEventListener('leavepictureinpicture', stop);
    document.body.appendChild(video);
    return video;
  }

  function stop() {
    if (!video) return;
    video.srcObject = null;
    video.remove();
    video = null;
  }

  async function open(source) {
    if (!source) return 'no video source yet';
    if (document.pictureInPictureElement) {
      await document.exitPictureInPicture().catch(() => {});
      stop();
      return 'floating window closed';
    }
    const node = ensure();
    node.srcObject = source.stream;
    try {
      await node.play();
      await node.requestPictureInPicture();
      return `floating: ${source.name}`;
    } catch (error) {
      stop();
      return `floating window refused: ${error.message}`;
    }
  }

  function isOpen() {
    return Boolean(document.pictureInPictureElement);
  }

  root.MAFloat = { open, stop, isOpen };
})(window);
