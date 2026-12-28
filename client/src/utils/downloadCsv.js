import { linkState } from "./linkSchedule.js";

function cell(value) {
    let text = String(value ?? "");
    // CSV quoting alone doesn't stop spreadsheet apps from evaluating formulas.
    if (/^\s*[=+\-@]|^[\t\r\n]/.test(text)) text = "'" + text;
    return `"${text.replaceAll('"', '""')}"`;
}

export function linksCsv(urls, now = Date.now()) {
    const rows = [
        ["Short URL", "Original URL", "Custom name", "Folder", "Tags", "Status", "Clicks", "QR scans",
            "Starts at (UTC)", "Expires at (UTC)", "Created at (UTC)", "Updated at (UTC)"],
        ...urls.map(url => [
            url.shortUrl, url.longUrl, url.customName, url.folderName || "Unfiled", url.tags?.join("; "),
            linkState(url, now), url.clickCount ?? 0, url.qr?.scans ?? 0,
            url.startsAt, url.expiresAt, url.createdAt, url.updatedAt
        ])
    ];
    return rows.map(row => row.map(cell).join(",")).join("\r\n");
}

export function downloadCsv(urls) {
    const blob = new Blob(["\uFEFF", linksCsv(urls)], { type: "text/csv;charset=utf-8" });
    const anchor = document.createElement("a");
    anchor.href = URL.createObjectURL(blob);
    anchor.download = `easyurl-links-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(anchor.href), 1000);
}
