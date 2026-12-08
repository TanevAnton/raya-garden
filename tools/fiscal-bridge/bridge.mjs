#!/usr/bin/env node
// The fiscal bridge: runs on a small computer in the restaurant, next to the
// fiscal printer kept for phone payments, in front of ErpNet.FP (the open
// fiscal-printer server, https://github.com/erpnet/ErpNet.FP).
//
// Every few seconds it asks rayagarden.bg for the next receipt
// (/api/qr/fiscal/claim.php), prints it through ErpNet.FP, and says what
// happened (/api/qr/fiscal/report.php). Nothing has to be open on the
// restaurant's side: only outgoing connections.
//
// Exactly once on paper — a second fiscal receipt can only be undone by a
// storno:
//   1. before printing, it tells the server the receipt is being sent, with
//      its task id and УНП;
//   2. it prints through ErpNet.FP's idempotent, asynchronous printing (our
//      task id), and writes down in its own journal (journal.json) that it
//      did — before and after;
//   3. it waits for the printer's answer, keeps it in the journal, and only
//      then reports it. ErpNet.FP forgets a task's answer after a restart or
//      once it has been read, so the journal is what survives;
//   4. a receipt that comes back already sent is first looked up — in the
//      journal, then in ErpNet.FP — and never simply printed again. If no one
//      can tell whether it printed, it is reported as 'check', for a person
//      to look at the printer.
//
// Settings, in the environment or in config.json next to this file:
//   RAYA_SERVER      https://rayagarden.bg
//   RAYA_BRIDGE_KEY  the key, the same as QR_FISCAL_BRIDGE_TOKEN on the server
//   ERPNET_URL       http://localhost:8001 (ErpNet.FP)
//   PRINTER_ID       ErpNet.FP's printer id; the first printer found if empty
//   JOURNAL          the journal's path (default: journal.json next to this file)
//   ERPNET_RESTART   a command that restarts ErpNet.FP, run when it hasn't
//                    seen the printer for 3 minutes (at most every 10); empty: never
//                    (on the mini PC: pkill -x ErpNet.FP.Serve, systemd starts it again)
//
//   node bridge.mjs          run
//   node bridge.mjs --check  can it see ErpNet.FP, the printer and the server? (claims nothing)
//   node bridge.mjs --once   one round
//
// Node 18 or newer; nothing to install.

import { readFileSync, writeFileSync, renameSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
import path from "node:path";

export const VERSION = "1.5.0";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CLOCK_EVERY_MS = 24 * 3600 * 1000; // the printer's clock is set at least daily (Наредба Н-18, Annex 29 т. 5) …
const CLOCK_DRIFT_S = 30; // … and whenever it is this far off
// ErpNet.FP looks for printers only when it starts: one switched on later (or
// back after a power cut) stays unseen until it is asked to look again.
const DETECT_EVERY_MS = 60 * 1000;
// Sometimes looking again isn't enough: after the printer froze or was
// reconnected, ErpNet.FP keeps its dead connection and never sees the printer
// again until it is restarted (16 and 19.11.2026). So it is restarted after
// this long without the printer, and not more often than every RESTART_EVERY_MS.
const RESTART_AFTER_MS = 3 * 60 * 1000;
const RESTART_EVERY_MS = 10 * 60 * 1000;

/** A time as the printer keeps it: Sofia wall-clock, "2026-10-29T20:15:00". */
export function sofiaLocal(ms) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Sofia", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).format(new Date(ms)).replace(" ", "T");
}

/**
 * A line as the printer can print it. The FP-700MX prints „ “ as backticks, so
 * typographic quotes and dashes become plain ones. A line longer than the
 * printer takes is cut in the dish's name, not at the end, so the variant
 * after " · " (the size, „с пиле“) stays on the receipt.
 */
export function fitText(text, max) {
  const plain = String(text)
    .replace(/[„“”«»″]/g, '"')
    .replace(/[‚‘’′]/g, "'")
    .replace(/[–—]/g, "-")
    .replace(/…/g, "...")
    .replace(/\s+/g, " ")
    .trim();
  if (plain.length <= max) return plain;
  const at = plain.lastIndexOf(" · ");
  const detail = at > 0 ? plain.slice(at) : "";
  if (detail && detail.length <= max - 10) return plain.slice(0, max - detail.length).trimEnd() + detail;
  return plain.slice(0, max).trimEnd();
}

