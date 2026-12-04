import { X, Heart, GraduationCap, Sparkles, ShieldCheck, ExternalLink } from 'lucide-react';
import CuteSantaAvatar from './CuteSantaAvatar';

export default function AboutModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="about-title">
      <div className="modal-card modal-card--wide">
        <div className="modal-card__head">
          <div className="modal-card__title-wrap">
            <Sparkles size={18} className="accent-gold" />
            <h2 id="about-title">About AI Santa &amp; Atharva University Heritage</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close about modal">
            <X size={18} />
          </button>
        </div>

        <div className="modal-card__body">
          <div className="tribute-hero">
            <CuteSantaAvatar state="idle" size="md" />
            <div className="tribute-hero__info">
              <div className="tribute-hero__tag">
                <GraduationCap size={14} />
                <span>Atharva University Mumbai</span>
              </div>
              <h3 className="tribute-hero__title">
                Built by Ratan Dubey at Atharva University
              </h3>
              <p className="tribute-hero__sub">
                An intelligent Christmas AI companion bringing together festive creativity, thoughtful reasoning, and modern multimodal tools.
              </p>
              <a
                href="https://atharvauniversity.org/"
                target="_blank"
                rel="noreferrer"
                className="atharva-site-link"
              >
                <span>Visit atharvauniversity.org</span>
                <ExternalLink size={13} />
              </a>
            </div>
          </div>

          <div className="tribute-chancellor-card">
            <div className="tribute-chancellor-card__head">
              <Heart size={17} className="heart-accent" />
              <span>Tribute to Hon. Shri Sunil Rane — Founder &amp; Chancellor</span>
            </div>
            <p>
              With deepest respect and gratitude to <strong>Hon. Shri Sunil Rane</strong>, Founder &amp; Chancellor of <strong>Atharva University Mumbai</strong>, whose visionary guidance, purity of purpose, and dedication to excellence continue to light the path for generations of learners.
            </p>
            <p>
              Through his commitment to spreading spiritual warmth, noble values, discipline, and selfless harmony across the campus and community, every Atharvite is inspired to unite modern technology with grace, integrity, and kindness.
            </p>
          </div>

          <div className="privacy-banner">
            <ShieldCheck size={16} />
            <span>
              <strong>Helpful Note:</strong> AI can make mistakes, so please double-check important facts, budgets, or code. Keep personal passwords and API keys private.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
