import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const ICON_SVG_PATH = path.join(ROOT, "src", "app", "icon.svg");
const MONO_SVG_PATH = path.join(ROOT, "public", "icons", "monochrome.svg");
const PUBLIC_ICONS_DIR = path.join(ROOT, "public", "icons");

function buildIcoBuffer(pngBuffers) {
  const count = pngBuffers.length;
  const headerSize = 6;
  const dirEntrySize = 16;
  const dataOffsetStart = headerSize + count * dirEntrySize;

  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type 1 = ICO
  header.writeUInt16LE(count, 4);

  const entries = [];
  let offset = dataOffsetStart;

  for (const { size, buffer } of pngBuffers) {
    const entry = Buffer.alloc(dirEntrySize);
    entry.writeUInt8(size === 256 ? 0 : size, 0);
    entry.writeUInt8(size === 256 ? 0 : size, 1);
    entry.writeUInt8(0, 2); // color palette
    entry.writeUInt8(0, 3); // reserved
    entry.writeUInt16LE(1, 4); // color planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(buffer.length, 8);
    entry.writeUInt32LE(offset, 12);
    entries.push(entry);
    offset += buffer.length;
  }

  return Buffer.concat([
    header,
    ...entries,
    ...pngBuffers.map((p) => p.buffer),
  ]);
}

function createMaskableSvg(monoSvg) {
  const innerPath = monoSvg
    .replace(/<svg[^>]*>/, "")
    .replace(/<\/svg>/, "");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">
  <defs>
    <linearGradient id="maskable-grad" x1="0" y1="0" x2="512" y2="512" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#CF0A0A" />
      <stop offset="100%" stop-color="#DC5F00" />
    </linearGradient>
  </defs>
  <rect width="512" height="512" fill="url(#maskable-grad)" />
  <g transform="translate(64, 64) scale(0.75)">
    ${innerPath}
  </g>
</svg>`;
}

function createOgSvg(iconSvg) {
  const innerMark = iconSvg
    .replace(/<svg[^>]*>/, "")
    .replace(/<\/svg>/, "");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" fill="none">
  <rect width="1200" height="630" fill="#000000" />
  <g transform="translate(140, 195) scale(0.47)">
    ${innerMark}
  </g>
  <text x="430" y="305" fill="#EEEEEE" font-family="Inter, system-ui, -apple-system, sans-serif" font-size="76" font-weight="800" letter-spacing="-2">
    Melody Online
  </text>
  <text x="432" y="370" fill="#EEEEEE" fill-opacity="0.65" font-family="Inter, system-ui, -apple-system, sans-serif" font-size="32" font-weight="500">
    Your music, online
  </text>
</svg>`;
}

async function main() {
  await fs.mkdir(PUBLIC_ICONS_DIR, { recursive: true });

  const iconSvg = await fs.readFile(ICON_SVG_PATH, "utf8");
  const monoSvg = await fs.readFile(MONO_SVG_PATH, "utf8");
  const maskableSvg = createMaskableSvg(monoSvg);
  const ogSvg = createOgSvg(iconSvg);

  // 1. Multi-size favicon.ico (16, 32, 48)
  const icoSizes = [16, 32, 48];
  const icoPngs = await Promise.all(
    icoSizes.map(async (size) => ({
      size,
      buffer: await sharp(Buffer.from(iconSvg))
        .resize(size, size)
        .png()
        .toBuffer(),
    }))
  );
  await fs.writeFile(
    path.join(ROOT, "src", "app", "favicon.ico"),
    buildIcoBuffer(icoPngs)
  );

  // 2. Apple icon (180x180, solid background without transparency)
  await sharp(Buffer.from(maskableSvg))
    .resize(180, 180)
    .flatten({ background: "#000000" })
    .png()
    .toFile(path.join(ROOT, "src", "app", "apple-icon.png"));

  // 3. Standard icons (192, 512)
  await sharp(Buffer.from(iconSvg))
    .resize(192, 192)
    .png()
    .toFile(path.join(PUBLIC_ICONS_DIR, "icon-192.png"));

  await sharp(Buffer.from(iconSvg))
    .resize(512, 512)
    .png()
    .toFile(path.join(PUBLIC_ICONS_DIR, "icon-512.png"));

  // 4. Maskable icons (192, 512)
  await sharp(Buffer.from(maskableSvg))
    .resize(192, 192)
    .png()
    .toFile(path.join(PUBLIC_ICONS_DIR, "maskable-192.png"));

  await sharp(Buffer.from(maskableSvg))
    .resize(512, 512)
    .png()
    .toFile(path.join(PUBLIC_ICONS_DIR, "maskable-512.png"));

  // 5. Monochrome icon (512)
  await sharp(Buffer.from(monoSvg))
    .resize(512, 512)
    .png()
    .toFile(path.join(PUBLIC_ICONS_DIR, "monochrome-512.png"));

  // 6. OG image (1200x630)
  await sharp(Buffer.from(ogSvg))
    .resize(1200, 630)
    .png()
    .toFile(path.join(ROOT, "public", "og-image.png"));

  console.log("Generated all Melody Online icons and og-image.png successfully.");
}

main().catch((err) => {
  console.error("Failed to generate icons:", err);
  process.exit(1);
});
