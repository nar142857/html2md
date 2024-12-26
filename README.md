# HTML2MD

一个简单易用的HTML网页转Markdown工具，支持Web界面和浏览器插件两种使用方式。

## 功能特点

- 支持将任意网页URL转换为Markdown格式
- 保留原网页的标题、段落、列表等基本结构
- 支持图片、链接等富媒体内容的转换
- 转换后的Markdown文件保持清晰的层级结构
- 提供实时预览功能
- 支持文件下载和复制到剪贴板
- 提供浏览器插件版本

## 使用方法

### Web版本

1. 安装依赖
```bash
# 安装服务端依赖
cd server
npm install

# 安装客户端依赖
cd ../client
npm install
```

2. 启动服务
```bash
# 启动服务端（默认端口7001）
cd server
npm start

# 启动客户端（默认端口5173）
cd ../client
npm run dev
```

3. 使用功能
- 在浏览器中访问 http://localhost:5173
- 输入要转换的网页URL
- 点击"转换"按钮
- 等待转换完成后可以：
  - 使用"编辑/预览"切换查看效果
  - 点击"复制内容"将内容复制到剪贴板
  - 点击"下载文件"保存为markdown文件
    - 可以自定义文件名
    - 支持选择保存位置
    - 支持文件重命名

### 浏览器插件版本

1. 安装插件
- 打开Chrome浏览器的扩展管理页面（chrome://extensions/）
- 开启右上角的"开发者模式"
- 将`extension/dist/html2md-extension.zip`拖入浏览器，或者：
  - 解压`html2md-extension.zip`
  - 点击"加载已解压的扩展程序"
  - 选择解压后的目录

2. 使用插件
- 在想要转换的网页上点击工具栏中的插件图标
- 点击"转换当前页面"
- 等待转换完成后可以：
  - 切换编辑/预览模式查看效果
  - 复制内容到剪贴板
  - 下载为markdown文件

## 部署说明

### 开发环境

1. 克隆仓库
```bash
git clone git@gitee.com:narc/html2md.git
cd html2md
```

2. 安装依赖
```bash
# 安装服务端依赖
cd server
npm install

# 安装客户端依赖
cd ../client
npm install

# 安装扩展依赖（如需开发浏览器插件）
cd ../extension
npm install
```

3. 启动开发服务
```bash
# 终端1：启动服务端
cd server
npm start

# 终端2：启动客户端
cd client
npm run dev
```

### 生产环境

1. 构建客户端
```bash
cd client
npm run build
```

2. 部署服务端
```bash
cd server
# 安装PM2
npm install -g pm2
# 启动服务
pm2 start src/server.js --name html2md
```

3. 配置Nginx（示例）
```nginx
server {
    listen 80;
    server_name your-domain.com;

    # 前端静态文件
    location / {
        root /path/to/html2md/client/dist;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    # API代理
    location /api/ {
        proxy_pass http://localhost:7001/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

4. 环境变量配置
```bash
# 服务端配置（.env文件）
PORT=7001                      # 服务端口
NODE_ENV=production           # 环境标识
ALLOWED_ORIGINS=your-domain.com # 允许的跨域来源
```

### Docker部署

1. 构建镜像
```bash
# 构建服务端镜像
docker build -t html2md-server -f server/Dockerfile .

# 构建客户端镜像
docker build -t html2md-client -f client/Dockerfile .
```

2. 使用Docker Compose启动服务
```yaml
# docker-compose.yml
version: '3'
services:
  server:
    image: html2md-server
    ports:
      - "7001:7001"
    environment:
      - NODE_ENV=production
    restart: always

  client:
    image: html2md-client
    ports:
      - "80:80"
    depends_on:
      - server
    restart: always
```

3. 启动服务
```bash
docker-compose up -d
```

### 浏览器插件打包

1. 构建插件
```bash
cd extension
npm install
npm run build
```

2. 发布插件
- 生成的`dist/html2md-extension.zip`可以上传到Chrome Web Store
- 或者直接在Chrome浏览器中以开发者模式加载

## 技术架构

### 服务端
- 使用Node.js作为运行环境
- 使用Express提供Web API
- 使用axios进行网页内容获取
- 使用cheerio进行HTML解析
- 使用turndown进行HTML到Markdown的转换

### Web客户端
- 使用Vue 3作为前端框架
- 使用Element Plus组件库
- 使用Markdown-it进行预览渲染
- 使用GitHub风格的Markdown样式

### 浏览器插件
- 使用Chrome Extension Manifest V3
- 支持所有现代浏览器
- 本地转换，无需服务器

## 开发计划

- [x] 基础项目结构搭建
- [x] HTML解析和转换核心功能
- [x] 图片和链接处理
- [x] 样式保留优化
- [x] 错误处理和日志
- [x] Web界面开发
- [x] 浏览器插件开发
- [x] 文件保存功能优化
- [ ] 批量转换功能
- [ ] 自定义转换规则
- [ ] 导出其他格式支持

## 注意事项

1. 服务端默认运行在7001端口，可以通过环境变量PORT修改
2. 部分网站可能有访问限制，导致无法获取内容
3. 复杂的动态网页可能无法完全转换
4. 建议在转换完成后检查结果，必要时进行手动调整
5. 生产环境部署时需要正确配置跨域和安全设置
6. Docker部署需要确保容器间的网络通信正常

## 贡献指南

欢迎提交Issue和Pull Request来帮助改进这个工具。在提交代码前，请确保：

1. 代码风格符合项目规范
2. 添加了必要的注释和文档
3. 所有测试用例通过
4. 不破坏现有功能

## 许可证

MIT License 