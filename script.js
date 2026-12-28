(function () {
	let currentLocale = 'zh';

	// Only the production origin may load analytics. Keep early events in memory.
	let pending = null;
	function setupAnalytics() {
		if (location.origin !== 'https://fuel.hwangzhun.com' || navigator.doNotTrack === '1' || navigator.globalPrivacyControl) return;
		const websiteId = document.querySelector('meta[name="umami-website-id"]')?.content.trim();
		if (!websiteId) return;
		const tag = document.createElement('script');
		tag.async = true;
		tag.src = 'https://umami.hwangzhun.com/script.js';
		tag.dataset.websiteId = websiteId;
		pending = [];
		tag.onload = () => {
			analyticsEnabled = true;
			const events = pending;
			pending = null;
			for (const [name, props] of events) sendEvent(name, props);
		};
		tag.onerror = () => { pending = null; };
		document.head.append(tag);

		const recorder = document.createElement('script');
		recorder.defer = true;
		recorder.src = 'https://umami.hwangzhun.com/recorder.js';
		recorder.dataset.websiteId = websiteId;
		document.head.append(recorder);
	}
	function sendEvent(name, props) {
		try {
			Promise.resolve(window.umami?.track?.(name, props)).catch(() => {});
		} catch { /* A blocked tracker must not interrupt the calculator. */ }
	}
	function trackEvent(name, data = {}) {
		const props = { locale:currentLocale, unit, session:live ? 'live' : 'setup', ...data };
		if (pending) {
			if (pending.length < 30) pending.push([name, props]);
		} else if (analyticsEnabled) sendEvent(name, props);
	}
	let analyticsEnabled = false;

	function safeStorageGet(key) {
		try {
			return window.localStorage ? window.localStorage.getItem(key) : null;
		} catch (error) {
			return null;
		}
	}

	function safeStorageSet(key, value) {
		try {
			if (window.localStorage) window.localStorage.setItem(key, value);
			return true;
		} catch (error) {
			return false;
		}
	}

	function safeStorageRemove(key) {
		try {
			if (window.localStorage) window.localStorage.removeItem(key);
		} catch (error) {
			// Storage can be unavailable for local file pages on mobile browsers.
		}
	}


	function detectLocale() {
		const saved = safeStorageGet('locale');
		if (saved === 'zh' || saved === 'en') return saved;
		const nav = (navigator.language || navigator.userLanguage || '').toLowerCase();
		return nav.startsWith('zh') ? 'zh' : 'en';
	}

	const $ = id => document.getElementById(id);
	const tr = (zh, en) => currentLocale === 'zh' ? zh : en;
	const labels = {
		rights: ['保留所有权利。', 'All rights reserved.'],
		rulesLabel: ['强制进站规则','Pit rules'], enduranceLabel: ['耐力赛模式','Endurance'],
		requiredLabel: ['至少进站次数','Required stops'],
		openLabel: ['窗口开始圈','First pit lap'], closeLabel: ['窗口结束圈','Last pit lap'],
		pitHint: ['完成指定圈后进站，两端都算。额外进站可在窗口外，每站均须满足最低加油量。','Pit after the specified laps, inclusive. Extra stops may fall outside the window. Minimum refill applies at every stop.'],
		crewLabel: ['车手名单（逗号分隔）','Drivers (comma separated)'],
		durationLabel: ['单次驾驶上限（分钟）','Max stint (minutes)'],
		crewHint: ['留空或填 0 表示不限单次驾驶时长。每站按顺序换人，驾驶时间不计进站损失。','Leave blank or enter 0 for unlimited stint duration. Rotate at every stop. Pit time is excluded.'],
		compareTitle: ['策略方案对比','Compare strategies'], timelineTitle: ['比赛甘特图','Race Gantt chart'],
		driverTitle: ['车手甘特图','Driver schedule'], driverKey: ['色块为驾驶，空白为休息。用时按圈速估算。','Bars show driving, gaps show rest. Times use average pace.'],
		addLabel: ['完成圈数','After lap'], addPit: ['新增进站','Add stop'], removePit: ['删除','Remove'],
		restore: ['恢复自动','Restore auto'], applyPit: ['应用','Apply'],
		before: ['赛前策略','Pre-race'], during: ['赛中重算','In race'], displayBtn: ['比赛副屏','Race display'],
		doneLabel: ['已完成圈数','Laps done'],
		minutesLabel: ['剩余分钟','Minutes left'],secondsLabel: ['剩余秒数','Seconds left'],
		lapsLeftLabel: ['剩余圈数','Laps left'],stopsLabel: ['已进站次数','Stops made'],
		servedLabel: ['已在窗口内进站','In-window stops'],drivenLabel: ['本段已开（分钟）','Stint elapsed (min)'],
		liveHint: ['请按圈末状态手动输入，使用最近的平均圈速与油耗。未连接游戏遥测。','Enter values at lap end using recent pace and fuel burn. No telemetry.'],
		poster: ['策略海报','Poster'], download: ['下载完整海报 PNG','Download full PNG'],
		title: ['模拟赛车燃油计算器', 'Sim Racing Fuel Calculator'],
		fuelTab: ['燃油策略', 'Fuel strategy'],
		inputsHeader: ['比赛设置', 'Race setup'],
		lblRaceMode: ['比赛类型', 'Race type'],
		lblRaceLaps: ['比赛圈数', 'Race laps'],
		lblRaceTime: ['比赛时间', 'Race duration'],
		lblLapTime: ['平均单圈时间', 'Average lap time'],
		lblFuelPerLap: ['每圈油耗', 'Fuel per lap'],
		lblTankCapacity: ['油箱容量', 'Tank capacity'],
		lblBufferLaps: ['安全余量', 'Safety margin'],
		sufHours: ['小时', 'h'], sufMinutes: ['分钟', 'min'],
		sufLapMin: ['分', 'min'], sufLapSec: ['秒', 's'],
		sufRaceLaps: ['圈', 'laps'], sufBufferLaps: ['圈', 'laps'],
		resetBtn: ['重置', 'Reset'], copy: ['复制策略', 'Copy strategy'],
		lblStart: ['建议起始油量', 'Start fuel'],
		lblTotalLaps: ['比赛圈数', 'Race laps'], lblPitStops: ['加油进站', 'Fuel stops'],
		lblSafeFuel: ['含余量总油量', 'With margin'], lblMinFuel: ['完赛最低油量', 'Minimum fuel'],
		lblStintFuelList: ['分段策略', 'Stint strategy']
	};
	const tabs = [...document.querySelectorAll('[data-race-mode]')];
	const inputs = [...document.querySelectorAll('.inputs input:not(#liveFields input)')];
	const storageKey = 'race-setup-v1';
	let calculatedPlans = null, edited = false;
	let copyText = '';
	let bopTime, fromCache, bopOpened = false;

	// Keep exact litres independently of rounded display values. Older saved setups
	// already use litres, so restoring them requires no migration.
	const units = {
		L: { symbol:'L', factor:1, names:['升','Litres'] },
		US: { symbol:'US gal', factor:3.785411784, names:['美制加仑','US gallons'] },
		UK: { symbol:'Imp gal', factor:4.54609, names:['英制加仑','Imperial gallons'] }
	};
	const savedUnit = safeStorageGet('fuel-unit');
	let unit = Object.hasOwn(units,savedUnit) ? savedUnit : 'L';
	const volumeInputs = ['fuelPerLap','tankCapacity','refill','currentFuel'].map($);
	const quantities = new Map();
	const digits = () => unit === 'L' ? 2 : 3;
	function displayValue(litres) {
		const value = litres / units[unit].factor;
		return value.toFixed(unit === 'L' && value > 0 && value < 0.01 ? 3 : digits());
	}
	const inputValue = input => quantities.get(input) ?? input.value;
	for (const input of volumeInputs) {
		input.addEventListener('input', () => {
			quantities.set(input,input.value === '' ? '' : Number((input.valueAsNumber * units[unit].factor).toFixed(12)));
		});
	}
	function displayInputs() {
		for (const input of volumeInputs) {
			const value = quantities.get(input);
			const step = unit === 'L' && !(value > 0 && value < 0.01) ? '0.01' : '0.001';
			input.step = step;
			input.min = ['fuelPerLap','tankCapacity'].includes(input.id) ? step : '0';
			input.value = value === '' ? '' : String(Number(displayValue(value)));
		}
	}
	function updateUnits() {
		const {symbol} = units[unit];
		document.documentElement.dataset.unit = unit;
		$('unitSelect').value = unit;
		$('sufFuelPerLap').textContent = symbol + tr('/圈','/lap');
		$('sufTankCapacity').textContent = symbol;
		$('remainingLabel').textContent = tr('当前油量','Fuel left') + ' (' + symbol + ')';
		$('refillLabel').textContent = tr('每站最少加油','Min. refill') + ' (' + symbol + ')';
		for (const option of $('unitSelect').options) option.textContent = tr(...units[option.value].names);
		refreshUnits();
		refreshLanguage();
	}
	function setupMenu(id, title) {
		const select = $(id);
		const wrap = select.parentElement;
		const button = wrap.querySelector('button');
		const list = wrap.querySelector('[role=listbox]');
		const close = () => {
			list.hidden = true;
			button.setAttribute('aria-expanded','false');
		};
		const refresh = () => {
			const label = tr(...title);
			const current = select.selectedOptions[0];
			button.querySelector('span').textContent = id === 'unitSelect' ? units[unit].symbol : current.textContent;
			button.ariaLabel = label + ' · ' + current.textContent;
			list.ariaLabel = label;
		};
		const open = () => {
			list.replaceChildren();
			for (const option of select.options) {
				const entry = node('button','menuItem',option.textContent);
				entry.type = 'button';
				entry.role = 'option';
				entry.tabIndex = -1;
				entry.setAttribute('aria-selected',String(option.selected));
				if (id === 'unitSelect') entry.append(node('small','',units[option.value].symbol));
				if (id === 'pitIndex') entry.append(node('small','',lapText(currentPlan,currentPlan.stints[option.index].end)));
				entry.onmousedown = event => event.preventDefault();
				entry.onclick = () => {
					close();
					button.focus();
					if (!option.selected) {
						select.value = option.value;
						select.dispatchEvent(new Event('change',{bubbles:true}));
					}
				};
				list.append(entry);
			}
			list.hidden = false;
			button.setAttribute('aria-expanded','true');
			const selected = list.children[select.selectedIndex];
			selected.focus({preventScroll:true});
			if (id === 'pitIndex') selected.scrollIntoView({block:'nearest'});
		};
		button.onclick = () => list.hidden ? open() : close();
		wrap.onkeydown = e => {
			if (e.key === 'Escape') { close(); button.focus(); return; }
			if (e.key === 'Tab') { close(); return; }
			if (!['ArrowDown','ArrowUp','Home','End'].includes(e.key)) return;
			e.preventDefault();
			if (list.hidden) return open();
			const items = [...list.children];
			const delta = e.key === 'ArrowDown' ? 1 : -1;
			const next = e.key === 'Home' ? 0 : e.key === 'End' ? items.length-1 : (items.indexOf(document.activeElement)+delta+items.length)%items.length;
			items[next].focus();
		};
		wrap.onfocusout = e => {
			if (e.relatedTarget && !wrap.contains(e.relatedTarget)) close();
		};
		document.addEventListener('pointerdown', e => { if (!wrap.contains(e.target)) close(); });
		return refresh;
	}
	const refreshUnits = setupMenu('unitSelect',['油量单位','Fuel units']);
	const refreshLanguage = setupMenu('langSelect',['语言','Language']);
	const refreshPit = setupMenu('pitIndex',['选择进站点','Select stop']);
	$('unitSelect').onchange = e => {
		unit = e.target.value;
		trackEvent('unit-change');
		safeStorageSet('fuel-unit',unit);
		displayInputs();
		updateUnits();
		update();
	};
	function showTime() {
		if (!bopTime) return;
		const label = fromCache ? tr('本地缓存', 'Cached') : tr('已获取', 'Fetched');
		$('updated').textContent = label + ' · ' + new Date(bopTime).toLocaleString(document.documentElement.lang);
	}

	function translate(locale) {
		currentLocale = locale;
		document.documentElement.lang = tr('zh-CN', 'en');
		$('langSelect').value = locale;
		for (const [id, pair] of Object.entries(labels)) $(id).textContent = tr(...pair);
		updateUnits();
		document.title = $('title').textContent;
		tabs[0].textContent = tr('计时赛', 'Timed race');
		tabs[1].textContent = tr('圈数赛', 'Lap race');
		$('less').ariaLabel = tr('减少安全余量', 'Decrease margin');
		$('more').ariaLabel = tr('增加安全余量', 'Increase margin');
		$('manual').ariaLabel = tr('手动复制策略', 'Copy strategy manually');
		applyBopTranslations(locale);
		if ($('bopStatus').classList.contains('error')) $('bopStatus').textContent = getBopText().error;
		else if ($('bopRefresh').disabled) $('bopStatus').textContent = getBopText().loading;
		showTime();
		update();
	}

	const advanced = [...document.querySelectorAll('.advanced input')];
	let selection = safeStorageGet('race-plan') || 'safe', currentPlan, drivers = [];
	if (!['nonstop','safe','lean'].includes(selection)) selection = 'safe';
	const planName = id => ({
		nonstop: live ? tr('当前油量直达','No more stops') : tr('满油不进站', 'Full tank'),
		lean: tr('最少进站', 'Minimum stops'),
		safe: tr('完整余量', 'Full margin')
	})[id];
	const clock = ms => {
		const seconds = Math.round(ms / 1000);
		return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
			.map(n => String(n).padStart(2, '0')).join(':');
	};
	function readRules(data) {
		drivers = [];
		const endurance = $('endurance').checked;
		for (const input of advanced) {
			input.removeAttribute('aria-invalid');
			if (input.type !== 'number' || input.closest('.advanced > div').hidden) continue;
			if (!input.value && !input.validity.badInput && ['close','open','refill','duration'].includes(input.id)) continue;
			if (!input.value || !input.validity.valid) {
				invalid(tr('请检查数值范围和精度', 'Check range and precision') + ' · ' + input.previousElementSibling.textContent, input);
				return false;
			}
			data[input.id] = Number(inputValue(input));
		}
		if (endurance) {
			drivers = $('crew').value.split(/[,，]/).map(s => s.trim()).filter(Boolean);
			if (drivers.length < 2 || new Set(drivers).size !== drivers.length || drivers.some(s => s.length > 20)) {
				invalid(tr('请填写至少两位不同的车手，每个名字最多 20 个字符。','Use at least two distinct driver names, up to 20 characters each.'), $('crew'));
				return false;
			}
			data.stintMinutes = data.duration;
		}
		return true;
	}

	function options(plans) {
		$('plans').replaceChildren();
		const chosen = plans[selection] ? selection : (plans.safe ? 'safe' : 'lean');
		currentPlan = plans[chosen];
		if (customEnds) {
			const edited = allocate(currentPlan, customEnds);
			if (edited.error) customEnds = null;
			else currentPlan = edited;
		}
		currentPlan.name = customEnds ? tr('手动策略','Manual plan') : planName(chosen);
		for (const id of ['nonstop', 'lean', 'safe']) {
			const p = plans[id];
			const button = document.createElement('button');
			button.setAttribute('aria-pressed', !customEnds && chosen === id);
			button.disabled = !p;
			const details = p ? [planName(id), tr('进站 ', 'Stops ') + p.stops, (live ? tr('当前 ','Now ') : tr('起始 ', 'Start ')) + formatFuel(p.stints[0].fuel),
				tr('总计 ', 'Total ') + formatFuel(p.loaded), tr('剩余 ', 'Left ') + formatFuel(p.remaining)]
				: [planName(id), id === 'safe' ? tr('无法保留余量', 'Margin unavailable')
					: plans.lean.required ? tr('必须进站', 'Stop required') : live ? tr('需进站','Pit required') : plans.lean.perTank < plans.lean.laps ? tr('油箱不足', 'Tank too small') : tr('驾驶超时', 'Time limit')];
			for (const detail of details) {
				const span = document.createElement('span');
				span.textContent = detail;
				button.append(span);
			}
			button.onclick = () => { customEnds = null; selection = id; trackEvent('strategy-select',{ plan:id }); safeStorageSet('race-plan', id); update(); $('plans').children[['nonstop','lean','safe'].indexOf(id)].focus({preventScroll:true}); };
			$('plans').append(button);
		}
		$('analysis').hidden = false;
		$('poster').disabled = false;
		render(currentPlan, chosen !== selection);
	}

	function describe(p) {
		const parts = [p.name, formatFuel(p.fuel) + tr('/圈','/lap'), tr('油箱 ','Tank ') + formatFuel(p.tank)];
		if (p.live) parts.push(tr('已完成 ','Completed ') + p.offset + tr(' 圈',' laps'));
		if (p.required) parts.push(tr('窗口 ', 'Window ') + (p.open+p.offset) + '–' + (p.close+p.offset) + ' ≥ ' + p.required);
		if (p.refill) parts.push(tr('每站 ≥ ', 'Refill ≥ ') + formatFuel(p.refill));
		if (drivers.length) parts.push($('duration').valueAsNumber ? '≤ ' + $('duration').value + ' min' : tr('单次驾驶不限时','Unlimited stint'));
		return parts.join('  ·  ');
	}

	function assign(p) {
		let remaining = 0;
		const totals = new Map(drivers.map(name => [name, 0]));
		for (const [i, s] of p.stints.entries()) {
			s.depart = remaining + s.fuel;
			s.left = remaining = s.depart - s.count * p.fuel;
			s.driver = drivers.length ? drivers[(i+p.priorStops) % drivers.length] : '';
			if (s.driver) totals.set(s.driver, totals.get(s.driver) + s.count * p.lapMs);
			s.window = p.required > 0 && i > 0 && s.start - 1 >= p.open && s.start - 1 <= p.close;
		}
		$('roster').replaceChildren();
		for (const [name, ms] of totals) {
			const item = document.createElement('span');
			item.textContent = name + '  ' + clock(ms);
			$('roster').append(item);
		}
		return [...totals].map(([name, ms]) => name + ' ' + clock(ms)).join(' / ');
	}

	let live = false, customEnds = null, activePit = 0;
	const liveInputs = [...document.querySelectorAll('#liveFields input')];
	const lapText = (p, end) => tr('第 ' + (p.offset + end) + ' 圈', 'Lap ' + (p.offset + end));
	function node(tag, cls, value) {
		const item = document.createElement(tag);
		item.className = cls;
		if (value != null) item.textContent = value;
		return item;
	}

	function setRaceMode(next) {
		if (live === next) return;
		live = next;
		trackEvent('session-change');
		markEdited();
	}
	$('before').onclick = () => setRaceMode(false);
	$('during').onclick = () => setRaceMode(true);
	for (const input of liveInputs) input.oninput = markEdited;
	function readLive(data, timed) {
		for (const input of liveInputs) {
			input.removeAttribute('aria-invalid');
			if (input.parentElement.hidden) continue;
			if (!input.validity.valid || (input.value === '' && ['currentFuel','lapsLeft'].includes(input.id))) {
				invalid(tr('请填写有效的','Enter a valid value for ') + input.previousElementSibling.textContent, input);
				return false;
			}
			data[input.id] = Number(inputValue(input));
		}
		if (data.priorStops > data.completed || data.served > data.priorStops || data.served > Math.max(0, Math.min(data.completed, data.close ?? Infinity) - (data.open || 1) + 1)) {
			invalid(tr('请核对已完成圈数、进站次数和已通过的窗口圈数。','Check completed laps, stops made and elapsed window laps.'), $('priorStops'));
			return false;
		}
		if (timed) {
			data.leftMs = (data.leftMinutes * 60 + data.leftSeconds) * 1000;
			if (!data.leftMs) {
				invalid(tr('请输入剩余比赛时间','Enter remaining time'), $('leftMinutes'));
				return false;
			}
		} else data.raceLaps = data.lapsLeft;
		return true;
	}
	function liveResult(p) {
		const box = $('liveResult');
		box.hidden = !p.live;
		if (!p.live) return;
		const next = p.stints[1], end = p.stints[0].end;
		const precision = 10 ** digits();
		const perLap = p.initial / (p.laps + p.reserve) / p.volumeScale / units[unit].factor;
		const target = Math.floor(perLap * precision + 1e-9) / precision;
		box.replaceChildren(node('h2','',next ? (end ? tr('下次进站 · ','Next pit · ') + lapText(p,end) : tr('现在进站','Pit now')) : tr('无需再进站','No more stops')));
		const values = [
			[tr('当前续航','Range'), (p.initial/p.fuel).toFixed(2) + tr(' 圈',' laps')],
			[tr('下次补油','Next refill'),formatFuel(next?.fuel || 0)],
			[tr('还需补油合计','Total to add'),formatFuel(p.loaded - p.initial)]
		];
		for (const [title,value] of values) box.append(node('div','',title),node('b','',value));
		let hint = (p.reserve ? tr('保留余量且不再进站的油耗上限 ','No-stop target with margin ') : tr('不再进站的油耗上限 ','No-stop target ')) + target.toFixed(digits()) + ' ' + units[unit].symbol + tr('/圈','/lap');
		if (p.required || (drivers.length && $('duration').valueAsNumber > 0 && p.laps * p.lapMs > ($('duration').value - $('driven').value)*60000))
			hint = tr('仍须遵守进站和驾驶时限，节油不能替代规定的进站。','Saving fuel cannot replace a required stop or driver change.');
		if (!p.required && !drivers.length && target * units[unit].factor * p.volumeScale < p.fuel)
			hint += tr(' · 需节省 ',' · Save ') + ((1-target*units[unit].factor*p.volumeScale/p.fuel)*100).toFixed(1)+'%';
		box.append(node('p','note',hint));
	}

	function checkMove(index, end) {
		const ends = currentPlan.stints.map(s => s.end);
		ends[index] = end;
		const result = validSchedule(ends);
		if (!result) return null;
		$('editFeedback').textContent = lapText(currentPlan,end) + ' · PIT ' + (index+1) + '  +' + formatFuel(result.stints[index+1].fuel);
		$('editFeedback').className = 'note';
		return ends;
	}
	function validSchedule(ends) {
		const result = allocate(currentPlan, ends);
		if (!result.error) return result;
		const errors = {
			range: tr('最多支持 1000 次进站。','Up to 1,000 stops.'),
			order: tr('进站点不能重叠或超出比赛范围。','Stops must stay in sequence.'),
			limit: tr('超过当前续航或驾驶时限。','Range or stint limit exceeded.'),
			capacity: tr('油箱、最低补油或安全余量不允许此位置。','Tank, refill or margin conflict.'),
			window: tr('窗口内进站次数不足。','Not enough stops in the window.')
		};
		$('editFeedback').textContent = errors[result.error];
		$('editFeedback').className = 'form-error';
		return null;
	}
	$('addPit').onclick = () => {
		const p = currentPlan;
		const lap = $('newLap').valueAsNumber-p.offset;
		const ends = p.stints.map(s => s.end);
		if (!Number.isInteger(lap) || lap < (live ? 0 : 1) || lap >= p.laps || ends.includes(lap)) {
			$('editFeedback').textContent = tr('请输入完赛前未安排进站的圈数。','Choose an unused pit lap before the finish.');
			$('editFeedback').className = 'form-error';
			return;
		}
		ends.push(lap);
		ends.sort((a,b) => a-b);
		if (!validSchedule(ends)) return;
		customEnds = ends;
		activePit = ends.indexOf(lap);
		trackEvent('pit-edit',{ action:'add' });
		update();
	};
	$('removePit').onclick = () => {
		const ends = currentPlan.stints.map(s => s.end);
		ends.splice(activePit,1);
		if (!validSchedule(ends)) return;
		trackEvent('pit-edit',{ action:'remove' });
		customEnds = ends;
		update();
	};
	function movePit(index, end) {
		const ends = checkMove(index, end);
		if (!ends) {
			$('pitLap').value = currentPlan.stints[index].end + currentPlan.offset;
			return;
		}
		activePit = index;
		trackEvent('pit-edit',{ action:'move' });
		customEnds = ends;
		update();
		checkMove(index, end);
	}
	function pickPit(i) {
		activePit = i;
		$('pitIndex').value = String(i);
		refreshPit();
		const p = currentPlan;
		$('pitLap').value = p.stints[i].end + p.offset;
		$('pitLap').min = p.offset + (i ? p.stints[i-1].end+1 : p.live ? 0 : 1);
		$('pitLap').max = p.offset + p.stints[i+1].end-1;
		$('editFeedback').textContent = '';
	}
	$('pitIndex').onchange = e => pickPit(Number(e.target.value));
	$('minusPit').onclick = () => movePit(activePit, currentPlan.stints[activePit].end-1);
	$('plusPit').onclick = () => movePit(activePit, currentPlan.stints[activePit].end+1);
	$('applyPit').onclick = () => movePit(activePit, $('pitLap').valueAsNumber-currentPlan.offset);
	$('pitLap').onkeydown = e => { if (e.key === 'Enter') $('applyPit').click(); };
	$('restore').onclick = () => { trackEvent('pit-edit',{ action:'restore' }); customEnds = null; update(); };
	function pitHandle(track, index, p) {
		const handle = node('button','pitHandle','Ⅱ');
		const original = p.stints[index].end;
		handle.style.left = original/p.laps*100+'%';
		handle.ariaLabel = 'PIT ' + (index+1) + ' · ' + lapText(p,original);
		handle.onkeydown = e => {
			if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
			e.preventDefault();
			pickPit(index);
			movePit(index,original + (e.key === 'ArrowLeft' ? -1 : 1));
			document.querySelectorAll('.pitHandle')[index].focus({preventScroll:true});
		};
		handle.onpointerdown = e => {
			if (e.button !== 0) return;
			pickPit(index);
			handle.setPointerCapture(e.pointerId);
			const width = track.getBoundingClientRect().width;
			let end = original;
			handle.onpointermove = event => {
				end = Math.min(p.laps-1, Math.max(p.live ? 0 : 1, original + Math.round((event.clientX-e.clientX)*p.laps/width)));
				handle.style.left = end/p.laps*100+'%';
				$('pitLap').value = end + p.offset;
				const ok = checkMove(index,end);
				handle.classList.toggle('blocked',!ok);
				handle.textContent = String(p.offset+end);
			};
			handle.onpointerup = handle.onpointercancel = event => {
				handle.onpointermove = handle.onpointerup = handle.onpointercancel = null;
				handle.style.left = original/p.laps*100+'%';
				handle.classList.remove('blocked');
				handle.textContent = 'Ⅱ';
				if (event.type === 'pointerup' && end !== original) movePit(index,end);
				else pickPit(index);
			};
		};
		track.append(handle);
	}
	function trackRow(root, label) {
		const row = node('div','ganttRow');
		const track = node('div','ganttTrack');
		row.append(node('span','',label),track);
		root.append(row);
		return track;
	}
	function axis(root,p,time) {
		const scale = trackRow(root, time ? tr('时间','Time') : tr('圈数','Lap'));
		scale.className = 'scale';
		for (const fraction of [0,.5,1]) {
			const tick = time ? clock(p.laps*p.lapMs*fraction) : String(p.offset+Math.round(p.laps*fraction));
			scale.append(node('span','',tick));
		}
	}
	function bar(track,p,s,i,byTime = false) {
		const block = node('span','ganttBlock' + (i%2 ? ' silver' : ''));
		block.style.left = (s.start-1)/p.laps*100+'%';
		block.style.width = s.count/p.laps*100+'%';
		const range = s.count ? (s.start+p.offset)+'–'+(s.end+p.offset) : tr('现在','Now');
		block.title = range + ' · ' + formatFuel(s.fuel) + (s.driver ? ' · '+s.driver+' '+clock(s.count*p.lapMs) : '');
		if (byTime) {
			block.title = s.driver + ' · ' + clock((s.start-1)*p.lapMs) + '–' + clock(s.end*p.lapMs) + ' · ' + range;
			if (s.count/p.laps > .3) block.textContent = clock(s.count*p.lapMs);
		} else if (s.count/p.laps > .24) block.textContent = range;
		track.append(block);
	}
	function gantt(p) {
		const race = $('timeline'), crew = $('driverChart');
		race.replaceChildren();
		crew.replaceChildren();
		$('restore').disabled = !customEnds;
		$('editFeedback').textContent = '';
		$('editTools').hidden = !p.stops;
		const longest = p.stints.reduce((a,b) => a.count >= b.count ? a : b);
		$('newLap').min = p.offset + (live ? 0 : 1);
		$('newLap').max = p.offset + p.laps - 1;
		const canAdd = p.stops < 1000 && (longest.count > 1 || (live && p.stints[0].count > 0));
		$('newLap').parentElement.hidden = !canAdd;
		$('newLap').value = p.offset + longest.start - 1 + Math.floor(longest.count / 2);
		$('dragHint').textContent = p.stops ? tr('拖动白色手柄调整进站圈，或在下方精确输入。修改比赛参数将恢复自动排程。','Drag the white handles or enter a pit lap below. Setup changes restore automatic timing.') : tr('全程一段，无需进站。','Single stint. No pit stop.');
		$('driverSchedule').hidden = !drivers.length;
		axis(race,p,false);
		const lanes = new Map();
		if (drivers.length) {
			axis(crew,p,true);
			for (const name of drivers) lanes.set(name,trackRow(crew,name));
		}
		$('pitIndex').replaceChildren();
		p.stints.forEach((s,i) => {
			const track = trackRow(race, i ? 'PIT '+i : p.live ? 'NOW' : 'START');
			bar(track,p,s,i);
			if (i < p.stops) {
				pitHandle(track,i,p);
				$('pitIndex').add(new Option('PIT '+(i+1),String(i)));
			}
			if (s.driver) bar(lanes.get(s.driver),p,s,i,true);
		});
		if (p.stops) pickPit(Math.min(activePit,p.stops-1));
	}
	function posterGantt(ctx,p,rows,chartHeight) {
		const height = chartHeight / rows.length;
		ctx.fillStyle = '#bcbcbc';
		ctx.font = '24px sans-serif';
		ctx.fillText('LAP ' + p.offset, 192, 355);
		ctx.fillText('LAP ' + (p.offset+p.laps), 848, 355, 164);
		rows.forEach((s,index) => {
			const y = 375+index*height;
			ctx.fillStyle = '#292929';
			ctx.fillRect(192,y,820,height-4);
			ctx.fillStyle = index%2 ? '#eee' : '#ff424b';
			ctx.fillRect(192+820*(s.start-1)/p.laps,y,820*s.count/p.laps,height-4);
			ctx.font = 'bold '+Math.min(24,height*.75)+'px sans-serif';
			ctx.fillText(s.driver || (index ? 'PIT '+index : p.live ? 'NOW' : 'START'),60,y+height*.6,120);
		});
	}
	let stage = 0, popup, popupBoard, remainingMs = 0, deadline = 0, ticker, planKey;
	const dialog = $('displayDialog');
	function boards() {
		return popupBoard && !popup.closed ? [dialog,popupBoard] : [dialog];
	}
	function tick() {
		if (deadline) {
			remainingMs = Math.max(0, deadline-Date.now());
			if (!remainingMs) {
				deadline = 0;
				clearInterval(ticker);
				refreshBoards();
			}
		}
		for (const board of boards()) {
			board.querySelector('[data-info=time]').textContent = currentPlan?.raceMs ? clock(remainingMs) : '—';
		}
	}
	function resetClock() {
		clearInterval(ticker);
		deadline = 0;
		remainingMs = currentPlan?.raceMs || 0;
	}
	function refreshBoards() {
		const p = currentPlan;
		const key = p && [p.live,p.offset,p.laps,p.priorStops,p.raceMs].join('/');
		if (key !== planKey) {
			planKey = key;
			stage = 0;
			resetClock();
		}
		stage = Math.min(stage,p?.stops || 0);
		for (const board of boards()) {
			const find = selector => board.querySelector(selector);
			const info = id => find('[data-info='+id+']');
			const action = id => find('[data-action='+id+']');
			action('exit').ariaLabel = tr('关闭','Close');
			action('popup').hidden = board !== dialog;
			action('popup').textContent = tr('独立窗口','Pop out');
			action('full').textContent = tr('切换全屏','Fullscreen');
			action('timer').textContent = deadline ? tr('暂停','Pause') : tr('开始倒计时','Start timer');
			action('restart').textContent = tr('重置计时','Reset timer');
			action('back').textContent = tr('上一段','Previous');
			action('advance').textContent = tr('已进站 · 下一段','Pit done · Next');
			action('back').disabled = !stage;
			action('advance').disabled = !p || stage >= p.stops;
			action('timer').disabled = !remainingMs;
			action('restart').disabled = !p?.raceMs;
			const grid = find('.boardGrid'), track = find('.progressTrack');
			grid.replaceChildren();
			track.replaceChildren();
			info('notice').textContent = '';
			info('mode').textContent = p ? (p.live ? tr('赛中重算','In race') : tr('赛前计划','Pre-race')) + '  /  ' + p.name : tr('等待有效参数','Waiting for valid inputs');
			info('detail').textContent = '';
			if (!p) continue;
			const s = p.stints[stage], next = p.stints[stage+1];
			const metrics = [
				[stage ? tr('本段出站油量','Departure fuel') : p.live ? tr('当前油量','Current fuel') : tr('起始油量','Start fuel'),formatFuel(s.depart)],
				[tr('下次进站','Next pit'),next ? (s.end ? lapText(p,s.end) : tr('现在','Now')) : tr('完赛','Finish')],
				[tr('下次补油','Next refill'),next ? '+'+formatFuel(next.fuel) : '—'],
				[drivers.length ? tr('下一位车手','Next driver') : tr('预计完赛剩余','Finish fuel'),drivers.length ? next?.driver || '—' : formatFuel(p.remaining)]
			];
			for (const [label,value] of metrics) {
				const cell = node('div','');
				cell.append(node('span','',label),node('strong','',value));
				grid.append(cell);
			}
			p.stints.forEach((part,i) => {
				const segment = node('span',i === stage ? 'active' : '');
				segment.style.flexGrow = part.count;
				track.append(segment);
			});
			info('detail').textContent = ['STINT '+(stage+1)+' / '+p.stints.length, s.driver,
				s.count ? 'LAP '+(p.offset+s.start)+'–'+(p.offset+s.end) : 'PIT NOW',
				tr('计划值 · 手动切段','Planned · Manual stages')].filter(Boolean).join('  ·  ');
		}
		tick();
	}
	function setupBoard(board) {
		board.append($('boardTemplate').content.cloneNode(true));
		board.onclick = async e => {
			const action = e.target.dataset.action;
			const doc = board.ownerDocument;
			if (action) trackEvent('display-action',{ action });
			switch (action) {
				case 'exit':
					if (doc.fullscreenElement) await doc.exitFullscreen();
					if (board === dialog) dialog.close();
					else doc.defaultView.close();
					return;
				case 'full':
					try {
						if (doc.fullscreenElement) await doc.exitFullscreen();
						else await doc.documentElement.requestFullscreen();
					} catch { board.querySelector('[data-info=notice]').textContent = tr('浏览器不支持全屏','Fullscreen unavailable'); }
					return;
				case 'popup': {
					if (!popup || popup.closed) {
						popup = window.open('', '_blank', 'popup,width=1080,height=720');
						if (!popup) {
							board.querySelector('[data-info=notice]').textContent = tr('请允许弹窗后重试','Allow pop-ups and retry');
							return;
						}
						const page = popup.document;
						page.title = 'Race Display';
						const viewport = page.createElement('meta');
						viewport.name = 'viewport';
						viewport.content = 'width=device-width, initial-scale=1';
						page.head.append(viewport);
						page.documentElement.lang = document.documentElement.lang;
						const source = document.querySelector('link[rel=stylesheet]');
						try {
							const style = page.createElement('style');
							style.textContent = Array.from(source.sheet.cssRules, rule => rule.cssText).join('\n');
							page.head.append(style);
						} catch {
							const link = page.createElement('link');
							link.rel = 'stylesheet';
							link.href = source.href;
							page.head.append(link);
						}
						popupBoard = page.body;
						setupBoard(popupBoard);
					}
					popup.focus();
					dialog.close();
					break;
				}
				case 'advance': stage++; break;
				case 'back': stage = Math.max(0,stage-1); break;
				case 'restart': resetClock(); break;
				case 'timer':
					if (deadline) {
						remainingMs = Math.max(0,deadline-Date.now());
						deadline = 0;
						clearInterval(ticker);
					} else {
						deadline = Date.now()+remainingMs;
						ticker = setInterval(tick,250);
					}
					break;
				default: return;
			}
			refreshBoards();
		};
	}
	setupBoard(dialog);
	dialog.onclose = () => { if (document.fullscreenElement) document.exitFullscreen(); };
	$('displayBtn').onclick = () => { refreshBoards(); dialog.showModal(); trackEvent('display-action',{ action:'open' }); };
	function paintPoster() {
		const p = currentPlan;
		const rows = p.stints;
		const chartHeight = Math.max(255, rows.length * 24);
		const summaryY = 375 + chartHeight + 65;
		const height = summaryY + 175 + rows.length * 86;
		// Keep long races within mobile canvas limits (16 MP and 16384 px per side).
		const scale = Math.min(1, 16384 / height, Math.sqrt(16000000 / (1080 * height)));
		const canvas = $('art');
		canvas.width = Math.floor(1080 * scale);
		canvas.height = Math.floor(height * scale);
		const ctx = canvas.getContext('2d');
		ctx.scale(canvas.width / 1080, canvas.height / height);
		const text = (value, x, y, size, color = '#f8f8f8', width = 956) => {
			ctx.fillStyle = color;
			ctx.font = 'bold ' + size + 'px sans-serif';
			ctx.fillText(value, x, y, width);
		};
		ctx.fillStyle = '#131313';
		ctx.fillRect(0, 0, 1080, height);
		ctx.fillStyle = '#ff414b';
		ctx.fillRect(0, 0, 1080, 12);
		text('SIM RACING    /    FUEL STRATEGY', 60, 82, 31, '#ff505a');
		text(describe(p), 60, 145, 29, '#c5c5c5');
		const stats = [[live ? tr('当前油量','Current fuel') : tr('起始油量','Start fuel'),formatFuel(p.stints[0].fuel)], [tr('圈数','Laps'),p.laps],
			[tr('进站','Stops'),p.stops], [tr('总油量','Total fuel'),formatFuel(p.loaded)]];
		stats.forEach(([label,value],i) => {
			const x = [60,370,555,730][i];
			text(label,x,220,26,'#b5b5b5'); text(value,x,290,54,'#fff',i%3 ? 160 : 280);
		});
		posterGantt(ctx,p,rows,chartHeight);
		text(tr('完赛剩余 ','Finish ') + formatFuel(p.remaining) + '    /    ' + p.name, 60, summaryY, 26, '#cfcfcf');
		rows.forEach((s, i) => {
			const y = summaryY + 80 + i * 86;
			ctx.fillStyle = i % 2 ? '#1d1d1d' : '#262626'; ctx.fillRect(48,y-50,984,80);
			text(i ? 'PIT '+i : live ? 'NOW' : 'START',65,y,28,s.window ? '#eeeeee' : '#ff656e',140);
			text(s.count ? tr('圈 ','Lap ') + (p.offset+s.start)+'–'+(p.offset+s.end) : 'PIT NOW',215,y,29,'#fff',245);
			if (s.driver) {
				text(s.driver,484,y-12,26,'#fff',250);
				text(clock(s.count*p.lapMs),484,y+17,22,'#b5b5b5');
			}
			text((i ? '+' : '') + formatFuel(s.fuel), 758, y, 33, '#fff', 250);
		});
		text(tr('按固定圈速与油耗估算 · 不计进站损失','Fixed pace and consumption · Pit time excluded'),60,height-42,23,'#b5b5b5');
		$('download').href = canvas.toDataURL('image/png');
	}
	$('poster').onclick = () => {
		paintPoster();
		$('preview').showModal();
		$('art').parentElement.scrollTop = 0;
		trackEvent('poster-preview');
	};
	$('download').onclick = () => trackEvent('poster-download-click');
	$('dismiss').onclick = () => $('preview').close();
	function values() {
		return Object.fromEntries([...inputs, ...advanced].map(input => [input.id, input.type === 'checkbox' ? input.checked : inputValue(input)]));
	}

	function change() {
		safeStorageSet(storageKey, JSON.stringify(values()));
		markEdited();
	}

	function markEdited() {
		edited = true;
		calculatedPlans = null;
		customEnds = null;
		update();
	}

	// Presentation changes and strategy editing reuse the last submitted plans.
	function update() {
		$('pitFields').hidden = !$('rulesOn').checked;
		$('crewFields').hidden = !$('endurance').checked;
		$('close').placeholder = tr('倒数第二圈', 'Penultimate lap');
		$('pitLap').ariaLabel = tr('完成此圈后进站','Pit after lap');
		$('minusPit').ariaLabel = tr('提前一圈','One lap earlier');
		$('plusPit').ariaLabel = tr('推迟一圈','One lap later');
		$('before').setAttribute('aria-pressed',!live);
		$('during').setAttribute('aria-pressed',live);
		$('liveFields').hidden = !live;
		$('lblTotalLaps').textContent = live ? tr('剩余圈数','Laps left') : tr(...labels.lblTotalLaps);
		$('lblStart').textContent = live ? tr('当前油量','Current fuel') : tr(...labels.lblStart);
		$('served').parentElement.hidden = !$('rulesOn').checked;
		$('driven').parentElement.hidden = !$('endurance').checked || !$('duration').valueAsNumber;
		$('dismiss').ariaLabel = tr('关闭','Close');
		const timed = $('raceMode').value === 'time';
		tabs.forEach(tab => {
			const on = tab.dataset.raceMode === $('raceMode').value;
			tab.setAttribute('aria-selected', on);
			tab.tabIndex = on ? 0 : -1;
		});
		$('raceLapsGroup').hidden = timed || live;
		$('lapsLeft').parentElement.hidden = timed;
		$('leftMinutes').parentElement.hidden = $('leftSeconds').parentElement.hidden = !timed;
		$('lblRaceTime').closest('.field-group').hidden = !timed || live;
		$('lblLapTime').closest('.field-group').hidden = !timed && !$('endurance').checked;
		$('formulaNote').textContent = timed
			? tr('计时赛包含倒计时结束时正在进行的一圈。', 'Includes the lap in progress when time expires.')
			: tr('安全余量计入最后一段的油量，不增加比赛圈数。', 'Margin adds fuel to the last stint without adding race laps.');
		$('copy').textContent = tr(...labels.copy);
		$('manual').hidden = true;
		$('manual').textContent = '';
		$('chart').replaceChildren();
		$('stintFuelList').replaceChildren();
		$('message').className = '';
		$('formError').hidden = true;
		$('formError').textContent = '';
		for (const input of [...inputs, ...advanced, ...liveInputs]) input.removeAttribute('aria-invalid');
		$('calculateLabel').textContent = calculatedPlans ? tr('重新计算','Recalculate') : tr('计算','Calculate');
		$('emptyPlan').hidden = !!calculatedPlans;
		if (calculatedPlans) return options(calculatedPlans);
		clearResults();
		$('status').textContent = tr('待计算','Not calculated');
		$('emptyHint').textContent = edited
			? tr('参数已更改，点击「计算」更新策略。','Settings changed. Select Calculate to update the strategy.')
			: tr('确认比赛设置后，点击「计算」生成分段策略。','Check your setup and select Calculate to plan your stints.');
	}

	$('calculateBtn').onclick = () => {
		const timed = $('raceMode').value === 'time';
		for (const input of [...inputs, ...advanced, ...liveInputs]) input.removeAttribute('aria-invalid');
		const data = { raceMode: $('raceMode').value };
		if (!readRules(data) || (live && !readLive(data,timed))) return;
		for (const input of inputs) {
			if (input.type === 'hidden' || input.closest('.field-group').hidden) continue;
			data[input.id] = Number(inputValue(input));
			if (input.closest('.field-group').hidden || input.validity.valid) continue;
			const name = input.closest('.field-group').querySelector('label').textContent;
			const hint = input.id === 'bufferLaps' ? tr('0 至 10 的整数', 'integer from 0 to 10')
				: tr('最小值 ', 'minimum ') + input.min + tr('，步长 ', ', step ') + input.step;
			return invalid(name + ' · ' + hint, input);
		}
		if (!live && timed && !data.raceHours && !data.raceMinutes) return invalid(tr('请填写比赛时间', 'Enter race duration'));
		if ((timed || $('endurance').checked) && !data.lapMinutes && !data.lapSeconds) return invalid(tr('请填写平均单圈时间', 'Enter average lap time'));
		if (!timed && !data.raceLaps) return invalid(tr('请填写比赛圈数', 'Enter race laps'));
		if (!data.fuelPerLap) return invalid(tr('请输入大于 0 的每圈油耗', 'Enter fuel per lap above zero'), $('fuelPerLap').value ? $('fuelPerLap') : null);
		if (!data.tankCapacity) return invalid(tr('请输入大于 0 的油箱容量', 'Enter tank capacity above zero'), $('tankCapacity').value ? $('tankCapacity') : null);
		const plan = compareRace(data);
		if (plan.error === 'initial') return invalid(tr('当前油量超过油箱容量','Fuel exceeds tank capacity'), $('currentFuel'));
		if (plan.error === 'window' && live) return invalid(tr('剩余进站窗口不足，请核对已完成圈数与窗口内进站次数。','Insufficient window left. Check completed laps and stops served.'), $('served'));
		if (plan.error === 'window') return invalid(tr('窗口必须在完赛前，且有足够圈数安排规定进站。','Allow enough pit laps before the finish.'), $('close'));
		if (plan.error === 'duration') return invalid(tr('单次驾驶上限不足一圈。','Stint limit shorter than one lap.'), $('duration'));
		if (plan.error === 'rules' && live) return invalid(tr('当前余油、进站规则或驾驶时间无法满足剩余赛程。','Fuel, stops or driving limits conflict with the remaining distance.'));
		if (plan.error === 'rules') return invalid(tr('进站窗口、最低加油量或驾驶时限冲突，请调整规则。','Pit window, refill or stint limits conflict. Adjust rules.'), $('refill'));
		if (plan.error === 'tank') return invalid(tr('油箱容量不足以完成一圈', 'Tank too small for one lap'), $('tankCapacity'));
		if (plan.error) return invalid(tr('请检查输入，最多支持一百万圈和 1000 次进站。', 'Check values. Limit of 1 million laps and 1,000 stops.'), timed ? $('raceMinutes') : $('raceLaps'));
		calculatedPlans = plan;
		update();
		trackEvent('fuel-calculation', { mode: data.raceMode, source: 'button', status: 'success', endurance: !!drivers.length, rules: $('rulesOn').checked });
		const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (!reduced) {
			const panels = $('results').querySelectorAll(':scope > section:not([hidden])');
			panels.forEach((panel,i) => panel.animate(
				[{ opacity:0, transform:'translateY(9px)' }, { opacity:1, transform:'none' }],
				{ duration:320, delay:i*55, easing:'cubic-bezier(.2,.75,.3,1)', fill:'backwards' }
			));
		}
		if (matchMedia('(max-width:760px)').matches || $('results').getBoundingClientRect().top < -50) {
			$('results').focus({preventScroll:true});
			$('results').scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block:'start' });
		}
	};

	function clearResults() {
		currentPlan = null;
		$('liveResult').hidden = $('displayBtn').disabled = true;
		refreshBoards();
		$('poster').disabled = $('analysis').hidden = true;
		$('roster').replaceChildren();
		$('startFuel').classList.remove('large');
		$('message').textContent = '';
		$('capacity').textContent = tr('等待计算','Awaiting calculation');
		for (const id of ['startFuel','totalLaps','pitStops','safeFuel','minFuel']) $(id).textContent = '—';
		$('reserve').textContent = copyText = '';
		$('fill').style.width = '0%';
		$('copy').disabled = $('mobile').hidden = true;
		$('status').className = 'waiting';
	}

	function invalid(message, input) {
		trackEvent('fuel-calculation', { mode:$('raceMode').value, source:'button', status:'invalid', field:input?.id || 'setup' });
		calculatedPlans = null;
		update();
		$('status').textContent = tr('请检查输入','Check inputs');
		$('emptyHint').textContent = message;
		if (input) input.setAttribute('aria-invalid', 'true');
		$('formError').hidden = false;
		$('formError').className = input ? 'form-error' : 'note';
		$('formError').textContent = message;
	}

	const formatFuel = amount => displayValue(amount / currentPlan.volumeScale) + ' ' + units[unit].symbol;
	function render(p, fallback) {
		const totals = assign(p);
		gantt(p);
		liveResult(p);
		$('displayBtn').disabled = false;
		refreshBoards();
		$('lblSafeFuel').textContent = tr('方案总油量','Total loaded');
		$('lblPitStops').textContent = tr('进站次数','Pit stops');
		const start = p.stints[0].fuel;
		const percent = start / p.tank * 100;
		$('lblStart').textContent = (live ? tr('当前油量','Current fuel') : tr(...labels.lblStart)) + ' · ' + p.name;
		$('startFuel').classList.toggle('large', start >= (unit === 'L' ? 1000 : 100) * units[unit].factor * p.volumeScale);
		$('status').className = '';
		$('status').textContent = live ? tr('手动更新','Manual data') : tr('已计算', 'Calculated');
		$('startFuel').innerHTML = displayValue(start / p.volumeScale) + ' <small>' + units[unit].symbol + '</small>';
		$('fill').style.width = percent + '%';
		$('capacity').textContent = tr('油箱 ', 'Tank ') + percent.toFixed(1) + '%  ·  ' + tr('每箱可跑 ' + p.perTank + ' 圈', p.perTank + ' laps per tank');
		$('totalLaps').textContent = p.laps;
		$('pitStops').textContent = p.stops;
		$('minFuel').textContent = formatFuel(p.minimum);
		$('safeFuel').textContent = formatFuel(p.loaded);
		let note = '';
		if (fallback) {
			note = tr('所选策略不满足当前规则，已切换至','Selected plan unavailable. Showing ') + p.name;
		} else if (!customEnds && !live && p.stops > p.minStops) {
			note = tr('保留余量需额外进站 ' + (p.stops-p.minStops) + ' 次。','Extra stops for margin: ' + (p.stops-p.minStops) + '. ');
			if (!p.minStops) note += tr('满油可不进站完赛，剩余约 ' + ((p.tank-p.minimum)/p.fuel).toFixed(2) + ' 圈。','Full tank can finish without stopping.');
		}
		if (note) $('message').className = 'warning';
		$('message').textContent = note;
		const lines = [$('title').textContent, describe(p), $('lblStart').textContent + ' ' + formatFuel(start),
			tr('比赛 ', 'Race ') + p.laps + tr(' 圈 · 进站 ', ' laps · Stops ') + p.stops + ' · ' + formatFuel(p.loaded), note];
		p.stints.forEach((stint, i) => {
			const segment = document.createElement('span');
			segment.style.flexGrow = stint.count;
			$('chart').append(segment);
			const row = document.createElement('li');
			const range = stint.start === stint.end ? p.offset + stint.start : (p.offset + stint.start) + '–' + (p.offset + stint.end);
			const cells = [i ? 'PIT ' + String(i).padStart(2, '0') : live ? 'NOW' : 'START', !stint.count ? 'PIT NOW' : tr('第 ' + range + ' 圈', 'Lap ' + range), tr(stint.count + ' 圈', stint.count + (stint.count === 1 ? ' lap' : ' laps')), formatFuel(stint.fuel)];
			if (stint.window) cells[0] += ' ◆';
			if (stint.driver) cells.push(stint.driver + '  ·  ' + clock(stint.count*p.lapMs));
			for (const text of cells) {
				const cell = document.createElement('span');
				cell.textContent = text;
				row.append(cell);
			}
			$('stintFuelList').append(row);
			lines.push(cells.join('   '));
		});
		$('reserve').textContent = tr('完赛剩余 ','Finish ') + formatFuel(p.remaining) +
			(p.required ? tr('  ·  ◆ 窗口内进站','  ·  ◆ In window') : '') +
			(p.reserve ? tr('  ·  含安全余量 ','  ·  Margin ') + formatFuel(p.reserve*p.fuel) : '');
		copyText = [...lines, $('reserve').textContent, totals].filter(Boolean).join('\n');
		$('mobile').textContent = (live ? tr('当前 ','Now ') : tr('起始 ', 'Start ')) + formatFuel(start) + tr('  ·  进站 ' + p.stops + ' 次', '  ·  Stops ' + p.stops) + '  ↓';
		$('mobile').hidden = $('copy').disabled = false;
	}

	const BOP_API_URL = 'https://api3.lowfuelmotorsport.com/api/hotlaps/getAccBop';
	let bopData = [];
	const BOP_CACHE_KEY = 'lfm-bop-cache-v1';
	const BOP_CACHE_TTL = 7 * 24 * 60 * 60 * 1000;
	let activeBopClass = 'GT3';
	let activeBopTrack = '';

	function getBopText(locale = currentLocale) {
		return locale === 'zh' ? {
			title: 'ACC BOP \u5217\u8868',
			intro: 'Low Fuel Motorsport \u5f53\u524d\u914d\u91cd\u6570\u636e',
			refresh: '\u5237\u65b0\u6570\u636e',
			search: '\u641c\u7d22\u5f53\u524d\u8d5b\u9053\u8f66\u8f86',
			selectTrack: '\u9009\u62e9\u8d5b\u9053',
			meta: (version, date) => `BOP \u7248\u672c ${version} \u00b7 \u751f\u6548\u65f6\u95f4 ${date}`,
			selectPrompt: '\u8bf7\u5148\u9009\u62e9\u8d5b\u9053\uff0c\u518d\u67e5\u770b\u5bf9\u5e94\u8f66\u8f86 BOP\u3002',
			loading: '\u6b63\u5728\u52a0\u8f7d BOP \u6570\u636e\u2026',
			error: 'BOP \u6570\u636e\u52a0\u8f7d\u5931\u8d25\uff0c\u8bf7\u7a0d\u540e\u91cd\u8bd5\u3002',
			empty: '\u6ca1\u6709\u627e\u5230\u5339\u914d\u7684 BOP \u6570\u636e\u3002',
			rows: (count) => `\u5171 ${count} \u6761\u6570\u636e`,
			headers: ['\u8f66\u8f86', '\u5e74\u4efd', '\u9650\u6d41\u5668', '\u914d\u91cd', '\u53d8\u5316', '\u7248\u672c'],
			source: '\u6570\u636e\u6765\u6e90\uff1a'
		} : {
			title: 'ACC BOP List',
			intro: 'Current Low Fuel Motorsport ballast data',
			refresh: 'Refresh data',
			search: 'Search cars on this track',
			selectTrack: 'Select track',
			meta: (version, date) => `BOP version ${version} \u00b7 Active since ${date}`,
			selectPrompt: 'Select a track to view its vehicle BOP.',
			loading: 'Loading BOP data\u2026',
			error: 'Unable to load BOP data. Please try again later.',
			empty: 'No matching BOP data found.',
			rows: (count) => `${count} entries`,
			headers: ['Car', 'Year', 'Restrictor', 'Ballast', 'Change', 'Version'],
			source: 'Data source: '
		};
	}

	function applyBopTranslations(locale) {
		const t = getBopText(locale);
		$('bopTitle').textContent = t.title;
		$('bopIntro').textContent = t.intro;
		$('bopRefresh').textContent = t.refresh;
		$('bopSearch').placeholder = t.search;
		$('bopSearchLabel').textContent = t.search;
		$('bopSourceLabel').textContent = t.source;
		$('bopTrackLabel').textContent = t.selectTrack;
		if (!activeBopTrack) $('bopTrackTrigger').textContent = t.selectTrack;
		['Car', 'Year', 'Restrictor', 'Ballast', 'Change', 'Version'].forEach((key, index) => {
			$('bopHead' + key).textContent = t.headers[index];
		});
		if (bopData.length && activeBopTrack) {
			renderBopTable();
		} else if (bopData.length) {
			$('bopStatus').textContent = t.selectPrompt;
		}
	}

	function formatSignedValue(value, unit = '') {
		const number = Number(value || 0);
		const sign = number > 0 ? '+' : '';
		return `${sign}${number}${unit}`;
	}

	function renderBopTrackTabs() {
		const container = $('bopTrackTabs');
		const trigger = $('bopTrackTrigger');
		if (!activeBopTrack) $('bopTrackMeta').textContent = '';
		container.textContent = '';
		const fragment = document.createDocumentFragment();
		for (const track of bopData) {
			const button = document.createElement('button');
			const selected = track.track_name === activeBopTrack;
			button.type = 'button';
			button.role = 'option';
			button.dataset.bopTrack = track.track_name;
			button.textContent = track.track_name;
			button.classList.toggle('active', selected);
			button.setAttribute('aria-selected', String(selected));
			button.addEventListener('click', () => {
				if (activeBopTrack !== track.track_name) trackEvent('bop-track-change', { track: track.track_name, car_class: activeBopClass });
				activeBopTrack = track.track_name;
				$('bopSearch').disabled = false;
				$('bopSearch').value = '';
				container.querySelectorAll('[data-bop-track]').forEach((item) => {
					const isActive = item.dataset.bopTrack === activeBopTrack;
					item.classList.toggle('active', isActive);
					item.setAttribute('aria-selected', String(isActive));
				});
				trigger.textContent = activeBopTrack;
				container.hidden = true;
				trigger.focus();
				trigger.setAttribute('aria-expanded', 'false');
				renderBopTable();
			});
			fragment.appendChild(button);
		}
		container.appendChild(fragment);
		trigger.textContent = activeBopTrack || getBopText().selectTrack;
	}


	function renderBopTable() {
		const query = $('bopSearch').value.trim().toLowerCase();
		const track = bopData.find((item) => item.track_name === activeBopTrack);
		const cars = track && track.bop && Array.isArray(track.bop[activeBopClass])
			? track.bop[activeBopClass]
			: [];
		const headers = getBopText().headers;
		const rows = cars
			.filter((car) => !query || String(car.car_name || '').toLowerCase().includes(query))
			.map((car) => ({ track, car }));
		$('bopTrackMeta').textContent = track
			? getBopText().meta(track.bop_version || '\u2014', track.active_since || '\u2014')
			: '';

		const body = $('bopTableBody');
		body.textContent = '';
		const fragment = document.createDocumentFragment();
		for (const { track, car } of rows) {
			const row = document.createElement('tr');
			const values = [
				car.car_name || '\u2014',
				car.car_year || '\u2014',
				car.restrictor === undefined ? '\u2014' : formatSignedValue(car.restrictor, '%'),
				formatSignedValue(car.ballast, ' kg'),
				formatSignedValue(car.ballast_change, ' kg'),
				track.bop_version || '\u2014'
			];
			values.forEach((value, index) => {
				const cell = document.createElement('td');
				cell.textContent = value;
				cell.dataset.label = headers[index];
				if (index === 3 || index === 4) {
					const numeric = Number(index === 3 ? car.ballast : car.ballast_change);
					cell.className = numeric > 0 ? 'bop-positive' : numeric < 0 ? 'bop-negative' : 'bop-neutral';
				}
				if (index === 5 && track.active_since) cell.title = track.active_since;
				row.appendChild(cell);
			});
			fragment.appendChild(row);
		}
		body.appendChild(fragment);
		$('bopTableWrap').hidden = rows.length === 0;
		$('bopStatus').textContent = rows.length ? getBopText().rows(rows.length) : getBopText().empty;
		$('bopStatus').classList.remove('error');
	}

	async function loadBopData(force = false) {
		const refresh = $('bopRefresh');
		refresh.disabled = true;
		$('bopStatus').textContent = getBopText().loading;
		$('bopStatus').classList.remove('error');
		if (!force) {
			try {
				const cached = JSON.parse(safeStorageGet(BOP_CACHE_KEY) || 'null');
				const isFresh = cached && Date.now() - Number(cached.timestamp) < BOP_CACHE_TTL;
				if (isFresh && Array.isArray(cached.data)) {
					bopData = cached.data;
					bopTime = cached.timestamp;
					fromCache = true;
					showTime();
					activeBopTrack = '';
					renderBopTrackTabs();
					$('bopTableWrap').hidden = true;
					$('bopSearch').disabled = true;
					$('bopStatus').textContent = getBopText().selectPrompt;
					trackEvent('bop-load', { source: 'cache', status: 'success' });
					refresh.disabled = false;
					return;
				}
			} catch (error) {
				safeStorageRemove(BOP_CACHE_KEY);
			}
		}
		try {
			const response = await fetch(BOP_API_URL, { cache: 'no-store' });
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			const data = await response.json();
			if (!Array.isArray(data)) throw new Error('Invalid BOP response');
			bopData = data;
			bopTime = Date.now();
			fromCache = false;
			showTime();
			trackEvent('bop-load', { source: 'network', status: 'success', refresh: force });
			try {
				safeStorageSet(BOP_CACHE_KEY, JSON.stringify({ timestamp: bopTime, data: bopData }));
			} catch (error) {
				console.warn('[BOP] Unable to save cache', error);
			}
			if (!bopData.some((track) => track.track_name === activeBopTrack)) activeBopTrack = '';
			renderBopTrackTabs();
			if (activeBopTrack) {
				renderBopTable();
			} else {
				$('bopTableWrap').hidden = true;
				$('bopSearch').disabled = true;
				$('bopStatus').textContent = getBopText().selectPrompt;
			}
		} catch (error) {
			trackEvent('bop-load', { source: 'network', status: 'error', refresh: force });
			console.error('[BOP] Failed to load data', error);
			$('bopTableWrap').hidden = true;
			$('bopStatus').textContent = getBopText().error;
			$('bopStatus').classList.add('error');
		} finally {
			refresh.disabled = false;
		}
	}

	function setupBopTable() {
		const trackTrigger = $('bopTrackTrigger');
		const trackMenu = $('bopTrackTabs');
		trackTrigger.addEventListener('click', () => {
			const willOpen = trackMenu.hidden;
			trackMenu.hidden = !willOpen;
			trackTrigger.setAttribute('aria-expanded', String(willOpen));
		});
		document.addEventListener('click', (event) => {
			if (!event.target.closest('.bop-track-picker')) {
				trackMenu.hidden = true;
				trackTrigger.setAttribute('aria-expanded', 'false');
			}
		});
		document.querySelectorAll('[data-bop-class]').forEach((tab) => {
			tab.addEventListener('click', () => {
				if (activeBopClass !== tab.dataset.bopClass) trackEvent('bop-class-change', { car_class: tab.dataset.bopClass });
				activeBopClass = tab.dataset.bopClass;
				document.querySelectorAll('[data-bop-class]').forEach((item) => {
					const selected = item === tab;
					item.classList.toggle('active', selected);
					item.setAttribute('aria-selected', String(selected));
				});
				if (activeBopTrack) renderBopTable();
			});
		});
		document.querySelector('[data-bop-class="GT3"]').classList.add('active');
		$('bopSearch').addEventListener('input', () => { if (activeBopTrack) renderBopTable(); });
		$('bopSearch').addEventListener('change', () => {
			if (!activeBopTrack || !$('bopSearch').value.trim()) return;
			trackEvent('bop-search', { track: activeBopTrack, car_class: activeBopClass, result_count: $('bopTableBody').children.length });
		});
		$('bopRefresh').addEventListener('click', () => {
			trackEvent('bop-refresh');
			loadBopData(true);
		});

	}


	const year = new Date().getFullYear();
	if (year > 2025) $('year').textContent = '2025–' + year;
	for (const [id, sign] of [['less', '−'], ['more', '+']]) {
		const button = document.createElement('button');
		button.id = id;
		button.textContent = sign;
		button.onclick = () => {
			if (id === 'more') $('bufferLaps').stepUp();
			else $('bufferLaps').stepDown();
			change();
		};
		$('bufferLaps').parentElement.append(button);
	}
	tabs.forEach((tab, index) => {
		tab.onclick = () => {
			if (tab.dataset.raceMode === $('raceMode').value) return;
			$('raceMode').value = tab.dataset.raceMode;
			trackEvent('race-mode-change', { mode: $('raceMode').value });
			change();
		};
		tab.onkeydown = e => {
			if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
			e.preventDefault();
			tabs[1 - index].click();
			tabs[1 - index].focus();
		};
	});
	for (const input of [...inputs, ...advanced]) input.oninput = change;
	// Keep the quick link only while the summary is below the viewport.
	new IntersectionObserver(([entry]) => {
		$('mobile').classList.toggle('in-view', entry.isIntersecting || entry.boundingClientRect.top < 0);
	}, { rootMargin: '0px 0px -64px 0px' }).observe($('results'));
	$('resetBtn').onclick = () => {
		live = false;
		for (const input of [...inputs,...liveInputs]) if (input.type !== 'hidden') input.value = input.defaultValue;
		selection = 'safe';
		safeStorageRemove('race-plan');
		for (const input of advanced) {
			input.checked = false;
			input.value = input.defaultValue;
		}
		for (const input of volumeInputs) quantities.set(input,input.defaultValue);
		displayInputs();
		trackEvent('fuel-reset', { mode: $('raceMode').value });
		change();
	};
	$('copy').onclick = async () => {
		const text = copyText;
		try {
			await navigator.clipboard.writeText(text);
			trackEvent('strategy-copy',{ status:'success' });
			if (text === copyText) $('copy').textContent = tr('已复制', 'Copied');
		} catch {
			if (text !== copyText) return;
			trackEvent('strategy-copy',{ status:'manual' });
			$('manual').hidden = false;
			$('manual').textContent = text;
			$('manual').focus({ preventScroll: true });
			window.getSelection().selectAllChildren($('manual'));
			$('copy').textContent = tr('请手动复制', 'Copy manually');
		}
	};
	$('langSelect').onchange = e => {
		safeStorageSet('locale', e.target.value);
		translate(e.target.value);
		trackEvent('language-change', { to: currentLocale });
	};
	for (const id of ['fuelTab', 'bopTab']) $(id).onclick = () => {
		const bop = id === 'bopTab';
		if ($('calculator').hidden !== bop) trackEvent('view-change',{ view:bop ? 'bop' : 'calculator' });
		$('calculator').hidden = bop;
		$('bop').hidden = !bop;
		$('fuelTab').setAttribute('aria-pressed', !bop);
		$('bopTab').setAttribute('aria-pressed', bop);
		if (bop && !bopOpened) {
			bopOpened = true;
			loadBopData();
		}
	};
	let setup;
	try { setup = JSON.parse(safeStorageGet(storageKey)); } catch { safeStorageRemove(storageKey); }
	if (!['time', 'laps'].includes(setup?.raceMode)) setup = {};
	if (setup.bufferLaps === '') delete setup.bufferLaps;
	for (const input of inputs) input.value = setup[input.id] ?? input.defaultValue;
	for (const input of advanced) {
		if (input.type === 'checkbox') input.checked = setup[input.id] === true;
		else input.value = setup[input.id] ?? input.defaultValue;
	}
	for (const input of volumeInputs) quantities.set(input,input.value);
	displayInputs();
	setupBopTable();
	translate(detectLocale());
	for (const id of ['rulesOn','endurance']) $(id).onchange = () => trackEvent('rule-toggle',{ rule:id, enabled:$(id).checked });
	setupAnalytics();
})();
