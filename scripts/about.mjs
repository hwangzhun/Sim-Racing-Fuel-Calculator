export function about(en, home) {
	const steps = en ? [
		'Choose Pre-race. For a timed race, enter the duration and average lap time. For a lap race, enter the number of laps.',
		'Choose litres, US gallons or Imperial gallons. Enter fuel per lap and tank capacity in the same unit.',
		'Set the safety margin in laps. Add mandatory stops, a pit window or a maximum stint duration if the event requires them.',
		'Select Calculate. Compare starting fuel, stop laps and refills. After changing an input, calculate again.'
	] : [
		'选择「赛前策略」。计时赛填写比赛时长和平均圈速，圈数赛直接填写比赛圈数。',
		'在右上角选择升、美制加仑或英制加仑。用同一单位填写每圈油耗和油箱容量。',
		'设置安全余量。如果赛事有强制进站、进站窗口或单次驾驶时限，再填写对应规则。',
		'点击「计算」，对比各方案的起跑油量、进站圈数和补油量。修改参数后，点击「重新计算」。'
	];
	const faq = en ? [
		['How do I measure fuel per lap?', 'Run several representative practice laps without refueling. Divide fuel used by laps completed. For example, 11 L over four laps gives 2.75 L per lap.'],
		['How much reserve should I carry?', 'The default is two laps. Increase it if fuel use varies widely, or enter 0 for no reserve. Check the expected finish fuel for your chosen plan.'],
		['Can I change strategy during a race?', 'Choose In race at the end of a lap. Enter completed laps, fuel left, remaining time or laps and any stops already made. Update your pace and consumption, then calculate again.'],
		['Does the calculator read game telemetry?', 'No. Enter the values from your game manually. Check the event rules and fuel units before the start.']
	] : [
		['怎么测每圈油耗？', '练习时连续跑几圈，期间不要加油。用消耗的燃油量除以完成圈数。例如跑完 4 圈用了 11 L，平均每圈就是 2.75 L。'],
		['安全余量应该留几圈？', '默认预留 2 圈。油耗波动较大时可以增加余量，填 0 则不预留。选择方案时还要检查预计冲线余油。'],
		['比赛中油耗变了怎么办？', '在圈末切换到「赛中重算」，填写已完成圈数、当前油量、剩余时间或圈数以及已进站次数。更新最近的平均圈速和油耗，再计算一次。'],
		['可以自动读取游戏数据吗？', '目前需要手动输入，计算器没有连接游戏遥测。起跑前请核对赛事规则和燃油单位。']
	];
	return `<main class="wrap guide">
		<h1>${en ? 'About the Sim Racing Fuel Calculator' : '关于模拟赛车燃油计算器'}</h1>
		<p>${en ? 'Plan starting fuel, pit stops and driver changes for ACC, iRacing, AMS2 and other racing sims. Use the free calculator before a race or revise your strategy from the fuel left in the tank.' : '这款免费工具适用于 ACC、iRacing、AMS2 等模拟赛车。赛前可以规划起跑油量、进站补油和车手轮换，比赛中也能根据当前余油调整策略。'}</p>
		<section><h2>${en ? 'How to use the calculator' : '使用教程'}</h2>
		<ol>${steps.map(step => `<li>${step}</li>`).join('')}</ol></section>
		<section><h2>${en ? 'Example · Can a 90 L tank last 32 laps?' : '计算示例 · 90 L 能跑完 32 圈吗？'}</h2>
		<p>${en ? 'At 2.75 L per lap, 32 laps require 88 L. A full tank leaves 2 L at the finish. With a two-lap reserve you need 93.5 L in total, so keeping the full reserve requires a fuel stop.' : '每圈消耗 2.75 L，跑完 32 圈需要 88 L。满油起跑，预计冲线还剩 2 L。如果希望冲线时留足 2 圈余量，总共需要 93.5 L，超过油箱容量，途中就要进站补油。'}</p></section>
		<section><h2>${en ? 'Frequently asked questions' : '常见问题 FAQ'}</h2>
		${faq.map(([q,a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</section>
		<a class="returnLink" href="${home}">← ${en ? 'Back to calculator' : '返回燃油计算器'}</a>
	</main>`;
}
