import type { Snapshot } from '@attrition/server/protocol'

export type View = NonNullable<Snapshot['view']>
export type Pending = NonNullable<View['pending']>
export type OptionView = Pending['options'][number]
