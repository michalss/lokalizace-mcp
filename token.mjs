/**
 * Uložení tokenů a přihlášení pro MCP server (jde do veřejné distribuce).
 * Podepisování tokenů pro vývoj je zvlášť v dev-token.mjs, které se nedistribuuje.
 */
import { readFileSync, writeFileSync, existsSync, chmodSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
export const USER_AGENT = 'lokalizace-mcp/1.0';
export const MCP_ENV_PATH = join(HERE, '.env');

/** Nastaví (nebo přidá) proměnné v mcp/.env. */
export function saveEnvVars(vars, file = MCP_ENV_PATH) {
	let env = existsSync(file) ? readFileSync(file, 'utf8') : '';
	for (const [name, value] of Object.entries(vars)) {
		const line = `${name}=${value ?? ''}`;
		const re = new RegExp(`^${name}=.*$`, 'm');
		env = re.test(env) ? env.replace(re, line) : `${env.trimEnd()}\n${line}\n`;
	}
	// Soubor drží přihlašovací tokeny – čitelný jen pro vlastníka (na Windows bez efektu)
	writeFileSync(file, env, { mode: 0o600 });
	try {
		chmodSync(file, 0o600);
	} catch {
		// souborový systém práva nepodporuje
	}
}

/** Načte KEY=value z .env souboru do process.env (existující proměnné nepřepisuje). */
export function loadDotEnv(file = MCP_ENV_PATH) {
	if (!existsSync(file)) return;
	for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
		const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
		if (!m || process.env[m[1]] !== undefined) continue;
		process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
	}
}

/**
 * Adresa webu z LOKALIZACE_URL. Jen https – přes http by token i heslo šly sítí
 * nešifrovaně (výjimka: localhost pro vývoj).
 */
export function resolveBaseUrl(raw = process.env.LOKALIZACE_URL) {
	let url;
	try {
		url = new URL((raw || 'https://lokalizace.net').replace(/\/+$/, ''));
	} catch {
		throw new Error(`LOKALIZACE_URL není platná adresa (nastaveno: ${raw}). Opravte ji v mcp/.env.`);
	}
	const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
	if (url.protocol !== 'https:' && !(url.protocol === 'http:' && isLocal)) {
		throw new Error(
			`LOKALIZACE_URL musí začínat https:// (nastaveno: ${url.origin}). Opravte ji v mcp/.env.`
		);
	}
	return url.origin;
}

/** POST na API s JSON tělem; vrací { ok, status, data }. */
export async function apiPost(apiUrl, path, body) {
	let res;
	try {
		res = await fetch(`${apiUrl}${path}`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json', 'User-Agent': USER_AGENT },
			body: JSON.stringify(body),
			// přesměrování by heslo nebo refresh token poslalo na jiný server
			redirect: 'error'
		});
	} catch (err) {
		const reason = err?.cause?.message ?? err?.message ?? 'neznámá chyba';
		return {
			ok: false,
			status: 0,
			data: {
				error: `Server nejde zastihnout nebo přesměrovává jinam (${reason}). Zkontrolujte LOKALIZACE_URL.`
			}
		};
	}
	const data = await res.json().catch(() => ({}));
	return { ok: res.ok, status: res.status, data };
}
