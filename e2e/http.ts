const POLL_INTERVAL_MS = 250;

async function answers(
  url: string,
  accepts: (response: Response) => Promise<boolean> | boolean,
): Promise<boolean> {
  try {
    return await accepts(
      await fetch(url, { signal: AbortSignal.timeout(5000) }),
    );
  } catch {
    return false;
  }
}

/** Polls until the condition holds; a server's start has no other signal. */
export async function waitUntil(
  name: string,
  isReady: () => Promise<boolean>,
  timeoutMs: number,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (!(await isReady())) {
    if (Date.now() > deadline) throw new Error(`${name} did not get ready.`);
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }
}

export function isBackendUp(backendUrl: string): Promise<boolean> {
  return answers(`${backendUrl}/actuator/health`, async (response) => {
    const body: unknown = await response.json();
    return (
      response.ok &&
      typeof body === "object" &&
      body !== null &&
      "status" in body &&
      body.status === "UP"
    );
  });
}

export function isServing(url: string): Promise<boolean> {
  return answers(url, (response) => response.ok);
}
