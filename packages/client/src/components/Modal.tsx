import { type ReactNode, useEffect, useRef } from 'react'

type ModalProps = { title: string; onClose?: () => void; children: ReactNode }

export const Modal = ({ title, onClose, children }: ModalProps) => {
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
			if (event.key === 'Escape') onClose?.()
		}
		window.addEventListener('keydown', closeOnEscape)
		return () => window.removeEventListener('keydown', closeOnEscape)
	}, [onClose])

	return (
		<div
			role="dialog"
			aria-modal="true"
			aria-label={title}
			onClick={onClose}
			className="fixed inset-0 z-50 flex overflow-y-auto bg-ink/80 p-4"
		>
			<div
				className="m-auto flex flex-col gap-3 rounded-xl border-2 border-ember/70 bg-panel p-4 shadow-2xl shadow-black/80"
				onClick={(event) => event.stopPropagation()}
			>
				<div className="flex items-baseline justify-between gap-6">
					<h2 className="font-display text-xl font-semibold tracking-wide text-ember">{title}</h2>
					{onClose && (
						<button ref={closeRef} type="button" onClick={onClose} className="text-sm text-ash hover:text-bone">
							Close
						</button>
					)}
				</div>
				{children}
			</div>
		</div>
	)
}
