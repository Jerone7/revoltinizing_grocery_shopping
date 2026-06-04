export const STORE_ADDRESS = "377/75, Ambigai Nagar, Surampattivalasu, Erode - 638009";

// Store location used as the delivery-radius center point.
export const SHOP_LAT = 11.3649089;
export const SHOP_LNG = 77.7480554;
export const RATE_PER_KM = 2; // Rs. 2 per km
export const MAX_DELIVERY_RADIUS_KM = 30; // Orders allowed within 30 km of the store

/**
 * Returns true if the given distance is within the store delivery radius.
 */
export function isWithinDeliveryArea(distanceKm) {
    return distanceKm <= MAX_DELIVERY_RADIUS_KM;
}

/**
 * Calculate distance between two lat/lng points using the Haversine formula.
 * Returns distance in kilometres.
 */
export function getDistanceKm(lat1, lng1, lat2, lng2) {
    const earthRadiusKm = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return earthRadiusKm * c;
}

function toRad(deg) {
    return (deg * Math.PI) / 180;
}

/**
 * Delivery charge = Rs. 2 x distance rounded up to the next km.
 * Minimum charge is Rs. 2 for distances below 1 km.
 */
export function calculateDeliveryCharge(distanceKm) {
    if (distanceKm <= 0) return RATE_PER_KM;
    return Math.ceil(distanceKm) * RATE_PER_KM;
}

/**
 * Rough delivery time estimate based on distance.
 * About 3 minutes per km, minimum 5 minutes.
 */
export function getEstimatedDeliveryTime(distanceKm) {
    if (distanceKm <= 0) return 5;
    const mins = Math.ceil(distanceKm * 3);
    return Math.max(mins, 5);
}

/**
 * Fallback text check for manually entered addresses when coordinates are unavailable.
 */
export function isErodeAddress(addressText) {
    return /erode/i.test(addressText) || /638\d{3}/.test(addressText);
}
