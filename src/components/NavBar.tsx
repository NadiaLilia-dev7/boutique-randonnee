import { NavLink } from "react-router";
import MountainIcon from "./MountainIcon";

interface NavBarProps {
  cartCount: number;
}

function getNavLinkClass({ isActive }: { isActive: boolean }) {
  return isActive
    ? "font-semibold text-brand-700"
    : "text-stone-600 transition-colors hover:text-stone-900";
}

function NavBar({ cartCount }: NavBarProps) {
  return (
    <header className="sticky top-0 z-10 border-b border-stone-200 bg-white/90 backdrop-blur">
      <nav
        aria-label="Navigation principale"
        className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-8"
      >
        <NavLink
          to="/"
          className="flex items-center gap-2 text-2xl font-bold text-stone-900"
        >
          <MountainIcon className="h-7 w-7 text-brand-500" />
          Boutique
        </NavLink>
        <ul className="flex items-center gap-6">
          <li>
            <NavLink to="/" className={getNavLinkClass}>
              Produits
            </NavLink>
          </li>
          <li>
            <NavLink
              to="/panier"
              className={(state) =>
                `flex items-center gap-2 ${getNavLinkClass(state)}`
              }
            >
              Panier
              <span className="rounded-full bg-brand-500 px-2 py-0.5 text-xs font-semibold text-brand-950">
                {cartCount}
                <span className="sr-only"> articles</span>
              </span>
            </NavLink>
          </li>
        </ul>
      </nav>
    </header>
  );
}

export default NavBar;
