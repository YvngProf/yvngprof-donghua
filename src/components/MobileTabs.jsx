import { NavLink } from 'react-router-dom';
import { Bookmark, Calendar, Clapperboard, Compass, Home } from 'lucide-react';

const TABS = [
  { id: 'home', label: 'Home', to: '/', Icon: Home },
  { id: 'donghua', label: 'Donghua', to: '/donghua', Icon: Clapperboard },
  { id: 'discover', label: 'Discover', to: '/discover', Icon: Compass },
  { id: 'schedule', label: 'Schedule', to: '/schedule', Icon: Calendar },
  { id: 'mylist', label: 'My List', to: '/mylist', Icon: Bookmark },
];

export function MobileTabs() {
  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-[calc(14px+env(safe-area-inset-bottom,0px))] left-1/2 z-20 flex w-[min(92vw,400px)] -translate-x-1/2 items-center justify-between rounded-full border border-white/15 bg-[rgba(10,20,18,0.8)] p-[7px] shadow-[0_10px_30px_rgba(0,0,0,0.55)] backdrop-blur-lg min-[701px]:hidden"
    >
      {TABS.map(({ id, label, to, Icon }) => (
        <NavLink
          key={id}
          to={to}
          end={to === '/'}
          aria-label={label}
          className={({ isActive }) =>
            `grid h-[54px] w-[54px] place-items-center rounded-full transition-colors ${
              isActive ? 'bg-[#f3efe6] text-[#0b1512]' : 'text-[var(--mute)] hover:text-white'
            }`
          }
        >
          <Icon className="h-6 w-6" />
        </NavLink>
      ))}
    </nav>
  );
}
