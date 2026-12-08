import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useCustomers } from '../../context/CustomerContext';
import { useAuth } from '../../context/AuthContext';
import brandLogoImg from '../../assets/navbar-brand-logo.png';
import {
  LayoutDashboard,
  Users,
  CreditCard,
  RefreshCw,
  ClipboardList,
  X,
  UserCheck,
  BarChart3,
  ChevronRight,
  LogOut
} from 'lucide-react';

export function MobileNavigation({ isDrawerOpen = false, onCloseDrawer }) {
  const { metrics } = useCustomers();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const isAdmin = user?.role === 'admin';

  const closeDrawer = () => {
    if (onCloseDrawer) onCloseDrawer();
  };

  const handleLogout = () => {
    closeDrawer();
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <>
      <nav className="mobile-bottom-nav" aria-label="Mobile Navigation">
        <NavLink
          to="/"
          end
          className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}
          onClick={closeDrawer}
        >
          <LayoutDashboard size={18} />
          <span>Home</span>
        </NavLink>

        <NavLink
          to="/customers"
          className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}
          onClick={closeDrawer}
        >
          <Users size={18} />
          <span>Customers</span>
        </NavLink>

        <NavLink
          to="/payments"
          className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}
          onClick={closeDrawer}
        >
          <CreditCard size={18} />
          <span>Payments</span>
        </NavLink>

        <NavLink
          to="/renewals"
          className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}
          onClick={closeDrawer}
        >
          <RefreshCw size={18} />
          <span>Renewals</span>
          {metrics.upcomingRenewalsCount > 0 && (
            <span className="mobile-nav-badge">
              {metrics.upcomingRenewalsCount}
            </span>
          )}
        </NavLink>

        <NavLink
          to="/tasks"
          className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}
          onClick={closeDrawer}
        >
          <ClipboardList size={18} />
          <span>Tasks</span>
        </NavLink>
      </nav>

      {/* Mobile Slide Bar Drawer */}
      {isDrawerOpen && (
        <div
          className="mobile-drawer-overlay"
          onClick={closeDrawer}
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Slide Menu"
        >
          <aside
            className="mobile-drawer-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mobile-drawer-header">
              <div className="mobile-drawer-brand">
                <img
                  src={brandLogoImg}
                  alt="Ashok Auto Insurance"
                  className="mobile-drawer-logo"
                />
                <div>
                  <div className="mobile-drawer-title">Ashok Auto</div>
                  <div className="mobile-drawer-subtitle">Insurance</div>
                </div>
              </div>
              <button
                type="button"
                className="mobile-drawer-close"
                onClick={closeDrawer}
                aria-label="Close Slide Menu"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mobile-drawer-section-label">MANAGEMENT</div>

            <div className="mobile-drawer-nav">
              {isAdmin && (
                <NavLink
                  to="/employee"
                  className={({ isActive }) => `mobile-drawer-link ${isActive ? 'active' : ''}`}
                  onClick={closeDrawer}
                >
                  <div className="mobile-drawer-link-left">
                    <UserCheck size={18} />
                    <span>Employee</span>
                  </div>
                  <ChevronRight size={15} />
                </NavLink>
              )}

              <NavLink
                to="/reports"
                className={({ isActive }) => `mobile-drawer-link ${isActive ? 'active' : ''}`}
                onClick={closeDrawer}
              >
                <div className="mobile-drawer-link-left">
                  <BarChart3 size={18} />
                  <span>Reports</span>
                </div>
                <ChevronRight size={15} />
              </NavLink>
            </div>

            <div className="mobile-drawer-footer">
              <button
                type="button"
                className="mobile-drawer-logout"
                onClick={handleLogout}
              >
                <LogOut size={16} />
                <span>Log Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
