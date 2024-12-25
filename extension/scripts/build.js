const fs = require('fs');
const path = require('path');
const archiver = require('archiver');

async function buildExtension() {
  const rootDir = path.join(__dirname, '..');
  const distDir = path.join(rootDir, 'dist');
  const zipPath = path.join(distDir, 'html2md-extension.zip');

  // 确保dist目录存在
  if (!fs.existsSync(distDir)) {
    fs.mkdirSync(distDir, { recursive: true });
  }

  // 创建写入流
  const output = fs.createWriteStream(zipPath);
  const archive = archiver('zip', {
    zlib: { level: 9 } // 最大压缩级别
  });

  // 监听打包完成事件
  output.on('close', () => {
    console.log(`Extension has been packaged (${archive.pointer()} bytes)`);
  });

  // 监听错误
  archive.on('error', (err) => {
    throw err;
  });

  // 将输出流连接到压缩器
  archive.pipe(output);

  // 添加文件到压缩包
  const filesToInclude = [
    'manifest.json',
    'src/popup.html',
    'src/popup.js',
    'src/content.js',
    'src/background.js',
    'public/icon16.png',
    'public/icon48.png',
    'public/icon128.png'
  ];

  for (const file of filesToInclude) {
    const filePath = path.join(rootDir, file);
    if (fs.existsSync(filePath)) {
      archive.file(filePath, { name: file });
    } else {
      console.warn(`Warning: ${file} does not exist`);
    }
  }

  // 完成打包
  await archive.finalize();
}

buildExtension().catch(console.error); 