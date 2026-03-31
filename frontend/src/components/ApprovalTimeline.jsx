import { useState } from 'react';
import { format } from 'date-fns';
import { CheckCircle, XCircle, ChevronDown, ChevronUp, User } from 'lucide-react';
import StatusBadge from './StatusBadge';

const ApprovalTimeline = ({ steps = [], auditLogs = [], currentStepOrder = 1 }) => {
  const [expanded, setExpanded] = useState(true);

  const groupedSteps = steps.reduce((acc, step) => {
    if (!acc[step.step_order]) acc[step.step_order] = [];
    acc[step.step_order].push(step);
    return acc;
  }, {});

  const stepOrders = Object.keys(groupedSteps).map(Number).sort((a, b) => a - b);

  const getStepColors = (allApproved, anyRejected, isCurrentStep, isPast) => {
    if (allApproved || isPast) return { line: '#22c55e44', dot: '#22c55e', dotBg: 'rgba(34,197,94,0.12)', text: '#22c55e' };
    if (anyRejected)          return { line: '#ef444444', dot: '#ef4444', dotBg: 'rgba(239,68,68,0.12)',  text: '#ef4444' };
    if (isCurrentStep)        return { line: 'var(--border-focus)', dot: 'var(--text-primary)', dotBg: 'var(--accent-subtle)', text: 'var(--text-primary)' };
    return { line: 'var(--border)', dot: 'var(--text-muted)', dotBg: 'var(--bg-tertiary)', text: 'var(--text-muted)' };
  };

  const getAuditDotStyle = (action) => {
    if (action === 'APPROVED' || action === 'OVERRIDDEN') return { bg: 'rgba(34,197,94,0.15)', color: '#22c55e' };
    if (action === 'REJECTED') return { bg: 'rgba(239,68,68,0.15)', color: '#ef4444' };
    return { bg: 'var(--bg-tertiary)', color: 'var(--text-muted)' };
  };

  return (
    <div className="glass-card" style={{ padding: '1.5rem' }}>
      <button
        onClick={() => setExpanded(!expanded)}
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', background: 'none', border: 'none', cursor: 'pointer', padding: '0', marginBottom: expanded ? '1.25rem' : 0 }}
      >
        <h3 style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.9375rem' }}>Approval Timeline</h3>
        {expanded
          ? <ChevronUp size={16} style={{ color: 'var(--text-muted)' }} />
          : <ChevronDown size={16} style={{ color: 'var(--text-muted)' }} />
        }
      </button>

      {expanded && (
        <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {stepOrders.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>No workflow steps assigned yet.</p>
          ) : (
            stepOrders.map((order) => {
              const stepGroup = groupedSteps[order];
              const isCurrentStep = order === currentStepOrder;
              const isPast = order < currentStepOrder;
              const allApproved = stepGroup.every(s => s.status === 'APPROVED');
              const anyRejected = stepGroup.some(s => s.status === 'REJECTED');
              const col = getStepColors(allApproved, anyRejected, isCurrentStep, isPast);

              return (
                <div key={order} style={{ position: 'relative', paddingLeft: '2rem' }}>
                  {/* Connector line */}
                  <div style={{ position: 'absolute', left: '11px', top: '24px', bottom: '-16px', width: '2px', background: col.line }} />

                  {/* Step dot */}
                  <div style={{
                    position: 'absolute', left: 0, top: '2px',
                    width: '24px', height: '24px', borderRadius: '50%',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.65rem', fontWeight: 800,
                    background: col.dotBg,
                    border: `2px solid ${col.dot}`,
                    color: col.text,
                  }}>
                    {order}
                  </div>

                  <div style={{ marginBottom: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                      <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                        Step {order}
                        {isCurrentStep && <span style={{ marginLeft: '0.5rem', fontSize: '0.7rem', color: col.text }}>(Current)</span>}
                      </span>
                      {allApproved && <StatusBadge status="APPROVED" />}
                      {anyRejected && <StatusBadge status="REJECTED" />}
                      {!allApproved && !anyRejected && order > currentStepOrder && <StatusBadge status="PENDING" />}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                      {stepGroup.map((step) => (
                        <div key={step.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--bg-tertiary)', borderRadius: '8px', padding: '0.5rem 0.75rem', border: '1px solid var(--border)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: 'var(--bg-secondary)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <User size={11} style={{ color: 'var(--text-muted)' }} />
                            </div>
                            <div>
                              <p style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-primary)' }}>{step.approver_name || 'Unknown Approver'}</p>
                              {step.acted_at && (
                                <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{format(new Date(step.acted_at), 'MMM d, yyyy h:mm a')}</p>
                              )}
                            </div>
                          </div>
                          <StatusBadge status={step.status} />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {/* Audit Log */}
          {auditLogs.length > 0 && (
            <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
              <h4 style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.75rem' }}>Audit Log</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                {auditLogs.map((log) => {
                  const ds = getAuditDotStyle(log.action);
                  return (
                    <div key={log.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.625rem', fontSize: '0.8rem' }}>
                      <div style={{ marginTop: '2px', width: '20px', height: '20px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, background: ds.bg, color: ds.color }}>
                        {log.action === 'APPROVED' || log.action === 'OVERRIDDEN'
                          ? <CheckCircle size={11} />
                          : log.action === 'REJECTED'
                            ? <XCircle size={11} />
                            : <span style={{ fontSize: '9px', fontWeight: 800 }}>S</span>
                        }
                      </div>
                      <div>
                        <p style={{ color: 'var(--text-secondary)' }}>
                          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{log.actor_name}</span>
                          {' '}{log.action.toLowerCase()} this expense
                          {log.comment && <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}> — "{log.comment}"</span>}
                        </p>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.7rem', marginTop: '1px' }}>{format(new Date(log.created_at), 'MMM d, yyyy h:mm a')}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ApprovalTimeline;
