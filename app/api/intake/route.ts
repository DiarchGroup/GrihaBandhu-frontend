import { readIntake } from "@/lib/server/intake";

export async function GET(request: Request) {
  const page = new URL(request.url).searchParams.get("page") ?? "1";
  if (!/^[1-9]\d{0,5}$/.test(page)) return Response.json({ error: "Invalid page" }, { status: 400 });
  return readIntake(`/api/v1/contact?page=${page}&limit=20`);
}
