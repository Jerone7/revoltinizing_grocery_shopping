import { deleteToken, getMessaging, getToken, isSupported, onMessage } from "firebase/messaging";
import { API_BASE_URL } from "./api";
import { app } from "./firebaseClient";

const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY || "";

const firebaseMessagingConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "",
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "",
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "",
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "",
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "",
    appId: import.meta.env.VITE_FIREBASE_APP_ID || "",
    measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "",
};

const apiUrl = (route) => `${API_BASE_URL}${route}`;
const PUSH_PERMISSION_COOLDOWN_MS = 24 * 60 * 60 * 1000;
const pushSyncInFlight = new Map();

const noop = () => {};

const getNotificationBody = (payload) =>
    payload?.notification?.body ||
    payload?.data?.body ||
    payload?.data?.message ||
    "You have a new update from NM Store.";

const getNotificationTitle = (payload) =>
    payload?.notification?.title ||
    payload?.data?.title ||
    "NM Store";

const getNotificationLink = (payload) =>
    payload?.fcmOptions?.link ||
    payload?.data?.link ||
    payload?.data?.url ||
    "/profile";

export const isPushNotificationsConfigured =
    Boolean(app) &&
    Boolean(vapidKey) &&
    Boolean(firebaseMessagingConfig.messagingSenderId) &&
    Boolean(firebaseMessagingConfig.appId);

export const getBrowserNotificationPermission = () => {
    if (typeof Notification === "undefined") {
        return "unsupported";
    }

    return Notification.permission;
};

const ensurePushNotificationsSupported = async () => {
    if (typeof window === "undefined") {
        throw new Error("Push notifications are only available in the browser.");
    }

    if (!("Notification" in window) || !("serviceWorker" in navigator)) {
        throw new Error("This browser does not support web push notifications.");
    }

    if (!app) {
        throw new Error("Firebase is not configured for this app.");
    }

    if (!vapidKey) {
        throw new Error("Push notifications need VITE_FIREBASE_VAPID_KEY in client/.env.");
    }

    const supported = await isSupported().catch(() => false);
    if (!supported) {
        throw new Error("Firebase Messaging is not supported in this browser.");
    }
};

const buildServiceWorkerUrl = () => {
    const workerUrl = new URL("/firebase-messaging-sw.js", window.location.origin);

    Object.entries(firebaseMessagingConfig).forEach(([key, value]) => {
        if (value) {
            workerUrl.searchParams.set(key, value);
        }
    });

    return workerUrl.toString();
};

const waitForServiceWorkerActivation = async (registration) => {
    if (registration.active?.state === "activated") {
        return registration;
    }

    const worker = registration.installing || registration.waiting || registration.active;

    if (!worker) {
        return navigator.serviceWorker.ready;
    }

    if (worker.state === "activated") {
        return registration;
    }

    await new Promise((resolve, reject) => {
        const handleStateChange = () => {
            if (worker.state === "activated") {
                worker.removeEventListener("statechange", handleStateChange);
                resolve();
            } else if (worker.state === "redundant") {
                worker.removeEventListener("statechange", handleStateChange);
                reject(new Error("Service worker became redundant before activation."));
            }
        };

        worker.addEventListener("statechange", handleStateChange);
    });

    return registration;
};

const registerMessagingServiceWorker = async () => {
    const registration = await navigator.serviceWorker.register(buildServiceWorkerUrl(), { scope: "/" });
    await waitForServiceWorkerActivation(registration);
    return navigator.serviceWorker.ready.catch(() => registration);
};

const getMessagingInstance = async () => {
    await ensurePushNotificationsSupported();
    return getMessaging(app);
};

const getPermissionPromptStorageKey = (email) => `nmstore:push-prompt:${email}`;

const shouldPromptForPermission = (email) => {
    if (typeof window === "undefined" || !email) {
        return false;
    }

    try {
        const previousPromptAt = Number(localStorage.getItem(getPermissionPromptStorageKey(email)) || "0");
        return !previousPromptAt || Date.now() - previousPromptAt > PUSH_PERMISSION_COOLDOWN_MS;
    } catch {
        return true;
    }
};

const markPermissionPrompted = (email) => {
    if (typeof window === "undefined" || !email) {
        return;
    }

    try {
        localStorage.setItem(getPermissionPromptStorageKey(email), String(Date.now()));
    } catch {
        // Ignore storage failures and continue.
    }
};

const savePushNotificationToken = async (email, token) => {
    const response = await fetch(apiUrl("/auth/notifications/token"), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, token }),
    });
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.error || "Unable to save the push notification token.");
    }

    return data;
};

