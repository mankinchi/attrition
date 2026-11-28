import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CARDS } from './data/cards.ts'
import { describeCard } from './text.ts'

const rows = readFileSync(new URL('../../../docs/CARDS.md', import.meta.url), 'utf8')
	.split(/\r?\n/)
	.filter((line) => /^\| [A-Z]{3}-[A-Z]\d \|/.test(line))

describe('docs/CARDS.md', () => {
	it.each(CARDS)('matches describeCard for $id', (card) => {
		expect.hasAssertions()
		const text = describeCard(card)
		const cells = [text.presence, text.surge, text.stance].map((cell) => (cell ?? '—').replaceAll('’', "'"))

		expect(rows.find((row) => row.startsWith(`| ${card.id} |`))).toBe(
			`| ${card.id} | ${card.name} | ${card.value} | ${cells.join(' | ')} |`,
		)
	})
})
