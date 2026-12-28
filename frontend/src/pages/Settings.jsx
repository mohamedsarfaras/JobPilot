import { useState } from 'react';
import { User, Sliders, Tag, Download, AlertTriangle, Briefcase } from 'lucide-react';
import ProfileTab from '../components/settings/ProfileTab';
import PreferencesTab from '../components/settings/PreferencesTab';
import CategoriesTab from '../components/settings/CategoriesTab';
import DataExportTab from '../components/settings/DataExportTab';
import DangerZoneTab from '../components/settings/DangerZoneTab';
import CareerRolesTab from '../components/settings/CareerRolesTab';

const TABS = [
  { key: 'profile', label: 'Profile', icon: User },
  { key: 'preferences', label: 'Preferences', icon: Sliders },
  { key: 'categories', label: 'Categories', icon: Tag },
  { key: 'export', label: 'Data & Export', icon: Download },
  { key: 'danger', label: 'Danger Zone', icon: AlertTriangle, danger: true },
];

export default function Settings() {
  const [activeTab, setActiveTab] = useState('profile');
  const [profileSubTab, setProfileSubTab] = useState('personal');

  return (
    <div className="page-container">
      <div className="page-header"><h1>Settings</h1></div>

      <ul className="nav nav-tabs mb-4">
        {TABS.map(({ key, label, icon: Icon, danger }) => (
          <li className="nav-item" key={key}>
            <button className={`nav-link ${danger ? 'text-danger ' : ''}${activeTab === key ? 'active' : ''}`} onClick={() => setActiveTab(key)}>
              <Icon size={16} className="me-1"/>{label}
            </button>
          </li>
        ))}
      </ul>

      <div className="tab-content">
        {activeTab === 'profile' && (
          <div className="card"><div className="card-body">
            <ul className="nav nav-pills mb-4">
              <li className="nav-item"><button className={`nav-link ${profileSubTab === 'personal' ? 'active' : ''}`} onClick={() => setProfileSubTab('personal')}><User size={14} className="me-1"/> Personal Information</button></li>
              <li className="nav-item"><button className={`nav-link ${profileSubTab === 'roles' ? 'active' : ''}`} onClick={() => setProfileSubTab('roles')}><Briefcase size={14} className="me-1"/> Career Roles</button></li>
            </ul>
            {profileSubTab === 'personal' && <ProfileTab />}
            {profileSubTab === 'roles' && <CareerRolesTab />}
          </div></div>
        )}

        {activeTab === 'preferences' && <div className="card"><div className="card-body"><PreferencesTab /></div></div>}
        {activeTab === 'categories' && <div className="card"><div className="card-body"><CategoriesTab /></div></div>}
        {activeTab === 'export' && <div className="card"><div className="card-body"><DataExportTab /></div></div>}
        {activeTab === 'danger' && <div className="card border-danger"><div className="card-body"><DangerZoneTab /></div></div>}
      </div>
    </div>
  );
}