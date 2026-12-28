import { useRef } from 'react';
import { FileJson, BrainCircuit } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../api/client';
import { buildAiBrief, todayStr } from '../../utils/aiBrief';

export default function DataExportTab() {
  const { profile, preferences, applications, contacts, tasks, dailyNotes, careerRoles, streak, replaceAll } = useData();
  const toast = useToast();
  const fileInputRef = useRef(null);

  const downloadFile = (content, filename, type) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJSON = async () => {
    try {
      const backup = await api.get('/api/export');
      downloadFile(JSON.stringify(backup, null, 2), `jobpilot-backup-${new Date().toISOString().split('T')[0]}.json`, 'application/json');
      toast.success('Backup downloaded');
    } catch (e) { toast.error(e.message || 'Export failed'); }
  };

  const handleExportAI = () => {
    const md = buildAiBrief({ profile, careerRoles, applications, contacts, tasks, dailyNotes, preferences, streak });
    downloadFile(md, `ai-career-brief-${todayStr()}.md`, 'text/markdown');
    toast.success('AI Brief downloaded');
  };

  const handleImportJSON = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = JSON.parse(event.target.result);
        if (!data.applications || !data.contacts) throw new Error('Invalid backup file');
        if (window.confirm('This will replace ALL current data. Are you sure?')) {
          await replaceAll(data);
        }
      } catch (err) { toast.error(err.message || 'Invalid JSON backup file'); }
    };
    reader.readAsText(file);
    e.target.value = null;
  };

  return (
    <>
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
    </>
  );
}