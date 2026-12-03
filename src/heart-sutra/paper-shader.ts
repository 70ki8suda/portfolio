/**
 * 照見 — 紙と五蘊の糸(fullscreen plane 用 GLSL)
 *
 * 使い方
 *   <mesh frustumCulled={false}>
 *     <planeGeometry args={[2, 2]} />
 *     <shaderMaterial vertexShader={paperVertexShader} fragmentShader={paperFragmentShader}
 *                     uniforms={uniforms} depthTest={false} depthWrite={false} toneMapped={false} />
 *   </mesh>
 *   Canvas は frameloop="demand"。uniform を変えたときだけ invalidate() する。時間 uniform は無い。
 *
 * uniforms
 *   uPointer    vec2  0..1。原点は左下(vUv と同じ向き)。DOM 座標からは y を反転して渡す。
 *   uResolution vec2  描画バッファの実ピクセル(drawingBufferWidth/Height)。
 *   uSpread     float 0 = 一本の束 … 1 = 五本に分かれる(分かれても隣どうしは絡み続ける)。
 *   uFocus      float 0 = 形(墨の糸がくっきり) … 1 = 関係(淡金の結びがくっきり、墨はぼけるが同じ場所に残る)。
 *   uPresence   float 0 = 紙だけ … 1 = 糸を描く。【v2 で追加】渡さないと 0 になり糸は出ない。
 *                     扉・一帖・二帖だけ 1、他の帖は 0 にする(糸が全帖を貫く柱に見えないように)。
 *
 * 表現上の約束
 *   - 糸は消えない。uFocus = 1 でも墨の糸は同じ位置・同じ太さの芯でぼけて残る。
 *   - 束の軸上に糸は無い(五本とも軸のまわりを巡る)。中心に核・光源は置かない。
 *   - 粒子・発光・時間変化なし。本文は描かない。
 *   - 糸は画面の左側(幅の 27% 付近)。右へ向かって濃度を落とし、本文 DOM の下では描かない。
 *   - v2: 糸は画面の上下 14〜86% の帯にだけ淡く出て、両端は紙に溶ける(上から下まで貫かない)。
 *         縦長画面(aspect < 0.75)では軸を幅の 10% へ寄せ、広がりを 0.42 倍にして本文の列に重ねない。
 *         墨の最大濃度を 0.46 → 0.30 に下げた。
 *
 * 色は sRGB 値をそのまま出力する(toneMapped={false}、colorspace 変換の include なし)。
 * GLSL ES 1.00 の範囲で書いてあるので ShaderMaterial(WebGL1/2 どちらでも)で動く。
 */

