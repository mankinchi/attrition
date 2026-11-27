import { createHash, randomUUID } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { setTimeout as wait } from 'node:timers/promises'
import { parseArgs } from 'node:util'
import { ART_PROMPTS, type ArtKind, type ArtPrompt, SHARED_STYLE, SPECIES_LOOK } from './prompts.ts'

const { values } = parseArgs({
	options: {
		url: { type: 'string', default: 'http://127.0.0.1:8000' },
		checkpoint: { type: 'string', default: 'flux1-dev-fp8.safetensors' },
		steps: { type: 'string', default: '24' },
		only: { type: 'string' },
		'seed-offset': { type: 'string', default: '0' },
	},
})

/* oxlint-disable eslint(no-magic-numbers) -- image sizes, guidance and polling interval */
const SIZES: Record<ArtKind, [number, number]> = {
	card: [1024, 768],
	battlefield: [1344, 768],
	emblem: [768, 768],
	back: [768, 1024],
}
const GUIDANCE = 3.5
const POLL_MS = 1000
/* oxlint-enable eslint(no-magic-numbers) */

const OUT_DIR = new URL('../../client/public/art/', import.meta.url)
const clientId = randomUUID()

const getSeedForId = (id: string) =>
	createHash('sha256').update(id).digest().readUInt32BE(0) + Number(values['seed-offset'])

const buildPrompt = (art: ArtPrompt) =>
	[art.subject, art.species ? SPECIES_LOOK[art.species] : '', SHARED_STYLE].filter(Boolean).join(', ')

const buildWorkflow = (art: ArtPrompt) => {
	const [width, height] = SIZES[art.kind]
	return {
		checkpoint: { class_type: 'CheckpointLoaderSimple', inputs: { ckpt_name: values.checkpoint } },
		positive: { class_type: 'CLIPTextEncode', inputs: { text: buildPrompt(art), clip: ['checkpoint', 1] } },
		guidance: { class_type: 'FluxGuidance', inputs: { conditioning: ['positive', 0], guidance: GUIDANCE } },
		negative: { class_type: 'CLIPTextEncode', inputs: { text: '', clip: ['checkpoint', 1] } },
		latent: { class_type: 'EmptySD3LatentImage', inputs: { width, height, batch_size: 1 } },
		sampler: {
			class_type: 'KSampler',
			inputs: {
				model: ['checkpoint', 0],
				seed: getSeedForId(art.id),
				steps: Number(values.steps),
				cfg: 1,
				sampler_name: 'euler',
				scheduler: 'simple',
				positive: ['guidance', 0],
				negative: ['negative', 0],
				latent_image: ['latent', 0],
				denoise: 1,
			},
		},
		decode: { class_type: 'VAEDecode', inputs: { samples: ['sampler', 0], vae: ['checkpoint', 2] } },
		save: { class_type: 'SaveImage', inputs: { images: ['decode', 0], filename_prefix: `attrition/${art.id}` } },
	}
}

type HistoryEntry = {
	status?: { completed?: boolean; status_str?: string }
	outputs?: { save?: { images?: { filename: string; subfolder: string; type: string }[] } }
}

const requestJson = async <T>(path: string, init?: RequestInit) => {
	const response = await fetch(`${values.url}${path}`, init)
	if (!response.ok) throw new Error(`${path} failed: ${response.status} ${await response.text()}`)
	return (await response.json()) as T
}

const generateArt = async (art: ArtPrompt) => {
	const { prompt_id: promptId } = await requestJson<{ prompt_id: string }>('/prompt', {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ prompt: buildWorkflow(art), client_id: clientId }),
	})
	for (;;) {
		await wait(POLL_MS)
		const history = await requestJson<Record<string, HistoryEntry>>(`/history/${promptId}`)
		const entry = history[promptId]
		const image = entry?.outputs?.save?.images?.[0]
		if (entry?.status?.status_str === 'error') throw new Error(`ComfyUI failed on ${art.id}`)
		if (!image) {
			if (entry?.status?.completed) throw new Error(`ComfyUI finished ${art.id} without an image`)
			continue
		}
		const query = new URLSearchParams({ filename: image.filename, subfolder: image.subfolder, type: image.type })
		const response = await fetch(`${values.url}/view?${query}`)
		if (!response.ok) throw new Error(`Download of ${art.id} failed: ${response.status}`)
		writeFileSync(new URL(`${art.id}.png`, OUT_DIR), Buffer.from(await response.arrayBuffer()))
		return
	}
}

const wanted = values.only?.split(',')
const queue = ART_PROMPTS.filter((art) => !wanted || wanted.includes(art.id))
mkdirSync(OUT_DIR, { recursive: true })
for (const [index, art] of queue.entries()) {
	const startedAt = Date.now()
	await generateArt(art)
	console.log(`${index + 1}/${queue.length} ${art.id} (${((Date.now() - startedAt) / 1000).toFixed(0)}s)`)
}
