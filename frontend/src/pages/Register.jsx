import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { UserPlus } from 'lucide-react';

export default function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    if (password !== confirm) { toast.error('Passwords do not match'); return; }
    setBusy(true);
    try {
      await register(email.trim(), password);
      toast.success('Account created — welcome!');
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(err.message || 'Registration failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="jp-auth-wrap">
      <div className="jp-auth-card card">
        <div className="card-body p-4">
          <div className="text-center mb-4">
            <div className="jp-auth-logo">JP</div>
            <h4 className="mt-3 mb-1">Create your account</h4>
            <div className="text-muted small">Start tracking your job search</div>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label">Email</label>
              <input type="email" className="form-control" value={email} onChange={e => setEmail(e.target.value)} required autoFocus />
            </div>
            <div className="mb-3">
              <label className="form-label">Password</label>
              <input type="password" className="form-control" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} />
              <div className="form-text">At least 6 characters.</div>
            </div>
            <div className="mb-3">
              <label className="form-label">Confirm Password</label>
              <input type="password" className="form-control" value={confirm} onChange={e => setConfirm(e.target.value)} required />
            </div>
            <button type="submit" className="btn btn-primary w-100 d-flex align-items-center justify-content-center gap-2" disabled={busy}>
              <UserPlus size={16} /> {busy ? 'Creating…' : 'Create Account'}
            </button>
          </form>
          <div className="text-center mt-3 small text-muted">
            Already have an account? <Link to="/login">Sign in</Link>
          </div>
        </div>
      </div>
      <style>{`
        .jp-auth-wrap { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 1.5rem; background: var(--jp-bg); }
        .jp-auth-card { width: 100%; max-width: 400px; }
        .jp-auth-logo { width: 48px; height: 48px; border-radius: 12px; background: var(--jp-primary); color: #fff; display: inline-grid; place-items: center; font-weight: 700; font-size: 18px; }
      `}</style>
    </div>
  );
}