// Distances between stops are in completed laps. Fuel uses integer ticks, defaulting to centilitres.
function schedule({ laps, fuel, tank, perTank, limit, required, open, close, refill, firstLimit = limit, initial }, reserve) {
    const lastLimit = Math.min(limit, perTank - reserve);
    if (lastLimit < 1) return null;
    const live = initial != null;
    const firstMin = live ? Math.max(0, Math.ceil((initial + refill - tank) / fuel)) : 1;
    const fits = laps <= firstLimit && laps + reserve <= (live ? Math.floor(initial / fuel) : perTank);
    const needed = fits ? 0 : 1 + Math.max(0, Math.ceil((laps - firstLimit - lastLimit) / limit));
    if (!needed && !required) return [laps];
    if (refill > tank) return null;
    // Refuelling more than the tank plus intervening burn can never fit.
    if (required && required * refill > tank + (close - open) * fuel) return null;

    // Try the fewest stops first. Extra stops outside the window are allowed.
    // Any feasible plan can drop redundant stops outside the required block.
    const maximum = Math.min(laps - (live ? 0 : 1), 1000, needed + required);
    for (let n = Math.max(needed, required); n <= maximum; n++) {
        if (n * refill > tank + Math.min(laps - 1 - firstMin, (n - 1) * limit) * fuel) break;
        const first = required ? Math.max(1, 1 + Math.ceil((open - firstLimit) / limit)) : 1;
        const final = required ? Math.min(n - required + 1, close - required + (live ? 2 : 1)) : 1;
        for (let k = first; k <= final; k++) {
            const end = k + required - 1;
            if (required && close + (n - end) * limit + lastLimit < laps) continue;
            const at = [0];
            for (let i = 1; i <= n; i++) {
                const upper = i === end && required ? close : laps - 1;
                at.push(Math.min(at[i - 1] + (i === 1 ? firstLimit : limit), upper));
            }
            at.push(laps);
            // Move stops earlier to make room for subsequent mandatory fuel.
            // 'space' is the minimum free capacity needed upon arriving at a stop.
            let changed = true, space;
            for (let pass = 0; changed && pass <= n; pass++) {
                changed = false;
                space = refill;
                for (let i = n; i >= 1; i--) {
                    const gap = i === n ? 1 : Math.max(1, Math.ceil((space + refill - tank) / fuel));
                    const pos = Math.min(at[i], at[i + 1] - gap, at[i - 1] + (i === 1 ? firstLimit : limit));
                    changed ||= pos !== at[i];
                    at[i] = pos;
                    space = i === n ? refill : refill + Math.max(0, space - (at[i + 1] - pos) * fuel);
                }
                if (at[1] < firstMin || (required && at[k] < open)) break;
            }
            if (changed || (live && initial - at[1] * fuel + space > tank) || at[1] < firstMin || (required && at[k] < open) || laps - at[n] > lastLimit) continue;
            // Avoid buying surplus at the last stop when a longer final stint fits.
            const target = Math.min(lastLimit, Math.max(1, Math.ceil(refill / fuel) - reserve));
            const earlier = at.slice();
            earlier[n] = Math.min(earlier[n], laps - target);
            for (let i = n - 1; i; i--) earlier[i] = Math.min(earlier[i], earlier[i+1] - Math.max(1, Math.ceil(refill / fuel)));
            if (!live && refill <= limit * fuel && earlier[1] >= 1 && (!required || earlier[k] >= open)) return earlier.slice(1);
            return at.slice(1);
        }
    }
    return null;
}

