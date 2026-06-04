import ProductCard from "./ProductCard";
import { Link } from "react-router-dom";
import "./CategoryRow.css";

const CategoryRow = ({ title, products, id, hideSeeAll }) => {
  if (!products || products.length === 0) return null;
  
  return (
    <div className="category-row" id={id}>
      <div className="category-row__header">
        <h3 className="category-row__title">{title}</h3>
        {!hideSeeAll && (
          <Link to={`/category/${id.replace("cat-", "")}`} className="category-row__see-all">
            see all
          </Link>
        )}
      </div>
      <div className="category-row__scroll">
        {products.map((p) => (
          <ProductCard key={p.product_id} product={p} />
        ))}
      </div>
    </div>
  );
};

export default CategoryRow;
