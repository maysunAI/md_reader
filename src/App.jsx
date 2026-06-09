import { useState, useCallback, useMemo, useRef } from 'react'
import { marked } from 'marked'
import './index.css'

// marked：自动为标题生成 id，支持锚点跳转
marked.use({
  breaks: true,
  gfm: true,
  renderer: {
    heading({ tokens, depth }) {
      const text = tokens.map(t => t.raw ?? '').join('')
      const id = text.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^\w一-龥-]/g, '')
      return `<h${depth} id="${id}">${marked.parseInline(text)}</h${depth}>`
    },
  },
})

const SAMPLE = `# MD Studio 使用说明

> 📖 阅读 · ✏️ 编辑 · 🌐 导出，三合一 Markdown 工具。
> 左上角「打开文件」可加载本地 .md 文件。

---

## 基本格式

**粗体** 用 \`**文字**\`，*斜体* 用 \`*文字*\`，~~删除线~~ 用 \`~~文字~~\`

行内代码：\`const x = 42\`

[链接示例](https://example.com)

---

## 列表

### 无序列表
- 苹果
- 香蕉
  - 进口香蕉
  - 国产香蕉
- 橘子

### 有序列表
1. 第一步：打开文件
2. 第二步：阅读或编辑
3. 第三步：导出 HTML

### 任务列表
- [x] 阅读模式 ✅
- [x] 编辑模式 ✅
- [x] 导出 HTML ✅
- [ ] 分享给朋友

---

## 表格

| 功能 | 快捷方式 | 说明 |
|------|---------|------|
| 打开文件 | 点按钮 | 支持 .md .txt |
| 搜索 | 阅读模式搜索框 | 高亮关键词 |
| 目录 | 点「目录」按钮 | 快速跳标题 |
| 导出 | 导出模式 | 生成单文件 HTML |

---

## 引用 & 代码

> 这是一段引用，适合摘录重要内容。
> 可以多行，风格醒目。

\`\`\`javascript
// JavaScript 示例
function greet(name) {
  return \`Hello, \${name}!\`
}
console.log(greet('MD Studio'))
\`\`\`

\`\`\`python
# Python 示例
def greet(name):
    return f"你好，{name}！"

print(greet("MD Studio"))
\`\`\`

---

## 图片（URL）

![示例图片占位](https://placehold.co/400x200?text=Image)

---

## 分隔线

---

## 数学公式提示

MD Studio 目前不内置 LaTeX 渲染，公式请用代码块标注：

\`\`\`
E = mc²
\`\`\`
`

const TABS = [
  { id: 'read',   icon: '📖', label: '阅读' },
  { id: 'edit',   icon: '✏️', label: '编辑' },
  { id: 'export', icon: '🌐', label: '导出' },
]

function highlightSearch(html, q) {
  if (!q.trim()) return html
  const re = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi')
  return html.replace(re, m => `<mark>${m}</mark>`)
}

function buildExportHtml(md, title) {
  const body = marked(md)
  return `<!DOCTYPE html><html lang="zh"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:-apple-system,sans-serif;font-size:15px;line-height:1.75;background:#f8fafc;color:#334155;padding:16px}
.wrap{max-width:720px;margin:0 auto;background:#fff;padding:24px;border-radius:12px;box-shadow:0 1px 4px rgba(0,0,0,.1)}
h1{font-size:1.5rem;font-weight:700;margin:1rem 0 .5rem;color:#1e293b}
h2{font-size:1.2rem;font-weight:600;margin:.875rem 0 .375rem;color:#334155;border-left:3px solid #6366f1;padding-left:.5rem}
h3{font-size:1.05rem;font-weight:600;margin:.75rem 0 .25rem;color:#475569}
p{margin:.5rem 0}ul,ol{margin:.5rem 0 .5rem 1.25rem}
code{background:#f1f5f9;padding:.1rem .35rem;border-radius:.25rem;font-size:.85rem;font-family:monospace}
pre{background:#1e293b;color:#e2e8f0;padding:.75rem 1rem;border-radius:.5rem;overflow-x:auto;margin:.75rem 0;font-size:.8rem}
pre code{background:none;padding:0;color:inherit}
blockquote{background:#fef9c3;border-left:4px solid #fbbf24;padding:.5rem .75rem;margin:.5rem 0;border-radius:0 .5rem .5rem 0}
table{width:100%;border-collapse:collapse;margin:.75rem 0;font-size:.875rem}
th{background:#6366f1;color:#fff;padding:.4rem .6rem;text-align:left}
td{padding:.35rem .6rem;border-bottom:1px solid #e2e8f0}
tr:nth-child(even) td{background:#f8fafc}
hr{border:none;border-top:1px solid #e2e8f0;margin:.75rem 0}
a{color:#6366f1}
</style></head><body><div class="wrap">${body}</div></body></html>`
}

