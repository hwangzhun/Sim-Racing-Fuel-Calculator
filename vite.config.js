import { defineConfig } from 'vite';
import { cpSync } from 'node:fs';

export default defineConfig({
	plugins: [{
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
