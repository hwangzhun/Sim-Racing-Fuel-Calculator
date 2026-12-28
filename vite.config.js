import { defineConfig } from 'vite';
import { cpSync } from 'node:fs';

export default defineConfig({
	plugins: [{
		name: 'umami-website-id',
		transformIndexHtml() {
			const id = process.env.UMAMI_WEBSITE_ID?.trim();
			if (!id) return [];
			return [{ tag: 'meta', attrs: { name: 'umami-website-id', content: id } }];
		},
	}, {
		name: 'copy-static-files',
		closeBundle() {
			for (const file of ['script.js', 'strategy.js', 'site.webmanifest', 'favicon.ico', 'icon/generated']) {
				cpSync(new URL(file, import.meta.url), new URL('dist/' + file, import.meta.url), { recursive: true });
			}
		},
	}],
	base: './',
	build: {
		outDir: 'dist',
		emptyOutDir: true,
	},
});
