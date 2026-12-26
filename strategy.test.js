const test = require('node:test');
const assert = require('node:assert/strict');
const planRace = require('./strategy');
const race = { raceMode:'laps', raceLaps:32, fuelPerLap:2.75, tankCapacity:90, bufferLaps:2 };

test('Timed race counts a partial lap but never adds one at exact expiry', () => {
    const timed = { ...race, raceMode:'time', raceHours:1, raceMinutes:0, lapMinutes:1, lapSeconds:45.678 };
    const result = planRace(timed);
    assert.equal(result.laps, 35);
    assert.equal(result.total, 10175);
    assert.equal(planRace({...timed, lapSeconds:30}).laps, 40);
});

test('Extra stop for margin falls before the finish', () => {
    const p = planRace(race);
    assert.equal(p.minStops, 0);
    assert.equal(p.stops, 1);
    assert.deepEqual(p.stints, [
        { start:1, end:31, count:31, fuel:8525 },
        { start:32, end:32, count:1, fuel:825 }
    ]);
});

test('Exact decimal tank fit', () => {
    const p = planRace({...race, raceLaps:10, tankCapacity:2.9, fuelPerLap:0.29, bufferLaps:0});
    assert.equal(p.perTank, 10);
    assert.equal(p.stops, 0);
});

test('Reject a tank smaller than one lap and excessive output sizes', () => {
    assert.equal(planRace({...race, tankCapacity:2}).error, 'tank');
    assert.equal(planRace({...race, raceLaps:1e9}).error, 'range');
});

test('Impossible margin falls back to a feasible minimum plan', () => {
    const p = planRace({...race, tankCapacity:5.5});
    assert.equal(p.feasible, false);
    assert.equal(p.reserve, 0);
    assert.equal(p.stops, 15);
});

test('Every stint has racing laps, fits the tank, and accounts for fuel exactly', () => {
    for (let laps = 1; laps <= 75; laps++) {
        for (let capacity = 1; capacity <= 20; capacity++) {
            for (let margin = 0; margin <= 10; margin++) {
                const p = planRace({...race, raceLaps:laps, tankCapacity:capacity*2.75, bufferLaps:margin});
                let completed = 0, fuel = 0;
                for (const s of p.stints) {
                    assert.ok(s.count > 0 && s.fuel <= p.tank);
                    assert.equal(s.start, completed+1);
                    completed += s.count;
                    assert.equal(s.end, completed);
                    fuel += s.fuel;
                }
                assert.equal(completed, laps);
                assert.equal(fuel, p.feasible ? p.total : p.minimum);
                assert.equal(p.stops, p.stints.length-1);
            }
        }
    }
});

test('Full tank, minimum stops and margin have distinct fuel targets', () => {
    const plans = planRace.compareRace(race);
    assert.equal(plans.nonstop.loaded, 9000);
    assert.equal(plans.nonstop.remaining, 200);
    assert.equal(plans.lean.loaded, 8800);
    assert.equal(plans.safe.loaded, 9350);
    assert.equal(planRace.compareRace({...race, required:1}).nonstop, null);
});

test('Two-hour race respects the inclusive window and the driving limit', () => {
    const p = planRace({...race, raceMode:'time', raceHours:2, raceMinutes:0,
        lapMinutes:1, lapSeconds:45.678, required:2, open:15, close:42, refill:20, stintMinutes:40});
    assert.equal(p.stops, 3);
    assert.deepEqual(p.stints.map(s => s.end), [22, 42, 63, 69]);
    assert.ok(p.stints.every(s => s.count * p.lapMs <= 40*60000));
    assert.equal(p.remaining, 550);
});

test('Minimum refill carries over and can force an earlier pit stop', () => {
    const p = planRace({...race, raceLaps:8, fuelPerLap:2, tankCapacity:10,
        required:2, open:1, close:5, refill:9, bufferLaps:1, stintMinutes:4, lapMinutes:1, lapSeconds:0});
    assert.deepEqual(p.stints.map(s => s.end), [1,5,8]);
    assert.equal(p.remaining, 400);
    assert.equal(p.loaded, 2000);
});

test('Conflicting windows, tank space and driving limits produce no invalid plan', () => {
    assert.equal(planRace({...race, required:2, open:10, close:10}).error, 'window');
    assert.equal(planRace({...race, required:2, open:10, close:11, refill:90}).error, 'rules');
    assert.equal(planRace({...race, stintMinutes:1, lapMinutes:1, lapSeconds:0.001}).error, 'duration');
});

