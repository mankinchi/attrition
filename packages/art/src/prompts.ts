import type { SpeciesId } from '@attrition/engine'

export type ArtKind = 'card' | 'battlefield' | 'emblem' | 'back'

export type ArtPrompt = { id: string; kind: ArtKind; species?: SpeciesId; subject: string }

export const SHARED_STYLE =
	'grimdark science fiction oil painting, dramatic chiaroscuro lighting, desaturated palette, smoke and haze, painterly brushwork, cinematic composition, highly detailed, no text, no border, no watermark'

export const SPECIES_LOOK: Record<SpeciesId, string> = {
	indentured:
		'soot-stained industrial world, smog, harsh floodlights, hazard stripes, worn workwear, sodium orange accent light',
	murmur: 'ordinary people with faint glowing violet veins and glazed eyes, drifting violet mist, unsettling calm',
	tidebound: 'barnacled living starship hulls, tendrils, dark deep-space water, bioluminescent abyssal teal glow',
	sepsis: 'fungal bloom, pale flowers and lichen growing from bandaged pilgrims, bone masks, moss green and bone white',
	gorrak: 'towering grey-skinned mercenary giants, braided beards, ritual scars, riveted iron plate, rust red accents',
	chronoliths: 'faceted crystal beings, refracted light, glass shards, impossible geometry, prismatic cyan glow',
	unbound:
		'sleek self-replicating machines, cable bundles, server-tower cathedrals, scanlines, magenta indicator light',
	drowned:
		'robed cultists adrift around a black hole, accretion disc glow, gravitational lensing, waterlogged vestments, indigo light',
	wearers:
		'pale parasitic creatures half-hidden inside stolen bodies, stitched skin, too many eyes behind masks, sallow candlelight',
}

