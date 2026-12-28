import { useState, useRef, useEffect } from 'react';
import { Camera } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';

export default function ProfileTab() {
  const { profile, updateProfile } = useData();
  const toast = useToast();
  const imageInputRef = useRef(null);

  const seed = (p) => {
    const base = { ...p };
    if (!base.firstName && !base.lastName && base.name) {
      const parts = base.name.trim().split(/\s+/);
      base.firstName = parts[0] || '';
      base.lastName = parts.slice(1).join(' ') || '';
    }
    return base;
  };

  const [form, setForm] = useState(() => seed(profile));
  useEffect(() => { setForm(seed(profile)); }, [profile]);

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { toast.error('Image must be less than 2MB'); return; }
    const reader = new FileReader();
    reader.onloadend = () => {
      setForm(prev => ({ ...prev, profilePic: reader.result }));
      toast.success('Image loaded. Click "Save Profile" to apply.');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { aboutMe, resumeUrl, portfolio, ...rest } = form;
    const fullName = `${(rest.firstName || '').trim()} ${(rest.lastName || '').trim()}`.trim();
    try {
      await updateProfile({ ...rest, name: fullName });
      toast.success('Profile saved');
    } catch { /* context toasts errors */ }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="row g-4 mb-4 align-items-center">
        <div className="col-auto">
          <div className="position-relative">
            <div className="bg-primary text-white rounded-circle d-flex align-items-center justify-content-center shadow-sm overflow-hidden" style={{ width: 80, height: 80, fontSize: 28, fontWeight: 600 }}>
              {form.profilePic ? <img src={form.profilePic} alt="Profile" className="w-100 h-100 object-fit-cover" /> : (form.name ? form.name.split(' ').map(n => n[0]).join('').substring(0,2).toUpperCase() : 'U')}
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
        <div className="col-md-6"><label className="form-label">First Name</label><input type="text" className="form-control" value={form.firstName || ''} onChange={e => setForm({...form, firstName: e.target.value})} /></div>
        <div className="col-md-6"><label className="form-label">Last Name</label><input type="text" className="form-control" value={form.lastName || ''} onChange={e => setForm({...form, lastName: e.target.value})} /></div>
        <div className="col-md-6"><label className="form-label">Phone</label><input type="text" className="form-control" value={form.phone || ''} onChange={e => setForm({...form, phone: e.target.value})} /></div>
        <div className="col-md-6"><label className="form-label">Email</label><input type="email" className="form-control" value={form.email || ''} onChange={e => setForm({...form, email: e.target.value})} /></div>
        <div className="col-md-6"><label className="form-label">LinkedIn URL</label><input type="url" className="form-control" value={form.linkedin || ''} onChange={e => setForm({...form, linkedin: e.target.value})} /></div>
        <div className="col-md-6"><label className="form-label">GitHub URL</label><input type="url" className="form-control" value={form.github || ''} onChange={e => setForm({...form, github: e.target.value})} /></div>
      </div>
      <div className="d-flex justify-content-end mt-4"><button type="submit" className="btn btn-primary">Save Profile</button></div>
    </form>
  );
}