import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { api } from "../services/api";
import ProductCard from "../components/ProductCard";
import { filterVisibleCategoryNames } from "../utils/categoryVisibility";
import { Search as SearchIcon, ArrowLeft, ShoppingBag, Tag, Loader2 } from "lucide-react";
import "./Search.css";

const Search = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const query = searchParams.get("q") || "";
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(true);
    const [categories, setCategories] = useState([]);

    useEffect(() => {
        // Fetch categories for the "Popular" section
        api.get("/categories").then(res => {
            const unique = filterVisibleCategoryNames(
                [...new Set(res.data.map(c => c.category_name))]
            ).slice(0, 8);
            setCategories(unique);
        }).catch(err => console.error(err));
    }, []);

    useEffect(() => {
        if (query.trim()) {
            setLoading(true);
            api
                .get(`/products/search?q=${encodeURIComponent(query)}`)
                .then((res) => {
                    setResults(res.data);
                    setLoading(false);
                })
                .catch(() => setLoading(false));
        } else {
            setResults([]);
            setLoading(false);
        }
    }, [query]);

    return (
        <div className="search-page px-3 px-md-5 py-4 min-vh-100 bg-white">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="d-flex align-items-center gap-3 mb-4">
                    <button 
                        className="btn btn-link p-0 text-dark hover-translate-x" 
                        onClick={() => navigate(-1)}
                    >
                        <ArrowLeft size={24} />
                    </button>
                    <h2 className="h4 fw-bold mb-0">
                        {query ? `Results for "${query}"` : "Find Products"}
                    </h2>
                </div>

                {loading ? (
                    <div className="d-flex flex-column align-items-center justify-content-center py-5">
                        <Loader2 className="animate-spin text-primary mb-3" size={40} />
                        <p className="text-secondary">Searching for the best items...</p>
                    </div>
                ) : results.length === 0 ? (
                    <div className="empty-search text-center py-5">
                        <div className="mb-4 text-muted opacity-25">
                            <SearchIcon size={80} />
                        </div>
                        <h3 className="h5 fw-bold mb-2">
                            {query ? "No matches found" : "What are you looking for?"}
                        </h3>
                        <p className="text-secondary mb-5">
                            {query 
                                ? "We couldn't find exactly what you're looking for. Try different keywords or browse categories."
                                : "Search for fresh fruits, vegetables, snacks, and more."}
                        </p>

                        {/* Popular Categories Suggestion */}
                        <div className="popular-suggest mt-4">
                            <h4 className="small fw-bold text-uppercase tracking-wider text-secondary mb-3">
                                <Tag size={14} className="me-2" /> Popular Categories
                            </h4>
                            <div className="d-flex flex-wrap justify-content-center gap-2 max-w-lg mx-auto">
                                {categories.map((cat, i) => (
                                    <button 
                                        key={i} 
                                        className="btn btn-outline-light text-dark shadow-sm border rounded-pill px-4 py-2 hover-bg-primary transition-all"
                                        onClick={() => navigate(`/search?q=${encodeURIComponent(cat)}`)}
                                    >
                                        {cat}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="d-flex justify-content-between align-items-center mb-4">
                            <span className="small text-secondary fw-medium">
                                Showing {results.length} item{results.length !== 1 ? 's' : ''}
                            </span>
                        </div>
                        <div className="search-grid">
                            {results.map((product) => (
                                <ProductCard key={product.product_id} product={product} />
                            ))}
                        </div>
                    </>
                )}
            </div>

            <style dangerouslySetInnerHTML={{ __html: `
                .search-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
                    gap: 1.5rem;
                }
                .hover-translate-x {
                    transition: transform 0.2s ease;
                }
                .hover-translate-x:hover {
                    transform: translateX(-4px);
                }
                .animate-spin {
                    animation: spin 1s linear infinite;
                }
                @keyframes spin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
                .hover-bg-primary:hover {
                    background-color: #0C831F !important;
                    color: white !important;
                    border-color: #0C831F !important;
                }
                @media (max-width: 576px) {
                    .search-grid {
                        grid-template-columns: repeat(2, 1fr);
                        gap: 1rem;
                    }
                }
            `}} />
        </div>
    );
};

export default Search;
