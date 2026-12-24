// Positions and velocities use the displayed height of the picture as one unit.
// Both the physics step and rasterization run in a single transform feedback pass.
const vertex = `#version 300 es
precision highp float;
layout(location = 0) in vec4 state; // displacement, velocity
layout(location = 1) in float freeTime;
out vec4 nextState;
out float nextTime;
out vec4 tint;

uniform sampler2D image;
uniform ivec2 grid;
uniform vec2 scale, center;
uniform float aspect, pitch, floorY;
uniform float dt, time, gravity, radius, strength, returnRate, ambient;
uniform vec2 pointer, motion;
uniform int action; // 0 idle, 1 sweep, 2 hold, 3 release, 4 global burst
uniform bool mirrored, reset, demo;

vec3 random3(int index) {
  uvec3 x = uint(index) * uvec3(747796405u, 2891336453u, 277803737u);
  x = (x ^ (x >> 16u)) * 2246822519u;
  x = (x ^ (x >> 13u)) * 3266489917u;
  return vec3(x ^ (x >> 16u)) * (1.0 / 4294967296.0);
}

void main() {
  vec2 uv = (vec2(gl_VertexID % grid.x, gl_VertexID / grid.x) + 0.5) / vec2(grid);
  vec2 home = (uv - 0.5) * vec2(aspect, 1.);
  vec3 seed = random3(gl_VertexID + 1);
  vec2 offset = reset ? vec2(0.) : state.xy;
  vec2 v = reset ? vec2(0.) : state.zw;
  float life = reset ? 0. : max(0., freeTime - dt);
  vec2 pos = home + offset;
  bool captured = false;

  if (action > 0) {
    vec2 delta = pos - pointer;
    float dist = length(delta);
    vec2 dir = dist > 0.0001 ? delta / dist : vec2(1., 0.);
    if (action == 1) {
      // Distance to the entire stroke prevents gaps between frames on fast swipes.
      float u = clamp(-dot(delta, motion) / max(dot(motion, motion), .00001), 0., 1.);
      vec2 nearest = delta + motion * u;
      float falloff = 1. - smoothstep(.1 * radius, radius, length(nearest));
      if (falloff > 0.) {
        if (life <= 0.) {
          v += (seed.xy - .5) * vec2(.93, .57) * strength * sqrt(falloff);
        }
        v += (vec2(dir.x, dir.y * .45) * .68 + vec2(0., .62)
                + clamp(motion * 12., vec2(-.8), vec2(.8)))
              * falloff * strength * min(1., dt * 13.);
        life = max(life, (.26 + .56 * seed.z) * (.55 + .45 * falloff) / returnRate);
      }
    } else if (action == 2 && dist < radius * 4.5) {
      // Vary the orbit a little so gathered particles remain visible.
      vec2 target = (seed.xy - .5) * radius * .62;
      vec2 swirl = vec2(-dir.y, dir.x) * (.4 + seed.z);
      v += ((target - delta) * (65. + 55. * strength) + swirl * 4.) * dt;
      v *= exp(-11. * dt);
      life = .18 + .18 * seed.x;
      captured = true;
    } else if (action >= 3 && (action == 4 || dist < radius * 3.8)) {
      float power = action == 4 ? 1. : 1. - smoothstep(radius, radius * 3.8, dist);
      vec2 direction = dir + (seed.xy - .5) * 1.32;
      v = direction * (.45 + seed.z * 1.9) * power * strength;
      life = max(life, (.35 + seed.x * .58) * sqrt(power) / returnRate);
    }
  }

  if (!captured) {
    if (life > 0.) {
      v.y += gravity * dt * (.7 + .6 * seed.x);
      v *= exp(-1.85 * dt);
    } else {
      float k = (5.4 + seed.y * 3.6) * returnRate;
      v -= offset * k * k * dt;
      v *= exp(-1.65 * k * dt);
    }
  }
  offset += v * dt;
  if (home.y + offset.y > floorY && v.y > 0.) {
    offset.y = floorY - home.y;
    v *= vec2(.81, -.25 - .3 * seed.z);
  }
  if (life <= 0. && dot(offset, offset) + dot(v, v) < 0.00000006) {
    offset = vec2(0.);
    v = vec2(0.);
  }
  nextState = vec4(offset, v);
  nextTime = life;

  // Spare a fraction of the sample's tail for a quiet current while idle.
  // This is a per-particle display offset, independent of the velocity buffers.
  float drift = 0.;
  if (ambient > 0.) {
    float edge = uv.x + .058 * sin(uv.y * 14. + time * .63)
              + .045 * sin(uv.y * 24. - time * .44);
    float amount = smoothstep(.41, 1.02, edge);
    float phase = .5 + .5 * sin(time * (.7 + seed.y) + seed.z * 16.);
    float a = max(0., seed.x + amount * .8 + .14 * phase - 1.03);
    drift = ambient * a * a;
    offset += drift * vec2(.45 + .22 * seed.z, .86 * (seed.y - .5) + .09 * sin(time + uv.y * 8.));
  }

  vec4 pixel = texture(image, vec2(mirrored ? 1. - uv.x : uv.x, uv.y));
  vec3 rgb = pixel.rgb;
  if (demo && max(max(rgb.r, rgb.g), rgb.b) < .027) pixel.a = 0.;
  float moving = min(1., length(offset) * 24. + drift * 10.);
  float grain = mix(.84, 1.13, seed.y);
  float opacity = mix(.97, .68, moving);
  float size = max(1., ceil(pitch - .001));
  gl_PointSize = size + moving * (seed.z * 1.7);
  float glow = (1. + moving * (.34 + .55 * seed.x)) * grain;
  tint = vec4(rgb * glow, 1.) * pixel.a * opacity;
  vec2 clip = center + (home + offset) * scale;
  gl_Position = vec4(clip, 0., 1.);
}`;

