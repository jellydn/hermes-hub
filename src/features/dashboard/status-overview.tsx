import { LoaderCircle, RefreshCcw, TriangleAlert } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";

import { AlertPanel } from "#/components/ui/alert-panel";
import { alertPanelClass } from "#/components/ui/alert-panel-class";
import { Button } from "#/components/ui/button";

import type {
	DashboardProviderSummary,
	DashboardStatusSnapshot,
	DashboardTelegramSummary,
	DashboardVpsSummary,
} from "#/lib/dashboard-status";
import { formatModelAccessProviderLabel } from "#/lib/provider-labels";
import { useMountEffect } from "#/lib/use-mount-effect";
import { maskHost } from "#/lib/utils";

type FetchState = "idle" | "loading" | "refreshing" | "error";

const DEFAULT_POLL_INTERVAL_MS = 30_000;
const MAX_POLL_INTERVAL_MS = 120_000;
const MAX_CONSECUTIVE_FAILURES = 3;

function useDashboardPolling(initialStatus: DashboardStatusSnapshot | null) {
	const [snapshot, setSnapshot] = useState(initialStatus);
	const [fetchState, setFetchState] = useState<FetchState>(
		initialStatus ? "idle" : "loading",
	);
	const [fetchError, setFetchError] = useState<string | null>(null);
	const [pollingPaused, setPollingPaused] = useState(false);
	const requestCounterRef = useRef(0);
	const snapshotRef = useRef(initialStatus);
	const pollTimeoutRef = useRef<number | null>(null);
	const nextPollDelayRef = useRef(DEFAULT_POLL_INTERVAL_MS);
	const consecutiveFailureCountRef = useRef(0);
	const pollingPausedRef = useRef(false);

	function clearScheduledPoll() {
		if (pollTimeoutRef.current !== null) {
			window.clearTimeout(pollTimeoutRef.current);
			pollTimeoutRef.current = null;
		}
	}

	function scheduleNextPoll(delayMs: number) {
		if (pollingPausedRef.current) {
			return;
		}

		clearScheduledPoll();
		pollTimeoutRef.current = window.setTimeout(() => {
			void refreshStatus({ background: true });
		}, delayMs);
	}

	async function refreshStatus(options?: {
		background?: boolean;
		manualRetry?: boolean;
	}) {
		const requestId = requestCounterRef.current + 1;
		const isBackgroundRefresh = options?.background ?? false;
		const isManualRetry = options?.manualRetry ?? false;
		const wasPollingPaused = pollingPausedRef.current;
		requestCounterRef.current = requestId;
		setFetchError(null);
		setFetchState(
			isBackgroundRefresh && snapshotRef.current ? "refreshing" : "loading",
		);

		try {
			const response = await fetch("/api/dashboard/status", {
				method: "GET",
				headers: { accept: "application/json" },
			});
			const payload = (await response.json().catch(() => null)) as {
				error?: string;
				dashboard?: DashboardStatusSnapshot;
			} | null;

			if (!response.ok || !payload?.dashboard) {
				throw new Error(
					payload?.error ?? "Unable to refresh dashboard status.",
				);
			}

			if (requestCounterRef.current !== requestId) {
				return;
			}

			snapshotRef.current = payload.dashboard;
			setSnapshot(payload.dashboard);
			setFetchState("idle");
			consecutiveFailureCountRef.current = 0;
			nextPollDelayRef.current = DEFAULT_POLL_INTERVAL_MS;
			pollingPausedRef.current = false;
			setPollingPaused(false);
			scheduleNextPoll(DEFAULT_POLL_INTERVAL_MS);
		} catch (error) {
			if (requestCounterRef.current !== requestId) {
				return;
			}

			const message =
				error instanceof Error
					? error.message
					: "Unable to refresh dashboard status.";

			setFetchError(message);
			setFetchState("error");

			if (wasPollingPaused || isManualRetry) {
				pollingPausedRef.current = true;
				setPollingPaused(true);
				clearScheduledPoll();
				return;
			}

			consecutiveFailureCountRef.current += 1;
			if (consecutiveFailureCountRef.current >= MAX_CONSECUTIVE_FAILURES) {
				pollingPausedRef.current = true;
				setPollingPaused(true);
				clearScheduledPoll();
				return;
			}

			nextPollDelayRef.current = Math.min(
				nextPollDelayRef.current * 2,
				MAX_POLL_INTERVAL_MS,
			);
			scheduleNextPoll(nextPollDelayRef.current);
		}
	}

	function handleManualRetry() {
		clearScheduledPoll();
		void refreshStatus({ manualRetry: true });
	}

	useMountEffect(() => {
		if (initialStatus) {
			scheduleNextPoll(DEFAULT_POLL_INTERVAL_MS);
		} else {
			void refreshStatus();
		}

		return () => {
			clearScheduledPoll();
		};
	});

	return {
		snapshot,
		fetchState,
		fetchError,
		pollingPaused,
		refreshStatus,
		handleManualRetry,
	};
}

