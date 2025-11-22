"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Bell, BellOff, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	registerServiceWorker,
	requestNotificationPermission,
	scheduleDeadlineNotifications,
} from "@/lib/notifications";
import { getAllSyllabi } from "@/lib/storage/syllabi-store";

interface NotificationSetupProps {
	onComplete?: () => void;
}

export function NotificationSetup({ onComplete }: NotificationSetupProps) {
	const [open, setOpen] = useState(false);
	const [permission, setPermission] = useState<NotificationPermission>("default");
	const [loading, setLoading] = useState(false);

	useEffect(() => {
		if (typeof window !== "undefined" && "Notification" in window) {
			setPermission(Notification.permission);

			// Auto-show dialog if permission not set and user has syllabi
			const syllabi = getAllSyllabi();
			if (syllabi.length > 0 && Notification.permission === "default") {
				setTimeout(() => setOpen(true), 2000);
			}
		}
	}, []);

	const handleEnableNotifications = async () => {
		setLoading(true);

		try {
			// Register service worker
			await registerServiceWorker();

			// Request permission
			const newPermission = await requestNotificationPermission();
			setPermission(newPermission);

			if (newPermission === "granted") {
				// Schedule notifications for all deadlines
				const syllabi = getAllSyllabi();
				const allDeadlines = syllabi.flatMap((s) =>
					s.deadlines.map((d) => ({
						title: d.title,
						dueDate: d.dueDate,
						courseName: s.courseName,
					})),
				);

				scheduleDeadlineNotifications(allDeadlines);

				setTimeout(() => {
					setOpen(false);
					onComplete?.();
				}, 1000);
			}
		} catch (error) {
			console.error("Failed to enable notifications:", error);
		} finally {
			setLoading(false);
		}
	};

	if (permission === "granted") {
		return null;
	}

	return (
		<>
			<Button
				variant="outline"
				size="icon"
				onClick={() => setOpen(true)}
				className="fixed bottom-4 right-4 z-50 size-12 rounded-full shadow-lg"
			>
				<motion.div
					animate={{ rotate: [0, -15, 15, -15, 15, 0] }}
					transition={{ duration: 0.5, repeat: Number.POSITIVE_INFINITY, repeatDelay: 3 }}
				>
					<Bell className="size-5" />
				</motion.div>
			</Button>

			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle className="flex items-center gap-2">
							<motion.div
								animate={{ scale: [1, 1.2, 1] }}
								transition={{ duration: 1, repeat: Number.POSITIVE_INFINITY }}
							>
								<Bell className="size-6 text-violet-600" />
							</motion.div>
							Enable Deadline Reminders
						</DialogTitle>
						<DialogDescription>
							Get notified 24 hours before your deadlines so you never miss an
							assignment
						</DialogDescription>
					</DialogHeader>

					<Card className="border-violet-200 bg-violet-50 dark:border-violet-800 dark:bg-violet-950">
						<CardHeader>
							<CardTitle className="text-base">What you'll get:</CardTitle>
						</CardHeader>
						<CardContent className="space-y-2 text-sm">
							<div className="flex items-center gap-2">
								<Check className="size-4 text-violet-600" />
								<span>24-hour deadline reminders</span>
							</div>
							<div className="flex items-center gap-2">
								<Check className="size-4 text-violet-600" />
								<span>Weekly stress summaries</span>
							</div>
							<div className="flex items-center gap-2">
								<Check className="size-4 text-violet-600" />
								<span>Important exam alerts</span>
							</div>
						</CardContent>
					</Card>

					<div className="flex gap-3">
						<Button
							variant="outline"
							onClick={() => setOpen(false)}
							className="flex-1"
							disabled={loading}
						>
							<BellOff className="mr-2 size-4" />
							Maybe Later
						</Button>
						<Button
							onClick={handleEnableNotifications}
							className="flex-1 bg-linear-to-r from-violet-600 to-cyan-600 text-white"
							disabled={loading}
						>
							{loading ? (
								"Enabling..."
							) : (
								<>
									<Bell className="mr-2 size-4" />
									Enable
								</>
							)}
						</Button>
					</div>
				</DialogContent>
			</Dialog>
		</>
	);
}
