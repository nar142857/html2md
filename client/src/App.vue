<template>
  <div class="container">
    <el-card class="converter-card">
      <template #header>
        <div class="card-header">
          <h2>HTML转Markdown工具</h2>
        </div>
      </template>
      
      <div class="input-section">
        <el-input
          v-model="url"
          placeholder="请输入网页URL（以http://或https://开头）"
          :prefix-icon="Document"
          clearable
        />
        <el-button 
          type="primary" 
          @click="convertToMarkdown" 
          :loading="converting"
          :disabled="!isValidUrl"
        >
          转换
        </el-button>
      </div>

      <div v-if="error" class="error-message">
        <el-alert
          :title="error"
          type="error"
          :closable="false"
          show-icon
        />
      </div>

      <div v-if="markdown" class="result-section">
        <div class="toolbar">
          <div class="left-tools">
            <el-button-group>
              <el-button 
                type="primary" 
                :plain="viewMode !== 'edit'"
                @click="viewMode = 'edit'"
              >
                编辑
              </el-button>
              <el-button 
                type="primary" 
                :plain="viewMode !== 'preview'"
                @click="viewMode = 'preview'"
              >
                预览
              </el-button>
            </el-button-group>
          </div>
          <div class="right-tools">
            <el-button 
              type="success" 
              size="small"
              @click="copyToClipboard"
            >
              复制内容
            </el-button>
            <el-button 
              type="primary" 
              size="small"
              @click="showDownloadDialog"
            >
              下载文件
            </el-button>
          </div>
        </div>

        <div v-if="viewMode === 'edit'" class="editor">
          <el-input
            v-model="markdown"
            type="textarea"
            :rows="15"
            placeholder="转换后的Markdown内容将显示在这里"
          />
        </div>

        <div v-else class="preview markdown-body" v-html="renderedMarkdown"></div>
      </div>
    </el-card>

    <!-- 下载对话框 -->
    <el-dialog
      v-model="downloadDialogVisible"
      title="保存Markdown文件"
      width="400px"
    >
      <el-form :model="downloadForm" label-width="100px">
        <el-form-item label="文件名">
          <el-input 
            v-model="downloadForm.filename"
            placeholder="请输入文件名"
            :suffix="'.md'"
          >
            <template #append>.md</template>
          </el-input>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="downloadDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="downloadMarkdown">
            保存
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { Document } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import MarkdownIt from 'markdown-it'
import 'github-markdown-css/github-markdown.css'

const md = new MarkdownIt({
  html: true,
  linkify: true,
  typographer: true
})

const url = ref('')
const markdown = ref('')
const converting = ref(false)
const error = ref('')
const viewMode = ref('edit')
const downloadDialogVisible = ref(false)
const downloadForm = ref({
  filename: 'converted'
})

const isValidUrl = computed(() => {
  try {
    const urlObj = new URL(url.value)
    return urlObj.protocol === 'http:' || urlObj.protocol === 'https:'
  } catch {
    return false
  }
})

const renderedMarkdown = computed(() => {
  return md.render(markdown.value || '')
})

async function convertToMarkdown() {
  if (!isValidUrl.value) {
    error.value = '请输入有效的URL（以http://或https://开头）'
    return
  }

  converting.value = true
  error.value = ''

  // 获取API基础URL，如果没有设置则使用默认值
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:7001'

  try {
    const response = await fetch(`${apiBaseUrl}/convert`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ url: url.value }),
    })

    if (!response.ok) {
      const data = await response.json()
      throw new Error(data.error || '转换失败')
    }

    const data = await response.json()
    markdown.value = data.markdown
    viewMode.value = 'preview'
    // 从URL生成默认文件名
    downloadForm.value.filename = generateFilename(url.value)
    ElMessage.success('转换成功！')
  } catch (err) {
    error.value = err.message
    ElMessage.error('转换失败：' + err.message)
  } finally {
    converting.value = false
  }
}

function generateFilename(url) {
  try {
    const urlObj = new URL(url)
    const pathname = urlObj.pathname.split('/').pop() || urlObj.hostname
    return pathname
      .toLowerCase()
      .replace(/\.[^/.]+$/, '') // 移除文件扩展名
      .replace(/[^a-z0-9]+/g, '-') // 替换非法字符为连字符
      .replace(/^-+|-+$/g, '') // 移除首尾连字符
      || 'converted'
  } catch {
    return 'converted'
  }
}

async function copyToClipboard() {
  try {
    await navigator.clipboard.writeText(markdown.value)
    ElMessage.success('已复制到剪贴板')
  } catch (err) {
    ElMessage.error('复制失败：' + err.message)
  }
}

function showDownloadDialog() {
  downloadDialogVisible.value = true
}

function downloadMarkdown() {
  try {
    // 创建隐藏的文件选择器
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.md'
    input.style.display = 'none'
    // 设置建议的文件名
    const filename = `${downloadForm.value.filename}.md`
    
    // 创建Blob对象
    const blob = new Blob([markdown.value], { type: 'text/markdown' })
    
    // 使用showSaveFilePicker API（如果浏览器支持）
    if ('showSaveFilePicker' in window) {
      showSaveFilePicker({
        suggestedName: filename,
        types: [{
          description: 'Markdown文件',
          accept: { 'text/markdown': ['.md'] }
        }]
      }).then(async (handle) => {
        const writable = await handle.createWritable()
        await writable.write(blob)
        await writable.close()
        ElMessage.success('文件保存成功')
        downloadDialogVisible.value = false
      }).catch((err) => {
        if (err.name !== 'AbortError') {
          ElMessage.error('保存失败：' + err.message)
        }
      })
    } else {
      // 降级方案：使用传统的下载方式
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      ElMessage.success('开始下载')
      downloadDialogVisible.value = false
    }
  } catch (err) {
    ElMessage.error('下载失败：' + err.message)
  }
}
</script>

<style scoped>
.container {
  max-width: 1200px;
  margin: 2rem auto;
  padding: 0 1rem;
}

.converter-card {
  margin-bottom: 2rem;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.input-section {
  display: flex;
  gap: 1rem;
  margin-bottom: 1rem;
}

.error-message {
  margin: 1rem 0;
}

.result-section {
  margin-top: 1rem;
}

.toolbar {
  margin-bottom: 1rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.left-tools, .right-tools {
  display: flex;
  gap: 0.5rem;
}

.editor :deep(.el-textarea__inner) {
  font-family: monospace;
  min-height: 400px;
}

.preview {
  min-height: 400px;
  padding: 1rem;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  background-color: #fff;
  overflow-y: auto;
}

.markdown-body {
  box-sizing: border-box;
  min-width: 200px;
  max-width: 100%;
  margin: 0 auto;
}

@media (max-width: 767px) {
  .markdown-body {
    padding: 15px;
  }
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
}
</style>
