import { env } from "@/config/env";
import { createApiClient } from "./client";

/** Calls without an access token. The signed-in client is added with authentication. */
export const publicApi = createApiClient({ baseUrl: env.apiUrl });
