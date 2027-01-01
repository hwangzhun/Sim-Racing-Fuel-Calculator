import translations from '../labels.js';
import { about } from './about.mjs';

const { labels, getBopText } = translations;
export const origin = 'https://fuel.hwangzhun.com';
export const paths = ['/', '/en/', '/about/', '/en/about/'];

function metadata(en, guide) {
	const url = origin + (en ? '/en/' : '/') + (guide ? 'about/' : '');
	const title = guide
		? (en ? 'Sim Racing Fuel Calculator – Guide and FAQ' : '模拟赛车燃油计算器使用教程与常见问题')
		: (en ? 'Sim Racing Fuel Calculator – ACC & iRacing Pit Strategy' : '模拟赛车燃油计算器 - ACC、iRacing 油耗与进站策略');
	const description = guide
		? (en ? 'Learn how to measure fuel per lap, set a reserve and adjust pit strategy during a race with a 32-lap example.' : '从 32 圈比赛示例了解如何测量单圈油耗、设置安全余量、安排进站补油，以及在比赛中重新计算策略。')
		: (en ? 'Free sim racing fuel calculator for ACC, iRacing and AMS2. Plan starting fuel, pit stops, refills and endurance stints.' : '免费模拟赛车燃油计算器，适用于 ACC、iRacing 和 AMS2。根据圈速和油耗规划起跑油量、进站圈数、补油量及耐力赛策略，支持赛中重算。');
	const tags = {
		description, 'og:title':title, 'og:description':description, 'og:url':url,
		'og:locale':en ? 'en_US' : 'zh_CN', 'og:locale:alternate':en ? 'zh_CN' : 'en_US',
		'twitter:title':title, 'twitter:description':description
	};
	const schema = {
		'@context':'https://schema.org', '@type':guide ? 'AboutPage' : 'WebApplication',
		name:guide ? title : labels.title[Number(en)], url, description, inLanguage:en ? 'en' : 'zh-CN',
		...(!guide && { applicationCategory:'UtilitiesApplication', operatingSystem:'Any', isAccessibleForFree:true })
	};
	return { title, url, tags, schema };
}

export function render(html, path) {
	const en = path.startsWith('/en/');
	const guide = path.endsWith('/about/');
	const home = en ? '/en/' : '/';
	const suffix = guide ? 'about/' : '';
	const meta = { zh:metadata(false,guide), en:metadata(true,guide) };
	const { title,url,tags,schema } = en ? meta.en : meta.zh;
	const head = `<title>${title.replaceAll('&','&amp;')}</title>
	<link rel="canonical" href="${url}">
	<link rel="alternate" hreflang="zh-CN" href="${origin}/${suffix}">
	<link rel="alternate" hreflang="en" href="${origin}/en/${suffix}">
	<link rel="alternate" hreflang="x-default" href="${origin}/${suffix}">
	<meta property="og:site_name" content="Sim Racing Fuel Calculator">
	${Object.entries(tags).map(([key,value]) => `<meta ${key.startsWith('og:') ? 'property' : 'name'}="${key}" content="${value.replaceAll('&','&amp;')}">`).join('\n\t')}
	<script id="schema" type="application/ld+json">${JSON.stringify(schema)}</script>
	${guide ? '' : `<script id="pageMeta" type="application/json">${JSON.stringify(meta)}</script>`}`;
	html = html.replace('<!-- page-meta -->',head).replace('lang="zh-CN"',en ? 'lang="en"' : 'lang="zh-CN"');
	html = html.replace('https://acc-pit-wall.hwangzhun.com/', 'https://acc-pit-wall.hwangzhun.com' + home);
	if (guide) {
		html = html.replace(/<nav>[\s\S]*?<\/nav>/, `<nav>
			<a href="${home}">${en ? 'Fuel strategy' : '燃油策略'}</a>
			<a href="${home}#bop">ACC BOP</a>
			<a aria-current="page" href="${path}">${en ? 'About' : '关于'}</a>
		</nav>`)
		.replace(/<div class="menuWrap">\s*<select id="unitSelect"[\s\S]*?<\/div>\s*<\/div>/, '')
		.replace('<div class="preferences">', `<div class="preferences">
			<noscript><a href="${en ? '/about/' : '/en/about/'}">${en ? '中文' : 'English'}</a></noscript>`)
		.replace(/<main[\s\S]*?<aside class="companion/, about(en,home) + '\n    <aside class="companion')
		.replace(/<script src="\/(labels|strategy).js"><\/script>/g,'');
	}
	const text = {
		...labels, calculateLabel:['计算','Calculate'], remainingLabel:['当前油量','Fuel left'],
		refillLabel:['每站最少加油','Min. refill'], sufTankCapacity:['L','L'], sufFuelPerLap:['L/圈','L/lap'],
		emptyHint:['确认比赛设置后，点击「计算」生成分段策略。','Check your setup and select Calculate to plan your stints.']
	};
	if (en && !guide) {
		const bop = getBopText('en');
		const fields = {
			bopTitle:bop.title, bopIntro:bop.intro, bopRefresh:bop.refresh, bopStatus:bop.loading,
			bopTrackLabel:bop.selectTrack, bopTrackTrigger:bop.selectTrack, bopSearchLabel:bop.search,
			bopSourceLabel:bop.source
		};
		for (const name of bop.headers) fields['bopHead' + name] = name;
		for (const [key,value] of Object.entries(fields)) text[key] = [null,value];
		html = html.replace(/(id="bopSearch"[^>]*placeholder=")[^"]+/, '$1' + bop.search)
			.replace('>升<','>Litres<').replace('>美制加仑<','>US gallons<').replace('>英制加仑<','>Imperial gallons<');
	}
	html = html.replace(/(<[\w]+ id="([\w]+)"[^>]*>)([^<]*)(?=<\/)/g,
		(_,tag,id,value) => tag + (text[id]?.[Number(en)] ?? value));
	if (en) html = html.replace('href="/about/">About','href="/en/about/">About')
		.replace(/(data-race-mode="time"[^>]*>)[^<]+/,'$1Timed race')
		.replace(/(data-race-mode="laps"[^>]*>)[^<]+/,'$1Lap race')
		.replace('<span>中文</span>', '<span>English</span>');
	return html;
}
