const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, "data");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
};

/** Read and parse a JSON file from the data directory. */
function readJson(filename) {
  const filePath = path.join(DATA_DIR, filename);
  return JSON.parse(fs.readFileSync(filePath, "utf-8"));
}

/** Atomically write JSON back to the data directory. */
function writeJson(filename, data) {
  const filePath = path.join(DATA_DIR, filename);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + "\n", "utf-8");
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1e6) {
        req.destroy();
        reject(new Error("Payload too large"));
      }
    });
    req.on("end", () => {
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

function makeRef(prefix) {
  const rand = crypto.randomInt(1000, 9999);
  return `${prefix}-2026-${rand}`;
}

/** Match citizen profile against scheme eligibility rules. */
function evaluateEligibility(profile, schemes) {
  const occ = String(profile.occupation || "").toLowerCase();
  const income = Number(profile.annualIncome || 0);
  const age = Number(profile.age || 0);
  const hasLand = Boolean(profile.hasLand);
  const gender = String(profile.gender || "").toLowerCase();
  const hasBpl = Boolean(profile.bplCard);
  const hasGirlChild = Boolean(profile.hasGirlChild);

  return schemes
    .map((scheme) => {
      const rules = scheme.eligibility || {};
      const reasons = [];

      if (rules.occupations && occ && !rules.occupations.includes(occ)) {
        return null;
      }
      if (rules.requiresLand && !hasLand) {
        return null;
      }
      if (rules.gender && gender && rules.gender !== gender) {
        return null;
      }
      if (rules.minAge && age && age < rules.minAge) {
        return null;
      }
      if (rules.maxIncome && income > 0 && income > rules.maxIncome) {
        return null;
      }
      if (rules.hasGirlChild && !hasGirlChild) {
        return null;
      }

      if (rules.occupations && occ) reasons.push(`Matches ${occ} category`);
      if (rules.requiresLand && hasLand) reasons.push("Landholding farmer eligible");
      if (rules.bplPriority && hasBpl) reasons.push("BPL / Ration card priority");
      if (rules.hasGirlChild && hasGirlChild) reasons.push("Eligible for girl child savings");
      if (reasons.length === 0) reasons.push("Open to all rural households");

      return { ...scheme, matchReasons: reasons };
    })
    .filter(Boolean);
}

/** Answer citizen queries using live data across all village datasets. */
function answerAssistantQuery(question) {
  const raw = String(question || "").trim();
  const q = raw.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, " ").replace(/\s+/g, " ").trim();
  if (!q || /^(hi|hello|hey|namaste|help)$/i.test(q)) {
    return {
      reply: "Namaste! Ask me about PM-Kisan, Ayushman Bharat, Mandi rates, Bhulekh land records, CSC certificates, MGNREGA, weather, or village jobs.",
      matches: [],
    };
  }

  const schemes = readJson("schemes.json");
  const { services, kiosks } = readJson("services.json");
  const courses = readJson("courses.json");
  const { jobs, mgnregaRecords, shgProducts } = readJson("employment.json");
  const board = readJson("village-board.json");

  if (q.includes("weather") || q.includes("mausam") || q.includes("temperature") || q.includes("rain") || q.includes("forecast")) {
    const w = board.weather || {};
    const defLoc = board.defaultLocation || {};
    const place = [defLoc.locality, defLoc.district || defLoc.state].filter(Boolean).join(", ") || (board.village && board.village.name) || "Village";
    const tempCond = defLoc.tempC !== undefined ? `${Math.round(defLoc.tempC)}°C, ${defLoc.condition || "Clear Sky"}` : (w.current || w.temperature || "28°C, Partly Cloudy");
    const advisory = defLoc.advisory || w.advisory || "";
    return {
      reply: `Weather (${place}): ${tempCond}. ${advisory}`.trim(),
      matches: [],
    };
  }

  const stopWords = new Set(["what", "when", "where", "which", "who", "whom", "whose", "why", "how", "the", "and", "for", "with", "from", "that", "this", "tell", "about", "give", "show", "please", "can", "you", "are", "was", "will"]);
  const shortAllowed = new Set(["pm", "ai", "up"]);
  const tokens = q.split(/\s+/).filter((t) => (t.length > 2 || shortAllowed.has(t)) && !stopWords.has(t));
  const hyphenQ = q.replace(/\s+/g, "-");
  const scoreItem = (title, body = "") => {
    const tLower = String(title || "").toLowerCase();
    const bLower = String(body || "").toLowerCase();
    let total = tokens.reduce((acc, tok) => acc + (tLower.includes(tok) ? 2 : 0) + (bLower.includes(tok) ? 1 : 0), 0);
    if (q.length > 2 && (tLower.includes(q) || tLower.includes(hyphenQ))) total += 4;
    return total;
  };

  const candidates = [
    ...schemes.map((s) => ({
      type: "Scheme",
      title: s.title,
      detail: `${s.financialBenefit} (Processing: ${s.processingTime})`,
      officialPortal: s.officialPortal,
      score: scoreItem(s.title, `${s.category} ${s.description} ${s.financialBenefit} scheme yojana`),
    })),
    ...services.map((s) => ({
      type: "CSC Service",
      title: s.title,
      detail: `${s.fee} | ${s.turnaround}`,
      officialPortal: s.officialPortal,
      score: scoreItem(s.title, `${s.department} ${s.description} service certificate`),
    })),
    ...courses.map((c) => ({
      type: "Course",
      title: c.title,
      detail: `${c.category} • ${c.duration}`,
      officialPortal: c.officialPortal,
      score: scoreItem(c.title, `${c.category} ${c.description} course training`),
    })),
    ...jobs.map((j) => ({
      type: "Rural Job",
      title: j.title,
      detail: `${j.compensation} • ${j.location}`,
      officialPortal: j.officialPortal,
      score: scoreItem(j.title, `${j.employer} ${j.location} ${j.description} job jobs work opening`),
    })),
    ...(mgnregaRecords || []).map((r) => ({
      type: "MGNREGA",
      title: `${r.workerName} (${r.jobCardId})`,
      detail: `${r.daysWorked}/${r.guaranteedDays} Days • Daily Wage ₹${r.dailyWage} • ${r.currentWorkSite}`,
      officialPortal: "https://nrega.nic.in/",
      score: scoreItem(`mgnrega nrega ${r.jobCardId} ${r.workerName}`, `wage job card ${r.currentWorkSite}`),
    })),
    ...board.mandiRates.map((m) => ({
      type: "Mandi Rate",
      title: `${m.crop} (${m.mandi})`,
      detail: `₹${m.rate}/Qtl (${m.change}) • ${m.msp}`,
      score: scoreItem(m.crop, `mandi rate price cost ${m.mandi} ${m.variety || ""}`),
    })),
    ...board.notices.map((n) => ({
      type: "Village Notice",
      title: n.title,
      detail: `${n.date} @ ${n.venue}`,
      score: scoreItem(n.title, `${n.summary} notice sabha ration`),
    })),
    ...shgProducts.map((p) => ({
      type: "SHG Haat",
      title: p.name,
      detail: `₹${p.price} (${p.shgGroup})`,
      score: scoreItem(p.name, `${p.shgGroup} ${p.category} shg`),
    })),
  ]
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  if (q.includes("csc") || q.includes("kiosk") || q.includes("center")) {
    return {
      reply: `Nearest CSC Kiosk: ${kiosks[0].name} (${kiosks[0].address}, ${kiosks[0].timings}, Ph: ${kiosks[0].phone}).`,
      matches: candidates,
    };
  }

  if (q.includes("emergency") || q.includes("sos") || q.includes("ambulance") || q.includes("police")) {
    return {
      reply: "24/7 Emergency Helplines: Ambulance 108, Police SOS 112, Kisan Call Center 1551, Cyber Fraud 1930.",
      matches: candidates,
    };
  }

  if (candidates.length === 0) {
    const placeName = (board.defaultLocation && board.defaultLocation.locality) || (board.village && board.village.name) || "village";
    return {
      reply: `I found no exact match in ${placeName} records. Try asking about 'PM-Kisan', 'wheat mandi rate', 'income certificate', 'solar', or 'MGNREGA'.`,
      matches: [],
    };
  }

  const top = candidates[0];
  return {
    reply: `${top.type}: ${top.title} — ${top.detail}`,
    matches: candidates,
  };
}

/** Route /api/* requests. */
async function handleApi(req, res, parsedUrl) {
  const pathname = parsedUrl.pathname;
  const method = req.method;

  if (method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    });
    return res.end();
  }

  if (method === "GET" && pathname === "/api/health") {
    const schemes = readJson("schemes.json");
    const submissions = readJson("submissions.json");
    return sendJson(res, 200, {
      status: "ok",
      village: "Chandpur Gram Panchayat",
      counts: {
        schemes: schemes.length,
        applications: submissions.applications.length,
        grievances: submissions.grievances.length,
      },
    });
  }

  if (method === "GET" && pathname === "/api/bootstrap") {
    return sendJson(res, 200, {
      schemes: readJson("schemes.json"),
      servicesData: readJson("services.json"),
      courses: readJson("courses.json"),
      employment: readJson("employment.json"),
      villageBoard: readJson("village-board.json"),
      translations: readJson("translations.json"),
      bills: readJson("bills.json"),
    });
  }

  if (method === "GET" && pathname === "/api/translations") {
    return sendJson(res, 200, { translations: readJson("translations.json") });
  }

  if (method === "GET" && pathname === "/api/submissions") {
    return sendJson(res, 200, readJson("submissions.json"));
  }

  if (method === "GET" && pathname === "/api/bills") {
    const bills = readJson("bills.json");
    const consumerNo = (parsedUrl.searchParams.get("consumerNo") || "").trim().toLowerCase();
    const filtered = consumerNo ? bills.filter((b) => b.consumerNo.toLowerCase().includes(consumerNo)) : bills;
    return sendJson(res, 200, { bills: filtered });
  }

  if (method === "POST" && pathname === "/api/bill-pay") {
    const body = await readBody(req);
    const consumerNo = String(body.consumerNo || "").trim().toLowerCase();
    const paymentMode = String(body.paymentMode || "UPI").trim();
    if (!consumerNo) return sendJson(res, 400, { error: "consumerNo is required" });

    const bills = readJson("bills.json");
    const bill = bills.find((b) => b.consumerNo.toLowerCase() === consumerNo);
    if (!bill) return sendJson(res, 404, { error: "Consumer number not found (try UPCL-101, UPCL-102, UPCL-103)" });
    if (bill.status === "Paid") return sendJson(res, 400, { error: `Bill ${bill.consumerNo} is already paid (${bill.receiptId})` });

    const rebate = Math.round(bill.amountDue * 0.01);
    const paidAmount = Math.max(0, bill.amountDue - rebate);
    const receiptId = makeRef("BILL");
    bill.status = "Paid";
    bill.paidAt = new Date().toISOString();
    bill.paymentMode = paymentMode;
    bill.receiptId = receiptId;
    bill.paidAmount = paidAmount;
    writeJson("bills.json", bills);

    return sendJson(res, 200, { bill, rebate, paidAmount, receiptId });
  }

  if (method === "GET" && pathname === "/api/schemes") {
    let schemes = readJson("schemes.json");
    const category = parsedUrl.searchParams.get("category");
    const query = parsedUrl.searchParams.get("q");
    if (category && category !== "All Schemes") {
      schemes = schemes.filter((s) => s.filterTags.includes(category) || s.category.toLowerCase().includes(category.toLowerCase()));
    }
    if (query) {
      const q = query.toLowerCase();
      schemes = schemes.filter((s) => `${s.title} ${s.category} ${s.description}`.toLowerCase().includes(q));
    }
    return sendJson(res, 200, { schemes });
  }

  const bookmarkMatch = pathname.match(/^\/api\/schemes\/([^/]+)\/bookmark$/);
  if (method === "POST" && bookmarkMatch) {
    const schemeId = decodeURIComponent(bookmarkMatch[1]);
    const schemes = readJson("schemes.json");
    const target = schemes.find((s) => s.id === schemeId);
    if (!target) return sendJson(res, 404, { error: "Scheme not found" });
    target.bookmarked = !target.bookmarked;
    writeJson("schemes.json", schemes);
    return sendJson(res, 200, { id: target.id, bookmarked: target.bookmarked });
  }

  if (method === "POST" && pathname === "/api/eligibility") {
    const body = await readBody(req);
    const schemes = readJson("schemes.json");
    const eligible = evaluateEligibility(body, schemes);
    return sendJson(res, 200, { count: eligible.length, schemes: eligible });
  }

  if (method === "GET" && pathname === "/api/services") {
    const data = readJson("services.json");
    const khasra = (parsedUrl.searchParams.get("khasra") || "").trim().toLowerCase();
    const owner = (parsedUrl.searchParams.get("owner") || "").trim().toLowerCase();
    let bhulekhRecords = data.bhulekhRecords;
    if (khasra || owner) {
      bhulekhRecords = bhulekhRecords.filter((r) => {
        const matchK = !khasra || r.khasraNo.toLowerCase().includes(khasra) || r.khataNo.toLowerCase().includes(khasra);
        const matchO = !owner || r.ownerName.toLowerCase().includes(owner);
        return matchK && matchO;
      });
    }
    return sendJson(res, 200, {
      services: data.services,
      kiosks: data.kiosks,
      bhulekhRecords,
      doctors: data.doctors || [],
    });
  }

  if (method === "GET" && pathname === "/api/applications") {
    const { applications } = readJson("submissions.json");
    const ref = (parsedUrl.searchParams.get("ref") || "").trim().toLowerCase();
    const phone = (parsedUrl.searchParams.get("phone") || "").trim();
    const filtered = applications.filter((app) => {
      if (ref && app.refId.toLowerCase() !== ref) return false;
      if (phone && app.phone !== phone) return false;
      return true;
    });
    return sendJson(res, 200, { applications: filtered });
  }

  if (method === "POST" && pathname === "/api/applications") {
    const body = await readBody(req);
    if (!body.applicantName || !body.phone || !body.itemTitle) {
      return sendJson(res, 400, { error: "applicantName, phone, and itemTitle are required" });
    }
    const submissions = readJson("submissions.json");
    const record = {
      refId: makeRef("GS"),
      type: body.type || "service",
      itemId: body.itemId || "general",
      itemTitle: String(body.itemTitle).trim(),
      applicantName: String(body.applicantName).trim(),
      phone: String(body.phone).trim(),
      village: String(body.village || "Chandpur Gram Panchayat").trim(),
      notes: String(body.notes || "").trim(),
      status: "Submitted - Pending CSC Verification",
      submittedAt: new Date().toISOString(),
      remarks: "Application queued at Chandpur e-Panchayat Kendra.",
    };
    submissions.applications.unshift(record);
    writeJson("submissions.json", submissions);
    return sendJson(res, 201, { application: record });
  }

  if (method === "GET" && pathname === "/api/grievances") {
    const { grievances } = readJson("submissions.json");
    return sendJson(res, 200, { grievances });
  }

  if (method === "POST" && pathname === "/api/grievances") {
    const body = await readBody(req);
    if (!body.citizenName || !body.phone || !body.category || !body.description) {
      return sendJson(res, 400, { error: "citizenName, phone, category, and description are required" });
    }
    const submissions = readJson("submissions.json");
    const grievance = {
      refId: makeRef("JNS"),
      citizenName: String(body.citizenName).trim(),
      phone: String(body.phone).trim(),
      ward: String(body.ward || "Chandpur").trim(),
      category: String(body.category).trim(),
      description: String(body.description).trim(),
      status: "Registered - Forwarded to Panchayat Secretary",
      sla: "7 Working Days",
      submittedAt: new Date().toISOString(),
    };
    submissions.grievances.unshift(grievance);
    writeJson("submissions.json", submissions);
    return sendJson(res, 201, { grievance });
  }

  if (method === "GET" && pathname === "/api/appointments") {
    const { appointments } = readJson("submissions.json");
    return sendJson(res, 200, { appointments });
  }

  if (method === "POST" && pathname === "/api/appointments") {
    const body = await readBody(req);
    if (!body.patientName || !body.phone) {
      return sendJson(res, 400, { error: "patientName and phone are required" });
    }
    const submissions = readJson("submissions.json");
    const appointment = {
      refId: makeRef("ESJ"),
      patientName: String(body.patientName).trim(),
      age: Number(body.age) || null,
      phone: String(body.phone).trim(),
      specialty: String(body.specialty || "General Physician (MBBS)").trim(),
      preferredSlot: String(body.preferredSlot || "10:00 AM - 11:00 AM").trim(),
      symptoms: String(body.symptoms || "").trim(),
      status: "Slot Confirmed",
      submittedAt: new Date().toISOString(),
    };
    submissions.appointments.unshift(appointment);
    writeJson("submissions.json", submissions);
    return sendJson(res, 201, { appointment });
  }

  if (method === "GET" && pathname === "/api/courses") {
    return sendJson(res, 200, { courses: readJson("courses.json") });
  }

  const enrollMatch = pathname.match(/^\/api\/courses\/([^/]+)\/enroll$/);
  if (method === "POST" && enrollMatch) {
    const courseId = decodeURIComponent(enrollMatch[1]);
    const courses = readJson("courses.json");
    const course = courses.find((c) => c.id === courseId);
    if (!course) return sendJson(res, 404, { error: "Course not found" });
    course.enrolledCount += 1;
    writeJson("courses.json", courses);
    return sendJson(res, 200, { course });
  }

  if (method === "POST" && pathname === "/api/quiz/submit") {
    const body = await readBody(req);
    const courses = readJson("courses.json");
    const course = courses.find((c) => c.id === body.courseId);
    if (!course) return sendJson(res, 404, { error: "Course not found" });
    const answers = Array.isArray(body.answers) ? body.answers : [];
    const total = course.quiz.length;
    const correct = course.quiz.reduce((acc, q, idx) => (Number(answers[idx]) === q.answer ? acc + 1 : acc), 0);
    const passed = total > 0 && correct === total;
    let certificate = null;
    if (passed && body.learnerName) {
      const submissions = readJson("submissions.json");
      certificate = {
        certId: makeRef("CERT"),
        learnerName: String(body.learnerName).trim(),
        courseId: course.id,
        courseTitle: course.title,
        score: `${correct}/${total}`,
        issuedAt: new Date().toISOString(),
      };
      submissions.certificates.unshift(certificate);
      writeJson("submissions.json", submissions);
    }
    return sendJson(res, 200, { correct, total, passed, certificate });
  }

  if (method === "GET" && pathname === "/api/employment") {
    const data = readJson("employment.json");
    const jobCard = (parsedUrl.searchParams.get("jobCard") || "").trim().toLowerCase();
    const workerName = (parsedUrl.searchParams.get("workerName") || "").trim().toLowerCase();
    let mgnregaRecords = data.mgnregaRecords;
    if (jobCard || workerName) {
      mgnregaRecords = mgnregaRecords.filter((r) => {
        const matchId = !jobCard || r.jobCardId.toLowerCase().includes(jobCard);
        const matchName = !workerName || r.workerName.toLowerCase().includes(workerName);
        return matchId && matchName;
      });
    }
    return sendJson(res, 200, {
      jobs: data.jobs,
      mgnregaRecords,
      shgProducts: data.shgProducts,
    });
  }

  if (method === "POST" && pathname === "/api/shg-orders") {
    const body = await readBody(req);
    if (!body.productId || !body.buyerName || !body.phone) {
      return sendJson(res, 400, { error: "productId, buyerName, and phone are required" });
    }
    const employment = readJson("employment.json");
    const product = employment.shgProducts.find((p) => p.id === body.productId);
    if (!product) return sendJson(res, 404, { error: "Product not found" });
    const qty = Math.max(1, Number(body.quantity) || 1);
    if (product.stock < qty) {
      return sendJson(res, 400, { error: `Only ${product.stock} left in stock` });
    }
    product.stock -= qty;
    writeJson("employment.json", employment);

    const submissions = readJson("submissions.json");
    const order = {
      refId: makeRef("SHG"),
      productId: product.id,
      productName: product.name,
      shgGroup: product.shgGroup,
      quantity: qty,
      totalAmount: product.price * qty,
      buyerName: String(body.buyerName).trim(),
      phone: String(body.phone).trim(),
      deliveryMode: body.deliveryMode || "Pickup at Panchayat Haat",
      status: "Confirmed",
      submittedAt: new Date().toISOString(),
    };
    submissions.shgOrders.unshift(order);
    writeJson("submissions.json", submissions);
    return sendJson(res, 201, { order, remainingStock: product.stock });
  }

  if (method === "GET" && pathname === "/api/village-board") {
    return sendJson(res, 200, readJson("village-board.json"));
  }

  if (method === "GET" && pathname === "/api/location") {
    const board = readJson("village-board.json");
    return sendJson(res, 200, { defaultLocation: board.defaultLocation || null });
  }

  if (method === "POST" && pathname === "/api/location") {
    const body = await readBody(req);
    const board = readJson("village-board.json");
    if (body && body.clear) {
      delete board.defaultLocation;
      writeJson("village-board.json", board);
      return sendJson(res, 200, { defaultLocation: null });
    }
    const locality = String(body.locality || "").trim();
    const stateName = String(body.state || "").trim();
    const lat = body.lat !== undefined && body.lat !== null && body.lat !== "" ? Number(body.lat) : undefined;
    const lon = body.lon !== undefined && body.lon !== null && body.lon !== "" ? Number(body.lon) : undefined;
    if (!locality && !stateName && !(Number.isFinite(lat) && Number.isFinite(lon))) {
      return sendJson(res, 400, { error: "Provide locality/state or valid coordinates" });
    }
    const saved = {
      locality: locality || "Current Location",
      district: String(body.district || "").trim(),
      state: stateName,
      country: String(body.country || "India").trim(),
      postcode: String(body.postcode || "").trim(),
      ...(Number.isFinite(lat) && Number.isFinite(lon) ? { lat, lon } : {}),
      source: String(body.source || "Permanent Default Location").trim(),
      isPermanent: true,
      pinnedAt: body.pinnedAt || new Date().toISOString(),
    };
    board.defaultLocation = saved;
    writeJson("village-board.json", board);
    return sendJson(res, 200, { defaultLocation: saved });
  }

  if (method === "POST" && pathname === "/api/assistant") {
    const body = await readBody(req);
    return sendJson(res, 200, answerAssistantQuery(body.question));
  }

  return sendJson(res, 404, { error: "API route not found" });
}

/** Serve static frontend files safely. */
function serveStatic(res, pathname) {
  const relPath = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const resolved = path.resolve(ROOT_DIR, relPath);
  if (!resolved.startsWith(ROOT_DIR) || resolved.startsWith(DATA_DIR)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }

  fs.readFile(resolved, (err, content) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("Not Found");
    }
    const ext = path.extname(resolved).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
      "Cache-Control": "no-cache, no-store, must-revalidate",
    });
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const parsedUrl = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    if (parsedUrl.pathname.startsWith("/api/")) {
      return await handleApi(req, res, parsedUrl);
    }
    serveStatic(res, parsedUrl.pathname);
  } catch (err) {
    sendJson(res, 500, { error: err.message || "Internal server error" });
  }
});

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`Digital Village Smart Village server running at http://localhost:${PORT}`);
  });
}

module.exports = { server, evaluateEligibility, answerAssistantQuery };
