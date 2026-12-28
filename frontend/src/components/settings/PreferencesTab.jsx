import { useData } from '../../context/DataContext';

export default function PreferencesTab() {
  const { preferences, updatePreferences } = useData();

  const onToggle = async (e) => {
    const { name, value, type, checked } = e.target;
    try { await updatePreferences({ [name]: type === 'checkbox' ? checked : value }); } catch { /* toasts */ }
  };

  return (
    <>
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
          <div className="col-md-6"><label className="form-label">Apply to X companies</label><input type="number" className="form-control" name="recommendApps" value={preferences.recommendApps || 10} onChange={onToggle} /></div>
          <div className="col-md-6"><label className="form-label">Contact X recruiters</label><input type="number" className="form-control" name="recommendContacts" value={preferences.recommendContacts || 5} onChange={onToggle} /></div>
        </div>
      </div>
      <div className="form-check form-switch mb-3">
        <input className="form-check-input" type="checkbox" id="showRecs" name="showRecommendations" checked={preferences.showRecommendations !== false} onChange={onToggle} />
        <label className="form-check-label" htmlFor="showRecs">Show Recommended Tasks</label>
      </div>
      <div className="form-check form-switch">
        <input className="form-check-input" type="checkbox" id="showMotivational" name="showMotivationalPics" checked={preferences.showMotivationalPics !== false} onChange={onToggle} />
        <label className="form-check-label" htmlFor="showMotivational">Show Motivational Quotes (Daily Activity)</label>
      </div>
    </>
  );
}