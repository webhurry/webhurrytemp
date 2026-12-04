export function GET() {
  const rawClientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID?.trim();
  if (!rawClientId) {
    return new Response(
      "# Google AdSense not enabled yet. Set NEXT_PUBLIC_ADSENSE_CLIENT_ID in environment variables.\n",
      {
        status: 200,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
        },
      }
    );
  }

  const publisherId = rawClientId.startsWith("ca-")
    ? rawClientId.slice(3)
    : rawClientId;

  return new Response(`google.com, ${publisherId}, DIRECT, f08c47fec0942fa0\n`, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
