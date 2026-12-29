import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { paths, render, origin } from './scripts/pages.mjs';

const template = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
for (const path of paths) {
	test('Static HTML and navigation for ' + path, () => {
		const html = render(template, path);
		const home = path.startsWith('/en/') ? '/en/' : '/';
		const guide = path.endsWith('/about/');
		assert.ok(html.includes('rel="canonical" href="' + origin + path + '"'));
		assert.match(html, /<meta name="description" content="[^"]+"/);
		assert.equal(html.match(/<h1[ >]/g).length, 1);
		assert.match(html, /<h1[^>]*>[^<]+<\/h1>/);
		for (const prefix of ['/', '/en/']) {
			assert.ok(html.includes('rel="alternate" hreflang="' + (prefix === '/' ? 'zh-CN' : 'en') +
				'" href="' + origin + prefix + (guide ? 'about/' : '') + '"'));
		}
		const schema = JSON.parse(html.match(/id="schema"[^>]*>(.*?)<\/script>/)[1]);
		assert.equal(schema.url, origin + path);
		assert.equal(schema['@type'], guide ? 'AboutPage' : 'WebApplication');
		if (guide) {
			assert.ok(html.includes('class="returnLink" href="' + home + '"'));
			assert.match(html, /<details><summary>/);
			assert.doesNotMatch(html, /id="calculator"/);
		} else {
			assert.ok(html.includes('id="aboutTab" href="' + home + 'about/"'));
			assert.doesNotMatch(html, /<details><summary>/);
			assert.match(html, /id="inputsHeader">[^<]+</);
		}
	});
}
