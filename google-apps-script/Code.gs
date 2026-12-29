/**
 * =====================================================================
 * LATHA OIL MILL — HARDENED GOOGLE SHEET BOOKING & WHATSAPP ALERTS
 * =====================================================================
 * Security protections built in:
 * - Atomic LockService (prevents double-booking race conditions)
 * - Formula Injection protection (prefixes =, +, -, @, tab, CR cells)
 * - Reflected XSS protection (HTML escaping + strict token regex)
 * - Server-side price, weight, duration & date validation (zero client trust)
 * - Bot/Spam defense: honeypot check, payload cap, per-phone & hourly rate limits
 * - Cancel PIN brute-force lockout (5 tries / 15 min) + constant-time compare
 * - Privacy-safe public GET (no customer names or phone numbers exposed)
 * - All secrets live in Script Properties — never in frontend code
 */

var SHEET_BOOKINGS = 'Bookings';
var SHEET_SETTINGS = 'Settings';
var MILL_OPEN_MIN = 9 * 60 + 30;  // 09:30 AM
var MILL_CLOSE_MIN = 18 * 60;     // 06:00 PM
var CLEANING_BUFFER_MIN = 10;

// Change these two lines before deploying (never put them in frontend code!):
var OWNER_EMAIL = 'YOUR_GMAIL_HERE@gmail.com';
var OWNER_CANCEL_PIN = 'CHANGE_THIS_SECRET_PIN_1234';

// Server-side authoritative pricing & rules (never trust prices from the browser!)
var MIN_PRESS_KG = 15;
var MAX_PRESS_KG = 500;
var MAX_ADVANCE_DAYS = 14;
var EXTRACTION_CHARGE_PER_KG = 11;
var STONE_JAGGERY_RATIO = 0.1;
var STONE_JAGGERY_PRICE_PER_KG = 110;
var GHEE_500ML_PRICE = 450;
var MINUTES_PER_15KG = 17;
var MAX_PAYLOAD_BYTES = 4096;
var MAX_BOOKINGS_PER_PHONE_PER_DAY = 3;
var MAX_BOOKINGS_PER_HOUR_GLOBAL = 25;

var SEED_CATALOG = {
  'Java Heritage Groundnut': { price: 130, oilRatio: 0.44, cakeRatio: 0.52, isSesame: false, ownAllowed: false },
  'Organic Naatu Groundnut': { price: 180, oilRatio: 0.43, cakeRatio: 0.53, isSesame: false, ownAllowed: true },
  'Bold Classic Groundnut':  { price: 135, oilRatio: 0.42, cakeRatio: 0.54, isSesame: false, ownAllowed: false },
  'Black Sesame':            { price: 200, oilRatio: 0.43, cakeRatio: 0.52, isSesame: true,  ownAllowed: true },
  'White Sesame':            { price: 200, oilRatio: 0.45, cakeRatio: 0.50, isSesame: true,  ownAllowed: false },
  'Normal / Brown Sesame':   { price: 200, oilRatio: 0.44, cakeRatio: 0.51, isSesame: true,  ownAllowed: false },
  'Coconut Copra':           { price: 180, oilRatio: 0.60, cakeRatio: 0.36, isSesame: false, ownAllowed: true },
};

// -------------------- SECURITY HELPERS --------------------

function escapeHtml_(val) {
  return String(val == null ? '' : val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Prevents Google Sheets Formula Injection (=, +, -, @, tab, CR) and trims/caps length. */
function safeCell_(val, maxLen) {
  var limit = maxLen || 120;
  var s = String(val == null ? '' : val)
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, limit);
  if (/^[=+\-@\t\r]/.test(s)) {
    return "'" + s;
  }
  return s;
}

/** Constant-time string comparison to resist timing attacks on the cancel PIN. */
function safeEqual_(a, b) {
  var sa = String(a || '');
  var sb = String(b || '');
  var len = Math.max(sa.length, sb.length);
  var diff = sa.length ^ sb.length;
  for (var i = 0; i < len; i++) {
    diff |= (sa.charCodeAt(i) || 0) ^ (sb.charCodeAt(i) || 0);
  }
  return diff === 0;
}

function getTz_() {
  return Session.getScriptTimeZone() || 'Asia/Kolkata';
}

function formatDateYmd_(dateObj) {
  return Utilities.formatDate(dateObj, getTz_(), 'yyyy-MM-dd');
}

function isDateWithinBookingWindow_(dateId) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateId)) return false;
  var now = new Date();
  var todayStr = formatDateYmd_(now);
  var maxDate = new Date(now.getTime() + MAX_ADVANCE_DAYS * 24 * 60 * 60 * 1000);
  var maxStr = formatDateYmd_(maxDate);
  return dateId >= todayStr && dateId <= maxStr;
}

