import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { approvalAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import { CheckCircle, XCircle, ExternalLink, MessageSquare, X, Clock } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const ActionModal = ({ expense, action, onClose, onSuccess }) => {
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAction = async () => {
    setLoading(true);
    try {
      if (action === 'approve') {
        await approvalAPI.approve(expense.id, { comment });
        toast.success('Expense approved!');
      } else {
        await approvalAPI.reject(expense.id, { comment });
        toast.success('Expense rejected');
      }
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Action failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }} onClick={onClose} />
      <div className="glass-card animate-slide-up" style={{ position: 'relative', width: '100%', maxWidth: '420px', padding: '1.75rem', zIndex: 1 }}>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <h3 style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '1rem' }}>
            {action === 'approve' ? '✅ Approve Expense' : '❌ Reject Expense'}
          </h3>
          <button onClick={onClose} style={{ width: '28px', height: '28px', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--bg-tertiary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
            <X size={14} />
          </button>
        </div>

        <div style={{ background: 'var(--bg-tertiary)', borderRadius: '10px', padding: '1rem', marginBottom: '1.25rem', border: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <p style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.9rem' }}>{expense.submitter_name}</p>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>{expense.category_name}</p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <p style={{ fontSize: '1.125rem', fontWeight: 800, color: 'var(--text-primary)' }}>${parseFloat(expense.amount).toFixed(2)}</p>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{expense.currency}</p>
            </div>
          </div>
          {expense.description && (
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem', fontStyle: 'italic' }}>"{expense.description}"</p>
          )}
        </div>

        <div style={{ marginBottom: '1.25rem' }}>
          <label className="label" style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
            <MessageSquare size={12} />
            Comment {action === 'reject' ? '(recommended)' : '(optional)'}
          </label>
          <textarea
            className="input-field"
            style={{ resize: 'none', height: '80px' }}
            placeholder={action === 'reject' ? 'Reason for rejection...' : 'Add a note...'}
            value={comment}
            onChange={e => setComment(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button onClick={onClose} className="btn-secondary" style={{ flex: 1, justifyContent: 'center' }}>Cancel</button>
          <button
            onClick={handleAction}
            disabled={loading}
            className={action === 'approve' ? 'btn-success' : 'btn-danger'}
            style={{ flex: 1, justifyContent: 'center' }}
          >
            {loading ? 'Processing...' : action === 'approve' ? 'Confirm Approve' : 'Confirm Reject'}
          </button>
        </div>
      </div>
    </div>
  );
};

const ManagerDashboard = () => {
  const { user } = useAuth();
  const [pendingExpenses, setPendingExpenses] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(true);
  const [actionModal, setActionModal] = useState(null);
  const [page, setPage] = useState(1);

  const fetchPending = useCallback(async () => {
    setLoading(true);
    try {
      const res = await approvalAPI.getPending({ page, limit: 10 });
      setPendingExpenses(res.data.data);
      setPagination(res.data.pagination);
    } catch { /* handled */ }
    finally { setLoading(false); }
  }, [page]);

  useEffect(() => { fetchPending(); }, [fetchPending]);

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.03em' }}>Approval Queue</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.25rem' }}>Review and action pending expense requests</p>
        </div>
        <div className="glass-card" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem' }}>
          <Clock size={15} style={{ color: '#f59e0b' }} />
          <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>{pagination.total || 0} pending</span>
        </div>
      </div>

      <div className="table-container">
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              {['Employee', 'Category', 'Amount', 'Date', 'Step', 'Actions'].map(h => (
                <th key={h} className="table-header">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              [...Array(5)].map((_, i) => (
                <tr key={i} className="table-row">
                  {[...Array(6)].map((_, j) => (
                    <td key={j} className="table-cell">
                      <div style={{ height: '18px', background: 'var(--bg-hover)', borderRadius: '6px', animation: 'pulse 1.5s infinite' }} />
                    </td>
                  ))}
                </tr>
              ))
            ) : pendingExpenses.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '4rem 1rem' }}>
                  <CheckCircle size={40} style={{ color: '#22c55e', opacity: 0.4, margin: '0 auto 0.75rem', display: 'block' }} />
                  <p style={{ color: 'var(--text-secondary)', fontWeight: 600, marginBottom: '0.25rem' }}>All caught up!</p>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>No pending approvals</p>
                </td>
              </tr>
            ) : (
              pendingExpenses.map(expense => (
                <tr key={expense.id} className="table-row">
                  <td className="table-cell">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                      <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--accent-subtle)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-primary)', flexShrink: 0 }}>
                        {expense.submitter_name?.[0]?.toUpperCase()}
                      </div>
                      <div>
                        <p style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.8125rem' }}>{expense.submitter_name}</p>
                        <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{expense.submitter_email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="table-cell">
                    <span style={{ padding: '0.2rem 0.6rem', background: 'var(--bg-hover)', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
                      {expense.category_name}
                    </span>
                  </td>
                  <td className="table-cell">
                    <span style={{ fontWeight: 800, color: 'var(--text-primary)', fontSize: '0.875rem' }}>${parseFloat(expense.amount).toFixed(2)}</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem', marginLeft: '4px' }}>{expense.currency}</span>
                  </td>
                  <td className="table-cell" style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                    {format(new Date(expense.expense_date || expense.created_at), 'MMM d, yyyy')}
                  </td>
                  <td className="table-cell">
                    <span className="badge-pending">Step {expense.pending_step_order}</span>
                  </td>
                  <td className="table-cell">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                      <button
                        onClick={() => setActionModal({ expense, action: 'approve' })}
                        className="btn-success"
                        id={`approve-${expense.id}`}
                        style={{ fontSize: '0.75rem', padding: '0.35rem 0.7rem' }}
                      >
                        <CheckCircle size={13} />
                        Approve
                      </button>
                      <button
                        onClick={() => setActionModal({ expense, action: 'reject' })}
                        className="btn-danger"
                        id={`reject-${expense.id}`}
                        style={{ fontSize: '0.75rem', padding: '0.35rem 0.7rem' }}
                      >
                        <XCircle size={13} />
                        Reject
                      </button>
                      <Link
                        to={`/expenses/${expense.id}`}
                        style={{ width: '30px', height: '30px', borderRadius: '6px', background: 'var(--bg-tertiary)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', transition: 'all 0.15s', textDecoration: 'none' }}
                        onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg-hover)'; e.currentTarget.style.color = 'var(--text-primary)'; }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'var(--bg-tertiary)'; e.currentTarget.style.color = 'var(--text-muted)'; }}
                      >
                        <ExternalLink size={12} />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))
            )}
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

      {actionModal && (
        <ActionModal
          expense={actionModal.expense}
          action={actionModal.action}
          onClose={() => setActionModal(null)}
          onSuccess={fetchPending}
        />
      )}
    </div>
  );
};

export default ManagerDashboard;
