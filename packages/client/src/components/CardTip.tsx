import {
	autoUpdate,
	FloatingPortal,
	flip,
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
import { Card } from './Card.tsx'

export const CardTip = ({
	defId,
	children,
	onOpenDetail,
}: {
	defId: string
	children: ReactNode
	onOpenDetail: (defId: string) => void
}) => {
	const [isOpen, setOpen] = useState(false)
	const { refs, floatingStyles, context } = useFloating({
		open: isOpen,
		onOpenChange: setOpen,
		placement: 'left',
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
			<button
				ref={refs.setReference}
				type="button"
				className="cursor-help underline decoration-dotted underline-offset-2"
				{...getReferenceProps({ onClick: () => onOpenDetail(defId) })}
			>
				{children}
			</button>
			{isOpen && (
				<FloatingPortal>
					<div ref={refs.setFloating} style={floatingStyles} className="z-50" {...getFloatingProps()}>
						<Card defId={defId} />
					</div>
				</FloatingPortal>
			)}
		</>
	)
}
