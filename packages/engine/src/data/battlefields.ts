import type { BattlefieldDef } from '../types.ts'

export const BATTLEFIELDS: BattlefieldDef[] = [
	{ id: 'BF-01', name: 'Trench Line', rule: { kind: 'noShift' } },
	{ id: 'BF-02', name: 'Shield Bastion', rule: { kind: 'thresholdBonus', amount: 3 } },
	{ id: 'BF-03', name: 'Void Scar', rule: { kind: 'surgeTwice' } },
	{ id: 'BF-04', name: 'Cinder Flats', rule: { kind: 'noStance' } },
	{ id: 'BF-05', name: 'Reliquary Vault', rule: { kind: 'noPresence' } },
	{ id: 'BF-06', name: 'Crashed Dropship', rule: { kind: 'uncoveredBonus', amount: 2 } },
	{ id: 'BF-07', name: 'Fuel Refinery', rule: { kind: 'winnerDraws', count: 2 } },
	{ id: 'BF-08', name: 'Smog Warrens', rule: { kind: 'faceDownBonus', amount: 1 } },
	{ id: 'BF-09', name: 'Orbital Uplink', rule: { kind: 'leaderSeesHand' } },
	{ id: 'BF-10', name: 'Open Ground', rule: { kind: 'noFaceDown' } },
]
