import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';

const defaultValue = 'https://example.com';

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export default function App() {
  const [text, setText] = useState(defaultValue);
  const [size, setSize] = useState(260);
  const [includeLogo, setIncludeLogo] = useState(true);
  const [logoUrl, setLogoUrl] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [status, setStatus] = useState('Generating your QR code...');

  const previewLabel = useMemo(() => {
    return includeLogo ? 'QR with logo' : 'QR without logo';
  }, [includeLogo]);

  useEffect(() => {
    let cancelled = false;

    const renderQr = async () => {
      setStatus('Generating your QR code...');
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;

      await QRCode.toCanvas(canvas, text || defaultValue, {
        margin: 2,
        width: size,
        color: {
          dark: '#111827',
          light: '#ffffff',
        },
      });

      if (includeLogo && logoUrl) {
        const logo = await loadImage(logoUrl);
        const ctx = canvas.getContext('2d');
        const logoSize = size * 0.24;
        const x = (size - logoSize) / 2;
        const y = (size - logoSize) / 2;

        ctx.save();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, logoSize / 2 + 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(logo, x, y, logoSize, logoSize);
        ctx.restore();
      }

      if (!cancelled) {
        setQrDataUrl(canvas.toDataURL('image/png'));
        setStatus('Ready to download');
      }
    };

    renderQr().catch(() => {
      if (!cancelled) {
        setStatus('Unable to generate QR code. Please try another value.');
      }
    });

    return () => {
      cancelled = true;
    };
  }, [text, size, includeLogo, logoUrl]);

  const handleLogoUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      setLogoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const downloadQr = () => {
    if (!qrDataUrl) return;

    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = 'qr-code.png';
    link.click();
  };

  return (
    <div className="app-shell">
      <div className="panel">
        <div className="panel-header">
          <p className="eyebrow">React QR Studio</p>
          <h1>Generate a QR code in seconds</h1>
          <p>Create a clean code with or without a logo and download it instantly.</p>
        </div>

        <label className="field">
          <span>QR content</span>
          <input
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Enter text or URL"
          />
        </label>

        <div className="field">
          <span>Logo mode</span>
          <div className="toggle-row">
            <button
              type="button"
              className={includeLogo ? 'toggle active' : 'toggle'}
              onClick={() => setIncludeLogo(true)}
            >
              With logo
            </button>
            <button
              type="button"
              className={!includeLogo ? 'toggle active' : 'toggle'}
              onClick={() => setIncludeLogo(false)}
            >
              Without logo
            </button>
          </div>
        </div>

        {includeLogo && (
          <label className="field">
            <span>Upload logo</span>
            <input type="file" accept="image/*" onChange={handleLogoUpload} />
          </label>
        )}

        <label className="field">
          <span>Size: {size}px</span>
          <input
            type="range"
            min="160"
            max="420"
            step="10"
            value={size}
            onChange={(event) => setSize(Number(event.target.value))}
          />
        </label>

        <div className="actions">
          <button type="button" className="primary" onClick={downloadQr}>
            Download PNG
          </button>
        </div>
      </div>

      <div className="preview-card">
        <p className="preview-title">{previewLabel}</p>
        <div className="preview-box">
          {qrDataUrl ? (
            <img src={qrDataUrl} alt="Generated QR code" />
          ) : (
            <div className="placeholder">{status}</div>
          )}
        </div>
        <p className="status">{status}</p>
      </div>
    </div>
  );
}
