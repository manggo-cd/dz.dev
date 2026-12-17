import { getActivity } from "./spotify";
export const dynamic = "force-dynamic";

export async function GET() {
  const activity = await getActivity();
  return Response.json(activity, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