// 从 markdown 文本提取目录结构
function extractToc(md) {
  const lines = md.split('\n')
  const toc = []
  for (const line of lines) {
    const m = line.match(/^(#{1,3})\s+(.+)/)
    if (m) {
      const level = m[1].length
      const title = m[2].trim()
      const id = title.toLowerCase().replace(/\s+/g, '-').replace(/[^\w一-龥-]/g, '')
      toc.push({ level, title, id })
    }
  }
  return toc
}

export default function App() {
  const [mode, setMode]           = useState('read')
  const [text, setText]           = useState(SAMPLE)
  const [search, setSearch]       = useState('')
  const [exportTitle, setExportTitle] = useState('我的文档')
  const [tocOpen, setTocOpen]     = useState(false)
  const [fileName, setFileName]   = useState('')
  const [batchFiles, setBatchFiles] = useState([])
  const [batchTitle, setBatchTitle] = useState('文档合集')
  const readAreaRef               = useRef(null)
  const editRef                   = useRef(null)
  const previewRef                = useRef(null)

  const rendered = useMemo(() => highlightSearch(marked(text), search), [text, search])
  const toc      = useMemo(() => extractToc(text), [text])

  const handleFile = useCallback(e => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = ev => {
      setText(ev.target.result)
      setMode('read')
      setFileName(file.name)
    }
    reader.readAsText(file, 'utf-8')
    e.target.value = ''
  }, [])

  function handleTocClick(id) {
    setTocOpen(false)
    // 等待 DOM 更新后滚动
    requestAnimationFrame(() => {
      const el = document.getElementById(id)
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  function handleBatchSelect(e) {
    const files = [...(e.target.files || [])]
    if (!files.length) return
    Promise.all(files.map(f => new Promise(resolve => {
      const r = new FileReader()
      r.onload = ev => resolve({ name: f.name, content: ev.target.result })
      r.readAsText(f, 'utf-8')
    }))).then(results => setBatchFiles(prev => [...prev, ...results]))
    e.target.value = ''
  }

  function buildBatchHtml(files, title) {
    const CSS = `*{box-sizing:border-box;margin:0;padding:0}body{font-family:-apple-system,sans-serif;font-size:15px;line-height:1.75;background:#f8fafc;color:#334155;padding:16px}.wrap{max-width:760px;margin:0 auto}.index{background:#fff;border-radius:12px;padding:24px;margin-bottom:24px;box-shadow:0 1px 4px rgba(0,0,0,.1)}.index h1{font-size:1.4rem;font-weight:700;color:#1e293b;margin-bottom:16px}.index ol{padding-left:1.25rem}.index li{margin:.4rem 0}.index a{color:#6366f1;text-decoration:none;font-size:14px}.section{background:#fff;border-radius:12px;padding:24px;margin-bottom:20px;box-shadow:0 1px 4px rgba(0,0,0,.1)}.section-header{font-size:12px;color:#94a3b8;margin-bottom:16px;padding-bottom:8px;border-bottom:1px solid #f1f5f9;display:flex;justify-content:space-between}.back{color:#6366f1;text-decoration:none;font-size:12px}h1{font-size:1.5rem;font-weight:700;margin:1rem 0 .5rem;color:#1e293b}h2{font-size:1.2rem;font-weight:600;margin:.875rem 0 .375rem;color:#334155;border-left:3px solid #6366f1;padding-left:.5rem}h3{font-size:1.05rem;font-weight:600;margin:.75rem 0 .25rem;color:#475569}p{margin:.5rem 0}ul,ol{margin:.5rem 0 .5rem 1.25rem}code{background:#f1f5f9;padding:.1rem .35rem;border-radius:.25rem;font-size:.85rem;font-family:monospace}pre{background:#1e293b;color:#e2e8f0;padding:.75rem 1rem;border-radius:.5rem;overflow-x:auto;margin:.75rem 0;font-size:.8rem}pre code{background:none;padding:0;color:inherit}blockquote{background:#fef9c3;border-left:4px solid #fbbf24;padding:.5rem .75rem;margin:.5rem 0;border-radius:0 .5rem .5rem 0}table{width:100%;border-collapse:collapse;margin:.75rem 0;font-size:.875rem}th{background:#6366f1;color:#fff;padding:.4rem .6rem;text-align:left}td{padding:.35rem .6rem;border-bottom:1px solid #e2e8f0}tr:nth-child(even) td{background:#f8fafc}a{color:#6366f1}`
    const indexItems = files.map((f, i) => {
      const label = f.name.replace(/\.(md|txt|markdown)$/i, '')
      return `<li><a href="#doc-${i}">${label}</a></li>`
    }).join('\n')
    const sections = files.map((f, i) => {
      const label = f.name.replace(/\.(md|txt|markdown)$/i, '')
      return `<div id="doc-${i}" class="section"><div class="section-header"><span>📄 ${f.name}</span><a href="#index" class="back">↑ 返回目录</a></div><div class="md-body">${marked(f.content)}</div></div>`
    }).join('\n')
    return `<!DOCTYPE html><html lang="zh"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>${CSS}</style></head><body><div class="wrap"><div id="index" class="index"><h1>📚 ${title}</h1><p style="font-size:13px;color:#94a3b8;margin:.5rem 0 1rem">${files.length} 个文档</p><ol>${indexItems}</ol></div>${sections}</div></body></html>`
  }

  function handleBatchExport() {
    if (!batchFiles.length) return
    const html = buildBatchHtml(batchFiles, batchTitle)
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${batchTitle}.html`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  function handleNew() {
    if (text !== SAMPLE && text.trim() && !window.confirm('新建文档会清空当前内容，确认吗？')) return
    setText(SAMPLE)
    setFileName('')
    setMode('read')
  }

  function handleEditScroll() {
    const ta = editRef.current
    const pr = previewRef.current
    if (!ta || !pr) return
    const ratio = ta.scrollTop / Math.max(1, ta.scrollHeight - ta.clientHeight)
    pr.scrollTop = ratio * (pr.scrollHeight - pr.clientHeight)
  }

  function handleExport() {
    const html = buildExportHtml(text, exportTitle)
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${exportTitle}.html`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const charCount = text.length
  const lineCount = text.split('\n').length
  const wordCount = text.split(/\s+/).filter(Boolean).length

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100dvh', background: '#f8fafc', fontFamily: '-apple-system,sans-serif', position: 'relative' }}>

      {/* 顶栏 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', background: '#6366f1', color: '#fff', minHeight: 48 }}>
        <span style={{ fontWeight: 700, fontSize: 15, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          📄 {fileName || 'MD Studio'}
        </span>
        {mode === 'read' && toc.length > 0 && (
          <button onClick={() => setTocOpen(o => !o)}
            style={{ fontSize: 13, padding: '4px 10px', borderRadius: 999, background: tocOpen ? 'rgba(255,255,255,.4)' : 'rgba(255,255,255,.2)', border: 'none', color: '#fff', cursor: 'pointer' }}>
            目录
          </button>
        )}
        {mode === 'edit' && (
          <button onClick={handleNew}
            style={{ fontSize: 13, padding: '4px 10px', borderRadius: 999, background: 'rgba(255,255,255,.2)', border: 'none', color: '#fff', cursor: 'pointer', flexShrink: 0 }}>
            新建
          </button>
        )}
        <label style={{ fontSize: 13, padding: '4px 12px', borderRadius: 999, background: 'rgba(255,255,255,.2)', cursor: 'pointer', flexShrink: 0 }}>
          打开
          <input type="file" accept=".md,.txt,.markdown" style={{ display: 'none' }} onChange={handleFile} />
        </label>
      </div>

      {/* 标签栏 */}
      <div style={{ display: 'flex', background: '#fff', borderBottom: '1px solid #e2e8f0' }}>
        {TABS.map(t => (
          <button key={t.id} onClick={() => setMode(t.id)} style={{
            flex: 1, padding: '10px 0', fontSize: 14, fontWeight: 500, border: 'none', background: 'none', cursor: 'pointer',
            color: mode === t.id ? '#6366f1' : '#94a3b8',
            borderBottom: mode === t.id ? '2px solid #6366f1' : '2px solid transparent',
          }}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* 主内容区 */}
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', position: 'relative' }}>

        {/* ── 阅读模式 ── */}
        {mode === 'read' && <>
          <div style={{ padding: '8px 12px', background: '#fff', borderBottom: '1px solid #e2e8f0' }}>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="搜索内容…"
              style={{ width: '100%', padding: '6px 14px', borderRadius: 999, border: '1px solid #e2e8f0', fontSize: 14, outline: 'none', boxSizing: 'border-box' }} />
          </div>
          <div ref={readAreaRef} style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
            <div className="md-body" style={{ background: '#fff', borderRadius: 16, padding: 16, boxShadow: '0 1px 3px rgba(0,0,0,.08)', fontSize: 14 }}
              dangerouslySetInnerHTML={{ __html: rendered }} />
          </div>
        </>}

        {/* ── 编辑模式 ── */}
        {mode === 'edit' && (
          <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
            <textarea ref={editRef} value={text} onChange={e => setText(e.target.value)} onScroll={handleEditScroll}
              style={{ flex: 1, padding: 16, fontSize: 13, fontFamily: 'monospace', border: 'none', borderRight: '1px solid #e2e8f0', outline: 'none', resize: 'none', background: '#fff', lineHeight: 1.6 }}
              placeholder="在这里写 Markdown…" spellCheck={false} />
            <div ref={previewRef} style={{ flex: 1, overflowY: 'auto', padding: 16, background: '#f8fafc' }}>
              <div className="md-body" style={{ fontSize: 14 }} dangerouslySetInnerHTML={{ __html: marked(text) }} />
            </div>
          </div>
        )}

        {/* ── 导出模式 ── */}
        {mode === 'export' && (
          <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ background: '#fff', borderRadius: 16, padding: 16, boxShadow: '0 1px 3px rgba(0,0,0,.08)' }}>
              <p style={{ fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 12 }}>导出设置</p>
              <label style={{ fontSize: 12, color: '#6b7280', display: 'block', marginBottom: 4 }}>文件标题</label>
              <input value={exportTitle} onChange={e => setExportTitle(e.target.value)}
                style={{ width: '100%', padding: '8px 12px', borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 14, outline: 'none', boxSizing: 'border-box' }} />
              <button onClick={handleExport}
                style={{ marginTop: 12, width: '100%', padding: '10px 0', background: '#6366f1', color: '#fff', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 500, cursor: 'pointer' }}>
                🌐 下载 HTML 文件
              </button>
            </div>
            <div style={{ background: '#fff', borderRadius: 16, padding: 16, boxShadow: '0 1px 3px rgba(0,0,0,.08)' }}>
              <p style={{ fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 10, borderBottom: '1px solid #f1f5f9', paddingBottom: 8 }}>导出预览</p>
              <div className="md-body" style={{ fontSize: 14 }} dangerouslySetInnerHTML={{ __html: marked(text) }} />
            </div>

            {/* 批量导出 */}
            <div style={{ background: '#fff', borderRadius: 16, padding: 16, boxShadow: '0 1px 3px rgba(0,0,0,.08)' }}>
              <p style={{ fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 12 }}>📚 批量导出（多文件合集）</p>
              <label style={{ fontSize: 12, color: '#6b7280', display: 'block', marginBottom: 4 }}>合集标题</label>
              <input value={batchTitle} onChange={e => setBatchTitle(e.target.value)}
                style={{ width: '100%', padding: '8px 12px', borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 14, outline: 'none', boxSizing: 'border-box', marginBottom: 10 }} />
              <label style={{ display: 'block', padding: '8px 12px', background: '#f8fafc', border: '1px dashed #cbd5e1', borderRadius: 10, fontSize: 13, color: '#6366f1', textAlign: 'center', cursor: 'pointer', marginBottom: 10 }}>
                + 选择 MD 文件（可多选）
                <input type="file" accept=".md,.txt,.markdown" multiple style={{ display: 'none' }} onChange={handleBatchSelect} />
              </label>
              {batchFiles.length > 0 && (
                <div style={{ marginBottom: 10 }}>
                  {batchFiles.map((f, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '5px 8px', background: '#f8fafc', borderRadius: 6, marginBottom: 4, fontSize: 12 }}>
                      <span style={{ color: '#374151' }}>📄 {f.name}</span>
                      <button onClick={() => setBatchFiles(prev => prev.filter((_, j) => j !== i))}
                        style={{ border: 'none', background: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: 14, padding: '0 4px' }}>×</button>
                    </div>
                  ))}
                </div>
              )}
              <button onClick={handleBatchExport} disabled={!batchFiles.length}
                style={{ width: '100%', padding: '10px 0', background: batchFiles.length ? '#6366f1' : '#e2e8f0', color: batchFiles.length ? '#fff' : '#94a3b8', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 500, cursor: batchFiles.length ? 'pointer' : 'default' }}>
                🌐 生成合集 HTML（{batchFiles.length} 个文件）
              </button>
            </div>
          </div>
        )}

        {/* ── TOC 抽屉（阅读模式专用）── */}
        {tocOpen && (
          <>
            <div onClick={() => setTocOpen(false)}
              style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,.3)', zIndex: 10 }} />
            <div style={{ position: 'absolute', top: 0, right: 0, bottom: 0, width: '72%', maxWidth: 280, background: '#fff', zIndex: 11, overflowY: 'auto', boxShadow: '-4px 0 16px rgba(0,0,0,.12)' }}>
              <div style={{ padding: '14px 16px', borderBottom: '1px solid #e2e8f0', fontWeight: 600, fontSize: 14, color: '#374151', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>目录</span>
                <button onClick={() => setTocOpen(false)} style={{ border: 'none', background: 'none', fontSize: 18, cursor: 'pointer', color: '#94a3b8' }}>×</button>
              </div>
              {toc.map((item, i) => (
                <button key={i} onClick={() => handleTocClick(item.id)}
                  style={{
                    display: 'block', width: '100%', textAlign: 'left', padding: '9px 16px',
                    paddingLeft: item.level === 1 ? 16 : item.level === 2 ? 28 : 40,
                    fontSize: item.level === 1 ? 14 : 13,
                    fontWeight: item.level === 1 ? 600 : 400,
                    color: item.level === 1 ? '#1e293b' : '#475569',
                    background: 'none', border: 'none', cursor: 'pointer',
                    borderBottom: '1px solid #f8fafc',
                  }}>
                  {item.title}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* 底部状态栏 */}
      <div style={{ padding: '5px 16px', background: '#fff', borderTop: '1px solid #e2e8f0', fontSize: 12, color: '#94a3b8', display: 'flex', justifyContent: 'space-between' }}>
        <span>{charCount} 字符 · {lineCount} 行</span>
        <span>{wordCount} 词</span>
      </div>
    </div>
  )
}
