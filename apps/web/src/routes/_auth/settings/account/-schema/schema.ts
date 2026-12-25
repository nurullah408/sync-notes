import * as z from "zod";

export const accountSchema = z.object({
    email: z.email(),
    name: z.string(),
});
