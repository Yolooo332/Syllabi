"use server";

import OpenAI from "openai";

export interface Deadline {
	title: string;
	type: "exam" | "project" | "assignment" | "reading" | "other";
	dueDate: string; // ISO date string
	weight: number; // percentage (0-100)
	description?: string;
}

export interface WeekWorkload {
	weekStart: string; // ISO date string (Monday)
	score: number; // calculated stress score
	items: Deadline[];
}

export interface ProfessorVibeCheck {
	sentiment: "chill" | "strict" | "chaotic" | "intense" | "supportive";
	roast: string; // humorous description
	highlights: string[]; // funny policy quotes
}

export interface SyllabusData {
	courseName: string;
	semester: string;
	instructor: string;
	deadlines: Deadline[];
	weeklyWorkload: WeekWorkload[];
	professorVibe: ProfessorVibeCheck;
}

const openai = new OpenAI({
	apiKey: process.env.OPENAI_API_KEY,
});

const EXTRACTION_PROMPT = `You are analyzing a course syllabus PDF. Extract the following information and return it as JSON:

1. Course Information:
   - courseName: string
   - semester: string (e.g., "Fall 2025")
   - instructor: string (professor name)

2. Deadlines (extract ALL assignments, exams, projects, readings with dates):
   - title: string (assignment name)
   - type: "exam" | "project" | "assignment" | "reading" | "other"
   - dueDate: string (ISO format YYYY-MM-DD, infer year from semester if not provided)
   - weight: number (grade percentage 0-100, if not specified estimate based on type)
   - description: string (optional brief description)

3. Professor Vibe Analysis (analyze the course policies, grading section, tone):
   - sentiment: "chill" | "strict" | "chaotic" | "intense" | "supportive"
   - roast: string (a humorous, slightly sarcastic 1-2 sentence description of the professor's style based on policies)
   - highlights: string[] (2-3 funny or notable direct quotes from policy section)

Return ONLY valid JSON matching this structure. Be thorough in extracting ALL deadlines. For the roast, be creative and funny but not mean.`;

const WORKLOAD_WEIGHTS = {
	exam: 10,
	project: 7,
	assignment: 3,
	reading: 1,
	other: 2,
};

function calculateWeeklyWorkload(deadlines: Deadline[]): WeekWorkload[] {
	const weekMap = new Map<string, Deadline[]>();

	// Group deadlines by week (Monday as week start)
	for (const deadline of deadlines) {
		const date = new Date(deadline.dueDate);
		const dayOfWeek = date.getDay();
		const diff = date.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1); // adjust when day is Sunday
		const monday = new Date(date.setDate(diff));
		monday.setHours(0, 0, 0, 0);
		const weekKey = monday.toISOString().split("T")[0];

		if (!weekMap.has(weekKey)) {
			weekMap.set(weekKey, []);
		}
		weekMap.get(weekKey)?.push(deadline);
	}

	// Calculate stress scores for each week
	const weeks: WeekWorkload[] = [];
	for (const [weekStart, items] of weekMap.entries()) {
		let score = 0;
		for (const item of items) {
			const typeWeight = WORKLOAD_WEIGHTS[item.type] || 2;
			const gradeWeight = item.weight / 100;
			score += typeWeight * (1 + gradeWeight * 2); // grade weight amplifies stress
		}
		weeks.push({ weekStart, score: Math.round(score), items });
	}

	return weeks.sort(
		(a, b) => new Date(a.weekStart).getTime() - new Date(b.weekStart).getTime(),
	);
}

export async function processSyllabusPDF(
	fileData: string,
	fileName: string,
	mimeType: string,
): Promise<{ success: true; data: SyllabusData } | { success: false; error: string }> {
	try {
		if (!process.env.OPENAI_API_KEY) {
			return {
				success: false,
				error: "OPENAI_API_KEY not configured in environment",
			};
		}

		// Extract text from PDF using unpdf
		const base64Data = fileData.split(",")[1] || fileData;
		const pdfBuffer = Buffer.from(base64Data, "base64");

		let pdfText = "";
		try {
			const { extractText } = await import("unpdf");
			const { text } = await extractText(new Uint8Array(pdfBuffer));
			pdfText = String(text || "");
		} catch (pdfError) {
			console.error("Error parsing PDF:", pdfError);
			const errorMsg = pdfError instanceof Error ? pdfError.message : String(pdfError);
			return {
				success: false,
				error: `Failed to parse PDF: ${errorMsg}`,
			};
		}

		if (!pdfText || pdfText.trim().length === 0) {
			return {
				success: false,
				error: "Could not extract text from PDF. The file might be an image-based PDF.",
			};
		}

		// Use GPT-4.1
		const response = await openai.chat.completions.create({
			model: "gpt-4.1",
			messages: [
				{
					role: "system",
					content: "You are a helpful assistant that extracts structured information from syllabi. Always respond with valid JSON only.",
				},
				{
					role: "user",
					content: `${EXTRACTION_PROMPT}\n\nHere is the syllabus text:\n\n${pdfText}`,
				},
			],
			response_format: { type: "json_object" },
			max_tokens: 4096,
		});

		const text = response.choices[0]?.message?.content;
		if (!text) {
			throw new Error("No response from AI");
		}

		const extracted = JSON.parse(text);

		// Calculate weekly workload
		const weeklyWorkload = calculateWeeklyWorkload(extracted.deadlines || []);

		const syllabusData: SyllabusData = {
			courseName: extracted.courseName || fileName.replace(".pdf", ""),
			semester: extracted.semester || "Unknown",
			instructor: extracted.instructor || "Unknown",
			deadlines: extracted.deadlines || [],
			weeklyWorkload,
			professorVibe: extracted.professorVibe || {
				sentiment: "supportive",
				roast: "This professor seems pretty chill!",
				highlights: [],
			},
		};

		return { success: true, data: syllabusData };
	} catch (error) {
		console.error("Error processing syllabus:", error);
		const errorMessage =
			error instanceof Error
				? error.message
				: "Unknown error occurred while processing PDF";
		return { success: false, error: errorMessage };
	}
}
