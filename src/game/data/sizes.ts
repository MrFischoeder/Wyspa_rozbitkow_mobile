import type { BuildingId } from "./recipes";

/** Ile miejsca zajmują budowle, w metrach od środka. */
export const SIZE: Record<BuildingId, number> = { shelter: 1.8, campfire: 0.75, fireRing: 0.75, spit: 0.75, workshop: 1.1, loom: 1, decorticator: 1, tailor: 1.1, kiln: 1, collector: 0.9, waterFilter: 0.7, charcoalPile: 1.15, bridge: 1.2, dam: 1.2, windPump: 1.3, windQuern: 1.4, windSaw: 1.6, waterMill: 1.7, aqueduct: 0.35, basin: 1.15, kitchen: 1.1, dryer: 1, rack: 0.9, tripod: 0.8, oven: 1, bed: 1.75, coop: 1.2, goatPen: 2.6, hive: 0.45, waterHole: 0.8, dugWell: 1, well: 1.1, composter: 0.9, forge: 1.2, snare: 0.5, pit: 1.2, cage: 0.6, net: 1.2, palisade: 1.2, gate: 1.2, spikes: 1.2, pier: 1.5, watchtower: 1.45, bell: 0.75, rattle: 0.5, scarecrow: 0.5, slinger: 1 };

/** Te stanowiska stają także w domku, na parterze: szerokość i głębokość ich obrysu. */
export const INDOOR: Partial<Record<BuildingId, readonly [number, number]>> = { workshop: [1.9, 1], loom: [1.7, 0.9], tailor: [1.8, 1.04], decorticator: [1.4, 1.35], waterFilter: [1, 1], rack: [1.8, 1.42] };
