const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const sandbox = { window: {}, console };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../App/jf-bots.js"), "utf8"), sandbox);
const bots = sandbox.JFLifeBots;

test("quote request returns a draft estimate instead of a canned save", () => {
  const result = bots.reply("Quote a 4m timber deck", { selectedBot: "wiz", library: [] });
  assert.equal(result.bot, "estimator");
  assert.match(result.text, /Draft quote|draft quote/i);
  assert.match(result.text, /Length: 4 m/);
  assert.match(result.text, /Total: Unknown/);
  assert.equal(result.text.includes("Saved locally"), false);
});

test("priced quote uses the supplied square-metre rate", () => {
  const result = bots.reply("Quote deck 4m x 3m at $180 per m2", { selectedBot: "estimator", library: [] });
  assert.match(result.text, /Area: 12.00 m²/);
  assert.match(result.text, /Total incl GST: \$2,376/);
  assert.equal(result.text.includes("Total: Unknown"), false);
});

test("labour hours and hourly rate produce GST totals", () => {
  const result = bots.reply("Coburg carpentry 4 hours 45 minutes at $60 per hour", { selectedBot: "wiz", library: [] });
  assert.equal(result.bot, "estimator");
  assert.match(result.text, /4\.75 h/);
  assert.match(result.text, /Total incl GST: \$313\.5/);
});

test("voicenote builds a job log draft", () => {
  const result = bots.reply("/voicenote Framing progress at Coburg site", { selectedBot: "jobs", library: [] });
  assert.match(result.text, /VOICE JOB LOG/);
  assert.match(result.text, /Framing progress at Coburg site/);
});

test("JF GO setup lists auto-setup steps", () => {
  const result = bots.reply("JF GO: setup", { library: [], exampleMode: true });
  assert.match(result.text, /Auto-setup on this device/);
});

test("JF GO reports local bot status", () => {
  const result = bots.reply("JF GO: check bots", {
    library: [{ name: "Site-photo.jpg", category: "Photos" }],
    vaultLocked: false,
    exampleMode: false,
    threadCount: 1
  });
  assert.match(result.text, /JF GO completed locally/);
  assert.match(result.text, /Library items: 1/);
  assert.match(result.text, /Estimator/);
});

test("files bot lists local library names", () => {
  const result = bots.reply("Show my library files", {
    selectedBot: "files",
    library: [{ name: "Pergola-quote.pdf", category: "Quotes" }]
  });
  assert.equal(result.bot, "files");
  assert.match(result.text, /Pergola-quote\.pdf/);
});

test("app shell loads the local bot engine", () => {
  const html = fs.readFileSync(path.join(__dirname, "../App/JF-LIFE.html"), "utf8");
  assert.match(html, /jf-bots\.js/);
  assert.match(html, /id="botChipRow"/);
  assert.equal(html.includes("Saved locally"), false);
  assert.equal(html.includes("tailcbfd85"), false);
  assert.match(html, /hub-drawers/);
  assert.match(html, /hero-deck-melbourne\.jpg/);
});
