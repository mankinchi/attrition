import { MotionConfig } from 'motion/react'
import { Lobby, WaitingRoom } from './components/Lobby.tsx'
import { Setup } from './components/Setup.tsx'
import { Table } from './components/Table.tsx'
import { useConnection } from './connection.ts'

const Screen = () => {
	const connection = useConnection()
	const { snapshot } = connection
	if (!snapshot) return <Lobby connection={connection} />
	if (!snapshot.view) return <WaitingRoom code={snapshot.code} onLeave={connection.leaveRoom} />
	if (snapshot.view.phase === 'play' || snapshot.view.phase === 'over') {
		return <Table snapshot={snapshot} view={snapshot.view} connection={connection} />
	}
	return <Setup snapshot={snapshot} view={snapshot.view} connection={connection} />
}

export const App = () => (
	<MotionConfig reducedMotion="user">
		<Screen />
	</MotionConfig>
)
