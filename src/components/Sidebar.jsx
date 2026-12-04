import { useState } from 'react';
import {
  Plus,
  MessageSquare,
  Trash2,
  Settings,
  Heart,
  Sparkles,
  X,
  PanelLeftClose,
  Search,
  Pin,
  FileDown,
  Gem,
  FolderPlus,
} from 'lucide-react';
import { AI_PROVIDERS } from '../config/santaConfig';

export default function Sidebar({
  isOpen,
  onClose,
  threads,
  activeThreadId,
  onSelectThread,
  onNewWish,
  onDeleteThread,
  onTogglePinThread,
  onExportActiveThread,
  projects,
  activeProjectId,
  onSelectProject,
  onOpenNewProject,
  onDeleteProject,
  gems,
  activeGemId,
  onSelectGem,
  onOpenGemsModal,
  onOpenSettings,
  onOpenAbout,
  providerConfig,
  hasValidConnection,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const activeProvider =
    AI_PROVIDERS.find((p) => p.id === providerConfig.providerId) || AI_PROVIDERS[0];

  const scopedThreads =
    activeProjectId && activeProjectId !== 'proj-all'
      ? threads.filter((t) => t.projectId === activeProjectId)
      : threads;

  const sortedThreads = [...scopedThreads].sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
    return (b.updatedAt || 0) - (a.updatedAt || 0);
  });

  const filteredThreads = searchQuery.trim()
    ? sortedThreads.filter((t) =>
        (t.title || '').toLowerCase().includes(searchQuery.trim().toLowerCase())
      )
    : sortedThreads;

  return (
    <>
      {isOpen && <div className="sidebar-backdrop" onClick={onClose} aria-hidden="true" />}

      <aside className={`sidebar ${isOpen ? 'sidebar--open' : 'sidebar--closed'}`} aria-label="Workspace Sidebar">
        <div className="sidebar__header">
          <button
            type="button"
            className="btn-new-wish"
            onClick={() => {
              onNewWish();
              if (window.innerWidth < 960) onClose();
            }}
          >
            <Plus size={18} />
            <span>New Wish</span>
          </button>

          <button
            type="button"
            className="icon-btn sidebar__collapse-btn"
            onClick={onClose}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
          >
            <span className="hide-mobile"><PanelLeftClose size={18} /></span>
            <span className="show-mobile"><X size={18} /></span>
          </button>
        </div>

        <div className="sidebar__section">
          <div className="sidebar__label-row">
            <span className="sidebar__label">Workshop Gems</span>
            <button
              type="button"
              className="sidebar__export-btn"
              onClick={onOpenGemsModal}
              title="Manage or create custom Gems"
            >
              <Gem size={12} />
              <span>All Gems</span>
            </button>
          </div>
          <div className="sidebar__categories">
            {gems.slice(0, 4).map((gem) => (
              <button
                key={gem.id}
                type="button"
                className={`sidebar__cat-pill ${activeGemId === gem.id ? 'is-active' : ''}`}
                onClick={() => onSelectGem(gem.id)}
                title={gem.tagline}
              >
                <span>{gem.emoji}</span>
                <span>{gem.name.split(' ')[0]}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="sidebar__section">
          <div className="sidebar__label-row">
            <span className="sidebar__label">Projects</span>
            <button
              type="button"
              className="sidebar__export-btn"
              onClick={onOpenNewProject}
              title="Create new project workspace"
            >
              <FolderPlus size={12} />
              <span>New</span>
            </button>
          </div>
          <div className="sidebar__categories">
            {projects.map((proj) => (
              <div
                key={proj.id}
                className={`sidebar__project-pill ${activeProjectId === proj.id ? 'is-active' : ''}`}
              >
                <button
                  type="button"
                  className="sidebar__project-pill-btn"
                  onClick={() => onSelectProject(proj.id)}
                  title={proj.instructions || proj.name}
                >
                  <span>{proj.emoji}</span>
                  <span>{proj.name}</span>
                </button>
                {!proj.builtIn && onDeleteProject && (
                  <button
                    type="button"
                    className="sidebar__project-del-btn"
                    onClick={() => onDeleteProject(proj.id)}
                    aria-label={`Delete project ${proj.name}`}
                    title={`Delete project ${proj.name}`}
                  >
                    <X size={11} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="sidebar__section sidebar__history-wrap">
          <div className="sidebar__label-row">
            <span className="sidebar__label">Recent Wishes ({scopedThreads.length})</span>
            {activeThreadId && (
              <button
                type="button"
                className="sidebar__export-btn"
                onClick={onExportActiveThread}
                title="Export active chat as Markdown"
              >
                <FileDown size={13} />
                <span>Export</span>
              </button>
            )}
          </div>

          {scopedThreads.length > 0 && (
            <div className="sidebar__search">
              <Search size={14} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search wishes..."
                aria-label="Search recent wishes"
              />
            </div>
          )}

          <div className="sidebar__history">
            {filteredThreads.length === 0 ? (
              <div className="sidebar__empty">
                <Sparkles size={16} />
                <span>
                  {scopedThreads.length === 0
                    ? 'Wishes in this project appear here.'
                    : 'No matching wishes found.'}
                </span>
              </div>
            ) : (
              filteredThreads.map((thread) => (
                <div
                  key={thread.id}
                  className={`sidebar__thread ${thread.id === activeThreadId ? 'is-active' : ''}`}
                >
                  <button
                    type="button"
                    className="sidebar__thread-btn"
                    onClick={() => {
                      onSelectThread(thread.id);
                      if (window.innerWidth < 960) onClose();
                    }}
                  >
                    <MessageSquare size={15} className="sidebar__thread-icon" />
                    <span className="sidebar__thread-title">{thread.title || 'New Holiday Wish'}</span>
                  </button>

                  <button
                    type="button"
                    className={`sidebar__thread-pin ${thread.pinned ? 'is-pinned' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onTogglePinThread(thread.id);
                    }}
                    aria-label={thread.pinned ? 'Unpin wish' : 'Pin wish'}
                    title={thread.pinned ? 'Unpin' : 'Pin favorite wish'}
                  >
                    <Pin size={13} />
                  </button>

                  <button
                    type="button"
                    className="sidebar__thread-del"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteThread(thread.id);
                    }}
                    aria-label={`Delete ${thread.title}`}
                    title="Delete wish chat"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="sidebar__footer">
          <button
            type="button"
            className="sidebar__footer-btn"
            onClick={() => onOpenSettings('models')}
          >
            <Settings size={16} />
            <div className="sidebar__footer-text">
              <span>AI, Voice &amp; Dev Studio</span>
              <small className={hasValidConnection ? 'status-ok' : 'status-warn'}>
                <span className={`status-dot ${hasValidConnection ? 'ok' : 'warn'}`} />
                {hasValidConnection ? `${activeProvider.name} Ready` : 'Configure API / Ollama'}
              </small>
            </div>
          </button>

          <button
            type="button"
            className="sidebar__footer-btn"
            onClick={onOpenAbout}
          >
            <Heart size={16} className="heart-accent" />
            <div className="sidebar__footer-text">
              <span>About &amp; Atharva Tribute</span>
              <small>atharvauniversity.org</small>
            </div>
          </button>
        </div>
      </aside>
    </>
  );
}
