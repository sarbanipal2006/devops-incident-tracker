const express = require("express");
const Incident = require("../models/Incident");
const User = require("../models/user");
const auth = require("../middleware/auth");

const router = express.Router();
router.use(auth);

const isAdmin = (req) => req.user.role === "Admin";

// Admin sees all; Developer sees own or assigned
const visible = (req) =>
  isAdmin(req) ? {} : { $or: [{ createdBy: req.user.id }, { assignedTo: req.user.id }] };

const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (error) {
    const bad = error.name === "ValidationError" || error.name === "CastError";
    res.status(bad ? 400 : 500).json({ message: bad ? "Invalid data" : "Something went wrong" });
  }
};

router.get("/stats", handle(async (req, res) => {
  const list = await Incident.find(visible(req));
  const done = list.filter((i) => i.resolvedAt);
  const hours = done.reduce((sum, i) => sum + (i.resolvedAt - i.createdAt) / 36e5, 0);
  res.json({
    total: list.length,
    open: list.filter((i) => i.status === "Open").length,
    critical: list.filter((i) => i.severity === "Critical" && i.status !== "Resolved").length,
    avgHours: done.length ? Number((hours / done.length).toFixed(1)) : 0,
  });
}));

router.get("/users", handle(async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ message: "Admin only" });
  res.json(await User.find().select("name role"));
}));

router.get("/", handle(async (req, res) => {
  const { search, status, severity } = req.query;
  const filter = visible(req);
  if (status) filter.status = String(status);
  if (severity) filter.severity = String(severity);
  if (search) {
    const safe = String(search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.title = { $regex: safe, $options: "i" };
  }
  const page = Math.min(Math.max(Number(req.query.page) || 1, 1), 1000);
  const [items, total] = await Promise.all([
    Incident.find(filter).populate("assignedTo", "name").sort("-createdAt").skip((page - 1) * 10).limit(10),
    Incident.countDocuments(filter),
  ]);
  res.json({ items, page, pages: Math.ceil(total / 10) });
}));

router.post("/", handle(async (req, res) => {
  const { title, description, severity } = req.body || {};
  const incident = await Incident.create({
    title, description, severity,
    createdBy: req.user.id,
    history: [{ action: "Created", by: req.user.id }],
  });
  res.status(201).json(incident);
}));

router.get("/:id", handle(async (req, res) => {
  const incident = await Incident.findOne({ _id: req.params.id, ...visible(req) })
    .populate("assignedTo createdBy history.by", "name");
  if (!incident) return res.status(404).json({ message: "Not found" });
  res.json(incident);
}));

router.put("/:id", handle(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) return res.status(404).json({ message: "Not found" });

  const assigned = String(incident.assignedTo) === req.user.id;
  if (!isAdmin(req) && !assigned) return res.status(403).json({ message: "Not allowed" });

  const allowed = isAdmin(req)
    ? ["title", "description", "severity", "status", "assignedTo"]
    : ["status"];

  for (const key of allowed) {
    const value = (req.body || {})[key];
    if (value === undefined || String(value || "") === String(incident[key] || "")) continue;
    incident[key] = value || null;
    incident.history.push({ action: `Updated ${key}`, by: req.user.id });
  }
  if (incident.status !== "Resolved") incident.resolvedAt = null;
  else if (!incident.resolvedAt) incident.resolvedAt = new Date();

  await incident.save();
  res.json(incident);
}));

router.delete("/:id", handle(async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ message: "Admin only" });
  const deleted = await Incident.findByIdAndDelete(req.params.id);
  if (!deleted) return res.status(404).json({ message: "Not found" });
  res.json({ message: "Deleted" });
}));

module.exports = router;