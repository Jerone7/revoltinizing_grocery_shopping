import { useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import {
    subscribeToForegroundMessages,
    syncPushNotificationsForUser,
} from "../services/pushNotifications";

const PushNotificationBridge = () => {
    const { user } = useAuth();

    useEffect(() => subscribeToForegroundMessages(), []);

    useEffect(() => {
        if (!user?.email) {
            return;
        }

        syncPushNotificationsForUser(user.email);
    }, [user?.email]);

    return null;
};

export default PushNotificationBridge;