function getSpreadsheet_() {
  var active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) return active;

  var props = PropertiesService.getScriptProperties();
  var savedId = props.getProperty('BOOKINGS_SHEET_ID');
  if (savedId) {
    try {
      return SpreadsheetApp.openById(savedId);
    } catch (e) {}
  }
  var ss = SpreadsheetApp.create('Latha Oil Mill Bookings');
  props.setProperty('BOOKINGS_SHEET_ID', ss.getId());
  return ss;
}

function ensureSheets_() {
  var ss = getSpreadsheet_();

  var bookings = ss.getSheetByName(SHEET_BOOKINGS);
  if (!bookings) {
    bookings = ss.insertSheet(SHEET_BOOKINGS);
    bookings.appendRow([
      'Token', 'Date', 'PressIds', 'StartMin', 'EndMin', 'BufferEndMin',
      'StartTime', 'EndTime', 'ServiceMode', 'Variety', 'Roast',
      'WeightKg', 'StoneJaggeryKg', 'JaggerySource', 'OilYieldL', 'PunnakuKg',
      'KeepPunnaku', 'SeedCost', 'ExtractionCost', 'JaggeryCost', 'AddOns',
      'TotalPrice', 'CustomerName', 'Phone', 'Notes', 'Status', 'CreatedAt',
      'ReminderSent',
    ]);
    bookings.setFrozenRows(1);
  }

  var settings = ss.getSheetByName(SHEET_SETTINGS);
  if (!settings) {
    settings = ss.insertSheet(SHEET_SETTINGS);
    settings.appendRow(['Key', 'Value', 'Notes']);
    settings.appendRow(['PAUSED_DATES', '', 'Comma-separated YYYY-MM-DD dates to close online booking']);
    settings.appendRow(['MILL_STATUS', 'OPEN', 'Type PAUSED to stop all new online bookings temporarily']);
    settings.setFrozenRows(1);
  }

  return { bookings: bookings, settings: settings };
}

function readSettings_(settingsSheet) {
  var rows = settingsSheet.getDataRange().getValues();
  var pausedDates = [];
  var millStatus = 'OPEN';

  for (var i = 1; i < rows.length; i++) {
    var key = String(rows[i][0] || '').trim().toUpperCase();
    var val = String(rows[i][1] || '').trim();
    if (key === 'PAUSED_DATES' && val) {
      pausedDates = val
        .split(',')
        .map(function (d) { return d.trim(); })
        .filter(function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(d); });
    }
    if (key === 'MILL_STATUS' && val) {
      millStatus = val.toUpperCase() === 'PAUSED' ? 'PAUSED' : 'OPEN';
    }
  }
  return { pausedDates: pausedDates, millStatus: millStatus };
}

function readActiveBookings_(bookingsSheet) {
  var values = bookingsSheet.getDataRange().getValues();
  var result = [];

  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    var status = String(row[25] || 'BOOKED').toUpperCase();
    if (status === 'CANCELLED') continue;

    var pressStr = String(row[2] || '1');
    var pressIds = pressStr
      .split(',')
      .map(function (p) { return Number(p.trim()); })
      .filter(function (n) { return n === 1 || n === 2; });
    if (pressIds.length === 0) pressIds = [1];

    var startMin = Number(row[3]);
    var endMin = Number(row[4]);
    var bufferEndMin = Number(row[5]) || endMin + CLEANING_BUFFER_MIN;

    var rawDate = row[1];
    var dateIdStr =
      rawDate instanceof Date
        ? formatDateYmd_(rawDate)
        : String(rawDate || '').trim();

    result.push({
      rowIndex: i + 1,
      token: String(row[0]),
      dateId: dateIdStr,
      pressIds: pressIds,
      startMin: startMin,
      endMin: endMin,
      bufferEndMin: bufferEndMin,
      startTime: String(row[6]),
      endTime: String(row[7]),
      mode: String(row[8]),
      seedName: String(row[9]),
      weightKg: Number(row[11]),
      customerName: String(row[22]),
      phone: String(row[23]),
      totalPrice: Number(row[21]),
      status: status,
    });
  }

  return result;
}

function toPublicSlot_(b) {
  // Privacy-safe: NO customerName, NO phone exposed publicly
  return {
    token: b.token,
    dateId: b.dateId,
    pressIds: b.pressIds,
    startMin: b.startMin,
    endMin: b.endMin,
    bufferEndMin: b.bufferEndMin,
    seedName: b.seedName,
    mode: b.mode === 'own' ? 'own' : 'mill',
    weightKg: b.weightKg,
    customerName: 'Booked Slot',
  };
}

