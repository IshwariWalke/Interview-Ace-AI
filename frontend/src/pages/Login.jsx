import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Waveform } from '@/components/Waveform';

export default function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await signIn(form.email, form.password);
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success('Welcome back!');
    navigate(location.state?.from?.pathname || '/dashboard', { replace: true });
  };

  return (
    <div className="mx-auto flex max-w-sm flex-col items-center py-12">
      <Waveform bars={4} />
      <h1 className="mt-4 font-display text-2xl font-semibold">Log in</h1>
      <p className="mt-1 text-sm text-ink-muted">Pick up where you left off.</p>

      <form onSubmit={handleSubmit} className="mt-8 w-full space-y-4">
        <div>
          <label className="mb-1 block text-xs text-ink-muted">Email</label>
          <Input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="you@example.com"
          />
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="block text-xs text-ink-muted">Password</label>
            <Link to="/forgot-password" className="text-xs text-brand-cyan hover:underline">
              Forgot password?
            </Link>
          </div>
          <Input
            type="password"
            required
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="••••••••"
          />
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? 'Signing in…' : 'Log in'}
        </Button>
      </form>

      <p className="mt-6 text-sm text-ink-muted">
        New here?{' '}
        <Link to="/signup" className="text-brand-cyan hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
