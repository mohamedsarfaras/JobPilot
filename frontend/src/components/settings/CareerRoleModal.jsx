import { Plus, Trash2 } from 'lucide-react';

export default function CareerRoleModal({ roleForm, setRoleForm, skillsInput, setSkillsInput, editingRole, onSubmit, onClose }) {
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setRoleForm(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };
  const addProject = () => setRoleForm(prev => ({ ...prev, projects: [...(prev.projects || []), { label: '', url: '', description: '' }] }));
  const changeProject = (idx, field, value) => setRoleForm(prev => {
    const projects = [...(prev.projects || [])];
    projects[idx] = { ...projects[idx], [field]: value };
    return { ...prev, projects };
  });
  const removeProject = (idx) => setRoleForm(prev => ({ ...prev, projects: (prev.projects || []).filter((_, i) => i !== idx) }));

  return (
    <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(15,23,42,0.5)', overflowY: 'auto' }} tabIndex="-1">
      <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable" style={{ maxHeight: '90vh', margin: '1.75rem auto' }}>
        <div className="modal-content" style={{ maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
          <div className="modal-header flex-shrink-0">
            <h5 className="modal-title">{editingRole ? 'Edit Career Role' : 'Add Career Role'}</h5>
            <button type="button" className="btn-close" onClick={onClose}></button>
          </div>
          <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}>
            <div className="modal-body" style={{ overflowY: 'auto', flex: 1 }}>
              <div className="row g-3">
                <div className="col-12"><label className="form-label">Role Title <span className="required">*</span></label><input type="text" className="form-control" name="title" value={roleForm.title || ''} onChange={handleChange} required /></div>
                <div className="col-12"><label className="form-label">About Me (for this role)</label><textarea className="form-control" name="aboutMe" rows="3" value={roleForm.aboutMe || ''} onChange={handleChange}></textarea></div>
                <div className="col-md-6"><label className="form-label">Resume URL</label><input type="url" className="form-control" name="resumeUrl" value={roleForm.resumeUrl || ''} onChange={handleChange} /></div>
                <div className="col-md-6"><label className="form-label">Portfolio URL</label><input type="url" className="form-control" name="portfolioUrl" value={roleForm.portfolioUrl || ''} onChange={handleChange} /></div>
                <div className="col-12">
                  <label className="form-label">Skills (comma-separated)</label>
                  <input type="text" className="form-control" value={skillsInput} onChange={e => setSkillsInput(e.target.value)} placeholder="React, Node.js, TypeScript" />
                </div>
                <div className="col-12">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <label className="form-label mb-0">Projects</label>
                    <button type="button" className="btn btn-sm btn-outline-primary" onClick={addProject}><Plus size={14} className="me-1"/> Add Project</button>
                  </div>
                  {(roleForm.projects || []).length === 0 ? (
                    <div className="text-muted small">No projects yet.</div>
                  ) : (
                    <div className="d-flex flex-column gap-2">
                      {(roleForm.projects || []).map((p, idx) => (
                        <div key={idx} className="border rounded p-2">
                          <div className="row g-2">
                            <div className="col-md-4"><input type="text" className="form-control form-control-sm" placeholder="Label" value={p.label || ''} onChange={e => changeProject(idx, 'label', e.target.value)} /></div>
                            <div className="col-md-8"><input type="url" className="form-control form-control-sm" placeholder="https://..." value={p.url || ''} onChange={e => changeProject(idx, 'url', e.target.value)} /></div>
                            <div className="col-12 d-flex gap-2">
                              <input type="text" className="form-control form-control-sm" placeholder="Short description" value={p.description || ''} onChange={e => changeProject(idx, 'description', e.target.value)} />
                              <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => removeProject(idx)}><Trash2 size={14}/></button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="col-12">
                  <div className="form-check">
                    <input className="form-check-input" type="checkbox" id="rolePrimary" name="isPrimary" checked={!!roleForm.isPrimary} onChange={handleChange} />
                    <label className="form-check-label" htmlFor="rolePrimary">Set as primary role</label>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer flex-shrink-0">
              <button type="button" className="btn btn-outline-secondary" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary">{editingRole ? 'Save Changes' : 'Add Role'}</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}