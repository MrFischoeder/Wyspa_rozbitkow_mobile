import { TRIAL } from "../src/game/data/balance";

// Na czas testowania gry stosy są większe (`TRIAL`). Zasady sprawdzamy w docelowym balansie, żeby nadal działały, gdy tryb testowy zniknie.
TRIAL.stack = 0;
