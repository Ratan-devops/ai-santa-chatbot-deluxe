import { useState } from 'react';
import { X, FolderPlus } from 'lucide-react';

const PROJ_EMOJIS = ['📁', '🎄', '💻', '🎁', '🎓', '🚀', '✨', '📊'];

export default function ProjectModal({ isOpen, onClose, onCreateProject }) {
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('📁');
  const [instructions, setInstructions] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onCreateProject({
      id: `proj-${Date.now()}`,
      name: name.trim(),
      emoji,
      instructions: instructions.trim(),
      builtIn: false,
    });
    setName('');
    setInstructions('');
    onClose();
  };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="proj-modal-title">
      <div className="modal-card">
        <div className="modal-card__head">
          <div className="modal-card__title-wrap">
            <FolderPlus size={18} className="accent-gold" />
            <h2 id="proj-modal-title">Create New Project Workspace</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close project modal">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-card__body">
          <div className="field-group">
            <label htmlFor="proj-name" className="field-label">Project Name</label>
            <input
              id="proj-name"
              className="field-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. College Hackathon, Gift Shopping..."
              required
            />
          </div>

          <div className="field-group">
            <span className="field-label">Project Icon</span>
            <div className="emoji-picker-row">
              {PROJ_EMOJIS.map((em) => (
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
            <label htmlFor="proj-ctx" className="field-label">
              Shared Project Context / Instructions (Optional)
            </label>
            <textarea
              id="proj-ctx"
              rows={3}
              className="field-input"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Any background info, budget cap, or rules shared across all chats in this project..."
            />
          </div>

          <div className="modal-card__foot">
            <span />
            <button type="submit" className="btn-primary">Create Project</button>
          </div>
        </form>
      </div>
    </div>
  );
}
