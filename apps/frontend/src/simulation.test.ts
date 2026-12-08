import { describe, expect, it } from "vitest";
import { createSimulation } from "./simulation";

describe("coffee simulation", () => {
  it("replays a seed and stops while paused", () => {
    const sim = createSimulation();
    for (let i = 0; i < 16; i++) sim.tick();
    const events = JSON.stringify(sim.state.events);
    sim.reset();
    for (let i = 0; i < 16; i++) sim.tick();
    expect(JSON.stringify(sim.state.events)).toBe(events);
    sim.state.paused = true;
    sim.tick();
    expect(JSON.stringify(sim.state.events)).toBe(events);
  });
  it("requires a recovery observation after human actions", () => {
    const sim = createSimulation();
    sim.fault();
    sim.action(1, "task");
    sim.action(1, "message");
    expect(sim.state.shops[1]!.verified).toBe(false);
    sim.recover();
    expect(sim.state.shops[1]!.verified).toBe(true);
    expect(sim.status(sim.state.shops[1]!)).toBe("NORMAL");
  });
  it("treats a lost POS as unknown and does not invent sales from it", () => {
    const sim = createSimulation();
    sim.losePos();
    sim.tick();
    expect(sim.status(sim.state.shops[0]!)).toBe("UNKNOWN");
    expect(
      sim.state.events.filter((e) => e.shop === 0 && e.kind === "Sale"),
    ).toHaveLength(0);
    sim.reset();
    expect(sim.status(sim.state.shops[0]!)).toBe("NORMAL");
  });
});

describe("business chart", () => {
  it("marks unavailable minutes as gaps and keeps observed sales", async () => {
    const { businessSeries } = await import("./simulation");
    const sim = createSimulation();
    expect(
      businessSeries(sim.state.events, sim.state.now).every((v) => v === null),
    ).toBe(true);
    sim.tick();
    expect(
      businessSeries(sim.state.events, sim.state.now).at(-1),
    ).not.toBeNull();
    sim.losePos();
    sim.tick();
    expect(businessSeries(sim.state.events, sim.state.now).at(-1)).toBeNull();
  });
});
