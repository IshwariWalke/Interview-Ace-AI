import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Waveform } from '@/components/Waveform';

export default function Signup() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    const { error } = await signUp(form.email, form.password, form.fullName);
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setSent(true);
  };

  if (sent) {
    return (
      <div className="mx-auto flex max-w-sm flex-col items-center py-16 text-center">
        <Waveform bars={4} />
        <h1 className="mt-4 font-display text-2xl font-semibold">Check your inbox</h1>
        <p className="mt-2 text-sm text-ink-muted">
          We sent a verification link to <strong>{form.email}</strong>. Confirm your email, then
          log in to start practicing.
        </p>
        <Button className="mt-6" onClick={() => navigate('/login')}>
          Go to login
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-sm flex-col items-center py-12">
      <Waveform bars={4} />
      <h1 className="mt-4 font-display text-2xl font-semibold">Create your account</h1>
      <p className="mt-1 text-sm text-ink-muted">Two minutes to your first mock interview.</p>

      <form onSubmit={handleSubmit} className="mt-8 w-full space-y-4">
        <div>
          <label className="mb-1 block text-xs text-ink-muted">Full name</label>
          <Input
            required
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            placeholder="Jordan Lee"
          />
        </div>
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
          <label className="mb-1 block text-xs text-ink-muted">Password</label>
          <Input
            type="password"
            required
            minLength={6}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="At least 6 characters"
          />
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? 'Creating account…' : 'Create account'}
        </Button>
      </form>

      <p className="mt-6 text-sm text-ink-muted">
        Already have an account?{' '}
        <Link to="/login" className="text-brand-cyan hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
