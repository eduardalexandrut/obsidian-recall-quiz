/** Fisher-Yates shuffle. Returns a new array; the input is untouched. */
export function shuffled<T>(items: T[], rand: () => number = Math.random): T[] {
	const out = items.slice();
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(rand() * (i + 1));
		const tmp = out[i];
		out[i] = out[j];
		out[j] = tmp;
	}
	return out;
}
