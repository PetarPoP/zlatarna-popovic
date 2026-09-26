import { createFileRoute } from "@tanstack/react-router";

type TurnstileResponse = {
  success: boolean;
  "error-codes"?: string[];
};

async function POST(request: Request) {
  try {
    const { token } = await request.json();

    if (!token) {
      return Response.json(
        { success: false, error: "Token is required" },
        { status: 400 },
      );
    }

    const secretKey = process.env.TURNSTILE_SECRET_KEY;
    if (!secretKey) {
      console.error("TURNSTILE_SECRET_KEY is not configured");
      return Response.json(
        { success: false, error: "Server configuration error" },
        { status: 500 },
      );
    }

    const formData = new FormData();
    formData.append("secret", secretKey);
    formData.append("response", token);

    const response = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body: formData,
      },
    );

    const data: TurnstileResponse = await response.json();

    if (data.success) {
      return Response.json({ success: true });
    }

    return Response.json(
      {
        success: false,
        error: "Verification failed",
        codes: data["error-codes"],
      },
      { status: 400 },
    );
  } catch (error) {
    console.error("Turnstile verification error:", error);
    return Response.json(
      { success: false, error: "Verification failed" },
      { status: 500 },
    );
  }
}

export const Route = createFileRoute("/api/verify-turnstile")({
  server: {
    handlers: {
      POST: ({ request }) => POST(request),
    },
  },
});
