import { getRouteApi } from "@tanstack/react-router";

import { AppShell } from "#/features/dashboard/app-shell";
import { ServerInstallProgress } from "#/features/servers/install-progress";

const serverInstallRouteApi = getRouteApi("/servers/$id_/install");

export function ServerInstallPage() {
	const { session } = serverInstallRouteApi.useRouteContext();
	const { id } = serverInstallRouteApi.useParams();
	const navigate = serverInstallRouteApi.useNavigate();

	return (
		<AppShell
			userEmail={session.user.email}
			title="Install progress"
			description="Live install log for this server. Progress is saved, so you can leave and come back."
		>
			<ServerInstallProgress
				key={id}
				serverId={id}
				onGoToDashboard={() => {
					void navigate({ to: "/dashboard" });
				}}
			/>
		</AppShell>
	);
}
