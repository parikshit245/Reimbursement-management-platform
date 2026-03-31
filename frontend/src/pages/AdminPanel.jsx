import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { expenseAPI, workflowAPI, adminAPI, sharedAPI } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import { GitBranch, FileText, Plus, Trash2, X, ExternalLink, Shield, Users } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

/* ──────────────────────────────────────────
   Shared modal backdrop + container
────────────────────────────────────────── */
const Modal = ({ onClose, children, maxWidth = '440px' }) => (
  <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
    <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }} onClick={onClose} />
    <div className="glass-card animate-slide-up" style={{ position: 'relative', width: '100%', maxWidth, padding: '1.75rem', zIndex: 1, maxHeight: '90vh', overflowY: 'auto' }}>
      {children}
    </div>
  </div>
);

const ModalHeader = ({ title, onClose }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
    <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>{title}</h3>
    <button onClick={onClose} style={{ width: '28px', height: '28px', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--bg-tertiary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
      <X size={14} />
    </button>
  </div>
);

const FilterBtn = ({ active, onClick, label }) => (
  <button onClick={onClick} style={{
    fontSize: '0.7rem', padding: '0.25rem 0.625rem', borderRadius: '6px', fontWeight: 600, cursor: 'pointer',
    background: active ? 'var(--link-active-bg)' : 'transparent',
    color: active ? 'var(--text-primary)' : 'var(--text-muted)',
    border: active ? '1px solid var(--border)' : '1px solid transparent',
    transition: 'all 0.15s',
  }}>{label}</button>
);

/* ──────────────────────────────────────────
   Workflow Builder
────────────────────────────────────────── */
const WorkflowBuilder = ({ onSuccess }) => {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({
    name: '', is_default: false,
    steps: [{ step_order: 1, rule_type: 'PERCENTAGE', is_manager_step: false, approver_ids: [], rule_value: { threshold: 1.0 } }],
  });
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    sharedAPI.getUsers({ limit: 100 }).then(r => setUsers(r.data.data || []));
  }, []);

  const addStep = () => setForm(f => ({
    ...f, steps: [...f.steps, { step_order: f.steps.length + 1, rule_type: 'PERCENTAGE', is_manager_step: false, approver_ids: [], rule_value: { threshold: 1.0 } }]
  }));

  const removeStep = (idx) => setForm(f => ({
    ...f, steps: f.steps.filter((_, i) => i !== idx).map((s, i) => ({ ...s, step_order: i + 1 }))
  }));

  const updateStep = (idx, update) => setForm(f => ({
    ...f, steps: f.steps.map((s, i) => i === idx ? { ...s, ...update } : s)
  }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        ...form,
        steps: form.steps.map(step => ({
          ...step,
          rule_value: step.rule_type === 'PERCENTAGE'
            ? { threshold: parseFloat(step.rule_value.threshold || 1.0) }
            : step.rule_type === 'SPECIFIC'
            ? { required_user_id: step.rule_value.required_user_id }
            : { threshold: parseFloat(step.rule_value.threshold || 0.5), required_user_id: step.rule_value.required_user_id }
        }))
      };
      await workflowAPI.create(payload);
      toast.success('Workflow created!');
      setShowForm(false);
      onSuccess?.();
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to create workflow');
    } finally { setLoading(false); }
  };

  if (!showForm) {
    return (
      <button onClick={() => setShowForm(true)} className="btn-primary" id="create-workflow-btn">
        <Plus size={14} /> Create Workflow
      </button>
    );
  }

  return (
    <Modal onClose={() => setShowForm(false)} maxWidth="640px">
      <ModalHeader title="Create Workflow Template" onClose={() => setShowForm(false)} />
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
          <div>
            <label className="label">Workflow Name *</label>
            <input className="input-field" placeholder="e.g. Standard Approval" value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer', padding: '0.7rem 1rem', background: 'var(--bg-tertiary)', borderRadius: '0.625rem', border: '1px solid var(--border)', width: '100%' }}>
              <input type="checkbox" style={{ width: '16px', height: '16px' }} checked={form.is_default}
                onChange={e => setForm(f => ({ ...f, is_default: e.target.checked }))} />
              <div>
                <p style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-primary)' }}>Set as Default</p>
                <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Used for new expenses</p>
              </div>
            </label>
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <h4 style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.9rem' }}>Approval Steps</h4>
            <button type="button" onClick={addStep} className="btn-secondary" style={{ fontSize: '0.75rem', padding: '0.35rem 0.75rem' }}>
              <Plus size={12} /> Add Step
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {form.steps.map((step, idx) => (
              <div key={idx} style={{ background: 'var(--bg-tertiary)', borderRadius: '10px', padding: '1rem', border: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{ width: '22px', height: '22px', borderRadius: '50%', background: 'var(--accent-subtle)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                      {step.step_order}
                    </div>
                    <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-primary)' }}>Step {step.step_order}</span>
                    {step.is_manager_step && <span style={{ fontSize: '0.65rem', padding: '0.1rem 0.5rem', background: 'rgba(139,92,246,0.12)', color: '#a78bfa', border: '1px solid rgba(139,92,246,0.25)', borderRadius: '99px', fontWeight: 600 }}>Manager Auto-Select</span>}
                  </div>
                  {form.steps.length > 1 && (
                    <button type="button" onClick={() => removeStep(idx)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '0.25rem' }}
                      onMouseEnter={e => e.currentTarget.style.color = '#ef4444'}
                      onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
                    ><Trash2 size={14} /></button>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.625rem', marginBottom: '0.625rem' }}>
                  <div>
                    <label className="label" style={{ fontSize: '0.7rem' }}>Rule Type</label>
                    <select className="input-field" style={{ fontSize: '0.8125rem' }} value={step.rule_type}
                      onChange={e => updateStep(idx, { rule_type: e.target.value, rule_value: {} })}>
                      <option value="PERCENTAGE">Percentage</option>
                      <option value="SPECIFIC">Specific User</option>
                      <option value="HYBRID">Hybrid (Either)</option>
                    </select>
                  </div>
                  {(step.rule_type === 'PERCENTAGE' || step.rule_type === 'HYBRID') && (
                    <div>
                      <label className="label" style={{ fontSize: '0.7rem' }}>Approval Threshold</label>
                      <select className="input-field" style={{ fontSize: '0.8125rem' }} value={step.rule_value.threshold || 1.0}
                        onChange={e => updateStep(idx, { rule_value: { ...step.rule_value, threshold: parseFloat(e.target.value) } })}>
                        <option value={0.5}>50% of approvers</option>
                        <option value={0.75}>75% of approvers</option>
                        <option value={1.0}>100% (all approvers)</option>
                      </select>
                    </div>
                  )}
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                  <input type="checkbox" style={{ width: '14px', height: '14px' }} checked={step.is_manager_step}
                    onChange={e => updateStep(idx, { is_manager_step: e.target.checked, approver_ids: [] })} />
                  Manager Step (auto-assigns employee's manager)
                </label>

                {!step.is_manager_step && step.rule_type !== 'SPECIFIC' && (
                  <div>
                    <label className="label" style={{ fontSize: '0.7rem' }}>Approvers</label>
                    <select className="input-field" style={{ fontSize: '0.8125rem' }} multiple value={step.approver_ids}
                      onChange={e => updateStep(idx, { approver_ids: Array.from(e.target.selectedOptions, o => o.value) })}
                      size={Math.min(4, users.length)}>
                      {users.map(u => <option key={u.id} value={u.id}>{u.full_name} ({u.role})</option>)}
                    </select>
                    <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Hold Ctrl/Cmd to select multiple</p>
                  </div>
                )}

                {(step.rule_type === 'SPECIFIC' || step.rule_type === 'HYBRID') && !step.is_manager_step && (
                  <div>
                    <label className="label" style={{ fontSize: '0.7rem' }}>Required Specific User</label>
                    <select className="input-field" style={{ fontSize: '0.8125rem' }} value={step.rule_value.required_user_id || ''}
                      onChange={e => updateStep(idx, { rule_value: { ...step.rule_value, required_user_id: e.target.value } })}>
                      <option value="">Select user...</option>
                      {users.map(u => <option key={u.id} value={u.id}>{u.full_name} ({u.role})</option>)}
                    </select>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button type="button" onClick={() => setShowForm(false)} className="btn-secondary" style={{ flex: 1, justifyContent: 'center' }}>Cancel</button>
          <button type="submit" disabled={loading} className="btn-primary" style={{ flex: 1, justifyContent: 'center' }}>
            {loading ? 'Creating...' : 'Create Workflow'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

/* ──────────────────────────────────────────
   User Manager
────────────────────────────────────────── */
const UserManager = () => {
  const [users, setUsers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ full_name: '', email: '', password: '', role: 'EMPLOYEE', manager_id: '' });
  const [loading, setLoading] = useState(false);

  const fetchUsers = useCallback(async () => {
    try { const res = await adminAPI.getUsers({ limit: 50 }); setUsers(res.data.data || []); } catch {}
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = { ...form };
      if (!payload.manager_id) delete payload.manager_id;
      await adminAPI.createUser(payload);
      toast.success('User created!');
      setShowForm(false);
      setForm({ full_name: '', email: '', password: '', role: 'EMPLOYEE', manager_id: '' });
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to create user');
    } finally { setLoading(false); }
  };

  const roleStyle = (role) => {
    const map = {
      ADMIN:    { bg: 'rgba(139,92,246,0.1)', color: '#a78bfa', border: 'rgba(139,92,246,0.2)' },
      MANAGER:  { bg: 'rgba(59,130,246,0.1)',  color: '#60a5fa', border: 'rgba(59,130,246,0.2)' },
      EMPLOYEE: { bg: 'rgba(34,197,94,0.1)',   color: '#4ade80', border: 'rgba(34,197,94,0.2)' },
    };
    const c = map[role] || map.EMPLOYEE;
    return { background: c.bg, color: c.color, border: `1px solid ${c.border}`, padding: '0.15rem 0.6rem', borderRadius: '6px', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' };
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <h3 className="section-title">Team Members</h3>
        <button onClick={() => setShowForm(true)} className="btn-primary" style={{ fontSize: '0.8125rem', padding: '0.5rem 1rem' }} id="create-user-btn">
          <Plus size={13} /> Add User
        </button>
      </div>

      <div className="table-container">
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              {['Name', 'Role', 'Manager', 'Joined'].map(h => <th key={h} className="table-header">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {users.map(user => (
              <tr key={user.id} className="table-row">
                <td className="table-cell">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--accent-subtle)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-primary)', flexShrink: 0 }}>
                      {user.full_name?.[0]?.toUpperCase()}
                    </div>
                    <div>
                      <p style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.8125rem' }}>{user.full_name}</p>
                      <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{user.email}</p>
                    </div>
                  </div>
                </td>
                <td className="table-cell"><span style={roleStyle(user.role)}>{user.role}</span></td>
                <td className="table-cell" style={{ color: 'var(--text-muted)', fontSize: '0.8125rem' }}>{user.manager_name || '—'}</td>
                <td className="table-cell" style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{format(new Date(user.created_at), 'MMM d, yyyy')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showForm && (
        <Modal onClose={() => setShowForm(false)}>
          <ModalHeader title="Add Team Member" onClose={() => setShowForm(false)} />
          <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div><label className="label">Full Name *</label><input className="input-field" placeholder="John Doe" value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} required /></div>
            <div><label className="label">Email *</label><input type="email" className="input-field" placeholder="john@company.com" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required /></div>
            <div><label className="label">Password *</label><input type="password" className="input-field" placeholder="Min. 8 characters" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required minLength={8} /></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div>
                <label className="label">Role *</label>
                <select className="input-field" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
                  <option value="EMPLOYEE">Employee</option>
                  <option value="MANAGER">Manager</option>
                </select>
              </div>
              <div>
                <label className="label">Manager</label>
                <select className="input-field" value={form.manager_id} onChange={e => setForm(f => ({ ...f, manager_id: e.target.value }))}>
                  <option value="">None</option>
                  {users.filter(u => u.role === 'MANAGER' || u.role === 'ADMIN').map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
                </select>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button type="button" onClick={() => setShowForm(false)} className="btn-secondary" style={{ flex: 1, justifyContent: 'center' }}>Cancel</button>
              <button type="submit" disabled={loading} className="btn-primary" style={{ flex: 1, justifyContent: 'center' }}>{loading ? 'Creating...' : 'Create User'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

/* ──────────────────────────────────────────
   Workflows List
────────────────────────────────────────── */
const WorkflowsList = () => {
  const [workflows, setWorkflows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    setLoading(true);
    workflowAPI.getAll({ limit: 20 }).then(r => setWorkflows(r.data.data || [])).finally(() => setLoading(false));
  }, [refresh]);

  const handleDelete = async (id) => {
    if (!confirm('Delete this workflow?')) return;
    try { await workflowAPI.delete(id); toast.success('Workflow deleted'); setRefresh(r => r + 1); }
    catch { toast.error('Failed to delete workflow'); }
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <h3 className="section-title">Workflow Templates</h3>
        <WorkflowBuilder onSuccess={() => setRefresh(r => r + 1)} />
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {[...Array(3)].map((_, i) => <div key={i} className="glass-card" style={{ height: '80px', animation: 'pulse 1.5s infinite' }} />)}
        </div>
      ) : workflows.length === 0 ? (
        <div className="glass-card" style={{ padding: '3rem', textAlign: 'center' }}>
          <GitBranch size={36} style={{ color: 'var(--text-muted)', margin: '0 auto 0.75rem', display: 'block' }} />
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>No workflows yet. Create one to enable dynamic approvals.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {workflows.map(wf => (
            <div key={wf.id} className="glass-card-hover" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                    <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.9375rem' }}>{wf.name}</h4>
                    {wf.is_default && (
                      <span style={{ fontSize: '0.65rem', padding: '0.1rem 0.5rem', background: 'var(--accent-subtle)', color: 'var(--text-primary)', border: '1px solid var(--border)', borderRadius: '99px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Default</span>
                    )}
                  </div>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{wf.steps?.length || 0} steps · Created {format(new Date(wf.created_at), 'MMM d, yyyy')}</p>
                </div>
                <button onClick={() => handleDelete(wf.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '0.25rem', borderRadius: '6px', transition: 'color 0.15s' }}
                  onMouseEnter={e => e.currentTarget.style.color = '#ef4444'}
                  onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
                ><Trash2 size={15} /></button>
              </div>
              {wf.steps?.length > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.75rem', flexWrap: 'wrap' }}>
                  {wf.steps.map((step, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                      <span style={{ fontSize: '0.7rem', padding: '0.2rem 0.6rem', background: 'var(--bg-tertiary)', borderRadius: '6px', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
                        Step {step.step_order}: {step.rule_type}{step.is_manager_step ? ' (Manager)' : ''}
                      </span>
                      {i < wf.steps.length - 1 && <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>→</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ──────────────────────────────────────────
   All Expenses
────────────────────────────────────────── */
const AllExpenses = () => {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [override, setOverride] = useState(null);
  const [overrideForm, setOverrideForm] = useState({ action: 'APPROVE', comment: '' });
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});

  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await expenseAPI.getAll({ status: filter || undefined, page, limit: 15 });
      setExpenses(res.data.data);
      setPagination(res.data.pagination);
    } catch {} finally { setLoading(false); }
  }, [filter, page]);

  useEffect(() => { fetchExpenses(); }, [fetchExpenses]);

  const handleOverride = async () => {
    try {
      await adminAPI.overrideExpense(override.id, overrideForm);
      toast.success(`Expense ${overrideForm.action === 'APPROVE' ? 'approved' : 'rejected'}!`);
      setOverride(null);
      fetchExpenses();
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Override failed');
    }
  };

  const filters = ['', 'PENDING', 'APPROVED', 'REJECTED'];

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <h3 className="section-title">All Expenses</h3>
        <div style={{ display: 'flex', gap: '4px' }}>
          {filters.map(s => <FilterBtn key={s} active={filter === s} onClick={() => { setFilter(s); setPage(1); }} label={s || 'All'} />)}
        </div>
      </div>

      <div className="table-container">
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              {['Employee', 'Category', 'Amount', 'Workflow', 'Status', 'Actions'].map(h => <th key={h} className="table-header">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              [...Array(5)].map((_, i) => (
                <tr key={i} className="table-row">
                  {[...Array(6)].map((_, j) => <td key={j} className="table-cell"><div style={{ height: '16px', background: 'var(--bg-hover)', borderRadius: '4px', animation: 'pulse 1.5s infinite' }} /></td>)}
                </tr>
              ))
            ) : expenses.length === 0 ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>No expenses found</td></tr>
            ) : expenses.map(e => (
              <tr key={e.id} className="table-row">
                <td className="table-cell">
                  <p style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.8125rem' }}>{e.submitter_name}</p>
                  <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{e.submitter_email}</p>
                </td>
                <td className="table-cell" style={{ color: 'var(--text-muted)', fontSize: '0.8125rem' }}>{e.category_name}</td>
                <td className="table-cell"><span style={{ fontWeight: 800, color: 'var(--text-primary)', fontSize: '0.875rem' }}>${parseFloat(e.amount).toFixed(2)}</span></td>
                <td className="table-cell" style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{e.workflow_name || '—'}</td>
                <td className="table-cell"><StatusBadge status={e.status} /></td>
                <td className="table-cell">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                    {e.status === 'PENDING' && (
                      <button onClick={() => setOverride(e)} style={{ fontSize: '0.7rem', padding: '0.25rem 0.6rem', background: 'rgba(139,92,246,0.1)', color: '#a78bfa', border: '1px solid rgba(139,92,246,0.25)', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', fontWeight: 600, transition: 'background 0.15s' }}>
                        <Shield size={11} /> Override
                      </button>
                    )}
                    <Link to={`/expenses/${e.id}`} style={{ width: '28px', height: '28px', borderRadius: '6px', background: 'var(--bg-tertiary)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', textDecoration: 'none', transition: 'all 0.15s' }}
                      onMouseEnter={ev => { ev.currentTarget.style.background = 'var(--bg-hover)'; ev.currentTarget.style.color = 'var(--text-primary)'; }}
                      onMouseLeave={ev => { ev.currentTarget.style.background = 'var(--bg-tertiary)'; ev.currentTarget.style.color = 'var(--text-muted)'; }}
                    ><ExternalLink size={12} /></Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagination.totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem' }}>
          <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="btn-secondary" style={{ fontSize: '0.75rem', padding: '0.375rem 0.75rem' }}>Previous</button>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Page {page} of {pagination.totalPages}</span>
          <button disabled={page === pagination.totalPages} onClick={() => setPage(p => p + 1)} className="btn-secondary" style={{ fontSize: '0.75rem', padding: '0.375rem 0.75rem' }}>Next</button>
        </div>
      )}

      {override && (
        <Modal onClose={() => setOverride(null)}>
          <ModalHeader title={<><Shield size={15} style={{ color: '#a78bfa', display: 'inline', marginRight: '0.375rem' }} />Admin Override</>} onClose={() => setOverride(null)} />
          <div style={{ background: 'var(--bg-tertiary)', borderRadius: '10px', padding: '1rem', marginBottom: '1.25rem', border: '1px solid var(--border)' }}>
            <p style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.9rem' }}>{override.submitter_name}</p>
            <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginTop: '2px' }}>{override.category_name} — <span style={{ fontWeight: 800, color: 'var(--text-primary)' }}>${parseFloat(override.amount).toFixed(2)}</span></p>
          </div>
          <div style={{ marginBottom: '1rem' }}>
            <label className="label">Action</label>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              {['APPROVE', 'REJECT'].map(act => (
                <button key={act} onClick={() => setOverrideForm(f => ({ ...f, action: act }))}
                  style={{ flex: 1, padding: '0.6rem', borderRadius: '8px', border: '1px solid', fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer', transition: 'all 0.15s',
                    background: overrideForm.action === act
                      ? act === 'APPROVE' ? 'rgba(34,197,94,0.12)' : 'rgba(239,68,68,0.12)'
                      : 'var(--bg-tertiary)',
                    color: overrideForm.action === act
                      ? act === 'APPROVE' ? '#22c55e' : '#ef4444'
                      : 'var(--text-muted)',
                    borderColor: overrideForm.action === act
                      ? act === 'APPROVE' ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)'
                      : 'var(--border)',
                  }}
                >{act === 'APPROVE' ? '✅ Approve' : '❌ Reject'}</button>
              ))}
            </div>
          </div>
          <div style={{ marginBottom: '1rem' }}>
            <label className="label">Comment</label>
            <textarea className="input-field" style={{ resize: 'none', height: '64px' }} placeholder="Admin override reason..." value={overrideForm.comment} onChange={e => setOverrideForm(f => ({ ...f, comment: e.target.value }))} />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button onClick={() => setOverride(null)} className="btn-secondary" style={{ flex: 1, justifyContent: 'center' }}>Cancel</button>
            <button onClick={handleOverride} className="btn-primary" style={{ flex: 1, justifyContent: 'center' }}>Apply Override</button>
          </div>
        </Modal>
      )}
    </div>
  );
};

/* ──────────────────────────────────────────
   Main Admin Panel
────────────────────────────────────────── */
const TABS = [
  { id: 'workflows', label: 'Workflows', icon: GitBranch },
  { id: 'users',     label: 'Users',     icon: Users },
  { id: 'expenses',  label: 'All Expenses', icon: FileText },
];

const AdminPanel = () => {
  const [activeTab, setActiveTab] = useState('workflows');

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.03em' }}>Admin Panel</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.25rem' }}>Manage workflows, users, and all company expenses</p>
        </div>
        <div className="glass-card" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem', padding: '0.4rem 0.875rem', fontSize: '0.75rem', fontWeight: 600, color: '#a78bfa' }}>
          <Shield size={13} />
          Administrator
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '4px', padding: '4px', background: 'var(--bg-tertiary)', borderRadius: '12px', border: '1px solid var(--border)', marginBottom: '2rem', width: 'fit-content' }}>
        {TABS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              id={`tab-${id}`}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.5rem',
                padding: '0.55rem 1.125rem', borderRadius: '8px',
                fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer',
                border: 'none', transition: 'all 0.2s',
                background: isActive ? 'var(--bg-secondary)' : 'transparent',
                color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
                boxShadow: isActive ? 'var(--shadow-card)' : 'none',
              }}
            >
              <Icon size={15} />
              {label}
            </button>
          );
        })}
      </div>

      <div className="animate-fade-in">
        {activeTab === 'workflows' && <WorkflowsList />}
        {activeTab === 'users'     && <UserManager />}
        {activeTab === 'expenses'  && <AllExpenses />}
      </div>
    </div>
  );
};

export default AdminPanel;