function formatClock_(minutesFromMidnight) {
  var clamped = Math.max(0, Math.round(minutesFromMidnight));
  var hrs24 = Math.floor(clamped / 60) % 24;
  var mins = clamped % 60;
  var suffix = hrs24 >= 12 ? 'PM' : 'AM';
  var hrs12 = hrs24 % 12 === 0 ? 12 : hrs24 % 12;
  return (hrs12 < 10 ? '0' : '') + hrs12 + ':' + (mins < 10 ? '0' : '') + mins + ' ' + suffix;
}

function jsonResponse_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

// -------------------- GET ENDPOINT --------------------

function doGet(e) {
  var sheets = ensureSheets_();
  var params = (e && e.parameter) || {};

  // Owner one-tap cancel link (with brute-force lockout & HTML escaping)
  if (params.action === 'cancel' && params.token && params.key) {
    if (!OWNER_CANCEL_PIN || OWNER_CANCEL_PIN === 'CHANGE_THIS_SECRET_PIN_1234') {
      return HtmlService.createHtmlOutput('<h3>Cancel endpoint disabled until OWNER_CANCEL_PIN is changed.</h3>');
    }

    var tokenParam = String(params.token).trim();
    if (!/^LOM-\d{4}-\d{3}$/.test(tokenParam)) {
      return HtmlService.createHtmlOutput('<h3>Invalid booking token format.</h3>');
    }

    var cache = CacheService.getScriptCache();
    var fails = Number(cache.get('CANCEL_PIN_FAILS') || '0');
    if (fails >= 5) {
      return HtmlService.createHtmlOutput('<h3>Too many failed attempts. Locked for 15 minutes.</h3>');
    }

    if (!safeEqual_(String(params.key), OWNER_CANCEL_PIN)) {
      cache.put('CANCEL_PIN_FAILS', String(fails + 1), 900);
      return HtmlService.createHtmlOutput('<h3>Unauthorized cancel key.</h3>');
    }
    cache.remove('CANCEL_PIN_FAILS');

    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      var rows = sheets.bookings.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        if (String(rows[i][0]) === tokenParam) {
          sheets.bookings.getRange(i + 1, 26).setValue('CANCELLED');
          return HtmlService.createHtmlOutput(
            '<div style="font-family:sans-serif;padding:24px;">' +
              '<h2>Slot Cancelled &amp; Freed</h2>' +
              '<p>Token <strong>' + escapeHtml_(tokenParam) + '</strong> is now cancelled. Other customers can book that window immediately.</p>' +
            '</div>'
          );
        }
      }
      return HtmlService.createHtmlOutput('<h3>Booking token not found.</h3>');
    } finally {
      lock.releaseLock();
    }
  }

  var settings = readSettings_(sheets.settings);
  var active = readActiveBookings_(sheets.bookings).map(toPublicSlot_);

  return jsonResponse_({
    ok: true,
    millStatus: settings.millStatus,
    pausedDates: settings.pausedDates,
    bookings: active,
  });
}

// -------------------- POST ENDPOINT --------------------

