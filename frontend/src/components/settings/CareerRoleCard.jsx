import { Plus, Edit2, Trash2, Star, FileText, Globe, ExternalLink, Briefcase } from 'lucide-react';

const styles = `
  .cr-card {
    --cr-line: var(--bs-border-color, #dee2e6);
    --cr-accent: var(--bs-primary, #0d6efd);
    height: 280px; /* every role box is this size */
    display: flex;
    flex-direction: column;
    border: 1px solid var(--cr-line);
    border-radius: 12px;
    overflow: hidden;
  }
  .cr-card.is-primary {
    border-color: var(--cr-accent);
    box-shadow: inset 4px 0 0 var(--cr-accent);
  }
  .cr-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 16px 12px 20px;
    border-bottom: 1px solid var(--cr-line);
  }
  .cr-card.is-primary .cr-head {
    background: rgba(var(--bs-primary-rgb, 13, 110, 253), 0.08);
  }
  .cr-title { font-size: 1.05rem; font-weight: 600; margin: 0; min-width: 0; }
  .cr-body {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }
  .cr-col { min-height: 0; overflow-y: auto; padding: 14px 20px; }
  .cr-col + .cr-col { border-left: 1px solid var(--cr-line); }
  .cr-heading { font-size: 0.8rem; font-weight: 600; opacity: 0.65; margin-bottom: 6px; }
  .cr-about { font-size: 0.875rem; line-height: 1.55; white-space: pre-line; overflow-wrap: anywhere; }
  .cr-skill {
    font-size: 0.78rem;
    padding: 3px 10px;
    border-radius: 999px;
    border: 1px solid var(--cr-line);
    background: rgba(var(--bs-primary-rgb, 13, 110, 253), 0.06);
  }
  .cr-project { font-size: 0.85rem; padding: 6px 0; border-top: 1px solid var(--cr-line); overflow-wrap: anywhere; }
  .cr-project:first-of-type { border-top: 0; padding-top: 0; }

  @media (max-width: 767.98px) {
    .cr-body { display: block; overflow-y: auto; }
    .cr-col { overflow: visible; }
    .cr-col + .cr-col { border-left: 0; border-top: 1px solid var(--cr-line); }
  }
`;

function RoleItem({ role, onEdit, onDelete, onSetPrimary }) {
  const skills = role.skills || [];
  const projects = role.projects || [];

  return (
    <article className={`cr-card ${role.isPrimary ? 'is-primary' : ''}`}>
      <header className="cr-head">
        <div className="d-flex align-items-center gap-2" style={{ minWidth: 0 }}>
          <h6 className="cr-title text-truncate" title={role.title}>{role.title || 'Untitled Role'}</h6>
          {role.isPrimary && (
            <span className="badge rounded-pill bg-primary d-inline-flex align-items-center gap-1">
              <Star size={10} fill="currentColor" /> Primary
            </span>
          )}
        </div>
        <div className="d-flex gap-1 flex-shrink-0">
          {!role.isPrimary && (
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => onSetPrimary(role.id)} title="Set as primary" aria-label="Set as primary"><Star size={14} /></button>
          )}
          <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => onEdit(role)} title="Edit" aria-label="Edit role"><Edit2 size={14} /></button>
          <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => onDelete(role)} title="Delete" aria-label="Delete role"><Trash2 size={14} /></button>
        </div>
      </header>

      <div className="cr-body">
        <div className="cr-col d-flex flex-column gap-3">
          <div>
            <div className="cr-heading">About</div>
            {role.aboutMe
              ? <div className="cr-about">{role.aboutMe}</div>
              : <div className="text-muted small">No description added.</div>}
          </div>
          {(role.resumeUrl || role.portfolioUrl) && (
            <div className="d-flex flex-wrap gap-2 mt-auto">
                {role.resumeUrl && (
                    <a href={role.resumeUrl} target="_blank" rel="noreferrer" className="btn btn-sm btn-outline-success d-inline-flex align-items-center gap-1">
                        <FileText size={14} /> Resume
                    </a>
                )}
                {role.portfolioUrl && (
                    <a href={role.portfolioUrl} target="_blank" rel="noreferrer" className="btn btn-sm btn-outline-info d-inline-flex align-items-center gap-1">
                        <Globe size={14} /> Portfolio
                    </a>
                )}
            </div>
          )}
        </div>

        <div className="cr-col d-flex flex-column gap-3">
          <div>
            <div className="cr-heading">Skills</div>
            {skills.length > 0 ? (
              <div className="d-flex flex-wrap gap-2">
                {skills.map((s, i) => <span key={`${s}-${i}`} className="cr-skill">{s}</span>)}
              </div>
            ) : <div className="text-muted small">No skills added.</div>}
          </div>
          <div>
            <div className="cr-heading">Projects</div>
            {projects.length > 0 ? (
              <div>
                {projects.map((p, i) => (
                  <div key={i} className="cr-project">
                    {p.url ? (
                      <a href={p.url} target="_blank" rel="noreferrer" className="fw-semibold text-decoration-none">
                        {p.label || p.url} <ExternalLink size={12} />
                      </a>
                    ) : <span className="fw-semibold">{p.label || 'Untitled project'}</span>}
                    {p.description && <div className="text-muted">{p.description}</div>}
                  </div>
                ))}
              </div>
            ) : <div className="text-muted small">No projects added.</div>}
          </div>
        </div>
      </div>
    </article>
  );
}

export default function CareerRoleCard({ roles = [], onAdd, onEdit, onDelete, onSetPrimary }) {
  // Primary role always comes first; the others keep their original order.
  const sortedRoles = [...roles].sort((a, b) => Number(!!b.isPrimary) - Number(!!a.isPrimary));

  return (
    <section>
      <style>{styles}</style>

      <div className="d-flex justify-content-between align-items-center gap-3 mb-3">
        <div>
          <h5 className="mb-0">Career Roles</h5>
          <div className="text-muted small">Add one profile per role you target. One is marked primary.</div>
        </div>
        <button type="button" className="btn btn-primary btn-sm flex-shrink-0" onClick={onAdd}><Plus size={14} className="me-1" /> Add Role</button>
      </div>

      {sortedRoles.length === 0 ? (
        <div className="text-muted text-center py-5 border rounded">
          <Briefcase size={28} className="mb-2" />
          <div>No career roles yet. Click "Add Role" to create one.</div>
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          {sortedRoles.map(role => (
            <RoleItem key={role.id} role={role} onEdit={onEdit} onDelete={onDelete} onSetPrimary={onSetPrimary} />
          ))}
        </div>
      )}
    </section>
  );
}
