import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

const defaultValue = 'https://example.com';

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('The selected logo could not be loaded.'));
    image.src = src;
  });
}

function QrMark({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3z" stroke="currentColor" strokeWidth="2" />
      <path d="M6 6h1v1H6zM17 6h1v1h-1zM6 17h1v1H6zM14 14h3v3h-3zM19 14h2v2h-2zM19 19h2v2h-2zM14 19h2v2h-2z" fill="currentColor" />
    </svg>
  );
}

export default function App() {
  const [text, setText] = useState(defaultValue);
  const [size, setSize] = useState(768);
  const [includeLogo, setIncludeLogo] = useState(false);
  const [logoUrl, setLogoUrl] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [status, setStatus] = useState('Generating your QR code…');
  const [error, setError] = useState('');
  const [installPrompt, setInstallPrompt] = useState(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const handleInstallPrompt = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    const handleInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleInstallPrompt);
    window.addEventListener('appinstalled', handleInstalled);
    if (window.matchMedia('(display-mode: standalone)').matches) setInstalled(true);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function renderQr() {
      setStatus('Updating preview…');
      setError('');

      if (!text.trim()) {
        setQrDataUrl('');
        setStatus('Enter text or a link to create your QR code.');
        return;
      }

      try {
        const canvas = document.createElement('canvas');
        await QRCode.toCanvas(canvas, text, {
          margin: 4,
          width: size,
          errorCorrectionLevel: includeLogo && logoUrl ? 'H' : 'Q',
          color: { dark: '#101418', light: '#ffffff' },
        });

        if (includeLogo && logoUrl) {
          const logo = await loadImage(logoUrl);
          const context = canvas.getContext('2d');
          const logoSize = size * 0.16;
          const padding = size * 0.025;
          const backgroundSize = logoSize + padding * 2;
          const backgroundX = (size - backgroundSize) / 2;
          const backgroundY = (size - backgroundSize) / 2;

          context.fillStyle = '#ffffff';
          context.fillRect(backgroundX, backgroundY, backgroundSize, backgroundSize);
          context.drawImage(logo, (size - logoSize) / 2, (size - logoSize) / 2, logoSize, logoSize);
        }

        if (!cancelled) {
          setQrDataUrl(canvas.toDataURL('image/png'));
          setStatus('Your QR code is ready');
        }
      } catch (generationError) {
        if (!cancelled) {
          setQrDataUrl('');
          setStatus('Could not generate this QR code.');
          setError(generationError.message || 'Try a shorter link or remove the logo.');
        }
      }
    }

    renderQr();
    return () => {
      cancelled = true;
    };
  }, [text, size, includeLogo, logoUrl]);

  useEffect(() => () => {
    if (logoUrl) URL.revokeObjectURL(logoUrl);
  }, [logoUrl]);

  const handleLogoUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setLogoUrl(URL.createObjectURL(file));
  };

  const downloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = 'qr-code.png';
    link.click();
  };

  const installApp = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    setInstallPrompt(null);
  };

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="QR Studio home">
          <span className="brand-mark"><QrMark /></span>
          <span>qr<span className="brand-light">studio</span></span>
        </a>
        <div className="topbar-actions">
          <span className="availability"><span />Ready to create</span>
          {installPrompt && !installed && (
            <button type="button" className="install-button" onClick={installApp}>
              <span aria-hidden="true">↓</span> Install app
            </button>
          )}
          {installed && <span className="installed-label">App installed</span>}
        </div>
      </header>

      <section className="workspace" aria-labelledby="page-title">
        <div className="intro">
          <p className="eyebrow">QR code generator</p>
          <h1 id="page-title">Make it easy to connect.</h1>
          <p className="intro-copy">Create a crisp, scan-ready QR code for your next idea.</p>
        </div>

        <div className="studio-grid">
          <section className="editor panel" aria-labelledby="content-heading">
            <div className="section-heading">
              <div>
                <span className="step-label">01 / CONTENT</span>
                <h2 id="content-heading">What should it open?</h2>
              </div>
            </div>

            <label className="field" htmlFor="qr-content">
              <span>Text or URL</span>
              <textarea
                id="qr-content"
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder="Paste a website URL or type anything"
                rows="3"
              />
              <small>Keep it short for a simpler, faster-to-scan code.</small>
            </label>

            <div className="section-heading options-heading">
              <div>
                <span className="step-label">02 / STYLE</span>
                <h2>Make it yours</h2>
              </div>
            </div>

            <fieldset className="logo-options">
              <legend>Center logo</legend>
              <div className="toggle-row">
                <button
                  type="button"
                  className={includeLogo ? 'toggle active' : 'toggle'}
                  aria-pressed={includeLogo}
                  onClick={() => setIncludeLogo(true)}
                >
                  Add a logo
                </button>
                <button
                  type="button"
                  className={!includeLogo ? 'toggle active' : 'toggle'}
                  aria-pressed={!includeLogo}
                  onClick={() => setIncludeLogo(false)}
                >
                  No logo
                </button>
              </div>
            </fieldset>

            {includeLogo && (
              <label className="field logo-field" htmlFor="logo-file">
                <span>Upload your logo</span>
                <input id="logo-file" type="file" accept="image/*" onChange={handleLogoUpload} />
                <small>A small center logo keeps more of the code easy to scan.</small>
              </label>
            )}

            <label className="field size-field" htmlFor="qr-size">
              <span className="size-label">
                <span>Export quality</span>
                <strong>{size}px</strong>
              </span>
              <input
                id="qr-size"
                type="range"
                min="512"
                max="1280"
                step="128"
                value={size}
                onChange={(event) => setSize(Number(event.target.value))}
              />
              <span className="range-labels"><small>512 px</small><small>1280 px</small></span>
            </label>

            <div className="editor-footer">
              <p><span className="contrast-icon" aria-hidden="true">◐</span> High contrast · generous scan margin</p>
              <button type="button" className="download-button" onClick={downloadQr} disabled={!qrDataUrl}>
                Download PNG <span aria-hidden="true">↗</span>
              </button>
            </div>
          </section>

          <section className="preview-panel panel" aria-labelledby="preview-heading">
            <div className="preview-header">
              <div>
                <span className="step-label">LIVE PREVIEW</span>
                <h2 id="preview-heading">Your QR code</h2>
              </div>
              <span className={`status-indicator ${error ? 'has-error' : ''}`} aria-live="polite">
                <span />{error ? 'Needs attention' : qrDataUrl ? 'Ready' : 'Working'}
              </span>
            </div>

            <div className="qr-stage">
              <div className="qr-paper">
                {qrDataUrl ? (
                  <img src={qrDataUrl} alt="Generated QR code preview" />
                ) : (
                  <div className="placeholder" role="status">{status}</div>
                )}
              </div>
            </div>
            <p className={`preview-status ${error ? 'error-copy' : ''}`} aria-live="polite">
              {error || status}
            </p>
            <div className="scan-note">
              <span className="scan-note-icon" aria-hidden="true">✓</span>
              <span><strong>Made for easy scanning</strong><small>Strong contrast and a clear border help phones focus quickly.</small></span>
            </div>
          </section>
        </div>

        <footer className="page-footer">
          <span>QR Studio</span><span>Private by design · Codes are generated on your device</span>
        </footer>
      </section>
    </main>
  );
}
