/* Local JF bots. They answer from this device. Ollama is optional and never required. */
(function (root) {
  "use strict";

  const BOTS = Object.freeze([
    { id: "wiz", label: "Wiz" },
    { id: "tech", label: "Tech" },
    { id: "builder", label: "App Builder" },
    { id: "studio", label: "Studio" },
    { id: "files", label: "Files" },
    { id: "jobs", label: "Jobs" },
    { id: "estimator", label: "Estimator" },
    { id: "emails", label: "Emails" },
    { id: "schedule", label: "Schedule" },
    { id: "lawyer", label: "Lawyer" },
    { id: "money", label: "Money" }
  ]);

  function botById(id) {
    return BOTS.find((row) => row.id === id) || BOTS[0];
  }

  function money(value) {
    if (value === null || value === undefined || Number.isNaN(Number(value))) return "Unknown";
    return "$" + Number(value).toLocaleString("en-AU", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  }

  function libraryOf(ctx) {
    const rows = Array.isArray(ctx && ctx.library) ? ctx.library : [];
    if (ctx && ctx.exampleMode && Array.isArray(ctx.exampleLibrary)) return rows.concat(ctx.exampleLibrary);
    return rows;
  }

  function listNames(rows, limit) {
    if (!rows.length) return "No local files yet. Upload in Library, or turn Example data on.";
    return rows.slice(0, limit || 8).map((row) => "• " + row.name + " · " + (row.category || "Docs")).join("\n");
  }

  function parseSize(text) {
    const raw = String(text || "").toLowerCase().replace(/,/g, "");
    const pair = raw.match(/(\d+(?:\.\d+)?)\s*(?:m|metres|meters)?\s*[x×by]+\s*(\d+(?:\.\d+)?)\s*(?:m|metres|meters)?/);
    if (pair) return { length: Number(pair[1]), width: Number(pair[2]) };
    const one = raw.match(/(\d+(?:\.\d+)?)\s*(?:m|metres|meters)\b/);
    if (one) return { length: Number(one[1]), width: null };
    return { length: null, width: null };
  }

  function inferBot(text, selected) {
    if (selected && selected !== "wiz") return selected;
    const said = String(text || "").toLowerCase();
    if (/\b(quote|estimate|deck|pergola|framing|m2|square)\b/.test(said)) return "estimator";
    if (/\b(library|file|photo|upload|document)\b/.test(said)) return "files";
    if (/\b(job|site|checklist)\b/.test(said)) return "jobs";
    if (/\b(invoice|gst|money|paid|owe)\b/.test(said)) return "money";
    if (/\b(schedule|calendar|booking|tomorrow|today)\b/.test(said)) return "schedule";
    if (/\b(email|draft|reply)\b/.test(said)) return "emails";
    if (/\b(legal|contract|lawyer|licence|license)\b/.test(said)) return "lawyer";
    if (/\b(icon|studio|logo|colour|color)\b/.test(said)) return "studio";
    if (/\b(app|bug|offline|pwa|install)\b/.test(said)) return "builder";
    if (/\b(tech|vault|security|ollama|health)\b/.test(said)) return "tech";
    return "wiz";
  }

  function quoteReply(text, ctx) {
    const size = parseSize(text);
    const area = size.length && size.width ? size.length * size.width : null;
    const lines = [
      "Estimator draft quote. Nothing was sent.",
      "Job: " + String(text || "").trim(),
      size.length ? "Length: " + size.length + " m" : "Length: Unknown",
      size.width ? "Width: " + size.width + " m" : "Width: Unknown — send length × width for area",
      "Area: " + (area ? area.toFixed(2) + " m²" : "Unknown"),
      "Materials: Unknown until you add supplier rates",
      "Labour: Unknown until you add an hourly or m² rate",
      "GST: Unknown until a taxable total exists",
      "Total: Unknown"
    ];
    const rate = String(text || "").match(/\$?\s*(\d+(?:\.\d+)?)\s*(?:per|\/)\s*m(?:2|²)/i);
    if (area && rate) {
      const total = area * Number(rate[1]);
      lines[7] = "GST 10%: " + money(total * 0.1);
      lines[8] = "Total ex GST: " + money(total);
      lines.push("Total incl GST: " + money(total * 1.1));
    }
    const quotes = libraryOf(ctx).filter((row) => row.category === "Quotes");
    if (quotes.length) {
      lines.push("Local quote files:");
      lines.push(listNames(quotes, 5));
    }
    lines.push("This is a working draft on this device. Add rates in the message, for example: deck 4m x 3m at $180 per m2.");
    return lines.join("\n");
  }

  function filesReply(ctx) {
    const rows = libraryOf(ctx);
    return "Files bot. Local library has " + rows.length + " item" + (rows.length === 1 ? "" : "s") + ".\n" + listNames(rows, 10);
  }

  function jobsReply(ctx) {
    const rows = libraryOf(ctx).filter((row) => row.category === "Jobs" || /job|site|checklist/i.test(row.name || ""));
    return "Jobs bot. " + (rows.length ? "Local job records:\n" + listNames(rows, 8) : "No job files in the local library yet. Upload a site checklist or job note.");
  }

  function moneyReply(ctx) {
    const priced = libraryOf(ctx).filter((row) => typeof row.amount === "number");
    if (!priced.length) return "Money bot. Quote total is Unknown. No priced local quote is saved yet.";
    const total = priced.reduce((sum, row) => sum + Number(row.amount), 0);
    return "Money bot. Local priced items: " + priced.length + ". Total: " + money(total) + ".\n" + listNames(priced, 6);
  }

  function scheduleReply() {
    return "Schedule bot. No bookings are stored in this local app yet.\nNext step: add the site visit to your calendar, then save a checklist in Graphs.\nDraft only. Nothing was booked or sent.";
  }

  function emailsReply(text) {
    return "Emails bot. Draft only — nothing was sent.\n\nSubject: Follow-up\n\nHi,\n\nThanks for the note about: " + String(text || "").trim() + "\n\nI will confirm measurements and a draft price before any work is booked.\n\nKind regards\nJF All Round Carpentry";
  }

  function lawyerReply() {
    return "Lawyer bot. General information only, not legal advice.\nKeep quotes as drafts until the client accepts in writing. Do not start extra work without a written variation. For a live dispute, speak with a Victorian building lawyer or Consumer Affairs Victoria.";
  }

  function studioReply() {
    return "Studio bot. Icons and widgets are on the Icons screen. Download an SVG there. Brand colours stay navy, sky and cyan.";
  }

  function builderReply() {
    return "App Builder bot. This app runs from this browser.\n• Home orb opens Chats, Library, Icons, Vault and Graphs\n• Library files stay on this device\n• JF bots answer locally even when the laptop model is offline\nOpen the file library tool if you need the Windows folder index.";
  }

  function techReply(ctx) {
    const vault = ctx && ctx.vaultLocked ? "locked with AES-GCM" : "unlocked";
    const ollama = ctx && ctx.ollama ? "local model reachable" : "local model not connected";
    return "Tech bot. App health on this device:\n• Vault: " + vault + "\n• Bots: running locally\n• " + ollama + "\n• Storage: browser only\nNo cloud upload was made.";
  }

  function goReply(text, ctx) {
    const command = String(text || "").replace(/^jf go:\s*/i, "").trim() || "status";
    const rows = libraryOf(ctx);
    return [
      "JF GO completed locally: " + command,
      "• Library items: " + rows.length,
      "• Chat threads: " + ((ctx && ctx.threadCount) || 1),
      "• Vault: " + (ctx && ctx.vaultLocked ? "locked" : "unlocked"),
      "• Example data: " + (ctx && ctx.exampleMode ? "on" : "off"),
      "• Bots: Wiz, Tech, App Builder, Studio, Files, Jobs, Estimator, Emails, Schedule, Lawyer, Money",
      "• Hard stops: draft only, no live overwrite, no cloud upload",
      "Ask a specialist, or tap a bot chip and send the job."
    ].join("\n");
  }

  function specialistReply(bot, text, ctx) {
    if (bot === "estimator") return quoteReply(text, ctx);
    if (bot === "files") return filesReply(ctx);
    if (bot === "jobs") return jobsReply(ctx);
    if (bot === "money") return moneyReply(ctx);
    if (bot === "schedule") return scheduleReply();
    if (bot === "emails") return emailsReply(text);
    if (bot === "lawyer") return lawyerReply();
    if (bot === "studio") return studioReply();
    if (bot === "builder") return builderReply();
    if (bot === "tech") return techReply(ctx);
    const inferred = inferBot(text, "wiz");
    if (inferred !== "wiz") return botById(inferred).label + " handled this.\n" + specialistReply(inferred, text, ctx);
    return "Wiz is running on this device.\nI can quote, list library files, draft an email, check the vault, or run JF GO.\nTry: Quote a 4m x 3m timber deck at $180 per m2";
  }

  function reply(text, ctx) {
    const said = String(text || "").trim();
    if (!said) return { bot: "wiz", text: "Type or speak a message first." };
    if (/^jf go:/i.test(said)) return { bot: "wiz", text: goReply(said, ctx || {}) };
    const selected = (ctx && ctx.selectedBot) || "wiz";
    const bot = inferBot(said, selected);
    return { bot: bot, text: specialistReply(bot, said, ctx || {}) };
  }

  async function probeOllama() {
    if (typeof root.fetch !== "function") return false;
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const timer = controller ? setTimeout(function () { controller.abort(); }, 700) : 0;
    try {
      const response = await root.fetch("http://127.0.0.1:11434/api/tags", {
        method: "GET",
        cache: "no-store",
        signal: controller ? controller.signal : undefined
      });
      if (timer) clearTimeout(timer);
      return response.ok === true;
    } catch (err) {
      if (timer) clearTimeout(timer);
      return false;
    }
  }

  root.JFLifeBots = {
    BOTS: BOTS,
    reply: reply,
    inferBot: inferBot,
    probeOllama: probeOllama,
    botById: botById
  };
})(typeof window === "undefined" ? globalThis : window);
