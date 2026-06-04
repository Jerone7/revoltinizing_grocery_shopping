import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "../services/api";
import ProductCard from "../components/ProductCard";
import Footer from "../components/Footer";
import { buildVisibleUniqueCategoryMap, isVisibleCategoryName } from "../utils/categoryVisibility";

const CategoryProducts = () => {
    const { categoryId } = useParams();
    const [products, setProducts] = useState([]);
    const [categoryName, setCategoryName] = useState("");
    const [categories, setCategories] = useState({});
    const navigate = useNavigate();

    useEffect(() => {
        // Fetch category name and all categories
        api.get("/categories").then((catRes) => {
            const rawCategories = catRes.data;

            // Find current category name
            const currentCat = rawCategories.find(c => c.category_id === parseInt(categoryId));
            const currentName = currentCat ? currentCat.category_name : "";
            setCategoryName(isVisibleCategoryName(currentName) ? currentName : "");

            // Find all IDs with this same name
            const matchingIds = rawCategories
                .filter(c => c.category_name === currentName && isVisibleCategoryName(c.category_name))
                .map(c => c.category_id);

            // Fetch products and filter by all matching IDs
            api.get("/products").then((prodRes) => {
                const filtered = prodRes.data.filter(
                    (p) => matchingIds.includes(p.category_id)
                );
                setProducts(filtered);
            });

            // Normalize categories for footer (unique names)
            setCategories(buildVisibleUniqueCategoryMap(rawCategories));
        });
    }, [categoryId]);

    return (
        <div className="container mt-4 animate-in">
            <button onClick={() => navigate(-1)} className="btn btn-secondary mb-3">
                &larr; Back
            </button>
            <h2>{categoryName || "Category Products"}</h2>
            <div className="row">
                {products.length > 0 ? (
                    products.map((p) => (
                        <div key={p.product_id} className="col-6 col-md-4 col-lg-3 mb-4">
                            <ProductCard product={p} />
                        </div>
                    ))
                ) : (
                    <p>No products found in this category.</p>
                )}
            </div>
            <Footer categories={categories} />
        </div>
    );
};

export default CategoryProducts;
