import { beforeEach, describe, expect, it, vi } from "vitest";
import { analyzeReceiptImage, OcrServiceError } from "./ocrClient.js";

describe("ocrClient", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("returns parsed OCR payload on success", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          receipt_date: "2026-05-07",
          receipt_no: "A123",
          vendor_vkn: "1234567890",
          total_amount: 100,
          tax_amount: 20,
          tax_rate: 20,
          category: "Akaryakit",
          confidence_score: 98
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const result = await analyzeReceiptImage({
      receipt_id: "r1",
      company_id: "c1",
      image_url: "https://example.com/r1.jpg",
      requested_at: new Date().toISOString()
    });

    expect(result.receipt_no).toBe("A123");
  });

  it("retries once on retryable OCR error and then succeeds", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    fetchMock
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error_code: "OCR_TEMP",
            message: "temporary",
            retryable: true
          }),
          { status: 503, headers: { "Content-Type": "application/json" } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            receipt_date: "2026-05-07",
            receipt_no: "A123",
            vendor_vkn: "1234567890",
            total_amount: 100,
            tax_amount: 20,
            tax_rate: 20,
            category: "Akaryakit",
            confidence_score: 98
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      );

    const result = await analyzeReceiptImage({
      receipt_id: "r1",
      company_id: "c1",
      image_url: "https://example.com/r1.jpg",
      requested_at: new Date().toISOString()
    });

    expect(result.vendor_vkn).toBe("1234567890");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("throws after retryable errors when retries are exhausted", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          error_code: "OCR_TEMP",
          message: "temporary",
          retryable: true
        }),
        { status: 503, headers: { "Content-Type": "application/json" } }
      )
    );

    await expect(
      analyzeReceiptImage({
        receipt_id: "r1",
        company_id: "c1",
        image_url: "https://example.com/r1.jpg",
        requested_at: new Date().toISOString()
      })
    ).rejects.toBeInstanceOf(OcrServiceError);

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

