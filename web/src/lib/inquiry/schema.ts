
import { z } from "zod";
import { readLimitedJson } from "@/lib/http/read-limited-json";
import { inquiryCategories } from "./topics";

// Preserve the production CSP by disabling Zod's Function-based parser JIT.
z.config({ jitless: true });

export const INQUIRY_MAX_BODY_BYTES = 24 * 1024;
export const INQUIRY_MESSAGE_MAX = 4_000;
export const inquiryFieldLimits = {
  name: 100,
  email: 254,
  message: INQUIRY_MESSAGE_MAX,
  theme: 160,
  company: 120,
  phone: 40,
  timing: 100,
  participants: 80,
  region: 100,
  format: 20,
  budget: 100,
} as const;

const SINGLE_LINE_CONTROLS = /[\u0000-\u001f\u007f]/;
const MULTILINE_CONTROLS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;
const line = (max: number) => z.string().trim().max(max).refine((value) => !SINGLE_LINE_CONTROLS.test(value));

export const inquirySchema = z.object({
  category: z.enum(inquiryCategories),
  name: line(inquiryFieldLimits.name).refine(Boolean),
  email: z.string().trim().max(inquiryFieldLimits.email).email(),
  message: z.string().transform((value) => value.replace(/\r\n?/g, "\n").trim()).pipe(
    z.string().min(1).max(INQUIRY_MESSAGE_MAX).refine((value) => !MULTILINE_CONTROLS.test(value)),
  ),
  theme: line(inquiryFieldLimits.theme).optional(),
  company: line(inquiryFieldLimits.company).optional(),
  phone: line(inquiryFieldLimits.phone).optional(),
  timing: line(inquiryFieldLimits.timing).optional(),
  participants: line(inquiryFieldLimits.participants).optional(),
  region: line(inquiryFieldLimits.region).optional(),
  format: z.enum(["", "online", "visit", "undecided"]).optional(),
  budget: line(inquiryFieldLimits.budget).optional(),
  website: z.literal("").optional(),
}).strict();

export function readInquiryJson(request: Request) {
  return readLimitedJson(request, INQUIRY_MAX_BODY_BYTES);
}
