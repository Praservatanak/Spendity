import Wallet from "../models/Wallet.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";

export const createWallet = asyncHandler(async (req, res) => {
  const { name, type, openingBalance } = req.body;

  const wallet = await Wallet.create({
    user: req.user._id,
    name,
    type,
    openingBalance,
  });

  res.status(201).json({ success: true, data: wallet });
});

export const getWallets = asyncHandler(async (req, res) => {
  const wallets = await Wallet.find({ user: req.user._id }).sort({
    createdAt: 1,
  });

  res.status(200).json({ success: true, data: wallets });
});

export const updateWallet = asyncHandler(async (req, res) => {
  const { name, type } = req.body ?? {};

  const wallet = await Wallet.findOne({
    _id: req.params.id,
    user: req.user._id,
  });
  if (!wallet) {
    throw ApiError.notFound("Wallet not found");
  }

  if (name !== undefined) wallet.name = name;
  if (type !== undefined) wallet.type = type;

  await wallet.save();

  res.status(200).json({
    success: true,
    message: "Wallet updated successfully",
    data: wallet,
  });
});

export const deleteWallet = asyncHandler(async (req, res) => {
  const wallet = await Wallet.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });
  if (!wallet) {
    throw ApiError.notFound("Wallet not found");
  }

  res.status(200).json({
    success: true,
    message: "Wallet deleted successfully",
    data: wallet,
  });
});
