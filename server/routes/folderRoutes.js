import mongoose from "mongoose";
import { auth } from "../middlewares/auth.js";
import { validateFolder } from "../middlewares/folder.js";
import Folder from "../models/Folder.js";
import Url from "../models/Url.js";

const listFolders = async (req, res) => {
    try {
        const folders = await Folder.find({ user: req.user.id }, "name")
            .collation({ locale: "en", strength: 2 }).sort({ name: 1 });
        res.json(folders);
    } catch {
        res.status(500).json({ error: "Failed to load folders." });
    }
};

const saveFolder = async (req, res) => {
    const { id } = req.params;
    const user = req.user.id;
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    if (!name || name.length > 60) {
        return res.status(400).json({ error: "Enter a folder name of 1–60 characters." });
    }
    if (/^(all urls|unfiled)$/i.test(name)) {
        return res.status(400).json({ error: "That folder name is reserved." });
    }
    if (id && !mongoose.isObjectIdOrHexString(id)) {
        return res.status(400).json({ error: "Invalid folder ID." });
    }
    try {
        const folder = id
            ? await Folder.findOneAndUpdate({ _id: id, user }, { name }, { new: true })
            : await Folder.create({ user, name });
        if (!folder) return res.status(404).json({ error: "Folder not found." });
        res.status(id ? 200 : 201).json({ _id: folder._id, name: folder.name });
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({ error: "You already have a folder with that name." });
        }
        res.status(500).json({ error: "Failed to save folder." });
    }
};

const deleteFolder = async (req, res) => {
    const { id } = req.params;
    const user = req.user.id;
    if (!mongoose.isObjectIdOrHexString(id)) {
        return res.status(400).json({ error: "Invalid folder ID." });
    }
    try {
        const folder = await Folder.findOneAndDelete({ _id: id, user });
        if (!folder) return res.status(404).json({ error: "Folder not found." });
        await Url.updateMany({ user, folder: id }, { $set: { folder: null } });
        res.sendStatus(204);
    } catch {
        res.status(500).json({ error: "Failed to delete folder." });
    }
};

const moveUrls = async (req, res) => {
    const { ids, folderId } = req.body ?? {};
    if (folderId === undefined || !Array.isArray(ids) || !ids.length ||
        !ids.every(id => mongoose.isObjectIdOrHexString(id))) {
        return res.status(400).json({ error: "Select URLs and a destination." });
    }
    try {
        const filter = { user: req.user.id, _id: { $in: ids } };
        if (await Url.countDocuments(filter) !== new Set(ids).size) {
            return res.status(404).json({ error: "One or more URLs were not found." });
        }
        await Url.updateMany(filter, { $set: { folder: folderId } });
        res.sendStatus(204);
    } catch {
        res.status(500).json({ error: "Failed to move URLs." });
    }
};

export const folderRoutes = (app) => {
    app.get("/api/folders", auth, listFolders);
    app.post("/api/folders", auth, saveFolder);
    app.patch("/api/folders/:id", auth, saveFolder);
    app.delete("/api/folders/:id", auth, deleteFolder);
    app.patch("/api/urls/folder", auth, validateFolder, moveUrls);
};
