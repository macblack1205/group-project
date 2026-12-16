/* Askıda’n prototype: the app (screens, navigation, demo data) and the presenter shell. */
(function () {
  "use strict";
  const A = window.ASKIDA, ART = window.ART;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ic = (n, c) => ART.icon(n, c);
  const P = (o) => esc(JSON.stringify(o));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Dates ---------- */
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const NOW = new Date();
  const dayLabel = (off) => { const d = new Date(NOW); d.setDate(d.getDate() + off); return d.getDate() + " " + MON[d.getMonth()]; };
  const clock = () => { const d = new Date(); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };
  const stamp = () => "Today, " + clock();
  const RESET = (function () { const d = new Date(NOW.getFullYear(), NOW.getMonth() + 1, 1); return { label: "1 " + MONTHS[d.getMonth()], days: Math.max(1, Math.ceil((d - NOW) / 864e5)) }; })();
  const MONTH = MONTHS[NOW.getMonth()];

  /* ---------- Storage (demo state survives reloads on this device) ---------- */
  const LS = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage off */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* storage off */ } },
  };
  const KEY = "askida-proto-state-v2";

  function freshState() {
    return {
      loggedIn: false, guest: false, hood: "Kadıköy", privateDefault: true, role: "recipient",
      favs: ["sweater", "lamp"],
      requests: [
        { id: "r1", item: "jacket", status: "scheduled", when: dayLabel(-3), private: true, point: A.POINTS["Caferağa"], code: "AS-4821" },
        { id: "r2", title: "Breakfast Pack", cat: "food", art: "drygoods", donor: "burak", status: "completed", when: dayLabel(-4) },
        { id: "r3", title: "Vegetable Box", cat: "food", art: "apples", donor: "selin", status: "completed", when: dayLabel(-8) },
      ],
      donations: [
        { id: "d1", title: "High-School Prep Books", cat: "books", art: "textbooks", step: 4, to: "Göztepe",
          times: [dayLabel(-10) + ", 14:20", dayLabel(-10) + ", 16:05", dayLabel(-9) + ", 10:00", dayLabel(-9) + ", 18:20"] },
        { id: "dd1", by: "donor", item: "pots", title: "Cookware Set", cat: "household", art: "pots", step: 2, to: "Göztepe", times: [stamp(), stamp()] },
      ],
      myItems: [],
      threads: [
        { id: "t1", with: "ayse", item: "jacket", unread: 1, mirror: "dt1", msgs: [
          { from: "them", text: "Hi! I saw your request for the winter jacket. It's yours.", t: "Mon 14:02" },
          { from: "them", text: "Can you pick it up from the Caferağa Social Support Point on Thursday after 18:00?", t: "Mon 14:03" },
          { from: "me", text: "Yes, Thursday works for me. Thank you so much!", t: "Mon 14:10" },
          { from: "them", text: "Great, I'll leave it there with your pickup code.", t: "Mon 14:12" },
          { type: "pickup", text: "Thursday, 18:00 · Caferağa Social Support Point", code: "AS-4821" },
        ] },
        { id: "t2", with: "burak", title: "Breakfast Pack", unread: 0, msgs: [
          { from: "them", text: "The breakfast pack is at the partner point. Enjoy!", t: dayLabel(-4) },
          { from: "me", text: "Picked it up, thank you Burak!", t: dayLabel(-4) },
        ] },
        { id: "t3", with: "team", unread: 0, msgs: [
          { from: "them", text: "Welcome to Askıda’n! Kadıköy Municipality Social Support approved your account. You can now request up to " + A.TOTAL + " items a month.", t: dayLabel(-12) },
        ] },
      ],
      notifs: [
        { id: "n1", icon: "truck", title: "Pickup on Thursday", text: "Winter Jacket · Caferağa Social Support Point, 18:00", time: "1 h", go: ["chat", { t: "t1" }], unread: true },
        { id: "n2", icon: "apple", title: "New food donation nearby", text: "Fresh Apples, 0.8 km away in Caferağa", time: "35 min", go: ["item", { id: "apples" }], unread: true },
        { id: "n3", icon: "leaf", title: "Your donation was delivered", text: "Your prep books reached a student in Göztepe.", time: "9 d", go: ["tracking", {}] },
        { id: "n4", icon: "shield", title: "You're verified", text: "Kadıköy Municipality Social Support approved your account.", time: "12 d", go: ["profile", {}] },
      ],
      /* ---- donor side (Ayşe) ---- */
      inc: [
        { id: "q1", item: "pots", hood: "Göztepe", km: 1.1, ctx: "Family of 4 · just moved", note: "We moved into a flat with no kitchen things yet. This would help a lot.", when: "2 h ago", got: 0, status: "new" },
        { id: "q2", item: "pots", hood: "Fenerbahçe", km: 0.6, ctx: "Student · shared flat", note: "Four of us share one small pot.", when: "4 h ago", got: 2, status: "new" },
        { id: "q3", item: "baby", hood: "Koşuyolu", km: 0.7, ctx: "New parent", note: "My daughter is 8 months old and growing fast.", when: "30 min ago", got: 1, status: "new" },
        { id: "q4", item: "baby", hood: "Acıbadem", km: 1.9, ctx: "Single parent of two", note: "", when: "1 h ago", got: 0, status: "new" },
        { id: "q5", item: "boots", hood: "Rasimpaşa", km: 0.4, ctx: "Parent · child in 2nd grade", note: "His old boots leak and winter is here.", when: "20 min ago", got: 3, status: "new" },
        { id: "q6", item: "boots", hood: "Osmanağa", km: 1.3, ctx: "Grandmother raising a grandchild", note: "", when: "Yesterday", got: 1, status: "new" },
        { id: "q0", item: "jacket", hood: "Caferağa", km: 0.8, ctx: "University student", note: "", when: dayLabel(-3), got: 2, status: "accepted" },
      ],
      list: { jacket: "scheduled" },
      edits: {},
      given: 0,
      dthreads: [
        { id: "dt1", with: "neighbor", item: "jacket", unread: 0, mirror: "t1", msgs: [
          { from: "me", text: "Hi! I saw your request for the winter jacket. It's yours.", t: "Mon 14:02" },
          { from: "me", text: "Can you pick it up from the Caferağa Social Support Point on Thursday after 18:00?", t: "Mon 14:03" },
          { from: "them", text: "Yes, Thursday works for me. Thank you so much!", t: "Mon 14:10" },
          { from: "me", text: "Great, I'll leave it there with your pickup code.", t: "Mon 14:12" },
          { type: "pickup", text: "Thursday, 18:00 · Caferağa Social Support Point", code: "AS-4821" },
        ] },
        { id: "dt2", with: "team", unread: 1, msgs: [
          { from: "them", text: "Thank you, Ayşe! Your donations reached 21 neighbors in Kadıköy this year.", t: dayLabel(-2) },
        ] },
      ],
      dnotifs: [
        { id: "dn1", icon: "users", title: "6 new requests", text: "Cookware Set, Baby Clothes Bundle and Kids' Winter Boots", time: "20 min", go: ["incoming", {}], unread: true },
        { id: "dn2", icon: "truck", title: "Pickup on Thursday", text: "Winter Jacket · Caferağa Social Support Point, 18:00", time: "1 h", go: ["dchat", { t: "dt1" }], unread: true },
        { id: "dn3", icon: "leaf", title: "Your school bag reached a student", text: "A 3rd grader in Göztepe got the bag you gave last month.", time: "6 d", go: ["dprofile", {}] },
      ],
    };
  }
  let S = LS.get(KEY) || freshState();
  function save() { LS.set(KEY, Object.assign({}, S, { myItems: S.myItems.map((i) => Object.assign({}, i, { photo: null })) })); }

  const freshUI = () => ({ q: "", cats: [], maxKm: 0, ess: false, exMode: "map", sel: "sweater", trackTab: "don", donSel: null, role: "request", pickup: 0, priv: true, draft: null, verifyStage: 1, slide: 0, agree: false });
  let ui = freshUI();
  const newDraft = () => ({ step: 1, photo: null, art: null, cat: "", title: "", desc: "", hood: S.hood === "Kadıköy" ? "Caferağa" : S.hood, cond: "Good", qty: "1 piece", pickup: 0, times: ["Weekday evenings"], err: "", ok: false, anon: false });
  const PICKUPS = ["Drop at a partner point", "I hand it over", "Flexible"];

  /* ---------- Lookups & rules ---------- */
  const withEdits = (i) => (S.edits[i.id] ? Object.assign({}, i, S.edits[i.id]) : i);
  const everyItem = () => S.myItems.concat(A.ITEMS).map(withEdits);
  const lstate = (id) => S.list[id] || "live";
  // what recipients can browse: hide removed / given items, and items already promised to someone else
  const allItems = () => everyItem().filter((i) => { const st = lstate(i.id); return st === "live" || (st === "scheduled" && S.requests.some((r) => r.item === i.id && r.status !== "cancelled")); });
  const itemById = (id) => everyItem().find((i) => i.id === id);
  /* donor side: Ayşe's listings, incoming requests, role-aware lists */
  const isDonor = () => S.role === "donor";
  const homeId = () => (isDonor() ? "dashboard" : "home");
  const donorItems = () => everyItem().filter((i) => i.donor === "ayse" && lstate(i.id) !== "removed");
  const waitingFor = (id) => S.inc.filter((q) => q.item === id && q.status === "new");
  const waitingAll = () => S.inc.filter((q) => q.status === "new" && lstate(q.item) === "live");
  const lstat = (id) => { const st = lstate(id), w = waitingFor(id).length; return st === "live" && w ? "waiting" : st; };
  const LST = { live: ["Live", "live"], waiting: ["", "wait"], scheduled: ["Pickup scheduled", "ok"], given: ["Given", "done"] };
  const lstLabel = (id) => { const s = lstat(id), w = waitingFor(id).length; return s === "waiting" ? w + " request" + (w > 1 ? "s" : "") : LST[s][0]; };
  const rankReqs = (arr) => arr.slice().sort((a, b) => a.got - b.got || a.km - b.km);
  const threadsFor = () => (isDonor() ? S.dthreads : S.threads);
  const findThread = (id) => S.threads.concat(S.dthreads).find((t) => t.id === id);
  const notifs = () => (isDonor() ? S.dnotifs : S.notifs);
  const myDons = () => S.donations.filter((d) => !d.by);
  const impact = () => { const g = who("ayse").count + S.given; return { given: g, helped: 21 + S.given, kg: Math.round(g * 2.3) }; };
  const who = (id) => A.DONORS[id] || { name: "Neighbor", count: 0, tone: "#C9C2B2" };
  /* donor id as recipients see it: "anon" when the donor chose to give anonymously */
  const dId = (it) => (it && it.anon && !it.mine ? "anon" : it ? it.donor : "");
  const myName = () => (isDonor() ? who("ayse").name : "Mert Y.");
  const ini = (n) => n.replace(/[^A-Za-zÇĞİÖŞÜçğıöşü ]/g, "").split(" ").filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const pointFor = (it) => A.POINTS[it.hood] || A.POINTS._;
  const ACTIVE = ["pending", "matched", "scheduled"];
  const RS = { pending: ["Waiting for donor", "wait"], matched: ["Accepted", "ok"], scheduled: ["Pickup scheduled", "ok"], completed: ["Received", "done"], cancelled: ["Cancelled", "off"] };
  const reqInfo = (r) => { const it = r.item ? itemById(r.item) : null; return { title: it ? it.title : r.title, cat: it ? it.cat : r.cat, art: it ? it.art : r.art, donor: it ? dId(it) : r.donor, it: it }; };

  function usage() {
    const used = { food: 0, clothing: 0, books: 0, household: 0 }; let active = 0;
    S.requests.forEach((r) => {
      if (r.status === "cancelled") return;
      const c = reqInfo(r).cat; if (c in used) used[c]++;
      if (ACTIVE.indexOf(r.status) > -1) active++;
    });
    const total = Object.keys(used).reduce((a, k) => a + used[k], 0);
    return { used: used, active: active, total: total };
  }
  function check(it) {
    if (it.mine) return { ok: false, code: "mine", msg: "This is your own donation." };
    if (!S.loggedIn || S.guest) return { ok: false, code: "guest", msg: "Create a verified account to request items." };
    const u = usage(), lim = A.LIMITS[it.cat], cl = A.CATS[it.cat].label.toLowerCase();
    if (S.requests.some((r) => r.item === it.id && r.status !== "cancelled")) return { ok: false, code: "dup", msg: "You already requested this item. Each item can be requested once per person." };
    if (u.active >= A.MAX_ACTIVE) return { ok: false, code: "active", msg: "You have " + A.MAX_ACTIVE + " active requests. Collect or cancel one to request more." };
    if (u.used[it.cat] >= lim) return { ok: false, code: "cat", msg: "You've used all " + lim + " " + cl + " requests for " + MONTH + ". They reset on " + RESET.label + "." };
    if (u.total >= A.TOTAL) return { ok: false, code: "total", msg: "You've reached " + A.TOTAL + " requests this month. They reset on " + RESET.label + "." };
    return { ok: true, left: lim - u.used[it.cat], used: u.used[it.cat], lim: lim, active: u.active };
  }
  const firstRequestable = () => { const pref = itemById("sweater"); if (check(pref).ok) return pref; return A.ITEMS.find((i) => check(i).ok) || pref; };

  /* ---------- Small view helpers ---------- */
  const hdr = (title, o) => {
    o = o || {};
    const left = o.noBack ? "<span></span>" : '<button class="ib" data-back aria-label="Back">' + ic(o.close ? "x" : "chev-l") + "</button>";
    return '<header class="hdr">' + left + '<h1 class="hdr-t">' + title + "</h1>" + (o.right || "<span></span>") + "</header>";
  };
  const art = (it, cls) => '<div class="art t-' + it.cat + (cls ? " " + cls : "") + '">' + (it.photo ? '<img src="' + it.photo + '" alt="">' : ART.item(it.art)) + "</div>";
  const heart = (id, cls) => '<button class="heart' + (S.favs.indexOf(id) > -1 ? " on" : "") + (cls ? " " + cls : "") + '" data-act="fav" data-id="' + id + '" aria-label="Save item">' + ic("heart") + "</button>";
  const catChip = (c) => '<span class="chip">' + A.CATS[c].label + "</span>";
  const essChip = (c) => (A.ESSENTIAL.indexOf(c) > -1 ? '<span class="chip ess">' + ic("zap") + "Priority need</span>" : "");
  const avatar = (id, size) => { const d = who(id); return '<span class="av' + (size ? " av-" + size : "") + (id === "neighbor" || id === "anon" ? " av-n" : "") + '" style="--tone:' + d.tone + '">' + (id === "team" ? ART.logo("#fff") : id === "neighbor" ? ic("shield") : id === "anon" ? ic("heart") : ini(d.name)) + "</span>"; };
  const card = (it) => '<article class="card" data-go="item" data-p="' + P({ id: it.id }) + '">' + art(it) + '<span class="km">' + (it.mine ? "Yours" : it.km.toFixed(1) + " km") + "</span>" + heart(it.id) + '<div class="card-b"><h3>' + esc(it.title) + "</h3><p>" + esc(it.hood) + "</p></div></article>";
  const row = (it) => '<article class="row" data-go="item" data-p="' + P({ id: it.id }) + '">' + art(it, "row-art") + '<div class="row-b"><h3>' + esc(it.title) + '</h3><p class="mut">' + ic("pin") + esc(it.hood) + " · " + (it.mine ? "Your donation" : it.km.toFixed(1) + " km") + '</p><div class="row-chips">' + catChip(it.cat) + essChip(it.cat) + "</div></div>" + heart(it.id) + "</article>";
  const bar = (v, max, cls) => '<span class="bar' + (cls ? " " + cls : "") + '"><i style="width:' + Math.min(100, Math.round((v / max) * 100)) + '%"></i></span>';
  const toggle = (on, act, label) => '<button class="tgl' + (on ? " on" : "") + '" data-act="' + act + '" role="switch" aria-checked="' + on + '" aria-label="' + label + '"><i></i></button>';

  /* ======================================================================
     SCREENS (each returns HTML; M[id] wires up live parts after render)
     ====================================================================== */
  const R = {}, M = {};

  R.welcome = () => '<div class="body welcome">' +
    '<div class="w-top"><div class="w-logo">' + ART.logo("#B67B4C") + '</div><div class="w-name">Askıda’n</div><a class="w-tag" href="https://macblack1205.github.io/askidan-showcase/" style="display:block;text-decoration:none" aria-label="Share, Support, Reduce Waste. Open the new Askıda’n showcase">Share, Support,<br>Reduce Waste.</a></div>' +
    '<div class="w-ill">' + ART.welcome() + "</div>" +
    '<div class="w-cta"><button class="btn" data-go="login">Log In</button><button class="btn ghost" data-go="signup">Sign Up</button><button class="link" data-act="guest">Explore as a Guest ' + ic("arrow-r") + "</button></div></div>";

  R.login = () => hdr("") + '<div class="body form-body">' +
    '<h2 class="big">Welcome back</h2><p class="mut lead">Log in to share and request items in your neighborhood.</p>' +
    '<label class="fld"><span>Email or phone</span><input id="lg-email" type="email" value="mert@askida.app" autocomplete="off"></label>' +
    '<label class="fld"><span>Password</span><input id="lg-pass" type="password" value="askida-demo" autocomplete="off"></label>' +
    '<button class="link small right" data-act="toast" data-msg="A reset link would be sent by SMS or email.">Forgot password?</button>' +
    '<button class="btn" data-act="login">Log In</button>' +
    '<p class="mut center small">New to Askıda’n? <button class="link inline" data-go="signup">Sign up</button></p>' +
    '<button class="link small center-b" data-act="login" data-r="donor">Log in as Ayşe, a donor, instead ' + ic("arrow-r") + "</button>" +
    '<div class="demo-note">' + ic("info") + "<span>Demo account: Mert Yılmaz, 21, verified student in Kadıköy. The donor demo is Ayşe T., a mother of two in Caferağa.</span></div></div>";

  R.signup = () => {
    const roles = [
      ["donate", "bag", "Donate & Share", "Give food, clothes, books and household items."],
      ["request", "heart", "Request Support", "Get items you need after a quick verification."],
      ["verify", "building", "Partner Organization", "Verify recipients and help with deliveries."],
    ];
    return hdr("Join Askıda’n") + '<div class="body form-body"><p class="mut lead">Choose how you want to use Askıda’n. You can change this later.</p>' +
      '<div class="roles">' + roles.map((r) => '<button class="role' + (ui.role === r[0] ? " on" : "") + '" data-act="role" data-role="' + r[0] + '"><span class="role-i">' + ic(r[1]) + '</span><span class="role-t"><b>' + r[2] + "</b><span>" + r[3] + '</span></span><span class="radio"></span></button>').join("") + "</div>" +
      '<label class="fld"><span>Full name</span><input id="su-name" value="Mert Yılmaz" autocomplete="off"></label>' +
      '<label class="fld"><span>Neighborhood</span><select id="su-hood">' + A.HOODS.map((h) => "<option" + (h === "Kadıköy" ? " selected" : "") + ">" + h + "</option>").join("") + "</select></label>" +
      agreeBox(ui.agree, "agree", 'I agree to the <button class="link inline" data-go="terms" data-p="' + P({ from: "signup" }) + '">Terms &amp; Conditions</button>, including the monthly limits and the privacy rules.') +
      '<button class="btn" data-act="signup">Continue</button></div>';
  };

  /* ---- Terms & Conditions ---- */
  const agreeBox = (on, act, html) => '<div class="agree' + (on ? " on" : "") + '"><button class="ckb" data-act="' + act + '" role="checkbox" aria-checked="' + on + '" aria-label="Agree">' + ic("check") + '</button><span data-act="' + act + '">' + html + "</span></div>";
  const setAgree = (t, on) => { const box = t.closest(".agree"); if (!box) return; box.classList.toggle("on", on); box.classList.remove("err"); $(".ckb", box).setAttribute("aria-checked", on); };
  const nudge = (msg) => { const a = $(".agree", current); if (a) { a.classList.remove("err"); void a.offsetWidth; a.classList.add("err"); const b = $(".body", current); if (b) { const k = b.offsetHeight / (b.getBoundingClientRect().height || 1), d = (a.getBoundingClientRect().bottom - b.getBoundingClientRect().bottom) * k; if (d > -12) b.scrollTop += d + 24; } } toast(msg); };
  R.terms = (p) => {
    const T = A.TERMS, from = p.from || "";
    const lims = '<div class="t-lims">' + Object.keys(A.LIMITS).map((k) => "<span>" + ic(A.CATS[k].icon) + A.CATS[k].label + "<b>" + A.LIMITS[k] + "</b></span>").join("") + '<span class="tot">Total per month<b>' + A.TOTAL + "</b></span></div>";
    const sec = (s, i) => '<div class="tsec' + (s.id === p.sec ? " open" : "") + '" id="ts-' + s.id + '"><button class="tsec-h" data-act="tSec" aria-expanded="' + (s.id === p.sec) + '"><span class="tsec-n">' + (i + 1) + "</span><b>" + esc(s.title) + "</b>" + ic("chev-d") + '</button><div class="tsec-b">' + s.text.map((t) => "<p>" + esc(t) + "</p>").join("") + (s.id === "fair" ? lims : "") + "</div></div>";
    const cta = from === "signup" ? '<div class="cta-bar"><button class="btn" data-act="agreeTerms">' + ic("check") + "I agree</button></div>"
      : from === "donate" ? '<div class="cta-bar"><button class="btn" data-back>Got it</button></div>' : "";
    return hdr("Terms & Conditions", { close: !!from }) + '<div class="body terms-body">' +
      '<p class="t-meta">' + esc(T.version) + " · Updated " + esc(T.updated) + "</p>" +
      '<div class="t-short"><b>The short version</b><ul>' + T.short.map((s) => "<li>" + ic(s[0]) + "<span>" + esc(s[1]) + "</span></li>").join("") + "</ul></div>" +
      '<div class="tsecs">' + T.sections.map(sec).join("") + "</div>" +
      '<p class="mut small center">Askıda’n · Kadıköy pilot</p></div>' + cta;
  };
  M.terms = (el, p) => { if (!p.sec) return; const s = $("#ts-" + p.sec, el), b = $(".body", el); if (s && b) b.scrollTop = Math.max(0, s.offsetTop - b.offsetTop - 12); };

  R.verify = () => {
    const st = ui.verifyStage;
    const steps = [
      ["Submit Application", "Tell us about your needs and upload one document.", "Student ID · uploaded"],
      ["Review by Partner Organization", "Kadıköy Municipality Social Support checks your application, usually within 2 days.", st === 2 ? "Reviewing now…" : ""],
      ["Verification Result", "You'll be notified when your account is approved.", st >= 3 ? "Approved" : ""],
    ];
    const cls = (i) => (i + 1 < st || st >= 3 ? "done" : i + 1 === st ? "now" : "");
    return hdr("Verification") + '<div class="body form-body">' +
      '<div class="v-badge">' + ic("shield") + "</div>" +
      '<h2 class="big center">' + (st >= 3 ? "You're verified" : "Verify your account") + '</h2><p class="mut center lead">' + (st >= 3 ? "You can now request up to " + A.TOTAL + " items a month." : "Only verified recipients can request items. This keeps help going to the people who need it.") + "</p>" +
      '<ol class="vsteps">' + steps.map((s, i) => '<li class="' + cls(i) + '"><span class="vdot">' + (cls(i) === "done" ? ic("check") : i + 1) + "</span><div><b>" + s[0] + "</b><p>" + s[1] + "</p>" + (s[2] ? '<span class="vtag">' + s[2] + "</span>" : "") + "</div></li>").join("") + "</ol>" +
      '<div class="secure">' + ic("lock") + "<span>Your documents are only seen by the partner organization. Donors never see them.</span></div>" +
      (st >= 3 ? '<button class="btn" data-act="verified">Continue to Home</button>' : '<button class="btn" data-act="approve"' + (st === 2 ? " disabled" : "") + ">" + (st === 2 ? "Reviewing…" : "Simulate approval") + "</button>") +
      "</div>";
  };

  R.home = () => {
    const u = usage(), unread = S.notifs.some((n) => n.unread);
    const near = allItems().slice().sort((a, b) => (a.mine ? -1 : b.mine ? 1 : a.km - b.km)).slice(0, 8);
    const ess = allItems().filter((i) => !i.mine && A.ESSENTIAL.indexOf(i.cat) > -1).sort((a, b) => a.km - b.km).slice(0, 3);
    const slides = [
      ["Support someone in your neighborhood today.", ART.hero(), "explore"],
      ["Food and clothing get priority matching.", ART.item("apples"), "limits"],
      ["Your requests stay private. Pick up at a partner point.", '<span class="hero-lock">' + ic("lock") + "</span>", "limits"],
    ];
    const allowance = S.loggedIn && !S.guest
      ? '<button class="allow" data-go="limits"><span class="allow-t"><b>' + (A.TOTAL - u.total) + " of " + A.TOTAL + "</b> requests left in " + MONTH + '</span><span class="allow-a">' + u.active + "/" + A.MAX_ACTIVE + " active " + ic("chev-r") + "</span>" + bar(u.total, A.TOTAL) + "</button>"
      : '<button class="allow guest" data-go="signup"><span class="allow-t"><b>Browsing as a guest.</b> Sign up to request items.</span>' + ic("chev-r") + "</button>";
    return '<div class="body has-tab top-pad">' +
      '<div class="brand-row"><span class="brand">' + ART.logo("#B67B4C") + "<b>Askıda’n</b></span>" +
      '<button class="ib bell" data-go="notifications" aria-label="Notifications">' + ic("bell") + (unread ? '<i class="dot"></i>' : "") + "</button></div>" +
      '<button class="loc" data-act="loc">' + ic("pin") + "Istanbul, " + esc(S.hood) + ic("chev-d") + "</button>" +
      '<div class="hero"><div class="hero-track" id="heroTrack">' + slides.map((s) => '<div class="slide" data-go="' + s[2] + '"' + (s[2] === "explore" ? ' data-tab="explore"' : "") + '><p>' + s[0] + '</p><div class="slide-art">' + s[1] + "</div></div>").join("") + '</div><div class="dots" id="heroDots">' + slides.map((_, i) => "<i" + (i === 0 ? ' class="on"' : "") + "></i>").join("") + "</div></div>" +
      allowance +
      '<div class="sec-h"><h2>Categories</h2></div><div class="cats">' + Object.keys(A.CATS).map((k) => '<button class="cat" data-act="cat" data-cat="' + k + '"><span>' + ic(A.CATS[k].icon) + "</span>" + A.CATS[k].label + "</button>").join("") + "</div>" +
      '<div class="sec-h"><h2>Nearby Donations</h2><button class="see" data-tab="explore">View All</button></div>' +
      '<div class="hscroll">' + near.map(card).join("") + "</div>" +
      '<div class="sec-h"><h2>Priority needs near you</h2></div><div class="rows">' + ess.map(row).join("") + "</div></div>";
  };
  M.home = (el) => {
    const track = $("#heroTrack", el), dots = $$("#heroDots i", el);
    if (!track) return;
    const set = (i) => dots.forEach((d, j) => d.classList.toggle("on", j === i));
    let i = 0;
    track.addEventListener("scroll", () => { i = Math.round(track.scrollLeft / track.clientWidth); set(i); }, { passive: true });
    const t = setInterval(() => { i = (i + 1) % dots.length; track.scrollTo({ left: i * track.clientWidth, behavior: reduced ? "auto" : "smooth" }); }, 4200);
    cleanups.push(() => clearInterval(t));
  };

  /* ---- Explore ---- */
  function filtered() {
    const q = ui.q.trim().toLowerCase();
    let list = allItems().filter((it) => {
      if (ui.cats.length && ui.cats.indexOf(it.cat) < 0) return false;
      if (ui.maxKm && it.km > ui.maxKm) return false;
      if (!q) return true;
      return (it.title + " " + it.hood + " " + A.CATS[it.cat].label + " " + it.desc).toLowerCase().indexOf(q) > -1;
    });
    list.sort((a, b) => {
      if (ui.ess) { const ea = A.ESSENTIAL.indexOf(a.cat) > -1, eb = A.ESSENTIAL.indexOf(b.cat) > -1; if (ea !== eb) return ea ? -1 : 1; }
      return a.km - b.km;
    });
    return list;
  }
  const filterCount = () => ui.cats.length + (ui.maxKm ? 1 : 0) + (ui.ess ? 1 : 0);
  function exMain() {
    const list = filtered();
    if (ui.exMode === "map") {
      if (list.length && !list.some((i) => i.id === ui.sel)) ui.sel = list[0].id;
      const sel = list.find((i) => i.id === ui.sel);
      return '<div class="map">' + ART.map(list, ui.sel) + '<span class="map-count">' + list.length + " donation" + (list.length === 1 ? "" : "s") + " nearby</span>" +
        '<button class="map-me" data-act="toast" data-msg="Centered on your location in ' + esc(S.hood) + '" aria-label="My location">' + ic("nav") + "</button>" +
        (sel ? '<div class="map-card" data-go="item" data-p="' + P({ id: sel.id }) + '">' + art(sel, "mc-art") + '<div class="mc-b"><h3>' + esc(sel.title) + '</h3><p class="mut">' + ic("pin") + esc(sel.hood) + " · " + (sel.mine ? "Yours" : sel.km.toFixed(1) + " km") + '</p><div class="row-chips">' + catChip(sel.cat) + essChip(sel.cat) + "</div></div>" + heart(sel.id) + "</div>" : '<div class="map-card empty">No donations match. Try another search or filter.</div>') + "</div>";
    }
    return '<div class="body has-tab ex-list">' + (list.length ? '<p class="mut small">' + list.length + " result" + (list.length === 1 ? "" : "s") + (ui.ess ? " · priority needs first" : " · nearest first") + '</p><div class="rows">' + list.map(row).join("") + "</div>" : '<div class="empty-st">' + ic("search") + "<b>No donations found</b><p>Try another word or clear the filters.</p><button class=\"btn soft\" data-act=\"fClear\">Clear filters</button></div>") + "</div>";
  }
  R.explore = () => '<div class="ex-head top-pad"><h1 class="title">Explore</h1>' +
    '<div class="search-row"><label class="search">' + ic("search") + '<input id="q" type="search" placeholder="Search for an item, category or location…" value="' + esc(ui.q) + '" autocomplete="off"></label>' +
    '<button class="ib filt" data-act="filters" aria-label="Filters">' + ic("sliders") + '<i class="fbadge" id="fbadge">' + (filterCount() || "") + "</i></button></div>" +
    '<div class="seg" id="exSeg"><button data-act="exMode" data-m="map" class="' + (ui.exMode === "map" ? "on" : "") + '">Map</button><button data-act="exMode" data-m="list" class="' + (ui.exMode === "list" ? "on" : "") + '">List</button></div>' +
    (ui.cats.length ? '<div class="active-f">' + ui.cats.map((c) => '<button class="chip x" data-act="fRemove" data-cat="' + c + '">' + A.CATS[c].label + ic("x") + "</button>").join("") + "</div>" : "") + "</div>" +
    '<div class="ex-main" id="exMain">' + exMain() + "</div>";
  M.explore = (el) => {
    const q = $("#q", el);
    q.addEventListener("input", () => { ui.q = q.value; $("#exMain", el).innerHTML = exMain(); });
  };
  const updateExplore = () => { if (top().id === "explore") refresh(); };

  /* ---- Item detail ---- */
  R.item = (p) => {
    const it = itemById(p.id) || A.ITEMS[0], d = who(it.donor), c = check(it), hide = it.anon && !it.mine && !(isDonor() && it.donor === "ayse");
    let cta;
    if (isDonor() && it.donor === "ayse") cta = '<button class="btn" data-go="listings">Manage in My Listings</button><p class="cta-note">' + ic("info") + "This is your listing · " + lstLabel(it.id) + "</p>";
    else if (it.mine) cta = '<button class="btn" data-act="trackMine" data-id="' + it.id + '">Track your donation</button>';
    else if (c.ok) cta = '<button class="btn" data-go="request" data-p="' + P({ id: it.id }) + '">Request Item</button><p class="cta-note">' + ic("scale") + "Uses 1 of your " + c.left + " " + A.CATS[it.cat].label.toLowerCase() + " requests left in " + MONTH + "</p>";
    else if (c.code === "guest") cta = '<button class="btn" data-go="signup">Sign up to request</button><p class="cta-note">' + ic("shield") + c.msg + "</p>";
    else if (c.code === "dup") cta = '<button class="btn" disabled>' + ic("check") + 'Already requested</button><p class="cta-note">' + c.msg + ' <button class="link inline" data-act="trackReq">See status</button></p>';
    else cta = '<button class="btn" disabled>Request limit reached</button><p class="cta-note warn">' + ic("alert") + c.msg + ' <button class="link inline" data-go="limits">See rules</button></p>';
    const facts = [["Condition", it.cond], ["Quantity", it.qty], ["Pickup", it.pickup || "Partner point or nearby"]];
    if (it.best) facts.push(["Timing", it.best]);
    return '<div class="body item-body"><div class="item-hero">' + art(it) +
      '<button class="ib float l" data-back aria-label="Back">' + ic("arrow-l") + "</button>" + heart(it.id, "float r") + "</div>" +
      '<div class="item-main"><div class="row-chips">' + catChip(it.cat) + essChip(it.cat) + "</div>" +
      '<h1 class="item-t">' + esc(it.title) + "</h1>" +
      '<p class="meta">' + ic("pin") + esc(it.hood) + ", Istanbul · " + (it.mine ? "Your donation" : it.km.toFixed(1) + " km") + " · " + esc(it.posted) + "</p>" +
      '<h3 class="h3">Description</h3><p class="desc">' + esc(it.desc) + "</p>" +
      '<div class="facts">' + facts.map((f) => "<div><span>" + f[0] + "</span><b>" + esc(f[1]) + "</b></div>").join("") + "</div>" +
      '<div class="donor">' + avatar(hide ? "anon" : it.donor, "lg") + '<div><b>' + esc(it.mine ? "You" : hide ? who("anon").name : d.name) + '</b><span>' + (it.anon ? (hide ? "Chose to give anonymously" : "Neighbors see you as Anonymous donor") : it.mine ? "Donor" : (d.label || "Donor") + " · " + d.count + " donations") + "</span></div>" + (it.mine ? "" : '<span class="vchip">' + ic("shield") + "Verified</span>") + "</div>" +
      '<p class="safe-note">' + ic("lock") + "Pickup happens at a partner point or a public place. Nobody shares an address.</p></div></div>" +
      '<div class="cta-bar">' + cta + "</div>";
  };

  /* ---- Request (fair-use check) ---- */
  R.request = (p) => {
    const it = itemById(p.id) || firstRequestable(), c = check(it), u = usage(), cl = A.CATS[it.cat].label;
    const head = hdr("Request Item") + '<div class="body">' +
      '<div class="mini">' + art(it, "mini-art") + "<div><b>" + esc(it.title) + '</b><span class="mut">' + esc(who(dId(it)).name) + " · " + esc(it.hood) + " · " + it.km.toFixed(1) + " km</span></div></div>";
    if (!c.ok) return head + '<div class="blocked">' + ic("alert") + "<b>You can't request this item</b><p>" + c.msg + '</p><button class="btn soft" data-go="limits">See the fair distribution rules</button></div></div>';
    const ok = (t, s) => '<li><span class="ck">' + ic("check") + "</span><div><b>" + t + "</b><span>" + s + "</span></div></li>";
    const pts = [[pointFor(it), "Recommended · staff keep your item until you arrive"], ["Meet the donor nearby", "Agree on a public place in the chat"]];
    return head +
      '<h3 class="h3">Fair-use check</h3><ul class="checks">' +
      ok("Verified account", "Kadıköy Municipality Social Support") +
      ok(cl + " this month", c.used + " of " + c.lim + " used · " + (c.left - 1) + " left after this") +
      ok("Active requests", u.active + " of " + A.MAX_ACTIVE + " · " + (u.active + 1) + " after this") +
      ok("First request for this item", "Each item can be requested once") +
      (A.ESSENTIAL.indexOf(it.cat) > -1 ? '<li class="prio"><span class="ck">' + ic("zap") + "</span><div><b>Priority need</b><span>" + cl + " requests are matched first</span></div></li>" : "") + "</ul>" +
      '<h3 class="h3">Pickup</h3><div class="opts">' + pts.map((o, i) => '<button class="opt' + (ui.pickup === i ? " on" : "") + '" data-act="pickup" data-i="' + i + '"><span class="radio"></span><span><b>' + esc(o[0]) + "</b><span>" + o[1] + "</span></span></button>").join("") + "</div>" +
      '<div class="tgl-row"><div><b>Keep my request private</b><span>The donor sees “Verified neighbor” instead of your name.</span></div>' + toggle(ui.priv, "priv", "Keep my request private") + "</div>" +
      '<label class="fld"><span>Message to donor (optional)</span><textarea id="reqMsg" rows="2" placeholder="e.g. I can pick it up after my classes."></textarea></label></div>' +
      '<div class="cta-bar"><button class="btn" data-act="confirmReq" data-id="' + it.id + '">Confirm Request</button></div>';
  };

  R.requested = (p) => {
    const r = S.requests.find((x) => x.id === p.rid) || S.requests.find((x) => x.item) || S.requests[0];
    const inf = reqInfo(r), accepted = r.status !== "pending";
    return '<div class="body done-body top-pad">' +
      '<div class="burst"><span class="burst-c">' + ic("check") + "</span></div>" +
      '<h1 class="big center">Request sent</h1><p class="mut center lead">We sent your request to ' + esc(inf.donor === "anon" ? "the donor" : who(inf.donor).name.replace(/\.$/, "")) + ". You'll get a notification when they accept.</p>" +
      '<div class="sum">' + (inf.it ? art(inf.it, "mini-art") : "") + "<div><b>" + esc(inf.title) + '</b><span class="mut">' + esc(r.point || "Partner point") + '</span><span class="row-chips">' + (r.private ? '<span class="chip">' + ic("eyeoff") + "Private</span>" : "") + '<span class="chip code">Code ' + esc(r.code || "AS-0000") + "</span></span></div></div>" +
      '<h3 class="h3">What happens next</h3><ol class="next"><li class="' + (accepted ? "done" : "now") + '"><b>' + (accepted ? "Donor accepted" : "Donor reviews your request") + "</b><span>" + (accepted ? "Check Messages to agree on a time." : "Usually within a few hours.") + "</span></li><li><b>Pickup is scheduled</b><span>At the partner point, with your code.</span></li><li><b>You collect the item</b><span>This frees one of your active request slots.</span></li></ol>" +
      '<div class="btn-col"><button class="btn" data-act="trackReq">Track request</button><button class="btn ghost" data-tab="home">Back to Home</button></div></div>';
  };

  /* ---- Donate (3 steps) ---- */
  R.donate = () => {
    const d = ui.draft || (ui.draft = newDraft());
    const dots = '<div class="steps">' + [1, 2, 3].map((n) => '<i class="' + (n < d.step ? "done" : n === d.step ? "now" : "") + '"></i>').join("<b></b>") + "</div>";
    let b = "";
    if (d.step === 1) {
      b = '<input id="photoIn" type="file" accept="image/*" hidden>' +
        (d.photo || d.art
          ? '<div class="photo-prev t-' + (d.cat || "household") + '">' + (d.photo ? '<img src="' + d.photo + '" alt="Your photo">' : ART.item(d.art)) + '<button class="chip change" data-act="pickPhoto">' + ic("camera") + "Change</button></div>"
          : '<button class="photo-add" data-act="pickPhoto">' + ic("camera") + "<b>Add a Photo</b><span>Clear photos get matched faster</span></button>") +
        (d.photo || d.art ? "" : '<button class="link small center-b" data-act="samplePhoto">or use a sample photo</button>') +
        '<label class="fld"><span>Category</span><div class="cat-pick">' + Object.keys(A.CATS).map((k) => '<button class="cp' + (d.cat === k ? " on" : "") + '" data-act="dCat" data-cat="' + k + '">' + ic(A.CATS[k].icon) + A.CATS[k].label + "</button>").join("") + "</div></label>" +
        '<label class="fld"><span>Item Title</span><input id="d-title" data-bind="title" placeholder="e.g. Winter Jacket" value="' + esc(d.title) + '" autocomplete="off"></label>' +
        '<label class="fld"><span>Description</span><textarea id="d-desc" data-bind="desc" rows="3" placeholder="Condition, size, quantity, etc.">' + esc(d.desc) + "</textarea></label>" +
        '<label class="fld"><span>Location</span><span class="sel-wrap">' + ic("pin") + '<select id="d-hood" data-bind="hood">' + A.HOODS.slice(1).map((h) => "<option" + (h === d.hood ? " selected" : "") + ">" + h + "</option>").join("") + "</select>" + ic("chev-d") + "</span></label>" +
        (d.err ? '<p class="err">' + ic("alert") + d.err + "</p>" : "") +
        '<button class="btn" data-act="dNext">Next</button>';
    } else if (d.step === 2) {
      const chips = (key, arr, multi) => '<div class="chips-pick">' + arr.map((v) => '<button class="cp' + ((multi ? d[key].indexOf(v) > -1 : d[key] === v) ? " on" : "") + '" data-act="dPick" data-k="' + key + '" data-v="' + esc(v) + '"' + (multi ? ' data-multi="1"' : "") + ">" + esc(v) + "</button>").join("") + "</div>";
      b = '<div class="fld"><span>Condition</span>' + chips("cond", ["New", "Like new", "Good", "Fair"]) + "</div>" +
        '<label class="fld"><span>Quantity</span><input id="d-qty" data-bind="qty" value="' + esc(d.qty) + '" autocomplete="off"></label>' +
        '<div class="fld"><span>Pickup</span><div class="opts">' + PICKUPS.map((o, i) => '<button class="opt' + (d.pickup === i ? " on" : "") + '" data-act="dPickup" data-i="' + i + '"><span class="radio"></span><span><b>' + o + "</b><span>" + ["Staff hand it to the recipient. Most private.", "You meet the recipient in a public place.", "Decide together in the chat."][i] + "</span></span></button>").join("") + "</div></div>" +
        '<div class="fld"><span>Available</span>' + chips("times", ["Weekday evenings", "Weekend mornings", "Weekend afternoons", "Anytime"], true) + "</div>" +
        '<div class="btn-row"><button class="btn ghost" data-act="dPrev">Back</button><button class="btn" data-act="dNext">Next</button></div>';
    } else {
      const pv = { id: "preview", title: d.title, cat: d.cat, art: d.art || A.CAT_ART[d.cat], photo: d.photo, hood: d.hood, km: 0 };
      b = '<p class="mut small">This is how neighbors will see your donation.</p><div class="preview">' + art(pv, "pv-art") + '<div class="pv-b"><div class="row-chips">' + catChip(d.cat) + essChip(d.cat) + "</div><h3>" + esc(d.title) + '</h3><p class="mut">' + ic("pin") + esc(d.hood) + ", Istanbul</p><p class=\"desc\">" + esc(d.desc || "No description added.") + '</p><p class="pv-by">' + ic("user") + "Shown as <b>" + esc(d.anon ? "Anonymous donor" : myName()) + "</b></p></div></div>" +
        '<div class="facts">' + [["Condition", d.cond], ["Quantity", d.qty], ["Pickup", PICKUPS[d.pickup]], ["Available", d.times.join(", ") || "Flexible"]].map((f) => "<div><span>" + f[0] + "</span><b>" + esc(f[1]) + "</b></div>").join("") + "</div>" +
        (A.ESSENTIAL.indexOf(d.cat) > -1 ? '<p class="info-note">' + ic("zap") + A.CATS[d.cat].label + " is a priority need, so it will be matched first.</p>" : "") +
        '<div class="tgl-row"><div><b>Give anonymously</b><span>Neighbors see “Anonymous donor” instead of your name. The partner organization still knows it’s you.</span></div>' + toggle(!!d.anon, "dAnon", "Give anonymously") + "</div>" +
        agreeBox(!!d.ok, "dOk", 'I confirm this item is clean, safe and free. Food is sealed or fresh and within its date. <button class="link inline" data-go="terms" data-p="' + P({ from: "donate", sec: "donate" }) + '">Donation rules</button>') +
        '<div class="btn-row"><button class="btn ghost" data-act="dPrev">Back</button><button class="btn" data-act="publish">Publish Donation</button></div>';
    }
    return hdr("Make a Donation", { close: true }) + dots + '<div class="body form-body donate-body">' + b + "</div>";
  };
  M.donate = (el) => {
    $$("[data-bind]", el).forEach((f) => f.addEventListener("input", () => { ui.draft[f.dataset.bind] = f.value; }));
    const inp = $("#photoIn", el);
    if (inp) inp.addEventListener("change", () => {
      const f = inp.files && inp.files[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        const img = new Image();
        img.onload = () => {
          const s = Math.min(1, 720 / Math.max(img.width, img.height)), c = document.createElement("canvas");
          c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          ui.draft.photo = c.toDataURL("image/jpeg", 0.85); refresh();
        };
        img.src = rd.result;
      };
      rd.readAsDataURL(f);
    });
  };

  R.donated = (p) => {
    const don = S.donations.find((x) => x.id === p.did) || S.donations[0];
    const matched = don.step >= 2;
    if (don.by === "donor") {
      const w = waitingFor(don.item).length;
      return '<div class="body done-body top-pad">' +
        '<div class="radar' + (matched ? " found" : "") + '"><i></i><i></i><i></i><span class="radar-c">' + (matched ? ic("users") : ic("bag")) + "</span></div>" +
        '<h1 class="big center">' + (matched ? (w ? "Someone needs it" : "Matched!") : "Donation published") + "</h1>" +
        '<p class="mut center lead">' + (matched ? (w ? w + " verified neighbor" + (w > 1 ? "s" : "") + " nearby asked for your " + esc(don.title.toLowerCase()) + ". You choose who gets it." : "Your " + esc(don.title.toLowerCase()) + " found a verified neighbor nearby.") : "Waiting for a verified neighbor nearby to ask for it…") + "</p>" +
        '<div class="sum">' + art({ cat: don.cat, art: don.art, photo: (itemById(don.item) || {}).photo }, "mini-art") + "<div><b>" + esc(don.title) + '</b><span class="mut">' + (matched ? "Live · " + w + " request" + (w === 1 ? "" : "s") : "Live since " + (don.times[0] || stamp())) + "</span></div></div>" +
        '<div class="btn-col"><button class="btn" data-tab="explore"' + (matched ? "" : " disabled") + ">Review requests</button><button class=\"btn ghost\" data-go=\"listings\">My listings</button></div></div>";
    }
    return '<div class="body done-body top-pad">' +
      '<div class="radar' + (matched ? " found" : "") + '"><i></i><i></i><i></i><span class="radar-c">' + (matched ? ic("check") : ic("bag")) + "</span></div>" +
      '<h1 class="big center">' + (matched ? "Matched!" : "Donation published") + "</h1>" +
      '<p class="mut center lead">' + (matched ? "A verified neighbor in " + esc(don.to || "Caferağa") + " (0.9 km away) needs your " + esc(don.title.toLowerCase()) + "." : "Looking for a verified neighbor nearby who needs it…") + "</p>" +
      '<div class="sum">' + art({ cat: don.cat, art: don.art, photo: (itemById(don.item) || {}).photo }, "mini-art") + "<div><b>" + esc(don.title) + '</b><span class="mut">' + (matched ? "Matched · " + (don.times[1] || stamp()) : "Live since " + (don.times[0] || stamp())) + "</span></div></div>" +
      '<div class="btn-col"><button class="btn" data-act="trackDon" data-id="' + don.id + '">Track donation</button><button class="btn ghost" data-tab="home">Back to Home</button></div></div>';
  };

  /* ---- Tracking ---- */
  const DSTEPS = [
    ["Donation Created", "Your item is live for neighbors nearby."],
    ["Matched", "Your item has been matched with a nearby recipient."],
    ["Delivery Scheduled", "The delivery time has been set."],
    ["Completed", "Your donation has been delivered."],
  ];
  R.tracking = () => {
    const tab = ui.trackTab;
    let inner = "";
    if (tab === "don") {
      const dons = myDons();
      if (!dons.length) inner = '<div class="empty-st">' + ic("bag") + '<b>No donations yet</b><p>Share something you no longer need.</p><button class="btn" data-act="donateTab">Make a donation</button></div>';
      else {
        const don = dons.find((x) => x.id === ui.donSel) || dons[0];
        inner = (dons.length > 1 ? '<div class="don-pick">' + dons.map((x) => '<button class="cp' + (x.id === don.id ? " on" : "") + '" data-act="donSel" data-id="' + x.id + '">' + esc(x.title) + "</button>").join("") + "</div>" : "") +
          '<div class="mini">' + art({ cat: don.cat, art: don.art, photo: (itemById(don.item) || {}).photo }, "mini-art") + "<div><b>" + esc(don.title) + '</b><span class="mut">' + A.CATS[don.cat].label + (don.to && don.step >= 2 ? " · to a verified neighbor in " + esc(don.to) : "") + "</span></div></div>" +
          '<ol class="tl">' + DSTEPS.map((s, i) => {
            const n = i + 1, st = n < don.step ? "done" : n === don.step ? (n === 4 ? "done last" : "now") : "";
            return '<li class="' + st + '"><span class="tl-d">' + (n <= don.step ? ic("check") : "") + "</span><div><b>" + s[0] + "</b>" + (n <= don.step ? "<p>" + s[1] + '</p><span class="tl-t">' + esc(don.times[i] || "") + "</span>" : '<p class="mut">Waiting</p>') + "</div></li>";
          }).join("") + "</ol>" +
          (don.step >= 4
            ? '<div class="impact">' + ic("leaf") + "<div><b>Your Impact</b><p>You have supported someone's need and helped reduce waste. Thank you! " + ic("heart", "tiny") + "</p></div></div>"
            : '<button class="link small center-b" data-act="advance" data-id="' + don.id + '">' + ic("arrow-r") + "Next status (demo)</button>");
      }
    } else {
      const u = usage();
      inner = '<button class="allow" data-go="limits"><span class="allow-t"><b>' + u.total + " of " + A.TOTAL + "</b> used in " + MONTH + '</span><span class="allow-a">' + u.active + "/" + A.MAX_ACTIVE + " active " + ic("chev-r") + "</span>" + bar(u.total, A.TOTAL) + "</button>" +
        '<div class="reqs">' + S.requests.map((r) => {
          const inf = reqInfo(r), s = RS[r.status], act = ACTIVE.indexOf(r.status) > -1;
          const th = S.threads.find((t) => (r.item && t.item === r.item) || t.id === "t" + r.id);
          return '<div class="req ' + s[1] + '"><div class="req-top">' + art({ cat: inf.cat, art: inf.art }, "req-art") + "<div><b>" + esc(inf.title) + '</b><span class="mut">' + esc(who(inf.donor).name) + " · " + esc(r.when || "Today") + '</span></div><span class="st st-' + s[1] + '">' + s[0] + "</span></div>" +
            (act ? '<div class="req-act">' + (th ? '<button class="cp" data-go="chat" data-p="' + P({ t: th.id }) + '">' + ic("msg") + "Message</button>" : "") + '<button class="cp" data-act="cancelReq" data-id="' + r.id + '">' + ic("x") + "Cancel request</button></div>" : "") + "</div>";
        }).join("") + "</div>";
    }
    return hdr("Donation Tracking") + '<div class="seg in-hdr"><button data-act="tTab" data-t="don" class="' + (tab === "don" ? "on" : "") + '">My Donations</button><button data-act="tTab" data-t="req" class="' + (tab === "req" ? "on" : "") + '">My Requests</button></div><div class="body">' + inner + "</div>";
  };

  /* ---- Messages & chat ---- */
  const guestWall = (t) => '<div class="empty-st">' + ic("lock") + "<b>" + t + '</b><p>Create an account to message donors and track requests.</p><button class="btn" data-go="signup">Sign up</button></div>';
  R.messages = () => {
    const chatId = isDonor() ? "dchat" : "chat";
    const body = S.guest && !isDonor() ? guestWall("Messages are for members") : '<div class="priv-note">' + ic("lock") + "<span>Phone numbers and addresses are never shared in Askıda’n chats.</span></div>" +
      '<div class="threads">' + threadsFor().map((t) => {
        const d = who(t.with), last = t.msgs.filter((m) => !m.type).slice(-1)[0] || {}, it = t.item ? itemById(t.item) : null;
        return '<button class="thread" data-go="' + chatId + '" data-p="' + P({ t: t.id }) + '">' + avatar(t.with, "lg") + '<div class="th-b"><div class="th-top"><b>' + esc(d.name) + '</b><span class="mut small">' + esc(last.t || "") + '</span></div><span class="th-item">' + esc(it ? it.title : t.title || "Askıda’n") + '</span><span class="th-last">' + (last.from === "me" ? "You: " : "") + esc(last.text || "") + "</span></div>" + (t.unread ? '<i class="ub">' + t.unread + "</i>" : "") + "</button>";
      }).join("") + "</div>";
    return '<div class="body has-tab top-pad"><h1 class="title">Messages</h1>' + body + "</div>";
  };
  const msgHTML = (m, t) => {
    if (m.type === "pickup") return '<div class="pick-card">' + ic("cal") + "<div><b>Pickup scheduled</b><span>" + esc(m.text) + '</span><span class="code">Code ' + esc(m.code) + "</span></div></div>";
    if (m.type === "typing") return '<div class="bub them typing"><i></i><i></i><i></i></div>';
    return '<div class="bub ' + m.from + '">' + esc(m.text) + '<span class="bt">' + esc(m.t || "") + "</span></div>";
  };
  R.chat = (p) => {
    const t = findThread(p.t) || threadsFor()[0], d = who(t.with), it = t.item ? itemById(t.item) : null, nb = t.with === "neighbor";
    t.unread = 0; save(); syncBadges();
    const quick = t.with === "team" ? (isDonor() ? ["How does matching work?", "Thanks!"] : ["How do limits work?", "Thanks!"]) : nb ? ["It's at the partner point now", "Does 18:00 work for you?", "Glad it helps!"] : ["I can pick it up tomorrow", "Can we use the partner point?", "Thank you so much!"];
    return '<header class="hdr chat-h"><button class="ib" data-back aria-label="Back">' + ic("chev-l") + "</button>" +
      '<div class="ch-who">' + avatar(t.with) + "<div><b>" + esc(d.name) + "</b><span>" + (t.with === "team" ? "Askıda’n support" : nb ? "Recipient · verified by a partner" : "Donor · replies in about 1 h") + "</span></div></div><span></span></header>" +
      (it ? '<button class="ch-item" data-go="item" data-p="' + P({ id: it.id }) + '">' + art(it, "chi-art") + "<span><b>" + esc(it.title) + "</b><span>" + esc(it.hood) + " · " + (nb ? "Your listing" : it.km.toFixed(1) + " km") + "</span></span>" + ic("chev-r") + "</button>" : "") +
      '<div class="body chat-body" id="msgs"><p class="priv-note small">' + ic("eyeoff") + (t.with === "team" ? "Messages with the Askıda’n team are private." : nb ? "You see a verified neighbor. Their name and address stay private." : esc(t.with === "anon" ? "The donor" : d.name) + " sees you as “Verified neighbor”.") + "</p>" + t.msgs.map((m) => msgHTML(m, t)).join("") + "</div>" +
      '<div class="quick">' + quick.map((q) => '<button class="cp" data-act="quick" data-q="' + esc(q) + '">' + esc(q) + "</button>").join("") + "</div>" +
      '<form class="composer-in" id="chatForm"><input id="chatIn" placeholder="Write a message…" autocomplete="off"><button class="send" aria-label="Send">' + ic("send") + "</button></form>";
  };
  M.chat = (el, p) => {
    const box = $("#msgs", el); box.scrollTop = box.scrollHeight;
    $("#chatForm", el).addEventListener("submit", (e) => { e.preventDefault(); const i = $("#chatIn", el); sendMsg(p.t, i.value); i.value = ""; });
  };
  R.dchat = R.chat; M.dchat = M.chat;
  // a message also lands in the mirrored thread on the other phone (Mert <-> Ayşe)
  function pushMsg(t, m) {
    t.msgs.push(m);
    const o = t.mirror && findThread(t.mirror);
    if (o && m.from) { o.msgs.push(Object.assign({}, m, { from: m.from === "me" ? "them" : "me" })); if (m.from === "me") o.unread = (o.unread || 0) + 1; }
  }
  function replyLater(t, reply, delay) {
    setTimeout(() => {
      pushMsg(t, { from: "them", text: reply, t: clock() }); save();
      const b = $("#msgs");
      if (b && (top().id === "chat" || top().id === "dchat") && top().p.t === t.id) { const ty = $(".typing", b); if (ty) ty.remove(); b.insertAdjacentHTML("beforeend", msgHTML(t.msgs[t.msgs.length - 1])); b.scrollTop = b.scrollHeight; }
      else { t.unread = (t.unread || 0) + 1; save(); syncBadges(); }
    }, delay || 1400);
  }
  function sendMsg(tid, text) {
    text = (text || "").trim(); if (!text) return;
    const t = findThread(tid) || threadsFor()[0];
    pushMsg(t, { from: "me", text: text, t: clock() }); save();
    const box = $("#msgs");
    if (box) { box.insertAdjacentHTML("beforeend", msgHTML(t.msgs[t.msgs.length - 1])); box.insertAdjacentHTML("beforeend", msgHTML({ type: "typing" })); box.scrollTop = box.scrollHeight; }
    const low = text.toLowerCase();
    let reply = "Sounds good. See you at the pickup point!";
    if (t.with === "neighbor") reply = low.indexOf("thank") > -1 || low.indexOf("glad") > -1 ? "Thank you again, it really helps us." : low.indexOf("partner") > -1 ? "Great, I'll pick it up there with my code." : low.indexOf("18") > -1 || low.indexOf("time") > -1 ? "Yes, 18:00 works for me." : "Thank you! See you then.";
    else if (t.with === "team" && isDonor()) reply = "We match each item to the verified neighbor who received the least this month, then the closest one. You always make the final choice.";
    else if (t.with === "team") reply = low.indexOf("limit") > -1 ? "Each month you can request up to " + A.TOTAL + " items: food " + A.LIMITS.food + ", clothing " + A.LIMITS.clothing + ", books " + A.LIMITS.books + ", household " + A.LIMITS.household + ". You can have " + A.MAX_ACTIVE + " active requests at a time." : "You're welcome! Write to us anytime.";
    else if (low.indexOf("thank") > -1) reply = "You're welcome! I'm glad it's going to someone who needs it.";
    else if (low.indexOf("tomorrow") > -1 || low.indexOf("when") > -1) reply = "Tomorrow after 18:00 works for me.";
    else if (low.indexOf("partner") > -1) reply = "Yes, I'll leave it at the partner point with your code.";
    replyLater(t, reply);
  }

  /* ---- Profile, limits, notifications ---- */
  R.profile = () => {
    if (S.guest) return '<div class="body has-tab top-pad"><h1 class="title">Profile</h1>' + guestWall("You're browsing as a guest") + "</div>";
    const u = usage(), given = S.donations.filter((d) => d.step >= 4).length, got = S.requests.filter((r) => r.status === "completed").length;
    return '<div class="body has-tab top-pad"><h1 class="title">Profile</h1>' +
      '<div class="me"><span class="av av-xl" style="--tone:#A8B69A">MY</span><div><b>Mert Yılmaz</b><span class="mut">' + ic("pin") + esc(S.hood) + ', Istanbul</span><span class="vchip">' + ic("shield") + "Verified by Kadıköy Municipality</span></div></div>" +
      '<div class="stats"><div><b>' + myDons().length + "</b><span>Donated</span></div><div><b>" + got + "</b><span>Received</span></div><div><b>" + u.active + "</b><span>Active requests</span></div></div>" +
      '<button class="allow-card" data-go="limits"><div class="ac-top"><span><b>Monthly requests</b><span class="mut small">' + MONTH + " · resets " + RESET.label + '</span></span><span class="ac-n">' + (A.TOTAL - u.total) + '<small> left</small></span></div>' + bar(u.total, A.TOTAL, "lg") +
      '<div class="ac-grid">' + Object.keys(A.LIMITS).map((k) => '<div><span class="ac-l">' + ic(A.CATS[k].icon) + A.CATS[k].label + '</span><span class="ac-v">' + u.used[k] + "/" + A.LIMITS[k] + "</span>" + bar(u.used[k], A.LIMITS[k], u.used[k] >= A.LIMITS[k] ? "full" : "") + "</div>").join("") + "</div>" +
      '<div class="ac-foot"><span>' + ic("clock") + u.active + " of " + A.MAX_ACTIVE + " active requests</span><span>See rules " + ic("chev-r") + "</span></div></button>" +
      '<div class="menu">' +
      '<button data-act="trackReq">' + ic("list") + "<span>My requests</span>" + ic("chev-r") + "</button>" +
      '<button data-act="trackDon">' + ic("bag") + "<span>My donations</span>" + ic("chev-r") + "</button>" +
      '<button data-act="toast" data-msg="You have ' + S.favs.length + ' saved items.">' + ic("heart") + "<span>Saved items</span><em>" + S.favs.length + "</em>" + ic("chev-r") + "</button>" +
      '<button data-go="verify">' + ic("shield") + "<span>Verification</span><em>Approved</em>" + ic("chev-r") + "</button>" +
      '<button data-go="notifications">' + ic("bell") + "<span>Notifications</span>" + ic("chev-r") + "</button>" +
      '<div class="menu-tgl">' + ic("eyeoff") + "<span>Private requests by default</span>" + toggle(S.privateDefault, "privDefault", "Private requests by default") + "</div>" +
      '<button data-go="terms">' + ic("note") + "<span>Terms &amp; Conditions</span>" + ic("chev-r") + "</button>" +
      '<button data-act="setRole" data-r="donor">' + ic("refresh") + "<span>Switch to donor view (demo)</span>" + ic("chev-r") + "</button>" +
      '<button class="danger" data-act="logout">' + ic("logout") + "<span>Log out</span></button></div></div>";
  };

  R.limits = () => {
    const u = usage();
    const rules = [
      ["calendar", "cal", "Up to " + A.TOTAL + " items a month", "Each category has its own monthly limit (table below)."],
      ["active", "clock", A.MAX_ACTIVE + " active requests at a time", "Collect or cancel one to free a slot."],
      ["once", "check", "One request per item", "You can't request the same item twice."],
      ["prio", "zap", "Priority for essential needs", "Food and clothing requests are matched first."],
      ["track", "user", "Track it in your profile", "Your remaining requests are always visible."],
    ];
    return hdr("Fair Distribution") + '<div class="body">' +
      '<div class="fd-hero">' + ic("scale") + "<div><b>Everyone gets a fair chance</b><p>Monthly limits stop a few people from taking most items, so help reaches more neighbors.</p></div></div>" +
      '<div class="fd-total"><div><span class="mut small">' + MONTH + '</span><b>' + u.total + " of " + A.TOTAL + ' used</b></div><span class="fd-reset">Resets ' + RESET.label + "<br><span class=\"mut\">in " + RESET.days + " day" + (RESET.days === 1 ? "" : "s") + "</span></span></div>" + bar(u.total, A.TOTAL, "lg") +
      '<table class="lim-t"><thead><tr><th>Category</th><th>Monthly limit</th><th>Used</th></tr></thead><tbody>' +
      Object.keys(A.LIMITS).map((k) => "<tr><td>" + ic(A.CATS[k].icon) + A.CATS[k].label + (A.ESSENTIAL.indexOf(k) > -1 ? '<span class="chip ess sm">' + ic("zap") + "Priority</span>" : "") + "</td><td>" + A.LIMITS[k] + " items</td><td>" + u.used[k] + bar(u.used[k], A.LIMITS[k], u.used[k] >= A.LIMITS[k] ? "full" : "") + "</td></tr>").join("") +
      '</tbody><tfoot><tr><td>Total</td><td>' + A.TOTAL + " items</td><td>" + u.total + "</td></tr></tfoot></table>" +
      '<div class="fd-active"><span>' + ic("clock") + "Active requests</span><span class=\"slots\">" + [0, 1, 2].slice(0, A.MAX_ACTIVE).map((i) => "<i" + (i < u.active ? ' class="on"' : "") + "></i>").join("") + "</span><b>" + u.active + "/" + A.MAX_ACTIVE + "</b></div>" +
      '<h3 class="h3">The rules</h3><ul class="rules">' + rules.map((r) => "<li>" + ic(r[1]) + "<div><b>" + r[2] + "</b><span>" + r[3] + "</span></div></li>").join("") + "</ul></div>";
  };

  R.notifications = () => hdr("Notifications", { right: '<button class="link small" data-act="readAll">Mark all read</button>' }) +
    '<div class="body"><div class="notifs">' + notifs().map((n) => '<button class="notif' + (n.unread ? " unread" : "") + '" data-act="openNotif" data-id="' + n.id + '"><span class="n-i">' + ic(n.icon) + "</span><span class=\"n-b\"><b>" + esc(n.title) + "</b><span>" + esc(n.text) + '</span></span><span class="n-t">' + esc(n.time) + "</span></button>").join("") + "</div></div>";


  /* ======================================================================
     DONOR SIDE (Ayşe): dashboard, incoming requests, pickup, listings, profile
     ====================================================================== */
  const lcard = (it) => '<article class="card lcard" data-go="item" data-p="' + P({ id: it.id }) + '">' + art(it) + '<span class="km lp lp-' + LST[lstat(it.id)][1] + '">' + lstLabel(it.id) + '</span><div class="card-b"><h3>' + esc(it.title) + "</h3><p>" + esc(it.hood) + (it.anon ? " · Anonymous" : "") + "</p></div></article>";
  R.dashboard = () => {
    const h = new Date().getHours(), greet = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
    const w = waitingAll(), items = donorItems(), im = impact(), nItems = new Set(w.map((q) => q.item)).size;
    const unread = S.dnotifs.some((x) => x.unread);
    return '<div class="body has-tab top-pad">' +
      '<div class="brand-row"><span class="brand">' + ART.logo("#B67B4C") + "<b>Askıda’n</b></span>" +
      '<button class="ib bell" data-go="notifications" aria-label="Notifications">' + ic("bell") + (unread ? '<i class="dot"></i>' : "") + "</button></div>" +
      '<div class="hello"><span class="av av-lg" style="--tone:#A8B69A">AT</span><div><span class="mut small">' + greet + ',</span><b>Ayşe</b></div><span class="vchip">' + ic("shield") + "Verified donor</span></div>" +
      (w.length
        ? '<button class="req-card" data-tab="explore"><span class="rc-i">' + ic("users") + '</span><span class="rc-b"><b>' + w.length + " request" + (w.length > 1 ? "s" : "") + " waiting</b><span>For " + nItems + " of your items · you choose who gets them</span></span>" + ic("chev-r") + "</button>"
        : '<div class="req-card calm"><span class="rc-i">' + ic("check") + '</span><span class="rc-b"><b>All caught up</b><span>No requests waiting right now.</span></span></div>') +
      '<div class="sec-h"><h2>Your impact</h2><button class="see" data-tab="profile">Details</button></div>' +
      '<div class="stats"><div><b>' + im.given + "</b><span>Items given</span></div><div><b>" + im.helped + "</b><span>Neighbors helped</span></div><div><b>" + im.kg + "</b><span>kg saved</span></div></div>" +
      '<div class="impact">' + ic("leaf") + "<div><b>Last week</b><p>Your school bag reached a 3rd grader in Göztepe. Her teacher sent a thank-you note.</p></div></div>" +
      '<div class="sec-h"><h2>Your listings</h2><button class="see" data-go="listings">Manage</button></div>' +
      '<div class="hscroll">' + items.map(lcard).join("") + "</div>" +
      '<button class="btn" data-act="donateTab">' + ic("plus") + "Donate an item</button></div>";
  };

  R.incoming = () => {
    const groups = donorItems().filter((it) => lstate(it.id) === "live" && waitingFor(it.id).length);
    const done = S.inc.filter((q) => q.status === "accepted" && lstate(q.item) === "scheduled");
    const reqHTML = (q, best) => '<div class="inq-r' + (best ? " is-best" : "") + '"><div class="inq-top">' + avatar("neighbor") + '<div><b>Verified neighbor</b><span class="mut">' + esc(q.hood) + " · " + q.km.toFixed(1) + " km · " + esc(q.when) + "</span></div>" + (best ? '<span class="best">' + ic("star") + "Best match</span>" : "") + "</div>" +
      '<div class="row-chips"><span class="chip">' + esc(q.ctx) + '</span><span class="chip">' + (q.got ? "Received " + q.got + " this month" : "Nothing received this month") + "</span></div>" +
      (q.note ? '<p class="inq-note">“' + esc(q.note) + "”</p>" : "") +
      '<div class="inq-act"><button class="btn ghost sm" data-act="decline" data-id="' + q.id + '">Decline</button><button class="btn sm" data-go="accept" data-p="' + P({ q: q.id }) + '">' + ic("check") + "Accept</button></div></div>";
    const body = groups.length
      ? groups.map((it) => { const rs = rankReqs(waitingFor(it.id)); return '<section class="inq"><div class="inq-h">' + art(it, "req-art") + "<div><b>" + esc(it.title) + '</b><span class="mut">' + rs.length + " request" + (rs.length > 1 ? "s" : "") + " · " + A.CATS[it.cat].label + "</span></div>" + essChip(it.cat) + "</div>" + rs.map((q, i) => reqHTML(q, i === 0 && rs.length > 1)).join("") + "</section>"; }).join("")
      : '<div class="empty-st">' + ic("check") + '<b>No requests waiting</b><p>When a neighbor asks for one of your items, it shows up here.</p><button class="btn" data-act="donateTab">Donate an item</button></div>';
    return '<div class="body has-tab top-pad"><h1 class="title">Requests</h1>' +
      '<div class="priv-note">' + ic("scale") + "<span><b>Best match</b> is the neighbor who received the least this month, then the closest. Names stay private.</span></div>" +
      body +
      (done.length ? '<div class="sec-h"><h2>Pickups scheduled</h2></div><div class="reqs">' + done.map((q) => { const it = itemById(q.item), th = S.dthreads.find((t) => t.item === q.item); return '<div class="req"><div class="req-top">' + art(it, "req-art") + "<div><b>" + esc(it.title) + '</b><span class="mut">To a verified neighbor in ' + esc(q.hood) + '</span></div><span class="st st-ok">Accepted</span></div><div class="req-act">' + (th ? '<button class="cp" data-go="dchat" data-p="' + P({ t: th.id }) + '">' + ic("msg") + "Message</button>" : "") + '<button class="cp" data-act="giveItem" data-id="' + it.id + '">' + ic("check") + "Mark as given</button></div></div>"; }).join("") + "</div>" : "") +
      "</div>";
  };

  const ATIMES = () => ["Today, 19:00", "Tomorrow, 18:00", "Saturday, 11:00"];
  R.accept = (p) => {
    const q = S.inc.find((x) => x.id === p.q) || S.inc[0], it = itemById(q.item), others = waitingFor(q.item).filter((x) => x.id !== q.id).length;
    const where = [[pointFor(it), "Partner point · staff hand it over. Most private."], ["Meet in a public place", "Agree on the exact spot in the chat."]];
    return hdr("Arrange Pickup") + '<div class="body">' +
      '<div class="mini">' + art(it, "mini-art") + "<div><b>" + esc(it.title) + '</b><span class="mut">For a verified neighbor in ' + esc(q.hood) + " · " + q.km.toFixed(1) + " km</span></div></div>" +
      '<h3 class="h3">Where</h3><div class="opts">' + where.map((o, i) => '<button class="opt' + ((ui.apt || 0) === i ? " on" : "") + '" data-act="aPick" data-k="apt" data-i="' + i + '"><span class="radio"></span><span><b>' + esc(o[0]) + "</b><span>" + o[1] + "</span></span></button>").join("") + "</div>" +
      '<h3 class="h3">When</h3><div class="chips-pick">' + ATIMES().map((t, i) => '<button class="cp' + ((ui.atime || 0) === i ? " on" : "") + '" data-act="aPick" data-k="atime" data-i="' + i + '">' + t + "</button>").join("") + "</div>" +
      '<p class="info-note">' + ic("lock") + "The neighbor gets a pickup code. You never see their address and they never see yours.</p>" +
      (others ? '<p class="info-note">' + ic("info") + "The other " + others + " request" + (others > 1 ? "s" : "") + " for this item will be closed kindly. They keep their place for other items.</p>" : "") +
      '</div><div class="cta-bar"><button class="btn" data-act="confirmAccept" data-id="' + q.id + '">Confirm pickup</button></div>';
  };

  R.listings = () => {
    const items = donorItems();
    return hdr("My Listings", { right: '<button class="ib" data-act="donateTab" aria-label="Donate an item">' + ic("plus") + "</button>" }) + '<div class="body"><div class="reqs">' +
      items.map((it) => {
        const st = lstat(it.id), th = S.dthreads.find((t) => t.item === it.id);
        let acts = "";
        if (st === "live" || st === "waiting") acts = (st === "waiting" ? '<button class="cp on" data-tab="explore">' + ic("users") + "See requests</button>" : "") + '<button class="cp" data-act="editItem" data-id="' + it.id + '">' + ic("edit") + 'Edit</button><button class="cp" data-act="removeItem" data-id="' + it.id + '">' + ic("x") + "Remove</button>";
        else if (st === "scheduled") acts = (th ? '<button class="cp" data-go="dchat" data-p="' + P({ t: th.id }) + '">' + ic("msg") + "Message</button>" : "") + '<button class="cp on" data-act="giveItem" data-id="' + it.id + '">' + ic("check") + "Mark as given</button>";
        return '<div class="req' + (st === "given" ? " given" : "") + '"><div class="req-top" data-go="item" data-p="' + P({ id: it.id }) + '">' + art(it, "req-art") + "<div><b>" + esc(it.title) + '</b><span class="mut">' + esc(it.hood) + " · " + esc(it.qty) + (it.anon ? " · Anonymous" : "") + '</span></div><span class="st st-' + LST[st][1] + '">' + lstLabel(it.id) + "</span></div>" +
          (acts ? '<div class="req-act">' + acts + "</div>" : '<p class="mut small given-note">' + ic("heart", "tiny") + "Counted in your impact. Thank you!</p>") + "</div>";
      }).join("") + "</div>" +
      '<button class="btn ghost" data-act="donateTab">' + ic("plus") + "Donate another item</button></div>";
  };

  R.dprofile = () => {
    const im = impact(), live = donorItems().filter((i) => lstate(i.id) === "live").length, w = waitingAll().length;
    const vals = [3, 5, 4, 6, 4, 5 + S.given], max = Math.max.apply(null, vals);
    const mons = vals.map((_, i) => MON[(NOW.getMonth() - 5 + i + 12) % 12]);
    return '<div class="body has-tab top-pad"><h1 class="title">Profile</h1>' +
      '<div class="me"><span class="av av-xl" style="--tone:#A8B69A">AT</span><div><b>Ayşe T.</b><span class="mut">' + ic("pin") + 'Caferağa, Istanbul</span><span class="vchip">' + ic("shield") + "Verified donor · phone checked</span></div></div>" +
      '<div class="stats"><div><b>' + im.given + "</b><span>Items given</span></div><div><b>" + im.helped + "</b><span>Neighbors helped</span></div><div><b>" + im.kg + " kg</b><span>Kept from waste</span></div></div>" +
      '<div class="allow-card"><div class="ac-top"><span><b>Your giving</b><span class="mut small">Last 6 months</span></span><span class="ac-n">' + vals.reduce((a, b) => a + b, 0) + "<small> items</small></span></div>" +
      '<div class="chart">' + vals.map((v, i) => '<div class="cb' + (i === 5 ? " now" : "") + '"><em>' + v + '</em><i style="height:' + Math.round((v / max) * 84) + 'px"></i><span>' + mons[i] + "</span></div>").join("") + "</div>" +
      '<p class="mut small chart-note">' + ic("leaf") + "Most of what you gave was clothing, the category families ask for most.</p></div>" +
      '<div class="menu">' +
      '<button data-go="listings">' + ic("list") + "<span>My listings</span><em>" + live + " live</em>" + ic("chev-r") + "</button>" +
      '<button data-tab="explore">' + ic("users") + "<span>Requests</span>" + (w ? "<em>" + w + " waiting</em>" : "") + ic("chev-r") + "</button>" +
      '<button data-go="notifications">' + ic("bell") + "<span>Notifications</span>" + ic("chev-r") + "</button>" +
      '<button data-act="toast" data-msg="Donors confirm a phone number. Recipients are verified by a partner organization.">' + ic("shield") + "<span>Verification</span><em>Phone</em>" + ic("chev-r") + "</button>" +
      '<button data-go="terms">' + ic("note") + "<span>Terms &amp; Conditions</span>" + ic("chev-r") + "</button>" +
      '<button data-act="setRole" data-r="recipient">' + ic("refresh") + "<span>Switch to recipient view (demo)</span>" + ic("chev-r") + "</button>" +
      '<button class="danger" data-act="logout">' + ic("logout") + "<span>Log out</span></button></div></div>";
  };

  /* ======================================================================
     NAVIGATION
     ====================================================================== */
  const appEl = $("#app"), layer = $("#screens"), tabbar = $("#tabbar");
  let stack = [], current = null, cleanups = [];
  const TAB_SCREENS = ["home", "explore", "messages", "profile", "dashboard", "incoming", "dprofile"];
  const DONOR_TAB = { home: "dashboard", explore: "incoming", profile: "dprofile" };
  const top = () => stack[stack.length - 1];

  function build(entry) {
    const el = document.createElement("section");
    el.className = "scr scr-" + entry.id;
    el.innerHTML = R[entry.id](entry.p || {});
    if (TAB_SCREENS.indexOf(entry.id) > -1) el.classList.add("with-tab");
    return el;
  }
  function show(mode) {
    const entry = top();
    cleanups.forEach((f) => f()); cleanups = [];
    $$(".scr", layer).forEach((s) => { if (s !== current) s.remove(); });
    const old = current, el = build(entry);
    if (old && (mode === "pop" || mode === "down")) layer.insertBefore(el, old); else layer.appendChild(el);
    current = el;
    const b = $(".body", el); if (b && entry.scroll) b.scrollTop = entry.scroll;
    if (M[entry.id]) M[entry.id](el, entry.p || {});
    syncChrome(entry);
    if (!old) return;
    if (mode === "none" || reduced) { old.remove(); return; }
    const ease = "cubic-bezier(.2,.8,.2,1)", o = { duration: 360, easing: ease, fill: "forwards" };
    let a, n;
    if (mode === "push") { a = [{ transform: "translateX(0)" }, { transform: "translateX(-28%)", filter: "brightness(.94)" }]; n = [{ transform: "translateX(100%)" }, { transform: "translateX(0)" }]; }
    else if (mode === "pop") { a = [{ transform: "translateX(0)" }, { transform: "translateX(100%)" }]; n = [{ transform: "translateX(-28%)", filter: "brightness(.94)" }, { transform: "translateX(0)", filter: "brightness(1)" }]; }
    else if (mode === "up") { a = [{ opacity: 1 }, { opacity: 1 }]; n = [{ transform: "translateY(100%)" }, { transform: "translateY(0)" }]; }
    else if (mode === "down") { a = [{ transform: "translateY(0)" }, { transform: "translateY(100%)" }]; n = [{ opacity: 1 }, { opacity: 1 }]; }
    else { a = [{ opacity: 1 }, { opacity: 0 }]; n = [{ opacity: 0, transform: "scale(.99)" }, { opacity: 1, transform: "scale(1)" }]; o.duration = 240; }
    if (mode === "pop" || mode === "down") old.style.zIndex = 3;
    old.style.pointerEvents = "none";
    old.animate(a, o);
    const an = el.animate(n, { duration: o.duration, easing: ease });
    const done = () => { if (old.parentNode && old !== current) old.remove(); };
    an.onfinish = done;
    // safety net: browsers pause animations in background tabs, so finish them anyway
    setTimeout(() => { try { if (an.playState !== "finished") an.finish(); } catch (e) { /* ignore */ } done(); }, o.duration + 150);
  }
  function saveScroll() { const e = top(); if (e && current) { const b = $(".body", current); if (b) e.scroll = b.scrollTop; } }
  function go(id, p, mode) { saveScroll(); stack.push({ id: id, p: p || {}, modal: mode === "up" }); show(mode || "push"); }
  function back() { if (stack.length < 2) return; const leaving = stack.pop(); show(leaving.modal ? "down" : "pop"); }
  function tab(id) { if (isDonor() && DONOR_TAB[id]) id = DONOR_TAB[id]; if (top() && top().id === id && stack.length === 1) return; stack = [{ id: id, p: {} }]; show("fade"); }
  function reset(list, mode) { stack = list.map((x) => ({ id: x[0], p: x[1] || {}, modal: !!x[2] })); show(mode || "fade"); }
  function refresh() { saveScroll(); show("none"); }
  function refreshIf(ids) { if (top() && ids.indexOf(top().id) > -1) refresh(); }

  function syncBadges() {
    const n = threadsFor().reduce((a, t) => a + (t.unread || 0), 0), w = isDonor() ? waitingAll().length : 0;
    const mb = $('[data-tab="messages"] .badge', tabbar), eb = $('[data-tab="explore"] .badge', tabbar);
    if (mb) mb.textContent = n ? String(n) : "";
    if (eb) eb.textContent = w ? String(w) : "";
  }
  function syncChrome(entry) {
    const isTab = TAB_SCREENS.indexOf(entry.id) > -1;
    tabbar.classList.toggle("show", isTab);
    if (tabbar.dataset.role !== S.role) {
      tabbar.dataset.role = S.role;
      $('[data-tab="explore"]', tabbar).innerHTML = ic(isDonor() ? "users" : "search") + "<span>" + (isDonor() ? "Requests" : "Explore") + '</span><i class="badge"></i>';
    }
    $$("button", tabbar).forEach((b) => b.classList.toggle("on", b.dataset.tab === entry.id || (isDonor() && DONOR_TAB[b.dataset.tab] === entry.id)));
    syncBadges();
    window.dispatchEvent(new CustomEvent("proto:screen", { detail: { id: entry.id } }));
  }

  /* ---------- Overlays: toast, banner, sheet ---------- */
  let toastT;
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2600);
  }
  let bannerT;
  function banner(title, text, target) {
    const b = $("#banner");
    b.innerHTML = '<span class="bn-i">' + ART.logo("#fff") + '</span><span class="bn-b"><span class="bn-h">ASKIDA’N · now</span><b>' + esc(title) + "</b><span>" + esc(text) + "</span></span>";
    b.onclick = () => { b.classList.remove("show"); if (!target) return; if (TAB_SCREENS.indexOf(target[0]) > -1) tab(target[0]); else go(target[0], target[1]); };
    b.classList.add("show"); clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.remove("show"), 5200);
  }
  function openSheet(html) { $("#sheetPanel").innerHTML = '<span class="grab"></span>' + html; $("#sheet").classList.add("show"); }
  function closeSheet() { $("#sheet").classList.remove("show"); }
  function filterSheet() {
    openSheet('<h3 class="sh-t">Filters</h3><div class="fld"><span>Categories</span><div class="chips-pick">' + Object.keys(A.CATS).map((k) => '<button class="cp' + (ui.cats.indexOf(k) > -1 ? " on" : "") + '" data-act="fCat" data-cat="' + k + '">' + ic(A.CATS[k].icon) + A.CATS[k].label + "</button>").join("") + "</div></div>" +
      '<div class="fld"><span>Distance</span><div class="chips-pick">' + [[1, "Under 1 km"], [2, "Under 2 km"], [3, "Under 3 km"], [0, "Any"]].map((d) => '<button class="cp' + (ui.maxKm === d[0] ? " on" : "") + '" data-act="fKm" data-km="' + d[0] + '">' + d[1] + "</button>").join("") + "</div></div>" +
      '<div class="tgl-row"><div><b>Priority needs first</b><span>Show food and clothing at the top.</span></div>' + toggle(ui.ess, "fEss", "Priority needs first") + "</div>" +
      '<div class="btn-row"><button class="btn ghost" data-act="fClear">Clear</button><button class="btn" data-act="fApply">Show results</button></div>');
  }

  /* ---------- Simulations ---------- */
  function scheduleAccept(rid) {
    setTimeout(() => {
      const r = S.requests.find((x) => x.id === rid); if (!r || r.status !== "pending") return;
      r.status = "matched";
      const it = itemById(r.item), d = who(dId(it));
      const th = { id: "t" + r.id, with: dId(it), item: it.id, unread: 1, msgs: [{ from: "them", text: "Hi! Happy to give you the " + it.title.toLowerCase() + ". Does tomorrow after 18:00 at " + r.point + " work for you?", t: clock() }] };
      S.threads.unshift(th);
      S.notifs.unshift({ id: "n" + Date.now(), icon: "check", title: d.name + " accepted your request", text: it.title + " · " + r.point, time: "now", go: ["chat", { t: th.id }], unread: true });
      save(); syncBadges();
      banner(d.name + " accepted your request", it.title + " · tap to arrange pickup", ["chat", { t: th.id }]);
      refreshIf(["requested", "tracking", "messages", "home", "notifications"]);
    }, 4200);
  }
  function scheduleMatch(did) {
    setTimeout(() => {
      const don = S.donations.find((x) => x.id === did); if (!don || don.step !== 1) return;
      don.step = 2; don.to = "Caferağa"; don.times[1] = stamp();
      if (don.by === "donor") {
        S.inc.unshift({ id: "q" + Date.now().toString(36), item: don.item, hood: "Caferağa", km: 0.9, ctx: "Student · lives alone", note: "This would help me a lot this winter.", when: "Just now", got: 1, status: "new" });
        S.dnotifs.unshift({ id: "dn" + Date.now(), icon: "users", title: "New request for your " + don.title.toLowerCase(), text: "A verified neighbor 0.9 km away", time: "now", go: ["incoming", {}], unread: true });
        save(); syncBadges();
        if (top().id === "donated") refresh(); else banner("New request for your " + don.title.toLowerCase(), "A verified neighbor 0.9 km away · tap to review", ["incoming", {}]);
        refreshIf(["dashboard", "incoming", "listings"]);
        return;
      }
      S.notifs.unshift({ id: "n" + Date.now(), icon: "users", title: "Your donation was matched", text: don.title + " · a verified neighbor 0.9 km away", time: "now", go: ["tracking", {}], unread: true });
      save();
      if (top().id === "donated") refresh(); else banner("Your donation was matched", don.title + " · a verified neighbor 0.9 km away", ["tracking", {}]);
      refreshIf(["tracking", "home"]);
    }, 2800);
  }

  /* ---------- Actions ---------- */
  const ACT = {
    toast: (t) => toast(t.dataset.msg),
    guest: () => { S.guest = true; S.loggedIn = false; S.role = "recipient"; save(); reset([["home"]]); toast("You're browsing as a guest"); },
    login: (t) => { S.loggedIn = true; S.guest = false; S.role = t && t.dataset.r === "donor" ? "donor" : "recipient"; save(); reset([[homeId()]]); toast(isDonor() ? "Welcome back, Ayşe" : "Welcome back, Mert"); },
    setRole: (t) => setRole(t.dataset.r),
    role: (t) => { ui.role = t.dataset.role; $$(".role", current).forEach((r) => r.classList.toggle("on", r === t)); },
    agree: (t) => { ui.agree = !ui.agree; setAgree(t, ui.agree); },
    agreeTerms: () => { ui.agree = true; back(); toast("Thanks for accepting the terms"); },
    tSec: (t) => { const s = t.parentNode, on = !s.classList.contains("open"); s.classList.toggle("open", on); t.setAttribute("aria-expanded", on); },
    dAnon: (t) => { ui.draft.anon = !ui.draft.anon; t.classList.toggle("on", ui.draft.anon); t.setAttribute("aria-checked", ui.draft.anon); const b = $(".pv-by b", current); if (b) b.textContent = ui.draft.anon ? "Anonymous donor" : myName(); },
    dOk: (t) => { ui.draft.ok = !ui.draft.ok; setAgree(t, ui.draft.ok); },
    signup: () => {
      if (!ui.agree) { nudge("Please accept the Terms & Conditions to continue."); return; }
      if (ui.role === "request") { ui.verifyStage = 1; go("verify"); return; }
      S.loggedIn = true; S.guest = false; S.role = ui.role === "donate" ? "donor" : "recipient"; save(); reset([[homeId()]]);
      toast(ui.role === "verify" ? "Partner accounts get a verification dashboard (next version)" : "Welcome to Askıda’n");
    },
    approve: () => { ui.verifyStage = 2; refresh(); setTimeout(() => { ui.verifyStage = 3; if (top().id === "verify") refresh(); }, 1500); },
    verified: () => { S.loggedIn = true; S.guest = false; S.role = "recipient"; save(); reset([["home"]]); banner("You're verified", "You can now request up to " + A.TOTAL + " items a month.", ["limits", {}]); },
    logout: () => { S.loggedIn = false; S.guest = false; save(); reset([["welcome"]]); },
    fav: (t) => {
      const id = t.dataset.id, i = S.favs.indexOf(id);
      if (i > -1) S.favs.splice(i, 1); else S.favs.push(id);
      save();
      $$('.heart[data-id="' + id + '"]', appEl).forEach((h) => { h.classList.toggle("on", i < 0); if (i < 0) { h.classList.remove("pop"); void h.offsetWidth; h.classList.add("pop"); } });
      toast(i > -1 ? "Removed from saved items" : "Saved");
    },
    loc: () => openSheet('<h3 class="sh-t">Your neighborhood</h3><div class="opts">' + A.HOODS.map((h) => '<button class="opt' + (S.hood === h ? " on" : "") + '" data-act="setHood" data-h="' + h + '"><span class="radio"></span><span><b>' + h + "</b><span>Istanbul</span></span></button>").join("") + "</div>"),
    setHood: (t) => { S.hood = t.dataset.h; save(); closeSheet(); refresh(); toast("Showing donations near " + S.hood); },
    closeSheet: closeSheet,
    cat: (t) => { ui.cats = [t.dataset.cat]; ui.exMode = "list"; tab("explore"); },
    filters: filterSheet,
    fCat: (t) => { const c = t.dataset.cat, i = ui.cats.indexOf(c); if (i > -1) ui.cats.splice(i, 1); else ui.cats.push(c); t.classList.toggle("on", i < 0); },
    fKm: (t) => { ui.maxKm = Number(t.dataset.km); $$('[data-act="fKm"]', $("#sheetPanel")).forEach((b) => b.classList.toggle("on", b === t)); },
    fEss: (t) => { ui.ess = !ui.ess; t.classList.toggle("on", ui.ess); t.setAttribute("aria-checked", ui.ess); },
    fApply: () => { closeSheet(); updateExplore(); },
    fClear: () => { ui.cats = []; ui.maxKm = 0; ui.ess = false; ui.q = ""; closeSheet(); updateExplore(); },
    fRemove: (t) => { ui.cats = ui.cats.filter((c) => c !== t.dataset.cat); updateExplore(); },
    exMode: (t) => { ui.exMode = t.dataset.m; $$("#exSeg button", current).forEach((b) => b.classList.toggle("on", b === t)); $("#exMain", current).innerHTML = exMain(); },
    pin: (t) => { ui.sel = t.dataset.id; $("#exMain", current).innerHTML = exMain(); },
    pickup: (t) => { ui.pickup = Number(t.dataset.i); $$(".opt", current).forEach((o) => o.classList.toggle("on", o === t)); },
    priv: (t) => { ui.priv = !ui.priv; t.classList.toggle("on", ui.priv); t.setAttribute("aria-checked", ui.priv); },
    privDefault: (t) => { S.privateDefault = !S.privateDefault; ui.priv = S.privateDefault; save(); t.classList.toggle("on", S.privateDefault); t.setAttribute("aria-checked", S.privateDefault); },
    confirmReq: (t) => {
      const it = itemById(t.dataset.id), c = check(it);
      if (!c.ok) { toast(c.msg); return; }
      const msg = $("#reqMsg") ? $("#reqMsg").value.trim() : "";
      const r = { id: "r" + Date.now().toString(36), item: it.id, status: "pending", when: "Today", private: ui.priv, point: ui.pickup === 0 ? pointFor(it) : "Meet the donor nearby", code: "AS-" + (1000 + Math.floor(Math.random() * 9000)), note: msg };
      S.requests.unshift(r); save();
      stack.pop(); go("requested", { rid: r.id });
      scheduleAccept(r.id);
    },
    trackReq: () => { ui.trackTab = "req"; if (top().id === "tracking") refresh(); else go("tracking"); },
    trackDon: (t) => { ui.trackTab = "don"; if (t && t.dataset && t.dataset.id) ui.donSel = t.dataset.id; if (top().id === "tracking") refresh(); else go("tracking"); },
    trackMine: (t) => { const d = S.donations.find((x) => x.item === t.dataset.id); ui.trackTab = "don"; ui.donSel = d ? d.id : null; go("tracking"); },
    tTab: (t) => { ui.trackTab = t.dataset.t; refresh(); },
    donSel: (t) => { ui.donSel = t.dataset.id; refresh(); },
    advance: (t) => {
      const d = S.donations.find((x) => x.id === t.dataset.id); if (!d || d.step >= 4) return;
      d.step++; d.times[d.step - 1] = stamp(); if (d.step >= 2 && !d.to) d.to = "Caferağa"; save(); refresh();
      if (d.step === 4) toast("Delivered. Thank you for sharing!");
    },
    cancelReq: (t) => { const r = S.requests.find((x) => x.id === t.dataset.id); if (!r) return; r.status = "cancelled"; save(); refresh(); toast("Request cancelled. One active slot is free again."); },
    donateTab: () => { ui.draft = ui.draft || newDraft(); go("donate", {}, "up"); },
    pickPhoto: () => { const i = $("#photoIn"); if (i) i.click(); },
    samplePhoto: () => { const d = ui.draft; if (!d.cat) d.cat = "clothing"; d.art = A.CAT_ART[d.cat]; d.photo = null; if (!d.title) d.title = d.cat === "clothing" ? "Knit Sweater" : ""; refresh(); },
    dCat: (t) => { const d = ui.draft; d.cat = t.dataset.cat; if (d.art) d.art = A.CAT_ART[d.cat]; d.err = ""; refresh(); },
    dPick: (t) => {
      const d = ui.draft, k = t.dataset.k, v = t.dataset.v;
      if (t.dataset.multi) { const i = d[k].indexOf(v); if (i > -1) d[k].splice(i, 1); else d[k].push(v); t.classList.toggle("on", i < 0); }
      else { d[k] = v; $$('[data-k="' + k + '"]', current).forEach((b) => b.classList.toggle("on", b === t)); }
    },
    dPickup: (t) => { ui.draft.pickup = Number(t.dataset.i); $$(".opt", current).forEach((o) => o.classList.toggle("on", o === t)); },
    dNext: () => {
      const d = ui.draft;
      if (d.step === 1) {
        if (!d.cat || !d.title.trim()) { d.err = !d.cat ? "Choose a category." : "Add a title so neighbors know what it is."; refresh(); return; }
        if (!d.photo && !d.art) d.art = A.CAT_ART[d.cat];
      }
      d.err = ""; d.step = Math.min(3, d.step + 1); refresh(); const b = $(".body", current); if (b) b.scrollTop = 0;
    },
    dPrev: () => { ui.draft.step = Math.max(1, ui.draft.step - 1); refresh(); },
    publish: () => {
      if (!ui.draft.ok) { nudge("Please confirm the item is safe to give."); return; }
      const d = ui.draft, id = "my" + Date.now().toString(36), dn = isDonor();
      const it = { id: id, mine: !dn, by: dn ? "donor" : undefined, title: d.title.trim(), cat: d.cat, art: d.art || A.CAT_ART[d.cat], photo: d.photo, hood: d.hood, km: dn ? 0.8 : 0.1, donor: dn ? "ayse" : "me", posted: "Just now", cond: d.cond, qty: d.qty, desc: d.desc.trim() || "No description added.", pickup: PICKUPS[d.pickup], x: 176, y: 358, anon: !!d.anon };
      S.myItems.unshift(it);
      const don = { id: "d" + Date.now().toString(36), by: dn ? "donor" : undefined, item: id, title: it.title, cat: it.cat, art: it.art, step: 1, times: [stamp()] };
      S.donations.unshift(don); save();
      ui.draft = null; ui.donSel = don.id;
      stack = [{ id: homeId(), p: {} }, { id: "donated", p: { did: don.id } }];
      show("fade");
      scheduleMatch(don.id);
    },
    quick: (t) => sendMsg(top().p.t, t.dataset.q),
    /* donor side */
    decline: (t) => { const q = S.inc.find((x) => x.id === t.dataset.id); if (!q) return; q.status = "declined"; save(); refresh(); syncBadges(); toast("Declined. We'll let them know kindly."); },
    aPick: (t) => { ui[t.dataset.k] = Number(t.dataset.i); $$('[data-k="' + t.dataset.k + '"]', current).forEach((b) => b.classList.toggle("on", b === t)); },
    confirmAccept: (t) => {
      const q = S.inc.find((x) => x.id === t.dataset.id); if (!q) return;
      if (q.status !== "new") { toast("This request was already handled."); return; }
      const it = itemById(q.item), partner = (ui.apt || 0) === 0, where = partner ? pointFor(it) : "A public place nearby", when = ATIMES()[ui.atime || 0];
      q.status = "accepted";
      S.inc.forEach((o) => { if (o.item === q.item && o.status === "new") o.status = "closed"; });
      S.list[q.item] = "scheduled";
      const code = "AS-" + (1000 + Math.floor(Math.random() * 9000));
      const th = { id: "dt" + q.id, with: "neighbor", item: q.item, unread: 0, msgs: [
        { from: "me", text: "Hi! I accepted your request for the " + it.title.toLowerCase() + ". " + (partner ? "I'll leave it at " + where + "." : "Let's meet somewhere public nearby."), t: clock() },
        { type: "pickup", text: when + " · " + where, code: code },
      ] };
      S.dthreads.unshift(th);
      S.dnotifs.unshift({ id: "dn" + Date.now(), icon: "cal", title: "Pickup scheduled", text: it.title + " · " + when, time: "now", go: ["dchat", { t: th.id }] });
      save(); ui.apt = 0; ui.atime = 0;
      reset([["incoming"], ["dchat", { t: th.id }]], "push");
      toast("Accepted. The neighbor got the pickup details.");
      replyLater(th, "Thank you so much! I'll be there with the code.", 2200);
    },
    editItem: (t) => {
      const it = itemById(t.dataset.id); if (!it) return;
      openSheet('<h3 class="sh-t">Edit listing</h3><label class="fld"><span>Title</span><input id="e-title" value="' + esc(it.title) + '" autocomplete="off"></label>' +
        '<label class="fld"><span>Quantity</span><input id="e-qty" value="' + esc(it.qty) + '" autocomplete="off"></label>' +
        '<label class="fld"><span>Description</span><textarea id="e-desc" rows="3">' + esc(it.desc) + "</textarea></label>" +
        '<div class="btn-row"><button class="btn ghost" data-act="closeSheet">Cancel</button><button class="btn" data-act="saveEdit" data-id="' + it.id + '">Save changes</button></div>');
    },
    saveEdit: (t) => {
      const v = (sel) => ($(sel) ? $(sel).value.trim() : "");
      if (!v("#e-title")) { toast("Add a title first."); return; }
      S.edits[t.dataset.id] = { title: v("#e-title"), qty: v("#e-qty"), desc: v("#e-desc") };
      save(); closeSheet(); refresh(); toast("Listing updated");
    },
    removeItem: (t) => {
      const it = itemById(t.dataset.id), w = waitingFor(it.id).length;
      openSheet('<h3 class="sh-t">Remove “' + esc(it.title) + '”?</h3><p class="mut sh-p">Neighbors will not see it anymore.' + (w ? " The " + w + " waiting request" + (w > 1 ? "s" : "") + " will be closed kindly." : "") + "</p>" +
        '<div class="btn-row"><button class="btn ghost" data-act="closeSheet">Keep it</button><button class="btn danger" data-act="removeOk" data-id="' + it.id + '">Remove</button></div>');
    },
    removeOk: (t) => {
      const id = t.dataset.id; S.list[id] = "removed";
      S.inc.forEach((q) => { if (q.item === id && q.status === "new") q.status = "closed"; });
      save(); closeSheet(); refresh(); syncBadges(); toast("Listing removed");
    },
    giveItem: (t) => {
      const id = t.dataset.id, it = itemById(id); S.list[id] = "given"; S.given++;
      S.inc.forEach((q) => { if (q.item === id && q.status === "accepted") q.status = "done"; });
      S.requests.forEach((r) => { if (r.item === id && ACTIVE.indexOf(r.status) > -1) r.status = "completed"; });
      S.dnotifs.unshift({ id: "dn" + Date.now(), icon: "leaf", title: "Thank you for giving", text: it.title + " is now counted in your impact.", time: "now", go: ["dprofile", {}] });
      save(); refresh(); toast("Marked as given. Your impact went up!");
    },
    readAll: () => { notifs().forEach((n) => { n.unread = false; }); save(); refresh(); },
    openNotif: (t) => { const n = notifs().find((x) => x.id === t.dataset.id); if (!n) return; n.unread = false; save(); go(n.go[0], n.go[1]); },
  };

  /* ---------- Input ---------- */
  let flashT;
  appEl.addEventListener("click", (e) => {
    const t = e.target.closest("[data-go],[data-back],[data-tab],[data-act]");
    if (!t || !appEl.contains(t)) {
      if (!e.target.closest("input,textarea,select,label,a")) { appEl.classList.add("flash"); clearTimeout(flashT); flashT = setTimeout(() => appEl.classList.remove("flash"), 650); }
      return;
    }
    if (t.disabled) return;
    if (t.hasAttribute("data-back")) return back();
    if (t.dataset.act) return ACT[t.dataset.act] && ACT[t.dataset.act](t, e);
    if (t.dataset.tab) return tab(t.dataset.tab);
    if (t.dataset.go) { if (t.dataset.go === "explore" && t.classList.contains("slide")) return tab("explore"); return go(t.dataset.go, t.dataset.p ? JSON.parse(t.dataset.p) : {}); }
  });

  /* ---------- Jump to any screen (navigator, deep links) ---------- */
  function jump(id, mode) {
    if (!R[id]) id = "welcome";
    const onboarding = ["welcome", "login", "signup", "verify"].indexOf(id) > -1;
    if (!onboarding && !S.loggedIn && !S.guest) { S.loggedIn = true; save(); }
    if (onboarding && id !== "welcome") ui.verifyStage = id === "verify" ? 1 : ui.verifyStage;
    const req = firstRequestable();
    const lastReq = S.requests.find((r) => r.item) || S.requests[0];
    const map = {
      welcome: [["welcome"]], login: [["welcome"], ["login"]], signup: [["welcome"], ["signup"]], terms: [["welcome"], ["signup"], ["terms", { from: "signup" }]], verify: [["welcome"], ["signup"], ["verify"]],
      home: [["home"]], explore: [["explore"]], item: [["home"], ["item", { id: "sweater" }]],
      request: [["home"], ["item", { id: req.id }], ["request", { id: req.id }]], requested: [["home"], ["requested", { rid: lastReq.id }]],
      donate: [["home"], ["donate", {}, true]], donated: [["home"], ["donated", { did: S.donations[0].id }]],
      tracking: [["profile"], ["tracking"]], messages: [["messages"]], chat: [["messages"], ["chat", { t: "t1" }]],
      profile: [["profile"]], limits: [["profile"], ["limits"]], notifications: [["home"], ["notifications"]],
      dashboard: [["dashboard"]], incoming: [["incoming"]], listings: [["dashboard"], ["listings"]], dprofile: [["dprofile"]],
      dchat: [["messages"], ["dchat", { t: "dt1" }]],
    };
    const fq = S.inc.find((q) => q.status === "new" && lstate(q.item) === "live");
    map.accept = fq ? [["incoming"], ["accept", { q: fq.id }]] : [["incoming"]];
    if (ROLE_OF[id]) { S.role = ROLE_OF[id]; save(); }
    if (S.role === "donor") {
      const dd = S.donations.find((d) => d.by === "donor");
      map.donate = [["dashboard"], ["donate", {}, true]];
      map.donated = [["dashboard"], ["donated", { did: dd ? dd.id : S.donations[0].id }]];
      map.notifications = [["dashboard"], ["notifications"]];
    }
    if (id === "donate" && !ui.draft) ui.draft = newDraft();
    reset(map[id], mode || "fade");
  }
  const ROLE_OF = { home: "recipient", explore: "recipient", item: "recipient", request: "recipient", requested: "recipient", tracking: "recipient", messages: "recipient", chat: "recipient", profile: "recipient", limits: "recipient", notifications: "recipient",
    dashboard: "donor", donate: "donor", donated: "donor", incoming: "donor", accept: "donor", dchat: "donor", listings: "donor", dprofile: "donor" };
  function setRole(r) {
    if (r !== "donor" && r !== "recipient") return;
    S.role = r; S.loggedIn = true; S.guest = false; save(); closeSheet();
    reset([[homeId()]]);
    toast(r === "donor" ? "Donor view: you are Ayşe now" : "Recipient view: you are Mert now");
  }
  function resetDemo() { LS.del(KEY); S = freshState(); ui = freshUI(); jump(top() ? top().id : "welcome"); toast("Demo data reset"); }

  // resume pending simulations after a reload
  S.requests.forEach((r) => { if (r.status === "pending") scheduleAccept(r.id); });
  S.donations.forEach((d) => { if (d.step === 1) scheduleMatch(d.id); });

  window.Proto = { jump: jump, resetDemo: resetDemo, setRole: setRole, role: () => S.role, current: () => (top() ? top().id : null), back: back };

  /* ======================================================================
     PRESENTER SHELL (navigator, caption, scaling, present mode, hints)
     ====================================================================== */
  const SCREENS = A.SCREENS, order = SCREENS.map((s) => s.id);
  const num = (id) => String(order.indexOf(id) + 1).padStart(2, "0");
  const body = document.body;

  function buildNav() {
    const html = A.GROUPS.map((g, gi) => '<div class="nav-g"><h4>' + g + "</h4>" + SCREENS.filter((s) => s.group === gi).map((s) => '<button data-jump="' + s.id + '"><span class="n">' + num(s.id) + "</span><span>" + s.title + "</span></button>").join("") + "</div>").join("");
    $$(".screen-nav").forEach((n) => { n.innerHTML = html; });
  }
  document.addEventListener("click", (e) => {
    const j = e.target.closest("[data-jump]");
    if (j) { jump(j.dataset.jump); body.classList.remove("drawer-open"); }
  });
  function onScreen(id) {
    $$('[data-ctl="role"]').forEach((b) => { const on = b.dataset.role === S.role; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    const s = SCREENS.find((x) => x.id === id); if (!s) return;
    $$("[data-jump]").forEach((b) => b.classList.toggle("on", b.dataset.jump === id));
    const cap = $("#caption");
    if (cap) cap.innerHTML = '<button class="cap-arrow" data-step="-1" aria-label="Previous screen">' + ic("chev-l") + '</button><div class="cap-t"><b><span class="cap-n">' + num(id) + ".</span> " + s.title + '</b><span>(' + s.sub + ')</span><p class="cap-what">' + s.what + '</p></div><button class="cap-arrow" data-step="1" aria-label="Next screen">' + ic("chev-r") + "</button>";
    try { history.replaceState(null, "", "#" + id); } catch (e) { /* ignore */ }
  }
  window.addEventListener("proto:screen", (e) => onScreen(e.detail.id));
  function step(d) { const i = order.indexOf(top().id); const n = order[Math.max(0, Math.min(order.length - 1, i + d))]; if (n !== top().id) jump(n, "fade"); }
  document.addEventListener("click", (e) => { const s = e.target.closest("[data-step]"); if (s) step(Number(s.dataset.step)); });

  function fit() {
    const wrap = $("#phoneWrap"); if (!wrap) return;
    if (body.classList.contains("mobile")) { wrap.style.removeProperty("--s"); return; }
    const stage = $(".stage"), cap = $("#caption");
    const h = stage.clientHeight - (cap ? cap.offsetHeight : 0) - 48, w = stage.clientWidth - 40;
    const s = Math.max(0.42, Math.min(body.classList.contains("present") ? 1.25 : 1, h / 872, w / 418));
    wrap.style.setProperty("--s", s.toFixed(3));
  }
  const mq = window.matchMedia("(max-width: 760px)");
  function setMobile() { body.classList.toggle("mobile", mq.matches); fit(); }
  if (mq.addEventListener) mq.addEventListener("change", setMobile); else mq.addListener(setMobile);
  window.addEventListener("resize", fit);

  function setHints(on) { appEl.classList.toggle("hints", on); $$('[data-ctl="hints"]').forEach((b) => { b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }); }
  function setPresent(on) {
    body.classList.toggle("present", on);
    $$('[data-ctl="present"]').forEach((b) => { b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    try { if (on && document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (e) { /* optional */ }
    setTimeout(fit, 60);
  }
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && body.classList.contains("present")) setPresent(false); setTimeout(fit, 60); });
  document.addEventListener("click", (e) => {
    const c = e.target.closest("[data-ctl]"); if (!c) return;
    const k = c.dataset.ctl;
    if (k === "hints") setHints(!appEl.classList.contains("hints"));
    if (k === "present") setPresent(!body.classList.contains("present"));
    if (k === "reset") resetDemo();
    if (k === "role") setRole(c.dataset.role);
    if (k === "drawer") body.classList.toggle("drawer-open");
  });
  document.addEventListener("keydown", (e) => {
    if (e.target.closest("input,textarea,select,[contenteditable]")) return;
    if (e.key === "ArrowRight") { step(1); e.preventDefault(); }
    else if (e.key === "ArrowLeft") { step(-1); e.preventDefault(); }
    else if (e.key === "Escape") { if ($("#sheet").classList.contains("show")) closeSheet(); else if (body.classList.contains("present")) setPresent(false); else body.classList.remove("drawer-open"); }
    else if (e.key === "h" || e.key === "H") setHints(!appEl.classList.contains("hints"));
    else if (e.key === "p" || e.key === "P") setPresent(!body.classList.contains("present"));
  });
  window.addEventListener("hashchange", () => { const id = location.hash.slice(1); if (R[id] && id !== top().id) jump(id); });

  /* ---------- Boot ---------- */
  buildNav();
  setMobile();
  const start = location.hash.slice(1);
  jump(R[start] ? start : "welcome", "none");
  fit();
  setTimeout(fit, 300);
})();
