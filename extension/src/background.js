// 监听扩展安装事件
chrome.runtime.onInstalled.addListener(() => {
  console.log('HTML to Markdown Converter 已安装');
});

// 监听扩展图标点击事件
chrome.action.onClicked.addListener((tab) => {
  // 如果已经打开了popup，这个事件不会触发
  console.log('扩展图标被点击');
}); 