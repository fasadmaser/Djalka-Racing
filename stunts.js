// Track coordinates are metres along the ribbon, across it, and above it.
// The same sampled frames drive the mesh, contact patch, camera and network poses.
const stunts = (() => {
  const pi = Math.PI,
    sin = Math.sin,
    cos = Math.cos;
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k),
    sub = (a, b) => add(a, b, -1),
    mix = (a, b, k) => add(a, sub(b, a), k);
  const unit = (v) => {
    const l = Math.hypot(...v) || 1;
    return v.map((x) => x / l);
  };
  const smooth = (t) => t * t * (3 - 2 * t);
  function site(x, z, s, c, name, color) {
    const p = (u, v, h) => [x + u * c + v * s, h, z - u * s + v * c];
    return {
      x,
      z,
      s,
      c,
      name,
      color,
      p,
      A: Math.atan2(s, c),
      tracks: [],
      columns: [],
      local: (X, Z) => [(X - x) * c - (Z - z) * s, (X - x) * s + (Z - z) * c],
    };
  }
  const blue = site(
    509.86,
    387.22,
    0.605951,
    0.795502,
    "Небесная спираль",
    "#36bfff",
  );
  const red = site(
    -3612.45,
    2502.56,
    -0.445032,
    -0.895515,
    "Экстрим-парк",
    "#ff4438",
  );
  const parks = [blue, red],
    routes = [];
  function path(park) {
    const nodes = [],
      route = { park, nodes, id: routes.length, length: 0 };
    park.tracks.push(route);
    routes.push(route);
    route.part = (n, fn, tag = "") => {
      for (let i = nodes.length ? 1 : 0; i <= n; i++) {
        const [u, v, h, roll = 0, heading = 0] = fn(i / n);
        const p = park.p(u, v, h);
        if (nodes.length) route.length += Math.hypot(...sub(p, nodes.at(-1).p));
        nodes.push({ p, u, v, roll, heading, tag, d: route.length });
      }
      return route;
    };
    return route;
  }
  const ascent = path(blue)
    .part(24, (t) => [0, 8 + 84 * t, 0.12 + 6.88 * smooth(t)])
    .part(360, (t) => {
      const a = t * 6 * pi,
        r = 50 + 4 * (1 - cos(3 * a)) + 2 * sin(5 * a) * (1 - cos(a));
      return [50 - r * cos(a), 92 + r * sin(a), 7 + 33 * t, 0.08 * sin(a * 2)];
    })
    .part(18, (t) => [0, 92 + 63 * t, 40]);
  // World-space waypoints. The last straight threads the gap between two houses.
  const finish = site(
    -1241,
    1263.51,
    1 / Math.sqrt(5),
    2 / Math.sqrt(5),
    "К рынку",
    "#36bfff",
  );
  const [sx, , sz] = blue.p(-25, 0, 0);
  const shortcut = site(
    sx,
    sz,
    blue.s,
    blue.c,
    "Прямой подъём на змейку",
    blue.color,
  );
  const descent = path(blue),
    jumps = [];
  const way = [
    blue.p(0, 180, 40),
    blue.p(0, 219, 40),
    blue.p(0, 268, 39),
    [655, 34, 810],
    [490, 28, 885, true],
    [300, 32, 770],
    [190, 37, 590],
    [95, 31, 705],
    [30, 25, 980, true],
    [-125, 32, 1010],
    [-285, 38, 795],
    [-425, 33, 920],
    [-475, 28, 1180, true],
    [-640, 34, 1180],
    [-770, 37, 950],
    [-890, 30, 1070],
    [-880, 24, 1370, true],
    [-980, 29, 1510],
    [-1110, 33, 1560, true],
    [-1145, 26, 1490],
    finish.p(0, 165, 19),
    finish.p(0, 88, 7),
    finish.p(0, 30, 0.65),
    finish.p(0, 5, 0.12),
    finish.p(0, -20, 0.12),
  ];
  for (let i = 1; i < way.length - 2; i++) {
    const [a, b, c, d] = way.slice(i - 1, i + 3);
    const count = Math.ceil(Math.hypot(c[0] - b[0], c[2] - b[2]) / 4);
    descent.part(count, (t) => {
      const sample = (k) =>
        b[k] +
        0.5 *
          t *
          (c[k] -
            a[k] +
            t *
              (2 * a[k] -
                5 * b[k] +
                4 * c[k] -
                d[k] +
                t * (3 * (b[k] - c[k]) + d[k] - a[k])));
      return [
        ...blue.local(sample(0), sample(2)),
        Math.max(0.12, Math.min(40, sample(1))),
      ];
    });
    if (c[3]) jumps.push(descent.nodes.at(-1));
  }
  for (const q of descent.nodes)
    if (jumps.some((j) => Math.abs(j.d - q.d) < 24)) q.tag = "launch";
  // Cache small strips independently so distant spans cost no mobile draw calls.
  const chunks = [];
  for (let i = 1; i < descent.nodes.length; i += 72) {
    const nodes = descent.nodes.slice(i - 1, i + 72);
    chunks.push({
      start: i,
      end: i + nodes.length - 1,
      center: nodes[Math.floor(nodes.length / 2)].p,
      radius: (nodes.at(-1).d - nodes[0].d) * 0.65 + 18,
    });
  }
  const extreme = path(red).part(
    32,
    (t) => [0, 8 + 92 * t, 0.12 + 11.88 * smooth(t)],
    "boost",
  );
  for (let j = 0; j < 2; j++) {
    const v = 100 + j * 80;
    extreme.part(
      96,
      (t) => [
        20 * (j + smooth(t)),
        v + 24 * sin(2 * pi * t),
        12 + 24 * (1 - cos(2 * pi * t)),
      ],
      "loop",
    );
    if (!j) extreme.part(24, (t) => [20, v + 80 * t, 12], "boost");
  }
  function ramp(u, v, dir) {
    const yaw = dir === 1 ? 0 : pi;
    extreme
      .part(12, (t) => [u, v + dir * 30 * t, 12, 0, yaw], "boost")
      .part(
        6,
        (t) => [u, v + dir * (30 + 12 * t), 12 + 1.5 * t * t, 0, yaw],
        "ramp",
      )
      .part(6, (t) => [u, v + dir * (42 + 15 * t), 12, 0, yaw], "gap")
      .part(25, (t) => [u, v + dir * (57 + 68 * t), 12, 0, yaw], "landing");
  }
  ramp(40, 180, 1);
  extreme
    .part(50, (t) => [40, 305 + 75 * t, 12, 2 * pi * smooth(t)], "roll")
    .part(
      60,
      (t) => [
        85 - 45 * cos(pi * t),
        380 + 45 * sin(pi * t),
        12 + 14 * smooth(t),
        -0.44 * sin(pi * t),
        pi * t,
      ],
      "bank",
    )
    .part(
      50,
      (t) => [
        130,
        380 - 135 * t,
        26 + 20 * sin(pi * t) ** 2 - 14 * smooth(t),
        0,
        pi,
      ],
      "hill",
    );
  ramp(130, 245, -1);
  extreme.part(35, (t) => [130, 120 - 112 * t, 12 - 11.88 * smooth(t), 0, pi]);
  const direct = path(blue).part(50, (t) => [
    -25,
    8 + 147 * t,
    0.12 + 39.88 * smooth(t),
  ]);
  function basis(p, f, r) {
    const F = unit(f),
      U = unit(cross(F, r)),
      R = unit(cross(U, F));
    return { p, f: F, r: R, n: U };
  }
  for (const route of routes) {
    const ns = route.nodes;
    ns.forEach((q, i) => {
      const f = unit(sub((ns[i + 1] || q).p, (ns[i - 1] || q).p));
      // Horizontal heading stays well-defined even at the vertical tangents of loops.
      const a =
        route.park === blue ? Math.atan2(f[0], f[2]) : route.park.A + q.heading;
      const b = basis(q.p, f, [cos(a), 0, -sin(a)]);
      Object.assign(
        q,
        basis(
          q.p,
          f,
          add(
            b.r.map((v) => v * cos(q.roll)),
            b.n,
            sin(q.roll),
          ),
        ),
      );
    });
  }
  function at(route, d) {
    let a = 0,
      b = route.nodes.length - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (route.nodes[m].d <= d) a = m;
      else b = m;
    }
    const l = route.nodes[a],
      h = route.nodes[b],
      t = clamp((d - l.d) / (h.d - l.d), 0, 1);
    return {
      ...basis(mix(l.p, h.p, t), mix(l.f, h.f, t), mix(l.r, h.r, t)),
      tag: h.tag,
      index: b,
    };
  }
  const point = (q, u, h = 0) => add(add(q.p, q.r, u), q.n, h);
  function build(park, chunk) {
    const m = new Mesh(),
      blueTrack = park === blue,
      led = blueTrack ? [0.12, 0.68, 1.65] : [1.65, 0.09, 0.04];
    const concrete = rgb("#9097a0"),
      white = rgb("#fcf7e6"),
      dark = rgb("#343b44"),
      paint = rgb("#d6372b");
    const box = (u, h, v, w, H, d, c) =>
      m.box(...park.p(u, v, h), w, H, d, c, park.A);
    function column(u, v, h) {
      if (h < 4 || park.columns.some((p) => Math.hypot(p.u - u, p.v - v) < 7))
        return;
      // Avoid piers through an earlier winding or the approach below it.
      for (const { nodes } of park.tracks)
        if (
          nodes.some((q) => q.p[1] < h - 3 && Math.hypot(q.u - u, q.v - v) < 9)
        )
          return;
      const [x, , z] = park.p(u, v, 0);
      if (blueTrack) {
        const road = nearest(x, z);
        if (
          road.d < (road.s?.w || 0) / 2 + 4 ||
          marketReserved(x, z, 4) ||
          [...near(houseGrid, x, z)].some(
            (b) => Math.hypot(x - b.x, z - b.z) < (b.r || 9) + 6,
          ) ||
          jumps.some((j) => Math.hypot(x - j.p[0], z - j.p[2]) < 115)
        )
          return;
      }
      park.columns.push({ x, z, u, v, h, r: 1.12 });
      m.disc(x, z, 2.6, 0.028, rgb("#495342"));
      box(u, 0, v, 1.55, h - 1, 1.55, concrete);
      box(u, h - 1.6, v, 6, 1, 2, concrete);
      box(u, 0, v, 2.25, 0.48, 2.25, dark);
      box(u, 0.48, v, 1.75, 0.28, 1.75, led);
    }
    for (const route of park.tracks) {
      if ((route === descent) !== !!chunk) continue;
      const ns = route.nodes;
      for (let i = chunk?.start || 1; i < (chunk?.end || ns.length); i++) {
        const a = ns[i - 1],
          b = ns[i];
        if (b.tag === "gap") continue;
        const strip = (u, y, v, h, c) =>
          m.quad(
            point(a, u, y),
            point(a, v, h),
            point(b, v, h),
            point(b, u, y),
            c,
          );
        strip(-6, 0, 6, 0, shade(dark, 0.97 + 0.13 * b.n[1]));
        strip(-6, -0.65, 6, -0.65, rgb("#525862"));
        if (i % 3 === 1) strip(-0.1, 0.028, 0.1, 0.028, white);
        // Faded tyre paths, recessed side beams and coloured edge reflections.
        for (const sign of [-1, 1]) {
          strip(2.2 * sign, 0.009, 2.65 * sign, 0.009, shade(dark, 0.94));
          strip(
            5.32 * sign,
            0.014,
            5.68 * sign,
            0.014,
            blueTrack ? [0.16, 0.29, 0.4] : [0.38, 0.2, 0.2],
          );
          strip(6.01 * sign, -0.62, 6.01 * sign, -0.36, rgb("#555c69"));
        }
        // Alternating illuminated arrow panels face the approaching driver.
        if (
          (b.tag === "bank" || (route === ascent && i > 24 && i < 384)) &&
          i % 10 === 0
        ) {
          const side =
            b.tag === "bank" ? -1 : -Math.sign(dot(sub(b.f, a.f), b.r) || 1);
          const sign = (l, h) => point(b, side * (5.72 + l), h);
          const face = (l, h) => add(sign(l, h), b.f, -0.04);
          m.quad(
            sign(-0.4, 1.1),
            sign(2.6, 1.1),
            sign(2.6, 2.5),
            sign(-0.4, 2.5),
            dark,
          );
          for (const k of [0.1, 1.05, 2]) {
            for (const dy of [-0.55, 0.55])
              m.quad(
                face(k, 1.8),
                face(k + 0.4, 1.8),
                face(k + 0.85, 1.8 + dy),
                face(k + 0.45, 1.8 + dy),
                led,
              );
          }
        }
        const boost = b.tag === "boost" && i % 2;
        if (boost)
          for (const s of [-1, 1])
            m.quad(
              point(a, 3.8 * s, 0.04),
              point(a, 2.55 * s, 0.04),
              point(b, 0, 0.04),
              point(b, 1.25 * s, 0.04),
              [1.4, 0.7, 0.05],
            );
        for (const s of [-1, 1]) {
          if (s === 1 && b.tag === "launch") {
            strip(3, 0.01, 6, 1.06, dark);
            strip(5.8, 1.01, 6, 1.08, led);
            strip(6, -0.65, 6, 1.06, concrete);
            const ramp = (u, t) =>
              mix(
                point(a, u, 0.05 + (u - 3) * 0.35),
                point(b, u, 0.05 + (u - 3) * 0.35),
                t,
              );
            for (const edge of [0, 1])
              m.quad(
                ramp(3, edge),
                ramp(3.8, edge),
                ramp(5.7, 0.5),
                ramp(4.9, 0.5),
                [1.5, 0.75, 0.03],
              );
            continue;
          }
          strip(5.1 * s, 0.02, 5.26 * s, 0.02, white);
          strip(6 * s, -0.65, 6 * s, 0.95, concrete);
          strip(5.68 * s, 0, 5.78 * s, 0.94, i % 2 ? paint : white);
          strip(5.78 * s, 0.94, 6 * s, 0.94, white);
          strip(5.63 * s, 0.71, 5.63 * s, 0.86, led);
          strip(6.03 * s, -0.31, 6.03 * s, -0.12, led);
          if (
            i % 9 === 0 &&
            b.n[1] > 0.95 &&
            b.tag !== "loop" &&
            b.tag !== "roll"
          ) {
            m.box(...point(b, s * 5.88, 0.87), 0.1, 2.55, 0.1, dark);
            m.box(...point(b, s * 5.88, 3.38), 0.48, 0.16, 0.48, led);
          }
        }
        if (
          i % 10 === 4 &&
          b.tag !== "loop" &&
          b.tag !== "roll" &&
          (route !== ascent || i < 144 || i > 390)
        )
          column(b.u, b.v, b.p[1] - 0.3);
      }
    }
    if (chunk) return m.upload();
    if (blueTrack) {
      box(0, 39.1, 187, 76, 0.9, 64, dark);
      for (const u of [-32, 0, 32])
        for (const v of [165, 204]) column(u, v, 39.9);
      for (let i = 0; i < 32; i++) {
        const c = i % 2 ? paint : white;
        for (const s of [-1, 1]) {
          box(37.8 * s, 40, 156 + 2 * i, 0.45, 1, 2, c);
          box(37.8 * s, 41, 156 + 2 * i, 0.49, 0.13, 2, led);
        }
      }
      for (const [v, l, r] of [
        [155, -38, -31],
        [155, -19, -6],
        [155, 6, 38],
        [219, -38, -6],
        [219, 6, 38],
      ]) {
        box((l + r) / 2, 40, v, r - l, 1, 0.4, paint);
        box((l + r) / 2, 41, v, r - l, 0.12, 0.44, led);
      }
      for (let i = 0; i < 4; i++) {
        const v = 14 + i * 5;
        m.tri(
          blue.p(-28, v, 0.12 + 39.88 * smooth((v - 8) / 147) + 0.1),
          blue.p(-22, v, 0.12 + 39.88 * smooth((v - 8) / 147) + 0.1),
          blue.p(-25, v + 3, 0.12 + 39.88 * smooth((v - 5) / 147) + 0.1),
          led,
        );
      }
      for (const r of [13, 21])
        for (let i = 0; i < 64; i++) {
          const p = (t, w) => park.p(cos(t) * w, 187 + sin(t) * w, 40.025),
            a = (i * pi) / 32,
            b = a + pi / 32;
          m.quad(p(a, r), p(a, r + 0.19), p(b, r + 0.19), p(b, r), white);
        }
      for (let i = 0; i < 4; i++)
        m.tri(
          park.p(-3, 195 + i * 4, 40.05),
          park.p(3, 195 + i * 4, 40.05),
          park.p(0, 198 + i * 4, 40.05),
          led,
        );
    }
    for (const s of [-1, 1]) box(s * 6.35, 0, 12, 0.36, 6, 0.36, concrete);
    box(0, 5.7, 12, 13.2, 1.7, 0.45, dark);
    box(0, 5.55, 12, 13.3, 0.16, 0.5, led);
    for (let i = -5; i <= 5; i++)
      for (let j = 0; j < 2; j++)
        if ((i + j) % 2)
          box(i * 0.52, 6 + j * 0.52, 11.74, 0.52, 0.52, 0.1, white);
    return m.upload();
  }
  let ride = null,
    pose = null,
    cam = null;
  function clear() {
    ride = pose = cam = null;
  }
  function set(q) {
    pose = q;
    [x, , z] = q.p;
    if (Math.hypot(q.f[0], q.f[2]) > 0.03) angle = Math.atan2(q.f[0], q.f[2]);
  }
  function place() {
    const { route, d, u, yaw, air } = ride,
      q = at(route, d);
    const p = point(q, u);
    if (q.tag === "launch" && u > 3) p[1] += (u - 3) * 0.35;
    if (air) p[1] = air.y;
    const f = air ? unit([q.f[0], air.v / Math.max(speed, 1), q.f[2]]) : q.f;
    set(
      basis(
        p,
        add(
          f.map((v) => v * cos(yaw)),
          q.r,
          sin(yaw),
        ),
        add(
          q.r.map((v) => v * cos(yaw)),
          f,
          -sin(yaw),
        ),
      ),
    );
  }
  function mount(route, d, u = 0) {
    ride = {
      route,
      d,
      u,
      yaw: 0,
      checkpoint: d,
      side: 0,
      deck: false,
      air: null,
      fall: null,
      land: 0,
    };
    place();
  }
  function enter() {
    if (surfaceEntry()) return true;
    for (const park of [red]) {
      const [u, v] = park.local(x, z);
      if (
        Math.abs(u) > 5 ||
        v < 7.9 ||
        v > 12 ||
        speed <= 0 ||
        cos(angle - park.A) < 0.55
      )
        continue;
      mount(park.tracks[0], Math.max(0, v - 8), u);
      smoothSteer = driveSlip = 0;
      cameraMode = 0;
      eye = null;
      return true;
    }
    return false;
  }
  function drop() {
    const q = pose;
    ride.fall = { q, time: 0, velocity: q.f.map((v) => v * speed) };
    speed = 0;
  }
  function recover() {
    mount(ride.route, ride.checkpoint);
    speed = 0;
    cam = null;
    eye = null;
    toast("Возврат на контрольную точку");
  }
  // Index the horizontal footprint of each road strip, including stacked levels.
  const cells = new Map();
  const key = (i, j) => i * 65536 + j;
  for (const route of blue.tracks)
    for (let i = 1; i < route.nodes.length; i++) {
      const a = route.nodes[i - 1],
        b = route.nodes[i];
      for (
        let u = Math.floor((Math.min(a.p[0], b.p[0]) - 8) / 16);
        u <= Math.floor((Math.max(a.p[0], b.p[0]) + 8) / 16);
        u++
      )
        for (
          let v = Math.floor((Math.min(a.p[2], b.p[2]) - 8) / 16);
          v <= Math.floor((Math.max(a.p[2], b.p[2]) + 8) / 16);
          v++
        ) {
          const k = key(u, v);
          if (!cells.has(k)) cells.set(k, []);
          cells.get(k).push({ route, a, b });
        }
    }
  function surface(X, Z, ceiling, margin = 0) {
    let best = null;
    const [U, V] = blue.local(X, Z);
    if (Math.abs(U) <= 38 && V >= 155 && V <= 219 && ceiling >= 40)
      best = {
        deck: true,
        route: ascent,
        d: ascent.length,
        h: 40,
        u: U,
        v: V,
        n: [0, 1, 0],
      };
    for (const { a, b, route } of cells.get(
      key(Math.floor(X / 16), Math.floor(Z / 16)),
    ) || []) {
      // Signed distances to the transverse seams shared by adjacent mesh quads.
      const seam = (q) => (X - q.p[0]) * -q.r[2] + (Z - q.p[2]) * q.r[0];
      const l = seam(a),
        r = seam(b);
      if (l < -0.0001 || r > 0.0001 || l <= r) continue;
      const t = clamp(l / (l - r), 0, 1),
        p = mix(a.p, b.p, t),
        side = mix(a.r, b.r, t);
      const u =
        ((X - p[0]) * side[0] + (Z - p[2]) * side[2]) /
        (side[0] ** 2 + side[2] ** 2);
      if (Math.abs(u) > 6 + margin) continue;
      const ramp = b.tag === "launch" && u > 3;
      const h = p[1] + side[1] * u + (ramp ? (u - 3) * 0.35 : 0);
      if (h > ceiling || (best && best.h >= h)) continue;
      best = {
        route,
        d: a.d + t * (b.d - a.d),
        u,
        h,
        n: unit(mix(a.n, b.n, t)),
        side,
        tag: b.tag,
      };
    }
    return best;
  }
  function settle(q, X, Z) {
    const f = [sin(angle), 0, cos(angle)];
    f[1] = -dot(f, q.n) / q.n[1];
    ride = q;
    ride.land = 0;
    pose = basis([X, q.h, Z], f, cross(q.n, f));
    x = X;
    z = Z;
  }
  function surfaceEntry() {
    if (!speed) return false;
    const q = surface(x, z, 0.6);
    if (!q || Math.abs(q.u) > 5 || !speed) return false;
    const f = at(q.route, q.d).f;
    if (
      (q.route === descent ? -1 : 1) *
        speed *
        (sin(angle) * f[0] + cos(angle) * f[2]) <=
      0
    )
      return false;
    settle(q, x, z);
    return true;
  }
  function roadMove(dt, id, slip) {
    const steps = Math.max(1, Math.ceil((Math.abs(speed) * dt) / 0.35));
    for (let i = 0; i < steps; i++) {
      const a = angle + slip,
        dx = (sin(a) * speed * dt) / steps,
        dz = (cos(a) * speed * dt) / steps;
      let X = x + dx,
        Z = z + dz;
      const q = surface(X, Z, ride.h + 0.7, 0.6);
      if (!q || q.h < ride.h - 1.5) {
        if (ride.h < 0.65) {
          x = X;
          z = Z;
          clear();
          return;
        }
        speed *= -0.16;
        break;
      }
      const limit =
        id === "dozer" ? 3.5 : id === "tank" || id === "excavator" ? 4 : 4.7;
      const jump = q.tag === "launch" && q.u > 0;
      if (q.deck) {
        const opening =
          Math.abs(q.u) <= limit + 0.01 ||
          (q.v < 187 && Math.abs(q.u + 25) <= limit + 0.01);
        if (
          Math.abs(q.u) > 36.5 ||
          (!opening && (q.v < 156.3 || q.v > 217.7))
        ) {
          speed *= -0.16;
          break;
        }
      } else if (!jump && Math.abs(q.u) > limit) {
        const excess = q.u - clamp(q.u, -limit, limit);
        X -= q.side[0] * excess;
        Z -= q.side[2] * excess;
        q.h -= q.side[1] * excess;
        q.u -= excess;
        speed *= Math.max(0.25, 1 - Math.abs(excess) * 1.8);
      }
      for (const p of remotePlayers.values())
        if (
          p.active &&
          !p.stale &&
          p.ride &&
          Math.abs(p.height - q.h) < 1.7 &&
          Math.hypot(X - p.x, Z - p.z) < 3.8 &&
          Math.hypot(X - p.x, Z - p.z) < Math.hypot(x - p.x, z - p.z)
        ) {
          speed = 0;
          return;
        }
      dist += Math.hypot(X - x, Z - z);
      settle(q, X, Z);
      if (jump && q.u >= 5.8) {
        const frame = at(q.route, q.d);
        q.yaw = a - Math.atan2(frame.f[0], frame.f[2]);
        q.side = speed * sin(q.yaw);
        launch(frame, q);
        return;
      }
    }
  }
  // Leave the road frame behind at the lip. Rotate about the car centre,
  // then dissipate vertical energy on each contact with the ground.
  function launch(q, s) {
    const along = speed * cos(s.yaw),
      out = Math.max(4, s.side);
    const dir = unit([
      along * q.f[0] + out * q.r[0],
      0,
      along * q.f[2] + out * q.r[2],
    ]);
    speed = Math.hypot(along, out);
    const vy = out * 0.35 + along * q.f[1],
      h = pose.p[1];
    s.flight = {
      dir,
      vy,
      h,
      roll: 0,
      omega: (2 * pi * 9.81) / (vy + Math.sqrt(vy * vy + 19.62 * h)),
      bounces: 0,
    };
  }
  function flight(dt, t) {
    t.h += dt * (t.vy - 4.905 * dt);
    t.vy -= 9.81 * dt;
    t.roll += t.omega * dt;
    if (t.h <= 0) {
      t.h = 0;
      t.vy *= -0.27;
      speed *= 0.84;
      t.roll = t.omega = 0;
      t.bounces++;
    }
    const [dx, , dz] = t.dir;
    set(
      basis(
        [
          x + speed * dx * dt,
          t.h + 0.85 * (1 - cos(t.roll)),
          z + speed * dz * dt,
        ],
        t.dir,
        [dz * cos(t.roll), sin(t.roll), -dx * cos(t.roll)],
      ),
    );
    if (t.bounces && t.h === 0 && t.vy < 1) {
      speed = Math.min(
        speed,
        vehicleSpeedLimit(excavatorActive ? "excavator" : selectedCar),
      );
      driveSlip = smoothSteer = 0;
      clear();
    }
  }
  function move(dt, steer) {
    const s = ride,
      { route } = s;
    if (s.flight) return flight(dt, s.flight);
    if (s.fall) {
      const f = s.fall,
        t = (f.time += dt);
      const p = add(f.q.p, f.velocity, t);
      p[1] -= 4.905 * t * t;
      set({ ...f.q, p });
      if (p[1] < 1 || p[1] < f.q.p[1] - 10 || t > 2) recover();
      return;
    }
    const q = at(route, s.d),
      tag = q.tag,
      cap = 38;
    if (!s.air) {
      const drive = keys.brake
        ? speed > 0.3
          ? -23
          : -5
        : keys.gas
          ? 12
          : -speed * 0.36;
      speed = clamp(speed + (drive - 9.81 * q.f[1]) * dt, -7, cap);
      if (tag === "boost" && speed > 0 && !keys.brake)
        speed = Math.min(38, speed + dt * 24);
      if (tag === "ramp") speed = Math.min(32, speed);
      if (
        (tag === "loop" || tag === "roll") &&
        q.n[1] < 0 &&
        (speed * speed) / (tag === "loop" ? 24 : 18) < -9.81 * q.n[1]
      ) {
        drop();
        return;
      }
    }
    {
      const grip = s.air ? 0.3 : 1;
      s.side +=
        (-steer * speed * 0.36 - s.side) * (1 - Math.exp(-dt * 7 * grip));
      s.u += s.side * dt;
      s.yaw += (-steer * 0.25 - s.yaw) * (1 - Math.exp(-dt * 6));
    }
    const limit =
      selectedCar === "dozer"
        ? 3.5
        : excavatorActive || selectedCar === "tank"
          ? 4
          : 4.7;
    if (Math.abs(s.u) > limit && !(tag === "launch" && s.u > 0)) {
      if (s.air && Math.abs(s.u) > 5.8) {
        drop();
        return;
      }
      if (!s.air) {
        if (Math.abs(s.side) > 2) speed *= 0.84;
        s.u = clamp(s.u, -limit, limit);
        s.side *= -0.3;
      }
    }
    const last = s.d;
    s.d += speed * dt * cos(s.yaw);
    if (s.d < 0 || s.d >= route.length) {
      const end = at(route, clamp(s.d, 0, route.length));
      place();
      set({ ...pose, p: add(point(end, s.u), end.f, s.d < 0 ? -1 : 1) });
      speed = clamp(
        speed,
        -7,
        vehicleSpeedLimit(excavatorActive ? "excavator" : selectedCar),
      );
      clear();
      return;
    }
    const next = at(route, s.d);
    if (next.tag === "gap" && !s.air) {
      if (speed < 0) {
        drop();
        return;
      }
      s.air = { y: pose.p[1], v: speed * 0.245 };
    }
    if (s.air) {
      const air = s.air;
      air.y += dt * air.v - 4.905 * dt * dt;
      air.v -= 9.81 * dt;
      if (next.tag === "landing" && air.y <= 12 && air.v < 0) {
        if (air.y < 11.4 || Math.abs(s.u) > limit) {
          drop();
          return;
        }
        speed *= 0.94;
        s.land = 0.26;
        s.air = null;
      } else if (air.y < 11.2) {
        drop();
        return;
      }
    }
    if (
      !s.air &&
      s.d > last &&
      ["boost", "landing", ""].includes(next.tag) &&
      s.d - s.checkpoint > 28
    )
      s.checkpoint = s.d;
    place();
    // Only hit peers on the same deck, never the traffic below.
    for (const p of remotePlayers.values()) {
      if (
        !p.active ||
        p.stale ||
        !p.ride ||
        Math.abs(p.height - pose.p[1]) > 1.7
      )
        continue;
      const delta = [p.x - x, p.height - pose.p[1], p.z - z],
        ahead = dot(delta, pose.f);
      if (
        Math.abs(ahead) < 4.5 &&
        Math.abs(dot(delta, pose.r)) < 2.15 &&
        ahead * speed > 0
      ) {
        speed = 0;
        s.d = last;
        place();
        break;
      }
    }
  }
  function step(dt) {
    if (!real || (!ride && !enter())) return false;
    if (ride.route.park === blue && !ride.flight) return false;
    const steer = steeringInput();
    smoothSteer += (steer - smoothSteer) * (1 - Math.exp(-dt * 9));
    const n = Math.ceil(dt / 0.012);
    for (let i = 0; i < n && ride; i++) {
      move(dt / n, smoothSteer);
      dist += (Math.abs(speed) * dt) / n;
    }
    if (ride) {
      if (!trail.length) trail.push([x, z]);
      if (
        Math.hypot(
          x - trail[trail.length - 1][0],
          z - trail[trail.length - 1][1],
        ) > 5
      ) {
        trail.push([x, z]);
        if (trail.length > 1800) trail.shift();
      }
      ride.land = Math.max(0, ride.land - dt);
      $("street").textContent =
        ride.route.park.name +
        " · " +
        Math.round(pose.p[1]) +
        " м" +
        (ride.deck
          ? " · Дрифт"
          : ride.air || ride.flight
            ? " · Прыжок"
            : at(ride.route, ride.d).tag === "boost"
              ? " · Ускорение"
              : "");
    }
    $("speed").textContent = Math.round(Math.abs(speed) * 3.6);
    $("gear").textContent = speed < 0 ? "R" : "D";
    $("dist").textContent = (dist / 1000).toFixed(2);
    return true;
  }
  function matrix(q = pose) {
    return new Float32Array([...q.r, 0, ...q.n, 0, ...q.f, 0, ...q.p, 1]);
  }
  function camera(dt) {
    if (ride.route.park === blue) {
      const c = cameraPose();
      c.desired[1] += pose.p[1];
      c.target[1] += pose.p[1];
      return c;
    }
    const q = pose,
      k = 1 - Math.exp(-dt * 18);
    if (!cam || dot(cam.n, q.n) < -0.8) cam = q;
    else cam = basis(q.p, mix(cam.f, q.f, k), mix(cam.r, q.r, k));
    const back = cameraMode ? -0.55 : [8, 11, 6][driveView % 3];
    const desired = add(
      add(q.p, cam.f, -back),
      cam.n,
      (cameraMode ? 1.5 : 3.7) + ride.land,
    );
    const target = add(add(q.p, q.f, 5), cam.n, 1.1);
    return {
      portrait: canvas.height > canvas.width,
      desired,
      target,
      up: cam.n,
    };
  }
  function packet() {
    return pose
      ? [pose.p[1], ...pose.f, ...pose.r].map(
          (v) => Math.round(v * 1000) / 1000,
        )
      : null;
  }
  function valid(a) {
    return (
      Array.isArray(a) &&
      a.length === 7 &&
      a.every(Number.isFinite) &&
      a[0] >= -1 &&
      a[0] <= 65 &&
      a.slice(1).every((v) => Math.abs(v) <= 1.01) &&
      Math.hypot(...cross(a.slice(1, 4), a.slice(4))) > 0.95
    );
  }
  function smoothPeer(p, k) {
    if (!p.ride) {
      p.trackPose = null;
      return;
    }
    const v = p.ride;
    if (
      !p.trackPose ||
      dot(v.slice(4), p.trackPose.slice(4)) < -0.5 ||
      dot(v.slice(1, 4), p.trackPose.slice(1, 4)) < -0.5
    )
      p.trackPose = v;
    else p.trackPose = mix(p.trackPose, v, k);
  }
  function peer(p) {
    const a = p.trackPose || p.ride;
    return matrix(basis([p.x, p.height, p.z], a.slice(1, 4), a.slice(4)));
  }
  // Fade only the extreme course into twilight. Emissive edge strips retain their colour.
  let dusk = 0,
    skyStep = 0;
  function light(dt) {
    const target = ride?.route.park === red ? 1 : 0;
    dusk += (target - dusk) * (1 - Math.exp(-dt * 3));
    const step = Math.round(dusk * 24);
    if (step !== skyStep) {
      skyStep = step;
      const k = step / 24;
      const tone = (a, b) =>
        "rgb(" + mix(a, b, k).map(Math.round).join(",") + ")";
      canvas.style.background = step
        ? "linear-gradient(" +
          tone([117, 169, 208], [13, 18, 49]) +
          "," +
          tone([183, 214, 229], [66, 49, 94]) +
          " 48%," +
          tone([212, 223, 217], [190, 86, 76]) +
          " 68%)"
        : "";
    }
    return dusk;
  }
  function visible(e) {
    if (!real) return [];
    const out = [];
    for (const park of parks) {
      const [u, v] = park.local(e[0], e[2]);
      if (
        Math.hypot(
          u - clamp(u, -40, 150),
          v - clamp(v, 0, park === blue ? 220 : 430),
        ) > 610
      )
        continue;
      park.mesh ??= build(park);
      out.push(park.mesh);
    }
    for (const chunk of chunks) {
      const [X, , Z] = chunk.center;
      if (Math.hypot(X - e[0], Z - e[2]) < 610 + chunk.radius)
        out.push((chunk.mesh ??= build(blue, chunk)));
    }
    return out;
  }
  function contact(A) {
    for (const park of parks) {
      if (park === blue) {
        for (const chunk of chunks)
          if (
            !chunk.mesh &&
            Math.hypot(A.x - chunk.center[0], A.z - chunk.center[2]) <
              chunk.radius + 15
          )
            chunk.mesh = build(blue, chunk);
      }
      if (Math.hypot(A.x - park.x, A.z - park.z) <= 490)
        park.mesh ??= build(park);
      else if (park === red) continue;
      for (const p of park.columns)
        if (Math.abs(A.x - p.x) < 10 && Math.abs(A.z - p.z) < 10) {
          const h = circleContact(A, p);
          if (h) return h;
        }
    }
  }
  function pins(g, px, pz) {
    if (!real) return;
    g.save();
    for (const park of parks) {
      const X = px(park.x),
        Z = pz(park.z);
      g.strokeStyle = park.color;
      g.lineWidth = 2.3;
      for (const { nodes } of park.tracks) {
        g.beginPath();
        for (let i = 0; i < nodes.length; i += 3) {
          const [a, , b] = nodes[i].p;
          g.lineTo(px(a), pz(b));
        }
        g.stroke();
      }
      if (park === blue) {
        g.beginPath();
        for (const node of [ascent.nodes.at(-1), descent.nodes[0]])
          g.lineTo(px(node.p[0]), pz(node.p[2]));
        g.stroke();
      }
      g.beginPath();
      g.arc(X, Z, 5, 0, 2 * pi);
      g.fillStyle = park.color;
      g.fill();
      g.font = "bold 12px system-ui";
      g.textAlign = X > g.canvas.width / 2 ? "right" : "left";
      g.lineWidth = 4;
      g.strokeStyle = "#112130";
      g.strokeText(park.name, X, Z - 10);
      g.fillStyle = "white";
      g.fillText(park.name, X, Z - 10);
    }
    g.fillStyle = "#ffbc29";
    for (const { p } of jumps) {
      g.beginPath();
      g.arc(px(p[0]), pz(p[2]), 4, 0, 2 * pi);
      g.fill();
    }
    g.restore();
  }
  function signs(vp, e) {
    for (const park of [...parks, finish, shortcut]) {
      if (!park.sign) {
        const el = document.createElement("div");
        el.style.cssText =
          "position:fixed;pointer-events:none;z-index:3;background:#0e1823ed;color:white;border-radius:5px;font:bold 13px system-ui;padding:4px 8px;transform:translate(-50%,-50%);white-space:nowrap;border-bottom:3px solid " +
          park.color;
        el.textContent = "⚑ " + park.name + " ↑";
        park.sign = el;
        document.body.append(el);
      }
      const el = park.sign;
      el.hidden = true;
      if (
        ride ||
        !real ||
        !started ||
        garageModal ||
        Math.hypot(park.x - e[0], park.z - e[2]) > 100
      )
        continue;
      const P = park.p(0, 12, 6.6),
        proj = (i) =>
          vp[i + 12] + P.reduce((s, v, j) => s + v * vp[4 * j + i], 0),
        w = proj(3);
      if (w < 3) continue;
      el.style.left = 50 + (50 * proj(0)) / w + "%";
      el.style.top = 50 - (50 * proj(1)) / w + "%";
      el.hidden = false;
    }
  }
  return {
    surface,
    settle,
    roadMove,
    direct,
    routes,
    finish,
    jumps,
    parks,
    step,
    clear,
    camera,
    matrix,
    peer,
    smoothPeer,
    packet,
    valid,
    visible,
    light,
    contact,
    pins,
    signs,
    get active() {
      return ride;
    },
    get pose() {
      return pose;
    },
  };
})();