/** The other way round: a Sofia wall-clock time to milliseconds. */
export function parseSofia(text) {
  const guess = Date.parse(`${text.slice(0, 19)}Z`);
  if (Number.isNaN(guess)) return NaN;
  const offset = Date.parse(`${sofiaLocal(guess)}Z`) - guess;
  return guess - offset;
}

/** The settings: environment first, then config.json. */
export function loadConfig(env = process.env) {
  const file = path.join(HERE, "config.json");
  const json = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
  const pick = (k) => (env[k] ?? json[k] ?? "").toString().trim();
  return {
    server: pick("RAYA_SERVER").replace(/\/+$/, "") || "https://rayagarden.bg",
    key: pick("RAYA_BRIDGE_KEY"),
    erpnet: pick("ERPNET_URL").replace(/\/+$/, "") || "http://localhost:8001",
    printerId: pick("PRINTER_ID"),
    journal: pick("JOURNAL") || path.join(HERE, "journal.json"),
    erpnetRestart: pick("ERPNET_RESTART"),
    // A file that, while it exists, holds every receipt and report back: the
    // bridge still tells the site how the printer is, but claims nothing.
    // `touch /opt/fiscal-bridge/PAUSE` stops printing without sudo; rm resumes.
    pauseFile: pick("PAUSE_FILE") || path.join(HERE, "PAUSE"),
  };
}

/** The journal: what was sent to the printer, and what it answered. Written whole, then renamed over the old one. */
class Journal {
  constructor(file) {
    this.file = file;
    this.data = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
  }
  get(taskId) {
    return this.data[taskId];
  }
  set(taskId, entry) {
    this.data[taskId] = { ...this.data[taskId], ...entry, at: Date.now() };
    // Keep a fortnight.
    for (const [k, v] of Object.entries(this.data)) if (v.at < Date.now() - 14 * 864e5) delete this.data[k];
    writeFileSync(`${this.file}.tmp`, JSON.stringify(this.data, null, 1));
    renameSync(`${this.file}.tmp`, this.file);
  }
}

/**
 * A bridge: step() does one round. config as loadConfig gives it, plus for
 * tests: waitMs (how long to wait for the printer), headers (extra request
 * headers to the server), restartAfterMs/restartEveryMs; options.fetch
 * replaces fetch, options.restart replaces running config.erpnetRestart.
 */
