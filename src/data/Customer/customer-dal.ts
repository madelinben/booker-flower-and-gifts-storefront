/** Customers are whoever placed orders, keyed by email; there is no separate customer table. */
export interface CustomerSummary { email: string; orders: number; totalPence: number; lastDeliveryDate: string; recipients: number; failed: number }

export async function listCustomers(db: D1Database): Promise<CustomerSummary[]> {
  const { results } = await db
    .prepare(
      `SELECT customer_email AS email, COUNT(*) AS orders,
        SUM(CASE WHEN status = 'REFUNDED' THEN 0 ELSE total_pence END) AS total_pence,
        MAX(delivery_date) AS last_delivery_date, COUNT(DISTINCT recipient_name) AS recipients,
        SUM(CASE WHEN status = 'FAILED' THEN 1 ELSE 0 END) AS failed
       FROM orders GROUP BY customer_email ORDER BY last_delivery_date DESC LIMIT 500`,
    )
    .all<{ email: string; orders: number; total_pence: number; last_delivery_date: string; recipients: number; failed: number }>();
  return results.map((r) => ({ email: r.email, orders: r.orders, totalPence: r.total_pence, lastDeliveryDate: r.last_delivery_date, recipients: r.recipients, failed: r.failed }));
}
