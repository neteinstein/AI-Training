import { z } from "zod";
import { requiredText } from "@/lib/validation/rules";
import { FEEDBACK_MAX } from "./constants";

/** What a consultant writes: some text, with the space around it removed. */
export const feedbackSchema = z.object({ body: requiredText(FEEDBACK_MAX) });
