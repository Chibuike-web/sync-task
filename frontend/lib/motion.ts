export const popoverMotion = [
	"origin-(--transform-origin) transition-[scale,opacity] duration-150 ease-[cubic-bezier(0.19,1,0.22,1)]",
	"data-starting-style:scale-95 data-starting-style:opacity-0",
	"data-ending-style:scale-95 data-ending-style:opacity-0 data-ending-style:duration-100 data-ending-style:ease-out",
	"motion-reduce:data-starting-style:scale-100 motion-reduce:data-ending-style:scale-100",
].join(" ");

export const dialogMotion = [
	"transition-[scale,opacity] duration-200 ease-[cubic-bezier(0.19,1,0.22,1)]",
	"data-starting-style:scale-[0.96] data-starting-style:opacity-0",
	"data-ending-style:scale-[0.98] data-ending-style:opacity-0 data-ending-style:duration-150 data-ending-style:ease-out",
	"motion-reduce:data-starting-style:scale-100 motion-reduce:data-ending-style:scale-100",
].join(" ");

export const backdropMotion =
	"transition-opacity duration-200 ease-out data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:duration-150";
