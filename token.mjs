/**
 * Práce s JWT tokeny pro MCP server i scripts/generate-jwt.mjs (jedna implementace).
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SignJWT } from 'jose';

const HERE = dirname(fileURLToPath(import.meta.url));
export const USER_AGENT = 'lokalizace-mcp/1.0';
export const MCP_ENV_PATH = join(HERE, '.env');
const PROJECT_ENV_PATH = join(HERE, '..', '.env');

function readEnvVar(file, name) {
	if (!existsSync(file)) return null;
	const m = readFileSync(file, 'utf8').match(new RegExp(`^${name}\\s*=\\s*(.*)$`, 'm'));
	return m ? m[1].trim().replace(/^(['"])(.*)\1$/, '$2') : null;
}

/** Tajemství z LOKALIZACE_JWT_SECRET, jinak JWT_SECRET z .env projektu. */
export function findJwtSecret() {
	return process.env.LOKALIZACE_JWT_SECRET || readEnvVar(PROJECT_ENV_PATH, 'JWT_SECRET');
}

/**
 * Podepíše access token ve stejném formátu jako POST /api/auth/login.
 * `tokenVersion` musí odpovídat user.token_version, jinak server token odmítne.
 */
export async function signToken({ userId, username, role, tokenVersion = 0 }, expiresIn = '30d') {
	const secret = findJwtSecret();
	if (!secret) throw new Error('Chybí JWT_SECRET (v .env projektu nebo LOKALIZACE_JWT_SECRET)');
	return new SignJWT({
		userId: Number(userId),
		username,
		role,
		tv: Number(tokenVersion),
		typ: 'access'
	})
		.setProtectedHeader({ alg: 'HS256' })
		.setIssuedAt()
		.setExpirationTime(expiresIn)
		.sign(new TextEncoder().encode(secret));
}

/** Nastaví (nebo přidá) proměnné v mcp/.env. */
export function saveEnvVars(vars, file = MCP_ENV_PATH) {
	let env = existsSync(file) ? readFileSync(file, 'utf8') : '';
	for (const [name, value] of Object.entries(vars)) {
		const line = `${name}=${value ?? ''}`;
		const re = new RegExp(`^${name}=.*$`, 'm');
		env = re.test(env) ? env.replace(re, line) : `${env.trimEnd()}\n${line}\n`;
	}
	writeFileSync(file, env);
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

/** POST na API s JSON tělem; vrací { ok, status, data }. */
export async function apiPost(apiUrl, path, body) {
	const res = await fetch(`${apiUrl}${path}`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json', 'User-Agent': USER_AGENT },
		body: JSON.stringify(body)
	});
	const data = await res.json().catch(() => ({}));
	return { ok: res.ok, status: res.status, data };
}
