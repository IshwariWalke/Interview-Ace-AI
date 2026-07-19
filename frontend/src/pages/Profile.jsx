import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function Profile() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    toast.success('Signed out');
    navigate('/login');
  };

  return (
    <div className="mx-auto max-w-md space-y-6">
      <h1 className="font-display text-2xl font-semibold">Your profile</h1>
      <div className="card space-y-3">
        <div>
          <p className="text-xs text-ink-muted">Full name</p>
          <p className="font-medium">{user?.user_metadata?.full_name || '—'}</p>
        </div>
        <div>
          <p className="text-xs text-ink-muted">Email</p>
          <p className="font-medium">{user?.email}</p>
        </div>
        <div>
          <p className="text-xs text-ink-muted">Member since</p>
          <p className="font-medium">
            {user?.created_at ? new Date(user.created_at).toLocaleDateString() : '—'}
          </p>
        </div>
      </div>
      <Button variant="destructive" className="w-full" onClick={handleSignOut}>
        Sign out
      </Button>
    </div>
  );
}
