import { handle } from "../../backend/handler.js";
export const config = { path: ["/api/*", "/uploads/*"] };
export default (request, context) => handle(request, context.ip);
