import { isValidModelString } from "./ai-providers";

export type UserSubscriptionId =
	| "chatgpt"
	| "mimo"
	| "commandcode"
	| "opencode-go";

export const FUTURE_USER_SUBSCRIPTION_IDS = ["github-copilot"] as const;
export type FutureUserSubscriptionId =
	(typeof FUTURE_USER_SUBSCRIPTION_IDS)[number];

export const LEGACY_CODEX_PROVIDER_ID = "openai-codex" as const;

export type SubscriptionDeployEnvConfig = {
	apiKeyEnvVar: string;
	/** Omitted when the Hermes provider must choose its own endpoint. */
	baseUrlEnvVar?: string;
};

type BaseSubscriptionOption = {
	id: UserSubscriptionId;
	label: string;
	description: string;
	models: readonly string[];
	defaultModel: string;
	authMode: string;
	hermesProviderId: string;
	supportsConnectionTest: boolean;
};

export type OAuthSubscriptionOption = BaseSubscriptionOption & {
	credentialKind: "oauth";
};

export type CredentialSubscriptionOption = BaseSubscriptionOption & {
	credentialKind: "api-key";
	storageProviderId: string;
	apiKeyPlaceholder: string;
	defaultBaseUrl: string;
	deployEnv: SubscriptionDeployEnvConfig;
};

export type UserSubscriptionOption =
	| OAuthSubscriptionOption
	| CredentialSubscriptionOption;

export const userSubscriptionOptions: readonly UserSubscriptionOption[] = [
	{
		id: "chatgpt",
		label: "ChatGPT",
		description:
			"Use ChatGPT subscription models via Codex OAuth on your deployed Hermes server.",
		hermesProviderId: LEGACY_CODEX_PROVIDER_ID,
		authMode: "chatgpt",
		credentialKind: "oauth",
		supportsConnectionTest: false,
		models: [
			"gpt-6.2-astra",
			"gpt-6.2-sol",
			"gpt-6.1-sol",
			"gpt-6.1-terra",
			"gpt-6-astra",
			"gpt-6-luna",
			"gpt-5.6-sol",
			"gpt-5.6-terra",
			"gpt-5.6-luna",
			"gpt-5.3-codex",
			"gpt-5.3-codex-spark",
		],
		defaultModel: "gpt-6.2-sol",
	},
	{
		id: "mimo",
		label: "Xiaomi MiMo Token Plan",
		description:
			"Use MiMo Token Plan with a tp-* API key and the exclusive MiMo base URL.",
		hermesProviderId: "xiaomi",
		authMode: "mimo-token-plan",
		credentialKind: "api-key",
		supportsConnectionTest: true,
		storageProviderId: "mimo",
		apiKeyPlaceholder: "tp-...",
		defaultBaseUrl: "https://token-plan-cn.xiaomimimo.com/v1",
		deployEnv: {
			apiKeyEnvVar: "XIAOMI_API_KEY",
			baseUrlEnvVar: "XIAOMI_BASE_URL",
		},
		models: ["mimo-v2.5-pro", "mimo-v2.5"],
		defaultModel: "mimo-v2.5-pro",
	},
	{
		id: "commandcode",
		label: "Command Code Coding Plan",
		description:
			"Use a Go plan user_* key through Hermes Hub's CLI translation proxy. Provider plan keys can instead use the direct Command Code API provider.",
		hermesProviderId: "custom",
		authMode: "coding-plan",
		credentialKind: "api-key",
		supportsConnectionTest: true,
		storageProviderId: "commandcode",
		apiKeyPlaceholder: "user_...",
		defaultBaseUrl: "https://api.commandcode.ai/provider/v1",
		deployEnv: {
			apiKeyEnvVar: "COMMANDCODE_API_KEY",
			baseUrlEnvVar: "COMMANDCODE_BASE_URL",
		},
		models: [
			"taste-1",
			"deepseek/deepseek-v4-flash",
			"deepseek/deepseek-v4-pro",
			"minimax/minimax-m3",
			"mimo/mimo-v2.5-pro",
			"mimo/mimo-v2.5",
		],
		defaultModel: "deepseek/deepseek-v4-flash",
	},
	{
		id: "opencode-go",
		label: "OpenCode Go",
		description:
			"Use an OpenCode Go plan API key with Hermes' built-in opencode-go provider. Needs Hermes v0.21.6 or later on the server; use Update Hermes if it is older.",
		hermesProviderId: "opencode-go",
		authMode: "go-plan",
		credentialKind: "api-key",
		supportsConnectionTest: true,
		storageProviderId: "opencode-go",
		apiKeyPlaceholder: "oc_sk_...",
		// Used only for the Hub's key check. Hermes picks the relay and API
		// format per model itself, so no base URL is deployed.
		defaultBaseUrl: "https://opencode.ai/inference/go",
		deployEnv: {
			apiKeyEnvVar: "OPENCODE_GO_API_KEY",
		},
		models: [
			"kimi-k3",
			"kimi-k3.1-pro",
			"kimi-k2.7-code",
			"glm-5.3",
			"glm-5.3-flash",
			"deepseek-v4.1-flash",
			"deepseek-v4-pro",
			"qwen4-max",
			"qwen3.8-max",
			"minimax-m3",
			"mimo-v2.6-pro",
		],
		defaultModel: "kimi-k3",
	},
] as const;

