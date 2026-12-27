import { useState, useRef, useEffect } from 'react';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { User, Sliders, Tag, Download, AlertTriangle, Plus, Trash2, Edit2, Check, X, FileJson, BrainCircuit, Camera, Briefcase } from 'lucide-react';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import CareerRoleCard from '../components/dashboard/CareerRoleCard';
import { createEmptyCareerRole } from '../data/defaults';

const pad = (n) => String(n).padStart(2, '0');
const localDateStr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayStr = () => localDateStr(new Date());
const daysBetween = (fromISO, toISO) => {
  if (!fromISO || !toISO) return null;
  const a = new Date(fromISO); const b = new Date(toISO);
  if (isNaN(a.getTime()) || isNaN(b.getTime())) return null;
  const a0 = new Date(a.getFullYear(), a.getMonth(), a.getDate());
  const b0 = new Date(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((b0 - a0) / 86400000);
};
const trunc = (s, n) => { if (!s) return ''; const t = String(s).replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n) + '…' : t; };
const dateOnly = (v) => (v ? String(v).split('T')[0] : '');

export default function Settings() {
  const { profile, updateProfile, preferences, updatePreferences, categories, updateCategories, moveCategoryItems, applications, contacts, tasks, dailyNotes, careerRoles, streak, addCareerRole, updateCareerRole, deleteCareerRole, setPrimaryCareerRole, replaceAll, clearAllData } = useData();
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('profile');
  const [profileSubTab, setProfileSubTab] = useState('personal');
  const [catTab, setCatTab] = useState('sources');
  const fileInputRef = useRef(null);
  const imageInputRef = useRef(null);

  const seedProfileForm = (p) => {
    const base = { ...p };
    if (!base.firstName && !base.lastName && base.name) {
      const parts = base.name.trim().split(/\s+/);
      base.firstName = parts[0] || '';
      base.lastName = parts.slice(1).join(' ') || '';
    }
    return base;
  };

  const [profileForm, setProfileForm] = useState(() => seedProfileForm(profile));
  useEffect(() => { setProfileForm(seedProfileForm(profile)); }, [profile]);

  const handleProfileSave = (e) => {
    e.preventDefault();
    const { aboutMe, resumeUrl, portfolio, ...rest } = profileForm;
    const fullName = `${(rest.firstName || '').trim()} ${(rest.lastName || '').trim()}`.trim();
    updateProfile({ ...rest, name: fullName });
    toast.success('Profile saved');
  };
  const handlePreferenceChange = (e) => {
    const { name, value, type, checked } = e.target;
    updatePreferences({ [name]: type === 'checkbox' ? checked : value });
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { toast.error('Image must be less than 2MB'); return; }
    const reader = new FileReader();
    reader.onloadend = () => {
      setProfileForm(prev => ({ ...prev, profilePic: reader.result }));
      toast.success('Image loaded. Click "Save Profile" to apply.');
    };
    reader.readAsDataURL(file);
  };

  // ---------- CATEGORIES ----------
  const [newCatName, setNewCatName] = useState('');
  const [editingCat, setEditingCat] = useState({ oldName: '', newName: '' });
  const [targetCategory, setTargetCategory] = useState('');
  const [selectedItems, setSelectedItems] = useState([]);

  const getCategoryList = () => categories[catTab];

  const handleAddCategory = () => {
    const name = newCatName.trim();
    if (!name) return;
    const currentList = getCategoryList();
    if (currentList.includes(name)) { toast.error('Category already exists'); return; }
    const otherIndex = currentList.indexOf('Other');
    const newList = [...currentList];
    if (otherIndex !== -1) newList.splice(otherIndex, 0, name);
    else newList.push(name);
    updateCategories({ ...categories, [catTab]: newList }, {});
    setNewCatName(''); toast.success('Category added');
  };

  const handleDeleteCategory = (cat) => {
    if (cat === 'Other') { toast.error('Cannot delete "Other"'); return; }
    const newList = getCategoryList().filter(c => c !== cat);
    updateCategories({ ...categories, [catTab]: newList }, { [catTab]: { [cat]: 'Other' } });
    toast.success('Category deleted. Items moved to Other.');
  };

  const handleSaveRename = (oldName) => {
    const newName = editingCat.newName.trim();
    if (!newName || newName === oldName) { setEditingCat({ oldName: '', newName: '' }); return; }
    const newList = getCategoryList().map(c => c === oldName ? newName : c);
    updateCategories({ ...categories, [catTab]: newList }, { [catTab]: { [oldName]: newName } });
    setEditingCat({ oldName: '', newName: '' }); toast.success('Category renamed');
  };

  const handleMoveItems = () => {
    if (!targetCategory) { toast.error('Select a target category'); return; }
    moveCategoryItems(catTab, targetCategory, selectedItems);
    setSelectedItems([]); setTargetCategory('');
  };

  // ---------- EXPORT / IMPORT ----------
  const downloadFile = (content, filename, type) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJSON = () => {
    const backup = {
      schemaVersion: 2,
      exportedAt: new Date().toISOString(),
      applications, contacts, tasks, dailyNotes, careerRoles, preferences, profile, categories,
    };
    downloadFile(JSON.stringify(backup, null, 2), `jobpilot-backup-${new Date().toISOString().split('T')[0]}.json`, 'application/json');
    toast.success('Backup downloaded');
  };

  const handleExportAI = () => {
    const today = todayStr();

    const hasReached = (app, st) => app.status === st || (app.statusHistory || []).some(h => h.to === st);
    const interviews = applications.filter(a => hasReached(a, 'Interview')).length;
    const offers = applications.filter(a => hasReached(a, 'Selected')).length;
    const rejections = applications.filter(a => hasReached(a, 'Rejected')).length;
    const appliedLast7 = applications.filter(a => { const d = daysBetween(dateOnly(a.appliedDate), today); return d !== null && d >= 0 && d <= 7; }).length;
    const appliedLast30 = applications.filter(a => { const d = daysBetween(dateOnly(a.appliedDate), today); return d !== null && d >= 0 && d <= 30; }).length;
    const responseRate = applications.length > 0 ? Math.round(((interviews + rejections) / applications.length) * 100) : 0;

    const dueApps = applications.filter(a => a.status === 'Follow-up');
    const dueContacts = contacts.filter(c => c.responseStatus === 'Follow-up');

    let md = `# JobPilot — AI Career Brief\n\n`;
    md += `> ⚠️ This file contains personal job-search data. Review it before pasting into any AI tool.\n\n`;
    md += `**Generated:** ${new Date().toLocaleString()}\n`;
    md += `**Today:** ${today}\n\n`;

    md += `---\n\n## The Prompt\n\n`;
    md += `You are an expert career coach and job-search strategist. Below is a full snapshot of my job search: my profile, my target career roles, every application with its status history, my networking contacts, my tasks, my recent daily logs, and derived statistics.\n\n`;
    md += `Please analyze it and reply in **Markdown** with the following sections:\n\n`;
    md += `1. **Pipeline Health** — summarize where my search stands. Call out what's working and what's stalling (use the stats and days-in-status).\n`;
    md += `2. **Top 5 Priority Actions for This Week** — ranked, specific, and actionable. Each action should say what to do, to whom (company/contact), and why.\n`;
    md += `3. **Follow-ups to Send Now** — for each application/contact currently in Follow-up, give a short draft message (email or LinkedIn) I can adapt.\n`;
    md += `4. **Profile & Role Gaps** — compare my primary role's skills/projects against the roles and companies I'm targeting. What's missing or weakly represented?\n`;
    md += `5. **Application Quality** — based on the roles, salaries, sources, and statuses, where am I under- or over-indexing? Which sources are producing interviews?\n`;
    md += `6. **Networking Plan** — who to contact next and what to say, based on my contacts and their referral/response status.\n`;
    md += `7. **7-Day Plan** — a day-by-day plan (Day 1 to Day 7) with concrete tasks.\n`;
    md += `8. **Risks & Blind Spots** — anything I'm likely overlooking (stale applications, missing follow-ups, over-reliance on one source, etc.).\n\n`;
    md += `Be concise, use tables where helpful, and avoid generic advice — ground every recommendation in the data below.\n\n`;

    md += `---\n\n## 1. Profile\n\n`;
    md += `- **Name:** ${[profile.firstName, profile.lastName].filter(Boolean).join(' ') || profile.name || 'N/A'}\n`;
    md += `- **Email:** ${profile.email || 'N/A'}\n`;
    md += `- **Phone:** ${profile.phone || 'N/A'}\n`;
    md += `- **LinkedIn:** ${profile.linkedin || 'N/A'}\n`;
    md += `- **GitHub:** ${profile.github || 'N/A'}\n\n`;

    md += `## 2. Career Roles\n\n`;
    if ((careerRoles || []).length === 0) {
      md += `_No career roles added._\n\n`;
    } else {
      (careerRoles || []).forEach(r => {
        md += `### ${r.title || 'Untitled Role'}${r.isPrimary ? ' — PRIMARY' : ''}\n\n`;
        if (r.aboutMe) md += `**About:** ${r.aboutMe}\n\n`;
        if (r.resumeUrl) md += `- **Resume:** ${r.resumeUrl}\n`;
        if (r.portfolioUrl) md += `- **Portfolio:** ${r.portfolioUrl}\n`;
        if ((r.skills || []).length) md += `- **Skills:** ${r.skills.join(', ')}\n`;
        if ((r.projects || []).length) {
          md += `- **Projects:**\n`;
          r.projects.forEach(p => {
            md += `  - ${p.label || 'Untitled'}${p.url ? ` (${p.url})` : ''}${p.description ? ` — ${p.description}` : ''}\n`;
          });
        }
        md += `\n`;
      });
    }

    md += `## 3. Job Search Stats\n\n`;
    md += `| Metric | Value |\n|---|---|\n`;
    md += `| Total Applications | ${applications.length} |\n`;
    md += `| Interviews (ever) | ${interviews} |\n`;
    md += `| Offers (ever) | ${offers} |\n`;
    md += `| Rejections (ever) | ${rejections} |\n`;
    md += `| Contacts | ${contacts.length} |\n`;
    md += `| Response Rate (interviews+rejections / total) | ${responseRate}% |\n`;
    md += `| Applications last 7 days | ${appliedLast7} |\n`;
    md += `| Applications last 30 days | ${appliedLast30} |\n`;
    md += `| Follow-ups currently due | ${dueApps.length + dueContacts.length} |\n`;
    md += `\n**Funnel:** Applied (${applications.length}) → Interview (${interviews}) → Offer (${offers})\n\n`;

    md += `## 4. Applications (grouped by status)\n\n`;
    if (applications.length === 0) {
      md += `_No applications._\n\n`;
    } else {
      const statuses = ['Applied','Assessment','Interview','Follow-up','Selected','Rejected','No Response','Withdrawn'];
      const byStatus = {};
      statuses.forEach(s => byStatus[s] = []);
      applications.forEach(a => { (byStatus[a.status] || (byStatus[a.status] = [])).push(a); });

      statuses.forEach(st => {
        const list = byStatus[st];
        if (!list || list.length === 0) return;
        md += `### ${st} (${list.length})\n\n`;
        list.sort((a, b) => new Date(b.appliedDate) - new Date(a.appliedDate));
        list.forEach(a => {
          const appliedDays = daysBetween(dateOnly(a.appliedDate), today);
          const hist = a.statusHistory || [];
          const lastChange = hist.length ? hist[hist.length - 1].at : a.createdAt;
          const inStatusDays = lastChange ? daysBetween(dateOnly(lastChange), today) : null;
          md += `- **${a.company}** — ${a.jobTitle}`;
          if (a.location) md += ` · ${a.location}`;
          md += `\n  - Applied: ${dateOnly(a.appliedDate) || 'N/A'}${appliedDays !== null ? ` (${appliedDays}d ago)` : ''}`;
          md += ` · Status: ${a.status}${inStatusDays !== null ? ` (${inStatusDays}d in status)` : ''}`;
          if (a.followUpDate) md += ` · Follow-up: ${dateOnly(a.followUpDate)}`;
          if (a.source) md += ` · Source: ${a.source}`;
          if (a.salary) md += ` · Salary: ${a.salary}`;
          if (a.recruiterName) md += ` · Recruiter: ${a.recruiterName}`;
          md += `\n`;
          if (a.notes) md += `  - Notes: ${trunc(a.notes, 200)}\n`;
          if ((a.statusHistory || []).length > 1) {
            const timeline = a.statusHistory.map(h => `${h.from || '∅'}→${h.to}${h.note ? ` (${h.note})` : ''}`).join(' | ');
            md += `  - History: ${timeline}\n`;
          }
        });
        md += `\n`;
      });
    }

    md += `## 5. Follow-ups Due Now\n\n`;
    if (dueApps.length === 0 && dueContacts.length === 0) {
      md += `_None._\n\n`;
    } else {
      if (dueApps.length) {
        md += `**Applications in Follow-up:**\n`;
        dueApps.forEach(a => {
          const d = daysBetween(dateOnly(a.followUpDate) || dateOnly(a.appliedDate), today);
          md += `- ${a.company} — ${a.jobTitle}${d !== null ? ` (${d}d waiting)` : ''}\n`;
        });
        md += `\n`;
      }
      if (dueContacts.length) {
        md += `**Contacts in Follow-up:**\n`;
        dueContacts.forEach(c => {
          const d = daysBetween(dateOnly(c.nextFollowUp), today);
          md += `- ${c.fullName} — ${c.company || 'Independent'}${d !== null ? ` (${d}d waiting)` : ''}\n`;
        });
        md += `\n`;
      }
    }

    md += `## 6. Contacts (grouped by response status)\n\n`;
    if (contacts.length === 0) {
      md += `_No contacts._\n\n`;
    } else {
      const cStatuses = ['Not Contacted','Message Sent','In Conversation','Follow-up','No Response'];
      const byStatus = {};
      cStatuses.forEach(s => byStatus[s] = []);
      contacts.forEach(c => { (byStatus[c.responseStatus] || (byStatus[c.responseStatus] = [])).push(c); });
      cStatuses.forEach(st => {
        const list = byStatus[st];
        if (!list || list.length === 0) return;
        md += `### ${st} (${list.length})\n\n`;
        list.forEach(c => {
          md += `- **${c.fullName}**${c.designation ? ` — ${c.designation}` : ''}${c.company ? ` @ ${c.company}` : ''}`;
          md += ` · Type: ${c.contactType || 'N/A'}`;
          if (c.referralStatus) md += ` · Referral: ${c.referralStatus}`;
          if (c.nextFollowUp) md += ` · Follow-up: ${dateOnly(c.nextFollowUp)}`;
          if ((c.linkedApplicationIds || []).length) md += ` · Linked apps: ${c.linkedApplicationIds.length}`;
          md += `\n`;
          const hist = c.conversationHistory || [];
          if (hist.length) {
            const last = hist[hist.length - 1];
            md += `  - Last conversation (${dateOnly(last.at)}): ${trunc(last.note, 150)}\n`;
          }
        });
        md += `\n`;
      });
    }

    md += `## 7. Tasks & Consistency\n\n`;
    md += `- **Day Streak:** ${streak}\n`;
    md += `- **Pending tasks today:** ${tasks.filter(t => dateOnly(t.date) === today && !t.completed).length}\n`;
    md += `- **Missed/overdue tasks:** ${tasks.filter(t => !t.completed && dateOnly(t.date) < today).length}\n`;
    const completedLast7 = tasks.filter(t => t.completed && t.completedAt && (daysBetween(dateOnly(t.completedAt), today) >= 0 && daysBetween(dateOnly(t.completedAt), today) <= 7)).length;
    md += `- **Completed last 7 days:** ${completedLast7}\n\n`;

    md += `## 8. Recent Daily Logs\n\n`;
    const recentNotes = [...dailyNotes].filter(n => dateOnly(n.date)).sort((a, b) => dateOnly(b.date).localeCompare(dateOnly(a.date))).slice(0, 3);
    if (recentNotes.length === 0) {
      md += `_No daily logs._\n\n`;
    } else {
      recentNotes.forEach(n => {
        md += `### ${dateOnly(n.date)}\n`;
        if (n.accomplished) md += `- **Accomplished:** ${trunc(n.accomplished, 150)}\n`;
        if (n.problems) md += `- **Problems:** ${trunc(n.problems, 150)}\n`;
        if (n.tomorrow) md += `- **Tomorrow:** ${trunc(n.tomorrow, 150)}\n`;
        if (n.otherNotes) md += `- **Other:** ${trunc(n.otherNotes, 150)}\n`;
        md += `\n`;
      });
    }

    md += `## 9. Preferences / Daily Goals\n\n`;
    md += `- **Apply to X companies/day:** ${preferences?.recommendApps || 10}\n`;
    md += `- **Contact X recruiters/day:** ${preferences?.recommendContacts || 5}\n`;
    md += `- **Today's applications:** ${applications.filter(a => dateOnly(a.appliedDate) === today).length}\n`;
    md += `- **Today's new contacts:** ${contacts.filter(c => dateOnly(c.firstContacted) === today).length}\n\n`;

    md += `---\n\n_End of brief. Please respond with the analysis sections requested above._\n`;

    downloadFile(md, `ai-career-brief-${today}.md`, 'text/markdown');
    toast.success('AI Brief downloaded');
  };

  const handleImportJSON = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target.result);
        if (!data.applications || !data.contacts) throw new Error('Invalid backup file');
        if (window.confirm('This will replace ALL current data. Are you sure?')) {
          replaceAll(data); toast.success('Data restored successfully');
        }
      } catch (err) { toast.error('Invalid JSON backup file'); }
    };
    reader.readAsText(file);
    e.target.value = null;
  };

  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const handleClear = () => { clearAllData(); setShowClearConfirm(false); };

  const getOtherItems = () => {
    if (catTab === 'sources') return applications.filter(a => a.source === 'Other');
    if (catTab === 'contactTypes') return contacts.filter(c => c.contactType === 'Other');
    if (catTab === 'taskCategories') return tasks.filter(t => t.category === 'Other');
    return [];
  };

  // ---------- CAREER ROLES ----------
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [roleForm, setRoleForm] = useState(createEmptyCareerRole());
  const [deletingRole, setDeletingRole] = useState(null);
  const [skillsInput, setSkillsInput] = useState('');

  const openAddRole = () => {
    setEditingRole(null);
    setRoleForm(createEmptyCareerRole());
    setSkillsInput('');
    setRoleModalOpen(true);
  };
  const openEditRole = (role) => {
    setEditingRole(role);
    setRoleForm({ ...createEmptyCareerRole(), ...role });
    setSkillsInput((role.skills || []).join(', '));
    setRoleModalOpen(true);
  };
  const handleRoleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setRoleForm(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };
  const handleAddProject = () => {
    setRoleForm(prev => ({ ...prev, projects: [...(prev.projects || []), { label: '', url: '', description: '' }] }));
  };
  const handleProjectChange = (idx, field, value) => {
    setRoleForm(prev => {
      const projects = [...(prev.projects || [])];
      projects[idx] = { ...projects[idx], [field]: value };
      return { ...prev, projects };
    });
  };
  const handleRemoveProject = (idx) => {
    setRoleForm(prev => ({ ...prev, projects: (prev.projects || []).filter((_, i) => i !== idx) }));
  };
  const handleRoleSubmit = (e) => {
    e.preventDefault();
    if (!roleForm.title.trim()) { toast.error('Role title is required.'); return; }
    const skills = skillsInput.split(',').map(s => s.trim()).filter(Boolean);
    const payload = { ...roleForm, skills };
    if (editingRole) {
      updateCareerRole(editingRole.id, payload);
      toast.success('Role updated');
    } else {
      addCareerRole(payload);
      toast.success('Role added');
    }
    setRoleModalOpen(false);
  };
  const handleDeleteRole = () => {
    if (deletingRole) {
      deleteCareerRole(deletingRole.id);
      toast.success('Role deleted');
      setDeletingRole(null);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header"><h1>Settings</h1></div>

      <ul className="nav nav-tabs mb-4">
        <li className="nav-item"><button className={`nav-link ${activeTab === 'profile' ? 'active' : ''}`} onClick={() => setActiveTab('profile')}><User size={16} className="me-1"/> Profile</button></li>
        <li className="nav-item"><button className={`nav-link ${activeTab === 'preferences' ? 'active' : ''}`} onClick={() => setActiveTab('preferences')}><Sliders size={16} className="me-1"/> Preferences</button></li>
        <li className="nav-item"><button className={`nav-link ${activeTab === 'categories' ? 'active' : ''}`} onClick={() => setActiveTab('categories')}><Tag size={16} className="me-1"/> Categories</button></li>
        <li className="nav-item"><button className={`nav-link ${activeTab === 'export' ? 'active' : ''}`} onClick={() => setActiveTab('export')}><Download size={16} className="me-1"/> Data & Export</button></li>
        <li className="nav-item"><button className={`nav-link text-danger ${activeTab === 'danger' ? 'active' : ''}`} onClick={() => setActiveTab('danger')}><AlertTriangle size={16} className="me-1"/> Danger Zone</button></li>
      </ul>

      <div className="tab-content">
        {activeTab === 'profile' && (
          <div className="card"><div className="card-body">
            <ul className="nav nav-pills mb-4">
              <li className="nav-item"><button className={`nav-link ${profileSubTab === 'personal' ? 'active' : ''}`} onClick={() => setProfileSubTab('personal')}><User size={14} className="me-1"/> Personal Information</button></li>
              <li className="nav-item"><button className={`nav-link ${profileSubTab === 'roles' ? 'active' : ''}`} onClick={() => setProfileSubTab('roles')}><Briefcase size={14} className="me-1"/> Career Roles</button></li>
            </ul>

            {profileSubTab === 'personal' && (
              <form onSubmit={handleProfileSave}>
                <div className="row g-4 mb-4 align-items-center">
                  <div className="col-auto">
                    <div className="position-relative">
                      <div className="bg-primary text-white rounded-circle d-flex align-items-center justify-content-center shadow-sm overflow-hidden" style={{ width: 80, height: 80, fontSize: 28, fontWeight: 600 }}>
                        {profileForm.profilePic ? <img src={profileForm.profilePic} alt="Profile" className="w-100 h-100 object-fit-cover" /> : (profileForm.name ? profileForm.name.split(' ').map(n => n[0]).join('').substring(0,2).toUpperCase() : 'U')}
                      </div>
                      <button type="button" className="btn btn-sm btn-light border position-absolute bottom-0 end-0 rounded-circle p-1 shadow-sm" onClick={() => imageInputRef.current.click()} title="Upload Photo">
                        <Camera size={14} />
                      </button>
                      <input type="file" ref={imageInputRef} hidden accept="image/*" onChange={handleImageUpload} />
                    </div>
                  </div>
                  <div className="col">
                    <h6 className="mb-1">Profile Picture</h6>
                    <div className="text-muted small">Upload a square image (max 2MB). This will be used in the Header, Sidebar, and Dashboard.</div>
                  </div>
                </div>
                <div className="row g-3">
                  <div className="col-md-6"><label className="form-label">First Name</label><input type="text" className="form-control" value={profileForm.firstName || ''} onChange={e => setProfileForm({...profileForm, firstName: e.target.value})} /></div>
                  <div className="col-md-6"><label className="form-label">Last Name</label><input type="text" className="form-control" value={profileForm.lastName || ''} onChange={e => setProfileForm({...profileForm, lastName: e.target.value})} /></div>
                  <div className="col-md-6"><label className="form-label">Phone</label><input type="text" className="form-control" value={profileForm.phone || ''} onChange={e => setProfileForm({...profileForm, phone: e.target.value})} /></div>
                  <div className="col-md-6"><label className="form-label">Email</label><input type="email" className="form-control" value={profileForm.email || ''} onChange={e => setProfileForm({...profileForm, email: e.target.value})} /></div>
                  <div className="col-md-6"><label className="form-label">LinkedIn URL</label><input type="url" className="form-control" value={profileForm.linkedin || ''} onChange={e => setProfileForm({...profileForm, linkedin: e.target.value})} /></div>
                  <div className="col-md-6"><label className="form-label">GitHub URL</label><input type="url" className="form-control" value={profileForm.github || ''} onChange={e => setProfileForm({...profileForm, github: e.target.value})} /></div>
                </div>
                <div className="d-flex justify-content-end mt-4"><button type="submit" className="btn btn-primary">Save Profile</button></div>
              </form>
            )}

            {profileSubTab === 'roles' && (
              <CareerRoleCard
                roles={careerRoles || []}
                onAdd={openAddRole}
                onEdit={openEditRole}
                onDelete={setDeletingRole}
                onSetPrimary={setPrimaryCareerRole}
              />
            )}
          </div></div>
        )}

        {activeTab === 'preferences' && (
          <div className="card"><div className="card-body">
            <h5 className="mb-4">Preferences</h5>
            <div className="mb-4">
              <label className="form-label fw-bold">Theme</label>
              <div className="d-flex gap-3">
                <button className={`btn ${preferences.theme === 'light' ? 'btn-primary' : 'btn-outline-secondary'}`} onClick={() => updatePreferences({ theme: 'light' })}>Light</button>
                <button className={`btn ${preferences.theme === 'dark' ? 'btn-primary' : 'btn-outline-secondary'}`} onClick={() => updatePreferences({ theme: 'dark' })}>Dark</button>
              </div>
            </div>
            <div className="mb-4">
              <label className="form-label fw-bold">Daily Goals</label>
              <div className="row g-3">
                <div className="col-md-6"><label className="form-label">Apply to X companies</label><input type="number" className="form-control" name="recommendApps" value={preferences.recommendApps || 10} onChange={handlePreferenceChange} /></div>
                <div className="col-md-6"><label className="form-label">Contact X recruiters</label><input type="number" className="form-control" name="recommendContacts" value={preferences.recommendContacts || 5} onChange={handlePreferenceChange} /></div>
              </div>
            </div>
            <div className="form-check form-switch mb-3">
              <input className="form-check-input" type="checkbox" id="showRecs" name="showRecommendations" checked={preferences.showRecommendations !== false} onChange={handlePreferenceChange} />
              <label className="form-check-label" htmlFor="showRecs">Show Recommended Tasks</label>
            </div>
            <div className="form-check form-switch">
              <input className="form-check-input" type="checkbox" id="showMotivational" name="showMotivationalPics" checked={preferences.showMotivationalPics !== false} onChange={handlePreferenceChange} />
              <label className="form-check-label" htmlFor="showMotivational">Show Motivational Quotes (Daily Activity)</label>
            </div>
          </div></div>
        )}

        {activeTab === 'categories' && (
          <div className="card"><div className="card-body">
            <h5 className="mb-4">Categories</h5>
            <ul className="nav nav-pills mb-4">
              <li className="nav-item"><button className={`nav-link ${catTab === 'sources' ? 'active' : ''}`} onClick={() => { setCatTab('sources'); setSelectedItems([]); }}>Application Sources</button></li>
              <li className="nav-item"><button className={`nav-link ${catTab === 'contactTypes' ? 'active' : ''}`} onClick={() => { setCatTab('contactTypes'); setSelectedItems([]); }}>Contact Types</button></li>
              <li className="nav-item"><button className={`nav-link ${catTab === 'taskCategories' ? 'active' : ''}`} onClick={() => { setCatTab('taskCategories'); setSelectedItems([]); }}>Task Categories</button></li>
            </ul>
            <div className="d-flex gap-2 mb-4">
              <input type="text" className="form-control" placeholder="Add new category..." value={newCatName} onChange={e => setNewCatName(e.target.value)} />
              <button className="btn btn-primary" onClick={handleAddCategory}><Plus size={16} className="me-1"/> Add</button>
            </div>
            <div className="table-responsive">
              <table className="table table-sm align-middle">
                <tbody>
                  {getCategoryList().map(cat => (
                    <tr key={cat}>
                      <td>
                        {editingCat.oldName === cat ? (
                          <div className="d-flex gap-2">
                            <input type="text" className="form-control form-control-sm" value={editingCat.newName} onChange={e => setEditingCat({...editingCat, newName: e.target.value})} autoFocus />
                            <button className="btn btn-sm btn-success" onClick={() => handleSaveRename(cat)}><Check size={14}/></button>
                            <button className="btn btn-sm btn-secondary" onClick={() => setEditingCat({ oldName: '', newName: '' })}><X size={14}/></button>
                          </div>
                        ) : (<span className="fw-medium">{cat}</span>)}
                      </td>
                      <td className="text-end">
                        {cat !== 'Other' && (
                          <>
                            <button className="btn btn-sm btn-link text-primary" onClick={() => setEditingCat({ oldName: cat, newName: cat })}><Edit2 size={14}/></button>
                            <button className="btn btn-sm btn-link text-danger" onClick={() => handleDeleteCategory(cat)}><Trash2 size={14}/></button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {getOtherItems().length > 0 && (
              <div className="bg-light p-3 rounded mt-4 border">
                <h6 className="mb-3">Move items out of "Other"</h6>
                <div className="d-flex gap-2 mb-3">
                  <select className="form-select form-select-sm" style={{ maxWidth: 250 }} value={targetCategory} onChange={e => setTargetCategory(e.target.value)}>
                    <option value="">Select target category...</option>
                    {getCategoryList().filter(c => c !== 'Other').map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <button className="btn btn-sm btn-primary" disabled={selectedItems.length === 0 || !targetCategory} onClick={handleMoveItems}>Move Selected ({selectedItems.length})</button>
                </div>
                <div className="table-responsive" style={{ maxHeight: 200, overflowY: 'auto' }}>
                  <table className="table table-sm table-hover">
                    <thead><tr><th style={{width: 40}}></th><th>Item</th></tr></thead>
                    <tbody>
                      {getOtherItems().map(item => (
                        <tr key={item.id}>
                          <td><input type="checkbox" className="form-check-input" checked={selectedItems.includes(item.id)} onChange={e => {
                            if (e.target.checked) setSelectedItems([...selectedItems, item.id]);
                            else setSelectedItems(selectedItems.filter(id => id !== item.id));
                          }} /></td>
                          <td>{catTab === 'sources' ? `${item.company} - ${item.jobTitle}` : catTab === 'contactTypes' ? `${item.fullName} - ${item.company}` : item.title}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div></div>
        )}

        {activeTab === 'export' && (
          <div className="card"><div className="card-body">
            <h5 className="mb-4">Data Management</h5>
            <div className="row g-3">
              <div className="col-md-6">
                <div className="border rounded p-3 h-100">
                  <h6 className="fw-bold"><FileJson size={16} className="me-1"/> JSON Backup (Recommended)</h6>
                  <p className="text-muted small">Preserves all data, history, and links. Use this to backup or move to another device.</p>
                  <div className="d-flex gap-2">
                    <button className="btn btn-outline-primary btn-sm flex-grow-1" onClick={handleExportJSON}>Export</button>
                    <button className="btn btn-outline-success btn-sm flex-grow-1" onClick={() => fileInputRef.current.click()}>Import</button>
                  </div>
                  <input type="file" ref={fileInputRef} hidden accept=".json" onChange={handleImportJSON} />
                </div>
              </div>
              <div className="col-md-6">
                <div className="border rounded p-3 h-100 bg-light">
                  <h6 className="fw-bold"><BrainCircuit size={16} className="me-1"/> AI Career Brief</h6>
                  <p className="text-muted small">Export your profile, roles, applications, contacts, tasks and logs as a Markdown brief to feed into ChatGPT or Claude.</p>
                  <button className="btn btn-primary btn-sm" onClick={handleExportAI}>Download AI Brief</button>
                </div>
              </div>
            </div>
          </div></div>
        )}

        {activeTab === 'danger' && (
          <div className="card border-danger"><div className="card-body">
            <h5 className="text-danger mb-3"><AlertTriangle size={20} className="me-2"/> Danger Zone</h5>
            <p className="text-muted">Once you clear your data, it cannot be recovered. Please make sure you have exported a JSON backup.</p>
            <button className="btn btn-danger" onClick={() => setShowClearConfirm(true)}>Clear All Data</button>
          </div></div>
        )}
      </div>

      {roleModalOpen && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(15,23,42,0.5)', overflowY: 'auto' }} tabIndex="-1">
          <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable" style={{ maxHeight: '90vh', margin: '1.75rem auto' }}>
            <div className="modal-content" style={{ maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
              <div className="modal-header flex-shrink-0">
                <h5 className="modal-title">{editingRole ? 'Edit Career Role' : 'Add Career Role'}</h5>
                <button type="button" className="btn-close" onClick={() => setRoleModalOpen(false)}></button>
              </div>
              <form onSubmit={handleRoleSubmit} style={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}>
                <div className="modal-body" style={{ overflowY: 'auto', flex: 1 }}>
                  <div className="row g-3">
                    <div className="col-12"><label className="form-label">Role Title <span className="required">*</span></label><input type="text" className="form-control" name="title" value={roleForm.title || ''} onChange={handleRoleChange} required /></div>
                    <div className="col-12"><label className="form-label">About Me (for this role)</label><textarea className="form-control" name="aboutMe" rows="3" value={roleForm.aboutMe || ''} onChange={handleRoleChange}></textarea></div>
                    <div className="col-md-6"><label className="form-label">Resume URL</label><input type="url" className="form-control" name="resumeUrl" value={roleForm.resumeUrl || ''} onChange={handleRoleChange} /></div>
                    <div className="col-md-6"><label className="form-label">Portfolio URL</label><input type="url" className="form-control" name="portfolioUrl" value={roleForm.portfolioUrl || ''} onChange={handleRoleChange} /></div>
                    <div className="col-12">
                      <label className="form-label">Skills (comma-separated)</label>
                      <input type="text" className="form-control" value={skillsInput} onChange={e => setSkillsInput(e.target.value)} placeholder="React, Node.js, TypeScript" />
                    </div>
                    <div className="col-12">
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <label className="form-label mb-0">Projects</label>
                        <button type="button" className="btn btn-sm btn-outline-primary" onClick={handleAddProject}><Plus size={14} className="me-1"/> Add Project</button>
                      </div>
                      {(roleForm.projects || []).length === 0 ? (
                        <div className="text-muted small">No projects yet.</div>
                      ) : (
                        <div className="d-flex flex-column gap-2">
                          {(roleForm.projects || []).map((p, idx) => (
                            <div key={idx} className="border rounded p-2">
                              <div className="row g-2">
                                <div className="col-md-4"><input type="text" className="form-control form-control-sm" placeholder="Label" value={p.label || ''} onChange={e => handleProjectChange(idx, 'label', e.target.value)} /></div>
                                <div className="col-md-8"><input type="url" className="form-control form-control-sm" placeholder="https://..." value={p.url || ''} onChange={e => handleProjectChange(idx, 'url', e.target.value)} /></div>
                                <div className="col-12 d-flex gap-2">
                                  <input type="text" className="form-control form-control-sm" placeholder="Short description" value={p.description || ''} onChange={e => handleProjectChange(idx, 'description', e.target.value)} />
                                  <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => handleRemoveProject(idx)}><Trash2 size={14}/></button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="col-12">
                      <div className="form-check">
                        <input className="form-check-input" type="checkbox" id="rolePrimary" name="isPrimary" checked={!!roleForm.isPrimary} onChange={handleRoleChange} />
                        <label className="form-check-label" htmlFor="rolePrimary">Set as primary role</label>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="modal-footer flex-shrink-0">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setRoleModalOpen(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">{editingRole ? 'Save Changes' : 'Add Role'}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog isOpen={!!deletingRole} title="Delete Career Role" message={`Are you sure you want to delete "${deletingRole?.title}"? This cannot be undone.`} onConfirm={handleDeleteRole} onCancel={() => setDeletingRole(null)} />
      <ConfirmDialog isOpen={showClearConfirm} title="Clear All Data" message="This will permanently delete ALL applications, contacts, tasks, notes, and career roles. Are you sure?" onConfirm={handleClear} onCancel={() => setShowClearConfirm(false)} confirmText="Yes, Delete Everything" />
    </div>
  );
}