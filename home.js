import * as T from "./vendor/three.module.min.js";
import { OrbitControls } from "./vendor/OrbitControls.js";
const $ = (id) => document.getElementById(id),
  canvas = $("view"),
  say = (t) => ($("status").textContent = t);
const defaults = {
  l: 8,
  w: 5,
  h: 2.8,
  base: 0.35,
  color: "#e7d8c2",
  floor: "#bd9873",
  tile: "#485b63",
  roof: "none",
  material: "plaster",
  items: [],
  walls: [],
};
const sizes = {
  bed: [2, 1.5],
  sofa: [2, 0.85],
  table: [1.2, 0.8],
  cabinet: [1.2, 0.6],
  bath: [1.7, 0.75],
  sink: [0.65, 0.5],
  wc: [0.45, 0.7],
};
const widths = { door: 0.9, window: 1.2 };
const past = [],
  future = [],
  key = "home-project-v1",
  prefix = "home-plan:";
let p = structuredClone(defaults),
  plan = false,
  tool = "",
  first = null;
function validate(raw) {
  const q = { ...defaults, ...raw };
  for (const k of ["l", "w", "h", "base"])
    if (!Number.isFinite(q[k]) || q[k] < +$(k).min || q[k] > +$(k).max)
      throw Error("Проверьте размеры");
  for (const k of ["color", "floor", "tile"])
    if (!/^#[a-f0-9]{6}$/i.test(q[k])) throw Error("Проверьте цвета");
  if (
    !["none", "flat", "gable"].includes(q.roof) ||
    !["plaster", "wood", "brick"].includes(q.material) ||
    !Array.isArray(q.items) ||
    !Array.isArray(q.walls) ||
    q.items.length > 500 ||
    q.walls.length > 500
  )
    throw Error("Неверный проект");
  const inside = (x, y) =>
    Number.isFinite(x) &&
    Number.isFinite(y) &&
    x >= 0 &&
    y >= 0 &&
    x <= q.l &&
    y <= q.w;
  for (const a of q.walls)
    if (
      !Array.isArray(a) ||
      a.length !== 4 ||
      !inside(...a) ||
      !inside(...a.slice(2))
    )
      throw Error("Перегородка за пределами дома");
  for (const o of q.items) {
    if (Object.hasOwn(widths, o.kind)) {
      if (
        ![0, 1, 2, 3].includes(o.side) ||
        !Number.isFinite(o.at) ||
        o.at < widths[o.kind] / 2 ||
        o.at + widths[o.kind] / 2 > (o.side % 2 ? q.w : q.l) + 1e-6
      )
        throw Error("Проём за пределами стены");
    } else if (
      !Object.hasOwn(sizes, o.kind) ||
      !inside(o.x, o.y) ||
      ![0, 1, 2, 3].includes(o.r ?? 0)
    )
      throw Error("Проверьте расположение мебели");
  }
  for (const o of q.items)
    if (Object.hasOwn(sizes, o.kind) && o.r === undefined) {
      o.x = Math.min(q.l - sizes[o.kind][0] / 2, o.x + sizes[o.kind][0] / 2);
      o.y = Math.min(q.w - sizes[o.kind][1] / 2, o.y + sizes[o.kind][1] / 2);
      o.r = 0;
    }
  for (const o of q.items)
    if (Object.hasOwn(sizes, o.kind)) {
      const d = sizes[o.kind],
        a = d[o.r % 2] / 2,
        b = d[1 - (o.r % 2)] / 2;
      if (o.x < a || o.y < b || o.x + a > q.l + 1e-6 || o.y + b > q.w + 1e-6)
        throw Error("Мебель выходит за пределы дома");
    }
  for (let side = 0; side < 4; side++) {
    let end = 0;
    for (const o of q.items
      .filter((o) => Object.hasOwn(widths, o.kind) && o.side === side)
      .sort((a, b) => a.at - b.at)) {
      if (o.at - widths[o.kind] / 2 < end - 1e-6)
        throw Error("Проёмы пересекаются");
      end = o.at + widths[o.kind] / 2;
    }
  }
  return q;
}
const renderer = new T.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(1.6, devicePixelRatio));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(42, 1, 0.05, 300),
  top = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 150);
