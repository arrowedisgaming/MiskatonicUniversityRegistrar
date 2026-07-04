export const DICE_SIDES = [3, 4, 6, 8, 10, 12, 20, 100] as const;

export type DiceSides = (typeof DICE_SIDES)[number];
export type DiceScheme = 'classic' | 'modern';

export interface DiceGroup {
	count: number;
	sides: DiceSides;
	results: number[];
	/**
	 * Tens face values (0..90, multiples of 10) rolled for a bonus/penalty d100
	 * check, in draw order. Only valid on a single-result d100 group; animates
	 * every tens die that was drawn while the group's single result stays the
	 * kept (effective) value.
	 */
	allTensDice?: number[];
}

export interface DiceRollRequest {
	groups: DiceGroup[];
	label?: string;
	scheme?: DiceScheme;
	reveal?: 'after-settle';
}

export interface RendererNotation {
	notation: string;
	results: number[];
}

const SUPPORTED_SIDES = new Set<number>(DICE_SIDES);

export function validateDiceGroup(group: DiceGroup): DiceGroup {
	if (!Number.isInteger(group.count) || group.count < 0) {
		throw new RangeError('Dice group count must be a non-negative integer.');
	}

	if (!SUPPORTED_SIDES.has(group.sides)) {
		throw new RangeError(`Unsupported die type: d${group.sides}.`);
	}

	if (group.results.length !== group.count) {
		throw new RangeError(`Expected ${group.count} d${group.sides} result${group.count === 1 ? '' : 's'}.`);
	}

	for (const result of group.results) {
		if (!Number.isInteger(result) || result < 1 || result > group.sides) {
			throw new RangeError(`Invalid d${group.sides} result: ${result}.`);
		}
	}

	if (group.allTensDice) {
		if (group.sides !== 100 || group.count !== 1) {
			throw new RangeError('allTensDice is only valid on a single-result d100 group.');
		}
		if (group.allTensDice.length < 2 || group.allTensDice.length > 3) {
			throw new RangeError('allTensDice must contain 2 or 3 tens dice.');
		}
		for (const tens of group.allTensDice) {
			if (!Number.isInteger(tens) || tens < 0 || tens > 90 || tens % 10 !== 0) {
				throw new RangeError(`Invalid tens die face: ${tens}.`);
			}
		}
		const keptTensFace = rawTensFace(group.results[0]);
		if (!group.allTensDice.includes(keptTensFace)) {
			throw new RangeError('The kept result must match one of the tens dice.');
		}
	}

	return group;
}

export function validateDiceRollRequest(request: DiceRollRequest): DiceRollRequest {
	for (const group of request.groups) {
		validateDiceGroup(group);
	}

	return request;
}

export function hasDiceToShow(request: DiceRollRequest): boolean {
	return request.groups.some((group) => group.count > 0);
}

/**
 * User-facing results in roll order. d100s stay as 1..100 instead of being
 * expanded into the renderer's tens/ones pair.
 */
export function userFacingResults(request: DiceRollRequest): number[] {
	return request.groups.flatMap((group) => group.results);
}

export function makeDiceRollRequest(
	groups: DiceGroup[],
	options: Omit<DiceRollRequest, 'groups'> = {}
): DiceRollRequest {
	return validateDiceRollRequest({ ...options, groups });
}

export function toRendererNotation(request: DiceRollRequest): RendererNotation {
	validateDiceRollRequest(request);

	const notationParts: string[] = [];
	const results: number[] = [];

	for (const group of request.groups) {
		if (group.count === 0) continue;

		if (group.sides === 100) {
			if (group.allTensDice) {
				notationParts.push(`${group.allTensDice.length}d100`, '1d10');
				for (const tens of group.allTensDice) {
					results.push(tens === 0 ? 100 : tens);
				}
				results.push(toPercentileOnesDie(group.results[0]));
				continue;
			}

			notationParts.push(`${group.count}d100`, `${group.count}d10`);
			for (const result of group.results) {
				results.push(toPercentileTensDie(result));
			}
			for (const result of group.results) {
				results.push(toPercentileOnesDie(result));
			}
			continue;
		}

		notationParts.push(`${group.count}d${group.sides}`);
		results.push(...group.results);
	}

	if (notationParts.length === 0) {
		return { notation: '0', results: [] };
	}

	return {
		notation: `${notationParts.join('+')}@${results.join(',')}`,
		results
	};
}

/** Raw tens face (0..90) implied by a kept d100 candidate; 100 implies a tens face of 0. */
function rawTensFace(result: number): number {
	if (result === 100) return 0;
	const ones = result % 10;
	return result - ones;
}

function toPercentileTensDie(result: number): number {
	if (result === 100) return 100;
	const tens = Math.floor(result / 10) * 10;
	return tens === 0 ? 100 : tens;
}

function toPercentileOnesDie(result: number): number {
	const ones = result % 10;
	return ones === 0 ? 10 : ones;
}
