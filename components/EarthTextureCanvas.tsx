"use client";

import { useEffect, useRef } from "react";
import type { GlobeFrame, GlobeView } from "@/lib/globe-geometry";

const DAY_TEXTURE = "https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/planets/earth_atmos_2048.jpg";
const NIGHT_TEXTURE = "https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/planets/earth_lights_2048.png";

const VERTEX_SHADER = `
attribute vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision highp float;
uniform vec2 resolution;
uniform float radius;
uniform vec2 rotation;
uniform float sunLongitude;
uniform sampler2D dayMap;
uniform sampler2D nightMap;
const float PI = 3.141592653589793;
const float TAU = 6.283185307179586;

void main() {
  vec2 point = (gl_FragCoord.xy - resolution * 0.5) / radius;
  float distanceSquared = dot(point, point);
  if (distanceSquared > 1.0) discard;

  vec3 local = vec3(point, sqrt(max(0.0, 1.0 - distanceSquared)));
  float cp = cos(-rotation.y);
  float sp = sin(-rotation.y);
  vec3 tilted = vec3(local.x, cp * local.y - sp * local.z, sp * local.y + cp * local.z);
  float cl = cos(rotation.x);
  float sl = sin(rotation.x);
  vec3 world = vec3(cl * tilted.x + sl * tilted.z, tilted.y, -sl * tilted.x + cl * tilted.z);
  world = normalize(world);

  vec2 uv = vec2(0.5 + atan(world.x, world.z) / TAU, 0.5 + asin(clamp(world.y, -1.0, 1.0)) / PI);
  vec3 day = texture2D(dayMap, uv).rgb;
  vec3 lights = texture2D(nightMap, uv).rgb;

  vec3 sun = vec3(sin(sunLongitude), 0.0, cos(sunLongitude));
  float illumination = dot(world, sun);
  float dayFactor = smoothstep(-0.12, 0.16, illumination);
  vec3 nightBase = day * vec3(0.11, 0.16, 0.25);
  vec3 daylight = day * (0.76 + max(illumination, 0.0) * 0.24);
  vec3 colour = mix(nightBase, daylight, dayFactor);
  colour += lights * (1.0 - dayFactor) * vec3(1.2, 0.82, 0.56);

  float limb = pow(1.0 - local.z, 2.0);
  colour += vec3(0.12, 0.31, 0.58) * limb * 0.8;
  float edge = smoothstep(0.0, 0.035, 1.0 - distanceSquared);
  gl_FragColor = vec4(colour * edge, 1.0);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Unable to create globe shader");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader) || "Globe shader compilation failed";
    gl.deleteShader(shader);
    throw new Error(message);
  }
  return shader;
}

function loadTexture(gl: WebGLRenderingContext, url: string, unit: number): Promise<WebGLTexture> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      const texture = gl.createTexture();
      if (!texture) { reject(new Error("Unable to create globe texture")); return; }
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
      resolve(texture);
    };
    image.onerror = () => reject(new Error("Earth imagery could not be loaded"));
    image.src = url;
  });
}

/** A lit, textured Earth rendered behind the accessible SVG marker layer. */
export function EarthTextureCanvas({ view, frame }: { view: GlobeView; frame: GlobeFrame }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef<(() => void) | null>(null);
  const viewRef = useRef(view);
  viewRef.current = view;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || frame.width < 1 || frame.height < 1) return;
    const gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: false });
    if (!gl) return;

    let disposed = false;
    let intervalId = 0;
    let program: WebGLProgram | null = null;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(frame.width * pixelRatio);
    canvas.height = Math.round(frame.height * pixelRatio);
    gl.viewport(0, 0, canvas.width, canvas.height);

    try {
      const vertex = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
      const fragment = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
      program = gl.createProgram();
      if (!program) throw new Error("Unable to create globe program");
      gl.attachShader(program, vertex);
      gl.attachShader(program, fragment);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || "Globe program link failed");
      gl.useProgram(program);

      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
      const position = gl.getAttribLocation(program, "position");
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

      const uniforms = {
        resolution: gl.getUniformLocation(program, "resolution"),
        radius: gl.getUniformLocation(program, "radius"),
        rotation: gl.getUniformLocation(program, "rotation"),
        sunLongitude: gl.getUniformLocation(program, "sunLongitude"),
        dayMap: gl.getUniformLocation(program, "dayMap"),
        nightMap: gl.getUniformLocation(program, "nightMap"),
      };
      gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
      gl.uniform1f(uniforms.radius, (Math.min(frame.width, frame.height) / 2 - 16) * pixelRatio);
      gl.uniform2f(uniforms.rotation, view.longitude * Math.PI / 180, view.latitude * Math.PI / 180);
      gl.uniform1i(uniforms.dayMap, 0);
      gl.uniform1i(uniforms.nightMap, 1);

      const render = () => {
        if (disposed) return;
        const currentView = viewRef.current;\n        gl.uniform2f(uniforms.rotation, currentView.longitude * Math.PI / 180, currentView.latitude * Math.PI / 180);\n        const now = new Date();
        const utcHour = now.getUTCHours() + now.getUTCMinutes() / 60 + now.getUTCSeconds() / 3600;
        const sunLongitude = Math.PI - utcHour * Math.PI / 12;
        gl.uniform1f(uniforms.sunLongitude, sunLongitude);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      };
      drawRef.current = render;
      Promise.all([loadTexture(gl, DAY_TEXTURE, 0), loadTexture(gl, NIGHT_TEXTURE, 1)])
        .then(() => { if (!disposed) render(); })
        .catch(() => { /* The geographic SVG layer remains as a graceful fallback. */ });
      render();
      intervalId = window.setInterval(render, 60_000);
    } catch {
      // WebGL is optional: the geographic SVG remains interactive if shaders are unavailable.
    }

    return () => {
      disposed = true;
      window.clearInterval(intervalId);
      drawRef.current = null;
      if (program) gl.deleteProgram(program);
      const loseContext = gl.getExtension("WEBGL_lose_context");
      loseContext?.loseContext();
    };
  }, [frame.width, frame.height]);\n\n  useEffect(() => { drawRef.current?.(); }, [view]);

  return <canvas ref={canvasRef} className="earth-texture-canvas" aria-hidden="true" />;
}
