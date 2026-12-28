# ClockLines

Replay a distributed event log and compare Lamport timestamps with vector clocks and explicit dependency paths.

![ClockLines displaying three process lanes, ten events, three delivered messages and a causal path from E1 to E10.](./preview.png)

**[Download app ZIP](https://github.com/bini804/ClockLines/archive/refs/heads/main.zip)** · [Full-size preview](./preview.png) · [Tests](./test.cjs)

Extract the ZIP and open `index.html` in a modern browser. The example runs offline. Choose **Export JSON** to save results and **Load example** to reset.

## Try it

1. The initial comparison shows that E1 precedes E10. The highlighted path follows events E1, E3, E8, E9 and E10.
2. Choose E6 and E7. Their Lamport times are 4 and 2. Their vectors [2, 3, 0] and [0, 0, 2] are incomparable, so neither event could have influenced the other through the recorded dependencies.
3. Paste the following log and select **Replay log**. Compare E2 with E3, then E1 with E3.

```text
A send job
C local warm
B recv job
```

## Clock rules

Use one process, operation and label per line. IDs are case sensitive and accept up to eight letters, digits, dashes or underscores. Use local for internal work. Every send has a unique label and can be received once by another process. Unmatched sends stay in transit. The log accepts up to 80 events on eight processes.

Each event increments its process’s scalar clock and its own vector component. Receivers first take the maximum of the local and transmitted scalar times and the componentwise maxima of the vectors. The vector order follows first process appearance. One event precedes another when its vector is no greater in every component and strictly smaller in at least one.

A separate breadth-first search follows local and message dependencies backward to find a shortest causal path. Horizontal spacing reflects input order, not elapsed time. This simulator assumes that all relevant dependencies appear in the log. Unrecorded communication can change the result.

## Test and extend

Run `node --test test.cjs` in this folder with Node.js 20 or newer. No packages are required. The eight tests exercise [engine.js](./engine.js) independently of the interface. See [app.js](./app.js) for rendering and interaction and [style.css](./style.css) for layout.
