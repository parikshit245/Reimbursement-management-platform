import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { expenseAPI } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import ApprovalTimeline from '../components/ApprovalTimeline';
import { ArrowLeft, DollarSign, Calendar, Tag, FileText, User, Layers, Image as ImageIcon } from 'lucide-react';
import { format } from 'date-fns';

const InfoRow = ({ icon: Icon, label, value }) => (
  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', padding: '0.75rem 0', borderBottom: '1px solid var(--border)' }}>
    <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'var(--bg-tertiary)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <Icon size={14} style={{ color: 'var(--text-muted)' }} />
    </div>
    <div>
      <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</p>
      <p style={{ fontSize: '0.875rem', color: 'var(--text-primary)', fontWeight: 500, marginTop: '0.125rem' }}>{value || '—'}</p>
    </div>
  </div>
);

const ExpenseDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [expense, setExpense] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    expenseAPI.getById(id).then(res => {
      setExpense(res.data.data.expense);
    }).catch(err => {
      setError(err.response?.data?.error?.message || 'Failed to load expense');
    }).finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="animate-fade-in">
        <div style={{ height: '32px', width: '120px', background: 'var(--bg-hover)', borderRadius: '8px', animation: 'pulse 1.5s infinite', marginBottom: '2rem' }} />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1.5rem' }}>
          <div className="glass-card" style={{ height: '280px', animation: 'pulse 1.5s infinite' }} />
          <div className="glass-card" style={{ height: '280px', animation: 'pulse 1.5s infinite' }} />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ textAlign: 'center', padding: '5rem 0' }}>
        <p style={{ color: '#ef4444', marginBottom: '1rem' }}>{error}</p>
        <button onClick={() => navigate(-1)} className="btn-secondary">Go Back</button>
      </div>
    );
  }

  if (!expense) return null;

  const glowStyle =
    expense.status === 'APPROVED' ? { boxShadow: '0 0 24px rgba(34,197,94,0.12)' } :
    expense.status === 'REJECTED' ? { boxShadow: '0 0 24px rgba(239,68,68,0.12)' } : {};

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
        <button
          onClick={() => navigate(-1)}
          className="btn-secondary"
          style={{ width: '36px', height: '36px', padding: 0, justifyContent: 'center', borderRadius: '10px', flexShrink: 0 }}
        >
          <ArrowLeft size={15} />
        </button>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <h1 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>Expense Details</h1>
            <StatusBadge status={expense.status} />
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '0.125rem' }}>ID: {expense.id}</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1.5rem' }}>
        {/* Left col */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

          {/* Amount highlight */}
          <div className="glass-card" style={{ padding: '1.75rem', textAlign: 'center', ...glowStyle }}>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8125rem', marginBottom: '0.5rem' }}>Amount</p>
            <p style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.04em', lineHeight: 1 }}>
              ${parseFloat(expense.amount).toFixed(2)}
            </p>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8125rem', marginTop: '0.375rem' }}>{expense.currency}</p>
            <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
              <StatusBadge status={expense.status} />
            </div>
          </div>

          {/* Info */}
          <div className="glass-card" style={{ padding: '1.25rem' }}>
            <h3 style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.9rem', marginBottom: '0.25rem' }}>Expense Info</h3>
            <InfoRow icon={User}     label="Submitted by" value={expense.submitter_name} />
            <InfoRow icon={Tag}      label="Category"     value={expense.category_name} />
            <InfoRow icon={Calendar} label="Date"         value={expense.expense_date ? format(new Date(expense.expense_date), 'MMM d, yyyy') : '—'} />
            <InfoRow icon={Layers}   label="Workflow"     value={expense.workflow_name} />
            <InfoRow icon={FileText} label="Description"  value={expense.description} />
            <InfoRow icon={DollarSign} label="Step"       value={`Step ${expense.current_step_order}`} />
          </div>

          {/* Receipt */}
          {expense.receipt_url && (
            <div className="glass-card" style={{ padding: '1.25rem' }}>
              <h3 style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.9rem', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ImageIcon size={14} style={{ color: 'var(--text-muted)' }} />
                Receipt
              </h3>
              <a href={expense.receipt_url} target="_blank" rel="noopener noreferrer" style={{ display: 'block', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--border)', transition: 'border-color 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border-hover)'}
                onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
              >
                <img src={expense.receipt_url} alt="Expense Receipt" style={{ width: '100%', height: 'auto', objectFit: 'cover', maxHeight: '200px', display: 'block' }} />
              </a>
            </div>
          )}
        </div>

        {/* Right col: Timeline */}
        <div>
          <ApprovalTimeline
            steps={expense.steps || []}
            auditLogs={expense.audit_logs || []}
            currentStepOrder={expense.current_step_order}
          />
        </div>
      </div>
    </div>
  );
};

export default ExpenseDetail;
