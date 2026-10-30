import { useMemo, useRef } from 'react'

import { tokenizeGlsl } from './glslHighlight'

interface ShaderPanelProps {
  draft: string
  error: string | null
  isDirty: boolean
  onApply: () => void
  onChange: (value: string) => void
  onClose: () => void
  onReset: () => void
}

export function ShaderPanel({ draft, error, isDirty, onApply, onChange, onClose, onReset }: ShaderPanelProps) {
  const lineCount = draft.split('\n').length
  const highlightedTokens = useMemo(() => tokenizeGlsl(draft), [draft])
  const highlightRef = useRef<HTMLPreElement>(null)
  const lineNumbersRef = useRef<HTMLDivElement>(null)

  return (
    <aside className="shader-panel">
      <div className="shader-heading">
        <div>
          <span className="eyebrow">Student workspace</span>
          <h2>Fragment shader</h2>
        </div>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Close shader panel">
          ×
        </button>
      </div>
      <div className="shader-meta">
        <span className="language-dot" />
        GLSL ES 3.0
        <span className="meta-spacer" />
        {lineCount} lines
      </div>

      <div className="editor-shell">
        <div className="line-numbers" aria-hidden="true" ref={lineNumbersRef}>
          {Array.from({ length: lineCount }, (_, index) => (
            <span key={index}>{index + 1}</span>
          ))}
        </div>
        <div className="code-editor">
          <pre className="shader-highlight" aria-hidden="true" ref={highlightRef}>
            <code>
              {highlightedTokens.map((token, index) => (
                <span className={`glsl-${token.kind}`} key={`${index}-${token.value.length}`}>{token.value}</span>
              ))}
              {' '}
            </code>
          </pre>
          <textarea
            aria-label="Fragment shader source"
            name="fragment-shader"
            spellCheck={false}
            value={draft}
            onChange={(event) => onChange(event.target.value)}
            onScroll={(event) => {
              if (highlightRef.current) {
                highlightRef.current.scrollTop = event.currentTarget.scrollTop
                highlightRef.current.scrollLeft = event.currentTarget.scrollLeft
              }
              if (lineNumbersRef.current) lineNumbersRef.current.scrollTop = event.currentTarget.scrollTop
            }}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
                event.preventDefault()
                onApply()
              }
              if (event.key === 'Tab') {
                event.preventDefault()
                const element = event.currentTarget
                const start = element.selectionStart
                const end = element.selectionEnd
                onChange(`${draft.slice(0, start)}  ${draft.slice(end)}`)
                window.requestAnimationFrame(() => element.setSelectionRange(start + 2, start + 2))
              }
            }}
          />
        </div>
      </div>

      {error ? (
        <div className="compile-status compile-status--error">
          <span>!</span>
          <p>
            <strong>Shader did not compile</strong>
            {error}
          </p>
        </div>
      ) : (
        <div className="compile-status">
          <span>✓</span>
          <p>
            <strong>Shader compiled</strong>
            The last applied version is running in the viewport.
          </p>
        </div>
      )}

      <div className="shader-actions">
        <button type="button" className="secondary-button" onClick={onReset}>
          Reset starter
        </button>
        <button type="button" className="primary-button" onClick={onApply} disabled={!isDirty}>
          <span>▶</span> Apply shader
        </button>
      </div>
      <div className="shortcut-hint">⌘ Enter to compile</div>
    </aside>
  )
}
