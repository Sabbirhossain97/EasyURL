import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import express from "express";
import useragent from "express-useragent";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import Folder from "../models/Folder.js";
import Url from "../models/Url.js";
import { urlRoutes } from "../routes/urlRoutes.js";
import { applySchedule, effectiveStatus } from "../utils/linkSchedule.js";

test("start is inclusive, expiration exclusive, and manual pause takes priority", () => {
    const url = { status: "active" };
    const now = Date.parse("2030-01-01T00:00:00Z");
    const startsAt = "2030-01-01T07:00:00+06:00";
    const expiresAt = "2030-01-01T02:00:00Z";
    assert.equal(applySchedule(url, { startsAt, expiresAt }, now), undefined);
    assert.equal(effectiveStatus(url, now), "inactive");
    assert.equal(effectiveStatus(url, Date.parse(startsAt)), "active");
    assert.equal(effectiveStatus(url, Date.parse(expiresAt)), "inactive");
    assert.equal(effectiveStatus({ ...url, status: "inactive" }, Date.parse(startsAt)), "inactive");
    assert.ok(applySchedule({}, { startsAt: expiresAt, expiresAt: startsAt }, now));
    for (const invalid of [false, "", "2030-02-30T00:00:00Z", "2030-01-01T09:00", "2020-01-01T00:00:00Z"]) {
        assert.ok(applySchedule({}, { expiresAt: invalid }, now));
    }
});

test("schedules guard redirects and analytics, and can be edited with a folder move", async t => {
    process.env.JWT_SECRET = randomUUID();
    process.env.BASE_URL = "http://localhost";
    process.env.FRONTEND_URL = "http://localhost:5173";
    await mongoose.connect(`mongodb://127.0.0.1:27017/easyurl_test_${randomUUID()}`, { serverSelectionTimeoutMS: 3000 });
    t.after(async () => {
        await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
    });
    const app = express();
    app.use(express.json(), useragent.express());
    urlRoutes(app);
    const server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    t.after(() => server.close());
    const base = `http://127.0.0.1:${server.address().port}`;
    const user = new mongoose.Types.ObjectId();
    const token = jwt.sign({ id: String(user) }, process.env.JWT_SECRET);
    const request = globalThis.fetch;
    // Stub only the server's external geolocation lookup.
    t.mock.method(globalThis, "fetch", async () => Response.json({ country_name: "Test" }));
    async function api(method, path, body, status = 200) {
        const response = await request(`${base}/api/shorten/${path}`, {
            method, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
            body: JSON.stringify(body)
        });
        const data = await response.json();
        assert.equal(response.status, status, data.error);
        return data;
    }
    async function redirect(path, expected) {
        const response = await request(`${base}/${path}`, { redirect: "manual" });
        assert.equal(response.status, 302);
        assert.equal(response.headers.get("location"), expected);
    }

    const originalUrl = "https://example.org/launch";
    const startsAt = new Date(Date.now() + 3600000).toISOString();
    const expiresAt = new Date(Date.now() + 7200000).toISOString();
    await api("POST", "create-url", { originalUrl, startsAt }, 400);
    await api("POST", "create-url", { originalUrl, expiresAt }, 400);
    const { shortId } = await api("POST", "create-url", { originalUrl });
    const [created] = await api("GET", "urls");
    assert.equal(created.status, "active");
    assert.equal(created.startsAt, null);
    assert.equal(created.expiresAt, null);
    await api("PATCH", shortId, { expiresAt: startsAt, startsAt: expiresAt }, 400);
    await api("PATCH", shortId, { startsAt, expiresAt });
    const folder = await Folder.create({ user, name: "Work" });
    const other = await Folder.create({ user: new mongoose.Types.ObjectId(), name: "Private" });
    await api("PATCH", shortId, { folderId: other.id }, 404);
    await api("PATCH", shortId, { folderId: folder.id, customName: "launch" });
    const [scheduled] = await api("GET", "urls");
    assert.equal(scheduled.status, "inactive");
    assert.equal(scheduled.manualStatus, "active");
    assert.equal(scheduled.startsAt, startsAt);
    assert.equal(scheduled.folder, folder.id);
    const inactive = `${process.env.FRONTEND_URL}/inactive`;
    await redirect(`${shortId}?source=qr`, `${inactive}?reason=scheduled`);
    await redirect("launch", `${inactive}?reason=scheduled`);
    const past = new Date(Date.now() - 3600000);
    await Url.updateOne({ shortId }, { startsAt: past });
    await redirect("launch", originalUrl);
    await Url.updateOne({ shortId }, { expiresAt: new Date(Date.now() - 1000) });
    await redirect(`${shortId}?source=qr`, `${inactive}?reason=expired`);
    await redirect("launch", `${inactive}?reason=expired`);
    const [expired] = await api("GET", "urls");
    assert.equal(expired.status, "inactive");
    assert.equal(expired.clickCount, 1);
    assert.equal(expired.qr.scans, 0);
    await api("PATCH", shortId, { expiresAt: null, folderId: null, activeStatus: "inactive" });
    await redirect(shortId, inactive);
    const { updatedUrl: [updated] } = await api("PATCH", shortId, { activeStatus: "active" });
    assert.equal(updated.status, "active");
    assert.equal(updated.folder, null);
    assert.equal(updated.expiresAt, null);
    assert.equal(updated.startsAt, past.toISOString());
});
