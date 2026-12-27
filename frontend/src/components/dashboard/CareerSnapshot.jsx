import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Globe, ExternalLink, Star, Plus } from 'lucide-react';

const styles = `
  .cs-tabs { display: flex; gap: 8px; overflow-x: auto; padding: 0 20px 12px; border-bottom: 1px solid var(--bs-border-color); }
  .cs-tab { white-space: nowrap; flex-shrink: 0; border-radius: 999px; border: 1px solid var(--bs-border-color); background: transparent; color: inherit; padding: 6px 16px; font-size: .875rem; font-weight: 600; }
  .cs-tab.on { background: var(--bs-primary); border-color: var(--bs-primary); color: #fff; }
  .cs-body { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); height: 320px; }
  .cs-col { padding: 20px; overflow-y: auto; min-height: 0; }
  .cs-left { display: flex; flex-direction: column; background: rgba(var(--bs-primary-rgb, 13,110,253), .07); border-right: 1px solid var(--bs-border-color); }
  .cs-about { font-size: .9rem; line-height: 1.6; white-space: pre-line; overflow-wrap: anywhere; }
  .cs-label { font-size: .85rem; font-weight: 600; margin-bottom: 8px; }
  .cs-skill { font-size: .8rem; padding: 4px 12px; border-radius: 999px; border: 1px solid var(--bs-border-color); background: rgba(var(--bs-primary-rgb, 13,110,253), .07); }
  .cs-projects { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 10px; }
  .cs-project { border: 1px solid var(--bs-border-color); border-left: 3px solid var(--bs-primary); border-radius: 8px; padding: 10px 12px; font-size: .84rem; overflow-wrap: anywhere; }
  @media (max-width: 767.98px) {
    .cs-body { display: block; height: auto; }
    .cs-left { border-right: 0; border-bottom: 1px solid var(--bs-border-color); }
  }
`;

export default function CareerSnapshot({ careerRoles = [] }) {
  const roles = [...careerRoles].sort((a, b) => Number(!!b.isPrimary) - Number(!!a.isPrimary));
  const [selectedId, setSelectedId] = useState(null);
  const role = roles.find(r => r.id === selectedId) || roles[0];

  return (
    <div className="card mb-4 overflow-hidden">
      <style>{styles}</style>
      <div className="card-header bg-transparent border-0 pt-4 pb-3 d-flex justify-content-between align-items-center">
        <h5 className="mb-0">Career Snapshot</h5>
        <Link to="/settings" className="small text-decoration-none">Manage Roles</Link>
      </div>

      {!role ? (
        <div className="card-body text-center text-muted py-5">
          <p>Add a career role to show your skills, projects and resume here.</p>
          <Link to="/settings" className="btn btn-primary btn-sm"><Plus size={14} className="me-1" />Add a role</Link>
        </div>
      ) : (
        <>
          <div className="cs-tabs">
            {roles.map(r => (
              <button type="button" key={r.id} className={`cs-tab ${r.id === role.id ? 'on' : ''}`} aria-pressed={r.id === role.id} onClick={() => setSelectedId(r.id)}>
                {r.isPrimary && <Star size={12} fill="currentColor" className="me-1" />}{r.title || 'Untitled Role'}
              </button>
            ))}
          </div>

          {/* key resets the scroll position when the role changes */}
          <div className="cs-body" key={role.id}>
            <div className="cs-col cs-left">
              <div className="d-flex justify-content-between align-items-center gap-2">
                <h4 className="mb-0 text-break" style={{ minWidth: 0 }}>{role.title || 'Untitled Role'}</h4>
                  {role.isPrimary && <span className="badge bg-primary rounded-pill flex-shrink-0">Primary role</span>}
              </div>
              <div className="cs-about mt-3 mb-3">{role.aboutMe || <span className="text-muted">No description added.</span>}</div>
              <div className="d-flex flex-wrap gap-2 mt-auto">
                {role.resumeUrl && <a href={role.resumeUrl} target="_blank" rel="noreferrer" className="btn btn-success btn-sm"><FileText size={14} className="me-1" />Resume</a>}
                {role.portfolioUrl && <a href={role.portfolioUrl} target="_blank" rel="noreferrer" className="btn btn-outline-primary btn-sm"><Globe size={14} className="me-1" />Portfolio</a>}
              </div>
            </div>

            <div className="cs-col">
              <div className="cs-label">Skills</div>
              {(role.skills || []).length > 0 ? (
                <div className="d-flex flex-wrap gap-2 mb-4">
                  {role.skills.map((s, i) => <span key={`${s}-${i}`} className="cs-skill">{s}</span>)}
                </div>
              ) : <div className="text-muted small mb-4">No skills added.</div>}

              <div className="cs-label">Projects</div>
              {(role.projects || []).length > 0 ? (
                <div className="cs-projects">
                  {role.projects.map((p, i) => (
                    <div key={i} className="cs-project">
                      {p.url
                        ? <a href={p.url} target="_blank" rel="noreferrer" className="fw-semibold text-decoration-none">{p.label || p.url} <ExternalLink size={12} /></a>
                        : <span className="fw-semibold">{p.label || 'Untitled project'}</span>}
                      {p.description && <div className="text-muted mt-1">{p.description}</div>}
                    </div>
                  ))}
                </div>
              ) : <div className="text-muted small">No projects added.</div>}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
