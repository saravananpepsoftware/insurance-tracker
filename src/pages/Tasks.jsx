import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { subscribeToEmployees } from '../firebase/employeeService';
import {
  subscribeToTasks,
  createTaskInFirebase,
  updateTaskInFirebase,
  updateTaskStatusInFirebase,
  deleteTaskFromFirebase
} from '../firebase/taskService';
import { formatIndianDate, formatDateForInput } from '../utils/dateUtils';
import { EmptyState } from '../components/common/EmptyState';
import {
  ClipboardList,
  Plus,
  Calendar,
  User,
  CheckCircle2,
  Clock,
  Trash2,
  Search,
  X,
  Loader2,
  Phone,
  Eye,
  Edit3,
  ShieldCheck
} from 'lucide-react';

export function Tasks() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const isAdmin = user?.role === 'admin';

  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  // Assign / Edit Task modal state (Admin only)
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState(formatDateForInput());
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [viewingTask, setViewingTask] = useState(null);

  // Subscribe to tasks
  useEffect(() => {
    const unsubTasks = subscribeToTasks(
      (list) => {
        setTasks(list);
        setLoading(false);
      },
      () => {
        setLoading(false);
        addToast('Failed to load tasks from Firebase', 'error');
      }
    );

    let unsubEmployees = () => {};
    if (isAdmin) {
      unsubEmployees = subscribeToEmployees(
        (list) => setEmployees(list),
        () => console.warn('Could not load employees for task dropdown')
      );
    }

    return () => {
      unsubTasks();
      unsubEmployees();
    };
  }, [isAdmin, addToast]);

  // Scope tasks: Admin sees all tasks; Employee sees only their own assigned tasks
  const roleScopedTasks = useMemo(() => {
    if (isAdmin) return tasks;
    return tasks.filter((t) => {
      if (user?.id && t.employeeId === user.id) return true;
      if (user?.phone && t.employeePhone && t.employeePhone === user.phone) return true;
      return false;
    });
  }, [tasks, isAdmin, user]);

  const counts = useMemo(() => {
    const pending = roleScopedTasks.filter((t) => t.status !== 'Completed').length;
    const completed = roleScopedTasks.filter((t) => t.status === 'Completed').length;
    return {
      all: roleScopedTasks.length,
      pending,
      completed
    };
  }, [roleScopedTasks]);

  const filteredTasks = useMemo(() => {
    return roleScopedTasks.filter((t) => {
      if (statusFilter === 'Pending' && t.status === 'Completed') return false;
      if (statusFilter === 'Completed' && t.status !== 'Completed') return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesDesc = t.description?.toLowerCase().includes(q);
        const matchesEmp = t.employeeName?.toLowerCase().includes(q);
        const matchesPhone = t.employeePhone?.toLowerCase().includes(q);
        if (!matchesDesc && !matchesEmp && !matchesPhone) return false;
      }
      return true;
    });
  }, [roleScopedTasks, statusFilter, search]);

  const openAssignModal = () => {
    setEditingTask(null);
    setSelectedEmployeeId(employees[0]?.id || '');
    setDescription('');
    setDueDate(formatDateForInput());
    setErrors({});
    setIsAssignModalOpen(true);
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setSelectedEmployeeId(task.employeeId || '');
    setDescription(task.description || '');
    setDueDate(task.dueDate || formatDateForInput());
    setErrors({});
    setIsAssignModalOpen(true);
  };

  const closeAssignModal = () => {
    if (isSubmitting) return;
    setIsAssignModalOpen(false);
    setEditingTask(null);
  };

  const validate = () => {
    const errs = {};
    if (!selectedEmployeeId) errs.employee = 'Please select an employee';
    if (!description.trim()) errs.description = 'Task description is required';
    if (!dueDate) errs.dueDate = 'Due date is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleAssignTask = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const emp = employees.find((item) => item.id === selectedEmployeeId);
    if (!emp) {
      addToast('Selected employee not found', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingTask) {
        await updateTaskInFirebase(editingTask.id, {
          employeeId: emp.id,
          employeeName: emp.name,
          employeePhone: emp.phone,
          description,
          dueDate
        });
        addToast(`Task updated for ${emp.name}!`, 'success');
      } else {
        await createTaskInFirebase({
          employeeId: emp.id,
          employeeName: emp.name,
          employeePhone: emp.phone,
          description,
          dueDate,
          assignedBy: user?.name || 'Admin'
        });
        addToast(`Task assigned to ${emp.name}!`, 'success');
      }
      setIsAssignModalOpen(false);
      setEditingTask(null);
    } catch (err) {
      addToast(err.message || 'Failed to save task', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (task) => {
    const nextStatus = task.status === 'Completed' ? 'Pending' : 'Completed';
    try {
      await updateTaskStatusInFirebase(task.id, nextStatus);
      addToast(
        nextStatus === 'Completed' ? 'Task marked as Completed!' : 'Task reopened as Pending',
        'success'
      );
    } catch (err) {
      addToast(err.message || 'Failed to update task status', 'error');
    }
  };

  const handleDeleteTask = async (task) => {
    if (!window.confirm(`Delete task assigned to "${task.employeeName}"?`)) return;
    try {
      await deleteTaskFromFirebase(task.id);
      addToast('Task deleted', 'success');
    } catch (err) {
      addToast(err.message || 'Failed to delete task', 'error');
    }
  };

  const isOverdue = (dueDateStr, status) => {
    if (!dueDateStr || status === 'Completed') return false;
    const today = formatDateForInput();
    return dueDateStr < today;
  };

  return (
    <div className="page-container">
      {/* Header */}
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
            <h1 className="page-title">Tasks</h1>
            <p className="page-subtitle">
              {isAdmin
                ? 'Assign tasks to registered employees and track completion'
                : 'Tasks assigned to you by Admin'}
            </p>
          </div>
        </div>

        {isAdmin && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={openAssignModal}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
          >
            <Plus size={16} strokeWidth={2.6} />
            <span>Assign Task</span>
          </button>
        )}
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="filter-bar">
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn btn-sm ${statusFilter === 'ALL' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setStatusFilter('ALL')}
          >
            All Tasks ({counts.all})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${statusFilter === 'Pending' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setStatusFilter('Pending')}
          >
            Pending ({counts.pending})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${statusFilter === 'Completed' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setStatusFilter('Completed')}
          >
            Completed ({counts.completed})
          </button>
        </div>

        <div className="search-input-box" style={{ maxWidth: '300px' }}>
          <Search size={16} color="var(--text-secondary)" />
          <input
            type="text"
            placeholder={isAdmin ? 'Search task or employee...' : 'Search tasks...'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Tasks List */}
      {loading ? (
        <div className="app-card" style={{ padding: '48px', textAlign: 'center' }}>
          <Loader2 size={28} className="spin-icon" style={{ margin: '0 auto 10px', color: 'var(--primary-orange)' }} />
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>Loading tasks...</p>
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="app-card">
          <EmptyState
            icon={ClipboardList}
            title={
              search || statusFilter !== 'ALL'
                ? 'No matching tasks found'
                : isAdmin
                  ? 'No tasks assigned yet'
                  : 'No tasks assigned to you yet'
            }
            description={
              search || statusFilter !== 'ALL'
                ? 'Try changing the filter tab or clearing your search.'
                : isAdmin
                  ? 'Click "Assign Task" to assign a task to an employee.'
                  : 'Tasks assigned to you by Admin will appear here.'
            }
            actionLabel={
              search || statusFilter !== 'ALL'
                ? 'View All Tasks'
                : isAdmin
                  ? 'Assign Task'
                  : undefined
            }
            onAction={
              search || statusFilter !== 'ALL'
                ? () => {
                    setStatusFilter('ALL');
                    setSearch('');
                  }
                : isAdmin
                  ? openAssignModal
                  : undefined
            }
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
                    {isAdmin && <th>EMPLOYEE</th>}
                    <th>TASK DESCRIPTION</th>
                    <th>DUE DATE</th>
                    <th>STATUS</th>
                    <th style={{ textAlign: 'right' }}>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTasks.map((task) => {
                    const completed = task.status === 'Completed';
                    const overdue = isOverdue(task.dueDate, task.status);
                    return (
                      <tr
                        key={task.id}
                        style={{ cursor: 'pointer' }}
                        onClick={() => setViewingTask(task)}
                      >
                        {isAdmin && (
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <div
                                style={{
                                  width: '32px',
                                  height: '32px',
                                  borderRadius: '50%',
                                  backgroundColor: 'var(--light-orange)',
                                  color: 'var(--primary-orange)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontWeight: 800,
                                  fontSize: '12.5px',
                                  flexShrink: 0
                                }}
                              >
                                {task.employeeName ? task.employeeName.charAt(0).toUpperCase() : 'E'}
                              </div>
                              <div>
                                <div style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--text-primary)' }}>
                                  {task.employeeName}
                                </div>
                                {task.employeePhone && (
                                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    <Phone size={10} />
                                    <span>{task.employeePhone}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                        )}

                        <td style={{ maxWidth: '420px' }}>
                          <div
                            style={{
                              fontWeight: 600,
                              fontSize: '13.5px',
                              color: completed ? 'var(--text-secondary)' : 'var(--text-primary)',
                              textDecoration: completed ? 'line-through' : 'none',
                              whiteSpace: 'pre-wrap'
                            }}
                          >
                            {task.description}
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '3px' }}>
                            Assigned on {task.createdAt ? formatIndianDate(task.createdAt) : '—'}
                          </div>
                        </td>

                        <td style={{ whiteSpace: 'nowrap' }}>
                          <div
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              fontSize: '13px',
                              fontWeight: 600,
                              color: overdue ? '#DC2626' : 'var(--text-primary)'
                            }}
                          >
                            <Calendar size={13} color={overdue ? '#DC2626' : 'var(--primary-orange)'} />
                            <span>{task.dueDate ? formatIndianDate(task.dueDate) : '—'}</span>
                            {overdue && (
                              <span
                                style={{
                                  fontSize: '10px',
                                  fontWeight: 700,
                                  backgroundColor: '#FEF2F2',
                                  color: '#DC2626',
                                  padding: '2px 6px',
                                  borderRadius: '9999px'
                                }}
                              >
                                Overdue
                              </span>
                            )}
                          </div>
                        </td>

                        <td>
                          <span
                            className={`table-status-clean ${completed ? 'status-paid' : 'status-partial'}`}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', whiteSpace: 'nowrap' }}
                          >
                            {completed ? <CheckCircle2 size={13} /> : <Clock size={13} />}
                            <span>{completed ? 'Completed' : 'Pending'}</span>
                          </span>
                        </td>

                        <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => setViewingTask(task)}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                              title="View full task details"
                            >
                              <Eye size={13} />
                              <span>View</span>
                            </button>

                            <button
                              type="button"
                              className={`btn btn-sm ${completed ? 'btn-secondary' : 'btn-primary'}`}
                              onClick={() => handleToggleStatus(task)}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                            >
                              <CheckCircle2 size={13} />
                              <span>{completed ? 'Reopen' : 'Mark Done'}</span>
                            </button>

                            {isAdmin && (
                              <>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => openEditModal(task)}
                                  title="Edit task"
                                >
                                  <Edit3 size={13} />
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-danger btn-sm"
                                  onClick={() => handleDeleteTask(task)}
                                  title="Delete task"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card List (Zero table clipping / date wrapping) */}
          <div className="mobile-only mobile-renewal-card-list">
            {filteredTasks.map((task) => {
              const completed = task.status === 'Completed';
              const overdue = isOverdue(task.dueDate, task.status);
              return (
                <div
                  key={task.id}
                  className="mobile-renewal-card"
                  style={{ cursor: 'pointer' }}
                  onClick={() => setViewingTask(task)}
                >
                  <div className="mobile-renewal-card-top">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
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
                        {task.employeeName ? task.employeeName.charAt(0).toUpperCase() : 'E'}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {isAdmin ? task.employeeName : `By ${task.assignedBy || 'Admin'}`}
                        </div>
                        {isAdmin && task.employeePhone && (
                          <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Phone size={10} />
                            <span>{task.employeePhone}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <span
                      className={`table-status-clean ${completed ? 'status-paid' : 'status-partial'}`}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}
                    >
                      {completed ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                      <span>{completed ? 'Completed' : 'Pending'}</span>
                    </span>
                  </div>

                  <div style={{ padding: '10px 0', borderBottom: '1px solid var(--card-border-subtle)' }}>
                    <div
                      style={{
                        fontWeight: 600,
                        fontSize: '13.5px',
                        color: completed ? 'var(--text-secondary)' : 'var(--text-primary)',
                        textDecoration: completed ? 'line-through' : 'none',
                        marginBottom: '6px'
                      }}
                    >
                      {task.description}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px', fontSize: '12px' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>
                        Assigned: {task.createdAt ? formatIndianDate(task.createdAt) : '—'}
                      </span>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontWeight: 700,
                          color: overdue ? '#DC2626' : 'var(--text-primary)'
                        }}
                      >
                        <Calendar size={12} color={overdue ? '#DC2626' : 'var(--primary-orange)'} />
                        <span>Due: {task.dueDate ? formatIndianDate(task.dueDate) : '—'}</span>
                      </span>
                    </div>
                  </div>

                  <div
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', paddingTop: '10px' }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div style={{ display: 'flex', gap: '6px', flex: 1 }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setViewingTask(task)}
                        style={{ flex: 1, justifyContent: 'center' }}
                      >
                        <Eye size={13} />
                        <span>View</span>
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${completed ? 'btn-secondary' : 'btn-primary'}`}
                        onClick={() => handleToggleStatus(task)}
                        style={{ flex: 1, justifyContent: 'center' }}
                      >
                        <CheckCircle2 size={13} />
                        <span>{completed ? 'Reopen' : 'Done'}</span>
                      </button>
                    </div>

                    {isAdmin && (
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => openEditModal(task)}
                          title="Edit task"
                        >
                          <Edit3 size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDeleteTask(task)}
                          title="Delete task"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* View Task Details Modal */}
      {viewingTask && (
        <div className="modal-overlay" onClick={() => setViewingTask(null)}>
          <div
            className="modal-content"
            style={{ maxWidth: '520px' }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="modal-header">
              <div>
                <h3 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <ClipboardList size={18} color="var(--primary-orange)" />
                  <span>Task Details</span>
                </h3>
                <p className="modal-subtitle">
                  Full task information assigned by {viewingTask.assignedBy || 'Admin'}
                </p>
              </div>
              <button type="button" className="btn-icon-only" onClick={() => setViewingTask(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {/* Status & Due Date Row */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '10px',
                  padding: '12px 14px',
                  borderRadius: '12px',
                  border: '1px solid var(--card-border)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span
                    className={`table-status-clean ${viewingTask.status === 'Completed' ? 'status-paid' : 'status-partial'}`}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                  >
                    {viewingTask.status === 'Completed' ? <CheckCircle2 size={13} /> : <Clock size={13} />}
                    <span>{viewingTask.status === 'Completed' ? 'Completed' : 'Pending'}</span>
                  </span>
                  {isOverdue(viewingTask.dueDate, viewingTask.status) && (
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        backgroundColor: '#FEF2F2',
                        color: '#DC2626',
                        padding: '3px 8px',
                        borderRadius: '9999px'
                      }}
                    >
                      Overdue
                    </span>
                  )}
                </div>

                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '13px',
                    fontWeight: 700,
                    color: isOverdue(viewingTask.dueDate, viewingTask.status) ? '#DC2626' : 'var(--text-primary)'
                  }}
                >
                  <Calendar size={14} color={isOverdue(viewingTask.dueDate, viewingTask.status) ? '#DC2626' : 'var(--primary-orange)'} />
                  <span>Due: {viewingTask.dueDate ? formatIndianDate(viewingTask.dueDate) : '—'}</span>
                </div>
              </div>

              {/* Task Description */}
              <div className="form-section" style={{ marginBottom: 0 }}>
                <div className="form-section-title" style={{ marginBottom: '8px' }}>
                  <ClipboardList size={14} color="var(--primary-orange)" />
                  <span>Task Description</span>
                </div>
                <div
                  style={{
                    fontSize: '14px',
                    lineHeight: 1.6,
                    color: 'var(--text-primary)',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word'
                  }}
                >
                  {viewingTask.description}
                </div>
              </div>

              {/* Assignment Metadata */}
              <div className="form-section" style={{ marginBottom: 0 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                      Assigned By
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px', fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                      <ShieldCheck size={14} color="var(--primary-orange)" />
                      <span>{viewingTask.assignedBy || 'Admin'}</span>
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                      Assigned To
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px', fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                      <User size={14} color="var(--primary-orange)" />
                      <span>{viewingTask.employeeName || 'Employee'}</span>
                    </div>
                    {viewingTask.employeePhone && (
                      <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '2px', paddingLeft: '20px' }}>
                        {viewingTask.employeePhone}
                      </div>
                    )}
                  </div>

                  <div>
                    <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                      Assigned On
                    </div>
                    <div style={{ marginTop: '4px', fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {viewingTask.createdAt ? formatIndianDate(viewingTask.createdAt) : '—'}
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                      {viewingTask.status === 'Completed' ? 'Completed On' : 'Due Date'}
                    </div>
                    <div style={{ marginTop: '4px', fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {viewingTask.status === 'Completed'
                        ? (viewingTask.completedAt ? formatIndianDate(viewingTask.completedAt) : 'Completed')
                        : (viewingTask.dueDate ? formatIndianDate(viewingTask.dueDate) : '—')}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setViewingTask(null)}
              >
                Close
              </button>
              <button
                type="button"
                className={`btn ${viewingTask.status === 'Completed' ? 'btn-secondary' : 'btn-primary'}`}
                onClick={async () => {
                  const target = viewingTask;
                  await handleToggleStatus(target);
                  setViewingTask((prev) =>
                    prev
                      ? {
                          ...prev,
                          status: prev.status === 'Completed' ? 'Pending' : 'Completed',
                          completedAt: prev.status === 'Completed' ? null : new Date().toISOString()
                        }
                      : null
                  );
                }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <CheckCircle2 size={15} />
                <span>{viewingTask.status === 'Completed' ? 'Reopen Task' : 'Mark as Completed'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Task Modal (Admin Only) */}
      {isAdmin && isAssignModalOpen && (
        <div className="modal-overlay" onClick={closeAssignModal}>
          <div
            className="modal-content"
            style={{ maxWidth: '500px' }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="modal-header">
              <div>
                <h3 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <ClipboardList size={18} color="var(--primary-orange)" />
                  <span>{editingTask ? 'Edit Task' : 'Assign Task'}</span>
                </h3>
                <p className="modal-subtitle">
                  {editingTask
                    ? 'Update the assigned employee, task description, or due date'
                    : 'Select a registered employee and assign a task with a due date'}
                </p>
              </div>
              <button type="button" className="btn-icon-only" onClick={closeAssignModal}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAssignTask} noValidate>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {/* Select Employee Dropdown */}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label required">Select Employee</label>
                  <div style={{ position: 'relative' }}>
                    <User
                      size={15}
                      style={{
                        position: 'absolute',
                        left: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: 'var(--text-secondary)',
                        pointerEvents: 'none'
                      }}
                    />
                    <select
                      className="form-select"
                      style={{ paddingLeft: '36px' }}
                      value={selectedEmployeeId}
                      onChange={(e) => {
                        setSelectedEmployeeId(e.target.value);
                        if (errors.employee) setErrors((prev) => ({ ...prev, employee: null }));
                      }}
                    >
                      <option value="">-- Select Employee --</option>
                      {employees.map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.name} ({emp.phone})
                        </option>
                      ))}
                    </select>
                  </div>
                  {employees.length === 0 && (
                    <div className="form-helper" style={{ color: 'var(--primary-orange)' }}>
                      No employees registered yet. Add an employee on the Employee page first.
                    </div>
                  )}
                  {errors.employee && <div className="form-error">{errors.employee}</div>}
                </div>

                {/* Task Description */}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label required">Task Description</label>
                  <textarea
                    className="form-input"
                    rows={4}
                    placeholder="Describe the task to be completed by the employee..."
                    value={description}
                    onChange={(e) => {
                      setDescription(e.target.value);
                      if (errors.description) setErrors((prev) => ({ ...prev, description: null }));
                    }}
                    style={{ resize: 'vertical', minHeight: '96px' }}
                  />
                  {errors.description && <div className="form-error">{errors.description}</div>}
                </div>

                {/* Due Date */}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label required">Due Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={dueDate}
                    onChange={(e) => {
                      setDueDate(e.target.value);
                      if (errors.dueDate) setErrors((prev) => ({ ...prev, dueDate: null }));
                    }}
                  />
                  {errors.dueDate && <div className="form-error">{errors.dueDate}</div>}
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={closeAssignModal}
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isSubmitting || employees.length === 0}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={15} className="spin-icon" />
                      <span>{editingTask ? 'Saving...' : 'Assigning...'}</span>
                    </>
                  ) : (
                    <>
                      {editingTask ? <Edit3 size={15} /> : <Plus size={15} />}
                      <span>{editingTask ? 'Save Changes' : 'Assign Task'}</span>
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

export default Tasks;

