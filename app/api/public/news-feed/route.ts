import { getCategoryNews, getLatestNews } from "@/app/public-content-server";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const slug = params.get("category");
  const page = Number(params.get("page") ?? "1");
  if (!Number.isSafeInteger(page) || page < 1 || (slug !== null && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))) {
    return Response.json(null, { status: 400, headers: { "Cache-Control": "no-store" } });
  }

  const snapshot = slug ? await getCategoryNews(slug, page) : await getLatestNews(page);
  return Response.json(snapshot ?? null, {
    status: snapshot ? 200 : snapshot === null ? 404 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
