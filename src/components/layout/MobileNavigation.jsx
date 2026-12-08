import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useCustomers } from '../../context/CustomerContext';
import { useAuth } from '../../context/AuthContext';
import brandLogoImg from '../../assets/navbar-brand-logo.png';
import {
  LayoutDashboard,
  Users,
  CreditCard,
  RefreshCw,
  ClipboardList,
  Menu,
  X,
  UserCheck,
  BarChart3,
  ChevronRight,
  LogOut
} from 'lucide-react';

export function MobileNavigation() {
  const { metrics } = useCustomers();
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const isAdmin = user?.role === 'admin';
  const isMenuRouteActive =
    location.pathname.startsWith('/employee') || location.pathname.startsWith('/reports');

  const handleLogout = () => {
    setIsDrawerOpen(false);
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
          onClick={() => setIsDrawerOpen(false)}
        >
          <LayoutDashboard size={18} />
          <span>Home</span>
        </NavLink>

        <NavLink
          to="/customers"
          className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}
          onClick={() => setIsDrawerOpen(false)}
        >
          <Users size={18} />
          <span>Customers</span>
        </NavLink>

        <NavLink
          to="/payments"
          className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}
          onClick={() => setIsDrawerOpen(false)}
        >
          <CreditCard size={18} />
          <span>Payments</span>
        </NavLink>

        <NavLink
          to="/renewals"
          className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}
          onClick={() => setIsDrawerOpen(false)}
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
          onClick={() => setIsDrawerOpen(false)}
        >
          <ClipboardList size={18} />
          <span>Tasks</span>
        </NavLink>

        <button
          type="button"
          className={`mobile-nav-item mobile-nav-menu-btn ${isDrawerOpen || isMenuRouteActive ? 'active' : ''}`}
          onClick={() => setIsDrawerOpen((prev) => !prev)}
          aria-label="Open Slide Menu"
        >
          <Menu size={18} />
          <span>Menu</span>
        </button>
      </nav>

      {/* Mobile Slide Bar Drawer */}
      {isDrawerOpen && (
        <div
          className="mobile-drawer-overlay"
          onClick={() => setIsDrawerOpen(false)}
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
                onClick={() => setIsDrawerOpen(false)}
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
                  onClick={() => setIsDrawerOpen(false)}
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
                onClick={() => setIsDrawerOpen(false)}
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