export function isUserSubscriptionId(
	value: string,
): value is UserSubscriptionId {
	return userSubscriptionOptions.some((option) => option.id === value);
}

export function isLegacyCodexProviderId(
	value: string,
): value is typeof LEGACY_CODEX_PROVIDER_ID {
	return value === LEGACY_CODEX_PROVIDER_ID;
}

export function getUserSubscriptionOption(subscription: UserSubscriptionId) {
	return (
		userSubscriptionOptions.find((option) => option.id === subscription) ?? null
	);
}

export function getCredentialSubscriptionOption(
	subscription: UserSubscriptionId,
): CredentialSubscriptionOption | null {
	const option = getUserSubscriptionOption(subscription);
	return option?.credentialKind === "api-key" ? option : null;
}

export function getSubscriptionByStorageProviderId(
	storageProviderId: string,
): CredentialSubscriptionOption | null {
	return (
		userSubscriptionOptions.find(
			(option): option is CredentialSubscriptionOption =>
				option.credentialKind === "api-key" &&
				option.storageProviderId === storageProviderId,
		) ?? null
	);
}

export function isSubscriptionStorageProviderId(value: string) {
	return getSubscriptionByStorageProviderId(value) !== null;
}

export function getDefaultSubscriptionModel(subscription: UserSubscriptionId) {
	return getUserSubscriptionOption(subscription)?.defaultModel ?? "";
}

export function getSubscriptionDefaultBaseUrl(
	subscription: UserSubscriptionId,
) {
	return getCredentialSubscriptionOption(subscription)?.defaultBaseUrl ?? "";
}

export function getSubscriptionStorageProviderId(
	subscription: UserSubscriptionId,
) {
	return (
		getCredentialSubscriptionOption(subscription)?.storageProviderId ?? null
	);
}

export function formatUserSubscriptionLabel(subscription: UserSubscriptionId) {
	return getUserSubscriptionOption(subscription)?.label ?? subscription;
}

export function getSubscriptionHermesProviderId(
	subscription: UserSubscriptionId,
) {
	return (
		getUserSubscriptionOption(subscription)?.hermesProviderId ??
		LEGACY_CODEX_PROVIDER_ID
	);
}

export function isValidSubscriptionModel(
	subscription: UserSubscriptionId,
	model: string,
) {
	const option = getUserSubscriptionOption(subscription);
	if (!option || !model) {
		return false;
	}

	// All subscriptions accept custom model IDs. The fixed `models` list is a
	// set of quick-pick suggestions, not a strict allowlist — users can type
	// any valid model string (e.g. a newly released model not yet in the list).
	return isValidModelString(model);
}

export function subscriptionSupportsConnectionTest(
	subscription: UserSubscriptionId,
) {
	return (
		getUserSubscriptionOption(subscription)?.supportsConnectionTest ?? false
	);
}
