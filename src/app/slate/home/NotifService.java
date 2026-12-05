package app.slate.home;

import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

/**
 * Gives Slate's Notification Center and Now Playing access to the tablet's notifications.
 * Only active once the user turns on notification access for Slate in Android settings.
 */
public class NotifService extends NotificationListenerService {
    static volatile NotifService instance;

    @Override
    public void onListenerConnected() {
        instance = this;
        MainActivity.onNotificationsChanged(true);
    }

    // Called on Android 7+; not marked @Override because the build platform predates it.
    public void onListenerDisconnected() {
        instance = null;
        MainActivity.onNotificationsChanged(true);
    }

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        MainActivity.onNotificationsChanged(false);
    }

    @Override
    public void onNotificationRemoved(StatusBarNotification sbn) {
        MainActivity.onNotificationsChanged(false);
    }

    @Override
    public void onDestroy() {
        instance = null;
        super.onDestroy();
    }
}
