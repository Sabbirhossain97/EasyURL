import mongoose from "mongoose";

const folderSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, trim: true, maxlength: 60 }
});

folderSchema.index({ user: 1, name: 1 }, {
    unique: true,
    collation: { locale: "en", strength: 2 }
});

export default mongoose.model("Folder", folderSchema);