export const paperVertexShader = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const paperFragmentShader = /* glsl */ `
precision highp float;

uniform vec2 uPointer;
uniform vec2 uResolution;
uniform float uSpread;
uniform float uFocus;
uniform float uPresence;

varying vec2 vUv;

// ---- 色(sRGB) ----
const vec3 PAPER = vec3(0.957, 0.945, 0.918); // #F4F1EA 生成り
const vec3 INK   = vec3(0.110, 0.106, 0.098); // #1C1B19 墨
const vec3 GOLD  = vec3(0.788, 0.663, 0.380); // #C9A961 淡金

// ---- 糸の配置(単位は「画面幅 = 1」)----
const float CX   = 0.27;   // 束の軸の x
const float GAP  = 0.052;  // 分かれたときの隣との間隔
const float R0   = 0.006;  // 束ねたときの撚りの半径
const float PHI  = 2.5133; // 糸ごとの位相差 4π/5(隣どうしが必ず交差する値)

// ---- 濃度(本文 DOM を邪魔しない上限)----
const float INK_MAX  = 0.30;
const float GOLD_MAX = 0.55;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

// 糸 i(0..4)の x 位置。y は「画面幅 = 1」の単位。
float strandX(float i, float y, float s, float cx, float gap) {
  float off = (i - 2.0) * gap * s;
  float amp = mix(R0, gap * 0.62, s);
  float k   = mix(64.0, 21.0, s);
  float sway = 0.0035 * s * sin(y * 7.3 + i * 2.1);
  return cx + off + amp * sin(k * y + i * PHI) + sway;
}

// 糸 i の手前/奥(-1..1)。交差の上下の濃淡に使う。
float strandZ(float i, float y, float s) {
  float k = mix(64.0, 21.0, s);
  return cos(k * y + i * PHI);
}

// 曲線 x = f(y) までの距離(px)。傾きで補正した近似。
float curveDist(float x, float fx, float fxNext, float dy) {
  float slope = (fxNext - fx) / dy;
  return abs(x - fx) / sqrt(1.0 + slope * slope) * uResolution.x;
}

void main() {
  float aspect = uResolution.x / uResolution.y;
  float s = clamp(uSpread, 0.0, 1.0);
  float f = clamp(uFocus, 0.0, 1.0);

  // 幅 = 1 の座標。y は 0..(1/aspect)。
  vec2 p = vec2(vUv.x, vUv.y / aspect);

  // ---------- 紙 ----------
  // 解像度に依らないよう、高さ 900 相当の座標で繊維を作る。
  vec2 q = vUv * vec2(aspect, 1.0) * 900.0;
  float cloud = vnoise(q * 0.006) - 0.5;                    // 大きなむら
  float fiber = vnoise(vec2(q.x * 0.035, q.y * 0.55)) - 0.5; // 横に流れる繊維
  float grain = hash21(floor(q)) - 0.5;                      // 細かな粒
  vec3 col = PAPER * (1.0 + cloud * 0.018 + fiber * 0.014 + grain * 0.010);

  // ---------- 光(ポインタ)----------
  // 紙をわずかに明るくし、届いた糸を少しだけはっきりさせる。光源そのものは描かない。
  vec2 lp = vec2(uPointer.x, uPointer.y / aspect);
  float ld = length(p - lp) * max(aspect, 1.0);
  float light = 1.0 - smoothstep(0.0, 0.26, ld);
  light *= light;
  col += vec3(0.020, 0.017, 0.010) * light;

  // ---------- 糸 ----------
  // 右へ向かって消える(本文 DOM の領域には描かない)。縦長画面では全体を淡く、軸を左へ寄せる。
  float narrow = 1.0 - smoothstep(0.75, 1.1, aspect);
  float x = p.x;
  float cx = mix(CX, 0.10, narrow);
  float gap = GAP * mix(1.0, 0.42, narrow);
  float side = 1.0 - smoothstep(0.42, 0.54, x);
  // 上下は紙に溶ける。糸を画面の端から端まで貫かせない。
  float band = smoothstep(0.14, 0.36, vUv.y) * (1.0 - smoothstep(0.64, 0.86, vUv.y));
  float density = side * band * mix(1.0, 0.7, narrow) * clamp(uPresence, 0.0, 1.0);

  float px = 1.0;                                   // AA 幅(px)
  float wInk = max(uResolution.x * 0.0030, 1.6);    // 墨の糸の半幅(px)
  float wGold = max(uResolution.x * 0.0011, 0.8);   // 淡金の結びの半幅(px)
  float dy = 0.002;

  // 墨の糸のぼけ:uFocus が上がると縁が広がり、淡くなる。芯の位置は変わらない。
  float blur = mix(px, wInk * 1.6, f);
  float inkGain = mix(1.0, 0.52, f) * (1.0 + 0.22 * light);
  // かすれ(静的)。
  float dry = 0.82 + 0.18 * vnoise(vec2(q.x * 0.02, q.y * 0.045));

  float ink = 0.0;
  float gold = 0.0;

  for (int n = 0; n < 5; n++) {
    float i = float(n);
    float j = mod(i + 1.0, 5.0);

    float xi  = strandX(i, p.y, s, cx, gap);
    float xi2 = strandX(i, p.y + dy, s, cx, gap);

    // 墨の糸
    float d = curveDist(x, xi, xi2, dy);
    float cover = 1.0 - smoothstep(max(wInk - blur, 0.0), wInk + blur, d);
    float z = strandZ(i, p.y, s);
    float shade = mix(0.62, 1.0, z * 0.5 + 0.5);    // 奥は淡く、手前は濃く
    ink = max(ink, cover * shade);

    // 淡金の結び:糸 i と隣の糸 j のあいだを行き来する細い一本。
    // どの糸にも二本の結びが触れ、五本が輪になる(序列も中心も無い)。
    float xj  = strandX(j, p.y, s, cx, gap);
    float xj2 = strandX(j, p.y + dy, s, cx, gap);
    float t  = 0.5 + 0.5 * sin(p.y * 13.0 + i * 1.2566);
    float t2 = 0.5 + 0.5 * sin((p.y + dy) * 13.0 + i * 1.2566);
    float g  = mix(xi, xj, t);
    float g2 = mix(xi2, xj2, t2);
    float dg = curveDist(x, g, g2, dy);
    gold = max(gold, 1.0 - smoothstep(wGold - px, wGold + px, dg));
  }

  float inkA  = ink * dry * inkGain * INK_MAX * density;
  // 結びは束ねた状態では糸の中に隠れ、分かれるほど・関係に焦点が合うほど見える。
  float goldA = gold * f * mix(0.35, 1.0, s) * (1.0 + 0.30 * light) * GOLD_MAX * density;

  col = mix(col, INK, clamp(inkA, 0.0, 1.0));
  col = mix(col, GOLD, clamp(goldA, 0.0, 1.0));

  gl_FragColor = vec4(col, 1.0);
}
`;

/** 初期値。three の uniforms にそのまま渡す形(value は呼び出し側で Vector2 に差し替えてよい)。 */
export const paperUniformDefaults = {
  uPointer: [0.27, 0.5] as [number, number],
  uResolution: [1, 1] as [number, number],
  uSpread: 0,
  uFocus: 0,
  uPresence: 1,
};
