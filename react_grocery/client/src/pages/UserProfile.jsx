import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { API_BASE_URL } from "../services/api";
import OrderInvoiceModal from "../components/OrderInvoiceModal";
import "./UserProfile.css";

const CANCEL_WINDOW_MS = 5 * 60 * 1000;
const ORDER_NOTIFICATION_POLL_MS = 15000;
const ORDER_NOTIFICATION_TTL_MS = 8000;
const ORDER_NOTIFICATION_DEDUPE_WINDOW_MS = 60 * 1000;

const normalizeOrderStatus = (status) => {
    const s = String(status || "pending").trim().toLowerCase();
    if (s === "cancelled_by_customer" || s === "cancel_requested") return s;
    return s;
};

const isDeliveredOrderStatus = (status) => {
    const normalizedStatus = normalizeOrderStatus(status);
    return normalizedStatus === "delivered" || normalizedStatus === "completed";
};

const getSeenOrdersStorageKey = (email) => `nmstore:seen-orders:${email}`;
const getOrderNotificationEventKey = (notification) =>
    `${String(notification.orderId || "latest")}:${notification.eventKey || notification.title || notification.message}`;

const loadSeenOrders = (email) => {
    if (typeof window === "undefined" || !email) {
        return new Map();
    }

    try {
        const rawValue = sessionStorage.getItem(getSeenOrdersStorageKey(email));
        const parsed = rawValue ? JSON.parse(rawValue) : [];

        if (!Array.isArray(parsed)) {
            return new Map();
        }

        return new Map(parsed);
    } catch {
        return new Map();
    }
};

const saveSeenOrders = (email, ordersMap) => {
    if (typeof window === "undefined" || !email) {
        return;
    }

    try {
        sessionStorage.setItem(
            getSeenOrdersStorageKey(email),
            JSON.stringify(Array.from(ordersMap.entries()))
        );
    } catch {
        // Ignore storage failures and continue.
    }
};

const getOrderNotificationContent = (order, type) => {
    const normalizedStatus = normalizeOrderStatus(order.status);

    if (type === "placed") {
        return {
            title: "Order booked successfully",
            message: `Order #${order.id} has been placed successfully.`,
        };
    }

    const statusMessages = {
        pending: {
            title: "Order confirmed",
            message: `Order #${order.id} is confirmed and being prepared.`,
        },
        shipped: {
            title: "Order is on the way",
            message: `Order #${order.id} is out for delivery.`,
        },
        completed: {
            title: "Order delivered",
            message: `Order #${order.id} has been delivered successfully.`,
        },
        delivered: {
            title: "Order delivered",
            message: `Order #${order.id} has been delivered successfully.`,
        },
        cancelled: {
            title: "Order update",
            message: `Order #${order.id} has been cancelled.`,
        },
        cancelled_by_customer: {
            title: "Order update",
            message: `Order #${order.id} has been cancelled.`,
        },
        cancel_requested: {
            title: "Cancellation Requested",
            message: `Cancellation for Order #${order.id} has been requested. Admin will process it soon.`,
        },
    };

    return statusMessages[normalizedStatus] || {
        title: "Order updated",
        message: `Order #${order.id} status changed to ${normalizedStatus}.`,
    };
};

