"use client";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { ModeToggle } from "./mode-toggle";

export default function Header() {
	const links = [
		{ to: "/", label: "Upload" },
		{ to: "/dashboard", label: "Dashboard" },
	] as const;

	return (
		<div>
			<div className="flex flex-row items-center justify-between px-4 py-3">
				<Link href="/" className="flex items-center gap-2 text-xl font-bold">
					<Sparkles className="size-6 text-violet-600" />
					<span className="bg-linear-to-r from-violet-600 to-cyan-600 bg-clip-text text-transparent dark:from-violet-400 dark:to-cyan-400">
						Syllabi
					</span>
				</Link>
				<nav className="flex gap-6 text-sm font-medium">
					{links.map(({ to, label }) => {
						return (
							<Link
								key={to}
								href={to}
								className="transition-colors hover:text-violet-600 dark:hover:text-violet-400"
							>
								{label}
							</Link>
						);
					})}
				</nav>
				<div className="flex items-center gap-2">
					<ModeToggle />
				</div>
			</div>
			<hr />
		</div>
	);
}
