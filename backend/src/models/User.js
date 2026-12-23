import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      maxlength: [25, "Name cannot exceed 25 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Email is not valid"],
    },
    password: {
      type: String,
      required: [
        function () {
          return !this.googleId && !this.facebookId;
        },
        "Password is required",
      ],
      minlength: [8, "Password must be at least 8 characters"],
      select: false,
    },

    googleId: { type: String, unique: true, sparse: true },
    facebookId: { type: String, unique: true, sparse: true },
    avatar: {
      url: { type: String, default: "" },
      publicId: { type: String },
    },
    currency: { type: String, default: "USD" },
    timezone: { type: String, default: "Asia/Phnom_Penh" },
    refreshToken: { type: String, select: false },
  },
  { timestamps: true },
);

const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

userSchema.pre("save", async function () {
  if (this.isModified("password") && this.password) {
    this.password = await bcrypt.hash(this.password, 12);
  }
  if (this.isModified("refreshToken") && this.refreshToken) {
    this.refreshToken = hashToken(this.refreshToken);
  }
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.compareRefreshToken = function (candidateToken) {
  return (
    Boolean(this.refreshToken) &&
    hashToken(candidateToken) === this.refreshToken
  );
};

const User = mongoose.model("User", userSchema);
export default User;
