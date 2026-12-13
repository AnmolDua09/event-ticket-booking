import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Button } from "./ui";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 text-sm font-semibold transition ${isActive ? "bg-white/15 text-white" : "text-indigo-100 hover:bg-white/10 hover:text-white"}`;

export function Navbar() {
  const { user, isAdmin, logout } = useAuth();

  return (
    <header className="sticky top-0 z-40 bg-gradient-to-r from-indigo-700 via-violet-700 to-fuchsia-700 shadow-md">
      <nav className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-3 sm:px-6">
        <NavLink to="/" className="mr-4 flex items-center gap-2 text-lg font-black tracking-tight text-white">
          <span aria-hidden className="grid h-8 w-8 place-items-center rounded-lg bg-white/20">🎟️</span>
          TicketTide
        </NavLink>
        {user && (
          <>
            <NavLink to="/" end className={linkClass}>
              Events
            </NavLink>
            <NavLink to="/bookings" className={linkClass}>
              My Bookings
            </NavLink>
            <div className="ml-auto flex items-center gap-3">
              <span className="hidden text-sm text-indigo-100 sm:inline">
                {user.name}
                {isAdmin && <span className="ml-2 rounded-full bg-amber-300 px-2 py-0.5 text-xs font-bold text-amber-900">Admin</span>}
              </span>
              <Button variant="secondary" className="px-3 py-1.5" onClick={logout}>
                Log out
              </Button>
            </div>
          </>
        )}
      </nav>
    </header>
  );
}
