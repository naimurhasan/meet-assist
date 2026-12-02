(function (root) {
  function frameOf(video) {
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas;
  }

  function toBlob(canvas) {
    return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  }

  function download(blob, name) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function filename(source) {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const name = source.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
    return `meet-${name}-${stamp}.png`;
  }

  async function grab(source) {
    if (!source) return 'no video source yet';
    const video = source.video;
    if (!video.videoWidth) return 'that source has no picture yet';

    const blob = await toBlob(frameOf(video));
    if (!blob) return 'could not read the frame';

    download(blob, filename(source));
    return `saved ${source.size} frame`;
  }

  root.MACapture = { grab };
})(window);
