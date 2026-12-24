/* Local JF bots. They answer from this device. Ollama and laptop hub are optional. */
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

  const SETUP_STEPS = [
    "Auto-setup on this device (no account needed):",
    "1. Library manifest sync runs when you open the app.",
    "2. Upload photos or quotes in Library — bots read them instantly.",
    "3. Say JF GO: status anytime for a health check.",
    "4. Optional: run scripts/START-JF-LIFE-APP.ps1 on Windows after linking folders.",
    "5. Optional: local Ollama on this PC — bots still work when it is off.",
    "Draft only. Nothing is sent to the cloud."
  ].join("\n");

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

  function parseHours(text) {
    const raw = String(text || "").toLowerCase();
    let hours = 0;
    const hm = raw.match(/(\d+)\s*h(?:ours?)?\s*(\d+)?\s*m(?:in(?:ute)?s?)?/);
    if (hm) {
      hours = Number(hm[1]) + (hm[2] ? Number(hm[2]) / 60 : 0);
    } else {
      const long = raw.match(/(\d+)\s*hours?\s*(?:and\s*)?(\d+)\s*minutes?/);
      if (long) hours = Number(long[1]) + Number(long[2]) / 60;
      else {
        const onlyH = raw.match(/(\d+(?:\.\d+)?)\s*hours?\b/);
        const onlyM = raw.match(/(\d+(?:\.\d+)?)\s*(?:minutes?|mins?)\b/);
        if (onlyH) hours += Number(onlyH[1]);
        if (onlyM) hours += Number(onlyM[1]) / 60;
      }
    }
    return hours > 0 ? hours : null;
  }

  function parseHourlyRate(text) {
    const m = String(text || "").match(/\$?\s*(\d+(?:\.\d+)?)\s*(?:per|\/)\s*h(?:our|r)?/i);
    return m ? Number(m[1]) : null;
  }

  function inferBot(text, selected) {
    if (selected && selected !== "wiz") return selected;
    const said = String(text || "").toLowerCase();
    if (/^\/voicenote\b|^voicenote:/.test(said)) return "jobs";
    if (/\b(setup|first run|get started)\b/.test(said)) return "builder";
    if (/\b(quote|estimate|deck|pergola|framing|m2|square)\b/.test(said)) return "estimator";
    if (parseHours(said) && parseHourlyRate(said)) return "estimator";
    if (/\b(library|file|photo|upload|document|search)\b/.test(said)) return "files";
    if (/\b(job|site|checklist|voicenote|labour|labor)\b/.test(said)) return "jobs";
    if (/\b(invoice|gst|money|paid|owe|timesheet)\b/.test(said)) return "money";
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
    const hours = parseHours(text);
    const hourly = parseHourlyRate(text);
    const lines = [
      "Estimator draft quote. Nothing was sent.",
      "Job: " + String(text || "").trim(),
      size.length ? "Length: " + size.length + " m" : "Length: Unknown",
      size.width ? "Width: " + size.width + " m" : "Width: Unknown — send length × width for area",
      "Area: " + (area ? area.toFixed(2) + " m²" : "Unknown")
    ];
    const rate = String(text || "").match(/\$?\s*(\d+(?:\.\d+)?)\s*(?:per|\/)\s*m(?:2|²)/i);
    if (area && rate) {
      const total = area * Number(rate[1]);
      lines.push("Materials + labour (m² rate): " + money(total) + " ex GST");
      lines.push("GST 10%: " + money(total * 0.1));
      lines.push("Total incl GST: " + money(total * 1.1));
    } else if (hours && hourly) {
      const labour = hours * hourly;
      lines.push("Labour: " + hours.toFixed(2) + " h × " + money(hourly) + "/h = " + money(labour) + " ex GST");
      lines.push("GST 10%: " + money(labour * 0.1));
      lines.push("Total incl GST: " + money(labour * 1.1));
    } else {
      lines.push("Materials: Unknown until you add supplier rates");
      lines.push("Labour: Unknown until you add hours × hourly rate or m² rate");
      lines.push("GST: Unknown until a taxable total exists");
      lines.push("Total: Unknown");
    }
    const quotes = libraryOf(ctx).filter((row) => row.category === "Quotes");
    if (quotes.length) {
      lines.push("Local quote files:");
      lines.push(listNames(quotes, 5));
    }
    lines.push("Tip: deck 4m x 3m at $180 per m2 — or 4h 45m at $60 per hour.");
    return lines.join("\n");
  }

  function voicenoteReply(text) {
    const note = String(text || "").replace(/^\/voicenote\s*/i, "").replace(/^voicenote:\s*/i, "").trim();
    return [
      "VOICE JOB LOG (draft only — nothing invented beyond your words)",
      "",
      "JOB LOG",
      note || "(no dictated text — paste your voice note after /voicenote)",
      "",
      "MATERIALS & HARDWARE LIST",
      "• Unknown — add sizes, timber species, fixings, or supplier names.",
      "",
      "NEXT ACTIONS",
      "• Confirm site access and scope with client.",
      "• Measure and photograph existing conditions.",
      "• Draft quote with rates before booking work.",
      "",
      "Nothing was sent. Save to Library or export when ready."
    ].join("\n");
  }

  function filesReply(text, ctx) {
    const rows = libraryOf(ctx);
    const q = String(text || "").toLowerCase().replace(/^(show|list|search)\s+(my\s+)?(library\s+)?(files?)?\s*/i, "").trim();
    if (q && q.length > 2) {
      const hits = rows.filter((row) => (row.name + " " + (row.category || "")).toLowerCase().includes(q));
      if (hits.length) {
        return "Files bot. Matches for \"" + q + "\":\n" + listNames(hits, 12);
      }
    }
    return "Files bot. Local library has " + rows.length + " item" + (rows.length === 1 ? "" : "s") + ".\n" + listNames(rows, 10);
  }

  function jobsReply(text, ctx) {
    if (/^\/voicenote\b|^voicenote:/i.test(String(text || ""))) return voicenoteReply(text);
    const rows = libraryOf(ctx).filter((row) => row.category === "Jobs" || /job|site|checklist/i.test(row.name || ""));
    const base = rows.length ? "Local job records:\n" + listNames(rows, 8) : "No job files in the local library yet. Upload a site checklist or use /voicenote with dictated text.";
    return "Jobs bot. " + base;
  }

  function moneyReply(ctx) {
    const priced = libraryOf(ctx).filter((row) => typeof row.amount === "number");
    if (!priced.length) return "Money bot. Quote total is Unknown. No priced local quote is saved yet.\nTip: upload a quote PDF or ask Estimator with hours and hourly rate.";
    const total = priced.reduce((sum, row) => sum + Number(row.amount), 0);
    return "Money bot. Local priced items: " + priced.length + ". Total ex GST estimate: " + money(total) + " (GST 10%: " + money(total * 0.1) + ").\n" + listNames(priced, 6);
  }

  function scheduleReply(text) {
    const lower = String(text || "").toLowerCase();
  const when = /\btomorrow\b/.test(lower) ? "tomorrow" : /\btoday\b/.test(lower) ? "today" : "your next open slot";
    return "Schedule bot. No bookings are stored in this local app yet.\nSuggested: block " + when + " for site measure + client call.\nSave a checklist in Graphs or add a calendar event on your phone.\nDraft only. Nothing was booked or sent.";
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

  function builderReply(ctx) {
    const manifest = ctx && ctx.manifestLinked ? "manifest linked (" + ctx.manifestLinked + " files indexed)" : "manifest not linked yet — run the linker or open Library-Index";
    return "App Builder bot. This app runs from this browser.\n• " + manifest + "\n• Auto-setup runs on each load\n• JF GO: setup | status | library | help\n• Bots answer locally even when the laptop is offline\nOpen Library-Index for the full file search.";
  }

  function techReply(ctx) {
    const vault = ctx && ctx.vaultLocked ? "locked with AES-GCM" : "unlocked";
    const ollama = ctx && ctx.ollama ? "local Ollama reachable" : "local Ollama not connected (bots use on-device drafts)";
    const hub = ctx && ctx.hubOnline ? "laptop hub online" : "laptop hub not connected (expected when away from home)";
    return "Tech bot. App health on this device:\n• Vault: " + vault + "\n• Bots: running locally\n• " + ollama + "\n• " + hub + "\n• Storage: browser only\nNo cloud upload was made.";
  }

  function goReply(text, ctx) {
    const command = String(text || "").replace(/^jf go:\s*/i, "").trim().toLowerCase() || "status";
    const rows = libraryOf(ctx);
    if (command === "setup" || command === "help" || command === "start") {
      return SETUP_STEPS + "\n\nCurrent: " + rows.length + " library items · Example data " + (ctx && ctx.exampleMode ? "on" : "off");
    }
    if (command === "library" || command === "files") {
      return "JF GO library\n" + filesReply("", ctx);
    }
    if (command === "health" || command === "tech") {
      return "JF GO health\n" + techReply(ctx);
    }
    if (command === "quote" || command === "estimate") {
      return "JF GO quote\n" + quoteReply("General carpentry quote — add dimensions and rates in chat", ctx);
    }
    return [
      "JF GO completed locally: " + command,
      "• Library items: " + rows.length,
      "• Manifest indexed: " + (ctx && ctx.manifestLinked != null ? ctx.manifestLinked : "Unknown"),
      "• Chat threads: " + ((ctx && ctx.threadCount) || 1),
      "• Vault: " + (ctx && ctx.vaultLocked ? "locked" : "unlocked"),
      "• Example data: " + (ctx && ctx.exampleMode ? "on" : "off"),
      "• Ollama: " + (ctx && ctx.ollama ? "ready" : "offline OK"),
      "• Bots: Wiz, Tech, App Builder, Studio, Files, Jobs, Estimator, Emails, Schedule, Lawyer, Money",
      "• Commands: JF GO: setup | library | health | quote | status",
      "• Hard stops: draft only, no live overwrite, no cloud upload",
      "Ask a specialist, /voicenote for a job log, or tap a bot chip."
    ].join("\n");
  }

  function specialistReply(bot, text, ctx) {
    if (/^\/voicenote\b|^voicenote:/i.test(String(text || ""))) return voicenoteReply(text);
    if (bot === "estimator") return quoteReply(text, ctx);
    if (bot === "files") return filesReply(text, ctx);
    if (bot === "jobs") return jobsReply(text, ctx);
    if (bot === "money") return moneyReply(ctx);
    if (bot === "schedule") return scheduleReply(text);
    if (bot === "emails") return emailsReply(text);
    if (bot === "lawyer") return lawyerReply();
    if (bot === "studio") return studioReply();
    if (bot === "builder") return builderReply(ctx);
    if (bot === "tech") return techReply(ctx);
    const inferred = inferBot(text, "wiz");
    if (inferred !== "wiz") return botById(inferred).label + " handled this.\n" + specialistReply(inferred, text, ctx);
    return "Wiz is running on this device.\nI can quote, list library files, draft email, /voicenote job log, or JF GO: setup.\nTry: Quote deck 4m x 3m at $180 per m2\nOr: 4 hours 45 minutes at $60 per hour";
  }

  function reply(text, ctx) {
    const said = String(text || "").trim();
    if (!said) return { bot: "wiz", text: "Type or speak a message first. Try JF GO: setup for auto-setup steps." };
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
    SETUP_STEPS: SETUP_STEPS,
    reply: reply,
    inferBot: inferBot,
    probeOllama: probeOllama,
    botById: botById,
    voicenoteReply: voicenoteReply
  };
})(typeof window === "undefined" ? globalThis : window);