import { getRouteApi } from "@tanstack/react-router";

import { AppShell } from "#/features/dashboard/app-shell";
import { DashboardStatusOverview } from "#/features/dashboard/status-overview";

const dashboardRouteApi = getRouteApi("/dashboard");

export function DashboardPage() {
	const { dashboardStatus, session } = dashboardRouteApi.useRouteContext();

	return (
		<AppShell
			userEmail={session.user.email}
			title="Dashboard"
			description="Health of your Hermes agent, VPS, AI provider and Telegram bot."
		>
			<DashboardStatusOverview initialStatus={dashboardStatus ?? null} />
		</AppShell>
	);
}
