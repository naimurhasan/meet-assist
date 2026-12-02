(function (root) {
  function toUnit(x, y, rect) {
    return [(x - rect.left) / rect.width, (y - rect.top) / rect.height];
  }

  function toPixels(point, width, height) {
    return [point[0] * width, point[1] * height];
  }

  function fitRect(srcW, srcH, boxW, boxH) {
    const scale = Math.min(boxW / srcW, boxH / srcH);
    const width = srcW * scale;
    const height = srcH * scale;
    return { left: (boxW - width) / 2, top: (boxH - height) / 2, width, height };
  }

  root.MACoords = { toUnit, toPixels, fitRect };
})(typeof self !== 'undefined' ? self : this);
