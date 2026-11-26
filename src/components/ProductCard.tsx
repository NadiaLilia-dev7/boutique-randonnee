import type { Product } from "../types/product";
import { formatPrice } from "../utils/formatPrice";

interface ProductCardProps {
  product: Product;
  onAddToCart: (productId: number) => void;
}

function ProductCard({ product, onAddToCart }: ProductCardProps) {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-lg bg-white shadow-sm">
      <img
        src={product.image}
        alt={product.name}
        width={400}
        height={300}
        loading="lazy"
        className="aspect-4/3 w-full object-cover"
      />
      <div className="flex flex-1 flex-col p-4">
        <h2 className="text-lg font-semibold text-gray-900">{product.name}</h2>
        <p className="mt-1 mb-4 text-gray-700">
          {formatPrice(product.priceInCents)}
        </p>
        <button
          type="button"
          onClick={() => onAddToCart(product.id)}
          className="mt-auto w-full rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900"
        >
          Ajouter au panier
        </button>
      </div>
    </article>
  );
}

export default ProductCard;
