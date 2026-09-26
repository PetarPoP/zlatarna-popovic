import {
  createCsrfMiddleware,
  createMiddleware,
  createStart,
} from "@tanstack/react-start";
import { adminCookie, isAdminRequest, isValidAdminToken } from "@/server/auth";

// Guards the admin API, and accepts the `/admin?token=` link from older emails.
const adminMiddleware = createMiddleware().server(({ request, next }) => {
  const url = new URL(request.url);

  if (url.pathname.startsWith("/api/admin") && !isAdminRequest(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const token = url.searchParams.get("token");
  if (url.pathname.startsWith("/admin") && token !== null) {
    url.searchParams.delete("token");
    const valid = isValidAdminToken(token);
    const headers = new Headers({
      location: valid ? url.pathname + url.search : "/admin/login",
    });
    if (valid)
      headers.set("set-cookie", adminCookie(token, url.protocol === "https:"));
    return new Response(null, { status: 302, headers });
  }

  return next();
});

const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === "serverFn",
});

export const startInstance = createStart(() => ({
  requestMiddleware: [csrfMiddleware, adminMiddleware],
}));
