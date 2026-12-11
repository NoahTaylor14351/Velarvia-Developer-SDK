const { h, render } = velarvia;

function loading() {
  render(h("div", { class: "vx-stack" }, h("div", { class: "vx-skeleton" }), h("div", { class: "vx-skeleton" }), h("div", { class: "vx-skeleton" })));
}
function failure(error, retry) {
  render(h("div", { class: "vx-banner", "data-tone": "critical" },
    h("strong", null, "This page could not be loaded"),
    h("p", null, error.message),
    h("div", { class: "vx-actions" }, h("button", { class: "vx-button", onClick: retry }, "Try again"))));
}

async function queue() {
  loading();
  try {
    const page = await velarvia.orders.list({ fulfilment: "unfulfilled", limit: 50 });
    const oldest = page.items[page.items.length - 1];
    render(h("div", { class: "vx-page" },
      h("header", { class: "vx-page-header" }, h("h1", null, "To send"), h("p", { class: "vx-text-muted" }, page.total + " unfulfilled orders")),
      h("div", { class: "vx-grid" },
        h("div", { class: "vx-stat" }, h("span", null, "Waiting"), h("strong", null, String(page.total))),
        h("div", { class: "vx-stat" }, h("span", null, "Oldest"), h("strong", null, oldest ? new Date(oldest.createdAt).toLocaleDateString("en-GB") : "—"))),
      page.items.length
        ? h("div", { class: "vx-table-wrap" }, h("table", { class: "vx-table" },
            h("thead", null, h("tr", null, h("th", null, "Order"), h("th", null, "Customer"), h("th", null, "Total"))),
            h("tbody", null, page.items.map((order) => h("tr", null,
              h("td", null, "#" + order.number),
              h("td", null, order.customerName || order.customerEmail || "Guest"),
              h("td", null, velarvia.money(order.totalMinor, order.currency)))))))
        : h("div", { class: "vx-empty" }, h("strong", null, "All caught up"), h("p", null, "No orders are waiting.")),
      h("div", { class: "vx-actions" }, h("button", { class: "vx-button", "data-variant": "plain", onClick: () => velarvia.ui.navigate("week") }, "See this week"))));
  } catch (error) { failure(error, queue); }
}

async function week() {
  loading();
  try {
    const to = new Date();
    const from = new Date(to.getTime() - 6 * 86400000);
    const day = (date) => date.toISOString().slice(0, 10);
    const report = await velarvia.analytics.sales({ from: day(from), to: day(to) });
    const best = Math.max(1, ...report.days.map((entry) => entry.revenueMinor));
    render(h("div", { class: "vx-page" },
      h("header", { class: "vx-page-header" }, h("h1", null, "This week"), h("p", { class: "vx-text-muted" }, report.totals.orders + " orders · " + velarvia.money(report.totals.revenueMinor, report.currency))),
      h("div", { class: "vx-card" }, h("h2", null, "Revenue by day"),
        h("div", { class: "vx-stack" }, report.days.map((entry) => h("div", null,
          h("div", { class: "vx-inline", style: { justifyContent: "space-between" } }, h("span", null, entry.day), h("span", null, velarvia.money(entry.revenueMinor, report.currency))),
          h("div", { class: "vx-progress", role: "img", "aria-label": entry.day + ": " + velarvia.money(entry.revenueMinor, report.currency) }, h("i", { style: { width: (entry.revenueMinor / best) * 100 + "%" } }))))))));
  } catch (error) { failure(error, week); }
}

velarvia.ready(({ app }) => {
  if (app.page === "week") week();
  else queue();
});
