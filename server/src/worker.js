/**
 * Cloudflare Worker 版本的 HTML 转 Markdown 服务
 */

// 由于 Cloudflare Workers 不支持 Puppeteer，我们需要使用原生的 fetch API

export default {
  async fetch(request, env, ctx) {
    // 设置 CORS 头
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    // 处理 OPTIONS 请求
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: corsHeaders,
      });
    }

    // 处理 GET 请求，返回简单的使用说明
    if (request.method === 'GET') {
      const html = `
<!DOCTYPE html>
<html>
<head>
    <title>HTML转Markdown服务</title>
    <meta charset="utf-8">
</head>
<body>
    <h1>HTML转Markdown服务</h1>
    <p>使用方法：</p>
    <p>POST /convert</p>
    <p>Body: {"url": "要转换的网页URL"}</p>
    <p>Response: {"markdown": "转换后的Markdown内容"}</p>
</body>
</html>`;
      
      return new Response(html, {
        headers: { 'Content-Type': 'text/html;charset=utf-8', ...corsHeaders },
      });
    }

    // 处理 POST 请求
    if (request.method === 'POST') {
      try {
        // 解析请求体
        const contentType = request.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
          return new Response(JSON.stringify({ error: 'Content-Type 必须是 application/json' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json', ...corsHeaders },
          });
        }

        const body = await request.json();
        const { url } = body;

        if (!url) {
          return new Response(JSON.stringify({ error: '请提供URL' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json', ...corsHeaders },
          });
        }

        // 验证URL格式
        if (!url.startsWith('http://') && !url.startsWith('https://')) {
          return new Response(JSON.stringify({ error: 'URL必须以http://或https://开头' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json', ...corsHeaders },
          });
        }

        // 转换URL为Markdown
        const markdown = await convertUrlToMd(url);

        return new Response(JSON.stringify({ markdown }), {
          headers: { 'Content-Type': 'application/json', ...corsHeaders },
        });
      } catch (error) {
        return new Response(JSON.stringify({ error: error.message }), {
          status: 500,
          headers: { 'Content-Type': 'application/json', ...corsHeaders },
        });
      }
    }

    // 其他方法返回 405
    return new Response(JSON.stringify({ error: 'Method Not Allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    });
  }
};

/**
 * 将HTML网页转换为Markdown格式（适用于Cloudflare Workers）
 * @param {string} url - 要转换的网页URL
 * @returns {Promise<string>} 转换后的Markdown内容
 */
async function convertUrlToMd(url) {
  try {
    // 在 Cloudflare Workers 中使用原生 fetch
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP错误: ${response.status} - ${response.statusText}`);
    }

    const html = await response.text();

    // 使用正则表达式简单提取主要内容（替代 cheerio）
    // 这是一个简化版本，可能不如 cheerio 强大，但在 Workers 中更轻量
    const markdown = htmlToMarkdown(html, url);
    
    return markdown;
  } catch (error) {
    throw new Error(`转换错误: ${error.message}`);
  }
}

/**
 * 简单的 HTML 转 Markdown 函数（不依赖 cheerio）
 * @param {string} html - HTML 内容
 * @param {string} baseUrl - 基础URL，用于转换相对链接
 * @returns {string} Markdown 内容
 */
function htmlToMarkdown(html, baseUrl) {
  // 移除 script 和 style 标签及其内容
  html = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  html = html.replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '');
  
  // 提取标题
  let title = '';
  const titleMatch = html.match(/<title[^>]*>(.*?)<\/title>/i);
  if (titleMatch) {
    title = '# ' + titleMatch[1].trim() + '\n\n';
  }
  
  // 提取正文内容（简单方法）
  // 尝试找到主要内容区域
  let content = '';
  const articleMatch = html.match(/<article\b[^>]*>(.*?)<\/article>/si);
  const mainMatch = html.match(/<main\b[^>]*>(.*?)<\/main>/si);
  const contentMatch = html.match(/<div[^>]*class=["'][^"']*content[^"']*["'][^>]*>(.*?)<\/div>/si);
  
  if (articleMatch) {
    content = articleMatch[1];
  } else if (mainMatch) {
    content = mainMatch[1];
  } else if (contentMatch) {
    content = contentMatch[1];
  } else {
    // 如果找不到特定内容区域，使用 body 或整个文档
    const bodyMatch = html.match(/<body\b[^>]*>(.*?)<\/body>/si);
    if (bodyMatch) {
      content = bodyMatch[1];
    } else {
      content = html;
    }
  }
  
  // 转换标题标签
  content = content.replace(/<h1[^>]*>(.*?)<\/h1>/gi, '# $1\n\n');
  content = content.replace(/<h2[^>]*>(.*?)<\/h2>/gi, '## $1\n\n');
  content = content.replace(/<h3[^>]*>(.*?)<\/h3>/gi, '### $1\n\n');
  content = content.replace(/<h4[^>]*>(.*?)<\/h4>/gi, '#### $1\n\n');
  content = content.replace(/<h5[^>]*>(.*?)<\/h5>/gi, '##### $1\n\n');
  content = content.replace(/<h6[^>]*>(.*?)<\/h6>/gi, '###### $1\n\n');
  
  // 转换段落
  content = content.replace(/<p[^>]*>(.*?)<\/p>/gi, '$1\n\n');
  
  // 转换列表
  content = content.replace(/<ul[^>]*>(.*?)<\/ul>/gi, (match, p1) => {
    return p1.replace(/<li[^>]*>(.*?)<\/li>/gi, '- $1\n');
  });
  
  content = content.replace(/<ol[^>]*>(.*?)<\/ol>/gi, (match, p1) => {
    const items = p1.match(/<li[^>]*>.*?<\/li>/gi) || [];
    return items.map((item, index) => {
      return `${index + 1}. ${item.replace(/<li[^>]*>(.*?)<\/li>/gi, '$1')}`;
    }).join('\n') + '\n';
  });
  
  // 转换链接
  content = content.replace(/<a[^>]*href=["'](.*?)["'][^>]*>(.*?)<\/a>/gi, (match, href, text) => {
    // 处理相对链接
    if (href && !href.startsWith('http') && baseUrl) {
      try {
        const urlObj = new URL(href, baseUrl);
        href = urlObj.href;
      } catch (e) {
        // 如果 URL 构造失败，保持原样
      }
    }
    return `[${text}](${href})`;
  });
  
  // 转换图片
  content = content.replace(/<img[^>]*src=["'](.*?)["'][^>]*alt=["'](.*?)["'][^>]*>/gi, '![$2]($1)');
  content = content.replace(/<img[^>]*alt=["'](.*?)["'][^>]*src=["'](.*?)["'][^>]*>/gi, '![$1]($2)');
  content = content.replace(/<img[^>]*src=["'](.*?)["'][^>]*>/gi, '![]($1)');
  
  // 转换粗体和斜体
  content = content.replace(/<strong[^>]*>(.*?)<\/strong>/gi, '**$1**');
  content = content.replace(/<b[^>]*>(.*?)<\/b>/gi, '**$1**');
  content = content.replace(/<em[^>]*>(.*?)<\/em>/gi, '*$1*');
  content = content.replace(/<i[^>]*>(.*?)<\/i>/gi, '*$1*');
  
  // 转换代码块
  content = content.replace(/<pre[^>]*><code[^>]*>(.*?)<\/code><\/pre>/gi, '```\n$1\n```\n\n');
  content = content.replace(/<code[^>]*>(.*?)<\/code>/gi, '`$1`');
  
  // 移除剩余的 HTML 标签
  content = content.replace(/<[^>]+>/g, '');
  
  // 清理多余的空白行
  content = content.replace(/\n\\s*\n/g, "\n\n");
  
  return title + content.trim();
}