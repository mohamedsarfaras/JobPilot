import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LogIn } from 'lucide-react';

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await login(email.trim(), password);
      toast.success('Welcome back!');
      navigate(from, { replace: true });
    } catch (err) {
      toast.error(err.message || 'Login failed');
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
            <h4 className="mt-3 mb-1">Welcome back</h4>
            <div className="text-muted small">Sign in to your JobPilot workspace</div>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label">Email</label>
              <input type="email" className="form-control" value={email} onChange={e => setEmail(e.target.value)} required autoFocus />
            </div>
            <div className="mb-3">
              <label className="form-label">Password</label>
              <input type="password" className="form-control" value={password} onChange={e => setPassword(e.target.value)} required />
            </div>
            <button type="submit" className="btn btn-primary w-100 d-flex align-items-center justify-content-center gap-2" disabled={busy}>
              <LogIn size={16} /> {busy ? 'Signing in…' : 'Sign In'}
            </button>
          </form>
          <div className="text-center mt-3 small text-muted">
            New here? <Link to="/register">Create an account</Link>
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