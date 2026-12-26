import { getIdentity } from "../../../../../cursor/identity";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const identity = await getIdentity(request);
  if (!identity.verified) {
    return Response.json({ signedIn: false }, { headers: { "cache-control": "private, no-store" } });
  }
  return Response.json(
    {
      signedIn: true,
      name: identity.name || "Signed-in viewer",
      email: identity.email || null,
      simulated: identity.simulated,
    },
    { headers: { "cache-control": "private, no-store" } },
  );
}
