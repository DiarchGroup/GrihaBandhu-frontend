import type { QueryClient } from "@tanstack/react-query";
/** Invalidate only the currently scoped private client's observed inbox data. */
export function refreshPlannerNotifications(client: QueryClient) {
  void client.invalidateQueries({ queryKey: ["notifications"] });
  void client.invalidateQueries({ queryKey: ["notification-pages"] });
}
