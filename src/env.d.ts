type Runtime = import("@astrojs/cloudflare").Runtime<Env>;

declare namespace App {
	interface Locals extends Runtime {}
}

// Secrets (set with `wrangler secret put`, locally in .dev.vars). Not in wrangler.jsonc, so not generated.
declare namespace Cloudflare {
	interface Env {
		DISCOURSE_API_KEY?: string;
		DISCOURSE_CONNECT_SECRET?: string;
	}
}
