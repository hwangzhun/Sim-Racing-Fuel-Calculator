[简体中文](README.md) · [English](README.en.md)

# Sim Racing Fuel Calculator

[Open the calculator](https://fuel.hwangzhun.com/) · For ACC, iRacing, AMS2 and other racing simulators

Plan your starting fuel, pit laps and refills. If your pace or fuel consumption changes during the race, use the fuel left in the tank to recalculate the remaining stints.

Hosting an ACC race? Use [ACC Pitwall](https://acc-pit-wall.hwangzhun.com/en/) to schedule sessions, manage entries and deploy a dedicated server.

## Quick start

1. Select **Pre-race**. For a timed race, enter the duration and average lap time. For a lap race, enter the number of laps.
2. Choose litres, US gallons or imperial gallons in the top right. Enter fuel per lap and tank capacity. Use the average consumption from several consecutive practice laps.
3. Set the **safety margin** from 0 to 10 laps. It defaults to 2 laps. Enter `0` to keep it off.
4. Click **Calculate** and select a strategy. Click **Calculate** again after changing inputs.

### Example — Can you finish 32 laps without stopping?

Assume **2.75 L per lap**, a **90 L tank**, a **2-lap margin** and no mandatory stops or driving time limits.

| Strategy | Starting fuel | Pit plan | Fuel at finish |
|---|---:|---|---:|
| Full tank | 90 L | No stops | 2 L |
| Minimum stops | 88 L | No stops | 0 L |
| Full margin | 85.25 L | Add 8.25 L after lap 31 | 5.5 L |

The race takes 88 L, so one tank is enough. Finishing with two laps of fuel in reserve takes 93.5 L in total. That exceeds tank capacity, so **Full margin** adds a stop.

**START** is your starting fuel. **PIT** shows how much to add after accounting for fuel left in the tank. If the PIT 1 stint starts on lap 32, pit at the end of lap 31.

## Adjust stops and driver rotations

- **Mandatory stops** — Enter the required stop count, pit window and minimum refill. The window includes both endpoints. For a window of laps 10–20, stopping after lap 10 or 20 counts. ◆ marks stops inside the window.
- **Endurance mode** — Enter at least two distinct driver names separated by commas and an average lap time. Drivers rotate in order at every stop, cycling back to the first driver. Leave the stint limit blank or enter `0` for unlimited stint time. Check the driver chart for driving and rest periods.
- **Manual adjustments** — Drag a white handle on the race chart, or select a PIT number, enter the number of laps completed at the stop and click **Apply**. Invalid changes leave the previous plan intact.
- **Save and share** — Select **Copy strategy** or open **Poster** to download all stints in one PNG. Save manual edits before changing inputs, switching strategies or sessions, or reloading the page. Shared plans include driver names.

## During the race

1. Select **In race** at the end of a lap before refuelling. Enter laps completed, current fuel, stops made and time or laps left.
2. Update your recent pace and fuel consumption. Keep the pit window in absolute race laps and enter how many stops you have served inside it. If a stint limit applies, enter the minutes already driven in this stint.
3. Click **Calculate**. **NOW** shows your current fuel. A zero-lap NOW stint means pit immediately. PIT 1 is your next stop.
4. Open **Race display** in fullscreen or a separate window. Keep the main page open, start the timer manually and click **Pit done · Next** after each stop. The display does not read game telemetry or update race inputs. Lap races need a lap time for the countdown.

## Useful tips

- **Estimates** — Timed races round up to the next whole lap unless the duration divides evenly. Estimates assume steady consumption and exclude formation laps, pit time loss and game-specific finish rules.
- **ACC BOP** — Choose a track and class, then search for a car. The first lookup and manual refreshes require an internet connection to Low Fuel Motorsport.
- **Saved settings** — The browser remembers your setup and driver roster. In-race progress lasts only for the current page. On shared devices, use **Reset** to clear the setup while keeping language and unit preferences.

## Local use and deployment

Open `index.html` for offline calculations. Run `npm ci` and `npm run dev` for development, `npm test` for tests and `npm run build` to generate the deployable `dist/` folder.

## License

See the [license notice in the Chinese README](README.md#许可).
