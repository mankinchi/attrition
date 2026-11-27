import { BATTLEFIELDS, CARDS } from '@attrition/engine'
import { createHash } from 'node:crypto'

/* oxlint-disable eslint(no-magic-numbers) -- short hash length */
export const DATA_VERSION = createHash('sha256')
	.update(JSON.stringify({ CARDS, BATTLEFIELDS }))
	.digest('hex')
	.slice(0, 12)
/* oxlint-enable eslint(no-magic-numbers) */
