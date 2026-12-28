import mongoose from "mongoose";
import { effectiveStatus } from "../utils/linkSchedule.js";

const urlSchema = new mongoose.Schema({
    longUrl: {
        type: String,
        required: true
    },
    shortUrl: {
        type: String,
        required: true
    },
    qr: {
        url: {
            type: String,
            required: true
        },
        code: {
            type: String
        },
        scans: {
            type: Number,
            default: 0
        }
    },
    status: {
        type: String,
        enum: ['active', 'inactive'],
        default: 'active'
    },
    startsAt: { type: Date, default: null },
    expiresAt: { type: Date, default: null },
    shortId: {
        type: String,
        required: true,
    },
    customName: {
        type: String,
    },
    tags: {
        type: [String],
        default: []
    },
    folder: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Folder',
        default: null
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    },
    clickCount: {
        type: Number,
        default: 0
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
})

urlSchema.set("toJSON", {
    transform(doc, result) {
        result.manualStatus = doc.status;
        result.status = effectiveStatus(doc);
        return result;
    }
});

urlSchema.index({ user: 1, shortId: 1 }, { unique: true })
urlSchema.index({ shortId: 1 });
urlSchema.index({ customName: 1 });
urlSchema.index({ status: 1 });

const Url = mongoose.model("Url", urlSchema);

export default Url;