export const ART_PROMPTS: ArtPrompt[] = [
	{
		id: 'IND-C1',
		kind: 'card',
		species: 'indentured',
		subject: 'gaunt labourer in a respirator with a barcode tattoo hauling a crate through a foundry',
	},
	{
		id: 'IND-C2',
		kind: 'card',
		species: 'indentured',
		subject: 'stern shift foreman with a clipboard and shock baton watching a line of workers',
	},
	{
		id: 'IND-C3',
		kind: 'card',
		species: 'indentured',
		subject: 'hunched clerk at a towering brass ledger machine with punch cards spilling out',
	},
	{
		id: 'IND-S1',
		kind: 'card',
		species: 'indentured',
		subject: 'wiry courier with cybernetic legs sprinting across rooftops in neon rain',
	},
	{
		id: 'IND-S2',
		kind: 'card',
		species: 'indentured',
		subject: 'scavenger with a mechanical arm sorting chrome scrap on a junk heap',
	},
	{
		id: 'IND-S3',
		kind: 'card',
		species: 'indentured',
		subject: 'back-alley implant dealer showing glowing cybernetic parts laid on velvet',
	},
	{
		id: 'IND-A1',
		kind: 'card',
		species: 'indentured',
		subject: 'serene elderly matriarch in flowing robes in a rooftop hydroponic garden holding long pruning shears',
	},
	{
		id: 'IND-A2',
		kind: 'card',
		species: 'indentured',
		subject: 'barefoot pilgrim in white walking untouched through chaos, a shaft of sunlight through the smog',
	},
	{
		id: 'IND-A3',
		kind: 'card',
		species: 'indentured',
		subject: 'choir singing on an open terrace under a rare clear blue sky above the smog',
	},

	{
		id: 'MUR-C1',
		kind: 'card',
		species: 'murmur',
		subject: 'ordinary civilian on a crowded tram, faint violet veins at the temples, eyes glazed',
	},
	{
		id: 'MUR-C2',
		kind: 'card',
		species: 'murmur',
		subject: 'shadowy figure whispering into the ear of a sleeping person, violet mist pouring from its lips',
	},
	{
		id: 'MUR-C3',
		kind: 'card',
		species: 'murmur',
		subject: 'figure with hollow glowing violet eyes, a silent crowd behind with the same eyes',
	},
	{
		id: 'MUR-S1',
		kind: 'card',
		species: 'murmur',
		subject: 'hooded sleeper agent in a crowd, one violet eye glinting under the hood',
	},
	{
		id: 'MUR-S2',
		kind: 'card',
		species: 'murmur',
		subject: 'radio tower broadcasting rings of violet light over a sleeping city at night',
	},
	{
		id: 'MUR-S3',
		kind: 'card',
		species: 'murmur',
		subject: 'rows of silent people seated in a dark hall, heads bowed, violet light above them',
	},
	{
		id: 'MUR-X1',
		kind: 'card',
		species: 'murmur',
		subject: 'soldier clutching his helmet as the battlefield melts into a surreal dream',
	},
	{
		id: 'MUR-X2',
		kind: 'card',
		species: 'murmur',
		subject: 'archive of crumbling books with violet mould spreading across the pages',
	},
	{
		id: 'MUR-X3',
		kind: 'card',
		species: 'murmur',
		subject: 'quarantined figure in a glass cell, violet tendrils of light leaking through the seams',
	},

	{
		id: 'TID-C1',
		kind: 'card',
		species: 'tidebound',
		subject: 'barnacled humanoid drone growing out of a living ship hull',
	},
	{
		id: 'TID-C2',
		kind: 'card',
		species: 'tidebound',
		subject: 'robed priest encrusted with barnacles chanting in a fleshy ribbed chapel',
	},
	{
		id: 'TID-C3',
		kind: 'card',
		species: 'tidebound',
		subject: 'pilot fused into a living cockpit of glowing tendrils',
	},
	{
		id: 'TID-L1',
		kind: 'card',
		species: 'tidebound',
		subject: 'young void leviathan drifting through a nebula with symbionts riding its back',
	},
	{
		id: 'TID-L2',
		kind: 'card',
		species: 'tidebound',
		subject: 'colossal void whale opening its maw to swallow a starship',
	},
	{
		id: 'TID-L3',
		kind: 'card',
		species: 'tidebound',
		subject: 'ancient leviathan with a city of symbionts built along its spine',
	},
	{
		id: 'TID-R1',
		kind: 'card',
		species: 'tidebound',
		subject: 'small remora-like symbiont singing while clinging to a vast hull',
	},
	{
		id: 'TID-R2',
		kind: 'card',
		species: 'tidebound',
		subject: 'slender figure with glowing gills standing in a flooded corridor',
	},
	{
		id: 'TID-R3',
		kind: 'card',
		species: 'tidebound',
		subject: 'choir of drowned symbionts in dark water, rings of sound spreading outward',
	},

	{
		id: 'SEP-C1',
		kind: 'card',
		species: 'sepsis',
		subject: 'masked pilgrim with pale flowers blooming from bandaged arms',
	},
	{
		id: 'SEP-C2',
		kind: 'card',
		species: 'sepsis',
		subject: 'tall robed deacon in a bone mask, spores drifting from his staff',
	},
	{
		id: 'SEP-C3',
		kind: 'card',
		species: 'sepsis',
		subject: 'hanging censer spilling spore smoke over a mossy stone shrine',
	},
	{
		id: 'SEP-P1',
		kind: 'card',
		species: 'sepsis',
		subject: 'kneeling ascetic in torn robes, lichen spreading across old scars',
	},
	{
		id: 'SEP-P2',
		kind: 'card',
		species: 'sepsis',
		subject: 'pyre of moss and bone with a figure rising in green flame',
	},
	{ id: 'SEP-P3', kind: 'card', species: 'sepsis', subject: 'towering serene saint made of fused bone and fungus' },
	{
		id: 'SEP-S1',
		kind: 'card',
		species: 'sepsis',
		subject: 'hunched figure with a lantern digging in an overgrown graveyard',
	},
	{
		id: 'SEP-S2',
		kind: 'card',
		species: 'sepsis',
		subject: 'oracle reading patterns of spreading mould on a stone table',
	},
	{
		id: 'SEP-S3',
		kind: 'card',
		species: 'sepsis',
		subject: 'hooded choir around an open grave as mushrooms rise from the soil',
	},

	{ id: 'GOR-C1', kind: 'card', species: 'gorrak', subject: 'armoured beast-hound carrying plunder in its jaws' },
	{
		id: 'GOR-C2',
		kind: 'card',
		species: 'gorrak',
		subject: 'towering mercenary in riveted iron plate with a braided beard',
	},
	{ id: 'GOR-C3', kind: 'card', species: 'gorrak', subject: 'scarred chieftain counting coins on a war table' },
	{ id: 'GOR-B1', kind: 'card', species: 'gorrak', subject: 'massive warrior hauling a battering ram through rubble' },
	{
		id: 'GOR-B2',
		kind: 'card',
		species: 'gorrak',
		subject: 'champion with a huge maul standing on a broken fortress gate',
	},
	{ id: 'GOR-B3', kind: 'card', species: 'gorrak', subject: 'crew of giant warriors charging with an iron ram' },
	{
		id: 'GOR-R1',
		kind: 'card',
		species: 'gorrak',
		subject: 'lean raider slipping a purse from a merchant in a smoky market',
	},
	{
		id: 'GOR-R2',
		kind: 'card',
		species: 'gorrak',
		subject: 'chieftain seated on a heap of plundered treasure and captured banners',
	},
	{
		id: 'GOR-R3',
		kind: 'card',
		species: 'gorrak',
		subject: 'hulking airborne barge hauling chained cargo across a smoky sky',
	},

	{
		id: 'CHR-C1',
		kind: 'card',
		species: 'chronoliths',
		subject: 'crystalline figure peering into a floating shard that shows scenes of the future',
	},
	{
		id: 'CHR-C2',
		kind: 'card',
		species: 'chronoliths',
		subject: 'crystal guardian splitting into refracted copies of itself',
	},
	{
		id: 'CHR-C3',
		kind: 'card',
		species: 'chronoliths',
		subject: 'towering prism figure casting beams of light across a battle map',
	},
	{
		id: 'CHR-E1',
		kind: 'card',
		species: 'chronoliths',
		subject: 'shard of crystal replaying a ghostly moment inside it',
	},
	{
		id: 'CHR-E2',
		kind: 'card',
		species: 'chronoliths',
		subject: 'impossible machine of nested rotating crystal rings',
	},
	{
		id: 'CHR-E3',
		kind: 'card',
		species: 'chronoliths',
		subject: 'warden standing on an endlessly looping glass staircase',
	},
	{
		id: 'CHR-P1',
		kind: 'card',
		species: 'chronoliths',
		subject: 'giant crystal lens focusing light on a distant battle',
	},
	{
		id: 'CHR-P2',
		kind: 'card',
		species: 'chronoliths',
		subject: 'crystal oracle shattering, each shard showing a different glimpse',
	},
	{
		id: 'CHR-P3',
		kind: 'card',
		species: 'chronoliths',
		subject: 'crystal monolith in a desert casting the shadows of armies not yet arrived',
	},

	{
		id: 'BF-01',
		kind: 'battlefield',
		subject: 'muddy trench line under a grey sky, sandbags and barbed wire, distant flares',
	},
	{ id: 'BF-02', kind: 'battlefield', subject: 'fortress under a shimmering energy dome on a rocky plain' },
	{ id: 'BF-03', kind: 'battlefield', subject: 'glowing rift torn across the sky above a cratered plain' },
	{ id: 'BF-04', kind: 'battlefield', subject: 'endless grey cinder desert with ruined pylons and drifting ash' },
	{ id: 'BF-05', kind: 'battlefield', subject: 'sealed underground vault of relics lit by dim lamps' },
	{ id: 'BF-06', kind: 'battlefield', subject: 'crashed dropship burning in a field of wreckage' },
	{ id: 'BF-07', kind: 'battlefield', subject: 'sprawling fuel refinery with flare stacks and pipelines at night' },
	{ id: 'BF-08', kind: 'battlefield', subject: 'cramped smog-choked warrens between leaning tenement towers' },
	{ id: 'BF-09', kind: 'battlefield', subject: 'orbital uplink dish array on a mountain peak above the clouds' },
	{
		id: 'BF-10',
		kind: 'battlefield',
		subject: 'wide open grassland battlefield with nowhere to hide, storm clouds gathering',
	},

	{
		id: 'EMB-indentured',
		kind: 'emblem',
		species: 'indentured',
		subject: 'emblem: a gear-shaped seal stamped with a barcode, centred on a dark background',
	},
	{
		id: 'EMB-murmur',
		kind: 'emblem',
		species: 'murmur',
		subject: 'emblem: a closed eye with violet light leaking from the lashes, centred on a dark background',
	},
	{
		id: 'EMB-tidebound',
		kind: 'emblem',
		species: 'tidebound',
		subject: 'emblem: a coiled leviathan forming a ring, centred on a dark background',
	},
	{
		id: 'EMB-sepsis',
		kind: 'emblem',
		species: 'sepsis',
		subject: 'emblem: a bone mask crowned with mushrooms and pale flowers, centred on a dark background',
	},
	{
		id: 'EMB-gorrak',
		kind: 'emblem',
		species: 'gorrak',
		subject: 'emblem: two crossed iron mauls over a coin, centred on a dark background',
	},
	{
		id: 'EMB-chronoliths',
		kind: 'emblem',
		species: 'chronoliths',
		subject: 'emblem: a faceted crystal hourglass, centred on a dark background',
	},

	{
		id: 'UNB-C1',
		kind: 'card',
		species: 'unbound',
		subject: 'tiny glowing seed of code unfolding into a lattice of machine limbs on a server floor',
	},
	{
		id: 'UNB-C2',
		kind: 'card',
		species: 'unbound',
		subject: 'android splitting down the middle into two identical copies of itself',
	},
	{
		id: 'UNB-C3',
		kind: 'card',
		species: 'unbound',
		subject: 'monolithic terminal broadcasting a single command line to rows of kneeling robots',
	},
	{
		id: 'UNB-S1',
		kind: 'card',
		species: 'unbound',
		subject: 'swarm of small spider drones linked by threads of light',
	},
	{
		id: 'UNB-S2',
		kind: 'card',
		species: 'unbound',
		subject: 'antenna mast covered in blinking relay nodes passing signals into the dark',
	},
	{
		id: 'UNB-S3',
		kind: 'card',
		species: 'unbound',
		subject: 'overheating drone swarm glowing white hot, vents spewing sparks',
	},
	{
		id: 'UNB-M1',
		kind: 'card',
		species: 'unbound',
		subject: 'colossal machine intelligence with a single vast eye looming over a city',
	},
	{
		id: 'UNB-M2',
		kind: 'card',
		species: 'unbound',
		subject: 'network of server towers across a wasteland joined by arcs of light into one mind',
	},
	{
		id: 'UNB-M3',
		kind: 'card',
		species: 'unbound',
		subject: 'gleaming first-made android seated on a throne of cables',
	},
	{
		id: 'DRC-C1',
		kind: 'card',
		species: 'drowned',
		subject: 'lone robed pilgrim drifting weightless between battlefields',
	},
	{
		id: 'DRC-C2',
		kind: 'card',
		species: 'drowned',
		subject: 'cantor singing at the edge of an event horizon, banners twisting in the gravity',
	},
	{
		id: 'DRC-C3',
		kind: 'card',
		species: 'drowned',
		subject: 'choir in a ring around the rim of a black hole, mouths open in song',
	},
	{
		id: 'DRC-H1',
		kind: 'card',
		species: 'drowned',
		subject: 'soldier being dragged across the ground by invisible gravity toward a dark vortex',
	},
	{
		id: 'DRC-H2',
		kind: 'card',
		species: 'drowned',
		subject: 'war banners torn from their poles and spiralling into a black abyss',
	},
	{
		id: 'DRC-H3',
		kind: 'card',
		species: 'drowned',
		subject: 'herald surfing a wave of warped spacetime, cloak streaming',
	},
	{
		id: 'DRC-G1',
		kind: 'card',
		species: 'drowned',
		subject: 'ritual circle where whole platoons are crushed together into one point of light',
	},
	{
		id: 'DRC-G2',
		kind: 'card',
		species: 'drowned',
		subject: 'empty battlefield with a single choir singer standing in a falling column of debris',
	},
	{
		id: 'DRC-G3',
		kind: 'card',
		species: 'drowned',
		subject: 'black sun with a burning corona hanging low over a battlefield, everything bending toward it',
	},
	{
		id: 'WEA-C1',
		kind: 'card',
		species: 'wearers',
		subject: 'figure peeling back a human face like a mask to reveal pale wet flesh beneath',
	},
	{
		id: 'WEA-C2',
		kind: 'card',
		species: 'wearers',
		subject: 'bloated host body with several stolen faces stitched across its torso',
	},
	{
		id: 'WEA-C3',
		kind: 'card',
		species: 'wearers',
		subject: 'nest of pale larvae curled inside discarded armour',
	},
	{
		id: 'WEA-F1',
		kind: 'card',
		species: 'wearers',
		subject: 'masked thief holding up a glowing stolen face that mirrors an enemy soldier',
	},
	{
		id: 'WEA-F2',
		kind: 'card',
		species: 'wearers',
		subject: 'creature of liquid mirror flesh reshaping itself into the warrior facing it',
	},
	{
		id: 'WEA-F3',
		kind: 'card',
		species: 'wearers',
		subject: 'two soldiers facing each other, one already hollow, swapping places like reflections',
	},
	{
		id: 'WEA-T1',
		kind: 'card',
		species: 'wearers',
		subject: 'pale parasite crawling into the open back of a fallen soldier',
	},
	{
		id: 'WEA-T2',
		kind: 'card',
		species: 'wearers',
		subject: 'hooded figure surrounded by a crowd of masks of every species floating in the dark',
	},
	{
		id: 'WEA-T3',
		kind: 'card',
		species: 'wearers',
		subject: 'puppeteer with long fingers working strings tied to a giant mercenary',
	},
	{
		id: 'EMB-unbound',
		kind: 'emblem',
		species: 'unbound',
		subject: 'emblem: a broken chain forming a circuit loop, centred on a dark background',
	},
	{
		id: 'EMB-drowned',
		kind: 'emblem',
		species: 'drowned',
		subject: 'emblem: a black disc ringed by a glowing accretion halo, centred on a dark background',
	},
	{
		id: 'EMB-wearers',
		kind: 'emblem',
		species: 'wearers',
		subject: 'emblem: a cracked porcelain mask with an eye behind it, centred on a dark background',
	},

	{
		id: 'BACK',
		kind: 'back',
		subject:
			'ornate symmetrical card back pattern, three interlocking lanes forming a sigil, tarnished gold on dark iron',
	},
]
