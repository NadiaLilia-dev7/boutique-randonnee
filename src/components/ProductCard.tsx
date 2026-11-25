import type { Product } from "../types/product";
import { formatPrice } from "../utils/formatPrice";

interface ProductCardProps {
  product: Product;
}

function ProductCard({ product }: ProductCardProps) {
  return (
    <article className="overflow-hidden rounded-lg bg-white shadow-sm">
      <img
        src={product.image}
        alt={product.name}
        width={400}
        height={300}
        loading="lazy"
        className="aspect-4/3 w-full object-cover"
      />
      <div className="p-4">
        <h2 className="text-lg font-semibold text-gray-900">{product.name}</h2>
        <p className="mt-1 text-gray-700">
          {formatPrice(product.priceInCents)}
        </p>
      </div>
    </article>
  );
}

export default ProductCard;
