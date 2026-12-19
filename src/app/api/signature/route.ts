import { writeFile } from "node:fs/promises";
import path from "node:path";

// Dev-only: saves the recorded signature into src/data/signature.json
export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return new Response("Not available", { status: 403 });
  }
  const body = await request.json();
  if (!body || !Array.isArray(body.strokes) || body.strokes.length === 0) {
    return new Response("No strokes", { status: 400 });
  }
  const file = path.join(process.cwd(), "src", "data", "signature.json");
  await writeFile(file, JSON.stringify(body) + "\n");
  return Response.json({ ok: true });
}
