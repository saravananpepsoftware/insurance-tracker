import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  onSnapshot,
  query,
  where
} from 'firebase/firestore';
import { db } from './config.js';

export const EMPLOYEE_COLLECTION = 'emplyee';

/**
 * Subscribe to real-time employee list from Firestore 'emplyee' collection
 */
export function subscribeToEmployees(onData, onError) {
  const empRef = collection(db, EMPLOYEE_COLLECTION);
  return onSnapshot(
    empRef,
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
      console.error('Error subscribing to employees:', err);
      if (onError) onError(err);
    }
  );
}

/**
 * Create a new employee login account in Firestore 'emplyee' collection
 */
export async function createEmployeeAccount({ name, phone, password }) {
  const cleanName = (name || '').trim();
  const cleanPhone = (phone || '').trim();
  const cleanPassword = (password || '').trim();

  if (!cleanName) throw new Error('Employee name is required.');
  if (!cleanPhone || cleanPhone.length < 8) throw new Error('Please enter a valid phone number.');
  if (!cleanPassword || cleanPassword.length < 4) throw new Error('Password must be at least 4 characters.');

  // Check if phone number already exists in emplyee collection
  const empRef = collection(db, EMPLOYEE_COLLECTION);
  const existingQuery = query(empRef, where('phone', '==', cleanPhone));
  const existingSnap = await getDocs(existingQuery);
  if (!existingSnap.empty) {
    throw new Error('An employee account with this phone number already exists.');
  }

  const newId = 'emp-' + Date.now();
  const employeeDoc = {
    id: newId,
    name: cleanName,
    phone: cleanPhone,
    password: cleanPassword,
    role: 'staff',
    createdAt: new Date().toISOString(),
    lastLogin: null
  };

  await setDoc(doc(db, EMPLOYEE_COLLECTION, newId), employeeDoc);
  return employeeDoc;
}

/**
 * Delete an employee account from Firestore 'emplyee' collection
 */
export async function deleteEmployeeAccount(id) {
  await deleteDoc(doc(db, EMPLOYEE_COLLECTION, id));
}
