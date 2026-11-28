import { type NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
	const userId = request.nextUrl.pathname.split("/")[1];
	if (!userId || !request.cookies.has(`token_tasks_${userId}`)) {
		return NextResponse.redirect(new URL("/sign-in", request.url));
	}
	return NextResponse.next();
}

export const config = {
	matcher: ["/((?!_next/|sign-in$|sign-up$|favicon\\.ico$|.*\\.[^/]+$).*)"],
};
