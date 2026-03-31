import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  LayoutDashboard, FileText, CheckSquare, Settings, LogOut,
  Zap, Sun, Moon
} from 'lucide-react';

const Layout = () => {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinks = {
    EMPLOYEE: [
      { to: '/employee', label: 'Dashboard', icon: LayoutDashboard },
    ],
    MANAGER: [
      { to: '/manager', label: 'Approvals', icon: CheckSquare },
      { to: '/employee', label: 'My Expenses', icon: FileText },
    ],
    ADMIN: [
      { to: '/admin', label: 'Admin Panel', icon: Settings },
      { to: '/manager', label: 'Approvals', icon: CheckSquare },
      { to: '/employee', label: 'My Expenses', icon: FileText },
    ],
  };

  const links = navLinks[user?.role] || [];

  const roleBadgeStyle = {
    ADMIN:    { background: 'var(--accent-subtle)', color: 'var(--text-primary)', border: '1px solid var(--border)' },
    MANAGER:  { background: 'var(--accent-subtle)', color: 'var(--text-primary)', border: '1px solid var(--border)' },
    EMPLOYEE: { background: 'var(--accent-subtle)', color: 'var(--text-primary)', border: '1px solid var(--border)' },
  };

  const initials = (user?.full_name || '?').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>

      {/* ── Sidebar ── */}
      <aside style={{
        width: '256px',
        position: 'fixed',
        left: 0, top: 0,
        height: '100%',
        background: 'var(--sidebar-bg)',
        borderRight: '1px solid var(--sidebar-border)',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 20,
      }}>

        {/* Logo + toggle */}
        <div style={{ padding: '1.25rem 1.25rem 1rem', borderBottom: '1px solid var(--sidebar-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
            <div style={{
              width: '34px', height: '34px', borderRadius: '8px',
              background: 'var(--accent-subtle)', border: '1px solid var(--border)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Zap size={16} style={{ color: 'var(--text-primary)' }} />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--text-primary)', lineHeight: 1.2 }}>ExpenseFlow</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Reimbursement Portal</div>
            </div>
          </div>

          {/* Theme toggle */}
          <button
            id="theme-toggle-btn"
            className="theme-toggle"
            onClick={toggleTheme}
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle theme"
          >
            {isDark
              ? <Sun size={15} style={{ color: 'var(--text-secondary)' }} />
              : <Moon size={15} style={{ color: 'var(--text-secondary)' }} />
            }
          </button>
        </div>

        {/* User info */}
        <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--sidebar-border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
            <div style={{
              width: '36px', height: '36px', borderRadius: '50%',
              background: 'var(--accent-subtle)',
              border: '1px solid var(--border)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontWeight: 700, fontSize: '0.8rem', color: 'var(--text-primary)',
              flexShrink: 0,
            }}>
              {initials}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.full_name}
              </div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.email}
              </div>
            </div>
          </div>
          <div style={{ marginTop: '0.5rem' }}>
            <span style={{
              fontSize: '0.65rem', fontWeight: 700, padding: '0.15rem 0.6rem',
              borderRadius: '4px', letterSpacing: '0.06em', textTransform: 'uppercase',
              ...roleBadgeStyle[user?.role],
            }}>
              {user?.role}
            </span>
          </div>
        </div>

        {/* Nav links */}
        <nav style={{ flex: 1, padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '2px' }}>
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end
              className={({ isActive }) => isActive ? 'sidebar-link-active' : 'sidebar-link'}
            >
              <Icon size={16} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Logout */}
        <div style={{ padding: '0.75rem', borderTop: '1px solid var(--sidebar-border)' }}>
          <button
            onClick={handleLogout}
            className="sidebar-link"
            style={{ color: '#ef4444', width: '100%' }}
            id="logout-btn"
          >
            <LogOut size={15} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main style={{ flex: 1, marginLeft: '256px', minHeight: '100vh', background: 'var(--bg-primary)' }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '2rem 2.5rem' }}>
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default Layout;
