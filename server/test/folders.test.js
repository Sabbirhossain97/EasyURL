import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import express from "express";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import Folder from "../models/Folder.js";
import { folderRoutes } from "../routes/folderRoutes.js";
import { urlRoutes } from "../routes/urlRoutes.js";

// Run with `node --test` against a local MongoDB, never the application's database.
test("folder lifecycle, ownership and URL membership", async t => {
    process.env.JWT_SECRET = randomUUID();
    process.env.BASE_URL = "http://localhost";
    await mongoose.connect(`mongodb://127.0.0.1:27017/easyurl_test_${randomUUID()}`, {
        serverSelectionTimeoutMS: 3000
    });
    t.after(async () => {
        await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
    });
    await Folder.init();
    const app = express();
    app.use(express.json());
    folderRoutes(app);
    urlRoutes(app);
    const server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    t.after(() => server.close());

    const client = () => {
        const token = jwt.sign({ id: new mongoose.Types.ObjectId().toString() }, process.env.JWT_SECRET);
        return async (method, path, body, status = 200) => {
            const response = await fetch(`http://127.0.0.1:${server.address().port}/api/${path}`, {
                method,
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
                body: JSON.stringify(body)
            });
            const result = status === 204 ? undefined : await response.json();
            assert.equal(response.status, status, `${method} ${path}: ${result?.error || response.status}`);
            return result;
        };
    };
    const owner = client();
    const other = client();
    const list = () => owner("GET", "shorten/urls");

    await owner("POST", "folders", { name: "   " }, 400);
    const folder = await owner("POST", "folders", { name: " Work " }, 201);
    assert.equal(folder.name, "Work");
    await owner("POST", "folders", { name: "WORK" }, 409);
    assert.deepEqual(await other("GET", "folders"), []);
    await other("POST", "folders", { name: "Work" }, 201);
    await other("PATCH", `folders/${folder._id}`, { name: "Private" }, 404);
    await other("DELETE", `folders/${folder._id}`, undefined, 404);

    const originalUrl = "https://example.org/start";
    const folderId = folder._id;
    await other("POST", "shorten/create-url", { originalUrl, folderId }, 404);
    await owner("POST", "shorten/create-url", { originalUrl, folderId });
    await owner("POST", "shorten/create-url", { originalUrl: "https://example.org/second" });
    const urls = await list();
    assert.equal(urls.find(url => url.longUrl === originalUrl).folder, folderId);
    assert.equal(urls.find(url => url.longUrl !== originalUrl).folder, null);
    const ids = urls.map(url => url._id);
    await other("PATCH", "urls/folder", { ids, folderId: null }, 404);
    await owner("PATCH", "urls/folder", { ids, folderId: "invalid" }, 400);
    await owner("PATCH", "urls/folder", { ids, folderId }, 204);
    await owner("PATCH", `folders/${folderId}`, { name: "Projects" });
    assert.equal((await owner("GET", "folders"))[0].name, "Projects");
    assert.ok((await list()).every(url => url.folder === folderId));
    await owner("PATCH", "urls/folder", { ids: [ids[0]], folderId: null }, 204);
    assert.equal((await list()).filter(url => url.folder === null).length, 1);
    await owner("DELETE", `folders/${folderId}`, undefined, 204);
    assert.deepEqual(await owner("GET", "folders"), []);
    const remaining = await list();
    assert.equal(remaining.length, 2);
    assert.ok(remaining.every(url => url.folder === null && ids.includes(url._id)));
});