type DashboardStatusOverviewProps = {
	initialStatus: DashboardStatusSnapshot | null;
};

export function DashboardStatusOverview({
	initialStatus,
}: DashboardStatusOverviewProps) {
	const {
		snapshot,
		fetchState,
		fetchError,
		pollingPaused,
		refreshStatus,
		handleManualRetry,
	} = useDashboardPolling(initialStatus);

	const showLoadingSkeleton = !snapshot && fetchState === "loading";
	const showCardErrors = !snapshot && fetchState === "error";

	return (
		<section className="space-y-6" aria-label="Dashboard status overview">
			<section
				className="island-shell rounded-[2rem] px-6 py-8 sm:px-8"
				aria-live="polite"
				aria-atomic="true"
			>
				<div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
					<div>
						<h2 className="display-title mb-3 text-3xl font-bold tracking-tight text-[var(--sea-ink)] sm:text-4xl">
							{snapshot?.server?.label ?? "No VPS connected"}
						</h2>
						<p className="m-0 max-w-2xl text-sm text-[var(--sea-ink-soft)] sm:text-base">
							{snapshot?.server
								? `${maskHost(snapshot.server.host)}${
										snapshot.server.osName
											? ` · ${snapshot.server.osName}${
													snapshot.server.osVersion
														? ` ${snapshot.server.osVersion}`
														: ""
												}`
											: ""
									}`
								: "Connect a VPS and HermesHub installs Hermes on it and keeps watch."}
						</p>
						{snapshot?.server?.supportLevel === "untested" ? (
							<AlertPanel
								tone="warning"
								className="mt-3 px-4 py-2"
								LeadingIcon={TriangleAlert}
								leadingIconClassName="h-4 w-4 shrink-0"
							>
								This OS is not officially supported. Hermes runs via Docker but
								some features may not work.
							</AlertPanel>
						) : null}
					</div>
					<div className="flex flex-wrap items-center gap-3">
						<Button asChild>
							<a href="/servers">
								{snapshot?.serverCount
									? `View ${snapshot.serverCount} server${
											snapshot.serverCount === 1 ? "" : "s"
										}`
									: "Connect a VPS"}
							</a>
						</Button>
						<Button
							type="button"
							variant="secondary"
							onClick={() => {
								if (pollingPaused) {
									handleManualRetry();
									return;
								}

								void refreshStatus();
							}}
							disabled={fetchState === "loading" || fetchState === "refreshing"}
							aria-live="polite"
						>
							{fetchState === "loading" || fetchState === "refreshing" ? (
								<LoaderCircle
									className="h-4 w-4 animate-spin"
									aria-hidden="true"
								/>
							) : (
								<RefreshCcw className="h-4 w-4" aria-hidden="true" />
							)}
							<span>Refresh now</span>
						</Button>
						{snapshot ? (
							<p className="m-0 text-sm text-[var(--sea-ink-soft)] tabular-nums">
								Updated {formatRelativeTimestamp(snapshot.generatedAt)}
							</p>
						) : null}
					</div>
				</div>
			</section>

			{pollingPaused ? (
				<section
					className={alertPanelClass(
						"error",
						"flex flex-col items-start justify-between gap-4 px-4 py-3 text-sm sm:flex-row sm:items-center",
					)}
					role="alert"
					aria-live="assertive"
				>
					<div className="flex items-center gap-2 text-[var(--alert-error-fg)]">
						<TriangleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
						<span>
							Connection lost. Automatic updates are paused until you retry.
						</span>
					</div>
					<Button type="button" variant="secondary" onClick={handleManualRetry}>
						Retry
					</Button>
				</section>
			) : null}

			{showLoadingSkeleton ? <DashboardSkeletonGrid /> : null}

			{showCardErrors && !pollingPaused ? (
				<section
					className={alertPanelClass(
						"error",
						"flex flex-col items-start justify-between gap-4 px-4 py-3 text-sm sm:flex-row sm:items-center",
					)}
					role="alert"
				>
					<span className="text-[var(--alert-error-fg)]">
						Status not loaded. {fetchError}
					</span>
					<Button
						type="button"
						variant="secondary"
						onClick={() => {
							void refreshStatus();
						}}
					>
						Retry
					</Button>
				</section>
			) : null}

			{snapshot ? (
				<>
					{fetchError ? (
						<output
							className={alertPanelClass("warning", "block")}
							aria-live="polite"
						>
							The latest refresh failed, so these cards may be stale.{" "}
							{fetchError}
						</output>
					) : null}

					<section className="grid gap-4 md:grid-cols-2">
						<StatusCard
							label="Agent status"
							title={snapshot.agent.status === "online" ? "Online" : "Offline"}
							detail={snapshot.agent.detail}
							meta={
								snapshot.agent.updatedAt
									? `Updated ${formatRelativeTimestamp(
											snapshot.agent.updatedAt,
										)}`
									: undefined
							}
						/>
						<VpsHealthCard
							vps={snapshot.vps}
							onRetry={() => void refreshStatus()}
						/>
						<ProviderCard provider={snapshot.provider} />
						<TelegramCard telegram={snapshot.telegram} />
					</section>
				</>
			) : null}
		</section>
	);
}

