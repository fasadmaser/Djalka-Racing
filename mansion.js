// Пайзулаева. Local +v points into the plot, +u runs along the street.
const mansion = (() => {
  const id = "market-2ce4a409-ed80-48d0-92d6-d2263266104e",
    name = "Укладка клинкер",
    url =
      "https://fasadmaser.github.io/Djalka/catalog.html?shop=" + id.slice(7);
  const A = 1.7553094362999713,
    { cos, sin, PI, hypot, abs } = Math,
    C = cos(A),
    S = sin(A);
  const world = (u, v) => ({
    x: 1528 + C * u + S * v,
    z: -586 - S * u + C * v,
  });
  const local = (x, z) => [
    (x - 1528) * C - (z + 586) * S,
    (x - 1528) * S + (z + 586) * C,
  ];
  const home = world(1, 19),
    roof = 15.25,
    ground = 0.11;
  const lot = (x, z) => {
    const [u, v] = local(x, z);
    return u > -20 && u < 17 && v > -1.6 && v < 32;
  };
  const inside = (u, v) => u >= -8 && u <= 16 && v >= 6 && v <= 31;
  const stair = (u, v) => u >= 12 && u <= 15 && v >= 13 && v <= 23;
  const bays = [-5.7, -1.2, 3.3].map((u, i) => ({
    u,
    v: 10,
    a: PI,
    car: ["m5", "m8", "bolide"][i],
  }));
  const ramp = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 40,
      a = ((i - 40) * PI) / 40;
    const u = i < 40 ? -9 - 6 * t * t * (3 - 2 * t) : -8 - 7 * cos(a);
    const v = i < 40 ? -1 + 17 * t : 16 + 7 * sin(a);
    const k = i / 60;
    ramp.push({
      u,
      v,
      y: ground + (5 - ground) * k * k * (3 - 2 * k),
      d: i ? ramp[i - 1].d + hypot(u - ramp[i - 1].u, v - ramp[i - 1].v) : 0,
    });
  }
  const length = ramp.at(-1).d;
  ramp.forEach((p, i) => {
    const a = ramp[i - 1] || p,
      b = ramp[i + 1] || p;
    p.a = Math.atan2(b.u - a.u, b.v - a.v);
    p.pitch = Math.atan2(b.y - a.y, b.d - a.d);
  });
  function path(d) {
    let i = 1;
    while (i < 60 && ramp[i].d < d) i++;
    const p = ramp[i - 1],
      q = ramp[i],
      t = clamp((d - p.d) / (q.d - p.d), 0, 1),
      r = {};
    for (const k of ["u", "v", "a", "y", "pitch"])
      r[k] = p[k] + t * (q[k] - p[k]);
    return r;
  }
  const offset = (p, u, h) => [p.u + cos(p.a) * u, p.y + h, p.v - sin(p.a) * u];
  let shell, glass, lettering, cabin, rotor, tailRotor;
  const gold = [1.7, 1.03, 0.41],
    cream = [1, 0.94, 0.79],
    ink = [0.095, 0.085, 0.097],
    bronze = [0.51, 0.33, 0.15],
    stone = [0.71, 0.65, 0.57],
    blue = [0.23, 0.39, 0.49];
  const exhibits = [
    [-5, 15, 2, 5],
    [0, 17, 2, 5],
    [6, 18, 2, 5],
    [-2, 26, 9, 1.4],
  ];
  const furnishings = [
    [-2, 19, 7, 1.7],
    [-2, 15, 4, 2],
    [6, 21, 1.8, 6],
    [1, 27, 9, 1.3],
  ];
  function build() {
    const m = new Mesh(),
      g = new Mesh(),
      letters = new Mesh();
    const B = (...a) => m.box(...a);
    // Extruded scanlines keep the Cyrillic lettering legible without an external font.
    function sign(text, u, y, v, w, h, color, size = 36) {
      const canvas = document.createElement("canvas");
      canvas.width = Math.round((size * w) / h);
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      ctx.font = "bold " + Math.round(size * 0.93) + "px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "white";
      ctx.fillText(text, canvas.width / 2, size * 0.53, canvas.width);
      const W = canvas.width,
        p = ctx.getImageData(0, 0, W, size).data;
      for (let j = 0; j < size; j++)
        for (let i = 0; i < W;) {
          if (p[(j * W + i) * 4 + 3] < 95) {
            i++;
            continue;
          }
          let l = i;
          while (i < W && p[(j * W + i) * 4 + 3] >= 95) i++;
          letters.box(
            u + w * (0.5 - (l + i) / 2 / W),
            y + ((size - 1 - j) * h) / size,
            v,
            ((i - l) * w) / W,
            h / size + 0.003,
            0.085,
            color,
          );
        }
    }
    B(-1.5, 0.015, 15, 37, 0.08, 33, rgb("#aaa396"));
    for (let i = 0; i < 24; i++)
      B(-1.5, 0.095, i * 0.72 - 1, 36, 0.009, 0.017, ink);
    for (let u = -19; u < 17; u += 1.35) B(u, 0.095, 3, 0.018, 0.009, 8, ink);
    for (const u of [-18.8, 15.5, 9, -3.3]) {
      B(u, 0.1, 2, 2.1, 0.26, 4.6, stone);
      B(u, 0.36, 2, 2, 0.08, 4.5, rgb("#547742"));
      m.tree(u, 2, 4.1);
      B(u, 0.23, -0.32, 1.8, 0.06, 0.05, gold);
      for (let j = 0; j < 7; j++)
        B(
          u + 0.66 * sin(j * 3),
          0.44,
          0.25 + j * 0.52,
          0.47,
          0.18,
          0.42,
          j % 2 ? rgb("#ad5676") : rgb("#699245"),
        );
    }
    // Side walls and slabs with a continuous open stairwell.
    B(4, 0.1, 30.9, 24, 15, 0.2, stone);
    for (const u of [-8, 16]) {
      B(u, 0.1, 18.5, 0.25, 4.9, 25, stone);
      if (u === 16) B(u, 5, 18.5, 0.25, 5, 25, stone);
      else
        for (const [v, d] of [
          [12.5, 13],
          [29, 4],
        ])
          B(u, 5, v, 0.28, 5, d, stone);
      B(u, 10, 23, 0.25, 5, 16, ink);
    }
    for (const h of [5, 10, 15]) {
      B(2, h - 0.42, 18.5, 20, 0.42, 25, stone);
      B(15.5, h - 0.42, 18.5, 1, 0.42, 25, stone);
      for (const v of [9.5, 27])
        B(13.5, h - 0.42, v, 3, 0.42, v === 9.5 ? 7 : 8, stone);
      B(4, h - 0.62, 5.8, 24.6, 0.48, 0.9, cream);
      B(4, h - 0.2, 5.31, 24.7, 0.105, 0.08, gold);
      B(4, h - 0.76, 5.42, 24.4, 0.07, 0.13, gold);
      for (let u = -7; u < 16; u += 3)
        for (let v = 7; v <= 28; v += 5)
          if (!stair(u, v)) B(u, h - 0.47, v, 0.42, 0.05, 0.42, gold);
      const base = h - 5;
      for (let j = 0; j < 25; j++)
        B(
          13.5,
          base + j * 0.2,
          13.2 + j * 0.4,
          3,
          0.2,
          0.41,
          j % 2 ? stone : cream,
        );
      for (const u of [12, 15]) {
        for (let j = 0; j <= 10; j++)
          B(u, base + j * 0.5, 13 + j, 0.065, 1.05, 0.065, bronze);
        m.quad(
          [u, base + 1, 13],
          [u, base + 1.1, 13],
          [u, base + 6.1, 23],
          [u, base + 6, 23],
          gold,
        );
      }
    }
    // Showroom, framed glazing, dark clinker and illuminated stone fins.
    for (const [u, w] of [
      [-3, 10],
      [11, 10],
    ]) {
      g.box(u, 0.12, 6, w, 4.24, 0.055, blue);
      B(u, 0.1, 6, w, 0.28, 0.25, ink);
    }
    for (const u of [-7.8, -3, 2, 6, 11, 15.8]) {
      B(u, 0.12, 6, 0.29, 4.45, 0.4, ink);
      B(u, 0.5, 5.77, 0.07, 3.46, 0.06, gold);
    }
    for (const [u, v, w, d] of exhibits) {
      B(u, 0.1, v, w, 0.7, d, ink);
      for (let j = 0; j < 5; j++)
        B(
          u,
          0.8,
          v - d / 2 + (d * (j + 0.5)) / 5,
          w,
          0.09,
          d / 5 - 0.035,
          [cream, bronze, blue, stone, rgb("#884432")][j],
        );
    }
    for (let j = 0; j < 10; j++)
      for (let k = 0; k < 3; k++)
        B(
          -7.8,
          0.6 + k * 1.16,
          8 + j * 2,
          0.15,
          1.09,
          1.87,
          [cream, bronze, stone, blue][(j + k) % 4],
        );
    for (let i = 0; i < 5; i++) B(-8 + i * 4.5, 5, 10, 0.085, 0.018, 6, cream);
    for (const u of [-7.8, 6.3, 15.7]) {
      B(u, 5, 6, 0.52, 4.7, 0.67, stone);
      B(u, 5.5, 5.63, 0.11, 3.3, 0.09, gold);
    }
    B(10.85, 5, 5.83, 8.65, 9.75, 0.48, ink);
    for (let j = 0; j < 28; j++)
      for (let k = 0; k < 5; k++)
        B(
          7.26 + 1.76 * k,
          5.02 + j * 0.34,
          5.56,
          1.73,
          0.322,
          0.1,
          (k + j) % 3 ? rgb("#30292a") : rgb("#393237"),
        );
    B(8.35, 7.72, 5.1, 15.3, 4.15, 0.65, ink);
    for (const y of [7.72, 11.78]) B(8.35, y, 4.74, 15.38, 0.095, 0.1, gold);
    for (const u of [0.75, 15.95]) B(u, 7.75, 4.75, 0.09, 4, 0.1, bronze);
    sign("ПЛИТОЧНИК", 8.35, 9, 4.68, 14, 1.7, gold);
    sign(
      "Укладка плитки • Клинкер • Фасад • Дворовая плитка",
      8.35,
      8.13,
      4.68,
      14.75,
      0.49,
      cream,
      18,
    );
    for (const [u, y] of [
      [0, 0],
      [-0.75, 0.68],
      [0.75, 0.68],
      [0, 1.36],
    ]) {
      const a = 10.8 + u,
        b = 12.1 + y;
      m.quad(
        [a - 0.62, b + 0.62, 5.39],
        [a, b, 5.39],
        [a + 0.62, b + 0.62, 5.39],
        [a, b + 1.24, 5.39],
        gold,
      );
    }
    for (const u of [6.65, 15.5])
      for (const y of [5.4, 12]) B(u, y, 5.36, 0.15, 1.8, 0.17, gold);
    // Terrace and living room.
    for (const u of [-7.8, -4, 0, 4, 8, 11]) B(u, 10, 12, 0.14, 4.6, 0.17, ink);
    g.box(-3.7, 10, 12, 8, 4.53, 0.08, blue);
    g.box(7.5, 10, 12, 8, 4.53, 0.08, blue);
    g.box(-3, 10, 6, 10, 1.12, 0.08, blue);
    B(-3, 11.12, 6, 10, 0.09, 0.1, bronze);
    for (const u of [-8, -5, -2, 1]) B(u, 10, 6, 0.07, 1.12, 0.09, bronze);
    for (const [u, v, w, d] of furnishings) {
      const table = v === 15;
      B(u, 10, v, w, table ? 0.55 : 0.45, d, table ? bronze : rgb("#705242"));
      B(u, 10.48, v, w, table ? 0.14 : 0.26, d, cream);
      if (!table) {
        B(u, 10.55, v + d / 2 - 0.19, w, 0.74, 0.36, stone);
        for (const side of [-1, 1])
          B(u + side * (w / 2 - 0.19), 10.5, v, 0.38, 0.48, d, stone);
      }
    }
    // Recesses, warm downlights, display racks and brass-framed balconies.
    for (const y of [0, 5, 10]) {
      B(2, y + 4.54, 18.5, 20, 0.02, 24.8, rgb("#594538"));
      for (const u of [-6, -2, 2, 6, 10])
        for (const v of [6.85, 11, 17, 26]) {
          B(u, y + 4.49, v, 0.61, 0.04, 0.51, rgb("#b97e43"));
          B(u, y + 4.46, v, 0.44, 0.04, 0.39, gold);
        }
      for (const u of [-7.55, 15.6])
        for (const z of [9, 15, 27]) {
          if (u < 0 && y === 10 && z < 15) continue;
          B(u, y + 0.15, z, 0.36, 4.4, 0.56, ink);
          B(u + (u > 0 ? -0.2 : 0.2), y + 1.1, z, 0.06, 2.4, 0.18, gold);
        }
      B(13.5, y + 3, 12.7, 2.9, 0.71, 0.12, ink);
      sign(
        y === 10 ? "↑ НА КРЫШУ" : y === 5 ? "↑ 3 ЭТАЖ" : "↑ ПАРКОВКА",
        13.5,
        y + 3.11,
        12.59,
        2.7,
        0.42,
        cream,
        16,
      );
    }
    for (const u of [-7.8, -3, 2, 6, 11, 15.8]) {
      B(u, 0.13, 5.94, 0.54, 0.53, 0.57, stone);
      B(u, 4.03, 5.94, 0.58, 0.38, 0.57, bronze);
    }
    B(4, 3.53, 5.52, 4.32, 0.8, 0.4, ink);
    sign("САЛОН ПЛИТКИ", 4, 3.59, 5.24, 4.05, 0.52, gold, 16);
    for (const u of [2.2, 5.8]) {
      B(u, 0.12, 5.95, 0.22, 3.5, 0.42, bronze);
      B(u, 1.15, 5.71, 0.13, 1.3, 0.06, gold);
    }
    for (const v of [7, 12, 26]) {
      B(3, 5.01, v, 21, 0.012, 0.065, bronze);
    }
    for (const u of [-6, -1.4, 3]) {
      B(u, 5.015, 30.5, 4.32, 4.34, 0.35, rgb("#383132"));
      B(u - 2, 5.18, 30.29, 0.09, 4, 0.05, gold);
    }
    for (const u of [-7.5, -5, -2.5, 0])
      B(u, 10.15, 6, 0.06, 0.97, 0.08, bronze);
    for (const u of [-5, -3, 0, 2]) {
      B(u, 10.04, 8, 0.88, 0.52, 0.94, rgb("#967860"));
      B(u, 10.57, 8, 0.91, 0.12, 0.91, cream);
    }

    for (const u of [-18.8, 15.5, 9, -3.3]) {
      for (let k = 0; k < 7; k++) {
        const z = 0.26 + k * 0.48;
        B(u - 0.76, 0.42, z, 0.17, 0.25, 0.19, k % 2 ? gold : rgb("#e16865"));
      }
    }
    // Rooftop pad, beacon ring, perimeter.
    m.disc(1, 19, 9.3, 15.23, ink);
    for (let i = 0; i < 72; i++) {
      const a = (2 * i * PI) / 72,
        b = (2 * (i + 1) * PI) / 72,
        p = (a, r) => [1 + cos(a) * r, 15.25, 19 + sin(a) * r];
      m.quad(p(a, 8), p(a, 8.3), p(b, 8.3), p(b, 8), gold);
      if (i % 6 === 0)
        B(
          1 + cos(a) * 8.8,
          15.01,
          19 + sin(a) * 8.8,
          0.26,
          0.39,
          0.26,
          [1.7, 0.02, 0.01],
        );
    }
    for (const u of [-1.5, 3.5]) B(u, 15.25, 19, 0.95, 0.024, 8, cream);
    B(1, 15.25, 19, 5, 0.024, 0.95, cream);
    for (const u of [-8, 16]) B(u, 15.05, 18.5, 0.14, 0.75, 25, ink);
    for (const v of [6, 31]) B(4, 15.05, v, 24, 0.75, 0.14, ink);
    for (let i = 1; i < ramp.length; i++) {
      const a = ramp[i - 1],
        b = ramp[i];
      const strip = (u, h, v, k, c) =>
        m.quad(
          offset(a, u, h),
          offset(a, v, k),
          offset(b, v, k),
          offset(b, u, h),
          c,
        );
      strip(-3.6, 0, 3.6, 0, rgb("#5e5955"));
      strip(-3.6, -0.45, 3.6, -0.45, stone);
      for (const s of [-1, 1]) {
        strip(s * 3.6, -0.45, s * 3.6, 0.85, stone);
        strip(s * 3.4, 0, s * 3.4, 0.85, ink);
        strip(s * 3.4, 0.85, s * 3.6, 0.85, gold);
        strip(s * 3.1, 0.02, s * 3.25, 0.02, gold);
      }
      if (i % 8 === 0) B(b.u, 0, b.v, 0.8, b.y - 0.12, 0.8, stone);
    }
    B(-15, 0.1, 0.3, 2.6, 1.3, 0.17, ink);
    sign("↑ 2 ЭТАЖ", -15, 0.73, 0.18, 2.45, 0.5, gold, 16);
    sign("ПАРКОВКА", -15, 0.31, 0.18, 2.42, 0.33, cream, 16);
    shell = m.upload();
    glass = g.upload();
    lettering = letters.upload();
  }
  // Black and gold light helicopter. The two rotors pivot independently.
  function aircraft() {
    const m = new Mesh(),
      r = new Mesh(),
      t = new Mesh();
    const black = rgb("#161922"),
      window = rgb("#334860"),
      metal = rgb("#dca14b");
    const rings = [
      [-2.8, 0.35, 1.75, 0.38],
      [-1.6, 1.21, 1.54, 1.02],
      [0.42, 1.36, 1.46, 1.23],
      [1.64, 1.18, 1.39, 1.04],
      [2.55, 0.83, 1.19, 0.67],
      [2.97, 0.23, 1.12, 0.27],
    ];
    function hull(layers, hull) {
      const point = ([z, w, y, h], i) => [
        w * cos((i * PI) / 10),
        y + h * sin((i * PI) / 10),
        z,
      ];
      for (let i = 0; i < 20; i++)
        for (let j = 1; j < layers.length; j++) {
          const a = layers[j - 1],
            b = layers[j];
          const glazed = hull && j >= 2 && j < 5 && i < 11 && i !== 5;
          m.quad(
            point(a, i),
            point(a, i + 1),
            point(b, i + 1),
            point(b, i),
            shade(
              glazed ? window : i === 11 || i === 18 ? metal : black,
              0.88 + 0.22 * sin((i * PI) / 10),
            ),
          );
        }
    }
    hull(rings, true);
    hull(
      [
        [-8, 0.14, 2.57, 0.16],
        [-2, 0.49, 1.71, 0.48],
      ],
      false,
    );
    for (const s of [-1, 1]) {
      m.box(s * 1.13, 0.02, 0, 0.13, 0.12, 4.7, black);
      for (const z of [-1.25, 1.14])
        m.box(s * 0.96, 0.1, z, 0.16, 0.79, 0.17, metal);
      m.box(s * 1.27, 1.36, 0.42, 0.085, 1.03, 0.13, black);
      m.box(s * 0.53, 2.35, -0.7, 0.62, 0.36, 2.3, black);
      m.box(s * 1.26, 1.34, -0.15, 0.08, 0.05, 0.48, metal);
      m.box(
        s * 1.15,
        2.39,
        -7.46,
        0.14,
        0.16,
        0.28,
        s > 0 ? [1.5, 0, 0] : [0, 1.3, 0.2],
      );
    }
    m.box(0, 0.91, 2.87, 0.46, 0.17, 0.21, gold);
    m.box(0, 2.62, 0, 0.19, 0.68, 0.19, metal);
    m.box(0, 2.45, -7.75, 0.17, 1.56, 0.62, black);
    m.box(0, 3.99, -7.75, 0.18, 0.16, 0.32, [1.6, 0.02, 0.01]);
    m.box(0, 2.43, -7.45, 2.36, 0.13, 0.54, black);
    for (const a of [0, PI / 2]) {
      r.box(0, 0, 0, 0.26, 0.075, 13.6, black, a);
      for (const s of [-1, 1])
        r.box(
          s * 6.68 * sin(a),
          0.01,
          s * 6.68 * cos(a),
          0.28,
          0.08,
          0.26,
          metal,
          a,
        );
    }
    t.box(0, -0.07, 0, 0.09, 0.14, 2, metal);
    t.box(0, -1, 0, 0.09, 2, 0.14, black);
    cabin = m.upload();
    rotor = r.upload();
    tailRotor = t.upload();
  }
  const copter = {
    ...home,
    y: roof,
    a: A + PI,
    spin: 0,
    flying: false,
    throttle: 0,
  };
  let revision = 0;
  let level = null,
    flight = false,
    vertical = 0,
    engine = null,
    nearestBay = null;
  function heliParts(h, e, out) {
    if (hypot(h.x - e[0], h.z - e[2]) > 390) return;
    if (!cabin) aircraft();
    const M = model(h.x, h.y, h.z, h.a);
    out.push([cabin, M], [rotor, mul(M, model(0, 3.26, 0, h.spin))]);
    const a = h.spin * 3,
      c = cos(a),
      s = sin(a);
    out.push([
      tailRotor,
      mul(
        M,
        new Float32Array([
          1,
          0,
          0,
          0,
          0,
          c,
          s,
          0,
          0,
          -s,
          c,
          0,
          0.25,
          2.86,
          -7.75,
          1,
        ]),
      ),
    ]);
  }
  const ready = (k) =>
    k === "supra"
      ? drawSupra
      : k === "lancia037"
        ? drawLancia
        : sportDraw.get(k);
  function parts(e) {
    const out = [];
    if (!real) return out;
    const d = hypot(e[0] - 1528, e[2] + 586);
    if (d < 480) {
      if (!shell) build();
      const M = model(1528, 0, -586, A);
      out.push([shell, M]);
      if (d < 145) out.push([lettering, M]);
      // Avoid three extra GLB passes when an opaque slab separates the viewer and bays.
      const [eu, ev] = local(e[0], e[2]);
      const occluded = inside(eu, ev) && (e[1] < 4.5 || e[1] > 10);
      if (gl && d < 95 && !occluded)
        for (const slot of bays) {
          const { car: k, u, v, a } = slot,
            { x: X, z: Z } = world(u, v);
          if (!ready(k)) {
            if (!vehicleLoads.has(k) && performance.now() > (slot.retry || 0)) {
              loadDetailedCar(k);
              slot.retry = performance.now() + 45000;
            }
            continue;
          }
          if (
            [...remotePlayers.values()].some(
              (p) => p.active && p.ride && hypot(p.x - X, p.z - Z) < 2.7,
            )
          )
            continue;
          out.push(
            ...vehicleParts(
              null,
              k,
              model(X, 5.04, Z, A + a),
              0,
              false,
              false,
              0,
              false,
              ownTuneFor(k),
            ),
          );
        }
    }
    let occupied = false;
    for (const p of remotePlayers.values()) {
      const w = p.walk;
      if (p.active && w?.fly) {
        occupied = true;
        heliParts({ ...w, spin: performance.now() * 0.033 }, e, out);
      }
    }
    if (flight || !occupied) heliParts(copter, e, out);
    return out;
  }
  function glazing(e) {
    if (!real || !glass || hypot(e[0] - 1528, e[2] + 586) > 200) return;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.uniform1f(opacityLoc, 0.27);
    draw(glass, model(1528, 0, -586, A));
    gl.uniform1f(opacityLoc, 1);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }
  function contact(box) {
    if (!real || hypot(box.x - 1528, box.z + 586) > 49) return;
    const p = world(4, 18.5);
    let hit = boxContact(box, { ...p, w: 12, l: 12.5, a: A });
    // Ground traffic may pass under the elevated end, but not through the retaining walls.
    for (let i = 3; i < ramp.length; i += 4) {
      const q = ramp[i];
      for (const k of [-3.53, 3.53]) {
        const [u, , v] = offset(q, k, 0);
        const h =
          q.y < 3
            ? boxContact(box, { ...world(u, v), a: A + q.a, w: 0.11, l: 1.2 })
            : null;
        if (h && (!hit || h.depth > hit.depth)) hit = h;
      }
    }
    for (const q of ramp.filter((_, i) => i > 0 && i % 8 === 0)) {
      if (q.y < 3) continue;
      const h = circleContact(box, { ...world(q.u, q.v), r: 0.52 });
      if (h && (!hit || h.depth > hit.depth)) hit = h;
    }
    for (const u of [-18.8, 15.5, 9, -3.3]) {
      const h = circleContact(box, { ...world(u, 2), r: 1.2 });
      if (h && (!hit || h.depth > hit.depth)) hit = h;
    }
    return hit;
  }
  function parked(u, v, margin) {
    for (const slot of bays) {
      const a = slot.a,
        c = cos(a),
        s = sin(a),
        x = u - slot.u,
        z = v - slot.v;
      if (
        abs(x * c - z * s) < 1.08 + margin &&
        abs(x * s + z * c) < 2.46 + margin
      )
        return true;
    }
    return false;
  }
  function floorAt(X, Z, w) {
    const [u, v] = local(X, Z),
      y = w?.y ?? (level?.y || ground),
      L = Math.round(y / 5);
    if (!inside(u, v)) {
      if (L > 0) return null;
      if (w && inside(...local(w.x, w.z)) && !(v < 6 && u > 2.4 && u < 5.6))
        return null;
      if (lot(X, Z)) {
        if (
          v >= 5.7 &&
          v < 6.3 &&
          u >= -8.3 &&
          u <= 16.3 &&
          !(u > 2.4 && u < 5.6)
        )
          return null;
        if (
          ((abs(u + 8) < 0.32 || abs(u - 16) < 0.32) && v >= 6 && v < 31.3) ||
          (abs(v - 31) < 0.33 && u >= -8 && u <= 16)
        )
          return null;
        for (const a of [-18.8, 15.5, 9, -3.3])
          if (abs(a - u) < 1.38 && abs(v - 2) < 2.5) return null;
        if (
          ramp.some(
            (p, i) =>
              hypot(u - p.u, v - p.v) <
              (p.y < 2.6 ? 3.75 : i % 8 === 0 ? 0.86 : 0),
          )
        )
          return null;
      }
      return ground;
    }
    if (w && !inside(...local(w.x, w.z)) && !(v < 6.5 && u > 2.4 && u < 5.6))
      return null;
    if (
      u < -7.55 ||
      u > 15.55 ||
      v > 30.55 ||
      (v < 6.35 && !(L === 0 && u > 2.4 && u < 5.6))
    )
      return null;
    // Access from the foot or the head only. Side rails stop lateral floor changes.
    if (stair(u, v)) {
      let k = Math.round((y - (v - 13) * 0.5) / 5);
      if (k < 0 || k > 2 || abs(y - (k * 5 + (v - 13) * 0.5)) > 0.37)
        return null;
      return Math.max(ground, k * 5 + (v - 13) * 0.5);
    }
    if (abs(y - L * 5) > 0.38) return null;
    if (L === 3 && hypot(u - 1, v - 19) < 2.1) return null;
    if (L === 1 && parked(u, v, 0.34)) return null;
    if (L === 2 && abs(v - 12) < 0.34 && (u < 0.7 || (u > 3.14 && u < 11.8)))
      return null;
    const items = L === 0 ? exhibits : L === 2 ? furnishings : [];
    for (const [a, b, W, D] of items)
      if (abs(a - u) < W / 2 + 0.32 && abs(b - v) < D / 2 + 0.32) return null;
    return L === 3 ? roof : Math.max(ground, L * 5);
  }
  function walk(X, Z, w) {
    const h = floorAt(X, Z, w);
    if (h === null) return false;
    if (w) w.y = h;
    return true;
  }
  function onRamp() {
    const p = path(level.d),
      [u, h, v] = offset(p, level.side, 0);
    const pos = world(u, v);
    x = pos.x;
    z = pos.z;
    level.y = h;
    angle = A + p.a + (level.reverse ? PI : 0);
    level.pitch = p.pitch * (level.reverse ? -1 : 1);
  }
  function carPose() {
    const c = cos(level.pitch),
      s = sin(level.pitch);
    return mul(
      model(x, level.y + 0.04, z, angle),
      new Float32Array([1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, 0, 0, 0, 1]),
    );
  }
  function packet() {
    if (!level) return null;
    const m = carPose();
    return [m[13], m[8], m[9], m[10], m[0], m[1], m[2]].map(
      (v) => +v.toFixed(3),
    );
  }
  function drive(dt) {
    if (!real || !sportSpecs[selectedCar] || excavatorActive || stunts.active)
      return false;
    let [u, v] = local(x, z);
    if (!level) {
      if (
        abs(u + 9) > 2.65 ||
        v < -1.4 ||
        v > 1.5 ||
        cos(angle - A) < 0.55 ||
        speed <= 0
      )
        return false;
      resetView();
      level = {
        d: Math.max(0, v + 1),
        side: u + 9,
        y: ground,
        pitch: 0,
        reverse: false,
        deck: false,
      };
    }
    const steer = steeringInput();
    speed = clamp(
      racingSpeedStep(
        dt,
        speed,
        keys.gas,
        keys.brake,
        selectedCar,
        true,
        false,
      ),
      -5,
      level.deck ? 7 : 9,
    );
    if (!level.deck) {
      const sign = level.reverse ? -1 : 1;
      if (
        [...remotePlayers.values()].some(
          (p) =>
            p.ride &&
            p.active &&
            abs(p.height - level.y) < 2 &&
            hypot(p.x - x, p.z - z) < 4.8 &&
            speed * ((p.x - x) * sin(angle) + (p.z - z) * cos(angle)) > 0,
        )
      )
        speed = 0;
      level.d += speed * dt * sign;
      level.side = clamp(level.side - speed * dt * steer * 0.33, -2.05, 2.05);
      onRamp();
      if (level.d < 0) {
        level = null;
        eye = null;
      } else if (level.d >= length) {
        level.deck = true;
        level.pitch = 0;
        level.y = 5;
        const pos = world(-7.88, 23 - level.side);
        x = pos.x;
        z = pos.z;
      }
    } else {
      const a =
        angle -
        A -
        steer * Math.sign(speed) * Math.min(1, abs(speed) / 2) * dt * 1.35;
      const U = u + sin(a) * speed * dt,
        V = v + cos(a) * speed * dt;
      if (
        U < -7.85 &&
        abs(V - 23) < 2.2 &&
        abs(sin(a)) > 0.68 &&
        sin(a) * speed < 0
      ) {
        Object.assign(level, {
          d: length - 0.14,
          side: 23 - V,
          reverse: sin(a) < 0,
          deck: false,
        });
        onRamp();
      } else {
        const gate = abs(V - 23) < 2.35 && abs(sin(a)) > 0.68;
        const box = { ...world(U, V), a: A + a, w: 1.1, l: 2.54 };
        const ex = abs(cos(a)) * 1.1 + abs(sin(a)) * 2.54,
          ez = abs(sin(a)) * 1.1 + abs(cos(a)) * 2.54;
        const blocked =
          (U - ex < -7.8 && !gate) ||
          U + ex > 11.7 ||
          V - ez < 6.35 ||
          V + ez > 30.65 ||
          bays.some((b) =>
            boxContact(box, {
              ...world(b.u, b.v),
              a: A + b.a,
              w: 1.07,
              l: 2.47,
            }),
          ) ||
          [...remotePlayers.values()].some(
            (p) =>
              p.active &&
              p.ride &&
              abs(p.height - 5) < 1.5 &&
              boxContact(box, vehicleBox(p.x, p.z, p.angle, p.car)),
          );
        if (blocked) speed *= -0.14;
        else {
          x = box.x;
          z = box.z;
          angle = A + a;
        }
      }
    }
    dist += abs(speed) * dt;
    $("speed").textContent = Math.round(abs(speed) * 3.6);
    $("gear").textContent = speed < 0 ? "R" : "D";
    $("street").textContent = level?.deck
      ? "ПЛИТОЧНИК · Парковка · 2 этаж"
      : "ПЛИТОЧНИК · Пандус";
    return true;
  }
  function exchange() {
    const b = nearestBay;
    if (!b || !bays.includes(b) || !marketWalker) return;
    if (!ready(b.car)) {
      loadDetailedCar(b.car);
      toast("Загрузка автомобиля…");
      return;
    }
    const old = local(x, z);
    const prev = { u: old[0], v: old[1], a: angle - A, car: selectedCar };
    const pos = world(b.u, b.v);
    x = pos.x;
    z = pos.z;
    angle = A + b.a;
    selectedCar = b.car;
    if (gl && car.b) gl.deleteBuffer(car.b);
    car = carMesh();
    saveLocal("djalka-racing-car-v3", selectedCar);
    updateTuneHeadlights();
    if (level?.deck) Object.assign(b, prev);
    else bays.splice(bays.indexOf(b), 1);
    revision = Math.max(Date.now(), revision + 1);
    level = { deck: true, y: 5, pitch: 0 };
    walkEnd();
    toast(carNames[selectedCar]);
  }
  let action,
    controls,
    caption,
    autopilot = false;
  function stopEngine() {
    if (!engine) return;
    engine.osc.stop();
    engine.bass.stop();
    engine.ctx.close().catch(() => {});
    engine = null;
  }
  function sound() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)(),
        osc = ctx.createOscillator(),
        bass = ctx.createOscillator(),
        gain = ctx.createGain(),
        filter = ctx.createBiquadFilter();
      osc.type = "sawtooth";
      bass.type = "triangle";
      filter.frequency.value = 255;
      osc.connect(filter);
      bass.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      gain.gain.value = 0;
      osc.start();
      bass.start();
      engine = { ctx, osc, bass, gain };
      ctx.resume().catch(() => {});
    } catch {}
  }
  function leave() {
    flight = autopilot = false;
    vertical = 0;
    stopEngine();
    stopStick();
    eye = null;
    if (marketWalker) marketWalker.fly = false;
    if (controls) controls.hidden = true;
  }
  function reset() {
    leave();
    level = null;
  }
  function board() {
    if (flight) {
      if (
        copter.y > roof + 0.08 ||
        hypot(copter.x - home.x, copter.z - home.z) > 3
      )
        return;
      leave();
      Object.assign(marketWalker, world(5, 19), { y: roof });
      orbitYaw = A;
      return;
    }
    if ([...remotePlayers.values()].some((p) => p.active && p.walk?.fly)) {
      toast("Вертолёт занят");
      return;
    }
    flight = true;
    marketWalker.fly = true;
    eye = null;
    stopStick();
    sound();
  }
  function init() {
    action = document.createElement("button");
    action.id = "villaAction";
    controls = document.createElement("div");
    controls.id = "villaFlight";
    action.hidden = controls.hidden = true;
    document.body.append(action, controls);
    action.onclick = () => {
      if (!walkAllowed() || !marketWalker) return;
      if (nearestBay) exchange();
      else board();
    };
    controls.innerHTML =
      "<output></output><button>▲ Набор</button><button>▼ Ниже</button><button>На крышу</button>";
    caption = controls.firstChild;
    const [lift, down, land] = controls.querySelectorAll("button");
    for (const b of [lift, down]) {
      b.onpointerdown = (e) => {
        e.preventDefault();
        b.setPointerCapture(e.pointerId);
        autopilot = false;
        vertical = b === lift ? 1 : -1;
      };
      b.onpointerup =
        b.onpointercancel =
        b.onlostpointercapture =
          () => (vertical = 0);
    }
    land.onclick = () => {
      vertical = 0;
      autopilot = true;
    };
    addEventListener("blur", () => {
      vertical = 0;
    });
    document.addEventListener("visibilitychange", () => {
      vertical = 0;
      if (engine) {
        if (document.hidden) engine.ctx.suspend();
        else engine.ctx.resume();
      }
    });
  }
  function fly(dt, w) {
    const h = copter,
      d = hypot(h.x - home.x, h.z - home.z),
      min = d <= 3 ? roof : 74;
    if (autopilot) {
      if (d > 1) {
        h.y = Math.min(180, h.y + 16 * dt);
        if (h.y >= 75) {
          const t = Math.min(1, (dt * 50) / d);
          h.x += (home.x - h.x) * t;
          h.z += (home.z - h.z) * t;
          h.a = Math.atan2(home.x - h.x, home.z - h.z);
        }
      } else {
        h.x = home.x;
        h.z = home.z;
        h.y = Math.max(roof, h.y - 12 * dt);
        if (h.y === roof) {
          autopilot = false;
          toast("Посадка выполнена");
        }
      }
    } else {
      h.y = clamp(h.y + vertical * dt * 15, min, 180);
      h.a -= dt * (stickX + steeringInput()) * 1.6;
      const v =
        h.y >= 74
          ? clamp(-stickY + Number(keys.gas) - Number(keys.brake), -1, 1) * 46
          : 0;
      h.x = clamp(h.x + sin(h.a) * v * dt, bounds.minX, bounds.maxX);
      h.z = clamp(h.z + cos(h.a) * v * dt, bounds.minZ, bounds.maxZ);
    }
    h.spin += dt * (h.y > roof ? 35 : 17);
    Object.assign(w, { x: h.x, z: h.z, y: h.y, a: h.a, fly: true });
    if (engine) {
      const { ctx, osc, bass, gain } = engine;
      osc.frequency.value = 86 + abs(vertical) * 24 + abs(stickY) * 33;
      bass.frequency.value = 23 + abs(vertical) * 4;
      gain.gain.setTargetAtTime(
        engineMuted ? 0 : ((0.065 + 0.027 * cos(h.spin * 2)) * engineVol) / 100,
        ctx.currentTime,
        0.015,
      );
    }
    caption.textContent =
      Math.round(h.y) +
      " м · " +
      (autopilot
        ? "Посадка"
        : h.y < 74
          ? "Наберите 74 м"
          : "Руль и ход — джойстик");
  }
  function ui(dt) {
    const w = marketWalker;
    if (!action) init();
    action.hidden = controls.hidden = true;
    nearestBay = null;
    if (!w || !walkAllowed()) return;
    if (flight) {
      controls.hidden = false;
      fly(dt, w);
      if (copter.y <= roof + 0.08) {
        action.textContent = "Выйти из вертолёта";
        action.hidden = false;
      }
      return;
    }
    if (!lot(w.x, w.z)) return;
    const [u, v] = local(w.x, w.z);
    if (abs(w.y - 5) < 0.35) {
      let best = 3.55;
      for (const b of bays) {
        const d = hypot(u - b.u, v - b.v);
        if (d < best && !(level && hypot(x - w.x, z - w.z) < d)) {
          nearestBay = b;
          best = d;
        }
      }
      if (nearestBay) {
        action.hidden = false;
        action.textContent = "Сесть · " + carNames[nearestBay.car];
      }
    }
    if (w.y > 14.9 && hypot(w.x - home.x, w.z - home.z) < 4.7) {
      action.hidden = false;
      action.textContent = "Вертолёт · Полёт";
    }
    $("street").textContent =
      "ПЛИТОЧНИК · " +
      (w.y > 14.9
        ? "Крыша"
        : Math.round((w.y || 0) / 5) + 1 + " этаж · лестница слева");
  }
  function camera() {
    const w = marketWalker;
    if (flight) {
      const h = copter;
      return {
        portrait: canvas.height > canvas.width,
        desired: [h.x - sin(h.a) * 17, h.y + 6, h.z - cos(h.a) * 17],
        target: [h.x, h.y + 1, h.z],
      };
    }
    if (w && real && lot(w.x, w.z)) {
      const y = (w.y || ground) + 1.66,
        a = orbitYaw;
      return {
        portrait: canvas.height > canvas.width,
        desired: [w.x + 0.37 * sin(a), y, w.z + 0.37 * cos(a)],
        target: [
          w.x + 5 * sin(a),
          y + (0.39 - orbitPitch) * 4 - 0.45,
          w.z + 5 * cos(a),
        ],
      };
    }
    if (level && !w) {
      const y = level.y + 1.58,
        a = angle + orbitYaw + (speed < -0.2 ? PI : 0);
      return {
        portrait: canvas.height > canvas.width,
        desired: [x + sin(a) * 0.9, y, z + cos(a) * 0.9],
        target: [
          x + sin(a) * 8,
          y + 7 * sin(level.pitch) - 0.54,
          z + cos(a) * 8,
        ],
      };
    }
  }
  function shop(X, Z) {
    if (flight || marketWalker?.y > 1 || (!marketWalker && level)) return null;
    const d = hypot(X - 1528, Z + 586);
    if (d < 22 || lot(X, Z)) return { name, id, url, d };
  }
  // Send only compact parking changes. Live clients use the same original GLBs.
  function share() {
    return revision
      ? [
          revision,
          ...bays.map((b) => [
            b.car,
            +b.u.toFixed(2),
            +b.v.toFixed(2),
            +b.a.toFixed(3),
          ]),
        ]
      : null;
  }
  function receive(list) {
    if (
      !Array.isArray(list) ||
      list.length > 4 ||
      !Number.isSafeInteger(list[0]) ||
      list[0] <= revision ||
      list[0] > Date.now() + 60000
    )
      return;
    const next = [];
    for (const row of list.slice(1)) {
      if (
        !Array.isArray(row) ||
        row.length !== 4 ||
        !Object.hasOwn(sportSpecs, row[0]) ||
        !row.slice(1).every(Number.isFinite)
      )
        return;
      const [car, u, v, a] = row;
      if (!inside(u, v) || u > 11.7 || abs(a) > 1000) return;
      next.push({ u, v, a, car });
    }
    revision = list[0];
    bays.splice(0, bays.length, ...next);
  }
  return {
    share,
    receive,
    id,
    lot,
    shop,
    parts,
    glazing,
    contact,
    walk,
    drive,
    carPose,
    packet,
    ui,
    camera,
    reset,
    leave,
    world,
    local,
    bays,
    roof,
    home,
    get level() {
      return level;
    },
    get flying() {
      return flight;
    },
  };
})();
