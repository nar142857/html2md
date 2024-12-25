const sharp = require('sharp');
const fs = require('fs').promises;
const path = require('path');

async function generateIcons() {
  const sizes = [16, 48, 128];
  const svgPath = path.join(__dirname, '../src/icon.svg');
  const publicDir = path.join(__dirname, '../public');

  // 确保public目录存在
  try {
    await fs.mkdir(publicDir, { recursive: true });
  } catch (err) {
    if (err.code !== 'EEXIST') throw err;
  }

  // 读取SVG文件
  const svgBuffer = await fs.readFile(svgPath);

  // 为每个尺寸生成PNG
  for (const size of sizes) {
    await sharp(svgBuffer)
      .resize(size, size)
      .png()
      .toFile(path.join(publicDir, `icon${size}.png`));
    
    console.log(`Generated ${size}x${size} icon`);
  }
}

generateIcons().catch(console.error); 