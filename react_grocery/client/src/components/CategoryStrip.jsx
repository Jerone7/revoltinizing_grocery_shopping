import {
    Apple,
    Baby,
    Beef,
    Candy,
    Carrot,
    Cigarette,
    CookingPot,
    CupSoda,
    Droplets,
    Egg,
    Milk,
    Monitor,
    PawPrint,
    PillBottle,
    Popcorn,
    ShoppingBasket,
    Snowflake,
    Sparkles,
    SprayCan,
    Wheat,
} from "lucide-react";
import "./CategoryStrip.css";

const categoryVisuals = [
    { match: ["fruit", "fruits", "apple"], Icon: Apple, accent: "#f97316", bg: "#fff1e7" },
    { match: ["vegetable", "vegetables", "veggies"], Icon: Carrot, accent: "#16a34a", bg: "#ecfdf3" },
    { match: ["dairy", "milk"], Icon: Milk, accent: "#2563eb", bg: "#ecf3ff" },
    { match: ["bread", "rice", "grain", "atta"], Icon: Wheat, accent: "#ca8a04", bg: "#fff9db" },
    { match: ["egg", "eggs"], Icon: Egg, accent: "#ea580c", bg: "#fff2e8" },
    { match: ["snack", "chips", "munchies"], Icon: Popcorn, accent: "#7c3aed", bg: "#f3e8ff" },
    { match: ["drink", "beverage", "juice", "soda"], Icon: CupSoda, accent: "#0891b2", bg: "#ecfeff" },
    { match: ["cold", "frozen", "ice"], Icon: Snowflake, accent: "#0ea5e9", bg: "#e8f8ff" },
    { match: ["meat", "chicken"], Icon: Beef, accent: "#dc2626", bg: "#fef0f0" },
    { match: ["fish", "seafood"], Icon: CookingPot, accent: "#0284c7", bg: "#eef9ff" },
    { match: ["candy", "sweet", "chocolate", "gum"], Icon: Candy, accent: "#db2777", bg: "#fdf2f8" },
    { match: ["pet"], Icon: PawPrint, accent: "#7c2d12", bg: "#fff1eb" },
    { match: ["pharmacy", "medicine", "health"], Icon: PillBottle, accent: "#7c3aed", bg: "#f5f3ff" },
    { match: ["baby"], Icon: Baby, accent: "#ec4899", bg: "#fdf2f8" },
    { match: ["oil", "ghee", "liquid"], Icon: Droplets, accent: "#d97706", bg: "#fff7ed" },
    { match: ["cleaning"], Icon: SprayCan, accent: "#0f766e", bg: "#ecfeff" },
    { match: ["personal", "beauty", "care"], Icon: Sparkles, accent: "#8b5cf6", bg: "#f5f3ff" },
    { match: ["hookah", "tobacco", "rolling"], Icon: Cigarette, accent: "#6b7280", bg: "#f3f4f6" },
    { match: ["electronic", "device", "mobile", "computer"], Icon: Monitor, accent: "#1d4ed8", bg: "#eff6ff" },
];

const getCategoryVisual = (name) => {
    const lowerName = String(name || "").toLowerCase();
    const match = categoryVisuals.find((item) =>
        item.match.some((keyword) => lowerName.includes(keyword))
    );

    return match || {
        Icon: ShoppingBasket,
        accent: "#0c831f",
        bg: "#ebf8ee",
    };
};

const CategoryStrip = ({ categories, activeCategoryId, onCategoryClick }) => {
    return (
        <div className="category-strip" id="categories">
            <div className="category-strip__row" role="tablist" aria-label="Shop by category">
                {Object.entries(categories).map(([id, name]) => {
                    const { Icon, accent, bg } = getCategoryVisual(name);
                    const isActive = activeCategoryId === id;

                    return (
                        <button
                            key={id}
                            type="button"
                            className={`category-strip__item ${isActive ? "is-active" : ""}`}
                            style={{
                                "--category-accent": accent,
                                "--category-bg": bg,
                            }}
                            onClick={() => onCategoryClick && onCategoryClick(id)}
                            aria-pressed={isActive}
                        >
                            <span className="category-strip__icon-wrap">
                                <Icon className="category-strip__icon" size={28} strokeWidth={2} />
                            </span>
                            <span className="category-strip__name">{name}</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

export default CategoryStrip;
