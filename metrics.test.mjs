import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

class Element {
  children = [];
  listeners = {};
  textContent = "";
  value = "";
  hidden = false;
  replaceChildren(...children) { this.children = children; }
  append(...children) { this.children.push(...children); }
  add(option) { this.children.push(option); }
  addEventListener(event, listener) { this.listeners[event] = listener; }
  querySelector() { return new Element(); }
}

const elements = new Map();
const context = vm.createContext({
  document: {
    querySelector: (selector) => {
      if (!elements.has(selector)) elements.set(selector, new Element());
      return elements.get(selector);
    },
    createElement: () => new Element()
  },
  Option: class { constructor(text, value) { this.text = text; this.value = value; } },
  fetch: () => new Promise(() => {}),
  setInterval: () => {},
  Intl,
  Date,
  console
});

vm.runInContext(readFileSync(new URL("./app.js", import.meta.url), "utf8"), context);
vm.runInContext(`loadRows([
  ["Group Name", "Total Revenue", "Week 11/3 Revenue", "Shopify Sessions", "Shopify Orders", "Shopify Top Traffic Source", "Shopify Conversion Rate", "Social Views", "Social Likes", "Social Comments", "Social Shares", "Total Costs"],
  ["Team A", "$125.00", "$25.00", "1,234", "12", "Instagram", "2.5%", "4,000", "100", "8", "3", "$20.00"],
  ["Team B", "$0.00", "", "", "", "", "", "", "", "", "", "", ""],
  ["Team C", "$0.00", "", "", "", "", "", "TikTok: 9300\\nInstagram: 17,734", "Instagram: 340k TikTok: 406k", "Instagram 31, tiktok 1", "TikTok: N/AS\\n\\nSaved to fav: 90\\nInstagram: 10", "$0.00"],
  ["Team D", "$10.00", ...Array(9).fill(""), "$20.00"]
])`, context);

const values = (selector) => elements.get(selector).children.map((item) => item.children[1].textContent);
assert.deepEqual(values("#shopify-metrics"), ["1,234", "12", "Instagram", "$125.00", "2.5%"]);
assert.deepEqual(values("#social-metrics"), ["4,000", "100", "8", "3"]);
vm.runInContext(`state.insightTeam = "Team B"; renderInsights()`, context);
assert.deepEqual(values("#social-metrics"), ["—", "—", "—", "—"]);
vm.runInContext(`state.insightTeam = "Team C"; renderInsights()`, context);
assert.deepEqual(values("#social-metrics"), [
  "TikTok: 9300\nInstagram: 17,734",
  "Instagram: 340k\nTikTok: 406k",
  "Instagram 31\ntiktok 1",
  "TikTok: N/AS\nSaved to fav: 90\nInstagram: 10"
]);

const period = elements.get("#period");
assert.match(elements.get("#updated").textContent, /Showing Week 11\/3/);
assert.equal(elements.get("#costs-heading").hidden, true);
assert.equal(elements.get("#profit-heading").hidden, true);
period.listeners.change({ target: { value: "total" } });
assert.match(elements.get("#updated").textContent, /Showing all-time revenue/);
assert.equal(elements.get("#costs-heading").hidden, false);
assert.equal(elements.get("#profit-heading").hidden, false);
assert.match(elements.get("#standings").children[0].innerHTML, /team-cost.*\$20\.00/);
assert.match(elements.get("#standings").children[0].innerHTML, /team-profit.*\$105\.00/);
assert.match(elements.get("#standings").children[1].innerHTML, /team-profit.*-\$10\.00/);
assert.match(elements.get("#standings").children[2].innerHTML, /team-profit.*—/);
assert.match(elements.get("#standings").children[3].innerHTML, /team-profit.*\$0\.00/);
period.listeners.change({ target: { value: period.children[1].value } });
assert.match(elements.get("#updated").textContent, /Showing Week 11\/3/);
assert.equal(elements.get("#costs-heading").hidden, true);
assert.equal(elements.get("#profit-heading").hidden, true);
assert.doesNotMatch(elements.get("#standings").children[0].innerHTML, /team-cost/);
assert.doesNotMatch(elements.get("#standings").children[0].innerHTML, /team-profit/);
vm.runInContext(`loadRows([
  ["Group Name", "Total Revenue", "Week 11/3 Revenue"],
  ["Team A", "$125.00", "$25.00"]
])`, context);
assert.equal(period.value, period.children[1].value);
assert.match(elements.get("#updated").textContent, /Showing Week 11\/3/);
period.listeners.change({ target: { value: "total" } });
assert.match(elements.get("#standings").children[0].innerHTML, /team-cost.*—/);
assert.match(elements.get("#standings").children[0].innerHTML, /team-profit.*—/);
