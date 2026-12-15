const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const base = path.join(root, 'public/models/kenney');
const kits = {
  'city-roads': [
    'construction-barrier.glb', 'construction-cone.glb', 'construction-fence.glb',
    'construction-light.glb', 'road-sign-stop.glb', 'road-sign-warning.glb',
    'traffic-light.glb', 'dumpster.glb', 'light-square.glb',
  ],
  car: ['debris-tire.glb', 'sedan.glb', 'truck-flat.glb'],
  'tower-defense': ['wood-structure.glb', 'detail-rocks.glb'],
};

function readGlbJson(file) {
  const bytes = fs.readFileSync(file);
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF', `${file} must be GLB`);
  assert.equal(bytes.readUInt32LE(4), 2, `${file} must use GLB 2.0`);
  assert.equal(bytes.readUInt32LE(8), bytes.length, `${file} length header must match`);
  const jsonLength = bytes.readUInt32LE(12);
  assert.equal(bytes.readUInt32LE(16), 0x4e4f534a, `${file} must start with a JSON chunk`);
  return JSON.parse(bytes.toString('utf8', 20, 20 + jsonLength).trim());
}

for (const [kit, models] of Object.entries(kits)) {
  test(`Kenney ${kit} props resolve their own colormap sidecar`, () => {
    const expectedUri = `Textures/${kit}-colormap.png`;
    const texturePath = path.join(base, expectedUri);
    assert.ok(fs.existsSync(texturePath), `Missing ${texturePath}`);
    const png = fs.readFileSync(texturePath);
    assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a', 'texture must be PNG');
    assert.equal(png.readUInt32BE(16), 256, 'texture width must be 256');
    assert.equal(png.readUInt32BE(20), 256, 'texture height must be 256');

    for (const model of models) {
      const gltf = readGlbJson(path.join(base, model));
      const images = (gltf.images ?? []).filter((image) => image.uri);
      assert.equal(images.length, 1, `${model} should have one external texture`);
      assert.equal(images[0].uri, expectedUri, `${model} must reference its source kit palette`);
      assert.ok(fs.existsSync(path.join(base, images[0].uri)), `${model} texture URI must resolve`);
    }
  });
}
