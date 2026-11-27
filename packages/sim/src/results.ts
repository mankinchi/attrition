import { mkdirSync, writeFileSync } from 'node:fs'

export const RESULTS_DIR = new URL('../results/', import.meta.url)

/** Saves `<timestamp>-<suffix>.json` in packages/sim/results. */
export const saveResult = (suffix: string, data: unknown) => {
	mkdirSync(RESULTS_DIR, { recursive: true })
	const stamp = new Date().toISOString().replaceAll(':', '-').slice(0, 19)
	writeFileSync(new URL(`${stamp}-${suffix}.json`, RESULTS_DIR), JSON.stringify(data, null, '\t'))
}