scene.background = new T.Color("#dfe7df");
const controls = new OrbitControls(camera, canvas);
controls.maxPolarAngle = Math.PI * 0.49;
controls.enablePan = false;
const sun = new T.DirectionalLight(0xffedd5, 2.25);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.normalBias = 0.018;
scene.add(sun, sun.target, new T.HemisphereLight(0xf5faff, 0xd4c0ac, 1.8));
const model = new T.Group(),
  cube = new T.BoxGeometry(),
  mats = new Map();
scene.add(model);
function paint() {
  renderer.render(scene, plan ? top : camera);
}
controls.addEventListener("change", paint);
function resize() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    a = w / h;
  renderer.setSize(w, h, false);
  camera.aspect = a;
  camera.updateProjectionMatrix();
  const half = Math.max(p.w / 2 + 0.5, (p.l / 2 + 0.5) / a);
  Object.assign(top, {
    left: -half * a,
    right: half * a,
    top: half,
    bottom: -half,
  });
  top.position.set(p.l / 2, 80, p.w / 2);
  top.up.set(0, 0, -1);
  top.lookAt(p.l / 2, 0, p.w / 2);
  top.updateProjectionMatrix();
  const radius = Math.hypot(p.l, p.w, p.h + 2) / 2;
  controls.target.set(p.l / 2, p.h * 0.45, p.w / 2);
  camera.position
    .copy(controls.target)
    .addScaledVector(
      new T.Vector3(0.65, 0.8, 1).normalize(),
      (radius * 2.85) / Math.min(1, a),
    );
  camera.far = Math.max(300, (radius * 10) / a);
  camera.updateProjectionMatrix();
  controls.maxDistance = camera.far * 0.75;
  controls.minDistance = 1;
  controls.update();
  paint();
}
function finish(color, pattern = "") {
  const k = color + pattern;
  if (mats.has(k)) return mats.get(k);
  const mat = new T.MeshStandardMaterial({ color, roughness: 0.78 });
  if (!plan && color === "#65b6d6" && !pattern) {
    mat.transparent = true;
    mat.opacity = 0.43;
    mat.roughness = 0.12;
  }
  if (pattern && pattern !== "plaster") {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = "white";
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? "#ffffff" : "#eeeeee";
      g.fillRect(0, i * 32, 256, 32);
      g.fillStyle = "#aaaaaa";
      g.fillRect(0, i * 32, 256, 2);
      if (pattern === "brick")
        for (let x = (i % 2) * 32; x < 256; x += 64)
          g.fillRect(x, i * 32, 2, 32);
    }
    mat.map = new T.CanvasTexture(c);
    mat.map.wrapS = mat.map.wrapT = T.RepeatWrapping;
    mat.map.repeat.set(3, 2);
  }
  mats.set(k, mat);
  return mat;
}
function box(parent, x, y, z, w, h, d, col, rotation = 0, pattern = "") {
  const mesh = new T.Mesh(cube, finish(col, pattern));
  mesh.position.set(x, y + h / 2, z);
  mesh.scale.set(w, h, d);
  mesh.rotation.y = rotation;
  mesh.castShadow = mesh.receiveShadow = !plan;
  parent.add(mesh);
  return mesh;
}
function edge(side) {
  const group = new T.Group(),
    len = side % 2 ? p.w : p.l;
  group.position.set(side === 1 ? p.l : 0, 0, side === 2 ? p.w : 0);
  if (side % 2) group.rotation.y = -Math.PI / 2;
  model.add(group);
  function wall(a, b, y = 0, h = p.h) {
    if (b > a && h > 0)
      box(
        group,
        (a + b) / 2,
        y,
        0,
        b - a,
        h,
        0.16,
        plan ? "#374d48" : p.color,
        0,
        p.material,
      );
  }
  let end = 0;
  for (const o of p.items
    .filter((o) => o.side === side && Object.hasOwn(widths, o.kind))
    .sort((a, b) => a.at - b.at)) {
    const w = widths[o.kind],
      a = o.at - w / 2,
      b = o.at + w / 2,
      door = o.kind === "door",
      low = door ? 0 : 0.8,
      high = Math.min(p.h - 0.1, 2.1);
    wall(end, a);
    wall(a, b, 0, low);
    wall(a, b, high, p.h - high);
    box(
      group,
      o.at,
      low,
      0,
      w,
      plan ? p.h + 0.05 : high - low,
      0.09,
      door ? "#98613f" : "#65b6d6",
    );
    if (!plan)
      for (const x of [a, b, ...(door ? [] : [o.at])])
        box(group, x, low, 0, 0.048, high - low, 0.18, "#faf4e9");
    end = b;
  }
  wall(end, len);
}
function furniture(o) {
  const group = new T.Group(),
    [w, d] = sizes[o.kind],
    white = "#fffaf1",
    wood = "#956440";
  group.position.set(o.x, 0, o.y);
  group.rotation.y = ((o.r || 0) * Math.PI) / 2;
  model.add(group);
  const part = (x, y, z, a, h, b, c = white) => box(group, x, y, z, a, h, b, c);
  switch (o.kind) {
    case "bed":
      part(0, 0, 0, w, 0.3, d, wood);
      part(0, 0.3, 0, w, 0.18, d);
      part(0.27, 0.48, 0, 1.42, 0.09, d, "#91aaa1");
      for (const z of [-0.35, 0.35]) part(-0.7, 0.48, z, 0.4, 0.11, 0.58);
      break;
    case "table":
      part(0, 0.7, 0, w, 0.07, d, wood);
      for (const x of [-0.5, 0.5])
        for (const z of [-0.3, 0.3]) part(x, 0, z, 0.06, 0.7, 0.06, "#454e4b");
      break;
    case "sofa":
      part(0, 0, 0, w, 0.46, d, "#698b82");
      part(0, 0.46, -0.32, w, 0.44, 0.2, "#50766b");
      for (const x of [-0.91, 0.91]) part(x, 0.46, 0, 0.18, 0.2, d, "#50766b");
      break;
    case "cabinet":
      part(0, 0, 0, w, 2, d, wood);
      for (const x of [-0.08, 0.08])
        part(x, 0.85, 0.31, 0.03, 0.24, 0.05, "#e1c385");
      break;
    case "wc":
      part(0, 0, 0, w, 0.42, d);
      part(0, 0.42, -0.25, w, 0.4, 0.18);
      part(0, 0.42, 0.08, 0.28, 0.01, 0.34, "#a5c5ce");
      break;
    default: {
      const h = o.kind === "bath" ? 0.55 : 0.85;
      part(0, 0, 0, w, h, d);
      part(0, h, 0, w - 0.14, 0.01, d - 0.14, "#b2d8dc");
      part(0, h, -d / 2 + 0.03, 0.045, 0.18, 0.06, "#606f79");
      part(0, h + 0.16, -d / 2 + 0.1, 0.045, 0.03, 0.18, "#606f79");
    }
  }
}
function draw(reset = false) {
  for (const obj of model.children) obj.dispose?.();
  model.clear();
  for (const mat of mats.values()) {
    mat.map?.dispose();
    mat.dispose();
  }
  mats.clear();
  const { l, w, h, base } = p,
    R = Math.max(l, w, h) + 2;
  sun.position.set(l / 2 + R, 2 * R, w / 2 + R * 0.6);
  sun.target.position.set(l / 2, 0, w / 2);
  Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R });
  sun.shadow.camera.updateProjectionMatrix();
  if (!plan)
    box(model, l / 2, -base - 0.18, w / 2, l + 8, 0.1, w + 8, "#97b48b");
  if (base)
    box(model, l / 2, -base - 0.06, w / 2, l + 0.22, base, w + 0.22, "#858382");
  box(model, l / 2, -0.06, w / 2, l, 0.06, w, p.floor, 0, "wood");
  for (let i = 0; i < 4; i++) edge(i);
  for (const [x, y, a, b] of p.walls)
    box(
      model,
      (x + a) / 2,
      0,
      (y + b) / 2,
      Math.hypot(a - x, b - y),
      h,
      0.12,
      plan ? "#374d48" : p.color,
      -Math.atan2(b - y, a - x),
      p.material,
    );
  for (const o of p.items) if (Object.hasOwn(sizes, o.kind)) furniture(o);
  if (!plan && p.roof === "flat")
    box(model, l / 2, h, w / 2, l + 0.55, 0.18, w + 0.55, p.tile);
  if (!plan && p.roof === "gable") {
    const rise = Math.min(2, w / 3);
    for (const s of [-1, 1]) {
      const m = box(
        model,
        l / 2,
        h + rise / 2,
        w / 2 + (s * w) / 4,
        l + 0.55,
        0.13,
        Math.hypot(w / 2, rise) + 0.32,
        p.tile,
      );
      m.rotation.x = s * Math.atan2(rise, w / 2);
    }
    for (const x of [0, l])
      for (let i = 0; i < 32; i++)
        box(
          model,
          x,
          h + (i * rise) / 32,
          w / 2,
          0.16,
          rise / 32,
          w * (1 - i / 32),
          p.color,
        );
  }
  if (first)
    box(model, first[0], h + 0.1, first[1], 0.25, 0.1, 0.25, "#eb593d");
  // Group by material so repeated furniture and roof parts share draw calls.
  model.updateMatrixWorld(true);
  const batches = new Map();
  model.traverse((o) => {
    if (!o.isMesh) return;
    if (!batches.has(o.material)) batches.set(o.material, []);
    batches.get(o.material).push(o.matrixWorld);
  });
  model.clear();
  for (const [mat, matrices] of batches) {
    const group = new T.InstancedMesh(cube, mat, matrices.length);
    matrices.forEach((m, i) => group.setMatrixAt(i, m));
    group.receiveShadow = group.castShadow = !plan;
    model.add(group);
  }
  controls.enabled = !plan;
  renderer.shadowMap.enabled = !plan;
  $("mode").textContent = plan ? "Вид 3D" : "План 2D";
  $("undo").disabled = !past.length;
  $("redo").disabled = !future.length;
  for (const k of Object.keys(defaults)) if ($(k)) $(k).value = p[k];
  if (reset) resize();
  else paint();
}
function change(q) {
  try {
    q = validate(q);
  } catch (e) {
    say(e.message);
    draw();
    return false;
  }
  past.push(p);
  if (past.length > 60) past.shift();
  future.length = 0;
  const reset = p.l !== q.l || p.w !== q.w || p.h !== q.h;
  p = q;
  first = null;
  tool = "";
  draw(reset);
  say("Изменения внесены · " + p.l + " × " + p.w + " м");
  return true;
}
for (const k of Object.keys(defaults))
  if ($(k))
    $(k).onchange = (e) =>
      change({
        ...p,
        [k]:
          e.target.type === "number" ? e.target.valueAsNumber : e.target.value,
      });
