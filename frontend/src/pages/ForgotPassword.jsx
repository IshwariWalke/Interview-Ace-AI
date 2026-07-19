import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Waveform } from '@/components/Waveform';

export default function ForgotPassword() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await resetPassword(email);
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setSent(true);
  };

  return (
    <div className="mx-auto flex max-w-sm flex-col items-center py-16 text-center">
      <Waveform bars={4} />
      <h1 className="mt-4 font-display text-2xl font-semibold">Reset your password</h1>

      {sent ? (
        <p className="mt-3 text-sm text-ink-muted">
          If an account exists for <strong>{email}</strong>, a reset link is on its way.
        </p>
      ) : (
        <>
          <p className="mt-1 text-sm text-ink-muted">
            Enter your email and we'll send you a reset link.
          </p>
          <form onSubmit={handleSubmit} className="mt-8 w-full space-y-4 text-left">
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Sending…' : 'Send reset link'}
            </Button>
          </form>
        </>
      )}

      <Link to="/login" className="mt-6 text-sm text-brand-cyan hover:underline">
        Back to login
      </Link>
    </div>
  );
}
