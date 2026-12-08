import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot
} from 'firebase/firestore';
import { db } from './config.js';

export const TASKS_COLLECTION = 'tasks';

/**
 * Subscribe to real-time tasks from Firestore 'tasks' collection
 */
export function subscribeToTasks(onData, onError) {
  const tasksRef = collection(db, TASKS_COLLECTION);
  return onSnapshot(
    tasksRef,
    (snapshot) => {
      const list = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() });
      });

      // Sort newest first
      list.sort((a, b) => {
        const timeA = new Date(a.createdAt || 0).getTime();
        const timeB = new Date(b.createdAt || 0).getTime();
        return timeB - timeA;
      });

      onData(list);
    },
    (err) => {
      console.error('Error subscribing to tasks:', err);
      if (onError) onError(err);
    }
  );
}

/**
 * Assign a new task to an employee in Firestore 'tasks' collection
 */
export async function createTaskInFirebase({
  employeeId,
  employeeName,
  employeePhone,
  description,
  dueDate,
  assignedBy
}) {
  if (!employeeId) throw new Error('Please select an employee.');
  if (!description || !description.trim()) throw new Error('Task description is required.');
  if (!dueDate) throw new Error('Due date is required.');

  const newId = 'task-' + Date.now();
  const taskDoc = {
    id: newId,
    employeeId,
    employeeName: employeeName || 'Employee',
    employeePhone: employeePhone || '',
    description: description.trim(),
    dueDate,
    status: 'Pending',
    assignedBy: assignedBy || 'Admin',
    createdAt: new Date().toISOString(),
    completedAt: null
  };

  await setDoc(doc(db, TASKS_COLLECTION, newId), taskDoc);
  return taskDoc;
}

/**
 * Update an existing task's assigned employee, description, or due date
 */
export async function updateTaskInFirebase(
  taskId,
  { employeeId, employeeName, employeePhone, description, dueDate }
) {
  if (!employeeId) throw new Error('Please select an employee.');
  if (!description || !description.trim()) throw new Error('Task description is required.');
  if (!dueDate) throw new Error('Due date is required.');

  const docRef = doc(db, TASKS_COLLECTION, taskId);
  await updateDoc(docRef, {
    employeeId,
    employeeName: employeeName || 'Employee',
    employeePhone: employeePhone || '',
    description: description.trim(),
    dueDate,
    updatedAt: new Date().toISOString()
  });
}

/**
 * Update task status ('Pending' | 'Completed')
 */
export async function updateTaskStatusInFirebase(taskId, status) {
  const docRef = doc(db, TASKS_COLLECTION, taskId);
  await updateDoc(docRef, {
    status,
    completedAt: status === 'Completed' ? new Date().toISOString() : null
  });
}

/**
 * Delete a task from Firestore
 */
export async function deleteTaskFromFirebase(taskId) {
  await deleteDoc(doc(db, TASKS_COLLECTION, taskId));
}

export default {
  TASKS_COLLECTION,
  subscribeToTasks,
  createTaskInFirebase,
  updateTaskInFirebase,
  updateTaskStatusInFirebase,
  deleteTaskFromFirebase
};

