# 在 Cloudflare Workers 上部署 HTML 转 Markdown 服务

本指南将帮助您将 HTML 转 Markdown 服务部署到 Cloudflare Workers。

## 特点

- 专为 Cloudflare Workers 环境优化
- 不依赖 Puppeteer（因为 Workers 不支持）
- 使用原生 fetch API 获取网页内容
- 轻量级 HTML 到 Markdown 转换器

## 部署步骤

### 1. 安装 Wrangler CLI

Wrangler 是 Cloudflare Workers 的官方 CLI 工具：

```bash
npm install -g wrangler
```

### 2. 登录 Cloudflare

```bash
wrangler login
```

这将打开浏览器窗口，让您登录到 Cloudflare 账户。

### 3. 配置 wrangler.toml

检查 [wrangler.toml](file:///Users/fochen/project/other/html2md/server/wrangler.toml) 文件中的配置：

```toml
name = "html2md"
main = "src/worker.js"
compatibility_date = "2023-12-01"
```

您可以根据需要修改 `name` 字段。

### 4. 部署到 Cloudflare Workers

在项目根目录（[server/](file:///Users/fochen/project/other/html2md/server/) 目录）中运行：

```bash
npm run deploy:worker
```

或者直接使用 Wrangler：

```bash
wrangler deploy
```

### 5. 测试部署

部署成功后，您将获得一个类似 `https://html2md.your-subdomain.workers.dev` 的 URL。

您可以使用以下命令测试服务：

```bash
curl -X POST https://html2md.your-subdomain.workers.dev/convert \
  -H "Content-Type: application/json" \
  -d '{"url": "https://example.com"}'
```

## API 接口

### 转换 HTML 到 Markdown

- **URL**: `/convert`
- **方法**: `POST`
- **Content-Type**: `application/json`
- **请求体**:
  ```json
  {
    "url": "要转换的网页URL"
  }
  ```
- **响应**:
  ```json
  {
    "markdown": "转换后的Markdown内容"
  }
  ```

## 本地开发

您可以在本地开发和测试 Worker：

```bash
npm run dev:worker
```

或者直接使用 Wrangler：

```bash
wrangler dev
```

这将在本地启动开发服务器，通常在 `http://localhost:8787`。

## 限制说明

由于 Cloudflare Workers 的环境限制，Worker 版本与 Node.js 版本有以下不同：

1. **不支持 Puppeteer**: Workers 无法运行完整的浏览器实例
2. **使用简化 HTML 解析**: 使用正则表达式而非 cheerio 库
3. **功能简化**: 可能无法处理非常复杂的网页结构
4. **执行时间限制**: Workers 有 CPU 时间限制（通常为 10-30 秒）

## 环境要求

- Node.js >= 16.13.0
- Wrangler CLI
- Cloudflare 账户

## 依赖说明

Worker 版本不使用以下 Node.js 特定的依赖：
- puppeteer
- cheerio

而是使用 Cloudflare Workers 原生支持的功能：
- fetch API
- JavaScript 正则表达式
- Web 标准 API