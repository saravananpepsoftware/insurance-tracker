import React, { useState, useEffect, useMemo } from 'react';
import {
  subscribeToEmployees,
  createEmployeeAccount,
  deleteEmployeeAccount
} from '../firebase/employeeService';
import { useToast } from '../context/ToastContext';
import { formatIndianDate } from '../utils/dateUtils';
import { EmptyState } from '../components/common/EmptyState';
import {
  UserPlus,
  User,
  Phone,
  Lock,
  Eye,
  EyeOff,
  Trash2,
  Search,
  X,
  ShieldCheck,
  Loader2,
  KeyRound,
  Calendar,
  ChevronRight
} from 'lucide-react';

export function Employee() {
  const { addToast } = useToast();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Per-row password visibility state
  const [visiblePasswords, setVisiblePasswords] = useState({});
  const [viewingEmployee, setViewingEmployee] = useState(null);
  const [showDetailPassword, setShowDetailPassword] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeToEmployees(
      (list) => {
        setEmployees(list);
        setLoading(false);
      },
      () => {
        setLoading(false);
        addToast('Failed to load employee accounts from Firebase', 'error');
      }
    );
    return () => unsubscribe();
  }, [addToast]);

  const filteredEmployees = useMemo(() => {
    if (!search.trim()) return employees;
    const q = search.toLowerCase();
    return employees.filter(
      (emp) =>
        emp.name?.toLowerCase().includes(q) ||
        emp.phone?.toLowerCase().includes(q)
    );
  }, [employees, search]);

  const openAddModal = () => {
    setName('');
    setPhone('');
    setPassword('');
    setShowPassword(false);
    setErrors({});
    setIsAddModalOpen(true);
  };

  const closeAddModal = () => {
    if (isSubmitting) return;
    setIsAddModalOpen(false);
  };

  const validate = () => {
    const errs = {};
    if (!name.trim()) errs.name = 'Employee name is required';
    if (!phone.trim()) {
      errs.phone = 'Phone number is required';
    } else if (phone.trim().length < 8) {
      errs.phone = 'Please enter a valid phone number';
    }
    if (!password.trim()) {
      errs.password = 'Password is required';
    } else if (password.trim().length < 4) {
      errs.password = 'Password must be at least 4 characters';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleCreateAccount = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const created = await createEmployeeAccount({ name, phone, password });
      addToast(`Employee account "${created.name}" created successfully!`, 'success');
      setIsAddModalOpen(false);
    } catch (err) {
      addToast(err.message || 'Failed to create employee account', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteEmployee = async (emp) => {
    if (!window.confirm(`Remove employee login for "${emp.name}" (${emp.phone})?`)) {
      return;
    }
    try {
      await deleteEmployeeAccount(emp.id);
      addToast(`Employee "${emp.name}" removed`, 'success');
    } catch (err) {
      addToast(err.message || 'Failed to delete employee', 'error');
    }
  };

  const toggleRowPassword = (id) => {
    setVisiblePasswords((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="page-container">
      {/* Header with Orange Accent Bar */}
      <div
        className="page-header-row"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          flexWrap: 'wrap',
          marginBottom: '20px'
        }}
      >
        <div className="header-with-accent">
          <div className="header-accent-bar" />
          <div>
            <h1 className="page-title">Employee</h1>
            <p className="page-subtitle">
              Create and manage employee login accounts for portal access
            </p>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={openAddModal}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
        >
          <UserPlus size={16} />
          <span>Add Employee</span>
        </button>
      </div>

      {/* Filter / Search Bar */}
      <div className="filter-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span
            className="badge"
            style={{
              backgroundColor: 'var(--light-orange)',
              color: 'var(--primary-orange)',
              fontWeight: 700,
              padding: '6px 12px',
              borderRadius: '9999px',
              fontSize: '12.5px'
            }}
          >
            Total Employees: {employees.length}
          </span>
        </div>

        <div className="search-input-box" style={{ maxWidth: '300px' }}>
          <Search size={16} color="var(--text-secondary)" />
          <input
            type="text"
            placeholder="Search employee name or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Employee List */}
      {loading ? (
        <div className="app-card" style={{ padding: '48px', textAlign: 'center' }}>
          <Loader2 size={28} className="spin-icon" style={{ margin: '0 auto 10px', color: 'var(--primary-orange)' }} />
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>Loading employee accounts...</p>
        </div>
      ) : filteredEmployees.length === 0 ? (
        <div className="app-card">
          <EmptyState
            icon={UserPlus}
            title={search ? 'No matching employees found' : 'No employee accounts yet'}
            description={
              search
                ? 'Try clearing your search filter.'
                : 'Click "Add Employee" to create a login account for your staff.'
            }
            actionLabel={search ? 'Clear Search' : 'Add Employee'}
            onAction={() => (search ? setSearch('') : openAddModal())}
          />
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="app-card desktop-only" style={{ overflow: 'hidden' }}>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>EMPLOYEE NAME</th>
                    <th>PHONE NUMBER</th>
                    <th>PASSWORD</th>
                    <th>CREATED ON</th>
                    <th style={{ textAlign: 'right' }}>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEmployees.map((emp) => {
                    const isPwVisible = !!visiblePasswords[emp.id];
                    return (
                      <tr
                        key={emp.id}
                        style={{ cursor: 'pointer' }}
                        onClick={() => {
                          setViewingEmployee(emp);
                          setShowDetailPassword(false);
                        }}
                      >
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div
                              style={{
                                width: '34px',
                                height: '34px',
                                borderRadius: '50%',
                                backgroundColor: 'var(--light-orange)',
                                color: 'var(--primary-orange)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: 800,
                                fontSize: '13px',
                                flexShrink: 0
                              }}
                            >
                              {emp.name ? emp.name.charAt(0).toUpperCase() : 'E'}
                            </div>
                            <div>
                              <div style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--text-primary)' }}>
                                {emp.name}
                              </div>
                              <div style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <ShieldCheck size={11} color="#16A34A" />
                                <span>Active Employee Login</span>
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 600, fontSize: '13px' }}>
                            <Phone size={13} color="var(--primary-orange)" />
                            <span>{emp.phone}</span>
                          </div>
                        </td>
                        <td onClick={(e) => e.stopPropagation()}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontFamily: 'monospace', fontSize: '13px', fontWeight: 600 }}>
                              {isPwVisible ? emp.password : '••••••••'}
                            </span>
                            <button
                              type="button"
                              className="btn-icon-only"
                              onClick={() => toggleRowPassword(emp.id)}
                              title={isPwVisible ? 'Hide password' : 'Show password'}
                              style={{ width: '26px', height: '26px' }}
                            >
                              {isPwVisible ? <EyeOff size={13} /> : <Eye size={13} />}
                            </button>
                          </div>
                        </td>
                        <td style={{ fontSize: '13px', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                          {emp.createdAt ? formatIndianDate(emp.createdAt) : '—'}
                        </td>
                        <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => {
                                setViewingEmployee(emp);
                                setShowDetailPassword(false);
                              }}
                              title="View employee details"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                            >
                              <Eye size={13} />
                              <span>View</span>
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDeleteEmployee(emp)}
                              title="Delete employee account"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                            >
                              <Trash2 size={13} />
                              <span>Delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Employee Cards */}
          <div className="mobile-only mobile-renewal-card-list">
            {filteredEmployees.map((emp) => (
              <div
                key={emp.id}
                className="mobile-renewal-card"
                style={{ cursor: 'pointer' }}
                onClick={() => {
                  setViewingEmployee(emp);
                  setShowDetailPassword(false);
                }}
              >
                <div className="mobile-renewal-card-top">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <div
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '50%',
                        backgroundColor: 'var(--light-orange)',
                        color: 'var(--primary-orange)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 800,
                        fontSize: '14px',
                        flexShrink: 0
                      }}
                    >
                      {emp.name ? emp.name.charAt(0).toUpperCase() : 'E'}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '14.5px', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {emp.name}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Phone size={11} color="var(--primary-orange)" />
                        <span>{emp.phone}</span>
                      </div>
                    </div>
                  </div>
                  <ChevronRight size={16} color="var(--text-secondary)" />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '10px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#16A34A', fontWeight: 600 }}>
                    <ShieldCheck size={12} />
                    Active Employee
                  </span>
                  <span style={{ whiteSpace: 'nowrap' }}>
                    Created: {emp.createdAt ? formatIndianDate(emp.createdAt) : '—'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Employee Details Modal */}
      {viewingEmployee && (
        <div className="modal-overlay" onClick={() => setViewingEmployee(null)}>
          <div
            className="modal-content"
            style={{ maxWidth: '480px' }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    backgroundColor: 'var(--light-orange)',
                    color: 'var(--primary-orange)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: '16px',
                    flexShrink: 0
                  }}
                >
                  {viewingEmployee.name ? viewingEmployee.name.charAt(0).toUpperCase() : 'E'}
                </div>
                <div>
                  <h3 className="modal-title">{viewingEmployee.name}</h3>
                  <p className="modal-subtitle" style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#16A34A', fontWeight: 600 }}>
                    <ShieldCheck size={12} />
                    <span>Active Employee Login</span>
                  </p>
                </div>
              </div>
              <button type="button" className="btn-icon-only" onClick={() => setViewingEmployee(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="form-section" style={{ marginBottom: 0 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                  <div>
                    <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                      Phone Number
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px', fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      <Phone size={13} color="var(--primary-orange)" />
                      <span>{viewingEmployee.phone}</span>
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                      Password
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
                      <span style={{ fontFamily: 'monospace', fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {showDetailPassword ? viewingEmployee.password : '••••••••'}
                      </span>
                      <button
                        type="button"
                        className="btn-icon-only"
                        onClick={() => setShowDetailPassword((prev) => !prev)}
                        style={{ width: '24px', height: '24px' }}
                        title={showDetailPassword ? 'Hide password' : 'Show password'}
                      >
                        {showDetailPassword ? <EyeOff size={12} /> : <Eye size={12} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                      Created On
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px', fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                      <Calendar size={13} color="var(--primary-orange)" />
                      <span>{viewingEmployee.createdAt ? formatIndianDate(viewingEmployee.createdAt) : '—'}</span>
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                      Last Login
                    </div>
                    <div style={{ marginTop: '4px', fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {viewingEmployee.lastLogin ? formatIndianDate(viewingEmployee.lastLogin) : 'Not yet logged in'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={async () => {
                  const target = viewingEmployee;
                  await handleDeleteEmployee(target);
                  setViewingEmployee(null);
                }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}
              >
                <Trash2 size={13} />
                <span>Delete Employee</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setViewingEmployee(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Employee Modal */}
      {isAddModalOpen && (
        <div className="modal-overlay" onClick={closeAddModal}>
          <div
            className="modal-content"
            style={{ maxWidth: '480px' }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="modal-header">
              <div>
                <h3 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <KeyRound size={18} color="var(--primary-orange)" />
                  <span>Add Employee</span>
                </h3>
                <p className="modal-subtitle">
                  Create a new employee login account in Firestore
                </p>
              </div>
              <button type="button" className="btn-icon-only" onClick={closeAddModal}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateAccount} noValidate>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {/* Employee Name */}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label required">Employee Name</label>
                  <div style={{ position: 'relative' }}>
                    <User
                      size={15}
                      style={{
                        position: 'absolute',
                        left: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: 'var(--text-secondary)'
                      }}
                    />
                    <input
                      type="text"
                      className="form-input"
                      style={{ paddingLeft: '36px' }}
                      placeholder="Enter employee full name"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) setErrors((prev) => ({ ...prev, name: null }));
                      }}
                      autoFocus
                    />
                  </div>
                  {errors.name && <div className="form-error">{errors.name}</div>}
                </div>

                {/* Phone Number */}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label required">Phone Number</label>
                  <div style={{ position: 'relative' }}>
                    <Phone
                      size={15}
                      style={{
                        position: 'absolute',
                        left: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: 'var(--text-secondary)'
                      }}
                    />
                    <input
                      type="tel"
                      className="form-input"
                      style={{ paddingLeft: '36px' }}
                      placeholder="Enter phone number"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (errors.phone) setErrors((prev) => ({ ...prev, phone: null }));
                      }}
                    />
                  </div>
                  {errors.phone && <div className="form-error">{errors.phone}</div>}
                </div>

                {/* Password */}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label required">Password</label>
                  <div style={{ position: 'relative' }}>
                    <Lock
                      size={15}
                      style={{
                        position: 'absolute',
                        left: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: 'var(--text-secondary)'
                      }}
                    />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className="form-input"
                      style={{ paddingLeft: '36px', paddingRight: '38px' }}
                      placeholder="Create login password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errors.password) setErrors((prev) => ({ ...prev, password: null }));
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      style={{
                        position: 'absolute',
                        right: '10px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: 'var(--text-secondary)',
                        display: 'flex',
                        alignItems: 'center'
                      }}
                      title={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  {errors.password && <div className="form-error">{errors.password}</div>}
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={closeAddModal}
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isSubmitting}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={15} className="spin-icon" />
                      <span>Creating...</span>
                    </>
                  ) : (
                    <>
                      <UserPlus size={15} />
                      <span>Create Account</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Employee;

