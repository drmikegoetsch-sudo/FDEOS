import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { getAnthropicKey } from "@/lib/env";

let client: Anthropic | null = null;

/** Lazily-constructed Anthropic SDK singleton. SERVER ONLY. */
export function getAnthropic(): Anthropic {
  if (!client) client = new Anthropic({ apiKey: getAnthropicKey() });
  return client;
}
