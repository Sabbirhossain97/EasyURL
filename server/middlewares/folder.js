import mongoose from "mongoose";
import Folder from "../models/Folder.js";

// Missing on legacy create requests, or explicitly null to move to Unfiled.
export const validateFolder = async (req, res, next) => {
    const { folderId } = req.body ?? {};
    if (folderId == null) return next();
    if (!mongoose.isObjectIdOrHexString(folderId)) {
        return res.status(400).json({ error: "Invalid folder ID." });
    }
    try {
        const exists = await Folder.exists({ _id: folderId, user: req.user.id });
        if (!exists) return res.status(404).json({ error: "Folder not found." });
        next();
    } catch {
        res.status(500).json({ error: "Failed to check folder." });
    }
};
