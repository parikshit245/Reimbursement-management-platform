import { useState, useEffect } from 'react';
import { sharedAPI, workflowAPI, expenseAPI } from '../services/api';
import { X, Info, Upload } from 'lucide-react';
import toast from 'react-hot-toast';

const ExpenseForm = ({ onSuccess, onClose }) => {
  const [categories, setCategories] = useState([]);
  const [workflows, setWorkflows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    amount: '',
    currency: 'USD',
    category_id: '',
    description: '',
    receipt_url: '',
    expense_date: new Date().toISOString().split('T')[0],
    workflow_id: '',
  });

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image must be smaller than 5MB');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => setForm(f => ({ ...f, receipt_url: reader.result }));
      reader.readAsDataURL(file);
    } else {
      setForm(f => ({ ...f, receipt_url: '' }));
    }
  };

  useEffect(() => {
    sharedAPI.getCategories().then(r => setCategories(r.data.data.categories));
    workflowAPI.getAll({ limit: 50 }).then(r => setWorkflows(r.data.data));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = { ...form, amount: parseFloat(form.amount) };
      if (!payload.workflow_id) delete payload.workflow_id;
      await expenseAPI.create(payload);
      toast.success('Expense submitted successfully!');
      onSuccess?.();
      onClose?.();
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to submit expense');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }} onClick={onClose} />

      <div className="glass-card animate-slide-up" style={{ position: 'relative', width: '100%', maxWidth: '480px', padding: '1.75rem', zIndex: 1, maxHeight: '90vh', overflowY: 'auto' }}>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
          <h2 style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--text-primary)' }}>Submit Expense</h2>
          <button
            onClick={onClose}
            style={{ width: '30px', height: '30px', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--bg-tertiary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}
          >
            <X size={14} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

          {/* Amount + Currency row */}
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.75rem' }}>
            <div>
              <label className="label">Amount *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="input-field"
                placeholder="0.00"
                value={form.amount}
                onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="label">Currency</label>
              <select
                className="input-field"
                value={form.currency}
                onChange={e => setForm(f => ({ ...f, currency: e.target.value }))}
              >
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
                <option value="INR">INR</option>
              </select>
            </div>
          </div>

          <div>
            <label className="label">Category *</label>
            <select
              className="input-field"
              value={form.category_id}
              onChange={e => setForm(f => ({ ...f, category_id: e.target.value }))}
              required
            >
              <option value="">Select category</option>
              {categories.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Date *</label>
            <input
              type="date"
              className="input-field"
              value={form.expense_date}
              onChange={e => setForm(f => ({ ...f, expense_date: e.target.value }))}
              required
            />
          </div>

          <div>
            <label className="label">Description</label>
            <textarea
              className="input-field"
              style={{ resize: 'none', height: '76px' }}
              placeholder="Describe the expense..."
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
            />
          </div>

          {/* Receipt upload */}
          <div>
            <label className="label">Receipt Image (Optional)</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <label style={{
                flex: 1, display: 'flex', alignItems: 'center', gap: '0.5rem',
                padding: '0.65rem 1rem', borderRadius: '0.625rem',
                border: '1px dashed var(--border)', background: 'var(--input-bg)',
                cursor: 'pointer', fontSize: '0.8125rem', color: 'var(--text-muted)',
                transition: 'border-color 0.2s',
              }}
                onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border-hover)'}
                onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
              >
                <Upload size={14} />
                {form.receipt_url ? 'Replace image' : 'Upload receipt'}
                <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFileChange} />
              </label>
              {form.receipt_url && (
                <div style={{ width: '40px', height: '40px', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border)', flexShrink: 0 }}>
                  <img src={form.receipt_url} alt="Receipt preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="label">Workflow (Optional)</label>
            <select
              className="input-field"
              value={form.workflow_id}
              onChange={e => setForm(f => ({ ...f, workflow_id: e.target.value }))}
            >
              <option value="">Use default workflow</option>
              {workflows?.map?.(w => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
            <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.375rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <Info size={10} />
              Leave blank to use the company default workflow
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', paddingTop: '0.5rem' }}>
            <button type="button" onClick={onClose} className="btn-secondary" style={{ flex: 1, justifyContent: 'center' }}>Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary" style={{ flex: 1, justifyContent: 'center' }}>
              {loading
                ? <><div style={{ width: '14px', height: '14px', border: '2px solid rgba(0,0,0,0.2)', borderTopColor: 'var(--btn-primary-text)', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} /> Submitting...</>
                : 'Submit Expense'
              }
            </button>
          </div>
        </form>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
};

export default ExpenseForm;