export const showForegroundNotification = (payload) => {
    if (getBrowserNotificationPermission() !== "granted") {
        return;
    }

    const options = {
        body: getNotificationBody(payload),
        data: { url: getNotificationLink(payload) },
    };

    if (payload?.notification?.image) {
        options.icon = payload.notification.image;
    }

    const notification = new Notification(getNotificationTitle(payload), options);

    notification.onclick = () => {
        const targetUrl = notification.data?.url || "/";
        window.focus();
        window.location.href = targetUrl;
        notification.close();
    };
};

export const subscribeToForegroundMessages = (onPayload = noop) => {
    let unsubscribe = noop;
    let cancelled = false;

    (async () => {
        try {
            const messaging = await getMessagingInstance();
            const detach = onMessage(messaging, (payload) => {
                window.dispatchEvent(
                    new CustomEvent("nmstore:push-message", { detail: payload })
                );
                showForegroundNotification(payload);
                onPayload(payload);
            });

            if (cancelled) {
                detach();
                return;
            }

            unsubscribe = detach;
        } catch (error) {
            console.info("Foreground push notifications are unavailable:", error.message);
        }
    })();

    return () => {
        cancelled = true;
        unsubscribe();
    };
};

export const fetchPushNotificationStatus = async (email) => {
    if (!email) {
        return {
            enabled: false,
            hasToken: false,
            canSendPush: false,
            browserPermission: getBrowserNotificationPermission(),
            isPushNotificationsConfigured,
        };
    }

    const response = await fetch(
        `${apiUrl("/auth/notifications/status")}?email=${encodeURIComponent(email)}`
    );
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.error || "Unable to load notification status.");
    }

    return {
        ...data,
        browserPermission: getBrowserNotificationPermission(),
        isPushNotificationsConfigured,
    };
};

export const enablePushNotifications = async (email) => {
    if (!email) {
        throw new Error("Please sign in before enabling notifications.");
    }

    await ensurePushNotificationsSupported();

    if (Notification.permission === "denied") {
        throw new Error("Notifications are blocked in this browser. Please allow them in site settings.");
    }

    const permission =
        Notification.permission === "granted"
            ? "granted"
            : await Notification.requestPermission();

    if (permission !== "granted") {
        throw new Error("Notification permission was not granted.");
    }

    const serviceWorkerRegistration = await registerMessagingServiceWorker();
    const messaging = await getMessagingInstance();
    const token = await getToken(messaging, {
        vapidKey,
        serviceWorkerRegistration,
    });

    if (!token) {
        throw new Error("Firebase Messaging did not return a device token.");
    }

    const data = await savePushNotificationToken(email, token);

    return { token, ...data };
};

export const syncPushNotificationsForUser = async (email) => {
    if (!email || !isPushNotificationsConfigured) {
        return { enabled: false, skipped: true };
    }

    if (pushSyncInFlight.has(email)) {
        return pushSyncInFlight.get(email);
    }

    const syncPromise = (async () => {
        try {
            await ensurePushNotificationsSupported();

            if (Notification.permission === "denied") {
                return { enabled: false, reason: "denied" };
            }

            if (Notification.permission === "default") {
                if (!shouldPromptForPermission(email)) {
                    return { enabled: false, reason: "cooldown" };
                }

                markPermissionPrompted(email);

                const permission = await Notification.requestPermission();
                if (permission !== "granted") {
                    return { enabled: false, reason: permission || "default" };
                }
            }

            const serviceWorkerRegistration = await registerMessagingServiceWorker();
            const messaging = await getMessagingInstance();
            const token = await getToken(messaging, {
                vapidKey,
                serviceWorkerRegistration,
            });

            if (!token) {
                return { enabled: false, reason: "missing-token" };
            }

            const data = await savePushNotificationToken(email, token);
            return { enabled: true, token, ...data };
        } catch (error) {
            console.info("Automatic push registration skipped:", error.message);
            return { enabled: false, error: error.message };
        }
    })();

    pushSyncInFlight.set(email, syncPromise);

    return syncPromise.finally(() => {
        pushSyncInFlight.delete(email);
    });
};

export const disablePushNotifications = async (email) => {
    if (!email) {
        throw new Error("Please sign in before disabling notifications.");
    }

    try {
        const messaging = await getMessagingInstance();
        await deleteToken(messaging);
    } catch (error) {
        console.info("Browser token removal skipped:", error.message);
    }

    const response = await fetch(apiUrl("/auth/notifications/token"), {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
    });
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.error || "Unable to disable push notifications.");
    }

    return data;
};

export const sendTestPushNotification = async (email) => {
    if (!email) {
        throw new Error("Please sign in before sending a test notification.");
    }

    const response = await fetch(apiUrl("/auth/notifications/test"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
    });
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.error || "Unable to send a test notification.");
    }

    return data;
};
