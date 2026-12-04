import { useState } from 'react';
import { X, Gem, Plus, Trash2, Check, Sparkles } from 'lucide-react';

const EMOJI_CHOICES = ['💎', '🎅', '🎨', '🚀', '📚', '🎁', '⚡', '🎄', '🧠', '🧪'];

export default function GemModal({
  isOpen,
  onClose,
  gems,
  activeGemId,
  onSelectGem,
  onCreateGem,
  onDeleteGem,
}) {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('💎');
  const [tagline, setTagline] = useState('');
  const [instructions, setInstructions] = useState('');
  const [autoCanvas, setAutoCanvas] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !instructions.trim()) return;
    const newGem = {
      id: `gem-custom-${Date.now()}`,
      name: name.trim(),
      emoji,
      tagline: tagline.trim() || 'Custom Workshop Gem',
      instructions: instructions.trim(),
      autoCanvas,
      builtIn: false,
    };
    onCreateGem(newGem);
    onSelectGem(newGem.id);
    setCreating(false);
    setName('');
    setTagline('');
    setInstructions('');
    setAutoCanvas(false);
  };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="gems-modal-title">
      <div className="modal-card modal-card--wide">
        <div className="modal-card__head">
          <div className="modal-card__title-wrap">
            <Gem size={18} className="accent-ice" />
            <h2 id="gems-modal-title">Workshop Gems (Custom AI Specialists)</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close Gems modal">
            <X size={18} />
          </button>
        </div>

        <div className="modal-card__body">
          <div className="gems-header-bar">
            <p className="gems-sub">
              Pick a specialized <strong>Workshop Gem</strong> (like Gemini Gems) or craft your own custom Santa assistant with dedicated instructions.
            </p>
            <button
              type="button"
              className="btn-secondary-sm"
              onClick={() => setCreating((c) => !c)}
            >
              <Plus size={14} />
              <span>{creating ? 'Back to Gems' : 'Create Custom Gem'}</span>
            </button>
          </div>

          {creating ? (
            <form onSubmit={handleSubmit} className="gem-create-form">
              <div className="field-row">
                <div className="field-group">
                  <label htmlFor="gem-name" className="field-label">Gem Name</label>
                  <input
                    id="gem-name"
                    className="field-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Python Tutor Elf, UI Designer..."
                    required
                  />
                </div>
                <div className="field-group">
                  <label htmlFor="gem-tagline" className="field-label">Short Tagline</label>
                  <input
                    id="gem-tagline"
                    className="field-input"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder="What does this Gem excel at?"
                  />
                </div>
              </div>

              <div className="field-group">
                <span className="field-label">Pick Icon</span>
                <div className="emoji-picker-row">
                  {EMOJI_CHOICES.map((em) => (
                    <button
                      key={em}
                      type="button"
                      className={`emoji-chip ${emoji === em ? 'is-selected' : ''}`}
                      onClick={() => setEmoji(em)}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field-group">
                <label htmlFor="gem-inst" className="field-label">System Instructions</label>
                <textarea
                  id="gem-inst"
                  rows={4}
                  className="field-input"
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Describe how this Gem should think, format responses, or teach..."
                  required
                />
              </div>

              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={autoCanvas}
                  onChange={(e) => setAutoCanvas(e.target.checked)}
                />
                <span>Prefer Live HTML Canvas output for visual &amp; UI requests</span>
              </label>

              <div className="modal-card__foot">
                <span />
                <button type="submit" className="btn-primary">
                  <Sparkles size={14} />
                  <span>Save &amp; Activate Gem</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="gems-grid">
              {gems.map((gem) => {
                const isActive = gem.id === activeGemId;
                return (
                  <div
                    key={gem.id}
                    className={`gem-card ${isActive ? 'is-selected' : ''}`}
                    onClick={() => {
                      onSelectGem(gem.id);
                      onClose();
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        onSelectGem(gem.id);
                        onClose();
                      }
                    }}
                  >
                    <div className="gem-card__top">
                      <span className="gem-card__emoji">{gem.emoji}</span>
                      <div className="gem-card__meta">
                        <strong>{gem.name}</strong>
                        <small>{gem.tagline}</small>
                      </div>
                      {isActive && <Check size={16} className="accent-ice" />}
                      {!gem.builtIn && (
                        <button
                          type="button"
                          className="gem-card__del"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteGem(gem.id);
                          }}
                          aria-label={`Delete ${gem.name}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
