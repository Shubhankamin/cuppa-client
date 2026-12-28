import { createCustomerApi } from "@/lib/api/customer";
import { session } from "@/lib/auth";

export const customerApi = createCustomerApi({ request: (path, options) => session.request(path, options) });
