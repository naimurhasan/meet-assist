(function (root) {
  function report() {
    const media = root.MADom.mediaElements();
    const rows = media.map((el) => ({
      tag: el.tagName.toLowerCase(),
      audio: el.srcObject.getAudioTracks().length,
      video: el.srcObject.getVideoTracks().length,
      muted: el.muted,
      paused: el.paused,
      inShadow: el.getRootNode() !== document,
      name: root.MAIdentity.describe(el).name || '—',
      size: el.videoWidth ? `${el.videoWidth}×${el.videoHeight}` : '',
    }));

    console.table(rows);
    console.info('[meet-assist] media elements:', media.length,
      '| audio tracks:', root.MADom.audioTracks().length,
      '| mixer entries:', root.MAAudio.count());
    return rows;
  }

  root.MADebug = { report };
})(window);
