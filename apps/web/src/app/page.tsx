"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, FileText, Sparkles, TrendingUp, Calendar } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { processSyllabusPDF } from "@/lib/ai/gemini";
import { saveSyllabus } from "@/lib/storage/syllabi-store";

interface UploadFile {
	file: File;
	id: string;
	status: "pending" | "processing" | "success" | "error";
	progress: number;
	error?: string;
}

export default function Home() {
	const [files, setFiles] = useState<UploadFile[]>([]);
	const [isDragging, setIsDragging] = useState(false);
	const router = useRouter();

	const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
		e.preventDefault();
		setIsDragging(false);

		const droppedFiles = Array.from(e.dataTransfer.files).filter(
			(file) => file.type === "application/pdf",
		);

		if (droppedFiles.length === 0) {
			toast.error("Please upload PDF files only");
			return;
		}

		const newFiles: UploadFile[] = droppedFiles.map((file) => ({
			file,
			id: crypto.randomUUID(),
			status: "pending",
			progress: 0,
		}));

		setFiles((prev) => [...prev, ...newFiles]);
	}, []);

	const handleFileInput = useCallback(
		(e: React.ChangeEvent<HTMLInputElement>) => {
			const selectedFiles = Array.from(e.target.files || []).filter(
				(file) => file.type === "application/pdf",
			);

			if (selectedFiles.length === 0) {
				toast.error("Please upload PDF files only");
				return;
			}

			const newFiles: UploadFile[] = selectedFiles.map((file) => ({
				file,
				id: crypto.randomUUID(),
				status: "pending",
				progress: 0,
			}));

			setFiles((prev) => [...prev, ...newFiles]);
		},
		[],
	);

	const processFile = async (uploadFile: UploadFile) => {
		setFiles((prev) =>
			prev.map((f) =>
				f.id === uploadFile.id ? { ...f, status: "processing", progress: 30 } : f,
			),
		);

		try {
			// Read file as base64
			const reader = new FileReader();
			const fileDataPromise = new Promise<string>((resolve, reject) => {
				reader.onload = () => resolve(reader.result as string);
				reader.onerror = reject;
				reader.readAsDataURL(uploadFile.file);
			});

			const fileData = await fileDataPromise;

			setFiles((prev) =>
				prev.map((f) => (f.id === uploadFile.id ? { ...f, progress: 50 } : f)),
			);

			// Process with Gemini
			const result = await processSyllabusPDF(
				fileData,
				uploadFile.file.name,
				uploadFile.file.type,
			);

			if (!result.success) {
				throw new Error(result.error);
			}

			setFiles((prev) =>
				prev.map((f) => (f.id === uploadFile.id ? { ...f, progress: 80 } : f)),
			);

			// Save to localStorage
			saveSyllabus(result.data, uploadFile.file.name);

			setFiles((prev) =>
				prev.map((f) =>
					f.id === uploadFile.id
						? { ...f, status: "success", progress: 100 }
						: f,
				),
			);

			toast.success(`${uploadFile.file.name} processed successfully! 🎉`, {
				description: `Found ${result.data.deadlines.length} deadlines`,
			});
		} catch (error) {
			console.error("Error processing file:", error);
			const errorMessage =
				error instanceof Error ? error.message : "Failed to process file";

			setFiles((prev) =>
				prev.map((f) =>
					f.id === uploadFile.id
						? { ...f, status: "error", error: errorMessage }
						: f,
				),
			);

			toast.error(`Failed to process ${uploadFile.file.name}`, {
				description: errorMessage,
			});
		}
	};

	const handleProcessAll = async () => {
		const pendingFiles = files.filter((f) => f.status === "pending");

		if (pendingFiles.length === 0) {
			toast.error("No files to process");
			return;
		}

		for (const file of pendingFiles) {
			await processFile(file);
		}

		// Navigate to dashboard after all files processed
		setTimeout(() => {
			if (files.every((f) => f.status === "success" || f.status === "error")) {
				router.push("/dashboard");
			}
		}, 1000);
	};

	const hasSuccessfulUploads = files.some((f) => f.status === "success");

	return (
		<div className="relative min-h-[calc(100vh-4rem)]">
			{/* Animated background gradient */}
			<div className="fixed inset-0 -z-10 bg-linear-to-br from-violet-50 via-white to-cyan-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950" />
			<motion.div
				className="fixed inset-0 -z-10 opacity-30"
				animate={{
					background: [
						"radial-gradient(circle at 20% 50%, rgba(120, 119, 198, 0.3), transparent 50%)",
						"radial-gradient(circle at 80% 80%, rgba(34, 211, 238, 0.3), transparent 50%)",
						"radial-gradient(circle at 40% 20%, rgba(139, 92, 246, 0.3), transparent 50%)",
						"radial-gradient(circle at 20% 50%, rgba(120, 119, 198, 0.3), transparent 50%)",
					],
				}}
				transition={{ duration: 10, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}
			/>

			<div className="container relative z-10 mx-auto max-w-5xl px-4 py-16">
				{/* Hero Section */}
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.6 }}
					className="mb-16 text-center"
				>
					<motion.div
						initial={{ scale: 0.9 }}
						animate={{ scale: 1 }}
						transition={{ duration: 0.5 }}
						className="mb-4 inline-flex items-center gap-2 rounded-full bg-linear-to-r from-violet-500 to-cyan-500 px-4 py-2 text-sm font-medium text-white shadow-lg"
					>
						<Sparkles className="size-4" />
						AI-Powered Academic Assistant
					</motion.div>

					<h1 className="mb-6 bg-linear-to-r from-violet-600 to-cyan-600 bg-clip-text text-6xl font-bold text-transparent dark:from-violet-400 dark:to-cyan-400">
						Syllabi
					</h1>

					<p className="mx-auto max-w-2xl text-xl text-gray-600 dark:text-gray-300">
						Upload your syllabus PDFs, let AI handle the chaos. Get stress
						heatmaps, deadline reminders, and professor vibe checks.
					</p>

					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						transition={{ delay: 0.3 }}
						className="mt-8 flex justify-center gap-8"
					>
						<div className="flex items-center gap-2">
							<TrendingUp className="size-5 text-violet-500" />
							<span className="text-sm text-gray-600 dark:text-gray-400">
								Panic Dashboard
							</span>
						</div>
						<div className="flex items-center gap-2">
							<Calendar className="size-5 text-cyan-500" />
							<span className="text-sm text-gray-600 dark:text-gray-400">
								Auto Calendar Sync
							</span>
						</div>
						<div className="flex items-center gap-2">
							<Sparkles className="size-5 text-pink-500" />
							<span className="text-sm text-gray-600 dark:text-gray-400">
								Professor Roasts
							</span>
						</div>
					</motion.div>
				</motion.div>

				{/* Upload Zone */}
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.6, delay: 0.2 }}
				>
					<Card className="border-2 border-dashed border-violet-200 bg-white/50 backdrop-blur-sm transition-all hover:border-violet-400 dark:border-violet-800 dark:bg-gray-900/50 dark:hover:border-violet-600">
						<CardContent className="p-12">
							<motion.div
								onDragOver={(e) => {
									e.preventDefault();
									setIsDragging(true);
								}}
								onDragLeave={() => setIsDragging(false)}
								onDrop={handleDrop}
								animate={{
									scale: isDragging ? 1.02 : 1,
									borderColor: isDragging ? "#8b5cf6" : "#ddd6fe",
								}}
								className="relative"
							>
								<input
									type="file"
									id="file-upload"
									multiple
									accept="application/pdf"
									onChange={handleFileInput}
									className="hidden"
								/>

								<label
									htmlFor="file-upload"
									className="flex cursor-pointer flex-col items-center justify-center"
								>
									<motion.div
										animate={{
											y: isDragging ? -10 : 0,
											rotate: isDragging ? 5 : 0,
										}}
										transition={{ type: "spring", stiffness: 300 }}
									>
										<Upload className="mb-4 size-16 text-violet-500" />
									</motion.div>

									<h3 className="mb-2 text-xl font-semibold">
										Drop your syllabus PDFs here
									</h3>
									<p className="text-sm text-gray-500 dark:text-gray-400">
										or click to browse files
									</p>
								</label>
							</motion.div>
						</CardContent>
					</Card>
				</motion.div>

				{/* File List */}
				<AnimatePresence mode="popLayout">
					{files.length > 0 && (
						<motion.div
							initial={{ opacity: 0, y: 20 }}
							animate={{ opacity: 1, y: 0 }}
							exit={{ opacity: 0, y: -20 }}
							className="mt-8 space-y-4"
						>
							{files.map((file, index) => (
								<motion.div
									key={file.id}
									initial={{ opacity: 0, x: -20 }}
									animate={{ opacity: 1, x: 0 }}
									exit={{ opacity: 0, x: 20 }}
									transition={{ delay: index * 0.1 }}
								>
									<Card className="overflow-hidden border border-gray-200 bg-white/80 backdrop-blur-sm dark:border-gray-700 dark:bg-gray-800/80">
										<CardContent className="p-4">
											<div className="flex items-center gap-4">
												<motion.div
													animate={{
														rotate: file.status === "processing" ? 360 : 0,
													}}
													transition={{
														duration: 2,
														repeat:
															file.status === "processing"
																? Number.POSITIVE_INFINITY
																: 0,
														ease: "linear",
													}}
												>
													<FileText className="size-8 text-violet-500" />
												</motion.div>

												<div className="flex-1">
													<div className="flex items-center justify-between">
														<h4 className="font-medium">{file.file.name}</h4>
														<span className="text-sm capitalize text-gray-500">
															{file.status}
														</span>
													</div>

													{file.status === "processing" && (
														<Progress value={file.progress} className="mt-2" />
													)}

													{file.status === "error" && (
														<p className="mt-1 text-sm text-red-500">
															{file.error}
														</p>
													)}

													{file.status === "success" && (
														<motion.p
															initial={{ opacity: 0 }}
															animate={{ opacity: 1 }}
															className="mt-1 text-sm text-green-600 dark:text-green-400"
														>
															✓ Processed successfully
														</motion.p>
													)}
												</div>
											</div>
										</CardContent>
									</Card>
								</motion.div>
							))}

							<motion.div
								initial={{ opacity: 0 }}
								animate={{ opacity: 1 }}
								className="flex justify-center gap-4 pt-4"
							>
								{!files.every((f) => f.status !== "pending") && (
									<Button
										size="lg"
										onClick={handleProcessAll}
										className="bg-linear-to-r from-violet-600 to-cyan-600 text-white shadow-lg transition-all hover:shadow-xl"
									>
										<Sparkles className="mr-2 size-5" />
										Process All Files
									</Button>
								)}

								{hasSuccessfulUploads && (
									<Button
										size="lg"
										variant="outline"
										onClick={() => router.push("/dashboard")}
									>
										Go to Dashboard
									</Button>
								)}
							</motion.div>
						</motion.div>
					)}
				</AnimatePresence>
			</div>
		</div>
	);
}
