import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LogIn, LogOut, Moon, Search, Shield, Sun } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Button } from './ui/button';
import { Input } from './ui/input';

const NAV_ITEMS = [
  { id: 'home', label: 'Home', to: '/' },
  { id: 'donghua', label: 'Donghua', to: '/donghua' },
  { id: 'discover', label: 'Discover', to: '/discover' },
  { id: 'schedule', label: 'Schedule', to: '/schedule' },
];

export function Header({ searchQuery, onSearchChange, theme, onToggleTheme }) {
  const navigate = useNavigate();
  const { watchlist, user, isAdmin, signOut, setAdminOpen } = useApp();
  const [inputValue, setInputValue] = useState(searchQuery);

  useEffect(() => {
    setInputValue(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (inputValue.trim() !== searchQuery) {
        onSearchChange(inputValue.trim());
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [inputValue, searchQuery, onSearchChange]);

  return (
    <header className="fixed inset-x-0 top-0 z-20 pt-[env(safe-area-inset-top,0px)] max-[700px]:bg-gradient-to-b max-[700px]:from-[rgba(6,12,11,0.97)] max-[700px]:via-[rgba(6,12,11,0.85)] max-[700px]:to-transparent min-[701px]:sticky min-[701px]:border-b min-[701px]:border-[var(--line)] min-[701px]:bg-[color-mix(in_srgb,var(--bg)_82%,transparent)] min-[701px]:backdrop-blur-md">
      <div className="mx-auto flex max-w-[1320px] items-center gap-2.5 px-4 py-2.5 min-[701px]:h-[60px] min-[701px]:gap-3.5 min-[701px]:px-5 min-[701px]:py-0">
        <Link
          to="/"
          className="flex items-center gap-2 whitespace-nowrap font-[family-name:var(--font-heading)] text-lg font-extrabold tracking-tight text-[var(--ink)] min-[701px]:text-xl"
        >
          <span className="rounded-lg bg-[var(--pri)] px-2 py-0.5 font-extrabold text-[var(--on)]">
            YP
          </span>
          <span>Donghua</span>
        </Link>

        <nav className="ml-2 hidden items-center gap-0.5 min-[701px]:flex">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.id}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `rounded-lg px-3 py-1.5 text-[15px] font-medium transition-colors ${
                  isActive
                    ? 'text-[var(--ink)] shadow-[inset_0_-2px_var(--pop)]'
                    : 'text-[var(--mute)] hover:bg-[var(--surface)] hover:text-[var(--ink)]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <NavLink
            to="/mylist"
            className={({ isActive }) =>
              `rounded-lg px-3 py-1.5 text-[15px] font-medium transition-colors ${
                isActive
                  ? 'text-[var(--ink)] shadow-[inset_0_-2px_var(--pop)]'
                  : 'text-[var(--mute)] hover:bg-[var(--surface)] hover:text-[var(--ink)]'
              }`
            }
          >
            My List ({watchlist.length})
          </NavLink>
        </nav>

        <span className="hidden flex-1 min-[701px]:block" />

        <div className="relative min-w-0 flex-1 min-[701px]:w-[min(240px,38vw)] min-[701px]:flex-none">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--mute)]" />
          <Input
            type="search"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Search series"
            aria-label="Search series"
            className="pl-9 max-[700px]:border-white/20 max-[700px]:bg-white/10 max-[700px]:text-white max-[700px]:placeholder:text-white/60"
          />
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label="Toggle theme"
          className="hidden px-2.5 min-[701px]:inline-flex"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          <span className="hidden lg:inline">Theme</span>
        </Button>

        {isAdmin && (
          <Button
            type="button"
            variant="outline"
            onClick={() => setAdminOpen(true)}
            className="px-2.5"
          >
            <Shield className="h-4 w-4 text-[var(--pri)]" />
            <span className="hidden sm:inline">Admin</span>
          </Button>
        )}

        <Button
          type="button"
          variant="outline"
          onClick={() => (user ? signOut() : navigate('/login'))}
          className="px-2.5"
        >
          {user ? <LogOut className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
          <span>{user ? 'Sign out' : 'Sign in'}</span>
        </Button>
      </div>
    </header>
  );
}
