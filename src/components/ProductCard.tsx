import type { Product } from "../types/product";
import { formatPrice } from "../utils/formatPrice";

interface ProductCardProps {
  product: Product;
  onAddToCart: (productId: number) => void;
}

function ProductCard({ product, onAddToCart }: ProductCardProps) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-stone-200 transition hover:shadow-lg motion-safe:hover:-translate-y-1">
      <div className="overflow-hidden">
        <img
          src={product.image}
          alt={product.name}
          width={400}
          height={300}
          loading="lazy"
          className="aspect-4/3 w-full object-cover transition duration-300 motion-safe:group-hover:scale-105"
        />
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h2 className="flex-1 text-lg font-semibold text-balance text-stone-900">
          {product.name}
        </h2>
        <p className="mt-1 mb-4 text-lg font-bold text-brand-700">
          {formatPrice(product.priceInCents)}
        </p>
        <button
          type="button"
          onClick={() => onAddToCart(product.id)}
          className="w-full rounded-full bg-brand-500 px-4 py-2 text-sm font-semibold text-brand-950 transition-colors hover:bg-brand-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
        >
          Ajouter au panier
        </button>
      </div>
    </article>
  );
}

export default ProductCard;
