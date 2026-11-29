export type Point = { x: number; y: number }

export const toClientPoint = (point: Point) => ({ x: point.x - window.scrollX, y: point.y - window.scrollY })

export const findLaneAt = (point: Point) => {
	const { x, y } = toClientPoint(point)
	const lane = document
		.elementsFromPoint(x, y)
		.find((element): element is HTMLElement => element instanceof HTMLElement && element.dataset.lane !== undefined)
	return lane ? Number(lane.dataset.lane) : null
}
