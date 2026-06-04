import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../services/api";
import ProductCard from "../components/ProductCard";
import { useCart } from "../context/CartContext";
import Footer from "../components/Footer";
import { isVisibleCategoryName } from "../utils/categoryVisibility";
import { formatProductMeasure } from "../utils/productMeasures";
import "./ProductDetails.css";

const WHY_SHOP_ITEMS = [
    {
        badge: "1",
        title: "Round the clock delivery",
        description: "Get items delivered to your doorstep in minutes."
    },
    {
        badge: "2",
        title: "Best prices and offers",
        description: "Direct manufacturer pricing with frequent discounts."
    },
    {
        badge: "3",
        title: "Wide assortment",
        description: "Choose from fresh groceries, snacks, dairy, and more."
    }
];

const ProductDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { addToCart, decrementFromCart, getItemQuantity } = useCart();
    const productId = Number(id);

    const [product, setProduct] = useState(null);
    const [similarProducts, setSimilarProducts] = useState([]);
    const [peopleAlsoBought, setPeopleAlsoBought] = useState([]);
    const [categories, setCategories] = useState({});
    const [loadedProductId, setLoadedProductId] = useState(null);
    const [isAdding, setIsAdding] = useState(false);
    const loading = loadedProductId !== productId;

    useEffect(() => {
        api.get("/products")
            .then((res) => {
                const allProducts = Array.isArray(res.data) ? res.data : [];
                const found = allProducts.find((p) => p.product_id === productId) || null;

                setProduct(found);

                if (!found) {
                    setSimilarProducts([]);
                    setPeopleAlsoBought([]);
                    return;
                }

                const similar = allProducts.filter(
                    (p) => p.category_id === found.category_id && p.product_id !== found.product_id
                );
                const boughtTogether = allProducts.filter((p) => p.product_id !== found.product_id);

                setSimilarProducts(similar);
                setPeopleAlsoBought(boughtTogether);
            })
            .catch((err) => {
                console.error("Error fetching product details:", err);
            })
            .finally(() => {
                setLoadedProductId(productId);
            });
    }, [productId]);

    useEffect(() => {
        api.get("/categories")
            .then((res) => {
                const catMap = {};
                res.data.forEach((c) => {
                    if (isVisibleCategoryName(c.category_name)) {
                        catMap[c.category_id] = c.category_name;
                    }
                });
                setCategories(catMap);
            })
            .catch((err) => {
                console.error("Error fetching categories:", err);
            });
    }, []);

    if (loading) {
        return (
            <div className="d-flex justify-content-center align-items-center" style={{ minHeight: "60vh" }}>
                <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                </div>
            </div>
        );
    }

    if (!product) {
        return (
            <div className="container mt-5 text-center">
                <h2>Product Not Found</h2>
                <p>We could not find the product you are looking for.</p>
                <button className="btn btn-primary" onClick={() => navigate("/")}>
                    Back to Home
                </button>
            </div>
        );
    }

    const quantity = getItemQuantity(product.product_id);
    const categoryName = categories[product.category_id] || "Category";
    const packSize = formatProductMeasure(product);
    const availableStock = Number(product.stock ?? product.stock_quantity);
    const hasFiniteStock = Number.isFinite(availableStock);
    const isOutOfStock = hasFiniteStock && availableStock <= 0;
    const canIncrement = !hasFiniteStock || quantity < availableStock;
    const handleAdd = () => {
        if (isOutOfStock) {
            return;
        }

        setIsAdding(true);
        addToCart(product);
        setTimeout(() => {
            setIsAdding(false);
        }, 300);
    };

    return (
        <>
            <div className="container product-page">
                <div className="product-hero">
                    <div className="product-hero__left">
                        <div className="product-hero__image-wrap">
                            <img
                                src={product.image_url}
                                alt={product.product_name}
                                className="product-hero__image"
                            />
                        </div>

                        <div className="product-meta-card">
                            <h3>Product Details</h3>
                            <div className="product-meta-row">
                                <span>Category</span>
                                <strong>{categoryName}</strong>
                            </div>
                            <div className="product-meta-row">
                                <span>Pack Size</span>
                                <strong>{packSize}</strong>
                            </div>
                            <p>{product.description || "Quality daily essentials from trusted brands."}</p>
                        </div>
                    </div>

                    <div className="product-hero__divider" />

                    <div className="product-hero__right">
                        <p className="product-breadcrumb">
                            Home / {categoryName} / {product.product_name}
                        </p>
                        <h1 className="product-title">{product.product_name}</h1>
                        <p className="product-pack-size">{packSize}</p>
                        <div className="product-price">
                            {"\u20B9"}{product.price}
                        </div>
                        <p className="product-tax-note">Inclusive of all taxes</p>

                        <div className="product-action-row">
                            {quantity === 0 || isAdding ? (
                                <button
                                    className={`product-page-add-btn ${isAdding ? "product-page-add-btn--transforming" : ""}`}
                                    onClick={handleAdd}
                                    disabled={isAdding || isOutOfStock}
                                >
                                    {isOutOfStock ? "OUT OF STOCK" : isAdding ? "ADDING..." : "ADD"}
                                </button>
                            ) : (
                                <div className="product-detail-qty-selector">
                                    <button
                                        className="product-detail-qty-btn"
                                        onClick={() => decrementFromCart(product.product_id)}
                                    >
                                        -
                                    </button>
                                    <span className="product-detail-qty-value">{quantity}</span>
                                    <button
                                        className="product-detail-qty-btn"
                                        onClick={() => addToCart(product)}
                                        disabled={!canIncrement}
                                    >
                                        +
                                    </button>
                                </div>
                            )}
                        </div>

                        <div className="product-why-shop">
                            <h3>Why shop from NM Store?</h3>
                            {WHY_SHOP_ITEMS.map((item) => (
                                <div key={item.title} className="product-why-shop__item">
                                    <span className="product-why-shop__badge">{item.badge}</span>
                                    <div>
                                        <h4>{item.title}</h4>
                                        <p>{item.description}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="product-page-divider" />

                <section className="product-rail">
                    <div className="product-rail__header">
                        <h2>Similar products</h2>
                        <span>{similarProducts.length} items</span>
                    </div>
                    <div className="product-rail__track">
                        {similarProducts.length > 0 ? (
                            similarProducts.map((p) => (
                                <ProductCard key={p.product_id} product={p} />
                            ))
                        ) : (
                            <p className="product-rail__empty">No similar products available right now.</p>
                        )}
                    </div>
                </section>

                <section className="product-rail">
                    <div className="product-rail__header">
                        <h2>People also bought</h2>
                        <span>{peopleAlsoBought.length} items</span>
                    </div>
                    <div className="product-rail__track product-rail__track--no-bar">
                        {peopleAlsoBought.map((p) => (
                            <ProductCard key={`also-${p.product_id}`} product={p} />
                        ))}
                    </div>
                </section>
            </div>
            <Footer categories={categories} />
        </>
    );
};

export default ProductDetails;
