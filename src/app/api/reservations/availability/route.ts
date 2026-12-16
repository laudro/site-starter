import { createReservationAvailabilityHandler } from "@laudrohq/site-kit/server";
import { getLaudro } from "@/lib/laudro";

export const dynamic = "force-dynamic";
/** Free start times for an instant reservation. Advice only: the booking checks again. */
export const GET = createReservationAvailabilityHandler({ client: getLaudro });
