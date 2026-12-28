import { useState } from 'react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import CareerRoleCard from './CareerRoleCard';
import CareerRoleModal from './CareerRoleModal';
import ConfirmDialog from '../ui/ConfirmDialog';
import { createEmptyCareerRole } from '../../data/defaults';

export default function CareerRolesTab() {
  const { careerRoles, addCareerRole, updateCareerRole, deleteCareerRole, setPrimaryCareerRole } = useData();
  const toast = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(createEmptyCareerRole());
  const [skillsInput, setSkillsInput] = useState('');
  const [deleting, setDeleting] = useState(null);

  const openAdd = () => { setEditing(null); setForm(createEmptyCareerRole()); setSkillsInput(''); setModalOpen(true); };
  const openEdit = (role) => { setEditing(role); setForm({ ...createEmptyCareerRole(), ...role }); setSkillsInput((role.skills || []).join(', ')); setModalOpen(true); };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) { toast.error('Role title is required.'); return; }
    const skills = skillsInput.split(',').map(s => s.trim()).filter(Boolean);
    const payload = { ...form, skills };
    try {
      if (editing) { await updateCareerRole(editing.id, payload); toast.success('Role updated'); }
      else { await addCareerRole(payload); toast.success('Role added'); }
      setModalOpen(false);
    } catch { /* toasts */ }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try { await deleteCareerRole(deleting.id); toast.success('Role deleted'); }
    catch { /* toasts */ }
    setDeleting(null);
  };

  return (
    <>
      <CareerRoleCard
        roles={careerRoles || []}
        onAdd={openAdd}
        onEdit={openEdit}
        onDelete={setDeleting}
        onSetPrimary={setPrimaryCareerRole}
      />
      {modalOpen && (
        <CareerRoleModal
          roleForm={form} setRoleForm={setForm}
          skillsInput={skillsInput} setSkillsInput={setSkillsInput}
          editingRole={editing}
          onSubmit={submit}
          onClose={() => setModalOpen(false)}
        />
      )}
      <ConfirmDialog isOpen={!!deleting} title="Delete Career Role" message={`Are you sure you want to delete "${deleting?.title}"? This cannot be undone.`} onConfirm={handleDelete} onCancel={() => setDeleting(null)} />
    </>
  );
}