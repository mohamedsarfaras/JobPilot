import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useData } from '../../context/DataContext';
import ConfirmDialog from '../ui/ConfirmDialog';

export default function DangerZoneTab() {
  const { clearAllData } = useData();
  const [showConfirm, setShowConfirm] = useState(false);

  const handleClear = async () => {
    setShowConfirm(false);
    try { await clearAllData(); } catch { /* toasts */ }
  };

  return (
    <>
      <h5 className="text-danger mb-3"><AlertTriangle size={20} className="me-2"/> Danger Zone</h5>
      <p className="text-muted">Once you clear your data, it cannot be recovered. Please make sure you have exported a JSON backup.</p>
      <button className="btn btn-danger" onClick={() => setShowConfirm(true)}>Clear All Data</button>
      <ConfirmDialog isOpen={showConfirm} title="Clear All Data" message="This will permanently delete ALL applications, contacts, tasks, notes, and career roles. Are you sure?" onConfirm={handleClear} onCancel={() => setShowConfirm(false)} confirmText="Yes, Delete Everything" />
    </>
  );
}