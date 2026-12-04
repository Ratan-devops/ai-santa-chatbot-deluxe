import { useEffect, useRef, useState } from 'react';
import { X, Download, Sparkles, Image as ImageIcon } from 'lucide-react';

const CARD_STYLES = [
  { id: 'midnight', label: 'Starry Midnight', bg1: '#09152c', bg2: '#1a2f58', accent: '#7dd3fc', border: '#fbbf24' },
  { id: 'crimson', label: 'Festive Crimson', bg1: '#2d0a15', bg2: '#6b1426', accent: '#fde68a', border: '#fca5a5' },
  { id: 'emerald', label: 'Pine & Gold', bg1: '#072219', bg2: '#134e3a', accent: '#a7f3d0', border: '#fbbf24' },
];

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 8) {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  const lines = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    } else {
      current = test;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);

  lines.forEach((line, idx) => {
    const suffix = idx === maxLines - 1 && words.length > 0 && lines.length === maxLines ? '...' : '';
    ctx.fillText(idx === lines.length - 1 ? line + suffix : line, x, y + idx * lineHeight);
  });
}

export default function WishCardStudioModal({ isOpen, onClose, initialMessage = '' }) {
  const canvasRef = useRef(null);
  const santaImgRef = useRef(null);

  const [recipient, setRecipient] = useState('Dear Friend');
  const [title, setTitle] = useState('Season’s Greetings & Joy');
  const [message, setMessage] = useState(
    initialMessage ||
      'May your holidays shine with kindness, curiosity, peace, and joyful breakthroughs in every step ahead!'
  );
  const [cardStyle, setCardStyle] = useState('midnight');
  const [imgLoaded, setImgLoaded] = useState(false);

  useEffect(() => {
    if (isOpen && initialMessage) {
      const cleaned = initialMessage
        .replace(/[#*_`>-]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 320);
      if (cleaned) setMessage(cleaned);
    }
  }, [isOpen, initialMessage]);

  useEffect(() => {
    if (!isOpen) return;
    const img = new Image();
    img.src = '/images/cute-santa.jpg';
    img.onload = () => {
      santaImgRef.current = img;
      setImgLoaded(true);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const style = CARD_STYLES.find((s) => s.id === cardStyle) || CARD_STYLES[0];
    const W = 960;
    const H = 560;

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, style.bg1);
    grad.addColorStop(1, style.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Decorative snowfall dots
    for (let i = 0; i < 65; i++) {
      const sx = ((i * 173) % (W - 40)) + 20;
      const sy = ((i * 97) % (H - 40)) + 20;
      const sr = (i % 3) + 1.2;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(186,230,253,0.25)';
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Outer & inner festive frames
    ctx.strokeStyle = style.border;
    ctx.lineWidth = 3;
    ctx.strokeRect(22, 22, W - 44, H - 44);
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1;
    ctx.strokeRect(32, 32, W - 64, H - 64);

    // Santa circular medallion on left
    const cx = 190;
    const cy = 265;
    const radius = 112;

    const halo = ctx.createRadialGradient(cx, cy, radius * 0.7, cx, cy, radius + 34);
    halo.addColorStop(0, 'rgba(251, 191, 36, 0.35)');
    halo.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 34, 0, Math.PI * 2);
    ctx.fill();

    if (santaImgRef.current) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(santaImgRef.current, cx - radius, cy - radius, radius * 2, radius * 2);
      ctx.restore();
    }

    ctx.strokeStyle = style.border;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 2, 0, Math.PI * 2);
    ctx.stroke();

    // Right column typography
    const tx = 345;
    const maxW = W - tx - 56;

    ctx.fillStyle = style.accent;
    ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`TO: ${recipient.toUpperCase()}`, tx, 108);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 34px "Outfit", sans-serif';
    ctx.fillText(title, tx, 156, maxW);

    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(tx, 178);
    ctx.lineTo(tx + 210, 178);
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '400 22px "Plus Jakarta Sans", sans-serif';
    wrapText(ctx, message, tx, 224, maxW, 33, 7);

    // Attribution Footer
    ctx.fillStyle = '#fde68a';
    ctx.font = '600 15px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('SantaMind Deluxe • Crafted by Ratan Dubey at Atharva University Mumbai', tx, 478, maxW);

    ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
    ctx.font = '400 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      'Inspired by Hon. Shri Sunil Rane (Founder & Chancellor) • Spreading Goodness & Holiday Joy',
      tx,
      504,
      maxW
    );
  }, [isOpen, recipient, title, message, cardStyle, imgLoaded]);

  if (!isOpen) return null;

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `santamind-wish-card-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="card-studio-title">
      <div className="modal-card modal-card--wide">
        <div className="modal-card__head">
          <div className="modal-card__title-wrap">
            <ImageIcon size={18} className="accent-gold" />
            <h2 id="card-studio-title">Christmas Wish Card Studio (PNG Export)</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close card studio">
            <X size={18} />
          </button>
        </div>

        <div className="modal-card__body">
          <div className="card-canvas-wrap">
            <canvas ref={canvasRef} width={960} height={560} className="card-preview-canvas" />
          </div>

          <div className="field-row">
            <div className="field-group">
              <label htmlFor="card-recipient" className="field-label">Recipient</label>
              <input
                id="card-recipient"
                className="field-input"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
              />
            </div>

            <div className="field-group">
              <label htmlFor="card-title-input" className="field-label">Card Headline</label>
              <input
                id="card-title-input"
                className="field-input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
          </div>

          <div className="field-group">
            <label htmlFor="card-message-input" className="field-label">Festive Message</label>
            <textarea
              id="card-message-input"
              rows={3}
              className="field-input"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>

          <div className="field-group">
            <span className="field-label">Card Theme</span>
            <div className="card-style-pills">
              {CARD_STYLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`welcome-cat-pill ${cardStyle === s.id ? 'is-active' : ''}`}
                  onClick={() => setCardStyle(s.id)}
                >
                  <Sparkles size={13} />
                  <span>{s.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="modal-card__foot">
            <span className="santa-output-note">Rendered locally in high resolution (960×560 PNG)</span>
            <button type="button" className="btn-primary" onClick={handleDownloadPng}>
              <Download size={15} />
              <span>Download PNG Card</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