function planRace(data) {
    const { raceMode, raceLaps, raceHours, raceMinutes, lapMinutes, lapSeconds, fuelPerLap, tankCapacity, bufferLaps } = data;
    const lapMs = (lapMinutes || 0) * 60000 + Math.round((lapSeconds || 0) * 1000);
    const offset = data.completed || 0;
    const live = data.currentFuel != null;
    // 125 billion ticks per litre represent both 0.001 US gal and 0.001 Imp gal
    // exactly. Keep the previous centilitre scale for ordinary litre-only inputs.
    const volumes = [fuelPerLap, tankCapacity, data.refill || 0, data.currentFuel || 0];
    const volumeScale = volumes.every(v => Math.abs(v*100 - Math.round(v*100)) < 1e-9)
        ? 100 : 125_000_000_000;
    const initial = live ? Math.round(data.currentFuel * volumeScale) : undefined;
    const raceMs = data.leftMs ?? ((raceHours * 60 + raceMinutes) * 60000);
    const laps = raceMode === 'laps' ? raceLaps : Math.ceil(raceMs / lapMs);
    const fuel = Math.round(fuelPerLap * volumeScale);
    const tank = Math.round(tankCapacity * volumeScale);
    const perTank = Math.floor(tank / fuel);
    const minimum = laps * fuel;
    const total = minimum + bufferLaps * fuel;
    if (!Number.isSafeInteger(total) || laps < 1 || laps > 1000000 || !Number.isSafeInteger(tank) || fuel < 1) return { error: 'range' };
    if (!perTank) return { error: 'tank' };
    if (live && (!Number.isSafeInteger(initial) || initial < 0 || initial > tank)) return { error: 'initial' };
    const required = Math.max(0, (data.required || 0) - (data.served || 0));
    const open = Math.max(live ? 0 : 1, (data.open || 1) - offset);
    const close = Math.min(live ? laps - 1 : Infinity, data.close ? data.close - offset : laps - 1);
    const refill = Math.round((data.refill || 0) * volumeScale);
    if (required && (open > close || close >= laps || close - open + 1 < required)) return { error: 'window' };
    const limit = data.stintMinutes ? Math.min(perTank, Math.floor(data.stintMinutes * 60000 / lapMs)) : perTank;
    if (!limit) return { error: 'duration' };
    if (Math.ceil(laps / limit) > 1001) return { error: 'range' };
    const firstLimit = live ? Math.min(Math.floor(initial / fuel), data.stintMinutes
        ? Math.max(0, Math.floor((data.stintMinutes - (data.driven || 0)) * 60000 / lapMs)) : limit) : limit;
    const rules = { volumeScale, laps, fuel, tank, perTank, limit, required, open, close, refill, firstLimit,
        initial, live, offset, priorStops: data.priorStops || 0, raceMs: raceMode === 'time' ? raceMs : laps * lapMs };
    const base = schedule(rules, 0);
    if (!base) return { error: 'rules' };
    const full = bufferLaps ? schedule(rules, bufferLaps) : base;
    const feasible = !!full;
    const reserve = feasible ? bufferLaps : 0;
    return allocate({ ...rules, lapMs, minimum, total, minStops: base.length - 1, feasible, reserve }, full || base);
}

// Automatic and hand-edited schedules share every fuel and rule check.
// In a live race a boundary at zero means pit immediately, before the next lap.
function allocate(plan, ends) {
    const { laps, limit, firstLimit, fuel, tank, required, open, close, reserve, refill, live, initial } = plan;
    if (ends.at(-1) !== laps || ends.length > 1001) return { error: 'range' };
    const stints = [];
    let completed = 0, remaining = 0, loaded = 0, inWindow = 0;
    for (const [i, end] of ends.entries()) {
        const count = end - completed;
        if (!Number.isInteger(end) || count < (live && !i ? 0 : 1)) return { error: 'order' };
        if (count > (i ? limit : firstLimit)) return { error: 'limit' };
        if (i && completed >= open && completed <= close) inWindow++;
        const target = (count + (end === laps ? reserve : 0)) * fuel;
        const add = !i && live ? initial : Math.max(i ? refill : 0, target - remaining);
        if (add + remaining > tank || add + remaining < target) return { error: 'capacity' };
        stints.push({ start: completed + 1, end, count, fuel: add });
        remaining += add - count * fuel;
        loaded += add;
        completed = end;
    }
    if (inWindow < required) return { error: 'window' };
    return { ...plan, stops: stints.length - 1, stints, loaded, remaining };
}

function compareRace(data) {
    const safe = planRace(data);
    if (safe.error) return safe;
    const lean = planRace({ ...data, bufferLaps: 0 });
    const nonstop = lean.stops ? null : lean.live ? { ...lean } : {
        ...lean, loaded: lean.tank, remaining: lean.tank - lean.minimum,
        stints: [{ ...lean.stints[0], fuel: lean.tank }]
    };
    return { safe: safe.feasible ? safe : null, lean, nonstop };
}

if (typeof module !== 'undefined') module.exports = Object.assign(planRace, { compareRace, allocate });
