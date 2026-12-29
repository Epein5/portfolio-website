import { requestLanguage } from "@/lib/voice/greeting";

export function GET(request: Request) {
  return Response.json({ language: requestLanguage(request.headers) }, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
