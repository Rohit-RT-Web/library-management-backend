const mongoose = require("mongoose");

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Book title is required"],
      trim: true,
    },
    author: {
      type: String,
      required: [true, "Author name is required"],
      trim: true,
    },
    isbn: {
      type: String,
      required: [true, "ISBN is required"],
      unique: true,
      trim: true,
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
    },
    copies: {
      type: Number,
      required: true,
      min: [1, "At least 1 copy required"],
    },
    available: {
      type: Number,
      default: function () {
        return this.copies;
      },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Book", bookSchema);
