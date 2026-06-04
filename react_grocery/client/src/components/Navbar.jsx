import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import LocationPicker from "./LocationPicker";
import "./Navbar.css";

const Navbar = () => {
  const { user, logout } = useAuth();
  const { cartItems, openCart, setDeliveryLocation, deliveryLocation, deliveryTimeMin, isDeliveryAvailable } = useCart();
  const cartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const cartTotal = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const [showMap, setShowMap] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();

  const deliveryAddress = deliveryLocation?.address || "Select delivery location";

  const handleLocationSelect = (locationData) => {
    setDeliveryLocation(locationData);
    setShowMap(false);
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === "Enter" && searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <>
      <nav className="navbar">
        <div className="navbar__top">
          {/* Left: Logo + Location */}
          <div className="navbar__left">
            <Link to="/" className="navbar__logo">
              <img src="/stylised-nm-monogram-logo.png" alt="Nellai Madha Store" className="navbar__logo-img" />
              <span className="navbar__logo-text">Nellai Madha</span>
            </Link>

            <span className="navbar__divider" />

            <div className="navbar__location" onClick={() => setShowMap(true)}>
              <span className="navbar__location-label">
                {!deliveryLocation
                  ? "Select delivery location"
                  : !isDeliveryAvailable
                    ? "❌ Delivery unavailable in your area"
                    : `Delivery in ${deliveryTimeMin} minutes`}
              </span>
              <span className="navbar__location-value">
                {deliveryAddress} <span className="navbar__location-arrow">▼</span>
              </span>
            </div>
          </div>

          {/* Center: Search (Desktop only via CSS) */}
          <div className="navbar__search navbar__search--desktop">
            <span className="navbar__search-icon">🔍</span>
            <input
              type="text"
              placeholder='Search "groceries, snacks, drinks..."'
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
            />
          </div>

          {/* Right: Account + Cart */}
          <div className="navbar__actions">
            {user ? (
              <>
                <button
                  className="navbar__btn navbar__btn--profile"
                  onClick={() => navigate("/profile")}
                  title={user.email}
                >
                  <span className="navbar__profile-avatar">
                    {user.email?.charAt(0).toUpperCase()}
                  </span>
                  <span className="navbar__profile-label">My Account</span>
                </button>
                <button onClick={logout} className="navbar__btn navbar__btn--logout">
                  <span className="navbar__logout-label">Logout</span>
                </button>
              </>
            ) : (
              <Link to="/login" className="navbar__btn">
                Login
              </Link>
            )}
            <button className="navbar__btn navbar__btn--cart" onClick={openCart}>
              <span className="navbar__cart-icon">🛒</span>
              <div className="navbar__cart-info">
                <span className="navbar__cart-count">{cartCount} items</span>
                <span className="navbar__cart-total">₹{cartTotal}</span>
              </div>
            </button>
          </div>
        </div>

        {/* Mobile Search Bar (Visible only on mobile via CSS) */}
        <div className="navbar__search navbar__search--mobile">
          <span className="navbar__search-icon">🔍</span>
          <input
            type="text"
            placeholder='Search "groceries, snacks, drinks..."'
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={handleSearchKeyDown}
          />
        </div>
      </nav>

      {showMap && (
        <LocationPicker
          onSelect={handleLocationSelect}
          onClose={() => setShowMap(false)}
        />
      )}
    </>
  );
};

export default Navbar;