function doPost(e) {
  var rawBody = (e && e.postData && e.postData.contents) || '';
  if (rawBody.length > MAX_PAYLOAD_BYTES) {
    return jsonResponse_({
      ok: false,
      error: 'PAYLOAD_TOO_LARGE',
      message: 'Request rejected (payload too large).',
    });
  }

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    return jsonResponse_({
      ok: false,
      error: 'BUSY',
      message: 'Another customer is confirming right now. Please tap again in 2 seconds.',
    });
  }

  try {
    var payload;
    try {
      payload = JSON.parse(rawBody || '{}');
    } catch (parseErr) {
      return jsonResponse_({ ok: false, error: 'BAD_JSON', message: 'Invalid booking payload.' });
    }

    // 1. Bot honeypot & instant-submit defense
    if (String(payload.website || '').trim() !== '') {
      return jsonResponse_({ ok: false, error: 'BOT_BLOCKED', message: 'Unable to submit booking.' });
    }
    if (typeof payload.formElapsedMs === 'number' && payload.formElapsedMs < 1500) {
      return jsonResponse_({
        ok: false,
        error: 'TOO_FAST',
        message: 'Please review your booking details and tap Lock Slot again.',
      });
    }

    var sheets = ensureSheets_();
    var settings = readSettings_(sheets.settings);

    if (settings.millStatus === 'PAUSED') {
      return jsonResponse_({
        ok: false,
        error: 'PAUSED',
        message: 'Online slot bookings are temporarily paused by Latha Oil Mill. Please call/WhatsApp us.',
      });
    }

    // 2. Strict date validation (today .. +14 days)
    var dateId = String(payload.dateId || '').trim();
    if (!isDateWithinBookingWindow_(dateId)) {
      return jsonResponse_({
        ok: false,
        error: 'INVALID_DATE',
        message: 'Bookings are accepted only from today up to ' + MAX_ADVANCE_DAYS + ' days ahead.',
      });
    }
    if (settings.pausedDates.indexOf(dateId) !== -1) {
      return jsonResponse_({
        ok: false,
        error: 'DATE_PAUSED',
        message: 'Online slots are closed on ' + escapeHtml_(dateId) + '. Please pick another date.',
      });
    }

    // 3. Strict customer name (A–Z, spaces only) & exact 10-digit Indian mobile
    var cleanName = String(payload.customerName || '').trim().replace(/\s+/g, ' ');
    if (!/^[A-Za-z][A-Za-z\s]{1,59}$/.test(cleanName)) {
      return jsonResponse_({
        ok: false,
        error: 'INVALID_NAME',
        message: 'Name must contain letters only (A–Z, a–z), 2–60 characters.',
      });
    }

    var rawDigits = String(payload.phone || '').replace(/\D/g, '');
    if (rawDigits.length === 12 && rawDigits.indexOf('91') === 0) {
      rawDigits = rawDigits.slice(2);
    }
    if (!/^\d{10}$/.test(rawDigits)) {
      return jsonResponse_({
        ok: false,
        error: 'INVALID_PHONE',
        message: 'Mobile number must be +91 followed by exactly 10 digits.',
      });
    }
    var formattedPhone = '+91 ' + rawDigits;

    // 4. Rate limits (anti-spam flood protection)
    var cache = CacheService.getScriptCache();
    var hourBucket = Utilities.formatDate(new Date(), getTz_(), 'yyyyMMddHH');
    var globalKey = 'GLOBAL_HR_' + hourBucket;
    var globalCount = Number(cache.get(globalKey) || '0');
    if (globalCount >= MAX_BOOKINGS_PER_HOUR_GLOBAL) {
      return jsonResponse_({
        ok: false,
        error: 'RATE_LIMIT',
        message: 'High booking traffic right now. Please call +91 83008 63595 or retry shortly.',
      });
    }

    var phoneDayKey = 'PHONE_' + rawDigits + '_' + dateId;
    var phoneDayCount = Number(cache.get(phoneDayKey) || '0');
    if (phoneDayCount >= MAX_BOOKINGS_PER_PHONE_PER_DAY) {
      return jsonResponse_({
        ok: false,
        error: 'PHONE_LIMIT',
        message: 'Maximum ' + MAX_BOOKINGS_PER_PHONE_PER_DAY + ' online bookings per mobile number for ' + dateId + '.',
      });
    }

    // 5. Strict allow-list for mode, seed & weight (NEVER trust client prices or duration!)
    var mode = payload.mode === 'own' ? 'own' : 'mill';
    var seedName = String(payload.seedName || '').trim();
    var spec = SEED_CATALOG[seedName];
    if (!spec) {
      return jsonResponse_({
        ok: false,
        error: 'INVALID_SEED',
        message: 'Selected seed variety is not valid for live booking.',
      });
    }
    if (mode === 'own' && !spec.ownAllowed) {
      return jsonResponse_({
        ok: false,
        error: 'INVALID_OWN_SEED',
        message: 'Own-seed extraction supports Groundnut (Naatu), Black Sesame, or Coconut only.',
      });
    }

    var weightKg = Math.round(Number(payload.weightKg));
    if (isNaN(weightKg) || weightKg < MIN_PRESS_KG || weightKg > MAX_PRESS_KG) {
      return jsonResponse_({
        ok: false,
        error: 'INVALID_WEIGHT',
        message: 'Quantity must be between ' + MIN_PRESS_KG + ' kg and ' + MAX_PRESS_KG + ' kg.',
      });
    }

    // Deduplicate & restrict presses to [1], [2], or [1, 2]
    var rawPresses = Array.isArray(payload.pressIds) ? payload.pressIds : [1];
    var pressIds = [];
    for (var pi = 0; pi < rawPresses.length; pi++) {
      var pn = Number(rawPresses[pi]);
      if ((pn === 1 || pn === 2) && pressIds.indexOf(pn) === -1) {
        pressIds.push(pn);
      }
    }
    if (pressIds.length === 0) pressIds = [1];
    if (pressIds.length === 2 && weightKg < 50) pressIds = [1];

    // Authoritative server-side duration & pricing calculation
    var totalPressMinutes = Math.max(MINUTES_PER_15KG, Math.round((weightKg / 15) * MINUTES_PER_15KG));
    var wallMinutes = Math.max(MINUTES_PER_15KG, Math.round(totalPressMinutes / pressIds.length));
    var daySpanMin = MILL_CLOSE_MIN - MILL_OPEN_MIN;
    var isMultiDayBulk = wallMinutes > daySpanMin;
    var reservedDuration = isMultiDayBulk ? daySpanMin : wallMinutes;

    var startMin = isMultiDayBulk ? MILL_OPEN_MIN : Math.round(Number(payload.startMin));
    if (isNaN(startMin) || startMin < MILL_OPEN_MIN) {
      return jsonResponse_({
        ok: false,
        error: 'INVALID_TIME',
        message: 'Invalid start time. Mill hours are 09:30 AM to 06:00 PM.',
      });
    }
    var endMin = startMin + reservedDuration;
    if (endMin > MILL_CLOSE_MIN) {
      return jsonResponse_({
        ok: false,
        error: 'INVALID_TIME',
        message: 'Slot finishes past 06:00 PM closing time.',
      });
    }
    var bufferEndMin = Math.min(MILL_CLOSE_MIN, endMin + CLEANING_BUFFER_MIN);

    // 6. Atomic non-overlap check under LockService
    if (!isMultiDayBulk) {
      var existing = readActiveBookings_(sheets.bookings);
      for (var i = 0; i < existing.length; i++) {
        var b = existing[i];
        if (b.dateId !== dateId) continue;
        var sharesPress = b.pressIds.some(function (pid) {
          return pressIds.indexOf(pid) !== -1;
        });
        if (!sharesPress) continue;

        if (startMin < b.bufferEndMin && b.startMin < bufferEndMin) {
          return jsonResponse_({
            ok: false,
            error: 'CONFLICT',
            message:
              'That slot was just booked by another customer (' +
              b.startTime + ' – ' + b.endTime +
              '). We refreshed the queue — please pick the next free time.',
          });
        }
      }
    }

    var jaggeryKg = spec.isSesame ? Number((weightKg * STONE_JAGGERY_RATIO).toFixed(1)) : 0;
    var jaggerySource = spec.isSesame
      ? (payload.jaggerySource === 'own' ? 'own' : 'mill')
      : 'none';
    var jaggeryCost =
      spec.isSesame && jaggerySource === 'mill'
        ? Math.round(jaggeryKg * STONE_JAGGERY_PRICE_PER_KG)
        : 0;
    var seedCost = mode === 'own' ? 0 : weightKg * spec.price;
    var extractionCost = weightKg * EXTRACTION_CHARGE_PER_KG;
    var addGhee = String(payload.addOnsText || '').indexOf('Pure Cow Ghee') !== -1;
    var gheeCost = addGhee ? GHEE_500ML_PRICE : 0;
    var totalPrice = seedCost + extractionCost + jaggeryCost + gheeCost;
    var oilYield = (weightKg * spec.oilRatio).toFixed(1);
    var cakeYield = (weightKg * spec.cakeRatio).toFixed(1);
    var includeCake = Boolean(payload.includeCake);
    var addOnsText = addGhee ? '500 ml Pure Cow Ghee (+Rs.450)' : '';
    var cleanNotes = String(payload.notes || '').replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, 200);

    // Server-generated unique token (ignores spoofed client tokens)
    var hh = String(Math.floor(startMin / 60));
    var mm = String(startMin % 60);
    var startCode = (hh.length < 2 ? '0' : '') + hh + (mm.length < 2 ? '0' : '') + mm;
    var rand = Math.floor(100 + Math.random() * 900);
    var token = 'LOM-' + startCode + '-' + rand;

    var startTime = formatClock_(startMin);
    var endTime = formatClock_(endMin);

    // Formula-injection-safe appendRow!
    sheets.bookings.appendRow([
      token,
      dateId,
      pressIds.join(','),
      startMin,
      endMin,
      bufferEndMin,
      startTime,
      endTime,
      mode,
      seedName,
      'Raw',
      weightKg,
      jaggeryKg,
      jaggerySource,
      oilYield,
      cakeYield,
      includeCake ? 'Yes' : 'No',
      seedCost,
      extractionCost,
      jaggeryCost,
      safeCell_(addOnsText, 120),
      totalPrice,
      safeCell_(cleanName, 60),
      "'" + formattedPhone,
      safeCell_(cleanNotes, 200),
      'BOOKED',
      new Date(),
      '',
    ]);

    // Update rate-limit counters after successful write
    cache.put(globalKey, String(globalCount + 1), 3600);
    cache.put(phoneDayKey, String(phoneDayCount + 1), 86400);

    var safePayload = {
      dateId: dateId,
      mode: mode,
      seedName: seedName,
      roastLabel: 'Raw',
      weightKg: weightKg,
      jaggeryKg: jaggeryKg,
      jaggerySource: jaggerySource,
      oilYield: oilYield,
      cakeYield: cakeYield,
      includeCake: includeCake,
      seedCost: seedCost,
      extractionCost: extractionCost,
      jaggeryCost: jaggeryCost,
      addOnsText: addOnsText,
      totalPrice: totalPrice,
      customerName: cleanName,
      phone: formattedPhone,
      notes: cleanNotes,
    };

    notifyOwnerWhatsApp_(safePayload, token, startTime, endTime, pressIds);
    notifyOwnerEmail_(safePayload, token, startTime, endTime, pressIds);

    var updatedPublic = readActiveBookings_(sheets.bookings).map(toPublicSlot_);
    return jsonResponse_({
      ok: true,
      token: token,
      totalPrice: totalPrice,
      bookings: updatedPublic,
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: 'SERVER_ERROR',
      message: 'Could not save booking right now. Please try again or call +91 83008 63595.',
    });
  } finally {
    lock.releaseLock();
  }
}