const UserProfile = () => {
    const { user, logout, isAuthenticated, loading } = useAuth();
    const navigate = useNavigate();
    const [orders, setOrders] = useState([]);
    const [ordersLoading, setOrdersLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("orders");
    const [userPhone, setUserPhone] = useState(null);
    const [userAddress, setUserAddress] = useState(null);
    const [cancellingOrderId, setCancellingOrderId] = useState(null);
    const [cancelMessage, setCancelMessage] = useState("");
    const [cancelMessageType, setCancelMessageType] = useState("success");
    const [currentTimeMs, setCurrentTimeMs] = useState(Date.now());
    const [orderNotifications, setOrderNotifications] = useState([]);
    const [viewingOrder, setViewingOrder] = useState(null);
    const knownOrdersRef = useRef(new Map());
    const hasLoadedOrdersRef = useRef(false);
    const notificationTimeoutsRef = useRef(new Map());
    const recentNotificationKeysRef = useRef(new Map());
    const apiUrl = (route) => `${API_BASE_URL}${route}`;

    useEffect(() => {
        if (!loading && !isAuthenticated) {
            navigate("/login");
        }
    }, [loading, isAuthenticated, navigate]);

    useEffect(() => {
        if (user?.email) {
            fetchOrders(user.email, { notifyChanges: false, showLoader: true });
            fetch(`${apiUrl("/auth/phone")}?email=${encodeURIComponent(user.email)}`)
                .then(res => res.json())
                .then(data => {
                    setUserPhone(data.phone || null);
                    setUserAddress(data.address || null);
                })
                .catch(() => {});

            const intervalId = window.setInterval(() => {
                fetchOrders(user.email, { notifyChanges: true, showLoader: false });
            }, ORDER_NOTIFICATION_POLL_MS);

            return () => window.clearInterval(intervalId);
        }

        return undefined;
    }, [user]);

    useEffect(() => {
        const timer = window.setInterval(() => {
            setCurrentTimeMs(Date.now());
        }, 1000);

        return () => window.clearInterval(timer);
    }, []);

    useEffect(() => {
        return () => {
            notificationTimeoutsRef.current.forEach((timeoutId) => window.clearTimeout(timeoutId));
            notificationTimeoutsRef.current.clear();
            recentNotificationKeysRef.current.clear();
        };
    }, []);

    useEffect(() => {
        const handlePushMessage = (event) => {
            const payload = event.detail;
            const orderId = payload?.data?.orderId || payload?.data?.order_id;
            const status = normalizeOrderStatus(payload?.data?.status);
            const eventKey =
                payload?.data?.type === "order_booked"
                    ? "placed"
                    : `status:${status || "updated"}`;

            if (orderId) {
                const currentKnownOrders = new Map(knownOrdersRef.current);
                currentKnownOrders.set(String(orderId), {
                    status: status || "pending",
                });
                knownOrdersRef.current = currentKnownOrders;
            }

            pushOrderNotifications([
                {
                    orderId: orderId || "latest",
                    eventKey,
                    title:
                        payload?.notification?.title ||
                        payload?.data?.title ||
                        "Order update",
                    message:
                        payload?.notification?.body ||
                        payload?.data?.body ||
                        payload?.data?.message ||
                        "Your order has a new update.",
                },
            ]);
        };

        window.addEventListener("nmstore:push-message", handlePushMessage);

        return () => {
            window.removeEventListener("nmstore:push-message", handlePushMessage);
        };
    }, []);

    const dismissOrderNotification = (notificationId) => {
        const timeoutId = notificationTimeoutsRef.current.get(notificationId);

        if (timeoutId) {
            window.clearTimeout(timeoutId);
            notificationTimeoutsRef.current.delete(notificationId);
        }

        setOrderNotifications((currentNotifications) =>
            currentNotifications.filter((notification) => notification.id !== notificationId)
        );
    };

    const pushOrderNotifications = (nextNotifications) => {
        nextNotifications.forEach((notification) => {
            const now = Date.now();
            const eventKey = getOrderNotificationEventKey(notification);
            const lastShownAt = recentNotificationKeysRef.current.get(eventKey);

            recentNotificationKeysRef.current.forEach((shownAt, key) => {
                if (now - shownAt > ORDER_NOTIFICATION_DEDUPE_WINDOW_MS) {
                    recentNotificationKeysRef.current.delete(key);
                }
            });

            if (lastShownAt && now - lastShownAt < ORDER_NOTIFICATION_DEDUPE_WINDOW_MS) {
                return;
            }

            recentNotificationKeysRef.current.set(eventKey, now);
            const notificationId = `profile-order-${notification.orderId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

            setOrderNotifications((currentNotifications) => [
                {
                    id: notificationId,
                    ...notification,
                },
                ...currentNotifications,
            ].slice(0, 4));

            const timeoutId = window.setTimeout(() => {
                dismissOrderNotification(notificationId);
            }, ORDER_NOTIFICATION_TTL_MS);

            notificationTimeoutsRef.current.set(notificationId, timeoutId);
        });
    };

    const fetchOrders = async (email, { notifyChanges = false, showLoader = true } = {}) => {
        try {
            if (showLoader) {
                setOrdersLoading(true);
            }

            const res = await fetch(`${apiUrl("/orders")}?email=${encodeURIComponent(email)}`);
            if (!res.ok) throw new Error("API failed");
            const data = await res.json();
            const nextOrders = Array.isArray(data) ? data : [];
            const nextKnownOrders = new Map();

            nextOrders.forEach((order) => {
                nextKnownOrders.set(String(order.id), {
                    status: normalizeOrderStatus(order.status),
                });
            });

            const previousKnownOrders = hasLoadedOrdersRef.current
                ? knownOrdersRef.current
                : loadSeenOrders(email);

            if (notifyChanges || previousKnownOrders.size > 0) {
                const nextNotifications = [];

                nextOrders.forEach((order) => {
                    const orderKey = String(order.id);
                    const previousOrder = previousKnownOrders.get(orderKey);
                    const currentStatus = normalizeOrderStatus(order.status);

                    if (!previousOrder) {
                        nextNotifications.push({
                            orderId: order.id,
                            eventKey: "placed",
                            ...getOrderNotificationContent(order, "placed"),
                        });
                        return;
                    }

                    if (previousOrder.status !== currentStatus) {
                        nextNotifications.push({
                            orderId: order.id,
                            eventKey: `status:${currentStatus}`,
                            ...getOrderNotificationContent(order, "status"),
                        });
                    }
                });

                if (nextNotifications.length > 0) {
                    pushOrderNotifications(nextNotifications);
                }
            }

            knownOrdersRef.current = nextKnownOrders;
            hasLoadedOrdersRef.current = true;
            saveSeenOrders(email, nextKnownOrders);
            setOrders(nextOrders);
        } catch (err) {
            console.warn("Failed to fetch orders from API, trying local storage:", err);
            try {
                const localOrders = JSON.parse(localStorage.getItem("grocery_orders") || "[]");
                const fallbackOrders = localOrders.filter(o => o.user_email === email);
                knownOrdersRef.current = new Map(
                    fallbackOrders.map((order) => [
                        String(order.id),
                        { status: normalizeOrderStatus(order.status) },
                    ])
                );
                hasLoadedOrdersRef.current = true;
                saveSeenOrders(email, knownOrdersRef.current);
                setOrders(fallbackOrders);
            } catch (storageErr) {
                console.error("Local storage error:", storageErr);
            }
        } finally {
            if (showLoader) {
                setOrdersLoading(false);
            }
        }
    };

    const handleLogout = async () => {
        await logout();
        navigate("/");
    };

    const getInitials = (email) => {
        if (!email) return "U";
        return email.charAt(0).toUpperCase();
    };

    const formatDate = (dateStr) => {
        const d = new Date(dateStr);
        return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
    };

    const formatTime = (dateStr) => {
        const d = new Date(dateStr);
        return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
    };

    const getCancelRemainingMs = (order) => {
        const deadlineMs = order.cancel_deadline_at
            ? new Date(order.cancel_deadline_at).getTime()
            : order.created_at
                ? new Date(order.created_at).getTime() + CANCEL_WINDOW_MS
                : Number.NaN;

        if (Number.isNaN(deadlineMs)) {
            return 0;
        }

        return Math.max(0, deadlineMs - currentTimeMs);
    };

    const canCancelOrder = (order) => {
        if (typeof order.can_cancel === "boolean") {
            return order.can_cancel && order.status === "pending" && getCancelRemainingMs(order) > 0;
        }

        return order.status === "pending" && getCancelRemainingMs(order) > 0;
    };

    const getCancelWindowText = (order) => {
        if (order.status === "cancelled" || order.status === "cancelled_by_customer") {
            return "This order has been cancelled.";
        }

        if (order.status === "cancel_requested") {
            return "Cancellation requested. Admin will process it soon.";
        }

        const remainingMs = getCancelRemainingMs(order);

        if (order.status !== "pending") {
            return "Unable to cancel your product.";
        }

        if (remainingMs <= 0) {
            return "Unable to cancel your product after 5 minutes.";
        }

        const totalSeconds = Math.ceil(remainingMs / 1000);
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;

        if (minutes > 0) {
            return `You can cancel this order for ${minutes}m ${String(seconds).padStart(2, "0")}s.`;
        }

        return `You can cancel this order for ${seconds}s.`;
    };

    const handleCancelOrder = async (orderId) => {
        if (!user?.email) {
            return;
        }

        setCancellingOrderId(orderId);
        setCancelMessage("");

        try {
            const response = await fetch(apiUrl(`/orders/${orderId}/cancel`), {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: user.email }),
            });

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(data.error || "Failed to cancel order");
            }

            setOrders((prevOrders) =>
                prevOrders.map((order) =>
                    order.id === orderId
                        ? { ...order, status: data.status || (order.payment_method === "razorpay" ? "cancel_requested" : "cancelled"), can_cancel: false }
                        : order
                )
            );
            setCancelMessageType("success");
            setCancelMessage(data.message || `Order #${orderId} cancelled successfully.`);
        } catch (error) {
            setCancelMessageType("error");
            setCancelMessage(error.message || "Unable to cancel your product.");
        } finally {
            setCancellingOrderId(null);
        }
    };

    if (loading) {
        return (
            <div className="profile-loading">
                <div className="profile-spinner" />
                <p>Loading your profile...</p>
            </div>
        );
    }

    if (!user) return null;

    return (
        <div className="profile-page">
            {orderNotifications.length > 0 && (
                <div className="profile-toast-stack">
                    {orderNotifications.map((notification) => (
                        <div key={notification.id} className="profile-toast-card">
                            <div className="profile-toast-card__header">
                                <div className="profile-toast-card__title">{notification.title}</div>
                                <button
                                    type="button"
                                    className="profile-toast-card__close"
                                    onClick={() => dismissOrderNotification(notification.id)}
                                    aria-label={`Dismiss notification for order ${notification.orderId}`}
                                >
                                    ×
                                </button>
                            </div>
                            <div className="profile-toast-card__message">{notification.message}</div>
                        </div>
                    ))}
                </div>
            )}

            {/* Hero / Profile Card */}
            <div className="profile-hero">
                <div className="profile-hero-bg" />
                <div className="profile-hero-content">
                    <div className="profile-avatar">
                        {getInitials(user.email)}
                    </div>
                    <div className="profile-user-info">
                        <h1 className="profile-name">{user.email.split("@")[0]}</h1>
                        <div className="profile-email">
                            <span className="profile-email-icon">✉️</span>
                            {user.email}
                        </div>
                        <div className="profile-badge">
                            <span className="profile-badge-dot" /> Verified Account
                        </div>
                    </div>
                    <button className="profile-logout-btn" onClick={handleLogout}>
                        <span>⎋</span> Sign Out
                    </button>
                </div>

                {/* Stats row */}
                <div className="profile-stats">
                    <div className="profile-stat">
                        <div className="profile-stat-value">{orders.length}</div>
                        <div className="profile-stat-label">Total Orders</div>
                    </div>
                    <div className="profile-stat-divider" />
                    <div className="profile-stat">
                        <div className="profile-stat-value">
                            ₹{orders.reduce((s, o) => s + parseFloat(o.grand_total || 0), 0).toFixed(0)}
                        </div>
                        <div className="profile-stat-label">Total Spent</div>
                    </div>
                    <div className="profile-stat-divider" />
                    <div className="profile-stat">
                        <div className="profile-stat-value">
                            {orders.filter((order) => isDeliveredOrderStatus(order.status)).length}
                        </div>
                        <div className="profile-stat-label">Delivered</div>
                    </div>
                </div>
            </div>

            {/* Tab bar */}
            <div className="profile-tabs">
                <button
                    className={`profile-tab ${activeTab === "orders" ? "active" : ""}`}
                    onClick={() => setActiveTab("orders")}
                >
                    🛍️ Order History
                </button>
                <button
                    className={`profile-tab ${activeTab === "account" ? "active" : ""}`}
                    onClick={() => setActiveTab("account")}
                >
                    👤 Account Details
                </button>
            </div>

            <div className="profile-body">
                {/* ── Orders Tab ── */}
                {activeTab === "orders" && (
                    <div className="profile-orders-section">
                        {ordersLoading ? (
                            <div className="orders-loading">
                                <div className="profile-spinner" />
                                <p>Fetching your orders...</p>
                            </div>
                        ) : orders.length === 0 ? (
                            <div className="orders-empty">
                                <div className="orders-empty-icon">🛒</div>
                                <h3>No orders yet</h3>
                                <p>Start shopping to see your purchase history here.</p>
                                <button className="orders-shop-btn" onClick={() => navigate("/")}>
                                    Shop Now
                                </button>
                            </div>
                        ) : (
                            <div className="orders-list">
                                {cancelMessage && (
                                    <div className={`order-alert order-alert--${cancelMessageType}`}>
                                        {cancelMessage}
                                    </div>
                                )}
                                {orders.map((order) => (
                                    <div key={order.id} className="order-card">
                                        {/* Order header */}
                                        <div className="order-card-header">
                                            <div className="order-meta">
                                                <span className="order-id">Order #{order.id}</span>
                                                <span className="order-date">
                                                    {formatDate(order.created_at)} · {formatTime(order.created_at)}
                                                </span>
                                            </div>
                                            <div className="order-card-actions">
                                                {order.payment_method && (
                                                    <span style={{
                                                        background: order.payment_method === "cod" ? "#fff3cd" : "#d1f0da",
                                                        color: order.payment_method === "cod" ? "#856404" : "#0a5c1f",
                                                        fontSize: "0.72rem",
                                                        fontWeight: 700,
                                                        padding: "2px 10px",
                                                        borderRadius: "12px",
                                                        textTransform: "uppercase",
                                                        letterSpacing: "0.04em"
                                                    }}>
                                                        {order.payment_method === "cod" ? "💵 COD" : order.payment_method === "upi" ? "📲 UPI" : order.payment_method === "cards" ? "💳 Card" : order.payment_method === "netbanking" ? "🏦 Netbanking" : order.payment_method}
                                                    </span>
                                                )}
                                                {order.payment_details && (
                                                    <span style={{ fontSize: "0.7rem", color: "#666", fontWeight: 500 }}>
                                                        ({order.payment_details})
                                                    </span>
                                                )}
                                                <div className={`order-status order-status--${normalizeOrderStatus(order.status)}`}>
                                                    {isDeliveredOrderStatus(order.status) ? "✅" : "🕐"} {order.status}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="order-cancel-row">
                                            <span className={`order-cancel-note ${canCancelOrder(order) ? "is-open" : "is-closed"}`}>
                                                {getCancelWindowText(order)}
                                            </span>
                                            {canCancelOrder(order) && (
                                                <button
                                                    className="order-cancel-btn"
                                                    onClick={() => handleCancelOrder(order.id)}
                                                    disabled={cancellingOrderId === order.id}
                                                >
                                                    {cancellingOrderId === order.id ? "Cancelling..." : "Cancel Order"}
                                                </button>
                                            )}
                                        </div>

                                        {/* Item thumbnails */}
                                        <div className="order-items-row">
                                            {(order.items || []).slice(0, 4).map((item) => (
                                                <div key={item.id} className="order-item-thumb">
                                                    <img src={item.image_url} alt={item.product_name} />
                                                    <span className="order-item-qty">×{item.quantity}</span>
                                                </div>
                                            ))}
                                            {(order.items || []).length > 4 && (
                                                <div className="order-item-more">
                                                    +{order.items.length - 4}
                                                </div>
                                            )}
                                        </div>

                                        {/* Item names */}
                                        <div className="order-item-names">
                                            {(order.items || []).map((item, i) => (
                                                <span key={item.id}>
                                                    {item.product_name}{i < order.items.length - 1 ? ", " : ""}
                                                </span>
                                            ))}
                                        </div>

                                        {/* Bill summary */}
                                        <div className="order-card-footer">
                                            {order.delivery_address && (
                                                <div className="order-bill-row" style={{ marginBottom: "6px" }}>
                                                    <span style={{ color: "#666", fontSize: "0.8rem" }}>📍 {order.delivery_address}</span>
                                                </div>
                                            )}
                                            <div className="order-bill-row">
                                                <span>Items</span>
                                                <span>₹{order.item_total}</span>
                                            </div>
                                            <div className="order-bill-row">
                                                <span>Delivery + Handling</span>
                                                <span>₹{(parseFloat(order.delivery_charge) + parseFloat(order.handling_charge)).toFixed(0)}</span>
                                            </div>
                                            <div className="order-bill-row order-bill-total">
                                                <span>Total Paid</span>
                                                <span>₹{order.grand_total}</span>
                                            </div>
                                            <button
                                                className="order-invoice-btn"
                                                onClick={() => setViewingOrder(order)}
                                            >
                                                🧾 View Invoice
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* ── Account Tab ── */}
                {activeTab === "account" && (
                    <div className="profile-account-section">
                        <div className="account-card">
                            <h3 className="account-card-title">Personal Info</h3>
                            <div className="account-field">
                                <label>Email Address</label>
                                <div className="account-field-value">
                                    <span className="account-field-icon">✉️</span>
                                    {user.email}
                                </div>
                            </div>
                            <div className="account-field">
                                <label>Phone Number</label>
                                <div className="account-field-value">
                                    <span className="account-field-icon">📱</span>
                                    {userPhone ? `+91 ${userPhone}` : "Not provided"}
                                </div>
                            </div>
                            <div className="account-field">
                                <label>Member Since</label>
                                <div className="account-field-value">
                                    <span className="account-field-icon">📅</span>
                                    {user.created_at ? formatDate(user.created_at) : "N/A"}
                                </div>
                            </div>
                            <div className="account-field">
                                <label>Delivery Address</label>
                                <div className="account-field-value">
                                    <span className="account-field-icon">📍</span>
                                    {userAddress || "Not provided"}
                                </div>
                            </div>
                            <div className="account-field">
                                <label>Account ID</label>
                                <div className="account-field-value account-field-value--mono">
                                    <span className="account-field-icon">🆔</span>
                                    {user.id?.slice(0, 16)}...
                                </div>
                            </div>
                        </div>

                        <div className="account-card account-card--danger">
                            <h3 className="account-card-title">Account Actions</h3>
                            <button className="account-signout-btn" onClick={handleLogout}>
                                Sign Out from NM Store
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Invoice Modal */}
            {viewingOrder && (
                <OrderInvoiceModal
                    order={viewingOrder}
                    onClose={() => setViewingOrder(null)}
                />
            )}
        </div>
    );
};

export default UserProfile;
