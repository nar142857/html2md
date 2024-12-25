const fetch = require('node-fetch');
const cheerio = require('cheerio');
const TurndownService = require('turndown');
const { URL } = require('url');

const turndownService = new TurndownService({
    headingStyle: 'atx',
    codeBlockStyle: 'fenced',
    emDelimiter: '*'
});

// 自定义转换规则
turndownService.addRule('imageWithAlt', {
    filter: 'img',
    replacement: function (content, node) {
        const alt = node.getAttribute('alt') || '';
        let src = node.getAttribute('src') || '';
        // 如果是 data URL，直接使用
        if (src.startsWith('data:')) {
            return `![${alt}](${src})`;
        }
        // 如果是相对路径，转换为绝对路径
        if (this.baseUrl && !src.startsWith('http')) {
            try {
                src = new URL(src, this.baseUrl).href;
            } catch (e) {
                console.warn('Invalid URL:', src);
            }
        }
        return `![${alt}](${src})`;
    }
});

/**
 * 将HTML网页转换为Markdown格式
 * @param {string} url - 要转换的网页URL
 * @returns {Promise<string>} 转换后的Markdown内容
 */
async function convertUrlToMd(url) {
    try {
        // 验证URL格式
        if (!url.startsWith('http://') && !url.startsWith('https://')) {
            throw new Error('URL必须以http://或https://开头');
        }

        // 获取网页内容
        const response = await fetch(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            },
            timeout: 10000
        });

        if (!response.ok) {
            throw new Error(`HTTP错误: ${response.status} - ${response.statusText}`);
        }

        const html = await response.text();

        // 使用cheerio加载HTML
        const $ = cheerio.load(html);

        // 处理所有图片的src属性，将相对路径转换为绝对路径
        $('img').each((i, elem) => {
            const src = $(elem).attr('src');
            if (src && !src.startsWith('data:') && !src.startsWith('http')) {
                try {
                    const absoluteUrl = new URL(src, url).href;
                    $(elem).attr('src', absoluteUrl);
                } catch (e) {
                    console.warn('Invalid image URL:', src);
                }
            }
        });

        // 移除不需要的元素
        $('script').remove();
        $('style').remove();
        $('meta').remove();
        $('link').remove();
        $('noscript').remove();

        // 获取主要内容
        let mainContent = $('body').html();
        if (!mainContent) {
            mainContent = $.html(); // 如果body为空，使用整个文档
        }

        // 设置基础URL用于转换图片路径
        turndownService.baseUrl = url;

        // 转换为Markdown
        const markdown = turndownService.turndown(mainContent);

        return markdown;
    } catch (error) {
        if (error.name === 'FetchError') {
            throw new Error(`网络错误: ${error.message}`);
        } else {
            throw new Error(`转换错误: ${error.message}`);
        }
    }
}

module.exports = {
    convertUrlToMd
}; 