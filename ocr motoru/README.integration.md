# OCR Motoru Integration Notes

## Auth
- Header: `x-api-key: <OCR_API_KEY>`
- If invalid or missing, return:
```json
{
  "error_code": "UNAUTHORIZED",
  "message": "Invalid API key.",
  "retryable": false
}
```

## Endpoint
- `POST /analyze`
- Request and response contract: `openapi.yaml`

## Timeout and Retry Expectations
- Main backend calls OCR with `OCR_TIMEOUT_MS` and retries once only when error is retryable.
- Retryable errors should return:
  - `error_code`: stable machine-readable code
  - `message`: human-readable reason
  - `retryable: true`

## Recommended Error Codes
- `UNAUTHORIZED` -> retryable: false
- `INVALID_REQUEST` -> retryable: false
- `IMAGE_FETCH_FAILED` -> retryable: true
- `OCR_TIMEOUT` -> retryable: true
- `OCR_PARSE_FAILED` -> retryable: false
- `OCR_INTERNAL` -> retryable: true

## Curl Smoke Test
```bash
curl -X POST "http://localhost:4000/analyze" \
  -H "Content-Type: application/json" \
  -H "x-api-key: change-this-ocr-api-key" \
  -d '{
    "receipt_id":"manual-test-1",
    "company_id":"4f65b2d1-cbc4-42cc-a2b2-9a79a2e12a9a",
    "image_url":"https://example.com/receipt.jpg",
    "requested_at":"2026-05-11T12:00:00.000Z",
    "trace_id":"manual-test-trace-1"
  }'
```