const fragment = `#version 300 es
precision highp float;
in vec4 tint;
out vec4 color;
void main() { color = tint; }`;

function programFor(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader));
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.transformFeedbackVaryings(program, ['nextState', 'nextTime'], gl.INTERLEAVED_ATTRIBS);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  return program;
}

export function createParticles(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false });
  if (!gl) return null;
  const program = programFor(gl);
  gl.useProgram(program);
  const u = {};
  for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
    const name = gl.getActiveUniform(program, i).name;
    u[name] = gl.getUniformLocation(program, name);
  }
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const param of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) {
    gl.texParameteri(gl.TEXTURE_2D, param, gl.CLAMP_TO_EDGE);
  }
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(7 / 255, 8 / 255, 10 / 255, 1);

  const buffers = [gl.createBuffer(), gl.createBuffer()];
  const vaos = buffers.map(buffer => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0);
    gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16);
    return vao;
  });
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER, null);
  let count, read = 0, reset = true;

  function setGrid(cols, rows) {
    count = cols * rows;
    gl.uniform2i(u.grid, cols, rows);
    for (const buffer of buffers) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, count * 20, gl.DYNAMIC_COPY);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    reset = true;
  }

  function upload(image) {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  }

  function draw(view, params, step) {
    const { width, height } = canvas;
    gl.viewport(0, 0, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.scale, 2 * view.h / view.width, -2 * view.h / view.height);
    gl.uniform2f(u.center, view.x * 2 / view.width - 1, 1 - view.y * 2 / view.height);
    gl.uniform1f(u.floorY, (view.height - view.y - 2) / view.h);
    gl.uniform1f(u.aspect, view.aspect);
    gl.uniform1f(u.pitch, view.h * height / view.height / view.rows * params.size);
    gl.uniform1i(u.mirrored, step.mirrored);
    gl.uniform1i(u.demo, step.demo);
    gl.uniform1i(u.reset, step.reset || reset);
    gl.uniform1f(u.time, step.time);
    gl.uniform1f(u.ambient, step.ambient);
    gl.uniform1f(u.dt, step.dt);
    gl.uniform1f(u.gravity, params.gravity);
    gl.uniform1f(u.radius, params.radius);
    gl.uniform1f(u.strength, params.strength);
    gl.uniform1f(u.returnRate, params.returnRate);
    gl.uniform2f(u.pointer, step.x, step.y);
    gl.uniform2f(u.motion, step.dx, step.dy);
    gl.uniform1i(u.action, step.action);
    gl.bindVertexArray(vaos[read]);
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, buffers[1 - read]);
    gl.beginTransformFeedback(gl.POINTS);
    gl.drawArrays(gl.POINTS, 0, count);
    gl.endTransformFeedback();
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null);
    gl.bindVertexArray(null);
    read = 1 - read;
    reset = false;
  }
  return { setGrid, upload, draw };
}
