import { handleCallback } from "@vercel/queue";
import { connect } from "../backend/neon.js";
import { notify } from "../backend/push.js";
export default {
  fetch: handleCallback(async () => {
    await notify(connect());
  }),
};
