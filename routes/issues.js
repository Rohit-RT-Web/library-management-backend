const express = require("express");
const Issue = require("../models/Issue");
const Book = require("../models/Book");
const Member = require("../models/Member");
const { protect } = require("../middleware/auth");

const router = express.Router();

const FINE_PER_DAY = 10;

function calculateFine(dueDate, status) {
  if (status === "Returned") return 0;
  if (!dueDate) return 0;

  const today = new Date();
  const due = new Date(dueDate);
  today.setHours(0, 0, 0, 0);
  due.setHours(0, 0, 0, 0);

  if (today <= due) return 0;

  const diffDays = Math.ceil((today - due) / (1000 * 60 * 60 * 24));
  return diffDays * FINE_PER_DAY;
}

function addDays(dateString, days) {
  const date = new Date(dateString);
  date.setDate(date.getDate() + days);
  return date.toISOString().split("T")[0];
}

// GET /api/issues - saari issues
router.get("/", protect, async (req, res) => {
  try {
    const issues = await Issue.find().sort({ createdAt: -1 });

    // Live fine calculate karo
    const issuesWithFine = issues.map((issue) => {
      const obj = issue.toObject();
      obj.liveFine =
        obj.manualFine !== undefined
          ? obj.manualFine
          : calculateFine(obj.dueDate, obj.status);
      return obj;
    });

    res.json(issuesWithFine);
  } catch (error) {
    res.status(500).json({ message: "Issues fetch karne me error" });
  }
});

// POST /api/issues - book issue karo
router.post("/", protect, async (req, res) => {
  try {
    const { bookId, memberId, issueDate } = req.body;

    const book = await Book.findById(bookId);
    if (!book) return res.status(404).json({ message: "Book nahi mili" });

    const member = await Member.findById(memberId);
    if (!member) return res.status(404).json({ message: "Member nahi mila" });

    if (book.available <= 0) {
      return res.status(400).json({ message: "Yeh book available nahi hai" });
    }

    const issue = await Issue.create({
      bookId: book._id,
      memberId: member._id,
      bookTitle: book.title,
      memberName: member.name,
      issueDate,
      dueDate: addDays(issueDate, 7),
      status: "Issued",
      finePaid: 0,
    });

    book.available -= 1;
    await book.save();

    res.status(201).json(issue);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Issue karne me error" });
  }
});

// PUT /api/issues/:id/return - book return karo
router.put("/:id/return", protect, async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id);
    if (!issue) return res.status(404).json({ message: "Issue record nahi mila" });

    if (issue.status === "Returned") {
      return res.status(400).json({ message: "Yeh book already return ho chuki hai" });
    }

    const fine =
      issue.manualFine !== undefined
        ? issue.manualFine
        : calculateFine(issue.dueDate, issue.status);

    issue.status = "Returned";
    issue.finePaid = fine;
    issue.returnDate = new Date().toISOString().split("T")[0];
    issue.manualFine = undefined;

    await issue.save();

    // Book ki availability badhao
    await Book.findByIdAndUpdate(issue.bookId, { $inc: { available: 1 } });

    res.json({ ...issue.toObject(), liveFine: fine });
  } catch (error) {
    res.status(500).json({ message: "Return karne me error" });
  }
});

// PUT /api/issues/:id/fine - fine manually set karo
router.put("/:id/fine", protect, async (req, res) => {
  try {
    const { fine } = req.body;

    if (isNaN(fine) || fine < 0) {
      return res.status(400).json({ message: "Valid fine amount dalo" });
    }

    const issue = await Issue.findById(req.params.id);
    if (!issue) return res.status(404).json({ message: "Issue record nahi mila" });

    if (issue.status === "Issued") {
      issue.manualFine = fine;
    } else {
      issue.finePaid = fine;
    }

    await issue.save();
    res.json(issue);
  } catch (error) {
    res.status(500).json({ message: "Fine update karne me error" });
  }
});

// GET /api/issues/stats - dashboard stats
router.get("/stats/summary", protect, async (req, res) => {
  try {
    const allIssues = await Issue.find();

    const totalIssued = allIssues.filter((i) => i.status === "Issued").length;
    const totalReturned = allIssues.filter((i) => i.status === "Returned").length;
    const totalFine = allIssues.reduce((sum, i) => sum + (i.finePaid || 0), 0);
    const overdueCount = allIssues.filter(
      (i) =>
        i.status === "Issued" &&
        (i.manualFine !== undefined
          ? i.manualFine
          : calculateFine(i.dueDate, i.status)) > 0
    ).length;

    res.json({ totalIssued, totalReturned, totalFine, overdueCount });
  } catch (error) {
    res.status(500).json({ message: "Stats fetch karne me error" });
  }
});

module.exports = router;
