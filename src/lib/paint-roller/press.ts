import { noiseSource } from "./textures";

const { PI, cos, sin, floor, min, max, hypot } = Math;
type Vertex = { x: number; y: number; z: number; nx: number; ny: number; nz: number; material: Material };
type Material = [
  r: number,
  g: number,
  b: number,
  power: number,
  gloss: number,
  finish?: "maple" | "walnut" | "brass",
];
type Triangle = [number, number, number];

// The press is a small solid model. The walnut profile, brass ferrule,
// laminated block and rubber foot all turn about the same contact point.
function createMesh() {
  const vertices: Vertex[] = [],
    triangles: Triangle[] = [];
  const add = (material: Material, x: number, y: number, z: number, nx: number, ny: number, nz: number) =>
    vertices.push({ x, y, z, nx, ny, nz, material }) - 1;
  function join(a: number[], b: number[]) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      triangles.push([a[i], b[j], b[i]], [a[i], a[j], b[j]]);
    }
  }
  const rubber: Material = [38, 33, 32, 25, 28],
    vermilion: Material = [220, 69, 32, 24, 42];
  const brass: Material = [201, 139, 65, 83, 148, "brass"],
    groove: Material = [72, 36, 20, 40, 38];
  const maple: Material = [210, 143, 84, 32, 49, "maple"],
    walnut: Material = [145, 64, 34, 36, 126, "walnut"];
  function slab(w: number, h: number, z0: number, z1: number, b: number, material: Material) {
    function rim(z: number, inset: number, vertical: number) {
      const out = [];
      for (let i = 0; i < 4; i++) {
        const x = (i === 0 || i === 3 ? 1 : -1) * (w - 7);
        const y = (i < 2 ? 1 : -1) * (h - 7);
        const nz = sin(vertical),
          nr = cos(vertical);
        for (let j = 0; j <= 8; j++) {
          const a = ((i + j / 8) * PI) / 2;
          out.push(
            add(material, x + (7 - inset) * cos(a), y + (7 - inset) * sin(a), z, nr * cos(a), nr * sin(a), nz),
          );
        }
      }
      return out;
    }
    const low = rim(z0, b, -1.3),
      side = rim(z0 + b, 0, 0),
      top = rim(z1 - b, 0, 0);
    const bevel = rim(z1 - b * 0.24, b * 0.26, 0.8),
      face = rim(z1, b, PI / 2);
    join(low, side);
    join(side, top);
    join(top, bevel);
    join(bevel, face);
    const center = add(material, 0, 0, z1, 0, 0, 1);
    face.forEach((v, i) => triangles.push([center, v, face[(i + 1) % face.length]]));
  }
  function turned(profile: [number, number][], material: Material) {
    let prior: number[] | undefined;
    for (let i = 0; i < profile.length; i++) {
      const [z, r] = profile[i],
        before = profile[max(0, i - 1)],
        after = profile[min(profile.length - 1, i + 1)];
      const dz = after[0] - before[0],
        dr = after[1] - before[1],
        norm = hypot(dz, dr);
      const ring = [];
      for (let j = 0; j < 64; j++) {
        const a = (2 * PI * j) / 64;
        ring.push(add(material, r * cos(a), r * sin(a), z, (dz * cos(a)) / norm, (dz * sin(a)) / norm, -dr / norm));
      }
      if (prior) join(prior, ring);
      prior = ring;
    }
  }
  slab(176, 33, 0.1, 5, 1.4, rubber);
  slab(179, 35, 5, 11, 1.1, vermilion);
  slab(181, 36, 11, 15, 1.3, rubber);
  slab(185, 39, 15, 39, 3.4, maple);
  slab(185.2, 39.2, 19, 20.6, 0.35, groove);
  slab(185.3, 39.3, 21.3, 22.5, 0.32, brass);
  turned(
    [
      [39, 34],
      [39.6, 35],
      [41, 35],
      [42, 34],
      [42.2, 26],
    ],
    groove,
  );
  turned(
    [
      [41.5, 33],
      [43, 34],
      [45, 33],
      [46, 29],
      [48, 28],
      [51, 27],
      [52, 24],
    ],
    brass,
  );
  turned(
    [
      [51, 25],
      [52, 28],
      [55, 29],
      [57, 28],
      [60, 25],
      [63, 23],
      [68, 21],
      [74, 19],
      [84, 18],
      [91, 18.4],
      [100, 20],
      [107, 23],
      [113, 27],
      [121, 34],
      [129, 41],
      [136, 45],
      [142, 47.5],
      [150, 48],
      [158, 47],
      [165, 44],
      [172, 39],
      [178, 32],
      [183, 24],
      [186, 15],
      [187.2, 8],
      [187.6, 0],
    ],
    walnut,
  );
  turned(
    [
      [60, 25.5],
      [61, 26],
      [62.8, 24.4],
      [63.6, 23.8],
    ],
    brass,
  );
  turned(
    [
      [111, 26],
      [112, 27.5],
      [114, 28.3],
      [115, 28.5],
    ],
    brass,
  );
  return { vertices, triangles };
}

