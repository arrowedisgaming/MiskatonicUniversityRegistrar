import { describe, expect, it } from 'vitest';
import {
	makeDiceRollRequest,
	toRendererNotation,
	userFacingResults,
	validateDiceGroup
} from '$lib/dice/protocol';

describe('dice visual protocol', () => {
	it('converts multiple dice groups to predetermined renderer notation', () => {
		const request = makeDiceRollRequest([
			{ count: 3, sides: 6, results: [1, 4, 6] },
			{ count: 1, sides: 10, results: [9] }
		]);

		expect(toRendererNotation(request)).toEqual({
			notation: '3d6+1d10@1,4,6,9',
			results: [1, 4, 6, 9]
		});
	});

	it('expands d100 values to percentile dice for the renderer', () => {
		const request = makeDiceRollRequest([
			{ count: 3, sides: 100, results: [1, 73, 100] }
		]);

		expect(toRendererNotation(request)).toEqual({
			notation: '3d100+3d10@100,70,100,1,3,10',
			results: [100, 70, 100, 1, 3, 10]
		});
	});

	it('rejects impossible die results', () => {
		expect(() => validateDiceGroup({ count: 1, sides: 6, results: [7] })).toThrow(RangeError);
	});

	it('handles empty no-op requests', () => {
		const request = makeDiceRollRequest([{ count: 0, sides: 6, results: [] }]);

		expect(toRendererNotation(request)).toEqual({ notation: '0', results: [] });
	});

	it('exposes user-facing d100 results without percentile expansion', () => {
		const request = makeDiceRollRequest([
			{ count: 3, sides: 100, results: [1, 73, 100] },
			{ count: 1, sides: 6, results: [4] }
		]);

		// Renderer notation uses the expanded tens/ones representation (10 numbers)
		expect(toRendererNotation(request).results).toHaveLength(7);
		// User-facing results stay in the original 1..100 form (4 numbers)
		expect(userFacingResults(request)).toEqual([1, 73, 100, 4]);
	});
});

describe('bonus/penalty die notation (allTensDice)', () => {
	it('animates every drawn tens die alongside the shared ones die', () => {
		const request = makeDiceRollRequest([
			{ count: 1, sides: 100, results: [45], allTensDice: [40, 70] }
		]);

		expect(toRendererNotation(request)).toEqual({
			notation: '2d100+1d10@40,70,5',
			results: [40, 70, 5]
		});
	});

	it('maps a kept tens face of 0 to the 100 display face', () => {
		const request = makeDiceRollRequest([
			{ count: 1, sides: 100, results: [100], allTensDice: [0, 50] }
		]);

		expect(toRendererNotation(request)).toEqual({
			notation: '2d100+1d10@100,50,10',
			results: [100, 50, 10]
		});
	});

	it('rejects allTensDice on a non-d100 group', () => {
		expect(() =>
			validateDiceGroup({ count: 1, sides: 10, results: [5], allTensDice: [0, 50] })
		).toThrow(RangeError);
	});

	it('rejects allTensDice on a multi-result d100 group', () => {
		expect(() =>
			validateDiceGroup({ count: 2, sides: 100, results: [45, 60], allTensDice: [40, 70] })
		).toThrow(RangeError);
	});

	it('rejects tens faces that are not multiples of 10', () => {
		expect(() =>
			validateDiceGroup({ count: 1, sides: 100, results: [45], allTensDice: [40, 71] })
		).toThrow(RangeError);
	});

	it('rejects a kept result whose tens face is missing from allTensDice', () => {
		expect(() =>
			validateDiceGroup({ count: 1, sides: 100, results: [45], allTensDice: [20, 70] })
		).toThrow(RangeError);
	});

	it('rejects more than 3 tens dice', () => {
		expect(() =>
			validateDiceGroup({ count: 1, sides: 100, results: [45], allTensDice: [40, 50, 60, 70] })
		).toThrow(RangeError);
	});

	it('rejects fewer than 2 tens dice', () => {
		expect(() =>
			validateDiceGroup({ count: 1, sides: 100, results: [45], allTensDice: [40] })
		).toThrow(RangeError);
	});
});