function ProviderCard({ provider }: { provider: DashboardProviderSummary }) {
	return (
		<StatusCard
			label="AI provider"
			title={formatDashboardProviderLabel(provider.provider)}
			detail={provider.detail}
			meta={provider.model ? `Model: ${provider.model}` : undefined}
		/>
	);
}

function TelegramCard({ telegram }: { telegram: DashboardTelegramSummary }) {
	return (
		<StatusCard
			label="Telegram"
			title={telegram.botUsername ? `@${telegram.botUsername}` : "Disconnected"}
			detail={telegram.detail}
		/>
	);
}

function VpsHealthCard({
	onRetry,
	vps,
}: {
	onRetry: () => void;
	vps: DashboardVpsSummary;
}) {
	if (vps.status === "error") {
		return (
			<StatusCard
				label="VPS health"
				title="Metrics unavailable"
				detail={vps.error ?? vps.detail}
			>
				<Button
					type="button"
					variant="secondary"
					className="mt-4 self-start"
					onClick={onRetry}
				>
					<RefreshCcw className="h-4 w-4" aria-hidden="true" />
					<span>Retry</span>
				</Button>
			</StatusCard>
		);
	}

	if (vps.status === "disconnected") {
		return (
			<StatusCard
				label="VPS health"
				title="Not connected"
				detail={vps.detail}
			/>
		);
	}

	return (
		<StatusCard
			label="VPS health"
			title={vps.status === "warning" ? "Watch closely" : "Healthy"}
			detail={vps.detail}
			meta={[
				vps.uptime,
				vps.updatedAt
					? `Updated ${formatRelativeTimestamp(vps.updatedAt)}`
					: "Waiting for live check",
			]
				.filter(Boolean)
				.join(", ")}
		>
			<dl className="mt-4 mb-0 grid grid-cols-3 gap-2">
				<MetricStat label="CPU" value={formatPercent(vps.cpu)} />
				<MetricStat label="Memory" value={formatPercent(vps.memory)} />
				<MetricStat label="Disk" value={formatPercent(vps.disk)} />
			</dl>
		</StatusCard>
	);
}

function StatusCard({
	children,
	detail,
	label,
	meta,
	title,
}: {
	children?: ReactNode;
	detail: string;
	label: string;
	meta?: string;
	title: string;
}) {
	return (
		<article className="island-shell flex flex-col rounded-[2rem] p-5">
			<p className="island-kicker mb-2">{label}</p>
			<h2 className="m-0 text-lg font-semibold text-[var(--sea-ink)]">
				{title}
			</h2>
			<p className="mt-2 mb-0 text-sm text-[var(--sea-ink-soft)]">{detail}</p>
			{children}
			{meta ? (
				<p className="mt-4 mb-0 text-sm text-[var(--sea-ink-soft)] tabular-nums">
					{meta}
				</p>
			) : null}
		</article>
	);
}

const dashboardSkeletonCards = [
	"agent",
	"vps",
	"provider",
	"telegram",
] as const;

function DashboardSkeletonGrid() {
	return (
		<section
			className="grid gap-4 md:grid-cols-2"
			aria-label="Loading dashboard status"
		>
			{dashboardSkeletonCards.map((card) => (
				<article key={card} className="island-shell rounded-[2rem] p-5">
					<div className="animate-pulse space-y-3">
						<div className="h-3 w-20 rounded-full bg-[var(--chip-bg)]" />
						<div className="h-6 w-36 rounded-full bg-[var(--chip-bg)]" />
						<div className="h-4 w-full rounded-full bg-[var(--chip-bg)]" />
						<div className="h-4 w-2/3 rounded-full bg-[var(--chip-bg)]" />
					</div>
				</article>
			))}
		</section>
	);
}

function MetricStat({ label, value }: { label: string; value: string }) {
	return (
		<div className="rounded-xl border border-[var(--chip-line)] bg-[var(--chip-bg)] px-3 py-3">
			<dt className="text-xs font-medium text-[var(--sea-ink-soft)]">
				{label}
			</dt>
			<dd className="m-0 mt-1 text-xl font-semibold text-[var(--sea-ink)] tabular-nums">
				{value}
			</dd>
		</div>
	);
}

function formatPercent(value: number | null) {
	return value === null ? "--" : `${value}%`;
}

function formatRelativeTimestamp(timestamp: string) {
	const parsed = new Date(timestamp);
	if (Number.isNaN(parsed.getTime())) {
		return timestamp;
	}

	return parsed.toLocaleTimeString([], {
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit",
	});
}

function formatDashboardProviderLabel(
	provider: DashboardProviderSummary["provider"],
) {
	if (!provider) {
		return "Disconnected";
	}

	return formatModelAccessProviderLabel(provider);
}
