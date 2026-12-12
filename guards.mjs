/**
 * Bezpečnostní kontroly MCP klienta – samostatně, aby šly otestovat
 * (tests/mcp-guards.test.ts). Jde do veřejné distribuce.
 */
import { extname, resolve as resolvePath } from 'node:path';

export const ARCHIVE_EXTENSIONS = ['.zip', '.rar', '.7z'];
export const UPLOAD_EXTENSIONS = [...ARCHIVE_EXTENSIONS, '.png', '.jpg', '.jpeg', '.webp', '.gif'];
/** MIME podle přípony – server kontroluje typ souboru (např. obrázky). */
export const MIME_TYPES = {
	'.zip': 'application/zip',
	'.rar': 'application/vnd.rar',
	'.7z': 'application/x-7z-compressed',
	'.png': 'image/png',
	'.jpg': 'image/jpeg',
	'.jpeg': 'image/jpeg',
	'.webp': 'image/webp',
	'.gif': 'image/gif'
};

/**
 * Lokální soubor smí odejít na server jen s povolenou příponou a mimo skryté
 * soubory/složky – nástroje volá model a text z API (prompt injection) by ho
 * jinak mohl přimět odeslat třeba .env s hesly.
 */
export function assertUploadable(path, allowed = UPLOAD_EXTENSIONS) {
	// Síťová cesta (\\\\server\\sdílení, //server/…) by při čtení otevřela spojení na cizí
	// server a na Windows mu poslala přihlašovací hash uživatele
	if (typeof path !== 'string' || /^[\\/]{2}/.test(path) || path.includes('\0'))
		throw new Error('Nahrát jde jen soubor z místního disku');
	const parts = resolvePath(path).split(/[\\/]/);
	if (parts.some((p) => p.startsWith('.') && p !== '.' && p !== '..'))
		throw new Error('Skryté soubory a složky (začínající tečkou) nejde nahrát');
	if (!allowed.includes(extname(path).toLowerCase()))
		throw new Error(`Nahrát jde jen soubor s příponou ${allowed.join(', ')}`);
	return path;
}

/**
 * Cesta pro api_request musí po normalizaci (i %2e%2e → ..) zůstat pod /api/ tohoto
 * webu a nesmí mířit na přihlašovací endpointy – k tokenům se model nemá dostat.
 */
export function assertApiPath(apiUrl, path) {
	if (typeof path !== 'string') throw new Error('Neplatná cesta');
	if (/[\\?#]|\/\//.test(path) || /%2f|%5c/i.test(path)) throw new Error('Neplatná cesta');
	const base = new URL(apiUrl);
	const url = new URL(`${apiUrl}${path}`);
	if (url.origin !== base.origin || !url.pathname.startsWith('/api/'))
		throw new Error('Neplatná cesta');
	if (/^\/api\/auth(\/|$)/i.test(url.pathname))
		throw new Error('Přihlašovací endpointy nejdou volat přes api_request');
}
