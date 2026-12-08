# CT Coffee UX prototype v0.1

**Implementation:** frontend-only simulation for Issue #24. Synthetic observations and illustrative locations in Ghana; not RAT, a real integration, a pilot, or evidence of economic value. ADR-0001 and ADR-0002 remain unchanged. No external map provider is used.

The simulation advances one simulated minute every two seconds. Reset returns to seed 24 and a fixed simulated clock; pause stops automatic ticks. POS and machine observations are generated separately. The rolling window is 15 simulated minutes; its baseline is illustrative, not a KPI. Until the window fills, rates are partial. A stale POS makes sales unknown. Events are bounded in memory and disappear on reload.

Open Scenarios, choose Machine fault, select Accra 02, assign an inspection and record an employee message. Neither action verifies recovery. Recovery observation supplies a subsequent synthetic machine observation. POS loss makes Accra 01 unknown; Recovery observation restores its synthetic heartbeat. Reset restores the initial state. The journal and selected location are independent. Backend status comes from `/api/system/info`, separately from simulated awareness.

UAT deployment, public URL and post-deployment evidence are blocked pending the owner's environment and an agreed delivery method. This prototype does not implement the independent RAT simulator.

Current prototype limitations: the scenario and event vocabulary is partly English in the Russian locale. Navigation entries for Locations, Incidents and Events are planned; the top status opens the first exception. The business chart marks minutes without complete POS observations with a grey hatched placeholder at the chart maximum; its height is illustrative, not a sale or an estimate. The baseline is illustrative. The map is schematic and no geographic provider or pan/zoom is implemented. These are follow-up items, not evidence that every Issue #24 acceptance criterion is complete.
