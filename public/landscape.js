/*
 * The paper landscape uses its height and pigment to estimate relative depth.
 * A single texture keeps the artwork lightweight. Frames run only while the
 * pointer is moving. The original image is visible throughout initialization.
 * The current/upcoming pointer model is adapted from Bruno Simon's Folio 2025.
 * https://github.com/brunosimon/folio-2025/blob/main/sources/Game/Inputs/Pointer.js
 * See assets/folio-license.txt.
 */
function paperLandscape(host, imageLayer, artworkURL) {
  const imagePosition = parseFloat(getComputedStyle(imageLayer).backgroundPositionY) / 100;
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: "low-power",
  });
  if (!gl) return null;

  const vertex = `
    attribute vec2 point;
    varying vec2 screen;
    void main() {
      screen = vec2(point.x * 0.5 + 0.5, 0.5 - point.y * 0.5);
      gl_Position = vec4(point, 0.0, 1.0);
    }
  `;
  const fragment = `
    precision mediump float;
    varying vec2 screen;
    uniform sampler2D artwork;
    uniform vec2 crop;
    uniform vec2 offset;
    uniform vec2 pointer;
    void main() {
      vec2 uv = offset + crop * screen;
      vec3 pigment = texture2D(artwork, uv).rgb;
      float nearGround = smoothstep(0.37, 0.95, uv.y);
      float foliage = (1.0 - smoothstep(0.25, 0.63, pigment.g)) * nearGround;
      float depth = 0.12 + 0.60 * nearGround + 0.28 * foliage;
      vec2 shifted = clamp(uv + pointer * depth, vec2(0.001), vec2(0.999));
      gl_FragColor = texture2D(artwork, shifted);
    }
  `;
  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }
  const vert = compile(gl.VERTEX_SHADER, vertex);
  const frag = compile(gl.FRAGMENT_SHADER, fragment);
  if (!vert || !frag) return null;
  const program = gl.createProgram();
  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.deleteShader(vert);
  gl.deleteShader(frag);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW,
  );
  const pos = gl.getAttribLocation(program, "point");
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  for (const mode of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D, mode, gl.CLAMP_TO_EDGE);
  for (const mode of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
    gl.texParameteri(gl.TEXTURE_2D, mode, gl.LINEAR);
  const crop = gl.getUniformLocation(program, "crop");
  const offset = gl.getUniformLocation(program, "offset");
  const pointer = gl.getUniformLocation(program, "pointer");
  let loaded = false;
  let disposed = false;
  const img = new Image();
  const resize = new ResizeObserver(() => paint(0, 0));
  function paint(x, y) {
    if (!loaded || disposed) return;
    const w = imageLayer.clientWidth,
      h = imageLayer.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    const width = Math.round(w * ratio),
      height = Math.round(h * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const cw = w / (img.naturalWidth * scale),
      ch = h / (img.naturalHeight * scale);
    gl.uniform2f(crop, cw, ch);
    gl.uniform2f(offset, (1 - cw) * 0.5, (1 - ch) * imagePosition);
    gl.uniform2f(pointer, -x * 0.002, -y * 0.002);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  img.onload = () => {
    if (disposed || !host.isConnected) return;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    loaded = true;
    imageLayer.append(canvas);
    paint(0, 0);
    resize.observe(imageLayer);
  };
  img.src = artworkURL;
  function dispose() {
    if (disposed) return;
    disposed = true;
    resize.disconnect();
    canvas.remove();
    gl.deleteBuffer(buffer);
    gl.deleteTexture(texture);
    gl.deleteProgram(program);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
  canvas.addEventListener("webglcontextlost", () => canvas.remove(), {
    once: true,
  });
  return { paint, dispose };
}
