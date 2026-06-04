import { useEffect, useState } from "react";
import { api } from "../services/api";
import Banner from "../components/Banner";
import CategoryStrip from "../components/CategoryStrip";
import CategoryRow from "../components/CategoryRow";
import Footer from "../components/Footer";
import { isVisibleCategoryName } from "../utils/categoryVisibility";

const Home = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState({});
  const [catMapping, setCatMapping] = useState({});
  const [activeCategoryId, setActiveCategoryId] = useState("");

  useEffect(() => {
    const wakeupAndFetch = async () => {
      setIsLoading(true);
      try {
        // First, ping health to wake up potentially sleeping server (Render cold start)
        await api.get("/health").catch(() => {
          /* ignore initial health check error, just used to trigger wake-up */
        });

        // Fetch products with optimizations
        const [prodRes, catRes] = await Promise.all([
          api.get("/products", {
            params: {
              excludeDescription: true,
              limit: 200,
            },
          }),
          api.get("/categories"),
        ]);

        setProducts(prodRes.data);

        const nameToId = {};
        const uniqueCats = {};
        const idMapping = {};

        catRes.data.forEach((c) => {
          const name = c.category_name;
          if (!isVisibleCategoryName(name)) {
            return;
          }
          if (!nameToId[name]) {
            nameToId[name] = c.category_id;
            uniqueCats[c.category_id] = name;
          }
          idMapping[c.category_id] = nameToId[name];
        });

        setCategories(uniqueCats);
        setCatMapping(idMapping);

        const firstCategoryId = Object.keys(uniqueCats)[0];
        if (firstCategoryId) {
          setActiveCategoryId((current) => current || firstCategoryId);
        }
      } catch (err) {
        console.error("Error fetching home data:", err);
      } finally {
        setIsLoading(false);
      }
    };

    wakeupAndFetch();
  }, []);

  // group by category using mapped IDs
  const grouped = products.reduce((acc, p) => {
    const mainId = catMapping[p.category_id];
    if (!mainId || !categories[mainId]) {
      return acc;
    }
    acc[mainId] = acc[mainId] || [];
    acc[mainId].push(p);
    return acc;
  }, {});

  const handleCategoryClick = (catId) => {
    setActiveCategoryId(catId);
    const el = document.getElementById(`cat-${catId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="animate-in">
      <Banner />

      <CategoryStrip
        categories={categories}
        activeCategoryId={activeCategoryId}
        onCategoryClick={handleCategoryClick}
      />

      {isLoading ? (
        <div className="text-center my-5 py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-2 text-muted">Loading fresh groceries...</p>
        </div>
      ) : (
        Object.entries(grouped).map(([cat, items]) => (
          <CategoryRow
            key={cat}
            id={`cat-${cat}`}
            title={categories[cat] || `Category ${cat}`}
            products={items}
          />
        ))
      )}

      <Footer categories={categories} />
    </div>
  );
};

export default Home;
