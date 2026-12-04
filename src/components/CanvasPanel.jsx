import { useState, useMemo } from 'react';
import { Play, Code2, Copy, Check, Download, X, RefreshCw, Sparkles } from 'lucide-react';

function normalizeToRunnableHtml(rawCode) {
  const code = (rawCode || '').trim();
  if (!code) {
    return `<!doctype html><html><body style="font-family:system-ui;display:grid;place-items:center;height:100vh;margin:0;background:#0b162c;color:#e2e8f0;"><div style="text-align:center;padding:24px;"><h2>Live Santa Canvas</h2><p>Ask Santa to build an interactive HTML greeting card, snow globe, game, or SVG visual — or paste HTML in the Code tab!</p></div></body></html>`;
  }
  if (/<!doctype|<html/i.test(code)) {
    return code;
  }
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    html, body { margin: 0; padding: 16px; min-height: 100vh; box-sizing: border-box; font-family: system-ui, sans-serif; background: #0b162c; color: #f8fafc; display: flex; align-items: center; justify-content: center; }
    svg { max-width: 100%; height: auto; }
  </style>
</head>
<body>
${code}
</body>
</html>`;
}

export default function CanvasPanel({ isOpen, title, code, onChangeCode, onClose }) {
  const [tab, setTab] = useState('preview');
  const [copied, setCopied] = useState(false);
  const [renderKey, setRenderKey] = useState(0);

  const srcDoc = useMemo(() => normalizeToRunnableHtml(code), [code]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleDownloadHtml = () => {
    const blob = new Blob([srcDoc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `santamind-canvas-${Date.now()}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="canvas-pane" aria-label="Live HTML Canvas Workspace">
      <div className="canvas-pane__head">
        <div className="canvas-pane__title">
          <Sparkles size={16} className="accent-ice" />
          <span>{title || 'Live Canvas'}</span>
        </div>

        <div className="canvas-pane__tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'preview'}
            className={`canvas-tab ${tab === 'preview' ? 'is-active' : ''}`}
            onClick={() => setTab('preview')}
          >
            <Play size={13} />
            <span>Preview</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'code'}
            className={`canvas-tab ${tab === 'code' ? 'is-active' : ''}`}
            onClick={() => setTab('code')}
          >
            <Code2 size={13} />
            <span>Code</span>
          </button>
        </div>

        <div className="canvas-pane__actions">
          <button
            type="button"
            className="icon-btn icon-btn--sm"
            onClick={() => setRenderKey((k) => k + 1)}
            title="Re-run HTML preview"
            aria-label="Refresh preview"
          >
            <RefreshCw size={14} />
          </button>
          <button
            type="button"
            className="icon-btn icon-btn--sm"
            onClick={handleCopy}
            title="Copy HTML code"
            aria-label="Copy HTML code"
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
          </button>
          <button
            type="button"
            className="icon-btn icon-btn--sm"
            onClick={handleDownloadHtml}
            title="Download HTML file"
            aria-label="Download HTML file"
          >
            <Download size={14} />
          </button>
          <button
            type="button"
            className="icon-btn icon-btn--sm"
            onClick={onClose}
            title="Close Canvas"
            aria-label="Close Canvas"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      <div className="canvas-pane__body">
        {tab === 'preview' ? (
          <iframe
            key={renderKey}
            title="SantaMind Live HTML Canvas Preview"
            sandbox="allow-scripts"
            srcDoc={srcDoc}
            className="canvas-iframe"
          />
        ) : (
          <textarea
            className="canvas-code-editor"
            value={code}
            onChange={(e) => onChangeCode(e.target.value)}
            spellCheck={false}
            placeholder="Paste or edit HTML/CSS/JS/SVG here..."
            aria-label="HTML code editor"
          />
        )}
      </div>
    </section>
  );
}
