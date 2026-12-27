import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { loadAll, saveAll, clearAll } from '../utils/storage';
import { generateId } from '../utils/ids';
import { todayISO, addDays, toISODate } from '../utils/dates';
import { useToast } from './ToastContext';
import { TERMINAL_APP_STATUSES, RESPONSE_STATUSES } from '../data/constants';
import { defaultCareerRoles } from '../data/defaults';

const DataContext = createContext(null);
function nowISO() { return new Date().toISOString(); }

const CONTACT_TERMINAL = ['No Response'];

const normalizeContactStatus = (s) => {
  if (RESPONSE_STATUSES.includes(s)) return s;
  if (s === 'Replied') return 'In Conversation';
  if (s === 'Seen') return 'Message Sent';
  return 'Not Contacted';
};

const calcFollowUp = (status, baseDate) => {
  if (TERMINAL_APP_STATUSES.includes(status)) return '';
  if (status === 'Follow-up') return todayISO();
  const base = baseDate ? toISODate(baseDate) : todayISO();
  return addDays(base, 5);
};

const calcContactFollowUp = (status, baseDate) => {
  if (status === 'No Response') return '';
  if (status === 'Follow-up') return todayISO();
  if (status === 'Not Contacted') return '';
  const base = baseDate ? toISODate(baseDate) : todayISO();
  return addDays(base, 3);
};

const daysSinceEnteredFollowUp = (app) => {
  const history = app.statusHistory || [];
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].to === 'Follow-up') {
      const entered = new Date(history[i].at);
      if (isNaN(entered.getTime())) return null;
      const today = new Date(todayISO());
      return Math.floor((today - new Date(entered.toISOString().split('T')[0])) / 86400000);
    }
  }
  return null;
};

const daysSinceContactFollowUp = (c) => {
  if (!c.followUpStartedAt) return null;
  const entered = new Date(c.followUpStartedAt);
  if (isNaN(entered.getTime())) return null;
  const today = new Date(todayISO());
  return Math.floor((today - new Date(entered.toISOString().split('T')[0])) / 86400000);
};

