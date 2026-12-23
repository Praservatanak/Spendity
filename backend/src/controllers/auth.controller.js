import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";

const generateAccessToken = (id) => {
  return jwt.sign(
    {
      sub: id,
    },
    process.env.JWT_ACCESS_SECRET,
    {
      expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || "15m",
    },
  );
};

const generateRefreshToken = (id) => {
  return jwt.sign(
    {
      sub: id,
    },
    process.env.JWT_REFRESH_SECRET,

    {
      expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
    },
  );
};

export const register = asyncHandler(async (req, res) => {
  const { email, password, name } = req.body;
  const existingUser = await User.findOne({ email: email });
  if (existingUser) {
    throw ApiError.badRequest("User already exists");
  }
  const user = await User.create({ email, password, name });
  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);
  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: true });

  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.status(200).json({
    success: true,
    accessToken,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      createdAt: user.createdAt,
    },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email }).select("+password");
  if (!user) {
    throw ApiError.notFound("User not found");
  }
  if (!user.password) {
    throw ApiError.badRequest(
      "This account uses Google or Facebook sign-in. Please use that button.",
    );
  }
  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw ApiError.unauthorized("Password does not match, try again");
  }
  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);
  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: true });

  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.status(200).json({
    success: true,
    accessToken,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      createdAt: user.createdAt,
    },
  });
});
export const logout = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.refreshToken;

  if (refreshToken) {
    try {
      const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

      const user = await User.findById(decoded.sub).select("+refreshToken");

      if (user && (await user.compareRefreshToken(refreshToken))) {
        user.refreshToken = null;
        await user.save();
      }
    } catch (error) {}
  }

  res.clearCookie("refreshToken", {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    path: "/",
  });

  return res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
});

export const refresh = asyncHandler(async (req, res) => {
  if (!req.cookies?.refreshToken) {
    throw ApiError.unauthorized("Refresh token not found");
  }
  const decoded = jwt.verify(
    req.cookies?.refreshToken,
    process.env.JWT_REFRESH_SECRET,
  );
  const user = await User.findById(decoded.sub).select("+refreshToken");

  if (!user || !(await user.compareRefreshToken(req.cookies?.refreshToken))) {
    throw ApiError.unauthorized("Invalid request token");
  }
  const newRefreshToken = generateRefreshToken(user._id);
  const accessToken = generateAccessToken(user._id);
  user.refreshToken = newRefreshToken;
  await user.save({ validateBeforeSave: true });
  res.cookie("refreshToken", newRefreshToken, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.json({
    success: true,
    accessToken,
    message: "New access token created",
  });
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select("+password");

  res.status(200).json({
    success: true,
    data: {
      _id: user._id,
      email: user.email,
      name: user.name,
      avatar: user.avatar,
      createdAt: user.createdAt,
      hasPassword: Boolean(user.password),
    },
  });
});

export const updateMe = asyncHandler(async (req, res) => {
  const { name } = req.body;

  if (typeof name !== "string" || !name.trim()) {
    throw ApiError.badRequest("Valid name is required");
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    {
      $set: {
        name: name.trim(),
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  ).select("name email avatar createdAt");

  if (!user) {
    throw ApiError.notFound("User not found");
  }

  return res.status(200).json({
    success: true,
    message: "Profile updated successfully",
    data: user,
  });
});

export const updatePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select("+password");

  if (!user) {
    return res.status(404).json({
      success: false,
      message: "User not found",
    });
  }

  if (user.password) {
    if (!currentPassword) {
      return res.status(400).json({
        success: false,
        message: "Current password is required",
      });
    }

    if (user.password) {
      const isSame = await user.comparePassword(newPassword);

      if (isSame) {
        return res.status(400).json({
          success: false,
          message: "New password must be different",
        });
      }
    }
    const isMatch = await user.comparePassword(currentPassword);

    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Current password is incorrect",
      });
    }
  }

  if (!newPassword || newPassword.length < 8) {
    return res.status(400).json({
      success: false,
      message: "Password must be at least 8 characters",
    });
  }

  user.password = newPassword;

  await user.save();

  res.status(200).json({
    success: true,
    message: "Password updated successfully",
  });
});
