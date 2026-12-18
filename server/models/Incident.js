const mongoose = require("mongoose");
const { ObjectId } = mongoose.Schema.Types;

const incidentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    severity: { type: String, enum: ["Low", "Medium", "High", "Critical"], default: "Low" },
    status: { type: String, enum: ["Open", "In Progress", "Resolved"], default: "Open" },
    createdBy: { type: ObjectId, ref: "User", required: true },
    assignedTo: { type: ObjectId, ref: "User", default: null },
    resolvedAt: { type: Date, default: null },
    history: [{ action: String, by: { type: ObjectId, ref: "User" }, at: { type: Date, default: Date.now } }],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Incident", incidentSchema);