export function DataProvider({ children }) {
  const [state, setState] = useState(() => loadAll());
  const [notifications, setNotifications] = useState([]);
  const toast = useToast();

  useEffect(() => {
    if (toast._setNotify) {
      toast._setNotify((message, type) => {
        setNotifications(prev => [{
          id: generateId('notif'), message, type, read: false, createdAt: nowISO()
        }, ...prev]);
      });
    }
  }, [toast]);

  const markAllRead = useCallback(() => { setNotifications(prev => prev.map(n => ({ ...n, read: true }))); }, []);
  const clearAllNotifications = useCallback(() => { setNotifications([]); }, []);
  const unreadCount = notifications.filter(n => !n.read).length;

  // --- STREAK ---
  const [streak, setStreak] = useState(0);
  useEffect(() => {
    const today = todayISO();
    const dates = new Set();
    state.applications.forEach(a => dates.add(a.createdAt?.split('T')[0]));
    state.contacts.forEach(c => { if(c.conversationHistory) c.conversationHistory.forEach(h => dates.add(h.at?.split('T')[0])) });
    state.tasks.forEach(t => dates.add(t.createdAt?.split('T')[0]));
    state.dailyNotes.forEach(n => dates.add(n.date));

    let count = 0;
    let checkDate = new Date(today);
    while (true) {
      const dateStr = checkDate.toISOString().split('T')[0];
      if (dates.has(dateStr)) { count++; checkDate.setDate(checkDate.getDate() - 1); } else break;
    }
    setStreak(count);
  }, [state.applications, state.contacts, state.tasks, state.dailyNotes]);

  // --- AUTO-ENGINE ---
  useEffect(() => {
    setState(prev => {
      let changed = false;
      const today = todayISO();

      const updatedApps = prev.applications.map(app => {
        if (TERMINAL_APP_STATUSES.includes(app.status)) return app;
        if (app.status === 'Follow-up') {
          const days = daysSinceEnteredFollowUp(app);
          if (days !== null && days >= 3) {
            changed = true;
            return { ...app, status: 'No Response', followUpDate: '', statusHistory: [...(app.statusHistory || []), { from: 'Follow-up', to: 'No Response', at: nowISO(), note: 'Auto-updated' }] };
          }
          return app;
        }
        if (app.followUpDate && app.followUpDate <= today) {
          changed = true;
          return { ...app, status: 'Follow-up', followUpDate: today, statusHistory: [...(app.statusHistory || []), { from: app.status, to: 'Follow-up', at: nowISO(), note: 'Auto-updated' }] };
        }
        return app;
      });

      const updatedContacts = prev.contacts.map(c => {
        let contact = c;
        const normalized = normalizeContactStatus(c.responseStatus);
        if (normalized !== c.responseStatus) {
          contact = { ...c, responseStatus: normalized };
          changed = true;
        }
        if (CONTACT_TERMINAL.includes(contact.responseStatus)) return contact;
        if (contact.responseStatus === 'Follow-up') {
          const days = daysSinceContactFollowUp(contact);
          if (days !== null && days >= 3) {
            changed = true;
            return { ...contact, responseStatus: 'No Response', nextFollowUp: '', followUpStartedAt: null, updatedAt: nowISO() };
          }
          return contact;
        }
        if (contact.responseStatus === 'Not Contacted') return contact;
        if (contact.nextFollowUp && contact.nextFollowUp <= today) {
          changed = true;
          return { ...contact, responseStatus: 'Follow-up', nextFollowUp: today, followUpStartedAt: nowISO(), updatedAt: nowISO() };
        }
        return contact;
      });

      return changed ? { ...prev, applications: updatedApps, contacts: updatedContacts } : prev;
    });
  }, []);

  useEffect(() => { saveAll(state); }, [state]);

  // --- APPS CRUD ---
  const addApplication = useCallback((data) => {
    const app = { ...data, id: generateId('app'), followUpDate: calcFollowUp(data.status, data.appliedDate || todayISO()), statusHistory: [{ from: null, to: data.status || 'Applied', at: nowISO() }], createdAt: nowISO(), updatedAt: nowISO() };
    setState(s => ({ ...s, applications: [app, ...s.applications] }));
    return app;
  }, []);
  const updateApplication = useCallback((id, updates) => {
    setState(s => ({ ...s, applications: s.applications.map(a => {
      if (a.id !== id) return a;
      const statusChanged = updates.status && updates.status !== a.status;
      const nextHistory = statusChanged ? [...(a.statusHistory || []), { from: a.status, to: updates.status, at: nowISO() }] : (a.statusHistory || []);
      let nextFollowUp = a.followUpDate;
      if (statusChanged) nextFollowUp = calcFollowUp(updates.status, todayISO());
      return { ...a, ...updates, followUpDate: nextFollowUp, statusHistory: nextHistory, updatedAt: nowISO() };
    }) }));
  }, []);
  const deleteApplication = useCallback((id) => { setState(s => ({ ...s, applications: s.applications.filter(a => a.id !== id) })); }, []);

  // --- CONTACTS CRUD ---
  const addContact = useCallback((data) => {
    const status = normalizeContactStatus(data.responseStatus);
    const base = data.firstContacted || todayISO();
    const nextFollowUp = calcContactFollowUp(status, base);
    const followUpStartedAt = status === 'Follow-up' ? nowISO() : null;
    const newContact = { ...data, responseStatus: status, id: generateId('cnt'), nextFollowUp, followUpStartedAt, createdAt: nowISO(), updatedAt: nowISO() };
    setState(s => ({ ...s, contacts: [newContact, ...s.contacts] }));
    return newContact;
  }, []);
  const updateContact = useCallback((id, updates) => {
    setState(s => ({ ...s, contacts: s.contacts.map(c => {
      if (c.id !== id) return c;
      let next = { ...c, ...updates };
      const statusChanged = updates.responseStatus && updates.responseStatus !== c.responseStatus;
      const historyChanged = updates.conversationHistory && (updates.conversationHistory.length !== (c.conversationHistory || []).length);

      if (historyChanged) {
        next.responseStatus = 'In Conversation';
        next.nextFollowUp = calcContactFollowUp('In Conversation', todayISO());
        next.followUpStartedAt = null;
      } else if (statusChanged) {
        next.responseStatus = normalizeContactStatus(updates.responseStatus);
        next.nextFollowUp = calcContactFollowUp(next.responseStatus, todayISO());
        next.followUpStartedAt = next.responseStatus === 'Follow-up' ? nowISO() : null;
      }
      next.updatedAt = nowISO();
      return next;
    }) }));
  }, []);
  const deleteContact = useCallback((id) => { setState(s => ({ ...s, contacts: s.contacts.filter(c => c.id !== id) })); }, []);

  // --- TASKS ---
  const addTask = useCallback((data) => {
    const t = { ...data, id: generateId('task'), createdAt: nowISO(), updatedAt: nowISO() };
    setState(s => ({ ...s, tasks: [t, ...s.tasks] }));
    return t;
  }, []);
  const updateTask = useCallback((id, updates) => {
    setState(s => ({ ...s, tasks: s.tasks.map(t => t.id === id ? { ...t, ...updates, updatedAt: nowISO() } : t) }));
  }, []);
  const deleteTask = useCallback((id) => { setState(s => ({ ...s, tasks: s.tasks.filter(t => t.id !== id) })); }, []);
  const toggleTask = useCallback((id) => { setState(s => ({ ...s, tasks: s.tasks.map(t => t.id === id ? { ...t, completed: !t.completed, completedAt: !t.completed ? nowISO() : null, updatedAt: nowISO() } : t) })); }, []);
  const rescheduleTask = useCallback((id, newDate) => {
    const today = todayISO();
    const target = newDate || today;
    if (target < today) return;
    setState(s => ({ ...s, tasks: s.tasks.map(t => t.id === id ? { ...t, date: target, updatedAt: nowISO() } : t) }));
  }, []);

  const saveDailyNote = useCallback((dateISO, data) => {
    setState(s => {
      const existing = s.dailyNotes.find(n => n.date === dateISO);
      if (existing) return { ...s, dailyNotes: s.dailyNotes.map(n => n.date === dateISO ? { ...n, ...data, updatedAt: nowISO() } : n) };
      return { ...s, dailyNotes: [{ id: generateId('note'), date: dateISO, ...data, createdAt: nowISO(), updatedAt: nowISO() }, ...s.dailyNotes] };
    });
  }, []);
  const deleteDailyNote = useCallback((id) => { setState(s => ({ ...s, dailyNotes: s.dailyNotes.filter(n => n.id !== id) })); }, []);

  const updateProfile = useCallback((updates) => { setState(s => ({ ...s, profile: { ...s.profile, ...updates } })); }, []);
  const updatePreferences = useCallback((updates) => { setState(s => ({ ...s, preferences: { ...s.preferences, ...updates } })); }, []);
  const updateCategories = useCallback((newCats, changedItems) => {
    setState(s => {
      const { sources, contactTypes, taskCategories } = newCats;
      let newApps = s.applications, newContacts = s.contacts, newTasks = s.tasks;
      if (changedItems?.sources) newApps = s.applications.map(a => changedItems.sources[a.source] ? { ...a, source: changedItems.sources[a.source] } : a);
      if (changedItems?.contactTypes) newContacts = s.contacts.map(c => changedItems.contactTypes[c.contactType] ? { ...c, contactType: changedItems.contactTypes[c.contactType] } : c);
      if (changedItems?.taskCategories) newTasks = s.tasks.map(t => changedItems.taskCategories[t.category] ? { ...t, category: changedItems.taskCategories[t.category] } : t);
      return { ...s, categories: { sources, contactTypes, taskCategories }, applications: newApps, contacts: newContacts, tasks: newTasks };
    });
    toast.success('Categories updated');
  }, [toast]);

  const moveCategoryItems = useCallback((type, targetCategory, itemIds) => {
    setState(s => {
      let newApps = s.applications, newContacts = s.contacts, newTasks = s.tasks;
      if (type === 'sources') newApps = s.applications.map(a => itemIds.includes(a.id) ? { ...a, source: targetCategory } : a);
      if (type === 'contactTypes') newContacts = s.contacts.map(c => itemIds.includes(c.id) ? { ...c, contactType: targetCategory } : c);
      if (type === 'taskCategories') newTasks = s.tasks.map(t => itemIds.includes(t.id) ? { ...t, category: targetCategory } : t);
      return { ...s, applications: newApps, contacts: newContacts, tasks: newTasks };
    });
    toast.success('Items moved');
  }, [toast]);

  // --- CAREER ROLES ---
  const addCareerRole = useCallback((data) => {
    const role = { ...data, id: generateId('role'), isPrimary: false, createdAt: nowISO(), updatedAt: nowISO() };
    setState(s => {
      const existing = s.careerRoles || [];
      const makePrimary = role.isPrimary || existing.length === 0;
      const nextRoles = [...existing.map(r => ({ ...r, isPrimary: makePrimary ? false : r.isPrimary })), { ...role, isPrimary: makePrimary }];
      return { ...s, careerRoles: nextRoles };
    });
    return role;
  }, []);
  const updateCareerRole = useCallback((id, updates) => {
    setState(s => {
      const existing = s.careerRoles || [];
      const nextRoles = existing.map(r => {
        if (r.id !== id) return r;
        let next = { ...r, ...updates, updatedAt: nowISO() };
        return next;
      });
      // If this role is set primary, unset others
      const wasPrimaryNow = updates.isPrimary === true;
      const finalRoles = wasPrimaryNow ? nextRoles.map(r => r.id === id ? r : { ...r, isPrimary: false }) : nextRoles;
      return { ...s, careerRoles: finalRoles };
    });
  }, []);
  const deleteCareerRole = useCallback((id) => {
    setState(s => {
      const existing = s.careerRoles || [];
      const remaining = existing.filter(r => r.id !== id);
      const hadPrimary = existing.find(r => r.id === id)?.isPrimary;
      const finalRoles = (hadPrimary && remaining.length > 0) ? remaining.map((r, i) => ({ ...r, isPrimary: i === 0 })) : remaining;
      return { ...s, careerRoles: finalRoles };
    });
  }, []);
  const setPrimaryCareerRole = useCallback((id) => {
    setState(s => ({ ...s, careerRoles: (s.careerRoles || []).map(r => ({ ...r, isPrimary: r.id === id })) }));
  }, []);

  const clearAllData = useCallback(() => { clearAll(); setState(loadAll()); toast.success('All data cleared'); }, [toast]);
  const replaceAll = useCallback((incoming) => {
    const base = loadAll();
    const next = {
      ...base,
      ...incoming,
      careerRoles: Array.isArray(incoming.careerRoles) ? incoming.careerRoles : defaultCareerRoles,
    };
    // Ensure at most one primary; if none and roles exist, promote first
    if (next.careerRoles.length > 0) {
      const primaryCount = next.careerRoles.filter(r => r.isPrimary).length;
      if (primaryCount === 0) next.careerRoles = next.careerRoles.map((r, i) => ({ ...r, isPrimary: i === 0 }));
      else if (primaryCount > 1) {
        let kept = false;
        next.careerRoles = next.careerRoles.map(r => {
          if (r.isPrimary && !kept) { kept = true; return r; }
          return { ...r, isPrimary: false };
        });
      }
    }
    setState(next);
  }, []);

  const value = {
    ...state, streak, unreadCount,
    notifications, markAllRead, clearAllNotifications,
    addApplication, updateApplication, deleteApplication,
    addContact, updateContact, deleteContact,
    addTask, updateTask, deleteTask, toggleTask, rescheduleTask,
    saveDailyNote, deleteDailyNote,
    updateProfile, updatePreferences, updateCategories, moveCategoryItems,
    addCareerRole, updateCareerRole, deleteCareerRole, setPrimaryCareerRole,
    clearAllData, replaceAll,
  };
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside <DataProvider>');
  return ctx;
}