// 创建script标签加载turndown
const script = document.createElement('script');
script.src = 'https://unpkg.com/turndown@7.1.2/dist/turndown.js';
document.head.appendChild(script);

// 等待turndown加载完成
script.onload = () => {
    // 创建TurndownService实例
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
            if (!src.startsWith('http')) {
                try {
                    src = new URL(src, window.location.href).href;
                } catch (e) {
                    console.warn('Invalid URL:', src);
                }
            }
            return `![${alt}](${src})`;
        }
    });

    // 监听来自popup的消息
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        if (request.action === 'convert') {
            try {
                // 克隆body元素以避免修改原始DOM
                const bodyClone = document.body.cloneNode(true);
                
                // 移除不需要的元素
                const unwantedSelectors = ['script', 'style', 'meta', 'link', 'noscript'];
                unwantedSelectors.forEach(selector => {
                    bodyClone.querySelectorAll(selector).forEach(el => el.remove());
                });

                // 处理图片路径
                bodyClone.querySelectorAll('img').forEach(img => {
                    const src = img.getAttribute('src');
                    if (src && !src.startsWith('data:') && !src.startsWith('http')) {
                        try {
                            const absoluteUrl = new URL(src, window.location.href).href;
                            img.setAttribute('src', absoluteUrl);
                        } catch (e) {
                            console.warn('Invalid image URL:', src);
                        }
                    }
                });

                // 转换为Markdown
                const markdown = turndownService.turndown(bodyClone);
                
                sendResponse({ success: true, markdown });
            } catch (error) {
                sendResponse({ success: false, error: error.message });
            }
            return true; // 保持消息通道开放
        }
    });
}; 