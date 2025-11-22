"use client";

import { useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
	Calendar as CalendarIcon,
	Download,
	TrendingUp,
	BookOpen,
	AlertCircle,
	Flame,
	Sparkles,
	Clock,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { format, parseISO, startOfWeek, addWeeks, isSameWeek } from "date-fns";
import {
	BarChart,
	Bar,
	XAxis,
	YAxis,
	CartesianGrid,
	Tooltip,
	ResponsiveContainer,
	Cell,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { getAllSyllabi, type StoredSyllabus } from "@/lib/storage/syllabi-store";
import { generateICSFromSyllabi, downloadICS } from "@/lib/storage/ics-export";
import type { Deadline, WeekWorkload } from "@/lib/ai/gemini";

const STRESS_COLORS = {
	chill: { bg: "from-emerald-400 to-teal-400", text: "text-emerald-600", badge: "bg-emerald-500" },
	moderate: { bg: "from-amber-400 to-orange-400", text: "text-amber-600", badge: "bg-amber-500" },
	intense: { bg: "from-red-400 to-pink-400", text: "text-red-600", badge: "bg-red-500" },
	hell: { bg: "from-purple-500 to-rose-500", text: "text-purple-600", badge: "bg-purple-600" },
};

const VIBE_EMOJI = {
	chill: "😌",
	strict: "📏",
	chaotic: "🌀",
	intense: "🔥",
	supportive: "🤗",
};

function getStressLevel(score: number): keyof typeof STRESS_COLORS {
	if (score >= 30) return "hell";
	if (score >= 20) return "intense";
	if (score >= 10) return "moderate";
	return "chill";
}

function getStressLabel(score: number): string {
	if (score >= 30) return "Hell Week";
	if (score >= 20) return "Intense";
	if (score >= 10) return "Busy";
	return "Chill Week";
}

export default function DashboardPage() {
	const [syllabi, setSyllabi] = useState<StoredSyllabus[]>([]);
	const [selectedTab, setSelectedTab] = useState("overview");
	const [animateNumbers, setAnimateNumbers] = useState(false);
	const router = useRouter();

	useEffect(() => {
		const data = getAllSyllabi();
		if (data.length === 0) {
			router.push("/");
			return;
		}
		setSyllabi(data);
		setTimeout(() => setAnimateNumbers(true), 300);
	}, [router]);

	const allDeadlines = useMemo(() => {
		const deadlines: (Deadline & { courseName: string })[] = [];
		for (const syllabus of syllabi) {
			for (const deadline of syllabus.deadlines) {
				deadlines.push({ ...deadline, courseName: syllabus.courseName });
			}
		}
		return deadlines.sort(
			(a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime(),
		);
	}, [syllabi]);

	const allWeeklyWorkload = useMemo(() => {
		const weekMap = new Map<string, { score: number; items: Deadline[] }>();
		for (const syllabus of syllabi) {
			for (const week of syllabus.weeklyWorkload) {
				const current = weekMap.get(week.weekStart) || { score: 0, items: [] };
				weekMap.set(week.weekStart, {
					score: current.score + week.score,
					items: [...current.items, ...week.items],
				});
			}
		}

		return Array.from(weekMap.entries())
			.map(([weekStart, data]) => ({
				weekStart,
				score: data.score,
				items: data.items,
				label: format(parseISO(weekStart), "MMM d"),
			}))
			.sort((a, b) => new Date(a.weekStart).getTime() - new Date(b.weekStart).getTime())
			.slice(0, 10); // Show next 10 weeks
	}, [syllabi]);

	const currentWeek = useMemo(() => {
		const now = new Date();
		const thisWeek = allWeeklyWorkload.find((w) =>
			isSameWeek(parseISO(w.weekStart), now, { weekStartsOn: 1 }),
		);
		return thisWeek || allWeeklyWorkload[0];
	}, [allWeeklyWorkload]);

	const upcomingDeadlines = useMemo(() => {
		const now = new Date();
		return allDeadlines.filter((d) => new Date(d.dueDate) >= now).slice(0, 10);
	}, [allDeadlines]);

	const handleExportCalendar = () => {
		const ics = generateICSFromSyllabi(syllabi);
		if (ics) {
			downloadICS(ics, "syllabi-calendar.ics");
		}
	};

	const totalDeadlines = allDeadlines.length;
	const totalCourses = syllabi.length;
	const avgStressScore = Math.round(
		allWeeklyWorkload.reduce((sum, w) => sum + w.score, 0) / allWeeklyWorkload.length || 0,
	);

	const currentStressLevel = currentWeek ? getStressLevel(currentWeek.score) : "chill";

	if (syllabi.length === 0) {
		return null;
	}

	return (
		<div className="relative min-h-[calc(100vh-4rem)]">
			{/* Animated background */}
			<div className="fixed inset-0 -z-10 bg-linear-to-br from-violet-50 via-white to-cyan-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950" />

			<div className="container relative z-10 mx-auto max-w-7xl px-4 py-8">
				{/* Header */}
				<motion.div
					initial={{ opacity: 0, y: -20 }}
					animate={{ opacity: 1, y: 0 }}
					className="mb-8 flex items-center justify-between"
				>
					<div>
						<h1 className="text-4xl font-bold">Dashboard</h1>
						<p className="text-muted-foreground mt-2">
							Your academic stress at a glance 📊
						</p>
					</div>

					<Button onClick={handleExportCalendar} size="lg" variant="outline">
						<Download className="mr-2 size-4" />
						Export Calendar
					</Button>
				</motion.div>

				{/* Current Week Hero Card */}
				{currentWeek && (
					<motion.div
						initial={{ opacity: 0, scale: 0.95 }}
						animate={{ opacity: 1, scale: 1 }}
						transition={{ delay: 0.1 }}
					>
						<Card className={`border-2 bg-linear-to-r ${STRESS_COLORS[currentStressLevel].bg} text-white shadow-2xl`}>
							<CardHeader>
								<CardTitle className="flex items-center gap-2 text-3xl text-white">
									<Flame className="size-8" />
									Current Week: {getStressLabel(currentWeek.score)}
								</CardTitle>
								<CardDescription className="text-white/90">
									{format(parseISO(currentWeek.weekStart), "MMMM d, yyyy")}
								</CardDescription>
							</CardHeader>
							<CardContent>
								<div className="flex items-center gap-8">
									<motion.div
										initial={{ scale: 0 }}
										animate={{ scale: animateNumbers ? 1 : 0 }}
										transition={{ type: "spring", stiffness: 200 }}
										className="text-7xl font-bold"
									>
										{currentWeek.score}
									</motion.div>
									<div className="flex-1">
										<p className="mb-2 text-sm text-white/90">Stress Score</p>
										<Progress
											value={(currentWeek.score / 50) * 100}
											className="h-3 bg-white/30"
										/>
										<p className="mt-2 text-sm text-white/80">
											{currentWeek.items?.length || 0} deadlines this week
										</p>
									</div>
								</div>
							</CardContent>
						</Card>
					</motion.div>
				)}

				{/* Stats Cards */}
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ delay: 0.2 }}
					className="mt-8 grid gap-4 md:grid-cols-3"
				>
					<Card className="bg-white/80 backdrop-blur-sm dark:bg-gray-900/80">
						<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
							<CardTitle className="text-sm font-medium">Total Deadlines</CardTitle>
							<CalendarIcon className="size-4 text-violet-500" />
						</CardHeader>
						<CardContent>
							<motion.div
								initial={{ opacity: 0 }}
								animate={{ opacity: animateNumbers ? 1 : 0 }}
								className="text-3xl font-bold"
							>
								{totalDeadlines}
							</motion.div>
							<p className="text-muted-foreground text-xs">
								Across {totalCourses} courses
							</p>
						</CardContent>
					</Card>

					<Card className="bg-white/80 backdrop-blur-sm dark:bg-gray-900/80">
						<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
							<CardTitle className="text-sm font-medium">Avg Stress Level</CardTitle>
							<TrendingUp className="size-4 text-cyan-500" />
						</CardHeader>
						<CardContent>
							<motion.div
								initial={{ opacity: 0 }}
								animate={{ opacity: animateNumbers ? 1 : 0 }}
								className="text-3xl font-bold"
							>
								{avgStressScore}
							</motion.div>
							<p className="text-muted-foreground text-xs">
								Per week over semester
							</p>
						</CardContent>
					</Card>

					<Card className="bg-white/80 backdrop-blur-sm dark:bg-gray-900/80">
						<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
							<CardTitle className="text-sm font-medium">Active Courses</CardTitle>
							<BookOpen className="size-4 text-pink-500" />
						</CardHeader>
						<CardContent>
							<motion.div
								initial={{ opacity: 0 }}
								animate={{ opacity: animateNumbers ? 1 : 0 }}
								className="text-3xl font-bold"
							>
								{totalCourses}
							</motion.div>
							<p className="text-muted-foreground text-xs">
								{syllabi.map((s) => s.courseName).join(", ")}
							</p>
						</CardContent>
					</Card>
				</motion.div>

				{/* Main Content Tabs */}
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ delay: 0.3 }}
					className="mt-8"
				>
					<Tabs value={selectedTab} onValueChange={setSelectedTab}>
						<TabsList className="grid w-full grid-cols-3">
							<TabsTrigger value="overview">Panic Dashboard</TabsTrigger>
							<TabsTrigger value="deadlines">Deadlines</TabsTrigger>
							<TabsTrigger value="vibes">Professor Vibes</TabsTrigger>
						</TabsList>

						{/* Panic Dashboard Tab */}
						<TabsContent value="overview" className="space-y-6">
							<Card className="bg-white/80 backdrop-blur-sm dark:bg-gray-900/80">
								<CardHeader>
									<CardTitle>Weekly Stress Heatmap</CardTitle>
									<CardDescription>
										Visual breakdown of your upcoming workload
									</CardDescription>
								</CardHeader>
								<CardContent>
									<ResponsiveContainer width="100%" height={300}>
										<BarChart data={allWeeklyWorkload}>
											<CartesianGrid strokeDasharray="3 3" opacity={0.3} />
											<XAxis dataKey="label" />
											<YAxis />
											<Tooltip
												content={({ active, payload }) => {
													if (!active || !payload?.[0]) return null;
													const data = payload[0].payload;
													const level = getStressLevel(data.score);
													return (
														<div className="rounded-lg border bg-white p-3 shadow-lg dark:bg-gray-800">
															<p className="font-semibold">{data.label}</p>
															<p className={`text-sm ${STRESS_COLORS[level].text}`}>
																{getStressLabel(data.score)}: {data.score} points
															</p>
														</div>
													);
												}}
											/>
											<Bar dataKey="score" radius={[8, 8, 0, 0]}>
												{allWeeklyWorkload.map((entry, index) => {
													const level = getStressLevel(entry.score);
													const colors = {
														chill: "#10b981",
														moderate: "#f59e0b",
														intense: "#ef4444",
														hell: "#a855f7",
													};
													return <Cell key={`cell-${index}`} fill={colors[level]} />;
												})}
											</Bar>
										</BarChart>
									</ResponsiveContainer>
								</CardContent>
							</Card>
						</TabsContent>

						{/* Deadlines Tab */}
						<TabsContent value="deadlines" className="space-y-4">
							<AnimatePresence mode="popLayout">
								{upcomingDeadlines.map((deadline, index) => {
									const daysUntil = Math.ceil(
										(new Date(deadline.dueDate).getTime() - Date.now()) /
											(1000 * 60 * 60 * 24),
									);
									const isUrgent = daysUntil <= 3;

									return (
										<motion.div
											key={`${deadline.courseName}-${deadline.title}-${deadline.dueDate}`}
											initial={{ opacity: 0, x: -20 }}
											animate={{ opacity: 1, x: 0 }}
											exit={{ opacity: 0, x: 20 }}
											transition={{ delay: index * 0.05 }}
										>
											<Card
												className={`bg-white/80 backdrop-blur-sm transition-all hover:shadow-lg dark:bg-gray-900/80 ${
													isUrgent ? "border-2 border-red-400" : ""
												}`}
											>
												<CardContent className="flex items-center justify-between p-6">
													<div className="flex-1">
														<div className="mb-2 flex items-center gap-2">
															<Badge variant="outline" className="capitalize">
																{deadline.type}
															</Badge>
															<Badge variant="secondary">{deadline.courseName}</Badge>
															{isUrgent && (
																<motion.div
																	animate={{ scale: [1, 1.2, 1] }}
																	transition={{
																		repeat: Number.POSITIVE_INFINITY,
																		duration: 1.5,
																	}}
																>
																	<Badge className="bg-red-500 text-white">
																		<AlertCircle className="mr-1 size-3" />
																		Urgent
																	</Badge>
																</motion.div>
															)}
														</div>
														<h3 className="text-lg font-semibold">{deadline.title}</h3>
														{deadline.description && (
															<p className="text-muted-foreground mt-1 text-sm">
																{deadline.description}
															</p>
														)}
														<div className="mt-2 flex items-center gap-4 text-sm">
															<div className="flex items-center gap-1">
																<Clock className="size-4 text-violet-500" />
																<span>
																	{format(parseISO(deadline.dueDate), "MMM d, yyyy")}
																</span>
															</div>
															<div className="text-muted-foreground">
																{daysUntil > 0
																	? `${daysUntil} days left`
																	: "Due today!"}
															</div>
														</div>
													</div>
													<div className="ml-4 text-right">
														<div className="text-3xl font-bold text-violet-600">
															{deadline.weight}%
														</div>
														<p className="text-muted-foreground text-xs">of grade</p>
													</div>
												</CardContent>
											</Card>
										</motion.div>
									);
								})}
							</AnimatePresence>
						</TabsContent>

						{/* Professor Vibes Tab */}
						<TabsContent value="vibes" className="space-y-4">
							{syllabi.map((syllabus, index) => (
								<motion.div
									key={syllabus.id}
									initial={{ opacity: 0, y: 20 }}
									animate={{ opacity: 1, y: 0 }}
									transition={{ delay: index * 0.1 }}
								>
									<Card className="overflow-hidden bg-white/80 backdrop-blur-sm dark:bg-gray-900/80">
										<CardHeader className="bg-linear-to-r from-violet-100 to-cyan-100 dark:from-violet-950 dark:to-cyan-950">
											<div className="flex items-start justify-between">
												<div>
													<CardTitle className="flex items-center gap-2">
														<span className="text-4xl">
															{VIBE_EMOJI[syllabus.professorVibe.sentiment]}
														</span>
														<div>
															<div>{syllabus.courseName}</div>
															<div className="text-sm font-normal text-gray-600 dark:text-gray-400">
																{syllabus.instructor}
															</div>
														</div>
													</CardTitle>
												</div>
												<Badge
													className={`capitalize ${
														{
															chill: "bg-emerald-500",
															strict: "bg-amber-500",
															chaotic: "bg-purple-500",
															intense: "bg-red-500",
															supportive: "bg-cyan-500",
														}[syllabus.professorVibe.sentiment]
													} text-white`}
												>
													{syllabus.professorVibe.sentiment}
												</Badge>
											</div>
										</CardHeader>
										<CardContent className="pt-6">
											<motion.div
												initial={{ opacity: 0 }}
												animate={{ opacity: 1 }}
												transition={{ delay: 0.3 }}
											>
												<Alert className="mb-4 border-violet-200 bg-violet-50 dark:border-violet-800 dark:bg-violet-950">
													<Sparkles className="size-4 text-violet-600" />
													<AlertDescription className="text-base">
														{syllabus.professorVibe.roast}
													</AlertDescription>
												</Alert>

												{syllabus.professorVibe.highlights.length > 0 && (
													<div>
														<h4 className="mb-3 font-semibold">Policy Highlights:</h4>
														<ul className="space-y-2">
															{syllabus.professorVibe.highlights.map((highlight, i) => (
																<motion.li
																	key={i}
																	initial={{ opacity: 0, x: -10 }}
																	animate={{ opacity: 1, x: 0 }}
																	transition={{ delay: 0.4 + i * 0.1 }}
																	className="text-muted-foreground rounded bg-gray-100 p-3 text-sm italic dark:bg-gray-800"
																>
																	"{highlight}"
																</motion.li>
															))}
														</ul>
													</div>
												)}
											</motion.div>
										</CardContent>
									</Card>
								</motion.div>
							))}
						</TabsContent>
					</Tabs>
				</motion.div>
			</div>
		</div>
	);
}
