const mongoose = require("mongoose");

const issueSchema = new mongoose.Schema(
  {
    bookId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Book",
      required: true,
    },
    memberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Member",
      required: true,
    },
    bookTitle: { type: String, required: true },
    memberName: { type: String, required: true },
    issueDate: { type: String, required: true },
    dueDate: { type: String, required: true },
    returnDate: { type: String, default: null },
    status: {
      type: String,
      enum: ["Issued", "Returned"],
      default: "Issued",
    },
    finePaid: { type: Number, default: 0 },
    manualFine: { type: Number, default: undefined },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Issue", issueSchema);
