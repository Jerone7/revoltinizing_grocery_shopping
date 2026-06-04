/* eslint-disable react-refresh/only-export-components */
import { createContext, useState, useContext, useEffect, useMemo } from "react";
import {
    SHOP_LAT,
    SHOP_LNG,
    getDistanceKm,
    calculateDeliveryCharge,
    getEstimatedDeliveryTime,
    isWithinDeliveryArea,
} from "../utils/deliveryUtils";

const CartContext = createContext();

const getProductId = (item) => item?.product_id ?? item?.id ?? null;

const normalizeCartItem = (item) => {
    const productId = getProductId(item);
    const quantity = Math.max(1, Number(item?.quantity) || 1);
    const price = Number(item?.price) || 0;

    if (productId == null) {
        return null;
    }

    return {
        ...item,
        product_id: productId,
        quantity,
        price,
    };
};

export const CartProvider = ({ children }) => {
    const [cartItems, setCartItems] = useState(() => {
        const saved = localStorage.getItem("cart");
        if (!saved) {
            return [];
        }

        try {
            const parsed = JSON.parse(saved);
            return Array.isArray(parsed)
                ? parsed.map(normalizeCartItem).filter(Boolean)
                : [];
        } catch {
            return [];
        }
    });

    useEffect(() => {
        localStorage.setItem("cart", JSON.stringify(cartItems));
    }, [cartItems]);

    // --- Delivery location state ---
    const [deliveryLocation, setDeliveryLocation] = useState(() => {
        const saved = localStorage.getItem("deliveryLocation");
        return saved ? JSON.parse(saved) : null; // { lat, lng, address }
    });

    useEffect(() => {
        if (deliveryLocation) {
            localStorage.setItem("deliveryLocation", JSON.stringify(deliveryLocation));
        } else {
            localStorage.removeItem("deliveryLocation");
        }
    }, [deliveryLocation]);

    // Compute distance, charge, ETA and availability from delivery location
    const { deliveryDistanceKm, deliveryCharge, deliveryTimeMin, isDeliveryAvailable } = useMemo(() => {
        if (!deliveryLocation) {
            return { deliveryDistanceKm: 0, deliveryCharge: 0, deliveryTimeMin: 0, isDeliveryAvailable: true };
        }
        const dist = getDistanceKm(
            SHOP_LAT,
            SHOP_LNG,
            deliveryLocation.lat,
            deliveryLocation.lng
        );
        const available = isWithinDeliveryArea(dist);
        return {
            deliveryDistanceKm: Math.round(dist * 10) / 10,
            deliveryCharge: available ? calculateDeliveryCharge(dist) : 0,
            deliveryTimeMin: available ? getEstimatedDeliveryTime(dist) : 0,
            isDeliveryAvailable: available,
        };
    }, [deliveryLocation]);

    const addToCart = (product) => {
        const normalizedProduct = normalizeCartItem(product);

        if (!normalizedProduct) {
            return;
        }

        setCartItems((prev) => {
            const availableStock = Number(normalizedProduct.stock ?? normalizedProduct.stock_quantity);
            const hasFiniteStock = Number.isFinite(availableStock);
            const productId = normalizedProduct.product_id;
            const existing = prev.find((item) => item.product_id === productId);

            if (hasFiniteStock && availableStock <= 0) {
                return prev;
            }

            if (existing) {
                if (hasFiniteStock && (existing.quantity || 1) >= availableStock) {
                    return prev;
                }

                return prev.map((item) =>
                    item.product_id === productId
                        ? { ...item, quantity: (item.quantity || 1) + 1 }
                        : item
                );
            }
            return [...prev, { ...normalizedProduct, quantity: 1 }];
        });
    };

    const decrementFromCart = (productId) => {
        setCartItems((prev) => {
            const existing = prev.find((item) => item.product_id === productId);
            if (existing && existing.quantity > 1) {
                return prev.map((item) =>
                    item.product_id === productId
                        ? { ...item, quantity: item.quantity - 1 }
                        : item
                );
            }
            return prev.filter((item) => item.product_id !== productId);
        });
    };

    const removeFromCart = (productId) => {
        setCartItems((prev) => prev.filter((item) => item.product_id !== productId));
    };

    const getItemQuantity = (productId) => {
        const item = cartItems.find((item) => item.product_id === productId);
        return item ? item.quantity : 0;
    };

    const clearCart = () => {
        setCartItems([]);
    };

    const [isCartOpen, setIsCartOpen] = useState(false);

    const openCart = () => setIsCartOpen(true);
    const closeCart = () => setIsCartOpen(false);
    const toggleCart = () => setIsCartOpen((prev) => !prev);

    return (
        <CartContext.Provider value={{
            cartItems,
            addToCart,
            decrementFromCart,
            removeFromCart,
            getItemQuantity,
            clearCart,
            isCartOpen,
            openCart,
            closeCart,
            toggleCart,
            deliveryLocation,
            setDeliveryLocation,
            deliveryDistanceKm,
            deliveryCharge,
            deliveryTimeMin,
            isDeliveryAvailable,
        }}>
            {children}
        </CartContext.Provider>
    );
};

export const useCart = () => useContext(CartContext);
