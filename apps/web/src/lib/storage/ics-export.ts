import { createEvents, type EventAttributes } from "ics";
import type { StoredSyllabus } from "./syllabi-store";

export function generateICSFromSyllabi(syllabi: StoredSyllabus[]): string | null {
	const events: EventAttributes[] = [];

	for (const syllabus of syllabi) {
		for (const deadline of syllabus.deadlines) {
			const date = new Date(deadline.dueDate);
			const dateArray: [number, number, number, number, number] = [
				date.getFullYear(),
				date.getMonth() + 1,
				date.getDate(),
				23,
				59,
			];

			events.push({
				start: dateArray,
				duration: { hours: 0, minutes: 30 },
				title: `${deadline.title} (${syllabus.courseName})`,
				description: `${deadline.type.toUpperCase()} - ${deadline.weight}% of grade\n${deadline.description || ""}`,
				location: syllabus.courseName,
				status: "CONFIRMED",
				busyStatus: "BUSY",
				categories: [deadline.type, syllabus.courseName],
			});
		}
	}

	const { error, value } = createEvents(events);

	if (error) {
		console.error("Error generating ICS:", error);
		return null;
	}

	return value || null;
}

export function downloadICS(icsContent: string, filename = "syllabi-calendar.ics"): void {
	const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
	const url = URL.createObjectURL(blob);
	const link = document.createElement("a");
	link.href = url;
	link.download = filename;
	document.body.appendChild(link);
	link.click();
	document.body.removeChild(link);
	URL.revokeObjectURL(url);
}
