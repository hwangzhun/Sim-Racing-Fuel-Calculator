import { defineConfig } from 'vite';
import { paths, origin, render } from './scripts/pages.mjs';
import { cpSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';

export default defineConfig({
	plugins: [{
		name: 'localized-pages',
		apply: 'serve',
		transformIndexHtml(html, ctx) {
			const path = (ctx.originalUrl || ctx.path).split('?')[0].replace(/index\.html$/, '');
			return render(html, paths.includes(path) ? path : '/');
		},
	}, {
		name: 'analytics-ids',
		transformIndexHtml() {
			const id = process.env.UMAMI_WEBSITE_ID?.trim();
			const ga4 = process.env.GA4_MEASUREMENT_ID?.trim();
			const tags = [];
			if (id) tags.push({ tag: 'meta', attrs: { name: 'umami-website-id', content: id } });
			if (ga4 && /^G-[A-Z0-9]+$/.test(ga4)) {
				tags.push({ tag: 'meta', attrs: { name: 'ga4-measurement-id', content: ga4 } });
			} else if (ga4) {
				console.warn('Invalid GA4_MEASUREMENT_ID. Expected G- followed by letters or digits. GA4 disabled.');
			}
			const gtm = process.env.GTM_CONTAINER_ID?.trim();
			if (gtm && /^GTM-[A-Z0-9]+$/.test(gtm)) {
				tags.push({ tag: 'meta', attrs: { name: 'gtm-container-id', content: gtm } });
			} else if (gtm) {
				console.warn('Invalid GTM_CONTAINER_ID. Expected GTM- followed by letters or digits. GTM disabled.');
			}
			return tags;
		},
	}, {
		name: 'copy-static-files',
		apply: 'build',
		closeBundle() {
			const template = readFileSync('dist/index.html', 'utf8');
			for (const path of paths) {
				mkdirSync('dist' + path, { recursive:true });
				writeFileSync('dist' + path + 'index.html', render(template,path));
			}
			writeFileSync('dist/robots.txt', 'User-agent: *\nAllow: /\n\nSitemap: ' + origin + '/sitemap.xml\n');
			writeFileSync('dist/sitemap.xml', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
				paths.map(path => '<url><loc>' + origin + path + '</loc></url>').join('\n') + '\n</urlset>\n');
			for (const file of ['labels.js', 'script.js', 'strategy.js', 'site.webmanifest', 'favicon.ico', 'icon/generated']) {
				cpSync(new URL(file, import.meta.url), new URL('dist/' + file, import.meta.url), { recursive: true });
			}
		},
	}],
	base: '/',
	build: {
		outDir: 'dist',
		emptyOutDir: true,
	},
});
