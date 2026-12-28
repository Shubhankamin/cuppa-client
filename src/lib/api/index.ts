import { env } from "@/config/env";
import { createCatalogue } from "./catalogue";
import { createApiClient } from "./client";

/** Calls without an access token. For signed-in calls use `session.request` from "@/lib/auth". */
export const publicApi = createApiClient({ baseUrl: env.apiUrl });

export const catalogue = createCatalogue(publicApi);
