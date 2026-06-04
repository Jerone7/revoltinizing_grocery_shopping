import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { formatProductMeasure } from "../utils/productMeasures";
import "./ProductCard.css";

const ProductCard = ({ product }) => {
  const navigate = useNavigate();
  const { addToCart, decrementFromCart, getItemQuantity } = useCart();
  const quantity = getItemQuantity(product.product_id);
  const availableStock = Number(product.stock ?? product.stock_quantity);
  const hasFiniteStock = Number.isFinite(availableStock);
  const isOutOfStock = hasFiniteStock && availableStock <= 0;
  const canIncrement = !hasFiniteStock || quantity < availableStock;
  const productMeasure = formatProductMeasure(product);

  return (
    <div
      className="product-card"
      onClick={() => navigate(`/product/${product.product_id}`)}
    >
      <div className="product-card__img-wrap">
        <img
          src={product.image_url}
          alt={product.product_name}
          className="product-card__img"
          loading="lazy"
        />
      </div>
      <div className="product-card__name">{product.product_name}</div>
      <div className="product-card__weight" title={productMeasure}>
        {productMeasure}
      </div>
      <div className="product-card__bottom">
        <span className="product-card__price">₹{product.price}</span>
        {quantity === 0 ? (
          <button
            className="product-card__add-btn"
            disabled={isOutOfStock}
            onClick={(e) => {
              e.stopPropagation();
              if (isOutOfStock) {
                return;
              }
              addToCart(product);
            }}
          >
            {isOutOfStock ? "OUT OF STOCK" : "ADD"}
          </button>
        ) : (
          <div
            className="product-card__qty-selector"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="product-card__qty-btn"
              onClick={() => decrementFromCart(product.product_id)}
            >
              −
            </button>
            <span className="product-card__qty-value">{quantity}</span>
            <button
              className="product-card__qty-btn"
              onClick={() => addToCart(product)}
              disabled={!canIncrement}
            >
              +
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductCard;
