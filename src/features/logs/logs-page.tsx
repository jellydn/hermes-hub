import { getRouteApi } from "@tanstack/react-router";

import { AppShell } from "#/features/dashboard/app-shell";
import { LogsViewer } from "#/features/logs/logs-viewer";

const logsRouteApi = getRouteApi("/logs");

export function LogsPage() {
	const { logs, session } = logsRouteApi.useRouteContext();

	return (
		<AppShell
			userEmail={session.user.email}
			title="Logs"
			description="Install output and the results of recent restarts and updates. Export them as a file."
		>
			<LogsViewer initialLogs={logs ?? { installLogs: [], actionLogs: [] }} />
		</AppShell>
	);
}
