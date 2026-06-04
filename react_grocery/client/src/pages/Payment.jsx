import { useState, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { API_BASE_URL } from "../services/api";
import { isErodeAddress, MAX_DELIVERY_RADIUS_KM } from "../utils/deliveryUtils";
import { formatProductMeasure } from "../utils/productMeasures";
import "./Payment.css";

const getCartItemId = (item) => item?.product_id ?? item?.id ?? null;
const LOCAL_ORDERS_KEY = "grocery_orders";

const Payment = () => {
    const navigate = useNavigate();
    const { cartItems, clearCart, deliveryCharge, deliveryLocation, isDeliveryAvailable, setDeliveryLocation } = useCart();
    const { user, loading: authLoading } = useAuth();

    const itemTotal = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
    const handlingCharge = 2;
    const grandTotal = itemTotal + deliveryCharge + handlingCharge;

    const [paymentMethod, setPaymentMethod] = useState("cod");
    const [checkoutStep, setCheckoutStep] = useState("details");
    const [placing, setPlacing] = useState(false);
    const [orderPlaced, setOrderPlaced] = useState(false);
    const [orderError, setOrderError] = useState("");
    const [razorpayAvailable, setRazorpayAvailable] = useState(false);

    // Address state
    const [address, setAddress] = useState("");
    const [editingAddress, setEditingAddress] = useState(true);
    const [locationLoading, setLocationLoading] = useState(false);
    const [locationError, setLocationError] = useState("");

    // Phone state
    const [phone, setPhone] = useState("");
    const [phoneError, setPhoneError] = useState("");
    const [phoneSaved, setPhoneSaved] = useState(false);
    const apiUrl = (route) => `${API_BASE_URL}${route}`;
    const applyRazorpayAvailability = useCallback((isEnabled) => {
        setRazorpayAvailable(isEnabled);
        setPaymentMethod((currentMethod) => {
            if (isEnabled) {
                return currentMethod === "cod" ? "razorpay" : currentMethod;
            }

            return "cod";
        });
    }, []);
    const parseJsonSafe = async (response) => {
        try {
            return await response.json();
        } catch {
            return {};
        }
    };

    const rememberOrderLocally = useCallback((orderId, payMethod, payDetails) => {
        if (typeof window === "undefined" || !user?.email) {
            return;
        }

        const nextOrder = {
            id: orderId || `local-${Date.now()}`,
            user_email: user.email,
            payment_method: payMethod,
            payment_details: payDetails || null,
            delivery_address: address.trim(),
            item_total: itemTotal,
            delivery_charge: deliveryCharge,
            handling_charge: handlingCharge,
            grand_total: grandTotal,
            status: "pending",
            created_at: new Date().toISOString(),
            can_cancel: true,
            cancel_deadline_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
            items: cartItems.map((item, index) => ({
                id: `${orderId || "local"}-${getCartItemId(item) ?? index}`,
                order_id: orderId || null,
                product_id: getCartItemId(item),
                product_name: item.product_name,
                image_url: item.image_url || "",
                price: item.price,
                quantity: item.quantity,
            })),
        };

        try {
            const existingOrders = JSON.parse(localStorage.getItem(LOCAL_ORDERS_KEY) || "[]");
            const nextOrders = Array.isArray(existingOrders)
                ? [nextOrder, ...existingOrders.filter((order) => String(order.id) !== String(nextOrder.id))]
                : [nextOrder];
            localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(nextOrders));
        } catch (error) {
            console.warn("Unable to cache order locally:", error);
        }
    }, [address, cartItems, deliveryCharge, grandTotal, handlingCharge, itemTotal, user]);

    const recoverRecentOrder = useCallback(async (payMethod, payDetails) => {
        if (!user?.email) {
            return null;
        }

        try {
            const response = await fetch(`${apiUrl("/orders")}?email=${encodeURIComponent(user.email)}`);
            if (!response.ok) {
                return null;
            }

            const orders = await parseJsonSafe(response);
            if (!Array.isArray(orders)) {
                return null;
            }

            const now = Date.now();
            const trimmedAddress = address.trim();
            const matchedOrder = orders.find((order) => {
                const orderCreatedAt = order?.created_at ? new Date(order.created_at).getTime() : Number.NaN;
                const isRecent = Number.isNaN(orderCreatedAt) ? false : now - orderCreatedAt <= 2 * 60 * 1000;
                const sameMethod = String(order?.payment_method || "").toLowerCase() === String(payMethod || "").toLowerCase();
                const sameAddress = String(order?.delivery_address || "").trim() === trimmedAddress;
                const sameGrandTotal = Number(order?.grand_total || 0) === Number(grandTotal || 0);
                const samePaymentDetails = payDetails ? String(order?.payment_details || "") === String(payDetails) : true;

                return isRecent && sameMethod && sameAddress && sameGrandTotal && samePaymentDetails;
            });

            if (!matchedOrder) {
                return null;
            }

            rememberOrderLocally(matchedOrder.id, payMethod, payDetails);
            return matchedOrder;
        } catch (error) {
            console.warn("Unable to recover recent order:", error);
            return null;
        }
    }, [address, grandTotal, rememberOrderLocally, user]);

    // Guard - redirect unauthenticated users to login
    useEffect(() => {
        if (!authLoading && user === null) {
            navigate("/login", { state: { from: { pathname: "/payment" } }, replace: true });
        }
    }, [authLoading, user, navigate]);

    // Fetch existing phone and address
    useEffect(() => {
        if (user?.email) {
            fetch(`${apiUrl("/auth/phone")}?email=${encodeURIComponent(user.email)}`)
                .then(async (res) => {
                    const data = await parseJsonSafe(res);
                    if (!res.ok) {
                        throw new Error(data.error || "Failed to load saved phone and address.");
                    }
                    return data;
                })
                .then(data => {
                    if (data.phone) {
                        setPhone(data.phone);
                        setPhoneSaved(true);
                    }
                    if (data.address) {
                        setAddress(data.address);
                        setDeliveryLocation(null);
                        setLocationError("");
                        setEditingAddress(false);
                    }
                })
                .catch((error) => {
                    console.error("Failed to load saved checkout details:", error);
                });
        }
    }, [user, setDeliveryLocation]);

    useEffect(() => {
        let isMounted = true;
        const fallbackEnabled = typeof window !== "undefined" && typeof window.Razorpay === "function";

        fetch(apiUrl("/payment/config"))
            .then(async (res) => {
                const data = await parseJsonSafe(res);
                if (!res.ok) {
                    if (res.status === 404) {
                        return { razorpay_enabled: fallbackEnabled, _fallback: true };
                    }

                    throw new Error(data.error || "Failed to load payment configuration.");
                }
                return data;
            })
            .then((data) => {
                if (!isMounted) {
                    return;
                }

                const isEnabled = Boolean(data?.razorpay_enabled);
                applyRazorpayAvailability(isEnabled);
            })
            .catch(() => {
                if (isMounted) {
                    applyRazorpayAvailability(fallbackEnabled);
                }
            });

        return () => {
            isMounted = false;
        };
    }, [applyRazorpayAvailability]);

    const fetchLocation = useCallback(() => {
        if (!navigator.geolocation) {
            setLocationError("Geolocation not supported.");
            return;
        }
        setLocationLoading(true);
        setLocationError("");
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                try {
                    const { latitude, longitude } = position.coords;
                    const res = await fetch(
                        `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`,
                        { headers: { "Accept-Language": "en" } }
                    );
                    const data = await res.json();
                    const newAddress = data.display_name || `${latitude}, ${longitude}`;
                    setAddress(newAddress);
                    setDeliveryLocation({
                        lat: latitude,
                        lng: longitude,
                        address: newAddress
                    });
                    setEditingAddress(false);
                } catch {
                    setLocationError("Could not fetch address.");
                } finally {
                    setLocationLoading(false);
                }
            },
            (err) => {
                setLocationLoading(false);
                setLocationError(
                    err.code === err.PERMISSION_DENIED
                        ? "Location permission denied."
                        : "Could not get location."
                );
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    }, [setDeliveryLocation]);

    // Save order to DB
    const saveOrder = async (payMethod, payDetails) => {
        const payload = {
            user_email: user?.email || "guest",
            payment_method: payMethod,
            payment_details: payDetails || null,
            delivery_address: address.trim(),
            items: cartItems.map((item) => ({
                product_id: getCartItemId(item),
                product_name: item.product_name,
                image_url: item.image_url || "",
                price: item.price,
                quantity: item.quantity,
            })),
            item_total: itemTotal,
            delivery_charge: deliveryCharge,
            handling_charge: handlingCharge,
            grand_total: grandTotal,
        };

        const response = await fetch(apiUrl("/orders"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || `Server error ${response.status}`);
        }

        const data = await parseJsonSafe(response);
        const orderId = data.order_id || data.id || `local-${Date.now()}`;
        rememberOrderLocally(orderId, payMethod, payDetails);

        return {
            success: true,
            ...data,
            order_id: orderId,
        };
    };

    // Razorpay checkout
    const handleRazorpayPayment = async () => {
        try {
            if (typeof window.Razorpay !== "function") {
                throw new Error("Razorpay checkout script is not available. Please refresh and try again.");
            }

            // 1. Create Razorpay order on backend; backend will also send the publishable key
            const res = await fetch(apiUrl("/payment/create-order"), {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ amount: grandTotal }),
            });

            if (!res.ok) {
                let errMsg = "Failed to create payment order";
                const body = await parseJsonSafe(res);
                if (body && body.error) {
                    errMsg += `: ${body.error}`;
                    if (body.details) errMsg += ` (${body.details})`;
                }
                throw new Error(errMsg);
            }

            const orderData = await res.json();

            // ensure we received a key from the backend (otherwise checkout will fail)
            if (!orderData.key_id) {
                throw new Error("Server did not return Razorpay key_id");
            }

            // 2. Open Razorpay checkout modal
            const options = {
                // key is provided by the server in the order response
                key: orderData.key_id,
                amount: orderData.amount,
                currency: orderData.currency,
                name: "NELLAI MADHA STORE",
                description: `Order - ${cartItems.length} item${cartItems.length !== 1 ? "s" : ""}`,
                order_id: orderData.id,
                handler: async (response) => {
                    try {
                        // 3. Verify payment on backend
                        const verifyRes = await fetch(apiUrl("/payment/verify"), {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                                razorpay_order_id: response.razorpay_order_id,
                                razorpay_payment_id: response.razorpay_payment_id,
                                razorpay_signature: response.razorpay_signature,
                            }),
                        });

                        const verifyData = await verifyRes.json().catch(() => ({}));

                        if (!verifyRes.ok || !verifyData.verified) {
                            setOrderError(verifyData.error || "Payment verification failed. Please contact support.");
                            return;
                        }

                        // 4. Save order to DB after payment has been verified
                        try {
                            await saveOrder("razorpay", response.razorpay_payment_id);
                            setOrderPlaced(true);
                            clearCart();
                        } catch (err) {
                            console.error("Order save failed after successful payment:", err);
                            const recoveredOrder = await recoverRecentOrder("razorpay", response.razorpay_payment_id);
                            if (recoveredOrder) {
                                setOrderPlaced(true);
                                clearCart();
                                return;
                            }

                            const paymentId = response.razorpay_payment_id || "unknown";
                            setOrderError(
                                `Payment was successful, but the order could not be saved. ${err.message || "Please contact support."} Payment ID: ${paymentId}`
                            );
                        }
                    } catch (err) {
                        console.error("Verification request failed:", err);
                        setOrderError(err.message || "Payment verification failed. Please try again.");
                    } finally {
                        setPlacing(false);
                    }
                },
                modal: {
                    ondismiss: () => {
                        setPlacing(false);
                    },
                },
                prefill: {
                    name: user?.name || "",
                    email: user?.email || "",
                },
                theme: {
                    color: "#0C831F",
                },
            };

            const rzp = new window.Razorpay(options);
            rzp.on("payment.failed", (response) => {
                console.error("Payment failed:", response.error);
                setOrderError(`Payment failed: ${response.error.description}`);
                setPlacing(false);
            });
            rzp.open();
        } catch (err) {
            console.error("Razorpay error:", err);
            setOrderError(`Could not initiate payment. ${err.message}`);
            setPlacing(false);
        }
    };

    // Save phone number
    const savePhone = async () => {
        if (!phone || phone.length !== 10 || !/^\d{10}$/.test(phone)) {
            setPhoneError("Please enter a valid 10-digit mobile number.");
            return false;
        }
        try {
            const res = await fetch(apiUrl("/auth/phone"), {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: user?.email, phone }),
            });
            if (!res.ok) throw new Error("Failed to save phone");
            setPhoneSaved(true);
            setPhoneError("");
            return true;
        } catch {
            setPhoneError("Could not save phone number. Please try again.");
            return false;
        }
    };

    const validateCheckoutDetails = () => {
        setLocationError("");
        setPhoneError("");

        if (!address.trim()) {
            setLocationError("Please enter a delivery address.");
            setEditingAddress(true);
            return false;
        }

        if (deliveryLocation) {
            if (!isDeliveryAvailable) {
                setLocationError(`Sorry, this location is outside our ${MAX_DELIVERY_RADIUS_KM} km delivery radius. Please choose an address closer to our store.`);
                setEditingAddress(true);
                return false;
            }
        } else if (!isErodeAddress(address)) {
            setLocationError(`Sorry, we currently deliver only within ${MAX_DELIVERY_RADIUS_KM} km of our store in Erode. Please enter a nearby address.`);
            setEditingAddress(true);
            return false;
        }

        if (!phone || phone.length !== 10 || !/^\d{10}$/.test(phone)) {
            setPhoneError("Please enter a valid 10-digit mobile number.");
            return false;
        }

        return true;
    };

    // Handle pay click
    const handleProceedToPayment = async () => {
        if (!validateCheckoutDetails()) {
            return;
        }

        const phoneSaveOk = await savePhone();
        if (!phoneSaveOk) return;

        // Save address for next time
        try {
            const response = await fetch(apiUrl("/auth/address"), {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: user?.email, address: address.trim() }),
            });
            if (!response.ok) {
                const data = await parseJsonSafe(response);
                console.error("Failed to save address:", data.error || response.status);
            }
        } catch { /* non-blocking */ }

        setOrderError("");
        setCheckoutStep("payment");
    };

    const handlePay = async () => {
        if (!validateCheckoutDetails()) {
            return;
        }

        setOrderError("");
        setPlacing(true);

        if (paymentMethod === "razorpay") {
            if (!razorpayAvailable) {
                setPlacing(false);
                setPaymentMethod("cod");
                setOrderError("Online payment is temporarily unavailable. Please place the order with Cash on Delivery.");
                return;
            }
            await handleRazorpayPayment();
        } else {
            // Cash on Delivery
            try {
                await saveOrder("cod", null);
                setPlacing(false);
                setOrderPlaced(true);
                clearCart();
            } catch (err) {
                console.error("Order placement failed:", err);
                const recoveredOrder = await recoverRecentOrder("cod", null);
                setPlacing(false);

                if (recoveredOrder) {
                    setOrderPlaced(true);
                    clearCart();
                    return;
                }

                setOrderError(err.message || "Failed to place order. Please check your connection and try again.");
            }
        }
    };

    // Icons
    const ShieldIcon = () => (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
    );

    const LockIcon = () => (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" />
            <path d="M7 11V7a5 5 0 0110 0v4" />
        </svg>
    );

    // Success screen
    if (orderPlaced) {
        return (
            <div className="rz-success-overlay">
                <div className="rz-success-card">
                    <div className="rz-success-glow" />
                    <div className="rz-success-check">
                        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="20 6 9 17 4 12" />
                        </svg>
                    </div>
                    <h2 className="rz-success-title">
                        {paymentMethod === "cod" ? "Order Placed" : "Payment Successful"}
                    </h2>
                    <p className="rz-success-subtitle">
                        Your order has been confirmed and will be delivered soon.
                    </p>
                    <div className="rz-success-badge">
                        {paymentMethod === "razorpay" ? "Paid via Razorpay" : "Cash on Delivery"}
                    </div>
                    <button className="rz-success-btn" onClick={() => navigate("/")}>
                        Continue Shopping
                    </button>
                </div>
            </div>
        );
    }

    // Empty cart
    if (cartItems.length === 0) {
        return (
            <div className="rz-page">
                <div className="rz-header">
                    <div className="rz-logo" onClick={() => navigate("/")}>
                        <img
                            src="/stylised-nm-monogram-logo.png"
                            alt="Nellai Madha Store"
                            className="rz-logo-img"
                        />
                        <span className="rz-logo-text">Nellai Madha</span>
                    </div>
                    <div className="rz-header-spacer" />
                </div>
                <div className="rz-empty">
                    <div className="rz-empty-icon">Cart</div>
                    <p className="rz-empty-text">Your cart is empty. Add items before checkout.</p>
                    <button className="rz-empty-btn" onClick={() => navigate("/")}>
                        Browse Products
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="rz-page">
            {/* Header */}
            <div className="rz-header">
                <div className="rz-logo" onClick={() => navigate("/")}>
                    <img
                        src="/stylised-nm-monogram-logo.png"
                        alt="Nellai Madha Store"
                        className="rz-logo-img"
                    />
                    <span className="rz-logo-text">Nellai Madha</span>
                </div>
                <div className="rz-header-spacer" />
                <div className="rz-secure-badge">
                    <LockIcon />
                    <span>Secure Checkout</span>
                </div>
            </div>

            {/* Main layout */}
            <div className="rz-main">
                {/* Left Column */}
                <div className="rz-left">
                    {/* Delivery Address */}
                    <div className="rz-card">
                        <div className="rz-card-header">
                            <div className="rz-card-title-row">
                                <h3>Delivery Address</h3>
                            </div>
                            {address && !editingAddress && (
                                <button
                                    className="rz-link-btn"
                                    onClick={() => {
                                        setEditingAddress(true);
                                        setCheckoutStep("details");
                                    }}
                                >
                                    Change
                                </button>
                            )}
                        </div>

                        {editingAddress ? (
                            <div className="rz-address-form">
                                <textarea
                                    className="rz-textarea"
                                    placeholder="Enter your full delivery address..."
                                    value={address}
                                    onChange={(e) => {
                                        setAddress(e.target.value);
                                        setDeliveryLocation(null);
                                        setLocationError("");
                                    }}
                                    rows={3}
                                />
                                <div className="rz-address-actions">
                                    <button
                                        className="rz-detect-btn"
                                        onClick={fetchLocation}
                                        disabled={locationLoading}
                                    >
                                        {locationLoading && <span className="rz-mini-spinner" />}
                                        {locationLoading ? "Detecting..." : "Auto-detect"}
                                    </button>
                                    {address.trim() && (
                                        <button
                                            className="rz-save-btn"
                                            onClick={() => {
                                                setDeliveryLocation(null);
                                                setLocationError("");
                                                setEditingAddress(false);
                                            }}
                                        >
                                            Save Address
                                        </button>
                                    )}
                                </div>
                                {locationError && <div className="rz-error">{locationError}</div>}
                            </div>
                        ) : (
                            <p className="rz-address-text">{address}</p>
                        )}
                    </div>

                    {/* Mobile Number */}
                    <div className="rz-card">
                        <div className="rz-card-header">
                            <div className="rz-card-title-row">
                                <h3>Mobile Number</h3>
                            </div>
                            {phoneSaved && phone && (
                                <span className="rz-phone-saved-badge">✓ Saved</span>
                            )}
                        </div>
                        <div className="rz-phone-input-wrapper">
                            <span className="rz-phone-prefix">+91</span>
                            <input
                                className={`rz-phone-input ${phoneError ? "error" : ""}`}
                                type="tel"
                                maxLength={10}
                                placeholder="Enter 10-digit mobile number"
                                value={phone}
                                onChange={(e) => {
                                    const val = e.target.value.replace(/\D/g, "");
                                    setPhone(val);
                                    setPhoneError("");
                                    setPhoneSaved(false);
                                }}
                            />
                        </div>
                        {phoneError && <div className="rz-error" style={{ marginTop: "10px" }}>{phoneError}</div>}
                    </div>

                    {/* Payment Method Selection */}
                    <div className="rz-card">
                        <div className="rz-card-header">
                            <div className="rz-card-title-row">
                                <h3>Payment Method</h3>
                            </div>
                        </div>
                        {checkoutStep === "details" && (
                            <p className="rz-address-text" style={{ marginBottom: "14px" }}>
                                Review your address and mobile number, then tap <strong>Proceed to Payment</strong>.
                            </p>
                        )}
                        <div className="rz-methods">
                            {razorpayAvailable && (
                                <div
                                    className={`rz-method-option ${paymentMethod === "razorpay" ? "selected" : ""}`}
                                    onClick={() => setPaymentMethod("razorpay")}
                                >
                                    <div className="rz-method-radio">
                                        <div className="rz-radio-outer">
                                            <div className={`rz-radio-inner ${paymentMethod === "razorpay" ? "active" : ""}`} />
                                        </div>
                                    </div>
                                    <div className="rz-method-body">
                                        <div className="rz-method-title">Razorpay</div>
                                        <div className="rz-method-subtitle">Pay online with cards, UPI, netbanking and wallets</div>
                                        <div className="rz-method-badges">
                                            <span className="rz-badge visa">VISA</span>
                                            <span className="rz-badge mc">MC</span>
                                            <span className="rz-badge rupay">RuPay</span>
                                        </div>
                                    </div>
                                    <div className="rz-method-shield">
                                        <ShieldIcon />
                                    </div>
                                </div>
                            )}

                            <div
                                className={`rz-method-option ${paymentMethod === "cod" ? "selected" : ""}`}
                                onClick={() => setPaymentMethod("cod")}
                            >
                                <div className="rz-method-radio">
                                    <div className="rz-radio-outer">
                                        <div className={`rz-radio-inner ${paymentMethod === "cod" ? "active" : ""}`} />
                                    </div>
                                </div>
                                <div className="rz-method-body">
                                    <div className="rz-method-title">Cash on Delivery</div>
                                    <div className="rz-method-subtitle">Pay INR {grandTotal} when your order arrives</div>
                                </div>
                                <div className="rz-method-cod-icon">COD</div>
                            </div>
                        </div>

                        {!razorpayAvailable && (
                            <div className="rz-powered-by" style={{ color: "#8a6d3b", background: "#fff8e1", borderColor: "#f3d989" }}>
                                <ShieldIcon />
                                <span>Online payment is unavailable right now. You can still place the order with <strong>Cash on Delivery</strong>.</span>
                            </div>
                        )}

                        {paymentMethod === "razorpay" && (
                            <div className="rz-powered-by">
                                <ShieldIcon />
                                <span>Secured by <strong>Razorpay</strong> - PCI DSS Compliant</span>
                            </div>
                        )}
                    </div>
                </div>
                {/* Right column */}
                <div className="rz-right">
                    <div className="rz-card rz-summary-card">
                        <div className="rz-card-header">
                            <div className="rz-card-title-row">
                                <h3>Order Summary</h3>
                            </div>
                            <span className="rz-items-count">{cartItems.length} item{cartItems.length !== 1 ? "s" : ""}</span>
                        </div>

                        <ul className="rz-cart-list">
                            {cartItems.map((item) => (
                                <li key={getCartItemId(item) ?? item.product_name} className="rz-cart-item">
                                    <span className="rz-cart-qty">{item.quantity}x</span>
                                    {item.image_url && (
                                        <img
                                            className="rz-cart-img"
                                            src={item.image_url}
                                            alt={item.product_name}
                                        />
                                    )}
                                    <div className="rz-cart-info">
                                        <div className="rz-cart-name">{item.product_name}</div>
                                        <div className="rz-cart-unit">{formatProductMeasure(item)}</div>
                                    </div>
                                    <span className="rz-cart-price">INR {item.price * item.quantity}</span>
                                </li>
                            ))}
                        </ul>

                        {/* Bill Breakdown */}
                        <div className="rz-bill">
                            <div className="rz-bill-row">
                                <span>Item total</span>
                                <span>INR {itemTotal}</span>
                            </div>
                            <div className="rz-bill-row">
                                <span>Delivery charge</span>
                                <span>INR {deliveryCharge}</span>
                            </div>
                            <div className="rz-bill-row">
                                <span>Handling charge</span>
                                <span>INR {handlingCharge}</span>
                            </div>
                            <div className="rz-bill-row rz-bill-total">
                                <span>Total</span>
                                <span>INR {grandTotal}</span>
                            </div>
                        </div>

                        {/* Pay Button */}
                        <div className="rz-pay-area">
                            <button
                                className={`rz-pay-btn ${placing ? "processing" : ""}`}
                                onClick={checkoutStep === "details" ? handleProceedToPayment : handlePay}
                                disabled={placing || !address.trim()}
                            >
                                {placing ? (
                                    <span className="rz-pay-spinner">
                                        <span className="rz-spinner-ring" />
                                        Processing...
                                    </span>
                                ) : checkoutStep === "details" ? (
                                    "Proceed to Payment"
                                ) : paymentMethod === "cod" ? (
                                    `Place Order - INR ${grandTotal}`
                                ) : (
                                    `Pay with Razorpay - INR ${grandTotal}`
                                )}
                            </button>
                            {orderError && (
                                <div className="rz-order-error">{orderError}</div>
                            )}
                        </div>

                        <div className="rz-trust-strip">
                            <span>SSL Encrypted</span>
                            <span>100% Secure</span>
                            <span>Easy Refunds</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Payment;



