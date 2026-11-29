import { MotionConfig } from 'motion/react'
import { useState } from 'react'
import { Lobby, WaitingRoom } from './components/Lobby.tsx'
import { Setup } from './components/Setup.tsx'
import { Table } from './components/Table.tsx'
import { useConnection } from './connection.ts'

const Screen = () => {
	const connection = useConnection()
	const { snapshot } = connection
	const phase = snapshot?.view?.phase
	const [previousPhase, setPreviousPhase] = useState(phase)
	const [isRevealing, setRevealing] = useState(false)
	if (phase !== previousPhase) {
		setPreviousPhase(phase)
		setRevealing(previousPhase === 'banners' && phase === 'play')
	}
	if (!snapshot) return <Lobby connection={connection} />
	if (!snapshot.view) return <WaitingRoom code={snapshot.code} onLeave={connection.leaveRoom} />
	if ((snapshot.view.phase === 'play' || snapshot.view.phase === 'over') && !isRevealing) {
		return <Table snapshot={snapshot} view={snapshot.view} connection={connection} />
	}
	return (
		<Setup snapshot={snapshot} view={snapshot.view} connection={connection} onRevealDone={() => setRevealing(false)} />
	)
}

export const App = () => (
	<MotionConfig reducedMotion="user">
		<Screen />
	</MotionConfig>
)
