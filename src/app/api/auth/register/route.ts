export const dynamic = "force-dynamic";

export async function POST() {
  return Response.json(
    { error: "This archive uses the signed-in Grok Bot viewer. Open the app while signed in to save bookmarks." },
    { status: 400 },
  );
}
