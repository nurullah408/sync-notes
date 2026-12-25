import * as z from "zod";

export const MIN_PASSWORD_LENGTH = 8;

export const resetPasswordSearchSchema = z.object({
    token: z.string().catch(""),
});

export const resetPasswordSchema = z
    .object({
        password: z
            .string()
            .min(
                MIN_PASSWORD_LENGTH,
                `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
            ),
        confirm: z.string(),
    })
    .refine((values) => values.password === values.confirm, {
        message: "Passwords do not match",
        path: ["confirm"],
    });