test('Small constrained races agree with exhaustive pit placement', () => {
    let seed = 1337;
    const random = n => 1 + ((seed = seed * 16807 % 2147483647) % n);
    for (let trial=0; trial<3000; trial++) {
        const laps = 1 + random(8), fuel = random(4), tank = fuel + random(15);
        const required = random(4)-1, open = random(laps-1), close = open + random(laps-open)-1;
        const refill = random(tank), limit = random(6), margin = random(4)-1;
        const options = {raceMode:'laps', raceLaps:laps, fuelPerLap:fuel, tankCapacity:tank, required, open,
            close, refill, bufferLaps:margin, stintMinutes:limit, lapMinutes:1, lapSeconds:0};
        let min = Infinity;
        for (let mask=0; mask < 1 << (laps-1); mask++) {
            let start=0, inWindow=0, remaining=0, stops=0;
            for (let lap=1; lap<=laps; lap++) {
                if (lap < laps && !(mask & (1 << (lap-1)))) continue;
                const used = (lap-start)*fuel;
                const depart = Math.max(used + (lap===laps ? margin*fuel : 0), remaining + (start ? refill : 0));
                if (lap-start > limit || depart > tank) break;
                remaining = depart-used;
                if (lap===laps) {
                    if (inWindow>=required) min = Math.min(min, stops);
                    break;
                }
                if (lap>=open && lap<=close) inWindow++;
                stops++;
                start=lap;
            }
        }
        const p = planRace(options);
        assert.equal(p.feasible ? p.stops : Infinity, min, JSON.stringify(options));
    }
});

test('Manual stops recalculate loads and enforce stint limits, order and pit windows', () => {
    const p = planRace({...race,raceLaps:52});
    const moved = planRace.allocate(p,[27,52]);
    assert.deepEqual(moved.stints.map(s => s.fuel),[7425,7425]);
    assert.equal(planRace.allocate(p,[27,27,52]).error,'order');
    assert.equal(planRace.allocate(p,[52]).error,'limit');
    const constrained = planRace({...race,raceLaps:52,required:1,open:26,close:30});
    assert.equal(planRace.allocate(constrained,[25,52]).error,'window');
    assert.equal(planRace.allocate(constrained,[14,26,52]).stops,2);
});

test('In-race estimate carries fuel across the next stop and counts time remaining', () => {
    const p = planRace({...race, raceMode:'time', leftMs:1965000, completed:18,
        lapMinutes:1,lapSeconds:45.678,currentFuel:42.5});
    assert.equal(p.laps,19);
    assert.equal(p.offset+p.stints[0].end,33);
    assert.equal(p.stints[1].fuel,1525);
    assert.equal(p.remaining,550);
    assert.equal(planRace.allocate(p,[16,19]).error,'limit');
});

test('Current fuel, served stops and a driver at the limit can force an immediate stop', () => {
    const data = {...race, raceLaps:14, completed:18, currentFuel:36.5, priorStops:1,
        required:1,open:10,close:16,lapMinutes:1,lapSeconds:45,stintMinutes:60,driven:59};
    assert.equal(planRace(data).error,'window');
    const p = planRace({...data,served:1});
    assert.equal(p.stints[0].count,0);
    assert.equal(p.stints[1].fuel,750);
    assert.equal(planRace({...data,close:18}).stops,1);
    assert.equal(planRace({...data,currentFuel:91}).error,'initial');
});

test('Live mode never replaces measured fuel with a full tank', () => {
    const data = {...race,raceLaps:5,completed:12,currentFuel:14};
    const plans = planRace.compareRace(data);
    assert.equal(plans.nonstop.loaded,1400);
    assert.equal(plans.nonstop.remaining,25);
    assert.equal(plans.safe.stops,1);
    assert.equal(planRace({...data,currentFuel:0}).stints[0].end,0);
});

test('Gallon precision preserves exact tank fits and fractional live refills', () => {
    for (const factor of [3.785411784, 4.54609]) {
        const input = { ...race, raceLaps:10, fuelPerLap:0.723*factor,
            tankCapacity:7.23*factor, bufferLaps:0 };
        const p = planRace(input);
        assert.equal(p.stops,0);
        assert.equal(p.perTank,10);
        assert.equal(p.remaining,0);
        const live = planRace({...input,currentFuel:3.615*factor,refill:4*factor});
        assert.equal(live.stints[0].end,5);
        assert.equal(live.stints[1].fuel,Math.round(4*factor*live.volumeScale));
        assert.equal(live.remaining,Math.round(0.385*factor*live.volumeScale));
    }
});

test('Zero stint minutes removes the time cap but keeps fuel, window and live rules', () => {
    const data = {...race, raceLaps:22, lapMinutes:8, lapSeconds:30, stintMinutes:0};
    assert.equal(planRace({...data, stintMinutes:60}).stops,3);
    assert.equal(planRace(data).stops,0);
    assert.equal(planRace({...data, required:3, open:1, close:21}).stops,3);
    assert.equal(planRace({...data, currentFuel:90, driven:120}).stops,0);
    assert.equal(planRace({...data, tankCapacity:40}).stops,1);
});
