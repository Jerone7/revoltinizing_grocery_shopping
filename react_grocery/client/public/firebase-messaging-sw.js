/* eslint-disable no-undef */
importScripts("https://www.gstatic.com/firebasejs/10.13.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.13.2/firebase-messaging-compat.js");

const params = new URL(self.location.href).searchParams;

const firebaseConfig = {
    apiKey: params.get("apiKey") || "",
    authDomain: params.get("authDomain") || "",
    projectId: params.get("projectId") || "",
    storageBucket: params.get("storageBucket") || "",
    messagingSenderId: params.get("messagingSenderId") || "",
    appId: params.get("appId") || "",
    measurementId: params.get("measurementId") || "",
};

const canInitializeFirebaseMessaging =
    firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.messagingSenderId &&
    firebaseConfig.appId;

if (canInitializeFirebaseMessaging && !firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

if (canInitializeFirebaseMessaging) {
    const messaging = firebase.messaging();

    messaging.onBackgroundMessage((payload) => {
        const notificationTitle =
            payload?.notification?.title || payload?.data?.title || "NM Store";
        const notificationOptions = {
            body:
                payload?.notification?.body ||
                payload?.data?.body ||
                "You have a new update from NM Store.",
            data: {
                url: payload?.fcmOptions?.link || payload?.data?.link || payload?.data?.url || "/profile",
            },
        };

        if (payload?.notification?.image) {
            notificationOptions.icon = payload.notification.image;
        }

        self.registration.showNotification(notificationTitle, notificationOptions);
    });
}

self.addEventListener("notificationclick", (event) => {
    event.notification.close();

    const destinationUrl = event.notification.data?.url || "/profile";

    event.waitUntil(
        clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
            for (const client of windowClients) {
                if ("focus" in client) {
                    client.navigate(destinationUrl);
                    return client.focus();
                }
            }

            if (clients.openWindow) {
                return clients.openWindow(destinationUrl);
            }

            return undefined;
        })
    );
});
