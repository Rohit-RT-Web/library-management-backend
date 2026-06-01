const express = require("express");
const Book = require("../models/Book");
const Issue = require("../models/Issue");
const { protect } = require("../middleware/auth");

const router = express.Router();

// GET /api/books - saari books
router.get("/", protect, async (req, res) => {
  try {
    const books = await Book.find().sort({ createdAt: -1 });
    res.json(books);
  } catch (error) {
    res.status(500).json({ message: "Books fetch karne me error" });
  }
});

// POST /api/books - nayi book add karo
router.post("/", protect, async (req, res) => {
  try {
    const { title, author, isbn, category, copies } = req.body;

    const existingBook = await Book.findOne({ isbn });
    if (existingBook) {
      return res.status(400).json({ message: "Yeh ISBN already exist karta hai" });
    }

    const book = await Book.create({
      title,
      author,
      isbn,
      category,
      copies,
      available: copies,
    });

    res.status(201).json(book);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: "Duplicate ISBN" });
    }
    res.status(500).json({ message: "Book add karne me error" });
  }
});

// PUT /api/books/:id - book edit karo
router.put("/:id", protect, async (req, res) => {
  try {
    const { title, author, isbn, category, copies } = req.body;
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({ message: "Book nahi mili" });
    }

    const issuedCount = book.copies - book.available;

    if (copies < issuedCount) {
      return res.status(400).json({
        message: `Copies ${issuedCount} se kam nahi ho sakti (currently issued)`,
      });
    }

    book.title = title;
    book.author = author;
    book.isbn = isbn;
    book.category = category;
    book.copies = copies;
    book.available = copies - issuedCount;

    await book.save();

    // Issue records me title update karo
    await Issue.updateMany(
      { bookId: book._id },
      { bookTitle: title }
    );

    res.json(book);
  } catch (error) {
    res.status(500).json({ message: "Book update karne me error" });
  }
});

// DELETE /api/books/:id - book delete karo
router.delete("/:id", protect, async (req, res) => {
  try {
    const hasActiveIssue = await Issue.findOne({
      bookId: req.params.id,
      status: "Issued",
    });

    if (hasActiveIssue) {
      return res.status(400).json({
        message: "Yeh book abhi issued hai, delete nahi ho sakti",
      });
    }

    await Book.findByIdAndDelete(req.params.id);
    res.json({ message: "Book delete ho gayi" });
  } catch (error) {
    res.status(500).json({ message: "Book delete karne me error" });
  }
});

module.exports = router;