// -------------------- ALERTS & REMINDERS --------------------

function sendWhatsAppText_(text) {
  var props = PropertiesService.getScriptProperties();

  var cloudToken = props.getProperty('WA_CLOUD_TOKEN');
  var phoneId = props.getProperty('WA_PHONE_ID');
  var ownerTo = props.getProperty('WA_OWNER_TO');
  var templateName = props.getProperty('WA_TEMPLATE_NAME');

  if (cloudToken && phoneId && ownerTo) {
    var bodyPayload = templateName
      ? {
          messaging_product: 'whatsapp',
          to: ownerTo,
          type: 'template',
          template: {
            name: templateName,
            language: { code: 'en' },
            components: [
              {
                type: 'body',
                parameters: [{ type: 'text', text: text.slice(0, 900).replace(/\n/g, ' | ') }],
              },
            ],
          },
        }
      : {
          messaging_product: 'whatsapp',
          to: ownerTo,
          type: 'text',
          text: { body: text },
        };

    UrlFetchApp.fetch('https://graph.facebook.com/v21.0/' + phoneId + '/messages', {
      method: 'post',
      contentType: 'application/json',
      headers: { Authorization: 'Bearer ' + cloudToken },
      payload: JSON.stringify(bodyPayload),
      muteHttpExceptions: true,
    });
    return;
  }

  var botPhone = props.getProperty('CALLMEBOT_PHONE');
  var botKey = props.getProperty('CALLMEBOT_APIKEY');
  if (botPhone && botKey) {
    var url =
      'https://api.callmebot.com/whatsapp.php?phone=' +
      encodeURIComponent(botPhone) +
      '&text=' +
      encodeURIComponent(text) +
      '&apikey=' +
      encodeURIComponent(botKey);
    UrlFetchApp.fetch(url, { method: 'get', muteHttpExceptions: true });
  }
}