for (const [id, a, b] of [
  ["undo", past, future],
  ["redo", future, past],
])
  $(id).onclick = () => {
    if (a.length) {
      b.push(p);
      p = a.pop();
      first = null;
      tool = "";
      draw(true);
      say($(id).textContent);
    }
  };
$("mode").onclick = () => {
  plan = !plan;
  tool = "";
  first = null;
  draw();
  say(plan ? "Выберите инструмент под планом" : "Вращайте и приближайте дом");
};
for (const id of ["wall", "place", "remove"])
  $(id).onclick = () => {
    plan = true;
    first = null;
    tool = id;
    draw();
    say(
      id === "wall"
        ? "Укажите две точки перегородки"
        : id === "remove"
          ? "Коснитесь объекта или перегородки"
          : Object.hasOwn(widths, $("kind").value)
            ? "Коснитесь наружной стены"
            : "Укажите центр предмета",
    );
  };
canvas.onclick = (e) => {
  if (!plan || !tool) return;
  const r = canvas.getBoundingClientRect(),
    v = new T.Vector3(
      ((e.clientX - r.left) * 2) / r.width - 1,
      1 - ((e.clientY - r.top) * 2) / r.height,
      0,
    ).unproject(top);
  usePoint(v.x, v.z);
};
$("point").onclick = () => {
  const x = $("posX").valueAsNumber,
    y = $("posY").valueAsNumber;
  if (!tool || !plan) return say("Сначала выберите инструмент на плане");
  if (!(x >= 0 && y >= 0 && x <= p.l && y <= p.w))
    return say("Проверьте координаты");
  usePoint(x, y);
};
function usePoint(px, py) {
  const bound = (x, max, m = 0) =>
    Math.max(m, Math.min(max - m, Math.round(x * 100) / 100));
  const x = bound(px, p.l),
    y = bound(py, p.w),
    q = structuredClone(p),
    kind = $("kind").value;
  if (tool === "wall") {
    if (!first) {
      first = [x, y];
      draw();
      say("Начало " + x + " × " + y + " м. Укажите конец");
      return;
    }
    if (Math.hypot(x - first[0], y - first[1]) < 0.1) return;
    q.walls.push([...first, x, y]);
  } else if (tool === "remove") {
    let best = 0.55,
      target,
      index;
    function test(arr, i, d) {
      if (d <= best) {
        best = d;
        target = arr;
        index = i;
      }
    }
    q.walls.forEach(([a, b, c, d], i) => {
      const u = c - a,
        v = d - b,
        t = Math.max(
          0,
          Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1)),
        );
      test(q.walls, i, Math.hypot(x - a - u * t, y - b - v * t));
    });
    q.items.forEach((o, i) =>
      test(
        q.items,
        i,
        Object.hasOwn(widths, o.kind)
          ? Math.hypot(
              [y, p.l - x, p.w - y, x][o.side],
              (o.side % 2 ? y : x) - o.at,
            )
          : Math.hypot(x - o.x, y - o.y),
      ),
    );
    if (!target) {
      say("Нажмите ближе к центру объекта");
      return;
    }
    target.splice(index, 1);
  } else if (Object.hasOwn(widths, kind)) {
    const ds = [y, p.l - x, p.w - y, x],
      side = ds.indexOf(Math.min(...ds)),
      at = bound(side % 2 ? y : x, side % 2 ? p.w : p.l, widths[kind] / 2);
    if (
      q.items.some(
        (o) =>
          o.side === side &&
          Math.abs(o.at - at) < (widths[kind] + widths[o.kind]) / 2,
      )
    ) {
      say("Здесь уже есть проём");
      return;
    }
    q.items.push({ kind, side, at });
  } else {
    const r = $("rotation").selectedIndex,
      d = sizes[kind];
    q.items.push({
      kind,
      x: bound(x, p.l, d[r % 2] / 2),
      y: bound(y, p.w, d[1 - (r % 2)] / 2),
      r,
    });
  }
  change(q);
}
function list() {
  $("saved").replaceChildren();
  for (const k of Object.keys(localStorage))
    if (k.startsWith(prefix))
      $("saved").add(new Option(k.slice(prefix.length), k));
}
$("save").onclick = () => {
  try {
    const k = prefix + ($("name").value.trim() || "Мой дом"),
      data = JSON.stringify(p);
    localStorage.setItem(k, data);
    localStorage.setItem(key, data);
    list();
    $("saved").value = k;
    say("Сохранено на этом устройстве");
  } catch {
    say("Не удалось сохранить. Скачайте JSON");
  }
};
function openProject(data) {
  if (!data || data.length > 500000) throw Error();
  const q = JSON.parse(data);
  if (!q || !q.l || !q.w || !q.h || !q.walls) throw Error();
  if (change(q)) {
    draw(true);
    say("Проект открыт");
  }
}
$("open").onclick = () => {
  try {
    openProject(localStorage.getItem($("saved").value));
    $("name").value = $("saved").value.slice(prefix.length);
  } catch {
    say("Выберите сохранённый проект");
  }
};
$("export").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(p)], { type: "application/json" }),
  );
  a.download = "home-project.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
};
$("file").onchange = async (e) => {
  try {
    const file = e.target.files[0];
    if (file.size > 500000) throw Error();
    openProject(await file.text());
  } catch {
    say("Не удалось открыть файл проекта");
  } finally {
    e.target.value = "";
  }
};
try {
  list();
  const old = JSON.parse(localStorage.getItem(key));
  if (old) {
    p = validate(old);
  }
} catch {
  say("Проверьте сохранённый проект");
}
addEventListener("resize", resize);
draw(true);
