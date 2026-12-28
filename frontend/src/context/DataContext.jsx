import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useToast } from './ToastContext';
import { api } from '../api/client';
import { generateId } from '../utils/ids';

const DataContext = createContext(null);

const EMPTY_STATE = {
  applications: [],
  contacts: [],
  tasks: [],
  dailyNotes: [],
  careerRoles: [],
  profile: {},
  preferences: { theme: 'light', recommendApps: 10, recommendContacts: 5, showRecommendations: true, showMotivationalPics: true },
  categories: { sources: [], contactTypes: [], taskCategories: [] },
};

export function DataProvider({ children }) {
  const [state, setState] = useState(EMPTY_STATE);
  const [dataLoading, setDataLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const toast = useToast();

  // Link toasts -> notifications
  useEffect(() => {
    if (toast._setNotify) {
      toast._setNotify((message, type) => {
        setNotifications(prev => [{
          id: generateId('notif'),
          message,
          type,
          read: false,
          createdAt: new Date().toISOString(),
        }, ...prev]);
      });
    }
  }, [toast]);

  const markAllRead = useCallback(() => { setNotifications(prev => prev.map(n => ({ ...n, read: true }))); }, []);
  const clearAllNotifications = useCallback(() => { setNotifications([]); }, []);
  const unreadCount = notifications.filter(n => !n.read).length;

  // ---------- Bootstrap ----------
  const refreshAll = useCallback(async () => {
    const data = await api.get('/api/bootstrap');
    setState(prev => ({
      ...prev,
      applications: data.applications || [],
      contacts: data.contacts || [],
      tasks: data.tasks || [],
      dailyNotes: data.dailyNotes || [],
      careerRoles: data.careerRoles || [],
      profile: data.profile || {},
      preferences: data.preferences || EMPTY_STATE.preferences,
      categories: data.categories || EMPTY_STATE.categories,
    }));
    return data;
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await api.get('/api/bootstrap');
        if (!mounted) return;
        setState(prev => ({
          ...prev,
          applications: data.applications || [],
          contacts: data.contacts || [],
          tasks: data.tasks || [],
          dailyNotes: data.dailyNotes || [],
          careerRoles: data.careerRoles || [],
          profile: data.profile || {},
          preferences: data.preferences || EMPTY_STATE.preferences,
          categories: data.categories || EMPTY_STATE.categories,
        }));
      } catch (e) {
        toast.error(e.message || 'Failed to load data');
      } finally {
        if (mounted) setDataLoading(false);
      }
    })();
    return () => { mounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- Streak (client-side from fetched data) ----------
  const [streak, setStreak] = useState(0);
  useEffect(() => {
    const dates = new Set();
    state.applications.forEach(a => { if (a.createdAt) dates.add(String(a.createdAt).split('T')[0]); });
    state.contacts.forEach(c => { (c.conversationHistory || []).forEach(h => { if (h.at) dates.add(String(h.at).split('T')[0]); }); });
    state.tasks.forEach(t => { if (t.createdAt) dates.add(String(t.createdAt).split('T')[0]); });
    state.dailyNotes.forEach(n => { if (n.date) dates.add(String(n.date).split('T')[0]); });
    const pad = (n) => String(n).padStart(2, '0');
    const dstr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    let count = 0;
    let check = new Date();
    while (true) {
      if (dates.has(dstr(check))) { count++; check.setDate(check.getDate() - 1); } else break;
    }
    setStreak(count);
  }, [state.applications, state.contacts, state.tasks, state.dailyNotes]);

  // ---------- APPLICATIONS ----------
  const addApplication = useCallback(async (data) => {
    try {
      const created = await api.post('/api/applications', data);
      setState(s => ({ ...s, applications: [created, ...s.applications] }));
      return created;
    } catch (e) { toast.error(e.message || 'Add application failed'); throw e; }
  }, [toast]);

  const updateApplication = useCallback(async (id, updates) => {
    try {
      const updated = await api.patch(`/api/applications/${id}`, updates);
      setState(s => ({ ...s, applications: s.applications.map(a => a.id === id ? updated : a) }));
      return updated;
    } catch (e) { toast.error(e.message || 'Update application failed'); throw e; }
  }, [toast]);

  const deleteApplication = useCallback(async (id) => {
    try {
      await api.del(`/api/applications/${id}`);
      setState(s => ({ ...s, applications: s.applications.filter(a => a.id !== id) }));
    } catch (e) { toast.error(e.message || 'Delete application failed'); throw e; }
  }, [toast]);

  // ---------- CONTACTS ----------
  const addContact = useCallback(async (data) => {
    try {
      const created = await api.post('/api/contacts', data);
      setState(s => ({ ...s, contacts: [created, ...s.contacts] }));
      return created;
    } catch (e) { toast.error(e.message || 'Add contact failed'); throw e; }
  }, [toast]);

  const updateContact = useCallback(async (id, updates) => {
    try {
      const updated = await api.patch(`/api/contacts/${id}`, updates);
      setState(s => ({ ...s, contacts: s.contacts.map(c => c.id === id ? updated : c) }));
      return updated;
    } catch (e) { toast.error(e.message || 'Update contact failed'); throw e; }
  }, [toast]);

  const deleteContact = useCallback(async (id) => {
    try {
      await api.del(`/api/contacts/${id}`);
      setState(s => ({ ...s, contacts: s.contacts.filter(c => c.id !== id) }));
    } catch (e) { toast.error(e.message || 'Delete contact failed'); throw e; }
  }, [toast]);

  // ---------- TASKS ----------
  const addTask = useCallback(async (data) => {
    try {
      const created = await api.post('/api/tasks', data);
      setState(s => ({ ...s, tasks: [created, ...s.tasks] }));
      return created;
    } catch (e) { toast.error(e.message || 'Add task failed'); throw e; }
  }, [toast]);

  const updateTask = useCallback(async (id, updates) => {
    try {
      const updated = await api.patch(`/api/tasks/${id}`, updates);
      setState(s => ({ ...s, tasks: s.tasks.map(t => t.id === id ? updated : t) }));
      return updated;
    } catch (e) { toast.error(e.message || 'Update task failed'); throw e; }
  }, [toast]);

  const deleteTask = useCallback(async (id) => {
    try {
      await api.del(`/api/tasks/${id}`);
      setState(s => ({ ...s, tasks: s.tasks.filter(t => t.id !== id) }));
    } catch (e) { toast.error(e.message || 'Delete task failed'); throw e; }
  }, [toast]);

  const toggleTask = useCallback(async (id) => {
    const cur = state.tasks.find(t => t.id === id);
    if (!cur) return;
    const nextCompleted = !cur.completed;
    try {
      const updated = await api.patch(`/api/tasks/${id}`, { completed: nextCompleted });
      setState(s => ({ ...s, tasks: s.tasks.map(t => t.id === id ? updated : t) }));
    } catch (e) { toast.error(e.message || 'Update task failed'); }
  }, [state.tasks, toast]);

  const rescheduleTask = useCallback(async (id, newDate) => {
    try {
      const updated = await api.patch(`/api/tasks/${id}`, { date: newDate });
      setState(s => ({ ...s, tasks: s.tasks.map(t => t.id === id ? updated : t) }));
    } catch (e) { toast.error(e.message || 'Reschedule failed'); }
  }, [toast]);

  // ---------- DAILY NOTES ----------
  const saveDailyNote = useCallback(async (dateISO, data) => {
    try {
      const saved = await api.put(`/api/daily-notes/${dateISO}`, data);
      setState(s => {
        const exists = s.dailyNotes.find(n => n.date === saved.date);
        if (exists) return { ...s, dailyNotes: s.dailyNotes.map(n => n.date === saved.date ? saved : n) };
        return { ...s, dailyNotes: [saved, ...s.dailyNotes] };
      });
      return saved;
    } catch (e) { toast.error(e.message || 'Save note failed'); throw e; }
  }, [toast]);

  const deleteDailyNote = useCallback(async (id) => {
    try {
      await api.del(`/api/daily-notes/${id}`);
      setState(s => ({ ...s, dailyNotes: s.dailyNotes.filter(n => n.id !== id) }));
    } catch (e) { toast.error(e.message || 'Delete note failed'); }
  }, [toast]);

  // ---------- PROFILE / PREFERENCES ----------
  const updateProfile = useCallback(async (updates) => {
    try {
      const saved = await api.patch('/api/profile', updates);
      setState(s => ({ ...s, profile: saved }));
      return saved;
    } catch (e) { toast.error(e.message || 'Save profile failed'); throw e; }
  }, [toast]);

  const updatePreferences = useCallback(async (updates) => {
    try {
      const saved = await api.patch('/api/preferences', updates);
      setState(s => ({ ...s, preferences: saved }));
      return saved;
    } catch (e) { toast.error(e.message || 'Save preferences failed'); throw e; }
  }, [toast]);

  // ---------- CATEGORIES ----------
  const addCategory = useCallback(async (kind, name) => {
    try {
      const cats = await api.post('/api/categories/add', { kind, name });
      setState(s => ({ ...s, categories: cats }));
      return cats;
    } catch (e) { toast.error(e.message || 'Add category failed'); throw e; }
  }, [toast]);

  const renameCategory = useCallback(async (kind, oldName, newName) => {
    try {
      const cats = await api.post('/api/categories/rename', { kind, oldName, newName });
      setState(s => ({ ...s, categories: cats }));
      // Renames cascade on records — refetch affected collections to stay in sync
      await refreshAll();
      return cats;
    } catch (e) { toast.error(e.message || 'Rename failed'); throw e; }
  }, [toast, refreshAll]);

  const deleteCategory = useCallback(async (kind, name) => {
    try {
      const cats = await api.post('/api/categories/delete', { kind, name });
      setState(s => ({ ...s, categories: cats }));
      await refreshAll();
      return cats;
    } catch (e) { toast.error(e.message || 'Delete category failed'); throw e; }
  }, [toast, refreshAll]);

  const moveCategoryItems = useCallback(async (kind, targetCategory, itemIds) => {
    try {
      const cats = await api.post('/api/categories/move', { kind, targetCategory, itemIds });
      setState(s => ({ ...s, categories: cats }));
      await refreshAll();
      return cats;
    } catch (e) { toast.error(e.message || 'Move failed'); throw e; }
  }, [toast, refreshAll]);

  // Back-compat shims for the old Settings.jsx signature; 5.7 will replace the Settings handlers.
  const updateCategories = useCallback(async (newCats, changedItems) => {
    try {
      // changedItems maps kind -> { oldName: newName }
      for (const kind of Object.keys(changedItems || {})) {
        for (const [oldName, newName] of Object.entries(changedItems[kind] || {})) {
          if (newName === 'Other') {
            await api.post('/api/categories/delete', { kind, name: oldName });
          } else if (newName && newName !== oldName) {
            await api.post('/api/categories/rename', { kind, oldName, newName });
          }
        }
      }
      await refreshAll();
      toast.success('Categories updated');
    } catch (e) { toast.error(e.message || 'Update categories failed'); }
  }, [refreshAll, toast]);

  // ---------- CAREER ROLES ----------
  const addCareerRole = useCallback(async (data) => {
    try {
      const created = await api.post('/api/career-roles', data);
      // If new role is primary, backend unsets others — refetch roles
      await refreshAll();
      return created;
    } catch (e) { toast.error(e.message || 'Add role failed'); throw e; }
  }, [refreshAll, toast]);

  const updateCareerRole = useCallback(async (id, updates) => {
    try {
      const updated = await api.patch(`/api/career-roles/${id}`, updates);
      if (updates.isPrimary) await refreshAll();
      else setState(s => ({ ...s, careerRoles: s.careerRoles.map(r => r.id === id ? updated : r) }));
      return updated;
    } catch (e) { toast.error(e.message || 'Update role failed'); throw e; }
  }, [refreshAll, toast]);

  const deleteCareerRole = useCallback(async (id) => {
    try {
      await api.del(`/api/career-roles/${id}`);
      await refreshAll();
    } catch (e) { toast.error(e.message || 'Delete role failed'); throw e; }
  }, [refreshAll, toast]);

  const setPrimaryCareerRole = useCallback(async (id) => {
    try {
      await api.patch(`/api/career-roles/${id}`, { isPrimary: true });
      await refreshAll();
    } catch (e) { toast.error(e.message || 'Set primary failed'); }
  }, [refreshAll, toast]);

  // ---------- CLEAR / IMPORT (called by 5.7 Settings) ----------
  const clearAllData = useCallback(async () => {
    try {
      await api.post('/api/data/clear');
      await refreshAll();
      toast.success('All data cleared');
    } catch (e) { toast.error(e.message || 'Clear failed'); throw e; }
  }, [refreshAll, toast]);

  const replaceAll = useCallback(async (incoming) => {
    try {
      await api.post('/api/import', incoming);
      await refreshAll();
      toast.success('Data restored');
    } catch (e) { toast.error(e.message || 'Import failed'); throw e; }
  }, [refreshAll, toast]);

  const value = {
    ...state,
    dataLoading,
    streak,
    unreadCount,
    notifications, markAllRead, clearAllNotifications,
    refreshAll,
    addApplication, updateApplication, deleteApplication,
    addContact, updateContact, deleteContact,
    addTask, updateTask, deleteTask, toggleTask, rescheduleTask,
    saveDailyNote, deleteDailyNote,
    updateProfile, updatePreferences,
    // categories
    addCategory, renameCategory, deleteCategory, moveCategoryItems, updateCategories,
    // career roles
    addCareerRole, updateCareerRole, deleteCareerRole, setPrimaryCareerRole,
    // data
    clearAllData, replaceAll,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside <DataProvider>');
  return ctx;
}