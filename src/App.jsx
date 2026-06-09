import { useState, useCallback } from 'react'
import { marked } from 'marked'
import './index.css'

marked.setOptions({ breaks: true, gfm: true })

const SAMPLE = `# MD Studio 使用说明

## 三种模式

- **📖 阅读**：粘贴 Markdown 文本，渲染显示
- **✏️ 编辑**：左侧编辑，右侧实时预览
- **🌐 导出**：生成可分享的单文件 HTML

## 支持格式

| 格式 | 语法 | 效果 |
|------|------|------|
| 标题 | \`# 标题\` | 大字 |
| 粗体 | \`**文字**\` | **粗体** |
| 代码 | \\\`代码\\\` | 高亮显示 |
| 表格 | \`| 列 |\` | 见上方 |

> 提示：点「打开文件」加载 .md 文件，或直接粘贴内容。

\`\`\`js
console.log("Hello, MD Studio!")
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

export default function App() {
  const [mode, setMode]           = useState('read')
  const [text, setText]           = useState(SAMPLE)
  const [search, setSearch]       = useState('')
  const [exportTitle, setExportTitle] = useState('我的文档')

  const rendered = highlightSearch(marked(text), search)

  const handleFile = useCallback(e => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = ev => { setText(ev.target.result); setMode('read') }
    reader.readAsText(file, 'utf-8')
    e.target.value = ''
  }, [])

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
    <div style={{ display: 'flex', flexDirection: 'column', height: '100dvh', background: '#f8fafc', fontFamily: '-apple-system,sans-serif' }}>

      {/* 顶栏 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', background: '#6366f1', color: '#fff' }}>
        <span style={{ fontWeight: 700, fontSize: 16, flex: 1 }}>📄 MD Studio</span>
        <label style={{ fontSize: 13, padding: '4px 12px', borderRadius: 999, background: 'rgba(255,255,255,.2)', cursor: 'pointer' }}>
          打开文件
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
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>

        {/* ── 阅读模式 ── */}
        {mode === 'read' && <>
          <div style={{ padding: '8px 12px', background: '#fff', borderBottom: '1px solid #e2e8f0' }}>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="搜索内容…"
              style={{ width: '100%', padding: '6px 14px', borderRadius: 999, border: '1px solid #e2e8f0', fontSize: 14, outline: 'none', boxSizing: 'border-box' }} />
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
            <div className="md-body" style={{ background: '#fff', borderRadius: 16, padding: 16, boxShadow: '0 1px 3px rgba(0,0,0,.08)', fontSize: 14 }}
              dangerouslySetInnerHTML={{ __html: rendered }} />
          </div>
        </>}

        {/* ── 编辑模式 ── */}
        {mode === 'edit' && (
          <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
            <textarea value={text} onChange={e => setText(e.target.value)}
              style={{ flex: 1, padding: 16, fontSize: 13, fontFamily: 'monospace', border: 'none', borderRight: '1px solid #e2e8f0', outline: 'none', resize: 'none', background: '#fff', lineHeight: 1.6 }}
              placeholder="在这里写 Markdown…" spellCheck={false} />
            <div style={{ flex: 1, overflowY: 'auto', padding: 16, background: '#f8fafc' }}>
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
          </div>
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
