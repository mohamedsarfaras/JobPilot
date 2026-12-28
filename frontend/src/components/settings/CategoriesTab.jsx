import { useState } from 'react';
import { Plus, Trash2, Edit2, Check, X } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';

const TABS = [
  { key: 'sources', label: 'Application Sources' },
  { key: 'contactTypes', label: 'Contact Types' },
  { key: 'taskCategories', label: 'Task Categories' },
];

export default function CategoriesTab() {
  const {
    categories, applications, contacts, tasks,
    addCategory, renameCategory, deleteCategory, moveCategoryItems,
  } = useData();
  const toast = useToast();

  const [catTab, setCatTab] = useState('sources');
  const [newName, setNewName] = useState('');
  const [editing, setEditing] = useState({ oldName: '', newName: '' });
  const [target, setTarget] = useState('');
  const [selected, setSelected] = useState([]);

  const list = categories[catTab] || [];

  const handleAdd = async () => {
    const name = newName.trim();
    if (!name) return;
    if (list.includes(name)) { toast.error('Category already exists'); return; }
    try {
      await addCategory(catTab, name);
      setNewName('');
      toast.success('Category added');
    } catch { /* context toasts */ }
  };

  const handleDelete = async (cat) => {
    if (cat === 'Other') { toast.error('Cannot delete "Other"'); return; }
    try {
      await deleteCategory(catTab, cat);
      toast.success('Category deleted. Items moved to Other.');
    } catch { /* context toasts */ }
  };

  const handleRenameSave = async (oldName) => {
    const newN = editing.newName.trim();
    if (!newN || newN === oldName) { setEditing({ oldName: '', newName: '' }); return; }
    if (list.includes(newN) && newN !== oldName) { toast.error('Category already exists'); return; }
    try {
      await renameCategory(catTab, oldName, newN);
      setEditing({ oldName: '', newName: '' });
      toast.success('Category renamed');
    } catch { /* context toasts */ }
  };

  const handleMove = async () => {
    if (!target) { toast.error('Select a target category'); return; }
    try {
      await moveCategoryItems(catTab, target, selected);
      setSelected([]); setTarget('');
    } catch { /* context toasts */ }
  };

  const otherItems = () => {
    if (catTab === 'sources') return applications.filter(a => a.source === 'Other');
    if (catTab === 'contactTypes') return contacts.filter(c => c.contactType === 'Other');
    if (catTab === 'taskCategories') return tasks.filter(t => t.category === 'Other');
    return [];
  };

  return (
    <>
      <h5 className="mb-4">Categories</h5>
      <ul className="nav nav-pills mb-4">
        {TABS.map(t => (
          <li className="nav-item" key={t.key}>
            <button className={`nav-link ${catTab === t.key ? 'active' : ''}`} onClick={() => { setCatTab(t.key); setSelected([]); }}>{t.label}</button>
          </li>
        ))}
      </ul>
      <div className="d-flex gap-2 mb-4">
        <input type="text" className="form-control" placeholder="Add new category..." value={newName} onChange={e => setNewName(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleAdd()} />
        <button className="btn btn-primary" onClick={handleAdd}><Plus size={16} className="me-1"/> Add</button>
      </div>
      <div className="table-responsive">
        <table className="table table-sm align-middle">
          <tbody>
            {list.map(cat => (
              <tr key={cat}>
                <td>
                  {editing.oldName === cat ? (
                    <div className="d-flex gap-2">
                      <input type="text" className="form-control form-control-sm" value={editing.newName} onChange={e => setEditing({...editing, newName: e.target.value})} autoFocus onKeyDown={e => e.key === 'Enter' && handleRenameSave(cat)} />
                      <button className="btn btn-sm btn-success" onClick={() => handleRenameSave(cat)}><Check size={14}/></button>
                      <button className="btn btn-sm btn-secondary" onClick={() => setEditing({ oldName: '', newName: '' })}><X size={14}/></button>
                    </div>
                  ) : (<span className="fw-medium">{cat}</span>)}
                </td>
                <td className="text-end">
                  {cat !== 'Other' && (
                    <>
                      <button className="btn btn-sm btn-link text-primary" onClick={() => setEditing({ oldName: cat, newName: cat })}><Edit2 size={14}/></button>
                      <button className="btn btn-sm btn-link text-danger" onClick={() => handleDelete(cat)}><Trash2 size={14}/></button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {otherItems().length > 0 && (
        <div className="bg-light p-3 rounded mt-4 border">
          <h6 className="mb-3">Move items out of "Other"</h6>
          <div className="d-flex gap-2 mb-3">
            <select className="form-select form-select-sm" style={{ maxWidth: 250 }} value={target} onChange={e => setTarget(e.target.value)}>
              <option value="">Select target category...</option>
              {list.filter(c => c !== 'Other').map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <button className="btn btn-sm btn-primary" disabled={selected.length === 0 || !target} onClick={handleMove}>Move Selected ({selected.length})</button>
          </div>
          <div className="table-responsive" style={{ maxHeight: 200, overflowY: 'auto' }}>
            <table className="table table-sm table-hover">
              <thead><tr><th style={{width: 40}}></th><th>Item</th></tr></thead>
              <tbody>
                {otherItems().map(item => (
                  <tr key={item.id}>
                    <td><input type="checkbox" className="form-check-input" checked={selected.includes(item.id)} onChange={e => {
                      if (e.target.checked) setSelected([...selected, item.id]);
                      else setSelected(selected.filter(id => id !== item.id));
                    }} /></td>
                    <td>{catTab === 'sources' ? `${item.company} - ${item.jobTitle}` : catTab === 'contactTypes' ? `${item.fullName} - ${item.company}` : item.title}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}