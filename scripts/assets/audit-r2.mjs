import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { PNG } from "pngjs";
const dir = "public/assets/models/";
const { models, totalBytes } = JSON.parse(
  readFileSync("public/assets/manifest.json", "utf8"),
);
assert.equal(models.length, 27);
assert.deepEqual(
  readdirSync(dir)
    .filter((f) => f.endsWith(".glb"))
    .sort(),
  models.map((m) => m.file).sort(),
);
assert.equal(
  totalBytes,
  models.reduce((s, m) => s + m.bytes, 0),
);
assert(totalBytes <= 9.5 * 1024 ** 2);
const result = {
  files: models.length,
  totalBytes,
  nodes: 0,
  materials: 0,
  textures512: 0,
  zeroScale: 0,
  invalidMaterials: 0,
};
for (const m of models) {
  const bytes = readFileSync(dir + m.file);
  assert.equal(bytes.length, m.bytes);
  assert.equal(createHash("sha256").update(bytes).digest("hex"), m.sha256);
  assert.equal(bytes.toString("ascii", 0, 4), "glTF");
  const end = 20 + bytes.readUInt32LE(12),
    g = JSON.parse(bytes.toString("utf8", 20, end)),
    bin = bytes.subarray(end + 8);
  const node = (name) => {
    const n = g.nodes.find((n) => n.name === name);
    assert(n, m.id + " missing " + name);
    return n;
  };
  for (const n of g.nodes) {
    result.nodes++;
    assert(
      !n.matrix &&
        (n.scale ?? [1, 1, 1]).every(
          (v) => Number.isFinite(v) && Math.abs(v) > 1e-7,
        ),
      m.id + "/" + n.name,
    );
  }
  assert(g.images.length);
  for (const image of g.images) {
    const v = g.bufferViews[image.bufferView],
      off = v.byteOffset ?? 0;
    const { width, height } = PNG.sync.read(
      bin.subarray(off, off + v.byteLength),
    );
    assert.equal(width, 512);
    assert.equal(height, 512);
    result.textures512++;
  }
  for (const mat of g.materials) {
    const p = mat.pbrMetallicRoughness;
    const factors = [
      ...(p.baseColorFactor ?? []),
      p.roughnessFactor ?? 1,
      p.metallicFactor ?? 1,
      ...(mat.emissiveFactor ?? []),
      mat.occlusionTexture?.strength ?? 1,
    ];
    assert(
      factors.every((x) => Number.isFinite(x) && x >= 0 && x <= 1),
      m.id + " " + mat.name,
    );
    result.materials++;
  }
  for (const mesh of g.meshes)
    for (const p of mesh.primitives) assert(g.materials[p.material]);
  if (m.id === "ryu") {
    function length(name) {
      const n = node(name);
      assert.deepEqual(n.scale ?? [1, 1, 1], [1, 1, 1]);
      const positions = g.meshes[n.mesh].primitives.map(
        (p) => g.accessors[p.attributes.POSITION],
      );
      return (
        Math.max(...positions.map((a) => a.max[0])) -
        Math.min(...positions.map((a) => a.min[0]))
      );
    }
    result.bladeRatio = length("swordBladePower") / length("swordBladeNormal");
    assert(result.bladeRatio >= 1.35 && result.bladeRatio <= 1.45);
    for (const name of ["ionEdge", "giltRune"])
      assert(
        g.materials.find((m) => m.name === name).extensions
          .KHR_materials_emissive_strength.emissiveStrength > 1,
      );
  }
  if (m.id === "boss_mantis") {
    for (const key of ["arm", "scythe", "leg", "shin", "wing"]) {
      const L = node(key + "L"),
        R = node(key + "R"),
        [x, y, z] = R.translation;
      assert.deepEqual(L.translation, [x, y, -z]);
      assert(z > 0);
      if (key === "arm" || key === "scythe") assert(x > 0);
      const bounds = (n) =>
        g.meshes[n.mesh].primitives.map(
          (p) => g.accessors[p.attributes.POSITION],
        );
      for (const [j, a] of bounds(L).entries()) {
        const b = bounds(R)[j];
        for (let i = 0; i < 3; i++) {
          assert(Math.abs(a.min[i] - (i === 2 ? -b.max[i] : b.min[i])) < 1e-5);
          assert(Math.abs(a.max[i] - (i === 2 ? -b.min[i] : b.max[i])) < 1e-5);
        }
      }
    }
    const [x, y, z] = node("weakCore").translation;
    assert(x > 0 && z === 0);
    result.mantis = { coreLocal: [x, y, z], soleY: m.min[1], size: m.size };
  }
}
console.log(JSON.stringify(result, null, 2));
