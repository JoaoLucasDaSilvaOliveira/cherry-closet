import { handleCallback } from "@vercel/queue";
import { connect } from "../../../backend/neon.js";
import { notify } from "../../../backend/push.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = handleCallback(async () => {
  await notify(connect());
});
