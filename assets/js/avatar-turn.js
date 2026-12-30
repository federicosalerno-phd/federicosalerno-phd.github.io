const SLOTS = 6, CELLS = 40, FILL = [[5, 175], [185, 355]];
const VS1 = `#version 300 es
precision highp float; precision highp sampler2D;
uniform vec4 box; uniform vec2 dest, sheet; uniform float cell, big; uniform int count; uniform sampler2D pts, grid; uniform vec2 far;
out vec2 at; out vec2 more;
void main() {
  vec2 ij = vec2(gl_VertexID % ${CELLS + 1}, gl_VertexID / ${CELLS + 1}), p = clamp((floor(box.xy / cell) + ij) * cell, box.xy, box.xy + box.zw); vec4 G = vec4(0.);
  if (count < 0) { vec2 g = max(p / cell, 0.); ivec2 a = ivec2(floor(g)), m = textureSize(grid, 0) - 1; g -= vec2(a); G = mix(mix(texelFetch(grid, min(a, m), 0), texelFetch(grid, min(a + ivec2(1, 0), m), 0), g.x), mix(texelFetch(grid, min(a + ivec2(0, 1), m), 0), texelFetch(grid, min(a + 1, m), 0), g.x), g.y); }
  else if (count > 0) {
    float s = 0., n = 1e9; for (int i = 0; i < count; i++) { vec2 d = texelFetch(pts, ivec2(i, 0), 0).xy - p; n = min(n, dot(d, d)); }
    for (int i = 0; i < count; i++) { vec4 a = texelFetch(pts, ivec2(i, 0), 0); vec2 d = a.xy - p; float w = exp((n - dot(d, d)) * far.x); if (w > .002) { G += w * vec4(a.zw, texelFetch(pts, ivec2(i, 1), 0).xy); s += w; } }
    G /= s;
  }
  at = (p - box.xy) / big; more = G.zw; vec2 q = (p + G.xy - dest) / sheet; gl_Position = vec4(q * 2. - 1., 0., 1.);
}`;
const LOOK = `
float depth(sampler2D t, vec2 r, float w, vec2 T, vec3 k) {
  float d = texture(t, r / T).r; if (k.z > 0.) { float b = texture(t, (r + vec2(3. * w, 0.)) / T).r; if (b > .3) d = mix(d, texture(t, (r + vec2(2. * w, 0.)) / T).r, clamp((b - .5) * 4. + .5, 0., 1.)); } return k.x + d * k.y;
}
vec3 rgb(float y, vec2 c, float e) { c -= .50196; return pow(clamp(vec3(y + 1.402 * c.y, y - .344136 * c.x - .714136 * c.y, y + 1.772 * c.x), 0., 1.), vec3(e)); }
float cover(float a, float k) { return clamp((a - .008) * k, 0., 1.); }      `;
const FS1 = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 at, more; uniform sampler2D tone, tint; uniform vec2 size, hem, half_; uniform float inv, cov; uniform vec3 deep; uniform vec4 off; layout(location = 0) out vec4 o; layout(location = 1) out vec4 k;
${LOOK}
void main() {
  vec2 T = vec2(textureSize(tone, 0)), s = size, p = clamp(at, vec2(.5), s - .5), h = clamp(at * .5, vec2(.5), s * .5 - .5), r = clamp(at * .25, vec2(.5), s * .25 - .5);
  float a = cover(texture(tone, (p + off.xy + vec2(0., s.y)) / T).r, cov); if (a <= 0.) discard;
  float w = texture(tone, (r + off.xy + vec2(half_.x, 2. * s.y)) / T).r, d = depth(tone, r + off.xy + vec2(0., 2. * s.y), half_.x, T, deep);
  if (hem.y > 0.) { float t = clamp((more.y - hem.x) / (hem.y - hem.x), 0., 1.); w *= t * t * (3. - 2. * t); }
  o = vec4(rgb(texture(tone, (p + off.xy) / T).r, texture(tint, (h + off.zw) / vec2(textureSize(tint, 0))).rg, inv), 1.) * a * w; d = floor(clamp(d + more.x / 255., 0., .996) * 65280.); k = vec4(floor(d / 256.) / 255., mod(d, 256.) / 255., w, 0.);
}`;
const VS2 = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;
const FS2 = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D sheet, keys, t0, c0, t1, c1, t2, c2, t3, c3; uniform int arm; uniform vec4 b3, f0, f1, f2, f3; uniform vec3 e3; uniform float near; uniform ivec4 slot[${SLOTS}], from[${SLOTS}]; uniform vec4 b0, b1, b2; uniform vec3 e0, e1, e2; uniform vec3 k1, k2; uniform sampler2D seat; uniform float thin; uniform vec2 org; uniform vec3 ground; out vec4 o;
${LOOK}
const float NO = 9.;
vec4 put(vec4 acc, vec4 l) { return l + acc * min(1., (1. - l.a) / max(acc.a, 1e-5)); }
vec4 look(sampler2D t, sampler2D c, vec4 b, vec3 e, vec4 f, vec2 p, vec3 deep, out float d) {
  d = NO; vec2 q = (p - b.xy) / e.y; if (b.z <= 0. || any(lessThan(q, vec2(0.))) || any(greaterThanEqual(q, b.zw))) return vec4(0.);
  bool same = e.y == 1.; ivec2 i = ivec2(q) + ivec2(f.xy); vec2 T, m; float a, y;
  if (same) a = cover(texelFetch(t, i + ivec2(0, int(b.w)), 0).r, e.z); else { T = vec2(textureSize(t, 0)); m = clamp(q, vec2(.5), b.zw - .5) + f.xy; a = cover(texture(t, (m + vec2(0., b.w)) / T).r, e.z); }
  if (a <= 0.) return vec4(0.); if (same) y = texelFetch(t, i, 0).r; else y = texture(t, m / T).r;
  vec2 h = clamp(q * .5, vec2(.5), b.zw * .5 - .5); if (deep.y > 0.) d = depth(t, clamp(q * .25, vec2(.5), b.zw * .25 - .5) + f.xy + vec2(0., 2. * b.w), b.z * .25, vec2(textureSize(t, 0)), deep);
  return vec4(rgb(y, texture(c, (h + f.zw) / vec2(textureSize(c, 0))).rg, e.x), 1.) * a;
}
vec4 pile(vec4 acc, vec4 L[4], float K[4]) { for (int i = 0; i < 4; i++) { int m = 0; float f = -1.; for (int j = 0; j < 4; j++) if (K[j] < NO && K[j] > f) { f = K[j]; m = j; } if (f < 0.) break; acc = put(acc, L[m]); K[m] = NO; } return acc; }
bool has(sampler2D t, vec4 b, float k, vec4 f, vec2 p) { vec2 q = (p - b.xy) / k; return b.z > 0. && all(greaterThanEqual(q, vec2(0.))) && all(lessThan(q, b.zw)) && cover(texelFetch(t, ivec2(q) + ivec2(f.xy) + ivec2(0, int(b.w)), 0).r, 2.035) > .5; }
void main() {
  vec2 p = vec2(gl_FragCoord.x - org.x, org.y - gl_FragCoord.y); ivec2 ip = ivec2(floor(p)); float none; vec4 acc = look(t0, c0, b0, e0, f0, p, vec3(0.), none);
  vec4 J[2]; float D[2], dl = NO, dr = NO, full = 1., tot = 1.; vec4 l[${SLOTS}]; vec2 k[${SLOTS}];
  for (int i = 0; i < ${SLOTS}; i++) {
    k[i] = vec2(NO, 0.); if (slot[i].z == 0) continue; ivec2 q = ip - from[i].xy; if (any(lessThan(q, ivec2(0))) || any(greaterThanEqual(q, slot[i].zw))) continue;
    vec3 u = texelFetch(keys, slot[i].xy + q, 0).rgb; vec2 v = vec2((u.r * 255. + u.g * 255. / 256.) / 255., u.b); if (v.y < .02) continue; k[i] = v; l[i] = texelFetch(sheet, slot[i].xy + q, 0);
    if (from[i].w == 1) dl = v.x; if (from[i].w == 2) dr = v.x;
  }
  for (int g = 0; g < 2; g++) {
    float d = NO, e = NO, a = 0., b = 0., ta = 0., tb = 0.; vec4 A = vec4(0.), B = vec4(0.); for (int i = 0; i < ${SLOTS}; i++) if (from[i].z == g) d = min(d, k[i].x);
    if (d < NO) for (int i = 0; i < ${SLOTS}; i++) if (from[i].z == g && k[i].x < NO) { float c = l[i].a / k[i].y * min(1., 6. * k[i].y); float w = g == 1 ? clamp((3.5 - (k[i].x - d) * 255.) / 3., 0., 1.) : k[i].x <= d + 5.5 / 255. ? 1. : 0.;
      A += l[i] * w; a += k[i].y * w; B += l[i] * (1. - w); b += k[i].y * (1. - w); if (w > 0.) ta = max(ta, c); if (w < 1.) { tb = max(tb, c); e = min(e, k[i].x); } }
    A = a > 0. ? A / a : vec4(0.); B = b > 0. ? B / b : vec4(0.); A *= max(1., ta / max(A.a, 1e-4)); B *= max(1., tb / max(B.a, 1e-4));
    D[g] = d; J[g] = put(B, A);
    if (g == 0 && b > 0. && a < .4 * (a + b)) { float s = clamp(a / (a + b) * 5. - 1., 0., 1.); J[0] = mix(B, J[0], s); if (s < .5) D[0] = e; }
    if (g == 1) { tot = a + b; full = clamp((tot - .35) / .6, 0., 1.); }
  }
  float dj = D[0] < NO ? max(D[0] - 5. / 255., 0.) : NO, x, y; vec4 L[4]; float K[4]; L[0] = J[1]; K[0] = D[1]; L[1] = J[0]; K[1] = dj; L[2] = look(t1, c1, b1, e1, f1, p, k1, x); L[3] = look(t2, c2, b2, e2, f2, p, k2, y);
  float up = D[1] - .5 / 255.; if (x < D[1] && x > up) x = D[1] + 1e-4; if (y < D[1] && y > up) y = D[1] + 1e-4;
  if (x < NO && dl < NO && dl <= dr) x = min(x, dj - .5 / 255.); if (y < NO && dr < NO && dr <= dl) y = min(y, dj - .5 / 255.); K[2] = x; K[3] = y;
  if (arm > 0 && all(greaterThanEqual(p, b3.xy)) && all(lessThan(p, b3.xy + b3.zw * e3.y)) && (1. - L[0].a) * (1. - L[1].a) * (1. - L[2].a) * (1. - L[3].a) > .004) {
    float z; vec4 f = look(t3, c3, b3, e3, f3, p, vec3(0.), z); bool on = false;
    if (f.a > 0.) for (int i = 1; i <= 8 && !on; i++) { vec2 o = vec2(float(i) * near, 0.); on = arm == 1 ? has(t1, b1, e1.y, f1, p + o) || has(t1, b1, e1.y, f1, p - o) : has(t2, b2, e2.y, f2, p + o) || has(t2, b2, e2.y, f2, p - o); }
    if (on) acc = put(acc, f);
  }
  float z5 = thin > 0. ? texelFetch(seat, ivec2(gl_FragCoord.xy), 0).r : 0.;
  if (z5 > 0.) { float w = 1. - z5 + 4. / 255.; vec4 in_ = vec4(5., 5., 4., 255.) / 255.; if (x < NO && K[2] > w) { K[2] = NO; in_ = put(in_, L[2]); } if (y < NO && K[3] > w) { K[3] = NO; in_ = put(in_, L[3]); } acc += in_ * (1. - min(acc.a, 1.)); }
  if (thin > 0. && z5 > 0.) { float a = max(K[2] < NO ? L[2].a : 0., K[3] < NO ? L[3].a : 0.); L[0] *= mix(full, 1., a); } else if (thin > 1.5) L[0] *= clamp((tot - .1) / .15, 0., 1.);
  bool two = D[0] < NO && D[1] < NO; float f = two ? D[1] - dj : 0., s = fwidth(f), z0 = K[1]; s = two ? clamp(f / clamp(s, 1. / 255., 40. / 255.) + .5, 0., 1.) : 1.;
  if (two && s > 0. && s < 1.) { K[1] = min(z0, K[0] - 1e-4); vec4 a = pile(acc, L, K); K[1] = max(z0, K[0] + 1e-4); acc = mix(pile(acc, L, K), a, s); }
  else acc = pile(acc, L, K);
  o = ground.x < 0. ? acc : vec4(acc.rgb + ground * (1. - min(acc.a, 1.)), 1.);
}`;
// the same with an arm in the hand: a program of its own, made after the first, so the turn does not wait for it
const FS2M = [["uniform vec3 k1, k2;", "uniform vec3 k1, k2; uniform mat4 m1, m2; uniform vec4 w1, w2; uniform vec3 z1, z2; uniform vec2 far1, far2; uniform vec3 y1, y2; uniform mat3 s1, s2; uniform sampler2D t5, c5, t6, c6; uniform vec4 b5, f5, b6, f6; uniform vec3 e5, e6, k5, k6;"], ["vec4 put(vec4 acc, vec4 l)", "bool soft = false;\nvec4 put(vec4 acc, vec4 l)"], ["bool same = e.y == 1.;", "bool same = e.y == 1. && !soft;"], ["bool has(sampler2D t, vec4 b,", "float bent(vec4 w, vec2 p) { return w.w > 0. ? smoothstep(-1., 1., (dot(w.xy, p) - w.z) * w.w) : 1.; }\nvec2 mv(vec4 m, vec2 o, vec2 p) { return vec2(dot(m.xy, p), dot(m.zw, p)) + o; }\nfloat seg(vec3 p, vec3 a, vec3 b) { vec3 v = b - a; return length(p - a - v * clamp(dot(p - a, v) / dot(v, v), 0., 1.)); }\n// an arm of two movements: two stiff pieces. For each a try: its point in the film; where the tries do not come to rest on one point there is nothing\nvec4 pair(sampler2D t, sampler2D c, vec4 b, vec3 e, vec4 f, vec2 p, vec3 deep, mat4 m, vec3 z, vec3 y, mat3 S, sampler2D t5, sampler2D c5, vec4 b5, vec3 e5, vec4 f5, vec3 k5, out float d) {\n  float px = near * .5; vec3 Z = vec3(1., 1., 1000. * px), A = S[0] * Z, B = S[1] * Z, E = S[2] * Z; vec2 F = mv(m[0], m[2].xy, p), U = mv(m[1], m[2].zw, p); vec4 L0 = vec4(0.); d = NO; soft = true;\n  // the upper arm is the one of the film with the same shoulder and the arm straight, where nothing hides it; the last fifth, at the elbow, is of this film\n  vec4 H = vec4(0.); float h = NO, r = 0.; vec3 v = B - A;\n  if (b5.z > 0.) {\n    float o = 1., x; vec2 q;\n    for (int i = 0; i < 3; i++) { q = mix(p, U, o); vec2 u = (q - b5.xy) / e5.y; r = dot(vec3(q, depth(t5, clamp(u * .25, vec2(.5), b5.zw * .25 - .5) + f5.xy + vec2(0., 2. * b5.w), b5.z * .25, vec2(textureSize(t5, 0)), k5) * Z.z) - A, v) / dot(v, v); o = smoothstep(0., 1., (r + .05) * 4.); }\n    if (r < 1.05) { H = look(t5, c5, b5, e5, f5, q, k5, x); if (x < NO && H.a > 0.) h = clamp(x + dot(y, vec3(p, 1.)) * o, 0., .996); else H = vec4(0.); }\n  }\n  for (int n = 0; n < 2; n++) {\n    float s = n == 0 ? 1. : 0., o = 1., g = 0., x = NO; vec2 q; vec4 l = vec4(0.);\n    for (int i = 0; i < 4; i++) {\n      q = mix(mix(p, U, o), F, s); vec2 u = (q - b.xy) / e.y; float D = depth(t, clamp(u * .25, vec2(.5), b.zw * .25 - .5) + f.xy + vec2(0., 2. * b.w), b.z * .25, vec2(textureSize(t, 0)), deep); vec3 P = vec3(q, D * Z.z);\n      s = smoothstep(0., 1., (seg(P, A, B) - seg(P, B, E)) / (32. * px) + .5); g = dot(P - A, v) / dot(v, v); o = smoothstep(0., 1., (g + .05) * 4.);\n    }\n    if (length(mix(mix(p, U, o), F, s) - q) < 3. * px) { l = look(t, c, b, e, f, q, deep, x); if (x >= NO) l = vec4(0.); else x = clamp(x + mix(dot(y, vec3(p, 1.)) * o, dot(z, vec3(p, 1.)), s), 0., .996); }\n    if (n == 1 && b5.z > 0.) { if (H.a > 0.) { float w = smoothstep(.8, .95, r) * smoothstep(.2, .8, l.a); l = H * (1. - w) + l * w; if (w < .5) x = h; } else l *= smoothstep(.8, .95, g); }\n    if (l.a <= 0.) continue;\n    if (d >= NO) { L0 = l; d = x; } else if (x < d) { L0 = put(L0, l); d = x; } else L0 = put(l, L0);\n  }\n  soft = false; return L0;\n}\n// an arm, moved: one map at the hand and one at the joint, and between them by how deep the point is along the arm\nvec4 moved(sampler2D t, sampler2D c, vec4 b, vec3 e, vec4 f, vec2 p, vec3 deep, mat4 m, vec4 w, vec3 z, vec2 far, vec3 y, mat3 S, sampler2D t5, sampler2D c5, vec4 b5, vec3 e5, vec4 f5, vec3 k5, out float d) {\n  if (m[3].x < .5) return look(t, c, b, e, f, p, deep, d); if (m[3].w > .5) return pair(t, c, b, e, f, p, deep, m, z, y, S, t5, c5, b5, e5, f5, k5, d);\n  float k = bent(w, p), v = 1.; vec2 qh = mv(m[0], m[2].xy, p), qj = mv(m[1], m[2].zw, p); vec4 l; soft = true;\n  for (int n = 0; n < 3; n++) {\n    if (n == 2 && far.y > far.x) break; float s = far.x == far.y || (far.y < far.x) == (n == 0) ? 1. : 0.; vec2 q = mix(qj, qh, s); v = n == 2 ? 0. : 1.;      // an arm that comes to the eye: what is deeper than its joint is the jacket around it, and stays: v\n    if (far.x != far.y) for (int i = 0; i < 4; i++) { vec2 u = (mix(p, q, k * v) - b.xy) / e.y; float y = depth(t, clamp(u * .25, vec2(.5), b.zw * .25 - .5) + f.xy + vec2(0., 2. * b.w), b.z * .25, vec2(textureSize(t, 0)), deep); s = clamp((y - far.x) / (far.y - far.x), 0., 1.); q = mix(qj, qh, s); v = far.y > far.x ? 1. : 1. - smoothstep(-.04, -.012, y - far.x); }\n    l = look(t, c, b, e, f, mix(p, q, k * v), deep, d); if (d < NO) d = clamp(d + (far.x == far.y ? dot(z, vec3(p, 1.)) : mix(m[3].z, m[3].y, s)) * k * v, 0., .996); if (l.a > .5 || far.x == far.y) break;\n  }\n  soft = false; return l;\n}\nvec2 back1(vec2 p) { return m1[3].x < .5 ? p : mix(p, mv(m1[0], m1[2].xy, p), bent(w1, p)); }\nvec2 back2(vec2 p) { return m2[3].x < .5 ? p : mix(p, mv(m2[0], m2[2].xy, p), bent(w2, p)); }\nbool has(sampler2D t, vec4 b,"], ["L[2] = look(t1, c1, b1, e1, f1, p, k1, x); L[3] = look(t2, c2, b2, e2, f2, p, k2, y);", "L[2] = moved(t1, c1, b1, e1, f1, p, k1, m1, w1, z1, far1, y1, s1, t5, c5, b5, e5, f5, k5, x); L[3] = moved(t2, c2, b2, e2, f2, p, k2, m2, w2, z2, far2, y2, s2, t6, c6, b6, e6, f6, k6, y);"], ["has(t1, b1, e1.y, f1, p + o) || has(t1, b1, e1.y, f1, p - o)", "has(t1, b1, e1.y, f1, back1(p + o)) || has(t1, b1, e1.y, f1, back1(p - o))"], ["has(t2, b2, e2.y, f2, p + o) || has(t2, b2, e2.y, f2, p - o)", "has(t2, b2, e2.y, f2, back2(p + o)) || has(t2, b2, e2.y, f2, back2(p - o))"]].reduce((s, [a, b]) => s.replace(a, () => b), FS2);
const VS3 = `#version 300 es
in vec3 p; uniform vec2 size; out float z; void main() { z = p.z; gl_Position = vec4(p.x / size.x * 2. - 1., 1. - p.y / size.y * 2., 0., 1.); }`, FS3 = `#version 300 es
precision highp float; in float z; out vec4 o; void main() { o = vec4(1. - z); }`;
const FS0 = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D t0, c0; uniform vec4 b0, f0; uniform vec3 e0; uniform vec2 org; uniform vec3 ground; out vec4 o;
${LOOK}
const float NO = 9.;
vec4 look(sampler2D t, sampler2D c, vec4 b, vec3 e, vec4 f, vec2 p, vec3 deep, out float d) {
  d = NO; vec2 q = (p - b.xy) / e.y; if (b.z <= 0. || any(lessThan(q, vec2(0.))) || any(greaterThanEqual(q, b.zw))) return vec4(0.);
  bool same = e.y == 1.; ivec2 i = ivec2(q) + ivec2(f.xy); vec2 T, m; float a, y;
  if (same) a = cover(texelFetch(t, i + ivec2(0, int(b.w)), 0).r, e.z); else { T = vec2(textureSize(t, 0)); m = clamp(q, vec2(.5), b.zw - .5) + f.xy; a = cover(texture(t, (m + vec2(0., b.w)) / T).r, e.z); }
  if (a <= 0.) return vec4(0.); if (same) y = texelFetch(t, i, 0).r; else y = texture(t, m / T).r;
  vec2 h = clamp(q * .5, vec2(.5), b.zw * .5 - .5); if (deep.y > 0.) d = depth(t, clamp(q * .25, vec2(.5), b.zw * .25 - .5) + f.xy + vec2(0., 2. * b.w), b.z * .25, vec2(textureSize(t, 0)), deep);
  return vec4(rgb(y, texture(c, (h + f.zw) / vec2(textureSize(c, 0))).rg, e.x), 1.) * a;
}
void main() { float none; vec4 acc = look(t0, c0, b0, e0, f0, vec2(gl_FragCoord.x - org.x, org.y - gl_FragCoord.y), vec3(0.), none); o = ground.x < 0. ? acc : vec4(acc.rgb + ground * (1. - min(acc.a, 1.)), 1.); }`;
function worker() {
  const turns = [0, 0, 0].map(() => Promise.resolve()), busy = [0, 0, 0];
  const got = {};
  onmessage = ({ data }) => {
    const { id, J, more, stop } = data; if (stop) { if (got[id]) got[id].stop(got[id].dead = Error('cut off')); return; } if (more) { const q = got[id]; if (!q) return; q.b.set(more, q.have); q.have += more.length; q.feed(); return; }
    got[id] = { b: new Uint8Array(J.bytes.reduce((a, x) => a + x, 0)), have: 0, feed() {}, stop() {} }; if (data.flood) film(data); else { let j = 0; busy.forEach((n, i) => { if (n < busy[j]) j = i; }); busy[j]++; turns[j] = turns[j].then(() => film(data)).then(() => { busy[j]--; }); };
  };
  const plan = J => {      // rows of views, in their order; the tint has the same rows at half the size
    const P = [], S = J.cols.map(() => []); let p = null, x = 0, y = 0, z = 0, row = 0;
    for (let v = 0; v < J.bytes.length; v++) J.cols.forEach((c, i) => { const [w, h] = c.size[v], b = 2 * h + (c.depth ? h / 4 : 0); if (!w) return; if (!p || x + w > 1024) { x = 0; y += row; z += p ? p.low : 0; row = 0; if (p) p.low = 0; } if (!p || y && y + b > 1024) { P.push(p = { w: 0, h: 0, d: 0, low: 0, left: 0, on: [] }); y = z = 0; } S[i][v] = [p, x, y, z]; x += w; row = Math.max(row, b); p.low = Math.max(p.low, h / 2); p.w = Math.max(p.w, x); p.h = Math.max(p.h, y + row); p.d = Math.max(p.d, z + p.low); p.left++; });
    return S;
  };
  const film = async ({ id, J, flood }) => {
    const q0 = got[id], b = q0.b;
    try {
      const t1 = performance.now(), S = plan(J); let n = 0, buf = null, space, cut = 0;
      await new Promise((good, no) => {
        let line = Promise.resolve(), kept = 0, at = 0, j = 0; const feed = () => { while (j < J.bytes.length && j < kept + (flood ? 1e9 : 8) && at + J.bytes[j] <= q0.have) { const s = J.bytes[j]; d.decode(new EncodedVideoChunk({ type: j ? 'delta' : 'key', timestamp: j * 4e4, data: b.subarray(at, at + s) })); at += s; if (++j === J.bytes.length) d.flush().catch(no); } };
        const d = new VideoDecoder({ error: no, output(f) { line = line.then(async () => {
          const v = n++, two = f.format === 'NV12'; if (!two && f.format !== 'I420') throw Error('format ' + f.format); space = space || { ...f.colorSpace.toJSON(), format: f.format };
          buf = buf || new Uint8Array(f.allocationSize()); const [l, p, q] = await f.copyTo(buf); f.close(); const t = performance.now(), out = [], move = []; let X = 0;
          for (const [i, c] of J.cols.entries()) {
            const [w, h] = c.size[v], deep = c.depth ? h / 4 : 0; if (!w) { X += c.w; continue; } const [g, x0, y0, z0] = S[i][v]; g.tone = g.tone || new Uint8Array(g.w * g.h); g.tint = g.tint || new Uint8Array(g.w * g.d); const { tone, tint } = g, W = g.w, o = y0 * W + x0;
            const row = (y, to, n, x) => { const a = l.offset + y * l.stride + X + x; tone.set(buf.subarray(a, a + n), to); };
            for (let y = 0; y < h; y++) { row(y, o + y * W, w, 0); row(c.h + y, o + (h + y) * W, w, 0); }
            for (let y = 0; y < deep; y++) for (let i = 0; i < 2 * c.depth; i++) row(2 * c.h + y, o + (2 * h + y) * W + i * w / 4, w / 4, i * c.w / 4);
            for (let y = 0; y < h / 2; y++) { let k = (z0 + y) * W + x0, a = p.offset + y * p.stride + (two ? X : X / 2), e = two ? a + 1 : q.offset + y * q.stride + X / 2, s = two ? 2 : 1; for (let x = 0; x < w; x += 2, a += s, e += s) { tint[k++] = buf[a]; tint[k++] = buf[e]; } }
            g.on.push([i, v, [...c.at[v], w, h], [x0, y0, x0 / 2, z0]]); if (!--g.left) { out.push({ w: W, h: g.h, d: g.d, on: g.on, tone, tint }); move.push(tone.buffer, tint.buffer); g.tone = g.tint = null; } X += c.w;
          }
          cut += performance.now() - t; if (out.length) postMessage({ id, out }, move); if (++kept === J.bytes.length) { good(); d.close(); } else feed();
        }).catch(no); } });
        d.configure({ codec: J.codec, codedWidth: J.frame[0], codedHeight: J.frame[1], hardwareAcceleration: 'prefer-software', optimizeForLatency: true });
        q0.feed = feed; q0.stop = e => { no(e); if (d.state !== 'closed') d.close(); }; if (q0.dead) q0.stop(q0.dead); else feed();
      });
      postMessage({ id, done: { views: n, decode: performance.now() - t1, cut, bytes: b.byteLength, space } });
    } catch (e) { postMessage({ id, bad: String(e) }); }
    delete got[id];
  };
}
const NONE = new Float32Array(16);
export class Comp {
  constructor(canvas, { width, height, margin = [0, 0, 0, 0], ground = [13 / 255, 13 / 255, 15 / 255], power = 'default', size = true }) {
    Object.assign(this, { W: width, H: height, M: margin, CW: width + margin[0] + margin[2], CH: height + margin[1] + margin[3], ground, films: {}, wait: [], jobs: {}, bytes: 0, n: 0 }); if (size) { canvas.width = this.CW; canvas.height = this.CH; }
    const g = this.g = canvas.getContext('webgl2', { alpha: !ground, antialias: false, depth: false, desynchronized: false, powerPreference: power }); if (!g) throw Error('no WebGL 2');
    const slow = g.getExtension('KHR_parallel_shader_compile');
    const begin = (v, f) => { const p = g.createProgram(), H = [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]].map(([t, s]) => { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); g.attachShader(p, h); return h; }); g.linkProgram(p); return { p, H }; };
    const end = ({ p, H }, units) => { if (!g.getProgramParameter(p, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(p) + H.map(h => g.getShaderInfoLog(h)).join()); const u = new Proxy({}, { get: (o, k) => k in o ? o[k] : o[k] = g.getUniformLocation(p, k) }); g.useProgram(p); for (const [n, i] of units) g.uniform1i(u[n], i); return { p, u }; };
    const TWO = [['sheet', 4], ['keys', 5], ['t0', 6], ['c0', 7], ['t1', 8], ['c1', 9], ['t2', 10], ['c2', 11], ['t3', 12], ['c3', 13], ['seat', 14], ['t5', 0], ['c5', 1], ['t6', 2], ['c6', 3]], ONE = [['tone', 0], ['tint', 1], ['pts', 2], ['grid', 3]]; let L = null, M2 = null;
    let S0 = begin(VS2, FS0), S1 = null; Object.defineProperty(this, 'still', { get: () => { if (S0) { S1 = end(S0, [['t0', 6], ['c0', 7]]); S0 = null; } return S1; } });
    const ALL = [[VS2, FS2], [VS1, FS1], [VS3, FS3]].map((q, i) => [[1, 0, 2][i], q]); L = [];
    this.part = () => { const q = ALL.find(q => !L[q[0]]); if (!q) return false; L[q[0]] = begin(...q[1]); return true; }; this.compile = () => { while (this.part()); };
    this.finish = () => { if (!this.two) { this.compile(); this.one = end(L[0], ONE); this.two = end(L[1], TWO); this.seat = end(L[2], []); this.seat.at = g.getAttribLocation(this.seat.p, 'p'); } };
    this.limber = () => { if (M2 || !this.compiled() || g.isContextLost()) return; M2 = begin(VS2, FS2M); const ask = () => { if (!g.isContextLost() && !this.limbs()) setTimeout(ask, 60); }; setTimeout(ask, 60); };
    this.limbs = () => !!this.limb || !!M2 && (!slow || g.getProgramParameter(M2.p, slow.COMPLETION_STATUS_KHR)) && !g.isContextLost() && !!(() => { const was = g.getParameter(g.CURRENT_PROGRAM); this.limb = end(M2, TWO); g.useProgram(was); return this.limb; })();
    this.compiled = () => !!this.two || (L.filter(Boolean).length === 3 && (!slow || L.every(q => g.getProgramParameter(q.p, slow.COMPLETION_STATUS_KHR))));
    g.bindVertexArray(this.vao = g.createVertexArray());
    const ix = new Uint16Array(CELLS * CELLS * 6); let k = 0; for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) { const a = j * (CELLS + 1) + i, b = a + CELLS + 1; ix.set([a, a + 1, b, b, a + 1, b + 1], k); k += 6; }
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, ix, g.STATIC_DRAW); g.bindVertexArray(null);
    this.pts = this.tex(g.RGBA32F, 512, 2, g.NEAREST); this.none = this.tex(g.R8, 1, 1); this.fbo = g.createFramebuffer(); this.sheet = [0, 0]; this.grids = new Map();
    this.beat = 0; this.begin_ = () => { this.w = new Worker(URL.createObjectURL(new Blob(['(' + worker + ')()'], { type: 'text/javascript' }))); this.w.onmessage = ({ data: d }) => { this.beat++; const j = this.jobs[d.id]; if (!j) return; if (d.out) { const f = this.films[j.name]; f.first = f.first || performance.now() - j.t; for (const o of d.out) this.wait.push([f, o]); } else { delete this.jobs[d.id]; d.done ? j.good(Object.assign(this.films[j.name].info = d.done, { first: this.films[j.name].first })) : j.no(Error(d.bad)); } }; }; this.begin_();
    /* a decoder that says nothing any more: another in its place, and who waited for a film is told */
    this.renew = () => { this.w.terminate(); const J = this.jobs; this.jobs = {}; this.begin_(); for (const id in J) J[id].no(Error(J[id].all ? 'decoder silent' : 'network, another decoder')); };
  }
  tex(f, w, h, how) { const g = this.g, t = g.createTexture(); g.activeTexture(g.TEXTURE15); g.bindTexture(g.TEXTURE_2D, t); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, how || g.LINEAR], [g.TEXTURE_MAG_FILTER, how || g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); g.texStorage2D(g.TEXTURE_2D, 1, f, w, h); return t; }
  plain(a) { const g = this.g; g.pixelStorei(g.UNPACK_ALIGNMENT, a); for (const k of [g.UNPACK_FLIP_Y_WEBGL, g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, g.UNPACK_ROW_LENGTH, g.UNPACK_SKIP_ROWS, g.UNPACK_SKIP_PIXELS]) g.pixelStorei(k, 0); g.bindBuffer(g.PIXEL_UNPACK_BUFFER, null); }
  async load(name, url) {
    const id = ++this.n, t = performance.now(), get = async x => { const r = await (globalThis.EARLY && EARLY[url + x] || fetch(url + x)); if (globalThis.EARLY) delete EARLY[url + x]; if (!r.ok) throw Error(url + x + ' ' + r.status); return r; }; this.films[name] = { name, pic: [] };
    const [J, r] = await Promise.all([get('.json').then(q => q.json()), get('.av1')]); this.films[name].meta = J;
    const end = new Promise((good, no) => this.jobs[id] = { good, no, name, t }), w = this.w; end.catch(() => {}); w.postMessage({ id, J, flood: false }); const all = J.bytes.reduce((a, x) => a + x, 0); let n = 0;
    try { for (const from = r.body.getReader(); ;) { const { done, value } = await from.read(); if (done) break; n += value.length; if (n > all) break; w.postMessage({ id, more: value }, [value.buffer]); } if (n !== all) throw Error(url + ' is ' + n + ' bytes, not ' + all); const j = this.jobs[id]; if (j) j.all = true; } catch (e) { w.postMessage({ id, stop: 1 }); const j = this.jobs[id]; if (j) j.no(e); }
    const here = performance.now() - t; return { fetch: here, ...await end };
  }
  lift(ms = 2) {
    const g = this.g, t0 = performance.now(); this.plain(1);
    while (this.wait.length && performance.now() - t0 < ms) {
      const [f, o] = this.wait.shift(), tone = this.tex(g.R8, o.w, o.h); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, o.w, o.h, g.RED, g.UNSIGNED_BYTE, o.tone); const tint = this.tex(g.RG8, o.w / 2, o.d); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, o.w / 2, o.d, g.RG, g.UNSIGNED_BYTE, o.tint); (f.pages = f.pages || []).push(tone, tint);
      for (const [i, v, box, off] of o.on) (f.pic[i] = f.pic[i] || [])[v] = { tone, tint, box, off }; const n = o.tone.length + o.tint.length; f.size = (f.size || 0) + n; this.bytes += n;
    }
    g.pixelStorei(g.UNPACK_ALIGNMENT, 4); return !this.wait.length;
  }
  free(name) { const f = this.films[name]; if (!f) return; for (const t of f.pages || []) this.g.deleteTexture(t); this.bytes -= f.size || 0; delete this.films[name]; }
  pick(q) { const f = q && this.films[q.film]; return f && f.pic[q.col] && f.pic[q.col][q.view]; }
  cov(q) { const f = q && this.films[q.film], c = f && f.meta && f.meta.cols[q.col || 0]; return 1.0175 / (c && c.cover || .5); }
  inv(q) { const f = q && this.films[q.film]; return f && f.meta && f.meta.tone ? 1 / f.meta.tone : 1; }
  big(q) { const f = q && this.films[q.film]; return f && f.meta && f.meta.width ? this.W / f.meta.width : 1; }
  deep(q) { const f = q && this.films[q.film], c = f && f.meta && f.meta.cols[q.col || 0], s = c && c.span; return !c || !c.depth ? [0, 0, 0] : s ? [s[0] / 255, (s[1] - s[0]) / 255, 1] : [0, 1, 0]; }
  under({ tri, at }, deg) {
    const g = this.g, n = at.length / 3, k = this.W / 900, c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180), P = this.place = this.place && this.place.length === 3 * tri.length ? this.place : new Float32Array(3 * tri.length);
    for (let i = 0; i < tri.length; i++) { const j = tri[i], x = at[j] / 2000, y = at[n + j] / 2000, z = at[2 * n + j] / 2000, d = 7 + s * x - c * z, f = 3181.8 * k / d; P[3 * i] = this.M[0] + 450 * k + (c * x + s * z) * f; P[3 * i + 1] = this.M[1] + 520.5 * k - (y - 1.03) * f; P[3 * i + 2] = (d - 5.9) / 2.2; }
    if (!this.cloth) { this.cloth = this.tex(g.R8, this.CW, this.CH, g.NEAREST); this.fbo2 = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, this.fbo2); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, this.cloth, 0); } else g.bindFramebuffer(g.FRAMEBUFFER, this.fbo2);
    const { p, u, at: a } = this.seat; g.viewport(0, 0, this.CW, this.CH); g.clearBufferfv(g.COLOR, 0, [0, 0, 0, 0]); g.enable(g.BLEND); g.blendEquation(g.MAX); g.useProgram(p); g.uniform2f(u.size, this.CW, this.CH); g.bindVertexArray(this.vao2 = this.vao2 || g.createVertexArray()); g.bindBuffer(g.ARRAY_BUFFER, this.vb = this.vb || g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, P, g.DYNAMIC_DRAW); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 3, g.FLOAT, false, 0, 0);
    g.drawArrays(g.TRIANGLES, 0, tri.length); g.disable(g.BLEND); g.blendEquation(g.FUNC_ADD); g.bindBuffer(g.ARRAY_BUFFER, null); g.bindVertexArray(this.vao);
  }
  bind(i, t) { this.g.activeTexture(this.g.TEXTURE0 + i); this.g.bindTexture(this.g.TEXTURE_2D, t); }
  picture(u, i, q) { const g = this.g, t = this.pick(q), k = this.big(q); g.uniform4f(u['b' + i], ...(t ? [t.box[0] * k, t.box[1] * k, t.box[2], t.box[3]] : [0, 0, 0, 0])); g.uniform3f(u['e' + i], this.inv(q), k, this.cov(q)); g.uniform4f(u['f' + i], ...(t ? t.off : [0, 0, 0, 0])); const n = i < 5 ? 6 + 2 * i : 2 * i - 10; this.bind(n, t ? t.tone : this.none); this.bind(n + 1, t ? t.tint : this.none); }
  last(u, to, ground) { const g = this.g; g.bindFramebuffer(g.FRAMEBUFFER, to); g.viewport(0, 0, this.CW, this.CH); g.uniform2f(u.org, this.M[0], this.CH - this.M[1]); g.uniform3f(u.ground, ...(ground || [-1, 0, 0])); }
  draw({ trunk, arms = [], warp = [], web = null, step = 16, to = null, ground = this.ground }) {
    const g = this.g; g.bindVertexArray(this.vao); g.colorMask(true, true, true, true); for (const k of [g.BLEND, g.DEPTH_TEST, g.STENCIL_TEST, g.CULL_FACE, g.SCISSOR_TEST, g.RASTERIZER_DISCARD]) g.disable(k);
    if (!arms.length && !warp.length) { const { p, u } = this.still; g.useProgram(p); this.last(u, to, ground); this.picture(u, 0, trunk); g.drawArrays(g.TRIANGLES, 0, 3); g.bindVertexArray(null); return; }
    this.finish(); this.plain(4); const M = 40, S = [], U = []; let x = 0, y = 0, row = 0, wide = 0; const lim = Math.min(4096, 2 * this.W);
    for (const q of warp.slice(0, SLOTS)) {
      const p = this.pick(q); if (!p) { S.push(null); continue; } const big = this.big(q), [a, b, w, h] = p.box.map(v => v * big), still = !q.points && !q.grid, m = still ? 0 : q.room || M, X = Math.max(-this.M[0], Math.floor(a) - m), Y = Math.max(-this.M[1], Math.floor(b) - m), ww = Math.min(this.W + this.M[2], Math.ceil(a + w) + m) - X, hh = Math.min(this.H + this.M[3], Math.ceil(b + h) + m) - Y;
      if (x + ww > lim) { x = 0; y += row; row = 0; } S.push({ p, q, big, box: [a, b, w, h], at: [x, y, ww, hh], from: [X, Y] }); x += ww; row = Math.max(row, hh); wide = Math.max(wide, x);
    }
    const tall = y + row;
    if (wide > this.sheet[0] || tall > this.sheet[1]) { const w = Math.max(this.sheet[0], wide + 63 & ~63), h = Math.max(this.sheet[1], tall + 63 & ~63); for (const t of [this.col, this.key]) if (t) g.deleteTexture(t); this.col = this.tex(g.RGBA8, w, h, g.NEAREST); this.key = this.tex(g.RGBA8, w, h, g.NEAREST); this.sheet = [w, h]; g.bindFramebuffer(g.FRAMEBUFFER, this.fbo); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, this.col, 0); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT1, g.TEXTURE_2D, this.key, 0); g.drawBuffers([g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT1]); }
    if (S.some(Boolean)) {
      const { p, u } = this.one; g.useProgram(p); g.bindFramebuffer(g.FRAMEBUFFER, this.fbo); g.viewport(0, 0, wide, tall); g.disable(g.SCISSOR_TEST); g.clearBufferfv(g.COLOR, 0, [0, 0, 0, 0]); g.clearBufferfv(g.COLOR, 1, [1, 0, 0, 0]); g.enable(g.SCISSOR_TEST); g.uniform1f(u.cell, step);
      for (const s of S) if (s) {
        const { p: t, q, big, box, at, from } = s; g.viewport(...at); g.scissor(...at); g.uniform4f(u.box, ...box); g.uniform1f(u.big, big); g.uniform2f(u.size, t.box[2], t.box[3]); g.uniform2f(u.dest, ...from); g.uniform2f(u.sheet, at[2], at[3]); g.uniform2f(u.half_, t.box[2] / 4, 0); g.uniform3f(u.deep, ...this.deep(q)); g.uniform4f(u.off, ...t.off); g.uniform1f(u.inv, this.inv(q)); g.uniform1f(u.cov, this.cov(q)); g.uniform2f(u.hem, ...(q.hem || [0, 0])); this.bind(0, t.tone); this.bind(1, t.tint);
        if (q.points) { this.bind(2, this.pts); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, q.points.n, 2, g.RGBA, g.FLOAT, q.points.data); g.uniform1i(u.count, q.points.n); g.uniform2f(u.far, 1 / (2 * q.points.sigma ** 2), 0); }
        else if (q.grid) { let G = this.grids.get(q.grid); if (!G) { G = this.tex(g.RGBA32F, q.grid.w, q.grid.h, g.NEAREST); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, q.grid.w, q.grid.h, g.RGBA, g.FLOAT, q.grid.data); this.grids.set(q.grid, G); } this.bind(3, G); g.uniform1i(u.count, -1); } else g.uniform1i(u.count, 0);
        g.drawElements(g.TRIANGLES, CELLS * CELLS * 6, g.UNSIGNED_SHORT, 0);
      }
      g.disable(g.SCISSOR_TEST);
    }
    const m = web && this.films[trunk.film], seat = !!(m && m.meta); if (seat) this.under(web, m.meta.views[trunk.view]);
    const lift = arms.some(q => q && q.move) && this.limbs(), { p, u } = lift ? this.limb : this.two; g.useProgram(p); const slot = new Int32Array(4 * SLOTS), from = new Int32Array(4 * SLOTS);
    S.forEach((s, i) => { if (s) { slot.set(s.at, 4 * i); from.set([...s.from, s.q.group || 0, s.q.side || 0], 4 * i); } });
    g.uniform4iv(u.slot, slot); g.uniform4iv(u.from, from); this.last(u, to, ground); this.bind(4, this.col || this.none); this.bind(5, this.key || this.none);
    const side = q => { const f = this.films[q.film], a = f && f.meta ? f.meta.views[q.view] : -1; return q.hem && q.side && a >= FILL[q.side - 1][0] && a <= FILL[q.side - 1][1]; }, fill = warp.find(side);
    [trunk, ...arms, null, null].slice(0, 3).concat(fill || null).forEach((q, n) => this.picture(u, n, q)); g.uniform1i(u.arm, fill ? fill.side : 0); g.uniform1f(u.near, 2 * this.W / 900); g.uniform1f(u.thin, !seat ? 0 : warp.every(q => q.group !== 1 || q.film.includes('.fwd.')) ? 2 : 1); [0, 1].forEach(i => { const w = arms[i] && arms[i].move, n = i + 1; if (arms[i]) g.uniform3f(u['k' + n], ...this.deep(arms[i])); if (!lift) return; const s5 = w && w.m[15] ? arms[i].under : null; this.picture(u, i + 5, s5); g.uniform3f(u['k' + (i + 5)], ...this.deep(s5)); g.uniformMatrix4fv(u['m' + n], false, w ? w.m : NONE); g.uniform4f(u['w' + n], ...(w && w.w || [0, 0, 0, 0])); g.uniform2f(u['far' + n], ...(w ? w.far : [0, 0])); g.uniform3f(u['z' + n], ...(w ? w.z : [0, 0, 0])); g.uniform3f(u['y' + n], ...(w && w.y || [0, 0, 0])); g.uniformMatrix3fv(u['s' + n], false, w && w.s || NONE.slice(0, 9)); });
    this.bind(14, seat ? this.cloth : this.none);
    g.drawArrays(g.TRIANGLES, 0, 3); g.bindVertexArray(null);
  }
}
