import { useEffect, useMemo, useRef, useState } from 'react';

interface ConsoleEntry {
  level: 'log' | 'warn' | 'error';
  message: string;
}

interface PreviewMessage {
  source: 'latias-preview';
  runId: number;
  level: ConsoleEntry['level'];
  message: string;
}

function isPreviewMessage(data: unknown): data is PreviewMessage {
  if (typeof data !== 'object' || data === null) return false;
  const record = data as Record<string, unknown>;
  return (
    record.source === 'latias-preview' &&
    typeof record.runId === 'number' &&
    (record.level === 'log' || record.level === 'warn' || record.level === 'error') &&
    typeof record.message === 'string'
  );
}

function looksLikeHtml(code: string): boolean {
  const trimmed = code.trim();
  if (!trimmed) return false;
  return /^(?:<!doctype|<html|<head|<body|<div|<section|<main|<span|<p|<h[1-6]|<button|<input|<form|<ul|<ol|<table|<style|<script)\b/i.test(
    trimmed,
  );
}

function buildBridgeScript(runId: number): string {
  return `<script>
(function() {
  var RUN_ID = ${runId};
  function formatArg(arg) {
    if (typeof arg === 'string') return arg;
    if (arg instanceof Error) return arg.name + ': ' + arg.message;
    try {
      return JSON.stringify(arg, null, 2);
    } catch (_) {
      return String(arg);
    }
  }
  function send(level, args) {
    var msg = Array.prototype.slice.call(args).map(formatArg).join(' ');
    window.parent.postMessage({ source: 'latias-preview', runId: RUN_ID, level: level, message: msg }, '*');
  }
  var origLog = console.log;
  var origWarn = console.warn;
  var origError = console.error;
  console.log = function() { send('log', arguments); origLog.apply(console, arguments); };
  console.warn = function() { send('warn', arguments); origWarn.apply(console, arguments); };
  console.error = function() { send('error', arguments); origError.apply(console, arguments); };
  window.addEventListener('error', function(e) {
    send('error', [e.message + (e.lineno ? ' (line ' + e.lineno + ')' : '')]);
  });
  window.addEventListener('unhandledrejection', function(e) {
    send('error', ['Unhandled Promise Rejection: ' + formatArg(e.reason)]);
  });
})();
<\/script>`;
}

function buildSrcDoc(code: string, runId: number): string {
  const bridge = buildBridgeScript(runId);
  const trimmed = code.trim();

  if (!trimmed) {
    return `<!doctype html>
<html>
<head>
<style>
  body { margin: 0; padding: 16px; font-family: system-ui, sans-serif; color: #8b949e; background: #0a0e14; font-size: 13px; }
</style>
</head>
<body>코드를 작성하면 이곳에 실행 결과가 표시됩니다.</body>
</html>`;
  }

  if (looksLikeHtml(trimmed)) {
    const baseStyle = `<style>body { margin: 16px; font-family: system-ui, sans-serif; color: #e6edf3; background: #0a0e14; }</style>`;
    if (/<head[^>]*>/i.test(trimmed)) {
      return trimmed.replace(/<head[^>]*>/i, (match) => `${match}\n${baseStyle}\n${bridge}`);
    }
    return `<!doctype html><html><head>${baseStyle}${bridge}</head><body>${trimmed}</body></html>`;
  }

  const escapedCode = trimmed.replace(/<\/script>/gi, '<\\/script>');
  return `<!doctype html>
<html>
<head>
<style>
  body { margin: 16px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; color: #8b949e; background: #0a0e14; font-size: 13px; }
  .hint { opacity: 0.8; }
</style>
${bridge}
</head>
<body>
  <div class="hint">JS 실행 모드 — console.log() 출력은 아래 콘솔에서 확인하세요.</div>
  <script>
${escapedCode}
  <\/script>
</body>
</html>`;
}

interface CodePreviewProps {
  code: string;
}

export function CodePreview({ code }: CodePreviewProps) {
  const [debouncedCode, setDebouncedCode] = useState(code);
  const [runId, setRunId] = useState(1);
  const [logs, setLogs] = useState<ConsoleEntry[]>([]);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const activeRunIdRef = useRef(runId);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedCode(code);
      setRunId((prev) => {
        const next = prev + 1;
        activeRunIdRef.current = next;
        return next;
      });
      setLogs([]);
    }, 450);

    return () => window.clearTimeout(timer);
  }, [code]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent<unknown>) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      if (!isPreviewMessage(event.data)) return;
      if (event.data.runId !== activeRunIdRef.current) return;

      const { level, message } = event.data;
      setLogs((prev) => [...prev, { level, message }]);
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const handleManualRun = () => {
    setDebouncedCode(code);
    setRunId((prev) => {
      const next = prev + 1;
      activeRunIdRef.current = next;
      return next;
    });
    setLogs([]);
  };

  const srcDoc = useMemo(() => buildSrcDoc(debouncedCode, runId), [debouncedCode, runId]);

  return (
    <div className="preview-pane">
      <div className="preview-toolbar">
        <div className="preview-toolbar-left">
          <span className="window-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="preview-title">preview.html</span>
        </div>
        <button type="button" className="btn btn--secondary btn--sm" onClick={handleManualRun}>
          다시 실행
        </button>
      </div>

      <iframe
        ref={iframeRef}
        key={runId}
        className="preview-iframe"
        title="코드 실행 미리보기"
        sandbox="allow-scripts"
        srcDoc={srcDoc}
      />

      <div className="preview-console">
        <div className="preview-console-header">
          <span>Console</span>
          {logs.length > 0 && (
            <button type="button" className="preview-console-clear" onClick={() => setLogs([])}>
              지우기
            </button>
          )}
        </div>
        <div className="preview-console-body">
          {logs.length === 0 ? (
            <div className="preview-console-empty">출력된 로그가 없습니다.</div>
          ) : (
            logs.map((entry, idx) => (
              <div key={idx} className={`console-line console-line--${entry.level}`}>
                <span className="console-prefix">[{entry.level}]</span>
                <span>{entry.message}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
