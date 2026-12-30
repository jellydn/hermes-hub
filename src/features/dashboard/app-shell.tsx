import { Link, useNavigate } from "@tanstack/react-router";
import {
	Bot,
	LayoutDashboard,
	LogOut,
	Logs,
	Menu,
	Server,
	Settings,
	Sparkles,
	X,
} from "lucide-react";
import { type ReactNode, useState } from "react";

import { Button } from "#/components/ui/button";
import { authClient } from "#/lib/auth-client";
import { cn } from "#/lib/utils";

const appNavigation = [
	{ to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
	{ to: "/servers", label: "Servers", icon: Server },
	{ to: "/ai-provider", label: "AI provider", icon: Sparkles },
	{ to: "/telegram", label: "Telegram", icon: Bot },
	{ to: "/logs", label: "Logs", icon: Logs },
	{ to: "/settings", label: "Settings", icon: Settings },
] as const;

type AppShellProps = {
	userEmail: string;
	title: string;
	description: string;
	actions?: ReactNode;
	children: ReactNode;
};

export function AppShell({
	actions,
	children,
	description,
	title,
	userEmail,
}: AppShellProps) {
	const navigate = useNavigate();
	const [isSidebarOpen, setIsSidebarOpen] = useState(false);

	async function handleLogout() {
		await authClient.signOut();
		await navigate({ to: "/login" });
	}

	return (
		<main className="w-full max-w-none px-4 sm:px-6 lg:px-8 pb-10 pt-8 lg:pt-10">
			<div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start">
				<aside className="space-y-4 lg:sticky lg:top-24">
					<div className="flex justify-end gap-3 lg:hidden">
						<Button
							type="button"
							variant="secondary"
							size="sm"
							onClick={() => {
								void handleLogout();
							}}
						>
							<LogOut className="h-4 w-4" aria-hidden="true" />
							<span>Log out</span>
						</Button>
						<Button
							type="button"
							variant="secondary"
							size="sm"
							onClick={() => setIsSidebarOpen((open) => !open)}
							aria-expanded={isSidebarOpen}
							aria-controls="sidebar-nav"
						>
							{isSidebarOpen ? (
								<X className="h-4 w-4" aria-hidden="true" />
							) : (
								<Menu className="h-4 w-4" aria-hidden="true" />
							)}
							<span>{isSidebarOpen ? "Close" : "Menu"}</span>
						</Button>
					</div>

					<div
						id="sidebar-nav"
						className={cn(
							"island-shell overflow-hidden rounded-[2rem] p-4",
							isSidebarOpen ? "block" : "hidden lg:block",
						)}
					>
						<nav className="space-y-1.5" aria-label="Sidebar">
							{appNavigation.map(({ icon: Icon, label, to }) => (
								<Link
									key={to}
									to={to}
									onClick={() => setIsSidebarOpen(false)}
									className="dashboard-nav-link"
									activeProps={{ className: "dashboard-nav-link is-active" }}
								>
									<Icon className="h-4 w-4" aria-hidden="true" />
									<span>{label}</span>
								</Link>
							))}
						</nav>

						<div className="mt-6 rounded-[1.5rem] border border-[var(--chip-line)] bg-[var(--chip-bg)] p-4">
							<div className="flex items-center justify-between gap-3">
								<div className="min-w-0 flex-1">
									<p className="island-kicker mb-1">Signed In</p>
									<p
										className="truncate text-sm font-medium text-[var(--sea-ink)]"
										title={userEmail}
									>
										{userEmail}
									</p>
								</div>
								<Button
									type="button"
									variant="ghost"
									size="icon"
									className="hidden h-8 w-8 shrink-0 text-[var(--sea-ink-soft)] lg:inline-flex hover:bg-[var(--chip-line)] hover:text-[var(--sea-ink)]"
									onClick={() => {
										void handleLogout();
									}}
									aria-label="Log out"
								>
									<LogOut className="h-4 w-4" aria-hidden="true" />
								</Button>
							</div>
						</div>
					</div>
				</aside>

				<section className="space-y-6 min-w-0">
					<div className="island-shell rounded-[2rem] px-6 py-6 sm:px-8">
						<div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
							<div className="min-w-0">
								<h1 className="display-title m-0 text-3xl font-bold tracking-tight text-[var(--sea-ink)] sm:text-4xl">
									{title}
								</h1>
								<p className="mt-3 max-w-2xl text-sm text-[var(--sea-ink-soft)] sm:text-base">
									{description}
								</p>
							</div>

							{actions ? (
								<div className="flex flex-wrap items-center gap-3 lg:justify-end">
									{actions}
								</div>
							) : null}
						</div>
					</div>

					<div>{children}</div>
				</section>
			</div>
		</main>
	);
}
