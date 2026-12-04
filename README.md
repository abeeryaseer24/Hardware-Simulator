# Benchnote

A free virtual breadboard for electrical and electronic engineering students. Build and test any digital or analog circuit with real chips, parts and bench instruments. The most common lab experiments are included as ready-made examples.

**Live site:** https://abeeryaseer24.github.io/Hardware-Simulator/

## Sections

| Section | What it does |
|---|---|
| **Practice** | The main tool: one breadboard with every part, digital chips (simulated as real driven pins) and analog parts together, plus all the bench instruments. |
| **Digital Lab** | A free digital breadboard: 30 real 74xx chips, switches, LEDs, 7-segment display, clock, pulsers and logic probe. 29 common experiments included as ready-made examples. Also holds the **K-Map solver** (K-map, truth table, Boolean expression, minterm and maxterm input). |
| **Analog Lab** | A free analog breadboard with a DC supply (±12 V, two variable outputs), function generator, multimeter (DC volts, true-RMS AC volts, resistance, continuity), two DC ammeters, a moving-iron AC voltmeter and AC ammeter, a two-channel oscilloscope (trigger, automatic measurements, X-Y, FFT), switches, constant-current source and potentiometer. An **Analyse** tab draws a live schematic of your board, a Bode plot and part curves. 25 common experiments included as ready-made examples. |
| **Hardware Lab** | Experiments on real machines that can't go on a breadboard, covering the single-phase transformer and DC machines. Transformer: interactive anatomy, theory and equivalent circuit, wiring diagrams for the open-circuit, short-circuit and polarity tests (full diagram with tap-to-trace, step-by-step build, and a wire-it-yourself check), a results calculator, viva questions and a printable revision sheet. DC machines: DC machine anatomy, the 3-point starter, shunt-motor speed control and Swinburne's test, and the shunt generator's open-circuit characteristic and load test, with a speed-control explorer, a voltage build-up (critical resistance) explorer and an efficiency calculator. |
| **Tools** | Resistor and capacitor codes, LED resistor, Ohm's law and dividers, RC/RLC, op-amp gain, 555 timer, number bases and codes. |
| **Learn** | Breadboard basics with a pinout library (inputs and outputs listed for every chip), a printable revision sheet, and a free-form schematic sandbox. |

## Ready-made examples

The free breadboard is the main tool. On top of it, common lab experiments come pre-built. Each example has:

1. **Overview** – aim, theory, procedure, circuit diagram or truth table, components and expected results.
2. **Reference build** – the circuit wired on the breadboard and running. Step through the build one part or wire at a time.
3. **Practice** – an empty breadboard below the reference. Build it yourself, then press **Check**:
   - digital circuits are tested against every row of the truth table (or the clocked sequence);
   - analog circuits are compared with the reference part by part (voltage across and current through each component).

Progress is saved in the browser, and finished experiments are ticked in the list.

Every example also has **Find the fault** (one hidden mistake to track down and fix), and both labs offer **Lab exam practice** (a random task with a timer, graded on submit). Analog experiments that vary a source have an observation table with a built-in graph.

### Bench instruments and analysis (Analog Lab)

- **Multimeter selector:** V⎓, V~ (true RMS of the AC part, like a bench DMM), Ω and continuity (beeps below 50 Ω). Resistance is measured with the meter's own 1 V test source behind 10 kΩ, so it reads true only with the power off.
- **AC voltmeter and AC ammeter:** moving-iron pointer meters on the bottom row of the trainer, with three ranges each. They read the true RMS of the whole signal (AC and DC together) over whole cycles, the scale is crowded near zero as on the real instrument, and the needle hits the stop with "OVER" when the range is too small.
- **Realistic mode** (off by default): ±5 % resistors, ±10 % ceramic and ±20 % electrolytic capacitors, meter accuracy and a little noise, a 10 MΩ multimeter input and a voltmeter that draws current, and parts that burn out when overloaded for a while (LEDs, resistors, reversed electrolytics).
- **Scope:** edge trigger on CH1 or CH2 (rising or falling, level or automatic 50 %), timebase and V/div, measurements (Vpp, RMS, mean, frequency, duty cycle, 10–90 % rise time), X-Y mode and an FFT.
- **Analyse tab:** a schematic drawn live from the breadboard with every net named and a netlist; a **Bode plot** of the board (small-signal AC analysis at the DC operating point, CH2 against CH1 or the generator, with the −3 dB points); and a **curve tracer** for resistors, diodes, LEDs, Zeners, BJTs and the MOSFET using the same part models as the board.
- **Find the fault** can also hide a part that is open inside, which only the meters (Ω with the power off) reveal.

### Projects, help and the first build

- **Projects** (both benches): save the board under a name with a small picture, open, rename, duplicate or delete it, and export or import a `.benchnote.json` file to move it between devices. Projects are kept in the browser.
- **?** opens a short guide to gestures, shortcuts and instruments.
- A **60-second first build** (resistor + LED on VAR 1, then a voltage measurement) starts on the first visit to the empty free analog board; it can be skipped and restarted from **?**.

