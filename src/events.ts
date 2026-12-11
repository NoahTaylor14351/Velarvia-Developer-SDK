/**
 * Store events an app can subscribe to in its manifest. Event handlers run
 * after the change is saved, so they can never block a checkout or an edit.
 */
export const eventCatalogue = {
  "order.created": { description: "A paid order was recorded.", payload: "{ orderId, number, totalMinor, currency, customerEmail }" },
  "order.fulfilled": { description: "An order was marked fulfilled.", payload: "{ orderId, number, trackingNumber }" },
  "product.updated": { description: "A product's title, price, status or stock changed.", payload: "{ productId, fields }" },
  "customer.created": { description: "A new customer record was created.", payload: "{ customerId, email }" },
  "app.installed": { description: "This app was installed on a store.", payload: "{ appId, version }" },
  "schedule.daily": { description: "Once a day, around 03:00 UTC.", payload: "{ day }" },
} as const;

export type EventName = keyof typeof eventCatalogue;
export const eventNames = Object.keys(eventCatalogue) as [EventName, ...EventName[]];