function notifyOwnerWhatsApp_(p, token, startTime, endTime, pressIds) {
  var msg =
    '*New Latha Oil Mill Slot*\n' +
    'Token: ' + token + '\n' +
    'Date: ' + p.dateId + '\n' +
    'Time: ' + startTime + ' - ' + endTime + ' (+10m clean)\n' +
    'Press: ' + pressIds.map(function (id) { return '#' + id; }).join(' & ') + '\n' +
    'Mode: ' + (p.mode === 'own' ? 'Own Seeds (Rs.11/kg only)' : 'Mill Seeds + Extract') + '\n' +
    'Item: ' + p.weightKg + ' kg ' + p.seedName + ' (Raw)\n' +
    (Number(p.jaggeryKg) > 0
      ? 'Stone Jaggery (10%): ' + p.jaggeryKg + ' kg (' + (p.jaggerySource === 'own' ? 'Own' : 'Mill') + ')\n'
      : '') +
    'Oil (separate): ~' + p.oilYield + ' L\n' +
    'Punnaku (separate): ' + (p.includeCake ? '~' + p.cakeYield + ' kg' : 'Skip') + '\n' +
    'Extraction (Rs.11/kg): Rs.' + p.extractionCost + '\n' +
    'Total: Rs.' + p.totalPrice + '\n' +
    'Customer: ' + p.customerName + ' | ' + p.phone +
    (p.notes ? '\nNote: ' + p.notes : '');

  sendWhatsAppText_(msg);
}

