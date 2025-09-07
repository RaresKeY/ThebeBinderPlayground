import { useEffect, useRef, useState } from "react";

// Use a LOCAL Thebe bundle (no CDN, no npm API mismatch)
// Place files under: public/vendor/thebe/{index.js,thebe.css}
//   mkdir -p public/vendor/thebe
//   curl -L https://unpkg.com/thebe@0.9.3/lib/index.js -o public/vendor/thebe/index.js
//   curl -L https://unpkg.com/thebe@0.9.3/lib/thebe.css -o public/vendor/thebe/thebe.css

const THEBE_JS  = "/vendor/thebe/index.js";
const THEBE_CSS = "/vendor/thebe/thebe.css";

// Point Binder to your public repo/branch
const BINDER_REPO = "RaresKeY/thebe-binder-react-vite-test";
const BINDER_REF  = "main";
const KERNEL_NAME = "python3";

function useThebe() {
  const [status, setStatus] = useState("idle"); // idle | loading | ready | error
  const bootedRef = useRef(false);

  useEffect(() => {
    // Inject CSS once (local)
    if (!document.querySelector('link[data-thebe-css]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = THEBE_CSS;
      link.setAttribute('data-thebe-css', '');
      document.head.appendChild(link);
    }

    // Clear stale saved sessions that can confuse dev/HMR
    try {
      Object.keys(localStorage).forEach((k) => {
        if (/thebe|binder/i.test(k)) localStorage.removeItem(k);
      });
    } catch {}

    // StrictMode/HMR double-mount guard
    if (!window.__THEBE_BOOTSTRAPPED__) window.__THEBE_BOOTSTRAPPED__ = false;
  }, []);

  const waitFor = (pred, { timeout = 60000, interval = 250 } = {}) =>
    new Promise((resolve, reject) => {
      const start = Date.now();
      const tick = () => {
        try { if (pred()) return resolve(); } catch {}
        if (Date.now() - start > timeout) return reject(new Error('timeout'));
        setTimeout(tick, interval);
      };
      tick();
    });

  const loadScript = (src) =>
    new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-thebe-local]');
      if (existing) return resolve();
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.defer = true;
      s.setAttribute('data-thebe-local', '');
      s.onload = resolve;
      s.onerror = () => reject(new Error('Failed to load Thebe local bundle'));
      document.body.appendChild(s);
    });

  const bootstrap = async () => {
    if (bootedRef.current || window.__THEBE_BOOTSTRAPPED__) return;
    bootedRef.current = true;
    window.__THEBE_BOOTSTRAPPED__ = true;

    setStatus("loading");

    try {
      // 1) Ensure local UMD bundle is loaded
      await loadScript(THEBE_JS);

      // 2) Wait for global thebelab
      await waitFor(() => window.thebelab && typeof window.thebelab.bootstrap === 'function', { timeout: 30000 });

      // 3) Call bootstrap with options
      await window.thebelab.bootstrap({
        binderOptions: {
          repo: BINDER_REPO,
          ref: BINDER_REF,
          binderUrl: 'https://mybinder.org',
          repoProvider: 'github',
        },
        kernelOptions: { name: KERNEL_NAME },
        requestKernel: true,
        mountActivateWidget: false,
      });

      // 4) Wait for run buttons to appear (cells transformed)
      await waitFor(() => document.querySelectorAll('.thebe-run-button').length >= 3);

      setStatus("ready");
    } catch (e) {
      console.error(e);
      setStatus("error");
      bootedRef.current = false;
      window.__THEBE_BOOTSTRAPPED__ = false; // allow retry
    }
  };

  const stop = () => {
    try {
      Object.keys(localStorage).forEach((k) => {
        if (/thebe|binder|jupyter/i.test(k)) localStorage.removeItem(k);
      });
    } catch {}
    window.__THEBE_BOOTSTRAPPED__ = false;
    bootedRef.current = false;
    window.location.reload();
  };

  return { status, bootstrap, stop };
}

