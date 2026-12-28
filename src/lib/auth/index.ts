import { publicApi } from "@/lib/api";
import { browserPlatform } from "./browser-platform";
import { Session } from "./session";

/** This tab's session. On the server it stays "unchecked": the API's cookie never reaches Next.js. */
export const session = new Session(publicApi, browserPlatform);
