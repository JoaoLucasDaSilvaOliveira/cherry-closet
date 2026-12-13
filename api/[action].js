import { handle } from "../backend/handler.js";
export default {
  fetch(request) {
    return handle(
      request,
      request.headers.get("x-vercel-forwarded-for") ||
        request.headers.get("x-real-ip"),
    );
  },
};