function notifyOwnerEmail_(p, token, startTime, endTime, pressIds) {
  if (!OWNER_EMAIL || OWNER_EMAIL.indexOf('YOUR_GMAIL') !== -1) return;

  var scriptUrl = ScriptApp.getService().getUrl();
  var cancelUrl =
    OWNER_CANCEL_PIN && OWNER_CANCEL_PIN !== 'CHANGE_THIS_SECRET_PIN_1234'
      ? scriptUrl +
        '?action=cancel&token=' +
        encodeURIComponent(token) +
        '&key=' +
        encodeURIComponent(OWNER_CANCEL_PIN)
      : '(Change OWNER_CANCEL_PIN in Code.gs to enable one-tap cancel link)';

  var phoneDigits = String(p.phone || '').replace(/\D/g, '');
  var fullWaDigits = phoneDigits.length === 10 ? '91' + phoneDigits : phoneDigits;
  var reminderText =
    'Hello ' + p.customerName + '! Friendly reminder from Latha Oil Mill (+91 83008 63595): ' +
    'please remember to visit for your live oil extraction slot.\n' +
    'Token: ' + token + '\n' +
    'Date: ' + p.dateId + '\n' +
    'Time: ' + startTime + ' - ' + endTime + '\n' +
    'Batch: ' + p.weightKg + ' kg ' + p.seedName + '\n' +
    (Number(p.jaggeryKg) > 0 && p.jaggerySource === 'own'
      ? 'Reminder: please bring ' + p.jaggeryKg + ' kg pure stone jaggery.\n'
      : '') +
    'Please bring a clean, dry stainless-steel vessel for Pure Oil' +
    (p.includeCake ? ' and a separate dry bag/box for Punnaku.' : '.') +
    '\nSee you soon!';
  var waUrl = fullWaDigits.length >= 12
    ? 'https://wa.me/' + fullWaDigits + '?text=' + encodeURIComponent(reminderText)
    : '';

  var subject = 'New Slot ' + token + ' | ' + p.dateId + ' ' + startTime + ' | ' + p.weightKg + ' kg ' + p.seedName;

  var body =
    'NEW LIVE BOOKING — LATHA OIL MILL\n' +
    '=================================\n' +
    'Token: ' + token + '\n' +
    'Date: ' + p.dateId + '\n' +
    'Window: ' + startTime + ' - ' + endTime + ' (+10m clean buffer)\n' +
    'Press(es): ' + pressIds.map(function (id) { return 'Press #' + id; }).join(' & ') + '\n\n' +
    'Mode: ' + (p.mode === 'own' ? 'CUSTOMER OWN SEEDS (Extraction Only Rs.11/kg)' : 'BUY MILL SEEDS + EXTRACT') + '\n' +
    'Variety: ' + p.seedName + ' (Raw)\n' +
    'Quantity: ' + p.weightKg + ' kg\n' +
    (Number(p.jaggeryKg) > 0
      ? 'Stone Jaggery (10%): ' + p.jaggeryKg + ' kg (' + (p.jaggerySource === 'own' ? 'Customer brings own' : 'Mill supplies') + ')\n'
      : '') +
    '\nSEPARATE OUTPUTS:\n' +
    '- Pure Oil: ~' + p.oilYield + ' L (customer brings clean steel vessel)\n' +
    '- Punnaku (Oil Cake): ' + (p.includeCake ? '~' + p.cakeYield + ' kg (pack separately)' : 'Not taking') + '\n\n' +
    'VERIFIED SERVER PRICE:\n' +
    '- Seed Cost: Rs.' + p.seedCost + '\n' +
    '- Extraction (Rs.11/kg): Rs.' + p.extractionCost + '\n' +
    (Number(p.jaggeryCost) > 0 ? '- Stone Jaggery: Rs.' + p.jaggeryCost + '\n' : '') +
    (p.addOnsText ? '- Add-ons: ' + p.addOnsText + '\n' : '') +
    '- TOTAL PAYABLE: Rs.' + p.totalPrice + '\n\n' +
    'CUSTOMER:\n' +
    'Name: ' + p.customerName + '\n' +
    'Phone: ' + p.phone + '\n' +
    (waUrl ? 'Send WhatsApp Reminder to Customer (1 tap):\n' + waUrl + '\n' : '') +
    (p.notes ? 'Notes: ' + p.notes + '\n' : '') +
    '\nCancel & free this slot:\n' + cancelUrl + '\n';

  MailApp.sendEmail(OWNER_EMAIL, subject, body);
}

