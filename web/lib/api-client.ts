/**
 * Call FastAPI through Next.js API route proxy.
 * The API route fires the request to Heroku and returns immediately.
 * Auth is handled server-to-server via X-API-Key (no JWT needed).
 */
export async function callFastAPI(
  endpoint: string,
  body: Record<string, unknown>,
): Promise<Response> {
  // Map FastAPI endpoints to Next.js API routes
  const routeMap: Record<string, string> = {
    "/generate-card": "/api/generate-card",
    "/generate-images": "/api/generate-images",
  };

  const route = routeMap[endpoint];
  if (!route) {
    throw new Error(`Unknown endpoint: ${endpoint}`);
  }

  // Map field names: FastAPI uses card_id, Next.js API uses cardId
  const mappedBody: Record<string, unknown> = { ...body };
  if (mappedBody.card_id) {
    mappedBody.cardId = mappedBody.card_id;
    delete mappedBody.card_id;
  }
  // auto_topic → autoTopic
  if (mappedBody.auto_topic !== undefined) {
    mappedBody.autoTopic = mappedBody.auto_topic;
    delete mappedBody.auto_topic;
  }

  return fetch(route, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(mappedBody),
  });
}
