velarvia.ready(async ({ store }) => {
  const { h, render } = velarvia;
  render(h("div", { class: "vx-stack" }, h("div", { class: "vx-skeleton" }), h("div", { class: "vx-skeleton" })));

  try {
    const saved = (await velarvia.storage.read("settings")) || {};
    const threshold = saved.threshold || 5;
    const page = await velarvia.products.list({ status: "active", limit: 100 });
    const low = page.items.filter((product) => product.stock < threshold).sort((a, b) => a.stock - b.stock);

    render(
      h("div", { class: "vx-page" },
        h("header", { class: "vx-page-header" },
          h("h1", null, "Low stock"),
          h("p", { class: "vx-text-muted" }, low.length + " of " + page.total + " active products in " + store.name + " are under " + threshold)),
        low.length
          ? h("div", { class: "vx-table-wrap" },
              h("table", { class: "vx-table" },
                h("thead", null, h("tr", null, h("th", null, "Product"), h("th", null, "SKU"), h("th", null, "Stock"), h("th", null, "Price"))),
                h("tbody", null, low.map((product) =>
                  h("tr", null,
                    h("td", null, product.title),
                    h("td", { class: "vx-mono" }, product.sku || "—"),
                    h("td", null, h("span", { class: "vx-badge", "data-tone": product.stock === 0 ? "critical" : "warning" }, String(product.stock))),
                    h("td", null, velarvia.money(product.priceMinor)))))))
          : h("div", { class: "vx-empty" }, h("strong", null, "Nothing is low"), h("p", null, "Every active product has at least " + threshold + " in stock."))
      )
    );
  } catch (error) {
    render(h("div", { class: "vx-banner", "data-tone": "critical" }, h("strong", null, "Products could not be loaded"), h("p", null, error.message)));
  }
});
