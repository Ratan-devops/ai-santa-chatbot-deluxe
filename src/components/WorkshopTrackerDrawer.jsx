import { useState } from 'react';
import { X, Plus, Trash2, CheckSquare, Square, Gift, Sparkles } from 'lucide-react';

export default function WorkshopTrackerDrawer({
  isOpen,
  onClose,
  items,
  budgetLimit,
  onChangeBudgetLimit,
  onAddItem,
  onToggleItem,
  onRemoveItem,
  onAskSantaOptimize,
}) {
  const [title, setTitle] = useState('');
  const [cost, setCost] = useState('');

  if (!isOpen) return null;

  const totalCost = items.reduce((sum, item) => sum + (Number(item.cost) || 0), 0);
  const completedCount = items.filter((i) => i.done).length;
  const pct = budgetLimit > 0 ? Math.min(100, Math.round((totalCost / budgetLimit) * 100)) : 0;
  const overBudget = budgetLimit > 0 && totalCost > budgetLimit;

  const handleAdd = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddItem({
      id: `item-${Date.now()}`,
      title: title.trim(),
      cost: Number(cost) || 0,
      done: false,
    });
    setTitle('');
    setCost('');
  };

  return (
    <div className="modal-overlay modal-overlay--drawer" role="dialog" aria-modal="true" aria-label="Santa Workshop Budget and Task Tracker">
      <div className="tracker-drawer">
        <div className="modal-card__head">
          <div className="modal-card__title-wrap">
            <Gift size={18} className="accent-gold" />
            <h2>Workshop Gift &amp; Task List</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close tracker">
            <X size={18} />
          </button>
        </div>

        <div className="tracker-drawer__body">
          <div className="budget-meter-card">
            <div className="budget-meter-card__top">
              <div>
                <small>Planned Total</small>
                <div className={`budget-total ${overBudget ? 'is-over' : ''}`}>
                  ₹{totalCost.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="budget-cap-box">
                <label htmlFor="budget-cap">Budget Cap (₹)</label>
                <input
                  id="budget-cap"
                  type="number"
                  min={0}
                  value={budgetLimit}
                  onChange={(e) => onChangeBudgetLimit(Number(e.target.value) || 0)}
                />
              </div>
            </div>

            <div className="budget-bar">
              <div
                className={`budget-bar__fill ${overBudget ? 'is-over' : ''}`}
                style={{ width: `${pct}%` }}
              />
            </div>

            <div className="budget-meter-card__foot">
              <span>{completedCount}/{items.length} done</span>
              <span>
                {overBudget
                  ? `Over budget by ₹${(totalCost - budgetLimit).toLocaleString('en-IN')}`
                  : `₹${Math.max(0, budgetLimit - totalCost).toLocaleString('en-IN')} remaining`}
              </span>
            </div>
          </div>

          <form onSubmit={handleAdd} className="tracker-add-form">
            <input
              type="text"
              className="field-input"
              placeholder="Gift, task, or study milestone..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <input
              type="number"
              min={0}
              className="field-input tracker-cost-input"
              placeholder="₹ Cost"
              value={cost}
              onChange={(e) => setCost(e.target.value)}
            />
            <button type="submit" className="btn-primary tracker-add-btn" aria-label="Add item">
              <Plus size={16} />
            </button>
          </form>

          <div className="tracker-list">
            {items.length === 0 ? (
              <div className="sidebar__empty">
                <Sparkles size={16} />
                <span>Add gifts or tasks here, then ask AI Santa to optimize your budget!</span>
              </div>
            ) : (
              items.map((item) => (
                <div key={item.id} className={`tracker-item ${item.done ? 'is-done' : ''}`}>
                  <button
                    type="button"
                    className="tracker-item__check"
                    onClick={() => onToggleItem(item.id)}
                    aria-label="Toggle completed"
                  >
                    {item.done ? <CheckSquare size={17} /> : <Square size={17} />}
                  </button>
                  <span className="tracker-item__title">{item.title}</span>
                  {item.cost > 0 && (
                    <span className="tracker-item__cost">₹{item.cost.toLocaleString('en-IN')}</span>
                  )}
                  <button
                    type="button"
                    className="tracker-item__del"
                    onClick={() => onRemoveItem(item.id)}
                    aria-label="Delete item"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="tracker-drawer__foot">
          <button
            type="button"
            className="btn-primary tracker-optimize-btn"
            disabled={items.length === 0}
            onClick={() => {
              onAskSantaOptimize(items, budgetLimit);
              onClose();
            }}
          >
            <Sparkles size={15} />
            <span>Ask AI Santa to Optimize This List</span>
          </button>
        </div>
      </div>
    </div>
  );
}
