import { Link } from "react-router";
import MountainIcon from "./MountainIcon";

const currentYear = new Date().getFullYear();

function Footer() {
  return (
    <footer className="mt-16 bg-brand-950 text-stone-300">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3 sm:px-8">
        <div>
          <p className="flex items-center gap-2 text-lg font-bold text-white">
            <MountainIcon className="h-6 w-6 text-brand-400" />
            Boutique
          </p>
          <p className="mt-3 text-sm">
            Du matériel de randonnée pour profiter de chaque sentier.
          </p>
        </div>
        <nav aria-label="Pied de page">
          <h2 className="text-sm font-semibold text-white">Navigation</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link to="/" className="transition-colors hover:text-white">
                Produits
              </Link>
            </li>
            <li>
              <Link to="/panier" className="transition-colors hover:text-white">
                Panier
              </Link>
            </li>
          </ul>
        </nav>
        <div>
          <h2 className="text-sm font-semibold text-white">À propos</h2>
          <p className="mt-3 text-sm">
            Projet réalisé avec React, TypeScript et Tailwind CSS. Photos :
            Unsplash et Pexels.
          </p>
        </div>
      </div>
      <div className="border-t border-brand-900">
        <p className="mx-auto max-w-6xl px-4 py-4 text-sm text-stone-400 sm:px-8">
          © {currentYear} Boutique. Projet de démonstration, aucun paiement
          réel.
        </p>
      </div>
    </footer>
  );
}

export default Footer;
