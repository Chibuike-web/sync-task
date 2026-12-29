import { z } from "zod";

export const authSchema = z.object({
	firstName: z
		.string()
		.optional()
		.refine((val) => !val || /^[\p{L}\p{M}]+(?:[\s'’-][\p{L}\p{M}]+)*$/u.test(val), {
			message: "First name can contain only letters, spaces, hyphens and apostrophes",
		}),
	lastName: z
		.string()
		.optional()
		.refine((val) => !val || /^[\p{L}\p{M}]+(?:[\s'’-][\p{L}\p{M}]+)*$/u.test(val), {
			message: "Last name can contain only letters, spaces, hyphens and apostrophes",
		}),
	email: z
		.string()
		.min(1, "Email is required")
		.min(6, "Enter a valid email address")
		.refine((val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), "Invalid email address"),
	password: z
		.string()
		.min(1, "Password is required")
		.min(6, "Password must contain at least 6 character"),
});

export type FormData = z.infer<typeof authSchema>;
