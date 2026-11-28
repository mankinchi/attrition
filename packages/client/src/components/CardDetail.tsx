import { useEffect, useRef } from 'react'
import { getKeywordsForCard } from '../cards.ts'
import { Card } from './Card.tsx'

export const CardDetail = ({ defId, onClose }: { defId: string; onClose: () => void }) => {
	const keywords = getKeywordsForCard(defId)
	const closeRef = useRef<HTMLButtonElement>(null)

	useEffect(() => {
		const opener = document.activeElement
		closeRef.current?.focus()
		return () => {
			if (opener instanceof HTMLElement) opener.focus()
		}
	}, [])

	useEffect(() => {
		const closeOnEscape = (event: KeyboardEvent) => {
			if (event.key === 'Escape') onClose()
		}
		window.addEventListener('keydown', closeOnEscape)
		return () => window.removeEventListener('keydown', closeOnEscape)
	}, [onClose])

	return (
		<div
			role="dialog"
			aria-modal="true"
			aria-label="Card detail"
			onClick={onClose}
			className="fixed inset-0 z-50 flex overflow-y-auto bg-ink/85 p-4"
		>
			<div
				className="m-auto flex flex-col items-center gap-3 md:flex-row md:items-start"
				onClick={(event) => event.stopPropagation()}
			>
				<Card defId={defId} size="lg" />
				{keywords.length > 0 && (
					<ul className="flex w-72 flex-col gap-2 md:w-60">
						{keywords.map((keyword) => (
							<li key={keyword.name} className="rounded-lg border border-line bg-panel p-3">
								<p className="font-display text-lg font-semibold tracking-wide text-ember">{keyword.name}</p>
								<p className="text-sm leading-snug text-bone">{keyword.reminder}</p>
							</li>
						))}
					</ul>
				)}
			</div>
			<button
				ref={closeRef}
				type="button"
				onClick={onClose}
				className="fixed top-3 right-3 rounded-md border border-line bg-panel px-3 py-1.5 text-sm text-ash hover:text-bone"
			>
				Close
			</button>
		</div>
	)
}
