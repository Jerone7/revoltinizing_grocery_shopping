import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { formatProductMeasure } from "../utils/productMeasures";
import "./CartDrawer.css";

const CartDrawer = () => {
    const { cartItems, addToCart, decrementFromCart, isCartOpen, closeCart, deliveryCharge, deliveryTimeMin, deliveryLocation, isDeliveryAvailable } = useCart();
    const { user } = useAuth();
    const navigate = useNavigate();

    const itemTotal = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
    const handlingCharge = 2;
    const grandTotal = itemTotal + deliveryCharge + handlingCharge;

    const handleProceed = () => {
        closeCart();
        if (!user) {
            navigate("/login", { state: { from: { pathname: "/payment" } } });
            return;
        }
        navigate("/payment");
    };

    const handleStartShopping = () => {
        closeCart();
        navigate("/");
    };

    if (!isCartOpen) return null;

    return (
        <>
            {/* Backdrop */}
            <div
                className={`cart-drawer-overlay ${isCartOpen ? "open" : ""}`}
                onClick={closeCart}
            />

            {/* Drawer */}
            <div className={`cart-drawer ${isCartOpen ? "open" : ""}`}>
                {/* Header */}
                <div className="cart-drawer-header">
                    <h2>My Cart</h2>
                    <button className="cart-drawer-close" onClick={closeCart}>×</button>
                </div>

                {cartItems.length === 0 ? (
                    <div className="cart-empty">
                        <img src="https://cdn-icons-png.flaticon.com/512/11329/11329060.png" alt="Empty Cart" />
                        <h3>Your cart is empty</h3>
                        <p>Add items to start shopping</p>
                        <button className="cart-empty-btn" onClick={handleStartShopping}>
                            Start Shopping
                        </button>
                    </div>
                ) : (
                    <>
                        <div className="cart-drawer-content">
                            {/* Delivery Banner */}
                            <div className="cart-delivery-banner">
                                <div className="cart-delivery-icon">⏱️</div>
                                <div className="cart-delivery-text">
                                    <h3>
                                        {!deliveryLocation
                                            ? "Select location for delivery estimate"
                                            : !isDeliveryAvailable
                                                ? "❌ Delivery is unavailable in your area"
                                                : `Delivery in ${deliveryTimeMin} minutes`}
                                    </h3>
                                    <p>Shipment of {cartItems.length} items</p>
                                </div>
                            </div>

                            {/* Items List */}
                            <div className="cart-items">
                                {cartItems.map((item) => (
                                    <div key={item.product_id} className="cart-item">
                                        <img src={item.image_url} alt={item.product_name} className="cart-item-img" />
                                        <div className="cart-item-details">
                                            <div className="cart-item-name">{item.product_name}</div>
                                            <div className="cart-item-weight">{formatProductMeasure(item)}</div>
                                            <div className="cart-item-price">₹{item.price}</div>
                                        </div>
                                        {/* Quantity Selector */}
                                        <div className="cart-qty-selector">
                                            <button className="cart-qty-btn" onClick={() => decrementFromCart(item.product_id)}>−</button>
                                            <span className="cart-qty-value">{item.quantity}</span>
                                            <button className="cart-qty-btn" onClick={() => addToCart(item)}>+</button>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Bill Details */}
                            <div className="cart-bill-details">
                                <div className="cart-bill-header">Bill details</div>
                                <div className="bill-row">
                                    <span>Items total</span>
                                    <span>₹{itemTotal}</span>
                                </div>
                                <div className="bill-row">
                                    <span>Delivery charge</span>
                                    <span>₹{deliveryCharge}</span>
                                </div>
                                <div className="bill-row">
                                    <span>Handling charge</span>
                                    <span>₹{handlingCharge}</span>
                                </div>
                                <div className="bill-row bill-row--total">
                                    <span>Grand total</span>
                                    <span>₹{grandTotal}</span>
                                </div>
                            </div>

                            {/* Cancellation Policy */}
                            <div className="cart-cancellation">
                                <h4>Cancellation Policy</h4>
                                <p>Orders cannot be cancelled once packed for delivery. In case of unexpected delays, a refund will be provided, if applicable.</p>
                            </div>
                        </div>

                        {/* Sticky Footer */}
                        <div className="cart-footer">
                            {deliveryLocation && !isDeliveryAvailable && (
                                <div style={{ padding: "8px 16px", background: "#fff3f3", color: "#cc0000", textAlign: "center", fontWeight: 600, fontSize: "13px", borderRadius: "8px", margin: "0 8px 8px" }}>
                                    ⚠️ Your location is outside Erode. You can enter an Erode address at checkout.
                                </div>
                            )}
                            <button className="cart-login-btn" onClick={handleProceed}>
                                <div className="cart-btn-total">
                                    <span>₹{grandTotal}</span>
                                    <span>TOTAL</span>
                                </div>
                                {user ? "Proceed to Pay >" : "Login to Proceed >"}
                            </button>
                        </div>
                    </>
                )}
            </div>
        </>
    );
};

export default CartDrawer;
