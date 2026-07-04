/**
 * Pure dice math — no animation, no side effects.
 *
 * RNG is injectable so tests can drive deterministic outcomes. The default RNG
 * uses crypto.getRandomValues with rejection sampling to avoid modulo bias,
 * falling back to Math.random in environments that lack crypto.
 */

/** Returns a uniformly random integer in [1, sides]. */
export type Rng = (sides: number) => number;

export const cryptoRng: Rng = (sides: number) => {
	if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
		const max = Math.floor(0x100000000 / sides) * sides;
		const array = new Uint32Array(1);
		let value: number;
		do {
			globalThis.crypto.getRandomValues(array);
			value = array[0];
		} while (value >= max);
		return (value % sides) + 1;
	}
	return Math.floor(Math.random() * sides) + 1;
};

/** Build a deterministic RNG from a fixed result sequence — for tests only. */
export function sequenceRng(values: number[]): Rng {
	let i = 0;
	return () => {
		if (i >= values.length) {
			throw new Error(`sequenceRng exhausted after ${values.length} draws`);
		}
		return values[i++];
	};
}

/** Roll a single die with the given number of sides */
export function rollDie(sides: number, rng: Rng = cryptoRng): number {
	return rng(sides);
}

/** Roll multiple dice and return individual results */
export function rollDice(count: number, sides: number, rng: Rng = cryptoRng): number[] {
	return Array.from({ length: count }, () => rng(sides));
}

/** Roll NdS and return the sum */
export function rollSum(
	count: number,
	sides: number,
	rng: Rng = cryptoRng
): { rolls: number[]; total: number } {
	const rolls = rollDice(count, sides, rng);
	return { rolls, total: rolls.reduce((a, b) => a + b, 0) };
}

/** Roll 3d6 × 5 (for STR, CON, DEX, APP, POW) */
export function roll3d6x5(rng: Rng = cryptoRng): { rolls: number[]; total: number } {
	const { rolls, total } = rollSum(3, 6, rng);
	return { rolls, total: total * 5 };
}

/** Roll (2d6+6) × 5 (for SIZ, INT, EDU) */
export function roll2d6plus6x5(rng: Rng = cryptoRng): { rolls: number[]; total: number } {
	const { rolls, total } = rollSum(2, 6, rng);
	return { rolls, total: (total + 6) * 5 };
}

/** Roll Luck: 3d6 × 5 */
export function rollLuck(rng: Rng = cryptoRng): { rolls: number[]; total: number } {
	return roll3d6x5(rng);
}

export interface PercentileModifierRoll {
	/** Tens face values in draw order (0, 10, ..., 90); index 0 is the base die. */
	tensDice: number[];
	/** Ones face value, 0-9, shared by every candidate. */
	onesDie: number;
	/** One candidate per tens die, 1..100 (a tens face of 0 with onesDie 0 reads as 100). */
	candidates: number[];
	/** Index into tensDice/candidates of the kept die; ties keep the first drawn. */
	keptIndex: number;
	/** Effective d100 result, 1..100. */
	roll: number;
	/** Net modifier actually applied, clamped to [-2, 2]. Positive = bonus, negative = penalty. */
	netModifier: number;
}

/**
 * Roll a CoC 7e percentile check with bonus/penalty dice. netModifier > 0 draws
 * that many extra tens dice and keeps the lowest resulting candidate (bonus);
 * netModifier < 0 keeps the highest (penalty). Draw order is all tens dice
 * first, then the single ones die — tests relying on sequenceRng depend on
 * this order. netModifier is clamped to [-2, 2]; 0 behaves identically to a
 * plain rollDie(100).
 */
export function rollPercentileWithModifier(
	netModifier: number,
	rng: Rng = cryptoRng
): PercentileModifierRoll {
	const net = Math.max(-2, Math.min(2, Math.trunc(netModifier)));
	const tensCount = 1 + Math.abs(net);

	const tensDice = Array.from({ length: tensCount }, () => (rng(10) - 1) * 10);
	const onesDie = rng(10) - 1;
	const candidates = tensDice.map((tens) => (tens + onesDie === 0 ? 100 : tens + onesDie));

	let keptIndex = 0;
	for (let i = 1; i < candidates.length; i++) {
		if (net > 0 ? candidates[i] < candidates[keptIndex] : candidates[i] > candidates[keptIndex]) {
			keptIndex = i;
		}
	}

	return {
		tensDice,
		onesDie,
		candidates,
		keptIndex,
		roll: candidates[keptIndex],
		netModifier: net
	};
}
