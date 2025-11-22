import type { SyllabusData } from "../ai/gemini";

const STORAGE_KEY = "syllabi_data";

export interface StoredSyllabus extends SyllabusData {
	id: string;
	fileName: string;
	uploadedAt: string;
}

export function saveSyllabus(
	syllabusData: SyllabusData,
	fileName: string,
): StoredSyllabus {
	const stored: StoredSyllabus = {
		...syllabusData,
		id: crypto.randomUUID(),
		fileName,
		uploadedAt: new Date().toISOString(),
	};

	const existing = getAllSyllabi();
	existing.push(stored);
	localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));

	return stored;
}

export function getAllSyllabi(): StoredSyllabus[] {
	if (typeof window === "undefined") return [];

	const data = localStorage.getItem(STORAGE_KEY);
	if (!data) return [];

	try {
		return JSON.parse(data);
	} catch {
		return [];
	}
}

export function getSyllabusById(id: string): StoredSyllabus | null {
	const all = getAllSyllabi();
	return all.find((s) => s.id === id) || null;
}

export function deleteSyllabus(id: string): void {
	const existing = getAllSyllabi();
	const filtered = existing.filter((s) => s.id !== id);
	localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
}

export function clearAllSyllabi(): void {
	localStorage.removeItem(STORAGE_KEY);
}
