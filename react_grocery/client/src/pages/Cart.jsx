import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { formatProductMeasure } from "../utils/productMeasures";
import "./Cart.css";

const Cart = () => {
    const { cartItems, addToCart, decrementFromCart, deliveryCharge, deliveryTimeMin, deliveryLocation, isDeliveryAvailable } = useCart();
    const { user } = useAuth();
    const navigate = useNavigate();

    const itemTotal = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
    const handlingCharge = 2;
    const grandTotal = itemTotal + deliveryCharge + handlingCharge;

    const handleProceed = () => {
        if (!user) {
            navigate("/login", { state: { from: { pathname: "/payment" } } });
        } else {
            navigate("/payment");
        }
    };

    if (cartItems.length === 0) {
        return (
            <div className="cart-page">
                <div className="cart-header">
                    <h2>My Cart</h2>
                    <button className="cart-close-btn" onClick={() => navigate(-1)}>×</button>
                </div>
                <div style={{ padding: "40px 20px", textAlign: "center" }}>
                    <img src="https://cdn-icons-png.flaticon.com/512/11329/11329060.png" alt="Empty Cart" style={{ width: "120px", margin: "0 auto 20px", opacity: 0.5 }} />
                    <h3>Your cart is empty</h3>
                    <p style={{ color: "#666", marginBottom: "20px" }}>Add items to start shopping</p>
                    <button
                        style={{ background: "#0C831F", color: "white", padding: "10px 24px", borderRadius: "8px", border: "none", fontWeight: "700" }}
                        onClick={() => navigate("/")}
                    >
                        Start Shopping
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="cart-page">
            {/* Header */}
            <div className="cart-header">
                <h2>My Cart</h2>
                <button className="cart-close-btn" onClick={() => navigate(-1)}>×</button>
            </div>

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

            {/* Sticky Footer */}
            <div className="cart-footer">
                <div className="cart-footer-content">
                    {deliveryLocation && !isDeliveryAvailable && (
                        <div style={{ padding: "8px 16px", background: "#fff3f3", color: "#cc0000", textAlign: "center", fontWeight: 600, fontSize: "13px", borderRadius: "8px", marginBottom: "8px" }}>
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
            </div>
        </div>
    );
};

export default Cart;

