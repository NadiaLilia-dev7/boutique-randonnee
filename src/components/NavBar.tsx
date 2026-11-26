import { NavLink } from "react-router";

interface NavBarProps {
  cartCount: number;
}

function NavBar({ cartCount }: NavBarProps) {
  return (
    <header className="sticky top-0 z-10 bg-white shadow-sm">
      <nav
        aria-label="Navigation principale"
        className="mx-auto flex max-w-6xl items-center justify-between px-8 py-4"
      >
        <NavLink to="/" className="text-2xl font-bold text-gray-900">
          Boutique
        </NavLink>
        <ul className="flex items-center gap-6">
          <li>
            <NavLink
              to="/"
              className={({ isActive }) =>
                isActive
                  ? "font-semibold text-gray-900"
                  : "text-gray-600 hover:text-gray-900"
              }
            >
              Produits
            </NavLink>
          </li>
          <li>
            <NavLink
              to="/panier"
              className={({ isActive }) =>
                isActive
                  ? "font-semibold text-gray-900"
                  : "text-gray-600 hover:text-gray-900"
              }
            >
              Panier ({cartCount})
            </NavLink>
          </li>
        </ul>
      </nav>
    </header>
  );
}

export default NavBar;