export function createBridge(config, { log = console.log, fetch = globalThis.fetch, restart } = {}) {
  const journal = new Journal(config.journal);
  const waitMs = config.waitMs ?? 90000;
  let printer = null; // ErpNet.FP's device info
  let clock = { syncedAt: 0, drift: null, error: "" }; // the printer's clock: last set, seconds off, why it couldn't be set
  let detectedAt = 0; // when ErpNet.FP was last asked to look for the printer
  let lostSince = 0; // since when ErpNet.FP hasn't had the printer (0: it has it)
  let restartedAt = 0; // when ErpNet.FP was last restarted for it
  const restartAfter = config.restartAfterMs ?? RESTART_AFTER_MS;
  const restartEvery = config.restartEveryMs ?? RESTART_EVERY_MS;
  const runRestart = restart || (config.erpnetRestart
    ? () => new Promise((resolve, reject) => execFile("/bin/sh", ["-c", config.erpnetRestart], { timeout: 30000 }, (e) => (e && e.code !== 1 ? reject(e) : resolve())))
    : null);

  async function server(pathname, body) {
    const res = await fetch(`${config.server}${pathname}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Raya-Bridge-Key": config.key, ...(config.headers || {}) },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20000),
    });
    const json = await res.json().catch(() => ({}));
    if (res.status === 401) throw new Error("the server refused the bridge's key (RAYA_BRIDGE_KEY)");
    return { status: res.status, body: json };
  }

  async function erpnet(pathname, { method = "GET", body, timeout = 15000 } = {}) {
    const res = await fetch(`${config.erpnet}${pathname}`, {
      method,
      headers: body ? { "Content-Type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(timeout),
    });
    if (!res.ok) throw new Error(`ErpNet.FP ${method} ${pathname}: HTTP ${res.status}`);
    return res.json();
  }

  /** The printer, and whether it is ready: sent to the server with every request for work. */
  /** Asks ErpNet.FP to look for printers again, at most once a minute. */
  async function detect() {
    if (Date.now() - detectedAt < DETECT_EVERY_MS) return;
    detectedAt = Date.now();
    log("ErpNet.FP does not see the printer: asking it to look again");
    await erpnet("/service/detect", { timeout: 60000 }).catch(() => {});
  }

  /**
   * Restarts ErpNet.FP when it has been without the printer for too long.
   * Only for a lost printer (none found, or ErpNet.FP not answering about it),
   * never for one that answers with a problem of its own (paper, cover).
   */
  async function lostPrinter() {
    const at = Date.now();
    if (!lostSince) lostSince = at;
    if (!runRestart || at - lostSince < restartAfter || (restartedAt && at - restartedAt < restartEvery)) return;
    restartedAt = at;
    log(`ErpNet.FP has not had the printer for ${Math.round((at - lostSince) / 1000)} s: restarting it`);
    try {
      await runRestart();
    } catch (e) {
      log(`ErpNet.FP could not be restarted: ${e.message}`);
    }
  }

  async function printerState() {
    const state = await readPrinter();
    if (state.lost) await lostPrinter();
    else lostSince = 0;
    delete state.lost;
    return state;
  }

  async function readPrinter() {
    try {
      if (!printer) {
        const find = async () => {
          const list = await erpnet("/printers");
          const id = config.printerId || Object.keys(list)[0];
          return id && list[id] ? id : "";
        };
        let id = await find();
        if (!id) {
          await detect();
          id = await find();
        }
        if (!id) return { ok: false, lost: true, message: "ErpNet.FP sees no fiscal printer" };
        printer = { id, ...(await erpnet(`/printers/${id}`)) };
      }
      const status = await erpnet(`/printers/${printer.id}/status`);
      const problems = (status.messages || []).filter((m) => m.type === "error").map((m) => `${m.code || ""} ${m.text}`.trim());
      const ok = truthy(status.ok) && !problems.length;
      if (ok) await keepTime(status);
      return {
        id: printer.id, serialNumber: printer.serialNumber, ok, message: problems.join("; "),
        clock: { ...clock, now: Math.floor(Date.now() / 1000) },
      };
    } catch (e) {
      printer = null;
      return { ok: false, lost: true, message: `ErpNet.FP: ${e.message}` };
    }
  }

  /**
   * The printer's clock follows this computer's (kept right by the operating
   * system): set when the bridge starts, at least daily, and whenever it is
   * more than CLOCK_DRIFT_S off. A printer that refuses (a Datecs won't go
   * behind the last record in its journal) is reported, with how far off it is.
   */
  async function keepTime(status) {
    const at = parseSofia(String(status.deviceDateTime || ""));
    clock.drift = Number.isNaN(at) ? null : Math.round((at - Date.now()) / 1000);
    const due = !clock.syncedAt || Date.now() - clock.syncedAt >= CLOCK_EVERY_MS || clock.drift === null || Math.abs(clock.drift) > CLOCK_DRIFT_S;
    if (!due) return;
    try {
      const result = await erpnet(`/printers/${printer.id}/datetime`, { method: "POST", body: { deviceDateTime: sofiaLocal(Date.now()) } });
      if (result && result.ok !== undefined && !truthy(result.ok)) throw new Error(errorsOf(result));
      clock = { syncedAt: Date.now(), drift: 0, error: "" };
      log(`the printer's clock is set to ${sofiaLocal(Date.now())}`);
    } catch (e) {
      clock.error = e.message;
      log(`the printer's clock could not be set: ${e.message}`);
    }
  }

  const truthy = (v) => v === true || v === "true";
  const errorsOf = (result) =>
    (result.messages || []).filter((m) => m.type === "error").map((m) => `${m.code || ""} ${m.text}`.trim()).join("; ") || "the printer refused the receipt";

  /** The printer's answer to a task, from ErpNet.FP: a result, 'pending', or 'unknown'. Waits while it prints. */
  async function waitForTask(taskId, maxMs = waitMs) {
    const until = Date.now() + maxMs;
    for (;;) {
      const info = await erpnet(`/printers/taskinfo?id=${encodeURIComponent(taskId)}`);
      if (info.taskStatus === "finished") return info.result || {};
      if (info.taskStatus === "unknown") return "unknown";
      if (Date.now() > until) return "pending";
      await sleep(500);
    }
  }

  /** Tell the server what the printer answered, from the journal. */
  async function reportResult(job, result) {
    if (truthy(result.ok) && result.receiptNumber) {
      const res = await server("/api/qr/fiscal/report.php", {
        id: job.id,
        event: "printed",
        receiptNumber: String(result.receiptNumber),
        receiptDateTime: String(result.receiptDateTime || ""),
        fiscalMemorySerialNumber: String(result.fiscalMemorySerialNumber || ""),
        receiptAmount: result.receiptAmount,
      });
      if (res.status !== 200) throw new Error(`the server did not take receipt ${result.receiptNumber}: HTTP ${res.status}`);
      log(`${job.code}: receipt ${result.receiptNumber}`);
      return;
    }
    // Refused by the printer: nothing was printed (ErpNet.FP voids it), so it can go again
    // — by itself, unless each try would print an annulled storno ('final').
    await server("/api/qr/fiscal/report.php", { id: job.id, event: "failed", error: errorsOf(result), ...(result.final ? { final: true } : {}) });
    log(`${job.code}: refused — ${errorsOf(result)}`);
  }

  /**
   * A report or duplicate staff asked for (zreport, xreport, duplicate): the
   * same care as a receipt — journal before and after, looked up rather than
   * sent twice — since a Z report closes the day.
   */
  async function handleCommand(job) {
    const report = (event, extra = {}) => server("/api/qr/fiscal/report.php", { id: job.id, command: true, event, ...extra });
    const finish = async (result) => {
      journal.set(job.taskId, { result });
      if (truthy(result.ok)) {
        await report("done");
        log(`${job.command}: printed`);
      } else {
        await report("failed", { error: errorsOf(result) });
        log(`${job.command}: refused — ${errorsOf(result)}`);
      }
    };
    const entry = journal.get(job.taskId);
    if (entry?.result) return finish(entry.result);
    if (job.submitted || entry?.sent) {
      const result = await waitForTask(job.taskId);
      if (result === "pending") return;
      if (result !== "unknown") return finish(result);
      if (entry?.sent) {
        await report("check", { error: `sent to the printer as ${job.taskId}, but ErpNet.FP no longer knows the answer: check whether the ${job.command} printed` });
        return;
      }
    }
    const said = await report("submitted", { taskId: job.taskId });
    if (said.status !== 200) throw new Error(`the server did not take ${job.command} as sent: HTTP ${said.status}`);
    journal.set(job.taskId, { command: job.command, sent: true });
    await erpnet(`/printers/${printer.id}/${job.command}?asyncTimeout=0&taskId=${encodeURIComponent(job.taskId)}`, { method: "POST", body: {} });
    const result = await waitForTask(job.taskId);
    if (result === "pending" || result === "unknown") return;
    return finish(result);
  }

  // ── a storno, command by command ──────────────────────────────────
  //
  // Наредба Н-18: a storno is paid in cash only (Datecs, 13.11.2026; a card
  // payment is refused, -112201). The till of this printer never holds cash,
  // and a cash payment with none in it is refused too (-111017). So the bridge
  // reads what the till holds and puts in only what is missing („служебно
  // въведени“, so a retry never puts it in twice), then the storno pays it
  // out. The money itself goes back to the guest's card through Stripe.
  // ErpNet.FP's reversalreceipt can't do that (it drops the payments, W302),
  // so a storno goes as the printer's own commands through its rawrequest,
  // exactly as ErpNet.FP would send them.
  // Each command is a task of its own: <taskId>.<attempt><step>. Until the
  // close is sent nothing is in the fiscal memory, and a new attempt starts by
  // cancelling whatever was left open. Once it is sent, it is looked up, never
  // sent again.
  //
  // A storno the printer opened and then cancelled is not nothing: it prints as
  // „АНУЛИРАН – НЕ СЕ ДЪЛЖИ ПЛАЩАНЕ“ under a number of its own and stays in the
  // printer's journal. Each one is kept in our journal until the server has
  // logged it ('annulled'). A storno the printer refuses is not tried again by
  // itself ('final'): every try would print another.
  const X = { abort: 0x3c, open: 0x2b, comment: 0x36, item: 0x31, total: 0x35, close: 0x38, datetime: 0x3e, cash: 0x46 };
  const PAID_MODE = { cash: "0", card: "1" };
  /** The till's cash, from 0x46 "0<TAB>0<TAB>": in cents, or null. */
  const tillCents = (response) => {
    const sum = String(response).split("\t")[1] || "";
    if (!/^-?\d+(\.\d+)?$/.test(sum)) return null;
    return sum.includes(".") ? Math.round(Number(sum) * 100) : Number(sum);
  };
  const field = (t) => String(t).replace(/[\t\r\n]+/g, " ");
  const money = (n) => Number(n).toFixed(2);
  /** "2026-11-13T16:51:34" → "13-11-26 16:51:34", the printer's way. */
  const toX = (iso) => `${iso.slice(8, 10)}-${iso.slice(5, 7)}-${iso.slice(2, 4)} ${iso.slice(11, 19)}`;
  const fromX = (x) => {
    const m = String(x).match(/^(\d\d)-(\d\d)-(\d\d) (\d\d:\d\d:\d\d)/);
    return m ? `20${m[3]}-${m[2]}-${m[1]}T${m[4]}` : "";
  };

  /** One printer command through ErpNet.FP: { ok, code, response } or { state: 'pending' | 'unknown' }. */
  async function command(taskId, cmd, data = "") {
    await erpnet(`/printers/${printer.id}/rawrequest?asyncTimeout=0&taskId=${encodeURIComponent(taskId)}`, {
      method: "POST", body: { rawRequest: String.fromCharCode(cmd) + data },
    });
    const result = await waitForTask(taskId);
    if (result === "pending" || result === "unknown") return { state: result };
    const response = String(result.rawResponse ?? "");
    const code = response.split("\t")[0];
    return { ok: code === "0", code: code || errorsOf(result), response };
  }

  /** The storno's commands after the abort: open, comments and lines, the card payment, close. */
  function stornoCommands(receipt) {
    const out = [{ step: "o", cmd: X.open, data: [
      "1", "0000", "1", "1", receipt.receiptNumber, toX(receipt.receiptDateTime), receipt.fiscalMemorySerialNumber, "", "", "", receipt.uniqueSaleNumber, "",
    ].join("\t") }];
    receipt.items.forEach((it, i) => {
      out.push(it.type === "comment"
        ? { step: `m${i}`, cmd: X.comment, data: `${field(it.text)}\t` }
        : { step: `i${i}`, cmd: X.item, data: [field(it.text), it.taxGroup, money(it.unitPrice), it.quantity, "0", "0.00", "0", ""].join("\t") });
    });
    const total = receipt.payments.reduce((sum, p) => sum + p.amount, 0);
    const mode = PAID_MODE[receipt.payments[0]?.paymentType] ?? PAID_MODE.cash;
    out.push({ step: "p", cmd: X.total, data: [mode, money(total), "1", ""].join("\t") });
    out.push({ step: "c", cmd: X.close, data: "" });
    return out;
  }

  /** The storno closed: its number from the close, its time from the printer. */
  async function stornoPrinted(job, attempt, closeResponse) {
    const number = closeResponse.split("\t")[1] || "";
    const time = await command(`${job.taskId}.${attempt}d`, X.datetime);
    const result = {
      ok: true, messages: [],
      receiptNumber: number,
      receiptDateTime: (time.ok && fromX(time.response.split("\t")[1])) || sofiaLocal(Date.now()),
      fiscalMemorySerialNumber: printer.fiscalMemorySerialNumber,
      receiptAmount: job.amount,
    };
    journal.set(job.taskId, { result });
    return reportResult(job, result);
  }

  /** Cancel a storno left open; one that was open is logged as annulled. */
  async function cancelStorno(job, taskId, reason) {
    const answer = await command(taskId, X.abort);
    if (answer.state) return; // no answer yet: cancelled next round (cancelPending stays)
    if (answer.ok) {
      const entry = journal.get(job.taskId) || {};
      const annulled = [...(entry.annulled || []), { receiptNumber: entry.openNumber || "", at: sofiaLocal(Date.now()), error: reason }];
      journal.set(job.taskId, { annulled, openNumber: "", cancelPending: false });
      log(`${job.code}: the open storno${entry.openNumber ? ` ${entry.openNumber}` : ""} was cancelled (printed as annulled)`);
    } else {
      journal.set(job.taskId, { cancelPending: false });
    }
    await reportAnnulled(job);
  }

  /** Tell the server of every annulled storno the journal still holds for this job. */
  async function reportAnnulled(job) {
    for (;;) {
      const pending = journal.get(job.taskId)?.annulled || [];
      if (!pending.length) return;
      const res = await server("/api/qr/fiscal/report.php", { id: job.id, event: "annulled", ...pending[0] });
      if (res.status !== 200) throw new Error(`the server did not log the annulled storno: HTTP ${res.status}`);
      journal.set(job.taskId, { annulled: pending.slice(1) });
    }
  }

  /**
   * Enough cash in the till to pay the storno out: what is missing goes in
   * („служебно въведени“). False when the printer refused (reported) or did
   * not answer yet (next round).
   */
  async function cashForStorno(job, id, receipt) {
    const need = Math.round(receipt.payments.reduce((sum, p) => sum + p.amount, 0) * 100);
    const till = await command(id("k"), X.cash, "0\t0\t");
    if (till.state) return false;
    const has = till.ok ? tillCents(till.response) : null;
    if (has === null) return refuseStorno(job, `the printer did not say what its till holds: ${till.code}`);
    if (has >= need) return true;
    const missing = need - has;
    const put = await command(id("ci"), X.cash, ["0", money(missing / 100), ""].join("\t"));
    if (put.state) return false;
    if (!put.ok) return refuseStorno(job, `the printer refused to take ${money(missing / 100)} into its till: ${put.code}`);
    log(`${job.code}: ${money(missing / 100)} put into the till for the storno (служебно въведени)`);
    return true;
  }

  /** Refused before the storno opened: nothing to cancel, nothing annulled. */
  async function refuseStorno(job, text) {
    const result = { ok: false, final: true, messages: [{ type: "error", code: "", text }] };
    journal.set(job.taskId, { result, closing: false });
    await reportResult(job, result);
    return false;
  }

  async function printStorno(job, receipt) {
    await reportAnnulled(job);
    const attempt = (journal.get(job.taskId)?.attempt || 0) + 1;
    journal.set(job.taskId, { id: job.id, code: job.code, sent: true, storno: true, attempt, closing: false });
    const id = (step) => `${job.taskId}.${attempt}${step}`;
    // A storno left open by an earlier attempt: nothing is in the fiscal memory yet.
    await cancelStorno(job, id("x"), "left open by an earlier attempt");
    if ((receipt.payments[0]?.paymentType ?? "cash") === "cash" && !(await cashForStorno(job, id, receipt))) return;
    for (const c of stornoCommands(receipt)) {
      // Written down before the close goes: from then on it is looked up, never sent again.
      if (c.step === "c") journal.set(job.taskId, { closing: true });
      const answer = await command(id(c.step), c.cmd, c.data);
      if (answer.state) return; // still printing, or ErpNet.FP lost it: next round
      if (!answer.ok) {
        const text = `the printer refused the storno (${c.step === "c" ? "close" : c.step}): ${answer.code}`;
        const result = { ok: false, final: true, messages: [{ type: "error", code: answer.code, text }] };
        // Refused is written down first: whatever breaks after, it is never tried again by itself.
        journal.set(job.taskId, { result, closing: false, cancelPending: true, cancelReason: text });
        await cancelStorno(job, id("y"), text);
        return reportResult(job, result);
      }
      if (c.step === "o") journal.set(job.taskId, { openNumber: answer.response.split("\t")[1] || "" });
      if (c.step === "c") {
        journal.set(job.taskId, { openNumber: "" });
        return stornoPrinted(job, attempt, answer.response);
      }
    }
  }

  /** A storno that was being sent: was it closed? */
  async function resumeStorno(job, entry, receipt) {
    await reportAnnulled(job);
    if (!entry?.closing) return printStorno(job, receipt); // never closed: cancel what's open and start again
    const closeId = `${job.taskId}.${entry.attempt}c`;
    const result = await waitForTask(closeId);
    if (result === "pending") return;
    if (result !== "unknown") {
      const response = String(result.rawResponse ?? "");
      if (response.split("\t")[0] === "0") return stornoPrinted(job, entry.attempt, response);
      journal.set(job.taskId, { closing: false });
      return printStorno(job, receipt);
    }
    await server("/api/qr/fiscal/report.php", {
      id: job.id,
      event: "check",
      error: `storno sent to the printer as ${closeId}, but ErpNet.FP no longer knows the answer: check whether a storno for ${job.code} printed`,
    });
    log(`${job.code}: unknown whether the storno printed — left for a person to check`);
  }

  /** The receipt as it goes to the printer: its УНП, texts as long as the printer takes. */
  function receiptFor(job, usn) {
    const max = printer.itemTextMaxLength || 22;
    const maxComment = printer.commentTextMaxLength || 40;
    return {
      ...job.receipt,
      uniqueSaleNumber: usn,
      items: job.receipt.items.map((it) =>
        it.type === "comment" ? { ...it, text: fitText(it.text, maxComment) } : { ...it, text: fitText(it.text, max) },
      ),
    };
  }

  /** One receipt, from claim to report. */
  async function handle(job) {
    if (job.kind === "command") return handleCommand(job);
    const entry = journal.get(job.taskId);
    // 1. Already answered: report it (again), print nothing.
    if (entry?.result) {
      if (entry.storno && entry.cancelPending) await cancelStorno(job, `${job.taskId}.${entry.attempt}z${Date.now() % 100000}`, entry.cancelReason || "");
      if (entry.storno) await reportAnnulled(job);
      return reportResult(job, entry.result);
    }
    // 2. Sent before: find out what happened to it.
    if (job.kind === "storno" && entry?.storno) {
      if (!printer?.serialNumber) throw new Error("no printer serial number yet");
      try {
        return await resumeStorno(job, entry, receiptFor(job, job.usn));
      } catch (e) {
        log(`${job.code}: ErpNet.FP did not answer about the storno: ${e.message}`);
        return;
      }
    }
    if (job.submitted || entry?.sent) {
      let result;
      try {
        result = await waitForTask(job.taskId);
      } catch (e) {
        // ErpNet.FP not reachable now: the job comes back after its lease.
        log(`${job.code}: ErpNet.FP did not answer about ${job.taskId}: ${e.message}`);
        return;
      }
      if (result === "pending") return; // still printing: next time
      if (result !== "unknown") {
        journal.set(job.taskId, { result });
        return reportResult(job, result);
      }
      if (entry?.sent) {
        await server("/api/qr/fiscal/report.php", {
          id: job.id,
          event: "check",
          error: `sent to the printer as ${job.taskId}, but ErpNet.FP no longer knows the answer: check whether a receipt for ${job.code} printed`,
        });
        log(`${job.code}: unknown whether it printed — left for a person to check`);
        return;
      }
      // The server knew it as sent, but it never reached ErpNet.FP from here: send it.
    }
    // 3. Send it.
    if (!printer?.serialNumber) throw new Error("no printer serial number yet");
    const usn = job.usn || `${printer.serialNumber}-${job.operatorCode}-${String(job.usnSequence).padStart(7, "0")}`;
    const said = await server("/api/qr/fiscal/report.php", { id: job.id, event: "submitted", taskId: job.taskId, usn });
    if (said.status !== 200) throw new Error(`the server did not take ${job.code} as sent: HTTP ${said.status} ${said.body?.error || ""}`);
    const receipt = receiptFor(job, usn);
    if (job.kind === "storno") return printStorno(job, receipt);
    // Written down as (maybe) sent before it goes: if this program dies while
    // sending, the next round asks instead of printing it again.
    journal.set(job.taskId, { id: job.id, code: job.code, sent: true });
    try {
      await erpnet(`/printers/${printer.id}/receipt?asyncTimeout=0&taskId=${encodeURIComponent(job.taskId)}`, { method: "POST", body: receipt });
    } catch (e) {
      // Refused before it reached ErpNet.FP: nothing printed, it can go again.
      if (e.cause?.code === "ECONNREFUSED") {
        journal.set(job.taskId, { sent: false });
        await server("/api/qr/fiscal/report.php", { id: job.id, event: "failed", error: `ErpNet.FP is not running (${config.erpnet})` });
        return;
      }
      // Anything else: it may have reached ErpNet.FP. Asked about next time.
      throw e;
    }
    const result = await waitForTask(job.taskId);
    if (result === "pending" || result === "unknown") return; // looked up next time it comes round
    journal.set(job.taskId, { result });
    return reportResult(job, result);
  }

  let pausedLogged = false;

  /** One round: the printer's state, the next receipt, and when to ask again. */
  async function step() {
    const state = await printerState();
    if (config.pauseFile && existsSync(config.pauseFile)) {
      // Paused by hand: the site hears from the bridge (so it is not "lost"),
      // sees the printer as not ready (so phone ordering stays closed), and
      // nothing is claimed, so nothing queued can print.
      const paused = { ...state, ok: false, message: `paused by hand (${config.pauseFile})` };
      const res = await server("/api/qr/fiscal/claim.php", { version: VERSION, printer: paused, check: true });
      if (res.status !== 200) throw new Error(`claim (paused): HTTP ${res.status} ${res.body?.error || ""}`);
      if (!pausedLogged) log(`paused by hand: ${config.pauseFile} exists, nothing is printed`);
      pausedLogged = true;
      return 5000;
    }
    if (pausedLogged) log("resumed: the pause file is gone");
    pausedLogged = false;
    const claim = await server("/api/qr/fiscal/claim.php", { version: VERSION, printer: state });
    if (claim.status !== 200) throw new Error(`claim: HTTP ${claim.status} ${claim.body?.error || ""}`);
    const job = claim.body.job;
    if (job) {
      if (!state.ok && !job.submitted) {
        // The printer is not ready: leave it; it comes back after its lease.
        log(`${job.code}: waiting — ${state.message || "the printer is not ready"}`);
        return 5000;
      }
      await handle(job);
    }
    return claim.body.pollMs ?? 3000;
  }

  /**
   * A check by hand (--check): can the bridge see ErpNet.FP, the printer and
   * the server, with the right key? Claims nothing. Returns lines to show.
   */
  async function check() {
    const out = [];
    const state = await printerState();
    out.push(printer ? `✓ ErpNet.FP ${config.erpnet}: printer ${printer.id} (${printer.manufacturer || ""} ${printer.model || ""}, ${printer.serialNumber})`
      : `✗ ErpNet.FP ${config.erpnet}: ${state.message}`);
    if (printer) out.push(state.ok ? "✓ the printer is ready" : `✗ the printer is not ready: ${state.message}`);
    if (config.pauseFile && existsSync(config.pauseFile)) out.push(`⏸ paused by hand: ${config.pauseFile} exists, nothing will print until it is removed`);
    if (state.ok) {
      out.push(state.clock.error
        ? `✗ the printer's clock could not be set (${state.clock.error}); it is ${state.clock.drift ?? "?"} s off`
        : `✓ the printer's clock is set (${sofiaLocal(Date.now())})`);
    }
    try {
      const res = await server("/api/qr/fiscal/claim.php", { version: VERSION, printer: state, check: true });
      out.push(res.status === 200
        ? `✓ ${config.server}: the key is accepted; receipts are ${res.body.mode ? `on (${res.body.mode})` : "off on the server (QR_FISCAL_MODE)"}`
        : `✗ ${config.server}: HTTP ${res.status} ${res.body?.error || ""}`);
    } catch (e) {
      out.push(`✗ ${config.server}: ${e.message}`);
    }
    return out;
  }

  return { step, check, journal };
}

// ── run ──────────────────────────────────────────────────────────────
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const config = loadConfig();
  if (config.key.length < 32) {
    console.error("RAYA_BRIDGE_KEY is missing or too short (see README.md).");
    process.exit(1);
  }
  const bridge = createBridge(config);
  if (process.argv.includes("--check")) {
    const lines = await bridge.check();
    console.log(lines.join("\n"));
    process.exit(lines.some((l) => l.startsWith("✗")) ? 1 : 0);
  }
  console.log(`fiscal bridge ${VERSION}: ${config.server} ⇄ ${config.erpnet}`);
  for (;;) {
    let wait = 3000;
    try {
      wait = await bridge.step();
    } catch (e) {
      console.error(new Date().toISOString(), e.message);
      wait = 10000;
    }
    if (process.argv.includes("--once")) break;
    await sleep(wait);
  }
}
