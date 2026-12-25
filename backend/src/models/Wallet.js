import mongoose from "mongoose";

const walletSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxLength: [25, "Wallet name cannot exceed 25 characters"],
    },
    type: {
      type: String,
      required: true,
      enum: ["cash", "bank", "ewallet"],
    },
    openingBalance: {
      type: Number,
      default: 0,
      min: [0, "Opening balance cannot be negative"],
      validate: {
        validator: Number.isInteger,
        message: "Opening balance must be a whole number of cents",
      },
    },
  },
  { timestamps: true },
);

walletSchema.index({ user: 1, name: 1 }, { unique: true });

const Wallet = mongoose.model("Wallet", walletSchema);

export default Wallet;
