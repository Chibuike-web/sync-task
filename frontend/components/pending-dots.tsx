const spiralOrder = [
	0, 1, 2, 3, 4, 15, 16, 17, 18, 5, 14, 23, 24, 19, 6, 13, 22, 21, 20, 7, 12, 11, 10, 9, 8,
];

export function PendingDots() {
	return (
		<span
			aria-hidden="true"
			className="inline-flex animate-in fade-in-0 zoom-in-90 duration-200 ease-[cubic-bezier(0.19,1,0.22,1)] motion-reduce:zoom-in-100"
		>
			<span className="grid size-3.5 grid-cols-5 gap-px">
				{spiralOrder.map((order) => (
					<span
						key={order}
						className="animate-spiral-snake rounded-full bg-current motion-reduce:animate-none"
						style={{ opacity: 0.16 + (order / 24) * 0.78, animationDelay: `${order * 44}ms` }}
					/>
				))}
			</span>
		</span>
	);
}
