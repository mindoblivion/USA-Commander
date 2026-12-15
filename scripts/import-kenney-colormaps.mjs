import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const SOURCE_COMMIT = '3694c6879e487c108f55677be7dd2ca75b07cc3b';
const TEXTURE_DIR = path.join(ROOT, 'public/models/kenney/Textures');
const KITS = {
  'city-roads': [
    'construction-barrier.glb',
    'construction-cone.glb',
    'construction-fence.glb',
    'construction-light.glb',
    'road-sign-stop.glb',
    'road-sign-warning.glb',
    'traffic-light.glb',
    'dumpster.glb',
    'light-square.glb',
  ],
  car: ['debris-tire.glb', 'sedan.glb', 'truck-flat.glb'],
  'tower-defense': ['wood-structure.glb', 'detail-rocks.glb'],
};

function rewriteGlbTexture(modelPath, textureUri) {
  return readFile(modelPath).then(async (input) => {
    if (input.length < 20 || input.toString('ascii', 0, 4) !== 'glTF') {
      throw new Error(`Not a GLB 2.0 file: ${modelPath}`);
    }
    if (input.readUInt32LE(4) !== 2 || input.readUInt32LE(8) !== input.length) {
      throw new Error(`Invalid GLB header/length: ${modelPath}`);
    }
    const jsonLength = input.readUInt32LE(12);
    if (input.readUInt32LE(16) !== 0x4e4f534a || 20 + jsonLength > input.length) {
      throw new Error(`Missing or invalid GLB JSON chunk: ${modelPath}`);
    }
    const json = JSON.parse(input.toString('utf8', 20, 20 + jsonLength).trim());
    const matches = (json.images ?? []).filter((image) => image.uri === 'Textures/colormap.png');
    if (matches.length !== 1) {
      throw new Error(`Expected one external Kenney colormap URI in ${modelPath}; found ${matches.length}`);
    }
    matches[0].uri = textureUri;
    const jsonBytes = Buffer.from(JSON.stringify(json), 'utf8');
    const padding = (4 - (jsonBytes.length % 4)) % 4;
    const paddedJson = padding ? Buffer.concat([jsonBytes, Buffer.alloc(padding, 0x20)]) : jsonBytes;
    const jsonHeader = Buffer.alloc(8);
    jsonHeader.writeUInt32LE(paddedJson.length, 0);
    jsonHeader.writeUInt32LE(0x4e4f534a, 4);
    const header = Buffer.from(input.subarray(0, 12));
    const remainder = input.subarray(20 + jsonLength);
    const output = Buffer.concat([header, jsonHeader, paddedJson, remainder]);
    output.writeUInt32LE(output.length, 8);
    await writeFile(modelPath, output);
  });
}

await mkdir(TEXTURE_DIR, { recursive: true });
for (const [kit, models] of Object.entries(KITS)) {
  const sourceUrl = `https://raw.githubusercontent.com/shorepine/kenney/${SOURCE_COMMIT}/3d/${kit}/Textures/colormap.png`;
  const response = await fetch(sourceUrl);
  if (!response.ok) throw new Error(`Could not download ${kit} colormap: HTTP ${response.status}`);
  const texture = Buffer.from(await response.arrayBuffer());
  if (texture.length < 32 || texture.toString('hex', 0, 8) !== '89504e470d0a1a0a') {
    throw new Error(`Downloaded ${kit} colormap is not a PNG`);
  }
  const width = texture.readUInt32BE(16);
  const height = texture.readUInt32BE(20);
  if (width !== 512 || height !== 512) {
    throw new Error(`Unexpected ${kit} colormap dimensions: ${width}x${height}`);
  }
  const textureName = `${kit}-colormap.png`;
  await writeFile(path.join(TEXTURE_DIR, textureName), texture);
  for (const model of models) {
    const modelPath = path.join(ROOT, 'public/models/kenney', model);
    await rewriteGlbTexture(modelPath, `Textures/${textureName}`);
  }
  process.stdout.write(`Imported ${kit} ${width}x${height} colormap and rewired ${models.length} GLB models.\n`);
}
