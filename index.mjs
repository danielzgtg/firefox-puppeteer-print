#!/usr/bin/env node

// firefox-puppeteer-print
// Prints URLs or paths to PDF using Puppeteer on Firefox
// Usage: firefox-puppeteer-print [ ./relative/path | /absolute/path | https://example.com ] output.pdf

// Also see:
// - https://github.com/JarvusInnovations/puppeteer-cli
//   - But no Firefox
// - https://bugzilla.mozilla.org/show_bug.cgi?id=1407238#c24
//   - But complex, needs s/product/browser/, and doesn't set baseUrl

// There will not be more config/options as the goal is a *minimal* wrapper to call from bash.
// If need be, use puppteer in Node.js directly or perhaps puppeteer-cli with PUPPETEER_PRODUCT=firefox

import { dirname } from "path";
import { stat } from "fs/promises";
import { launch } from "puppeteer-core"; // Lightweight
import { pathToFileURL } from "url";
import which from "which";

const DEBUG = false;
const { argv: [, , url_raw, path, ...extra_args] } = process;

function parseUrl(url_raw) {
	if (/^\.?\/./.test(url_raw)) return pathToFileURL(url_raw);
	if (!/^https?:\/\/./.test(url_raw)) {
		// For safety, not guessing whether "a.b" is a URL or relative path
		console.error("URLs must include the https:// and relative paths must include the ./");
		return;
	}
	return url_raw;
}

async function main() {
	if (extra_args.length || !url_raw || !path) {
		console.error("Usage: firefox-puppeteer-print [ ./relative/path | /absolute/path | https://example.com ] output.pdf")
		return;
	}
	const url = parseUrl(url_raw);
	if (!url) return;
	if (!(await stat(dirname(path))).isDirectory()) {
		console.error("Output is to nonexistent directory");
		return;
	}

	const executablePath = await which("firefox");
	const browser = await launch({
		browser: "firefox",
		executablePath,
		headless: !DEBUG,
	});

	const page = await browser.newPage();
	await page.goto(url, {
		waitUntil: 'domcontentloaded',
	});
	await page.pdf({
		path,
		format: 'letter',
	});

	if (DEBUG) {
		await new Promise(resolve => setTimeout(resolve, 5000));
	}
	await browser.close();
}
main();