export default function ThebeBinderDemo() {
  const { status, bootstrap, stop } = useThebe();

  const styles = {
    page: { fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Ubuntu, Cantarell, Noto Sans, Arial, sans-serif', background: '#f7f7f8', minHeight: '100vh', padding: 16 },
    wrap: { maxWidth: 900, margin: '0 auto' },
    h1: { fontSize: 24, fontWeight: 700, margin: '8px 0 4px' },
    p: { color: '#444', fontSize: 14, margin: '0 0 12px' },
    toolbar: { display: 'flex', alignItems: 'center', gap: 8, margin: '8px 0 16px' },
    btn: { padding: '8px 12px', border: '1px solid #ddd', background: '#fff', borderRadius: 12, cursor: 'pointer', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' },
    status: { fontSize: 13, color: '#666' },
    card: { background: '#fff', border: '1px solid #e5e5e6', borderRadius: 14, padding: 12, marginBottom: 12, boxShadow: '0 2px 4px rgba(0,0,0,0.04)' },
    title: { fontSize: 16, fontWeight: 600, margin: '0 0 8px' },
    codeWrap: { border: '1px solid #e5e5e6', borderRadius: 10, overflow: 'hidden' },
    pre: { margin: 0, padding: 12, background: '#0f172a', color: '#e5e7eb', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, Liberation Mono, monospace', fontSize: 13, lineHeight: 1.5 },
    output: { marginTop: 8, border: '1px solid #e5e5e6', borderRadius: 10, padding: 10, background: '#fafafa', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, Liberation Mono, monospace', fontSize: 13, minHeight: 24 }
  };

  const runAll = () => {
    document.querySelectorAll('.thebe-run-button').forEach((btn) => btn.click());
  };

  const runCurrent = () => {
    const active = document.querySelector('.thebe-cell .CodeMirror-focused');
    const cell = active ? active.closest('.thebe-cell') : null;
    (cell?.querySelector('.thebe-run-button') || document.querySelector('.thebe-run-button'))?.click();
  };

  useEffect(() => {
    if (status !== 'ready') return;
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runCurrent(); }
      else if (e.shiftKey && e.key === 'Enter') { runAll(); }
      else if (e.key === 'Escape') { e.preventDefault(); stop(); }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [status]);

  return (
    <div style={styles.page}>
      <div style={styles.wrap}>
        <h1 style={styles.h1}>Thebe + Binder Demo</h1>
        <p style={styles.p}>
          Start a temporary Jupyter kernel on <code>mybinder.org</code> and run the Python cells inline.
        </p>

        <div style={styles.toolbar}>
          <button style={styles.btn} onClick={bootstrap}>Start session</button>
          <button style={styles.btn} onClick={runAll} disabled={status !== 'ready'} title={status !== 'ready' ? 'Kernel not ready yet' : 'Run all cells (Shift+Enter)'}>
            Run all
          </button>
          <button style={styles.btn} onClick={stop} disabled={status === 'idle'} title="Stop and reset (Esc)">
            Stop
          </button>
          <span style={styles.status}>Status: {status}</span>
        </div>
        <div style={{ ...styles.status, marginTop: 4 }}>Shortcuts: Ctrl+Enter run cell · Shift+Enter run all · Esc stop</div>

        {/* Optional: a status hook element to satisfy Thebe's status UI if it tries to mount it */}
        <div className="thebe-status" style={{ display: 'none' }}></div>

        <section style={styles.card}>
          <h2 style={styles.title}>Cell 1 – Hello</h2>
          <div style={styles.codeWrap}>
            <pre data-executable data-language="python" style={styles.pre}>
{`print("Hello from Thebe + Binder!")
2 + 2`}
            </pre>
          </div>
          <div className="output" data-output style={styles.output}></div>
        </section>

        <section style={styles.card}>
          <h2 style={styles.title}>Cell 2 – Simple function</h2>
          <div style={styles.codeWrap}>
            <pre data-executable data-language="python" style={styles.pre}>
{`def fib(n):
    a, b = 0, 1
    out = []
    for _ in range(n):
        out.append(a)
        a, b = b, a + b
    return out

fib(10)`}
            </pre>
          </div>
          <div className="output" data-output style={styles.output}></div>
        </section>

        <section style={styles.card}>
          <h2 style={styles.title}>Cell 3 – File I/O (ephemeral)</h2>
          <div style={styles.codeWrap}>
            <pre data-executable data-language="python" style={styles.pre}>
{`with open('demo.txt', 'w') as f:
    f.write('This lives only for the Binder session.')

open('demo.txt').read()`}
            </pre>
          </div>
          <div className="output" data-output style={styles.output}></div>
        </section>

        <p style={{...styles.p, marginTop: 12}}>
          Tip: set <code>BINDER_REPO</code>/<code>BINDER_REF</code> to your public GitHub repo with a
          <code> requirements.txt</code> or <code> environment.yml</code> so Binder can build.
        </p>
      </div>
    </div>
  );
}
