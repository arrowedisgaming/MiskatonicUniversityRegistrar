import { describe, it, expect } from 'vitest';
import {
	rollDie,
	rollDice,
	rollSum,
	roll3d6x5,
	roll2d6plus6x5,
	rollLuck,
	rollPercentileWithModifier,
	sequenceRng
} from '$lib/engine/dice';

describe('rollDie', () => {
	it('returns a value between 1 and sides (inclusive)', () => {
		for (let i = 0; i < 100; i++) {
			const result = rollDie(6);
			expect(result).toBeGreaterThanOrEqual(1);
			expect(result).toBeLessThanOrEqual(6);
		}
	});

	it('returns 1 for a d1', () => {
		expect(rollDie(1)).toBe(1);
	});
});

describe('rollDice', () => {
	it('returns the correct number of dice', () => {
		expect(rollDice(3, 6)).toHaveLength(3);
		expect(rollDice(5, 10)).toHaveLength(5);
	});

	it('each die is in range', () => {
		const results = rollDice(10, 20);
		for (const r of results) {
			expect(r).toBeGreaterThanOrEqual(1);
			expect(r).toBeLessThanOrEqual(20);
		}
	});
});

describe('rollSum', () => {
	it('returns correct total for rolled dice', () => {
		const { rolls, total } = rollSum(3, 6);
		expect(rolls).toHaveLength(3);
		expect(total).toBe(rolls.reduce((a, b) => a + b, 0));
	});
});

describe('roll3d6x5', () => {
	it('returns a value in the range 15-90', () => {
		for (let i = 0; i < 100; i++) {
			const { total } = roll3d6x5();
			expect(total).toBeGreaterThanOrEqual(15);
			expect(total).toBeLessThanOrEqual(90);
			expect(total % 5).toBe(0);
		}
	});

	it('returns exactly 3 individual die results', () => {
		const { rolls } = roll3d6x5();
		expect(rolls).toHaveLength(3);
	});
});

describe('roll2d6plus6x5', () => {
	it('returns a value in the range 40-90', () => {
		for (let i = 0; i < 100; i++) {
			const { total } = roll2d6plus6x5();
			expect(total).toBeGreaterThanOrEqual(40);
			expect(total).toBeLessThanOrEqual(90);
			expect(total % 5).toBe(0);
		}
	});

	it('returns exactly 2 individual die results', () => {
		const { rolls } = roll2d6plus6x5();
		expect(rolls).toHaveLength(2);
	});
});

describe('rollLuck', () => {
	it('returns a value in the range 15-90', () => {
		for (let i = 0; i < 100; i++) {
			const { total } = rollLuck();
			expect(total).toBeGreaterThanOrEqual(15);
			expect(total).toBeLessThanOrEqual(90);
		}
	});
});

describe('rollPercentileWithModifier', () => {
	it('behaves like a plain d100 roll when net modifier is 0', () => {
		const rng = sequenceRng([4, 6]);
		const result = rollPercentileWithModifier(0, rng);
		expect(result.tensDice).toEqual([30]);
		expect(result.onesDie).toBe(5);
		expect(result.candidates).toEqual([35]);
		expect(result.roll).toBe(35);
		expect(result.keptIndex).toBe(0);
		expect(result.netModifier).toBe(0);
	});

	it('bonus die keeps the lowest candidate', () => {
		const rng = sequenceRng([8, 3, 6]);
		const result = rollPercentileWithModifier(1, rng);
		expect(result.candidates).toEqual([75, 25]);
		expect(result.roll).toBe(25);
		expect(result.keptIndex).toBe(1);
	});

	it('penalty die keeps the highest candidate', () => {
		const rng = sequenceRng([8, 3, 6]);
		const result = rollPercentileWithModifier(-1, rng);
		expect(result.candidates).toEqual([75, 25]);
		expect(result.roll).toBe(75);
		expect(result.keptIndex).toBe(0);
	});

	it('treats a tens face of 00 with ones 0 as a candidate of 100', () => {
		const rng = sequenceRng([1, 6, 1]);
		const bonus = rollPercentileWithModifier(1, rng);
		expect(bonus.candidates).toEqual([100, 50]);
		expect(bonus.roll).toBe(50);
		expect(bonus.keptIndex).toBe(1);
	});

	it('penalty keeps the 100 candidate over a lower tens die', () => {
		const rng = sequenceRng([1, 6, 1]);
		const penalty = rollPercentileWithModifier(-1, rng);
		expect(penalty.candidates).toEqual([100, 50]);
		expect(penalty.roll).toBe(100);
		expect(penalty.keptIndex).toBe(0);
	});

	it('ties keep the first drawn die', () => {
		const rng = sequenceRng([1, 1, 1]);
		const result = rollPercentileWithModifier(1, rng);
		expect(result.candidates).toEqual([100, 100]);
		expect(result.roll).toBe(100);
		expect(result.keptIndex).toBe(0);
	});

	it('clamps net modifiers beyond the -2..2 range', () => {
		const bonusRng = sequenceRng([5, 5, 5, 5]);
		const bonus = rollPercentileWithModifier(5, bonusRng);
		expect(bonus.netModifier).toBe(2);
		expect(bonus.tensDice).toHaveLength(3);

		const penaltyRng = sequenceRng([5, 5, 5, 5]);
		const penalty = rollPercentileWithModifier(-7, penaltyRng);
		expect(penalty.netModifier).toBe(-2);
		expect(penalty.tensDice).toHaveLength(3);
	});

	it('reads a 0 tens die with nonzero ones normally, distinct from the 100 edge case', () => {
		const rng = sequenceRng([4, 1, 1]);
		const result = rollPercentileWithModifier(1, rng);
		expect(result.tensDice).toEqual([30, 0]);
		expect(result.onesDie).toBe(0);
		expect(result.candidates).toEqual([30, 100]);
		expect(result.roll).toBe(30);
		expect(result.keptIndex).toBe(0);
	});
});

describe('injectable RNG (sequenceRng)', () => {
	it('rollDie returns the next value from the sequence', () => {
		const rng = sequenceRng([4, 2, 6]);
		expect(rollDie(6, rng)).toBe(4);
		expect(rollDie(6, rng)).toBe(2);
		expect(rollDie(6, rng)).toBe(6);
	});

	it('rollSum sums deterministic draws', () => {
		const rng = sequenceRng([3, 5, 1]);
		const { rolls, total } = rollSum(3, 6, rng);
		expect(rolls).toEqual([3, 5, 1]);
		expect(total).toBe(9);
	});

	it('roll3d6x5 multiplies the deterministic sum by 5', () => {
		const rng = sequenceRng([6, 6, 6]);
		const { total } = roll3d6x5(rng);
		expect(total).toBe(90);
	});

	it('roll2d6plus6x5 applies the +6 before multiplying', () => {
		const rng = sequenceRng([1, 1]);
		const { total } = roll2d6plus6x5(rng);
		expect(total).toBe(40); // (2 + 6) * 5
	});

	it('throws when the sequence is exhausted', () => {
		const rng = sequenceRng([1]);
		rollDie(6, rng);
		expect(() => rollDie(6, rng)).toThrow(/exhausted/);
	});
});
