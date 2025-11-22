export async function registerServiceWorker(): Promise<boolean> {
	if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
		console.warn("Service Worker not supported");
		return false;
	}

	try {
		const registration = await navigator.serviceWorker.register("/sw.js");
		console.log("Service Worker registered:", registration);
		return true;
	} catch (error) {
		console.error("Service Worker registration failed:", error);
		return false;
	}
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
	if (typeof window === "undefined" || !("Notification" in window)) {
		return "denied";
	}

	if (Notification.permission === "granted") {
		return "granted";
	}

	if (Notification.permission !== "denied") {
		const permission = await Notification.requestPermission();
		return permission;
	}

	return Notification.permission;
}

export function scheduleNotification(title: string, body: string, delay: number): void {
	if (typeof window === "undefined") return;

	setTimeout(() => {
		if (Notification.permission === "granted") {
			new Notification(title, {
				body,
				icon: "/icon-192.png",
				badge: "/icon-96.png",
			});
		}
	}, delay);
}

const NOTIFICATION_STORAGE_KEY = "syllabi_notifications";

interface ScheduledNotification {
	id: string;
	title: string;
	body: string;
	scheduledFor: string; // ISO date string
	deadlineId: string;
	sent: boolean;
}

export function scheduleDeadlineNotifications(
	deadlines: Array<{ title: string; dueDate: string; courseName: string }>,
): void {
	const notifications: ScheduledNotification[] = [];

	for (const deadline of deadlines) {
		const dueDate = new Date(deadline.dueDate);
		const now = new Date();

		// Schedule 24h before deadline
		const reminderDate = new Date(dueDate.getTime() - 24 * 60 * 60 * 1000);

		if (reminderDate > now) {
			notifications.push({
				id: crypto.randomUUID(),
				title: `Deadline Tomorrow! 🚨`,
				body: `${deadline.title} (${deadline.courseName}) is due tomorrow`,
				scheduledFor: reminderDate.toISOString(),
				deadlineId: `${deadline.courseName}-${deadline.title}`,
				sent: false,
			});
		}
	}

	localStorage.setItem(NOTIFICATION_STORAGE_KEY, JSON.stringify(notifications));
}

export function checkAndSendNotifications(): void {
	if (typeof window === "undefined" || Notification.permission !== "granted") {
		return;
	}

	const stored = localStorage.getItem(NOTIFICATION_STORAGE_KEY);
	if (!stored) return;

	try {
		const notifications: ScheduledNotification[] = JSON.parse(stored);
		const now = new Date();
		let updated = false;

		for (const notification of notifications) {
			if (
				!notification.sent &&
				new Date(notification.scheduledFor) <= now
			) {
				new Notification(notification.title, {
					body: notification.body,
					icon: "/icon-192.png",
					badge: "/icon-96.png",
				});
				notification.sent = true;
				updated = true;
			}
		}

		if (updated) {
			localStorage.setItem(
				NOTIFICATION_STORAGE_KEY,
				JSON.stringify(notifications),
			);
		}
	} catch (error) {
		console.error("Error processing notifications:", error);
	}
}

// Check for notifications every minute
if (typeof window !== "undefined") {
	setInterval(checkAndSendNotifications, 60000);
}
