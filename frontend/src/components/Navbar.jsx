import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Moon, Sun, LogOut, LayoutDashboard } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { Waveform } from './Waveform';
import { Button } from './ui/Button';
import toast from 'react-hot-toast';

const navLinkClass = ({ isActive }) =>
  `text-sm font-medium transition-colors ${isActive ? 'text-ink' : 'text-ink-muted hover:text-ink'}`;

export function Navbar() {
  const { user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    toast.success('Signed out. See you at the next session!');
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-surface/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link to="/" className="flex items-center gap-2">
          <Waveform />
          <span className="font-display text-lg font-semibold tracking-tight">InterviewAce AI</span>
        </Link>

        {user && (
          <nav className="hidden items-center gap-6 md:flex">
            <NavLink to="/dashboard" className={navLinkClass}>Dashboard</NavLink>
            <NavLink to="/resume" className={navLinkClass}>Resume</NavLink>
            <NavLink to="/questions" className={navLinkClass}>Questions</NavLink>
            <NavLink to="/interview/setup" className={navLinkClass}>Mock Interview</NavLink>
            <NavLink to="/progress" className={navLinkClass}>Progress</NavLink>
          </nav>
        )}

        <div className="flex items-center gap-3">
          <button
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="rounded-lg p-2 text-ink-muted hover:bg-white/5 hover:text-ink"
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {user ? (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/dashboard"><LayoutDashboard size={16} />Dashboard</Link>
              </Button>
              <Button variant="secondary" size="sm" onClick={handleSignOut}>
                <LogOut size={16} />Sign out
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/login">Log in</Link>
              </Button>
              <Button size="sm" asChild>
                <Link to="/signup">Get started</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