### Parts

Resistors, capacitors (ceramic and electrolytic), inductors, 1N4007, LEDs, Zeners, BC547/BC557, BD139, IRF540, µA741, LM358, NE555, LM7805, and 31 logic chips from the 7400 series plus the CD4017.

### Analog experiments

Ohm's law · series and parallel resistors · voltage divider · KVL and KCL · superposition · Thevenin · Norton · maximum power transfer · RC charging and discharging · RC low-pass and high-pass filters · series RLC · diode characteristic · half-wave rectifier · clipper · Zener regulator · LED · BJT switch · common-emitter amplifier · 741 inverting, non-inverting, follower, summing, comparator and integrator

### Digital experiments

Basic gates · NAND and NOR universality · half and full adder · half subtractor · 7483 adder · 7485 comparator · 74153 MUX · Boolean function with 74151 · 74138 decoder · 74155 demux · 74148 encoder · 7447 BCD to 7-segment · SR latch · 7474 D flip-flop · 7476 JK flip-flop · 7493 counter · 7490 + 7447 decade counter · 74161 mod-10 counter · 74194 shift register

## Adding a hardware experiment

Write a module like `js/hardware/transformer.js` (id, title, group, aim and a list of sections) and add it to `js/hardware/registry.js`. Wiring diagrams are plain data (parts placed on a canvas, wires between named terminals) drawn by `js/hardware/wiring.js`, so a new experiment needs no new drawing code.

## Share and offline

- **Share:** the Share button on any breadboard makes a link that carries the whole circuit (packed into the part after `#`). Your friend opens it and gets the same board. Nothing is uploaded.
- **Offline:** after the first visit the app is stored on the device and works with no internet. On a phone it can be added to the home screen like an app.

## How the simulation works

- **Digital:** the breadboard is reduced to electrical nodes; chips are evaluated until the circuit settles, with detection of output conflicts, floating inputs, unpowered or reversed chips, and oscillation.
- **Analog:** modified nodal analysis with backward-Euler models for capacitors and inductors and Newton–Raphson iteration for diodes, BJTs and op-amps. Every circuit starts from its DC operating point.
- **AC analysis (Bode plot):** every part is linearised at the operating point and a complex MNA system is solved at each frequency. Op-amps get a single-pole open-loop gain with a 1 MHz gain-bandwidth product; the time-domain simulation keeps its ideal op-amp.
- **K-map:** Quine–McCluskey plus an exact minimum cover.

Plain HTML, CSS and JavaScript modules. No build step, no dependencies.

## Run locally

```bash
python -m http.server 8000
```

Open http://localhost:8000.

## Tests

Regression tests live in `tests/` and are for development only (they are not part of the site and are not deployed). They use Playwright with the Chrome already installed on the machine.

```bash
cd tests
npm install
npm test
```

They cover every page loading cleanly, the K-map solver, the analog solver and saving, the digital board, the Hardware Lab pages and wiring quiz, phone scrolling over the board, the AC meters, ohms, overload and burn-out, the live schematic, the Bode plot and curve tracer against textbook values, the scope's measurements, trigger and FFT, and projects, file export and import, help and the tutorial.

## Rolling back

The version before the December 2026 refinements is kept as the tag `baseline-pre-refinement` (and the branch `backup/pre-refinement`). To return to it:

```bash
git checkout main
git revert --no-edit baseline-pre-refinement..HEAD
git push
```

This keeps the history and leaves saved boards in the browser untouched. Single changes can also be undone one at a time:

- **Phone scrolling over the board:** set `ENABLED = false` in `js/shared/touchgate.js`.
- **Phone layout tweaks** (folded intro line, toolbar fade, slimmer bar in landscape): delete the block marked "refinements, 2026-12" at the end of `css/lab.css`.
- **Hardware Lab:** remove its entry from `NAV` in `js/shared/site.js` and its card in `index.html`.

### The December 2026 instrument and project additions

Each one ends at a tag, in this order: `baseline-pre-phase2` (before any of them), `feature-ac-meters`, `feature-live-schematic`, `feature-analysis-tools`, `feature-projects-help`. To go back to any of those points, revert everything after it:

```bash
git revert --no-edit feature-analysis-tools..HEAD   # example: drop projects, help and the tutorial
git push
```

Several of them can also be switched off without touching other code, in `js/shared/features.js`: `analyse` (the Analyse tab), `projects`, `help`, `tour` (the first-build tutorial) and `realistic` (the Realistic button). Saved boards and projects stay in the browser either way.

## Credits

Designed and developed by **Talha Yaseer Abeer**.

© 2026 Talha Yaseer Abeer. All rights reserved. Free to use for personal study; redistribution or reuse of the code or content requires the author's permission.
