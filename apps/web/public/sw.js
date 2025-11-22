self.addEventListener("push", (event) => {
	const data = event.data?.json() || {};
	const title = data.title || "Syllabi Reminder";
	const options = {
		body: data.body || "You have an upcoming deadline!",
		icon: "/icon-192.png",
		badge: "/icon-96.png",
		data: data.url || "/dashboard",
		actions: [
			{ action: "view", title: "View Dashboard" },
			{ action: "dismiss", title: "Dismiss" },
		],
	};

	event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
	event.notification.close();

	if (event.action === "view" || !event.action) {
		event.waitUntil(
			clients.openWindow(event.notification.data || "/dashboard"),
		);
	}
});
