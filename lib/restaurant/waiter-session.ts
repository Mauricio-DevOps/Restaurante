const WAITER_COOKIE_PREFIX = "restaurant_waiter_selection_";

export function getRestaurantWaiterCookieName(restaurantId: string) {
  return `${WAITER_COOKIE_PREFIX}${restaurantId.replace(/-/g, "")}`;
}