function sendDailySummary() {
  var sheets = ensureSheets_();
  var today = formatDateYmd_(new Date());
  var list = readActiveBookings_(sheets.bookings)
    .filter(function (b) { return b.dateId === today; })
    .sort(function (a, b) { return a.startMin - b.startMin; });

  var lines = list.map(function (b) {
    return (
      b.startTime + '–' + b.endTime +
      ' | P#' + b.pressIds.join('&') +
      ' | ' + b.weightKg + 'kg ' + b.seedName +
      ' | ' + b.customerName + ' (' + b.phone + ') | Rs.' + b.totalPrice
    );
  });

  var body =
    list.length === 0
      ? 'Latha Oil Mill (' + today + '): No live bookings scheduled yet.'
      : '*Latha Oil Mill — Today\'s Queue (' + today + ')*\n' +
        list.length + ' slot(s):\n\n' +
        lines.join('\n');

  sendWhatsAppText_(body);

  if (OWNER_EMAIL && OWNER_EMAIL.indexOf('YOUR_GMAIL') === -1) {
    MailApp.sendEmail(OWNER_EMAIL, 'Latha Oil Mill — Today\'s Queue (' + list.length + ' bookings)', body);
  }
}

function sendUpcomingCustomerReminders() {
  var sheets = ensureSheets_();
  var tz = getTz_();
  var now = new Date();
  var todayStr = formatDateYmd_(now);
  var nowMin =
    Number(Utilities.formatDate(now, tz, 'H')) * 60 +
    Number(Utilities.formatDate(now, tz, 'm'));

  var sheet = sheets.bookings;
  var values = sheet.getDataRange().getValues();
  if (values.length <= 1) return;

  if (!values[0][27]) {
    sheet.getRange(1, 28).setValue('ReminderSent');
  }

  var props = PropertiesService.getScriptProperties();
  var cloudToken = props.getProperty('WA_CLOUD_TOKEN');
  var phoneId = props.getProperty('WA_PHONE_ID');
  var custTemplate = props.getProperty('WA_CUSTOMER_REMINDER_TEMPLATE');

  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    var status = String(row[25] || 'BOOKED').toUpperCase();
    var reminded = String(row[27] || '').toUpperCase();
    if (status === 'CANCELLED' || reminded === 'YES') continue;

    var rawDate = row[1];
    var dateStr =
      rawDate instanceof Date
        ? formatDateYmd_(rawDate)
        : String(rawDate || '').trim();
    if (dateStr !== todayStr) continue;

    var startMin = Number(row[3]);
    var diff = startMin - nowMin;
    if (diff < 30 || diff > 75) continue;

    var token = String(row[0]);
    var startTime = String(row[6]);
    var endTime = String(row[7]);
    var seedName = String(row[9]);
    var weightKg = Number(row[11]);
    var customerName = String(row[22]).replace(/^'/, '');
    var phoneDigits = String(row[23] || '').replace(/\D/g, '');
    var waDigits = phoneDigits.length === 10 ? '91' + phoneDigits : phoneDigits;

    var msg =
      'Hello ' + customerName + '! Friendly reminder from Latha Oil Mill (+91 83008 63595): ' +
      'your live extraction slot ' + token + ' starts in ~' + diff + ' mins (' + startTime + ' – ' + endTime + ') ' +
      'for ' + weightKg + ' kg ' + seedName + '. Please remember to bring a clean, dry steel vessel for Pure Oil. See you soon!';

    if (cloudToken && phoneId && waDigits.length >= 12) {
      var payload = custTemplate
        ? {
            messaging_product: 'whatsapp',
            to: waDigits,
            type: 'template',
            template: {
              name: custTemplate,
              language: { code: 'en' },
              components: [{ type: 'body', parameters: [{ type: 'text', text: msg.slice(0, 900) }] }],
            },
          }
        : {
            messaging_product: 'whatsapp',
            to: waDigits,
            type: 'text',
            text: { body: msg },
          };

      UrlFetchApp.fetch('https://graph.facebook.com/v21.0/' + phoneId + '/messages', {
        method: 'post',
        contentType: 'application/json',
        headers: { Authorization: 'Bearer ' + cloudToken },
        payload: JSON.stringify(payload),
        muteHttpExceptions: true,
      });
    }

    if (OWNER_EMAIL && OWNER_EMAIL.indexOf('YOUR_GMAIL') === -1 && waDigits.length >= 12) {
      var waLink = 'https://wa.me/' + waDigits + '?text=' + encodeURIComponent(msg);
      MailApp.sendEmail(
        OWNER_EMAIL,
        'Send Reminder Now: ' + customerName + ' at ' + startTime + ' (' + token + ')',
        'Customer slot starts in ~' + diff + ' mins!\n\nTap below to send the WhatsApp reminder to ' +
          customerName + ' (+' + waDigits + '):\n\n' + waLink
      );
    }

    sheet.getRange(i + 1, 28).setValue('YES');
  }
}

function testWhatsAppAlert() {
  sendWhatsAppText_('Test alert from Latha Oil Mill booking sheet! WhatsApp push is working.');
}