function woodGrain() {
  const random = noiseSource(4558),
    grain = new Float32Array(512 * 512);
  for (let u = 0; u < 512; u++) {
    const wave = sin(0.041 * u) + sin(0.013 * u) * 3;
    for (let v = 0; v < 512; v++) {
      // Only this band is sampled by the block and turned handle.
      const noise = random() - 0.5;
      if (v < 80 || v > 370) continue;
      const f = v + wave + 4 * sin(0.09 * v + 0.015 * u) + 0.6 * sin(0.17 * v + 0.043 * u);
      const grainLine = max(0, cos(f * 0.74)) ** 2;
      const grainPeak = grainLine * grainLine * grainLine;
      grain[v * 512 + u] =
        0.034 * sin(f * 1.24) +
        0.065 * sin(f * 0.325) +
        0.052 * sin(f * 0.156) +
        0.16 * noise -
        0.12 * grainPeak * grainPeak * grainLine;
    }
  }
  return grain;
}

// Keep immutable geometry and grain between visits. Allocate the depth and
// color buffers only while painting, independent of the full viewport size.
let mesh: ReturnType<typeof createMesh> | undefined;
let wood: Float32Array | undefined;

export function createPress(ctx: CanvasRenderingContext2D, scale: number) {
  const { vertices, triangles } = (mesh ??= createMesh());
  const grain = (wood ??= woodGrain());
  const density = min(1.65, max(1.25, scale));
  const model = document.createElement("canvas");
  model.width = Math.ceil(490 * density);
  model.height = Math.ceil(360 * density);
  const paint = model.getContext("2d")!;
  const data = paint.createImageData(model.width, model.height);
  const depth = new Float32Array(model.width * model.height);
  const projected = vertices.map((v) => ({
    x: 0,
    y: 0,
    z: 0,
    light: 0,
    specular: 0,
    power: v.material[3],
    gloss: v.material[4],
    u: 255 + v.x * 1.25,
    v: v.z > 44 ? v.z * 1.72 + 0.33 * v.y + 24 : 210 + v.y * 1.9 + v.z * 1.84,
  }));

  return function render(pitch: number, yaw: number, compression: number) {
    const cp = cos(pitch),
      sp = sin(pitch),
      cy = cos(yaw),
      sy = sin(yaw);
    const pixels = data.data,
      row = model.width;
    pixels.fill(0);
    depth.fill(-500);
    for (let i = 0; i < vertices.length; i++) {
      const v = vertices[i],
        p = projected[i];
      const z = v.z * (1 - 0.025 * compression) - min(1, v.z / 12) * 3.5 * compression;
      const z0 = v.y * sp + z * cp;
      p.z = z0 * cy - v.x * sy;
      const mag = 1160 / (1160 - p.z);
      p.x = (245 + (v.x * cy + z0 * sy) * mag) * density;
      p.y = (252 + (v.y * cp - z * sp) * mag) * density;
      const n = v.ny * sp + v.nz * cp;
      const nx = v.nx * cy + n * sy,
        ny = v.ny * cp - v.nz * sp,
        nz = n * cy - v.nx * sy;
      const key = max(0, -0.453 * nx - 0.61 * ny + 0.651 * nz);
      p.light = 0.425 + 0.844 * key + 0.22 * max(0, 0.8 * nx + 0.16 * ny + 0.32 * nz);
      const shine = max(0, -0.249 * nx - 0.334 * ny + 0.909 * nz);
      const rim =
        max(0, nx * 0.81 + ny * 0.16 + nz * 0.565) ** 22 + 0.34 * max(0, -nx * 0.84 + ny * 0.24 + nz * 0.49) ** 28;
      p.specular = p.gloss * (shine ** p.power + 0.45 * rim);
    }
    // Interpolate depth and lighting together. The knob can pass in front
    // of the block without ever flattening into a sprite.
    for (let k = triangles.length - 1; k >= 0; k--) {
      const [ia, ib, ic] = triangles[k];
      const a = projected[ia],
        b = projected[ib],
        c = projected[ic];
      const x1 = b.x - a.x,
        x2 = c.x - a.x,
        y1 = b.y - a.y,
        y2 = c.y - a.y;
      const det = x1 * y2 - x2 * y1;
      // Omit back faces and triangles too small to cover a pixel.
      if (det < 0.002) continue;
      const left = max(0, Math.ceil(min(a.x, b.x, c.x))),
        right = min(row - 1, floor(max(a.x, b.x, c.x)));
      const top = max(0, Math.ceil(min(a.y, b.y, c.y))),
        bottom = min(model.height - 1, floor(max(a.y, b.y, c.y)));
      const db = y2 / det,
        dc = -y1 / det;
      const [red, green, blue, , , kind] = vertices[ia].material;
      // Limit each scanline to the triangle. The long, thin faces of the
      // bevels would otherwise shade most of the bounding box many times.
      let low = a,
        mid = b,
        high = c;
      if (low.y > mid.y) [low, mid] = [mid, low];
      if (mid.y > high.y) [mid, high] = [high, mid];
      if (low.y > mid.y) [low, mid] = [mid, low];
      const across = (high.x - low.x) / (high.y - low.y);
      const first = (mid.x - low.x) / (mid.y - low.y);
      const second = (high.x - mid.x) / (high.y - mid.y);
      for (let y = top; y <= bottom; y++) {
        const xLong = low.x + (y - low.y) * across;
        const xShort = y < mid.y || mid.y === high.y ? low.x + (y - low.y) * first : high.x + (y - high.y) * second;
        const start = max(left, floor(min(xLong, xShort))),
          end = min(right, Math.ceil(max(xLong, xShort)));
        let wb = db * (start - a.x) - (x2 * (y - a.y)) / det;
        let wc = dc * (start - a.x) + (x1 * (y - a.y)) / det;
        for (let x = start; x <= end; x++, wb += db, wc += dc) {
          const wa = 1 - wb - wc;
          if (wa < -0.0001 || wb < -0.0001 || wc < -0.0001) continue;
          const j = y * row + x,
            z = wa * a.z + wb * b.z + wc * c.z;
          if (z <= depth[j]) continue;
          depth[j] = z;
          let l = wa * a.light + wb * b.light + wc * c.light;
          const g = wa * a.specular + wb * b.specular + wc * c.specular;
          if (kind === "maple" || kind === "walnut") {
            const u = wa * a.u + wb * b.u + wc * c.u,
              v = wa * a.v + wb * b.v + wc * c.v;
            l *= 1 + grain[(floor(u) & 511) + ((floor(v) & 511) << 9)];
            if (kind === "maple") l *= 1 - 0.49 * max(0, 1 - ((u - 259) ** 2 / 4800 + (v - 290) ** 2 / 5700));
          } else if (kind === "brass") {
            l *= 0.96 + 0.28 * sin(z * 0.44) + 0.11 * sin(z * 1.1);
          }
          pixels[j * 4] = red * l + g;
          pixels[j * 4 + 1] = green * l + 0.88 * g;
          pixels[j * 4 + 2] = blue * l + 0.69 * g;
          pixels[j * 4 + 3] = 255;
        }
      }
    }
    paint.putImageData(data, 0, 0);
    ctx.drawImage(model, -245, -252, 490, 360);
  };
}
