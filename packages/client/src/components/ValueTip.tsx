import {
	autoUpdate,
	flip,
	FloatingPortal,
	offset,
	shift,
	useDismiss,
	useFloating,
	useFocus,
	useHover,
	useInteractions,
	useRole,
} from '@floating-ui/react'
import { type ReactNode, useState } from 'react'
import { Modal } from './Modal.tsx'

export type ValueBreakdown = { title: string; rows: { label: string; amount: string }[]; total: number }

export const Breakdown = ({ breakdown }: { breakdown: ValueBreakdown }) => (
	<ul className="flex min-w-56 flex-col gap-1 text-sm">
		{breakdown.rows.map((row, index) => (
			<li key={index} className="flex items-baseline justify-between gap-6">
				<span>{row.label}</span>
				<span className="font-display text-lg font-extrabold tabular-nums">{row.amount}</span>
			</li>
		))}
		<li className="mt-1 flex items-baseline justify-between gap-6 border-t border-line pt-1 font-semibold">
			<span>
				Total <span className="font-normal text-ash">(Min. 0)</span>
			</span>
			<span className="font-display text-2xl font-extrabold tabular-nums">{breakdown.total}</span>
		</li>
	</ul>
)

/* oxlint-disable eslint(no-magic-numbers) -- tooltip gap and viewport padding in px */
export const ValueTip = ({
	breakdown,
	className,
	children,
}: {
	breakdown: ValueBreakdown
	className?: string
	children: ReactNode
}) => {
	const [isTipOpen, setTipOpen] = useState(false)
	const [isModalOpen, setModalOpen] = useState(false)
	const { refs, floatingStyles, context } = useFloating({
		open: isTipOpen,
		onOpenChange: setTipOpen,
		placement: 'right',
		middleware: [offset(8), flip(), shift({ padding: 8 })],
		whileElementsMounted: autoUpdate,
	})
	const { getReferenceProps, getFloatingProps } = useInteractions([
		useHover(context, { mouseOnly: true }),
		useFocus(context),
		useDismiss(context),
		useRole(context, { role: 'tooltip' }),
	])

	return (
		<>
			<span
				ref={refs.setReference}
				tabIndex={0}
				aria-label={breakdown.title}
				className={`outline-none focus-visible:ring-2 focus-visible:ring-bone ${className ?? ''}`}
				{...getReferenceProps({
					onClick: (event) => {
						if (!window.matchMedia('(hover: none)').matches) return
						event.stopPropagation()
						setTipOpen(false)
						setModalOpen(true)
					},
					onKeyDown: (event) => event.stopPropagation(),
				})}
			>
				{children}
			</span>
			{isTipOpen && (
				<FloatingPortal>
					<div
						ref={refs.setFloating}
						style={floatingStyles}
						className="z-50 rounded-lg border-2 border-ember/70 bg-panel p-3 shadow-2xl shadow-black/80"
						{...getFloatingProps()}
					>
						<p className="mb-2 font-display text-lg font-semibold tracking-wide text-ember">{breakdown.title}</p>
						<Breakdown breakdown={breakdown} />
					</div>
				</FloatingPortal>
			)}
			{isModalOpen && (
				<FloatingPortal>
					{/* React events bubble through portals to the card's own handlers. */}
					<div onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
						<Modal title={breakdown.title} onClose={() => setModalOpen(false)}>
							<Breakdown breakdown={breakdown} />
						</Modal>
					</div>
				</FloatingPortal>
			)}
		</>
	)
}
/* oxlint-enable eslint(no-magic-numbers) */
