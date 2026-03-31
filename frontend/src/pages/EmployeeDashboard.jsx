import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { expenseAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import ExpenseForm from '../components/ExpenseForm';
import { Plus, FileText, DollarSign, Clock, CheckCircle, XCircle, TrendingUp, ExternalLink } from 'lucide-react';
import { format } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const iconColors = {
  blue:   { bg: 'rgba(99,102,241,0.12)', border: 'rgba(99,102,241,0.2)',  text: '#818cf8' },
  amber:  { bg: 'rgba(245,158,11,0.12)', border: 'rgba(245,158,11,0.2)', text: '#f59e0b' },
  green:  { bg: 'rgba(34,197,94,0.12)',  border: 'rgba(34,197,94,0.2)',   text: '#22c55e' },
  red:    { bg: 'rgba(239,68,68,0.12)',  border: 'rgba(239,68,68,0.2)',  text: '#ef4444' },
};

const StatCard = ({ title, value, icon: Icon, colorKey, subtitle }) => {
  const col = iconColors[colorKey] || iconColors.blue;
  return (
    <div className="stat-card" style={{ cursor: 'default' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8125rem', fontWeight: 500, marginBottom: '0.375rem' }}>{title}</p>
          <p style={{ fontSize: '1.75rem', fontWeight: 800, color: col.text, letterSpacing: '-0.03em', lineHeight: 1 }}>{value}</p>
          {subtitle && <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '0.25rem' }}>{subtitle}</p>}
        </div>
        <div style={{ width: '40px', height: '40px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: col.bg, border: `1px solid ${col.border}`, flexShrink: 0 }}>
          <Icon size={18} style={{ color: col.text }} />
        </div>
      </div>
    </div>
  );
};

const EmployeeDashboard = () => {
  const { user } = useAuth();
  const [expenses, setExpenses] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);

  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await expenseAPI.getMy({ status: filter || undefined, page, limit: 10 });
      setExpenses(res.data.data);
      setPagination(res.data.pagination);
    } catch {
      /* handled by interceptor */
    } finally {
      setLoading(false);
    }
  }, [filter, page]);

  useEffect(() => { fetchExpenses(); }, [fetchExpenses]);

  const stats = {
    total: expenses.length,
    pending: expenses.filter(e => e.status === 'PENDING').length,
    approved: expenses.filter(e => e.status === 'APPROVED').length,
    rejected: expenses.filter(e => e.status === 'REJECTED').length,
    totalAmount: expenses.reduce((s, e) => s + parseFloat(e.amount), 0),
  };

  const chartData = [
    { name: 'Pending',  value: stats.pending,  color: '#f59e0b' },
    { name: 'Approved', value: stats.approved, color: '#22c55e' },
    { name: 'Rejected', value: stats.rejected, color: '#ef4444' },
  ];

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';

  const filterBtns = [
    { val: '',          label: 'All' },
    { val: 'PENDING',   label: 'Pending' },
    { val: 'APPROVED',  label: 'Approved' },
    { val: 'REJECTED',  label: 'Rejected' },
  ];

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.03em' }}>
            Good {greeting}, {user?.full_name?.split(' ')[0]}!
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.25rem' }}>Track and manage your expense reimbursements</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="btn-primary"
          id="submit-expense-btn"
        >
          <Plus size={15} />
          Submit Expense
        </button>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <StatCard title="Total Amount"   value={`$${stats.totalAmount.toFixed(0)}`} icon={DollarSign} colorKey="blue"  subtitle={`${pagination.total || 0} expenses`} />
        <StatCard title="Pending Review" value={stats.pending}                       icon={Clock}       colorKey="amber" subtitle="Awaiting approval" />
        <StatCard title="Approved"       value={stats.approved}                      icon={CheckCircle} colorKey="green" subtitle="Reimbursed" />
        <StatCard title="Rejected"       value={stats.rejected}                      icon={XCircle}     colorKey="red"   subtitle="Not approved" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1.5rem', marginBottom: '2rem' }}>
        {/* Chart */}
        <div className="glass-card" style={{ padding: '1.5rem' }}>
          <h3 style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '1rem', fontSize: '0.9375rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <TrendingUp size={15} style={{ color: 'var(--text-muted)' }} />
            By Status
          </h3>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={chartData} barSize={32}>
              <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 13 }}
                cursor={{ fill: 'var(--bg-hover)' }}
              />
              <Bar dataKey="value" radius={[5, 5, 0, 0]}>
                {chartData.map((entry, i) => <Cell key={i} fill={entry.color} fillOpacity={0.85} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Recent Expenses */}
        <div className="glass-card" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <h3 style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.9375rem' }}>Recent Expenses</h3>
            <div style={{ display: 'flex', gap: '4px' }}>
              {filterBtns.map(({ val, label }) => (
                <button
                  key={val}
                  onClick={() => { setFilter(val); setPage(1); }}
                  style={{
                    fontSize: '0.7rem', padding: '0.25rem 0.65rem', borderRadius: '6px', fontWeight: 600,
                    background: filter === val ? 'var(--link-active-bg)' : 'transparent',
                    color: filter === val ? 'var(--text-primary)' : 'var(--text-muted)',
                    border: filter === val ? '1px solid var(--border)' : '1px solid transparent',
                    cursor: 'pointer', transition: 'all 0.15s',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {[...Array(4)].map((_, i) => (
                <div key={i} style={{ height: '52px', background: 'var(--bg-hover)', borderRadius: '10px', animation: 'pulse 1.5s infinite' }} />
              ))}
            </div>
          ) : expenses.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.5rem 0' }}>
              <FileText size={32} style={{ color: 'var(--text-muted)', margin: '0 auto 0.75rem' }} />
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '0.75rem' }}>No expenses yet</p>
              <button onClick={() => setShowForm(true)} className="btn-primary" style={{ fontSize: '0.8125rem' }}>
                Submit your first expense
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {expenses.slice(0, 6).map(expense => (
                <Link
                  key={expense.id}
                  to={`/expenses/${expense.id}`}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.6rem 0.75rem', borderRadius: '8px', textDecoration: 'none', transition: 'background 0.15s' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                    <div style={{ width: '34px', height: '34px', borderRadius: '8px', background: 'var(--bg-tertiary)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <FileText size={14} style={{ color: 'var(--text-muted)' }} />
                    </div>
                    <div>
                      <p style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-primary)' }}>{expense.category_name}</p>
                      <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{format(new Date(expense.expense_date || expense.created_at), 'MMM d, yyyy')}</p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)' }}>${parseFloat(expense.amount).toFixed(2)}</span>
                    <StatusBadge status={expense.status} />
                    <ExternalLink size={12} style={{ color: 'var(--text-muted)' }} />
                  </div>
                </Link>
              ))}
            </div>
          )}

          {pagination.totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
              <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="btn-secondary" style={{ fontSize: '0.75rem', padding: '0.375rem 0.75rem' }}>Previous</button>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Page {page} of {pagination.totalPages}</span>
              <button disabled={page === pagination.totalPages} onClick={() => setPage(p => p + 1)} className="btn-secondary" style={{ fontSize: '0.75rem', padding: '0.375rem 0.75rem' }}>Next</button>
            </div>
          )}
        </div>
      </div>

      {showForm && <ExpenseForm onClose={() => setShowForm(false)} onSuccess={fetchExpenses} />}
    </div>
  );
};

export default EmployeeDashboard;
