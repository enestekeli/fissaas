import { z } from "zod";
import { env } from "../config/env.js";

const ocrSuccessSchema = z.object({
  receipt_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  receipt_no: z.string().trim().min(1),
  vendor_vkn: z.string().trim().regex(/^\d{10,11}$/),
  total_amount: z.number().nonnegative(),
  tax_amount: z.number().nonnegative(),
  tax_rate: z.number().nonnegative(),
  category: z.string().trim().min(1),
  confidence_score: z.number().min(0).max(100),
  raw_text: z.string().optional(),
  warnings: z.array(z.string()).optional()
});

const ocrErrorSchema = z.object({
  error_code: z.string().trim().min(1),
  message: z.string().trim().min(1),
  retryable: z.boolean()
});

export type OcrAnalyzeResponse = z.infer<typeof ocrSuccessSchema>;

export interface AnalyzeReceiptImageInput {
  receipt_id: string;
  company_id: string;
  image_url: string;
  requested_at: string;
  trace_id?: string;
}

export class OcrServiceError extends Error {
  code: string;
  retryable: boolean;
  status?: number;

  constructor(params: { code: string; message: string; retryable: boolean; status?: number }) {
    super(params.message);
    this.code = params.code;
    this.retryable = params.retryable;
    this.status = params.status;
  }
}

async function callAnalyzeEndpoint(input: AnalyzeReceiptImageInput): Promise<OcrAnalyzeResponse> {
  const timeoutSignal = AbortSignal.timeout(env.OCR_TIMEOUT_MS);
  let response: Response;

  try {
    response = await fetch(`${env.OCR_BASE_URL}/analyze`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": env.OCR_API_KEY
      },
      body: JSON.stringify(input),
      signal: timeoutSignal
    });
  } catch (error) {
    throw new OcrServiceError({
      code: "OCR_NETWORK_ERROR",
      message: error instanceof Error ? error.message : "OCR servisine ulasilamadi.",
      retryable: true
    });
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const parsed = ocrErrorSchema.safeParse(payload);
    if (parsed.success) {
      throw new OcrServiceError({
        code: parsed.data.error_code,
        message: parsed.data.message,
        retryable: parsed.data.retryable,
        status: response.status
      });
    }

    throw new OcrServiceError({
      code: `OCR_HTTP_${response.status}`,
      message: "OCR servisi beklenmeyen bir hata dondurdu.",
      retryable: response.status >= 500,
      status: response.status
    });
  }

  return ocrSuccessSchema.parse(payload);
}

export async function analyzeReceiptImage(input: AnalyzeReceiptImageInput) {
  const maxAttempts = 2;
  let lastError: OcrServiceError | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await callAnalyzeEndpoint(input);
    } catch (error) {
      if (!(error instanceof OcrServiceError)) {
        throw error;
      }

      lastError = error;
      if (!error.retryable || attempt >= maxAttempts) {
        throw error;
      }
    }
  }

  throw (
    lastError ??
    new OcrServiceError({
      code: "OCR_UNKNOWN_ERROR",
      message: "OCR servisi islemi tamamlayamadi.",
      retryable: true
    })
  );
}

