const express = require("express");
const Member = require("../models/Member");
const Issue = require("../models/Issue");
const { protect } = require("../middleware/auth");

const router = express.Router();

// GET /api/members
router.get("/", protect, async (req, res) => {
  try {
    const members = await Member.find().sort({ createdAt: -1 });
    res.json(members);
  } catch (error) {
    res.status(500).json({ message: "Members fetch karne me error" });
  }
});

// POST /api/members
router.post("/", protect, async (req, res) => {
  try {
    const { name, email, phone } = req.body;

    const existing = await Member.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({ message: "Yeh email already registered hai" });
    }

    const member = await Member.create({ name, email, phone });
    res.status(201).json(member);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: "Duplicate email" });
    }
    res.status(500).json({ message: "Member add karne me error" });
  }
});

// PUT /api/members/:id
router.put("/:id", protect, async (req, res) => {
  try {
    const { name, email, phone } = req.body;

    const member = await Member.findByIdAndUpdate(
      req.params.id,
      { name, email, phone },
      { new: true, runValidators: true }
    );

    if (!member) {
      return res.status(404).json({ message: "Member nahi mila" });
    }

    // Issue records me name update karo
    await Issue.updateMany(
      { memberId: member._id },
      { memberName: name }
    );

    res.json(member);
  } catch (error) {
    res.status(500).json({ message: "Member update karne me error" });
  }
});

// DELETE /api/members/:id
router.delete("/:id", protect, async (req, res) => {
  try {
    const hasActiveIssue = await Issue.findOne({
      memberId: req.params.id,
      status: "Issued",
    });

    if (hasActiveIssue) {
      return res.status(400).json({
        message: "Is member ke paas issued books hain, delete nahi ho sakta",
      });
    }

    await Member.findByIdAndDelete(req.params.id);
    res.json({ message: "Member delete ho gaya" });
  } catch (error) {
    res.status(500).json({ message: "Member delete karne me error" });
  }
});

module.exports = router;
