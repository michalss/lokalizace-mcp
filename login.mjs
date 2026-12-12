#!/usr/bin/env node
/**
 * Interaktivní přihlášení pro MCP server: zeptá se na jméno a (skryté) heslo,
 * zavolá POST /api/auth/login a tokeny uloží do mcp/.env. Heslo se nikam neukládá.
 *
 * Použití:  cd mcp; npm run login      (nebo: node mcp/login.mjs [username])
 * Odhlášení: npm run logout
 */
import { createInterface } from 'node:readline';
import { apiPost, loadDotEnv, saveEnvVars, MCP_ENV_PATH } from './token.mjs';

loadDotEnv(MCP_ENV_PATH);
const BASE_URL = (process.env.LOKALIZACE_URL || 'https://lokalizace.net').replace(/\/+$/, '');

if (process.argv[2] === '--logout') {
	saveEnvVars({ LOKALIZACE_TOKEN: '', LOKALIZACE_REFRESH_TOKEN: '' });
	console.log(`Tokeny smazány z ${MCP_ENV_PATH}. Restartuj MCP server.`);
	process.exit(0);
}

const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
let hiddenPrompt = null;
const writeOut = rl._writeToOutput.bind(rl);
// U hesla místo znaků vypisovat hvězdičky
rl._writeToOutput = (s) => {
	if (!hiddenPrompt || s.includes(hiddenPrompt) || /[\r\n]/.test(s)) writeOut(s);
	else writeOut('*'.repeat(s.length));
};

// Iterátor řádky bufferuje, takže funguje i vstup z roury
const lines = rl[Symbol.asyncIterator]();

/** Zeptá se na hodnotu; s hidden=true se odpověď nezobrazuje. */
async function ask(question, hidden = false) {
	hiddenPrompt = hidden ? question : null;
	rl.setPrompt(question);
	rl.prompt();
	const { value } = await lines.next();
	return (value ?? '').trim();
}

console.log(`Přihlášení k ${BASE_URL}`);
const username = process.argv[2] || (await ask('Uživatelské jméno: '));
const password = await ask('Heslo: ', true);
rl.close();

const { ok, status, data } = await apiPost(`${BASE_URL}/api`, '/auth/login', { username, password });
// process.exit() po fetch na Windows padá na assertion v libuv → jen exitCode
if (!ok) {
	console.error(`Přihlášení selhalo (${status}): ${data.error ?? 'neznámá chyba'}`);
	process.exitCode = 1;
} else {
	saveEnvVars({ LOKALIZACE_TOKEN: data.accessToken, LOKALIZACE_REFRESH_TOKEN: data.refreshToken });
	console.log(
		`Přihlášen jako ${data.user.username} (role ${data.user.role}). Tokeny uloženy do ${MCP_ENV_PATH}.\n` +
			'Restartuj MCP server (nebo session), aby si je načetl.'
	);
}
