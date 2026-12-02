(function (root) {
  const MIN_WIDTH = 240;
  const CAMERA_RATIOS = [16 / 9, 4 / 3, 3 / 2, 1];

  function isMirrored(video) {
    const transform = getComputedStyle(video).transform;
    if (!transform || transform === 'none') return false;
    const match = /matrix\(([^)]+)\)/.exec(transform);
    return match ? parseFloat(match[1].split(',')[0]) < 0 : false;
  }

  function nameOf(node) {
    return root.MAIdentity.describe(node).name;
  }

  function looksLikeCamera(video) {
    const ratio = video.videoWidth / video.videoHeight;
    return CAMERA_RATIOS.some((target) => Math.abs(ratio - target) < 0.02);
  }

  function kindOf(video) {
    if (isMirrored(video)) return 'your camera';
    return looksLikeCamera(video) ? 'camera' : 'screen';
  }

  function score(video, kind) {
    const pixels = video.videoWidth * video.videoHeight;
    const rect = video.getBoundingClientRect();
    const weight = kind === 'screen' ? 2.5 : kind === 'your camera' ? 0.2 : 1;
    return pixels * weight + rect.width * rect.height;
  }

  function trackIdOf(stream) {
    const track = stream.getVideoTracks()[0];
    return track ? track.id : stream.id;
  }

  function describe(video) {
    const kind = kindOf(video);
    const who = root.MAIdentity.describe(video);
    const rect = video.getBoundingClientRect();
    return {
      video,
      stream: video.srcObject,
      id: trackIdOf(video.srcObject),
      kind,
      name: who.name || (kind === 'screen' ? 'Shared screen' : 'Participant'),
      participant: who.participant,
      size: `${video.videoWidth}×${video.videoHeight}`,
      area: rect.width * rect.height,
      score: score(video, kind),
    };
  }

  function dedupe(list) {
    const best = new Map();
    for (const item of list) {
      const seen = best.get(item.id);
      if (!seen || item.area > seen.area) best.set(item.id, item);
    }
    return Array.from(best.values());
  }

  function rank(videos) {
    const usable = videos.filter((video) => video.srcObject && video.videoWidth >= MIN_WIDTH);
    return dedupe(usable.map(describe)).sort((a, b) => b.score - a.score);
  }

  function collect() {
    return rank(root.MADom.deepQuery('video'));
  }

  function pick(list, id) {
    if (!list.length) return null;
    return list.find((item) => item.id === id) || list[0];
  }

  function next(list, id) {
    if (!list.length) return null;
    const at = list.findIndex((item) => item.id === id);
    return list[(at + 1) % list.length];
  }

  root.MASources = { collect, rank, pick, next, isMirrored, nameOf, kindOf };
})(window);
