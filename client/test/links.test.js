import assert from "node:assert/strict";
import test from "node:test";
import { countdown, linkState, localTime, scheduleChanges } from "../src/utils/linkSchedule.js";
import { linksCsv } from "../src/utils/downloadCsv.js";

test("local dates round-trip, clear explicitly and preserve historical values", () => {
    const values = { startsAt: "2031-02-01T09:00", expiresAt: "2031-02-01T10:00" };
    const schedule = scheduleChanges(values, {}, 0);
    assert.equal(localTime(schedule.startsAt), values.startsAt);
    assert.equal(localTime(schedule.expiresAt), values.expiresAt);
    assert.deepEqual(scheduleChanges(values, schedule, Date.parse(schedule.expiresAt)), {});
    assert.deepEqual(scheduleChanges({ ...values, expiresAt: "" }, schedule), { expiresAt: null });
    assert.throws(() => scheduleChanges({ ...values, expiresAt: values.startsAt }, {}, 0), /after/);
});

test("countdown switches from scheduled to active to expired without a refetch", () => {
    const url = { startsAt: "2030-01-01T01:00:00Z", expiresAt: "2030-01-01T02:00:00Z", manualStatus: "active", status: "inactive" };
    assert.equal(linkState(url, Date.parse(url.startsAt) - 1), "Scheduled");
    assert.equal(linkState(url, Date.parse(url.startsAt)), "Active");
    assert.equal(countdown(url.expiresAt, Date.parse(url.expiresAt) - 61000), "1m 1s");
    assert.equal(linkState(url, Date.parse(url.expiresAt)), "Expired");
});

test("CSV quotes multiline values, neutralizes formulas and uses the effective status", () => {
    const csv = linksCsv([{
        shortUrl: "https://short.test/a", longUrl: 'https://example.org/a,b?q="one"',
        folderName: "Work\nLinks", tags: ["=1+1", "café"], expiresAt: "2020-01-01T00:00:00Z",
        qr: { scans: 3, code: "hidden" }, clickCount: 5
    }], Date.parse("2021-01-01T00:00:00Z"));
    assert.ok(csv.includes('\r\n"https://short.test/a","https://example.org/a,b?q=""one"""'));
    assert.ok(csv.includes(`"Work\nLinks","'=1+1; café","Expired","5","3"`));
    assert.ok(!csv.includes("hidden"));
});
