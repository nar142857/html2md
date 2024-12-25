const { createApp, ref, computed } = Vue;

const md = window.markdownit({
  html: true,
  linkify: true,
  typographer: true
});

const app = createApp({
  setup() {
    const markdown = ref('');
    const converting = ref(false);
    const viewMode = ref('edit');
    const showSaveDialog = ref(false);
    const fileName = ref('');
    const [tab, setTab] = ref(null);

    const renderedMarkdown = computed(() => {
      return md.render(markdown.value || '');
    });

    async function convertCurrentPage() {
      converting.value = true;
      try {
        // 获取当前标签页
        const [currentTab] = await chrome.tabs.query({ active: true, currentWindow: true });
        setTab(currentTab);
        
        // 向content script发送消息
        const result = await chrome.tabs.sendMessage(currentTab.id, { action: 'convert' });
        
        if (result.success) {
          markdown.value = result.markdown;
          viewMode.value = 'preview';
          // 设置默认文件名（从页面标题生成）
          fileName.value = generateFileName(currentTab.title);
        } else {
          alert('转换失败：' + result.error);
        }
      } catch (error) {
        alert('转换失败：' + error.message);
      } finally {
        converting.value = false;
      }
    }

    function generateFileName(title) {
      // 从标题生成文件名，移除不合法的字符
      return (title || 'converted')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') + '.md';
    }

    function toggleView() {
      viewMode.value = viewMode.value === 'edit' ? 'preview' : 'edit';
    }

    async function copyToClipboard() {
      try {
        await navigator.clipboard.writeText(markdown.value);
        alert('已复制到剪贴板');
      } catch (err) {
        alert('复制失败：' + err.message);
      }
    }

    async function downloadMarkdown() {
      try {
        const blob = new Blob([markdown.value], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        
        // 使用chrome.downloads API下载文件
        const downloadId = await chrome.downloads.download({
          url: url,
          filename: fileName.value,
          saveAs: true, // 显示保存对话框
          suggestedName: fileName.value // 建议的文件名
        });

        // 监听下载完成
        chrome.downloads.onChanged.addListener(function downloadListener(delta) {
          if (delta.id === downloadId && delta.state) {
            if (delta.state.current === 'complete') {
              URL.revokeObjectURL(url);
              chrome.downloads.onChanged.removeListener(downloadListener);
            } else if (delta.state.current === 'interrupted') {
              URL.revokeObjectURL(url);
              chrome.downloads.onChanged.removeListener(downloadListener);
              alert('下载被中断');
            }
          }
        });
      } catch (err) {
        alert('下载失败：' + err.message);
      }
    }

    return {
      markdown,
      converting,
      viewMode,
      fileName,
      renderedMarkdown,
      convertCurrentPage,
      toggleView,
      copyToClipboard,
      downloadMarkdown
    };
  }
});

app.mount('#app'); 