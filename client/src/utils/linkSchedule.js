export function linkState(url, now = Date.now()) {
    if (url.expiresAt && Date.parse(url.expiresAt) <= now) return "Expired";
    if ((url.manualStatus ?? url.status) === "inactive") return "Inactive";
    if (url.startsAt && Date.parse(url.startsAt) > now) return "Scheduled";
    return "Active";
}

export function countdown(iso, now) {
    const seconds = Math.max(0, Math.ceil((Date.parse(iso) - now) / 1000));
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    if (hours >= 24) return `${Math.floor(hours / 24)}d ${hours % 24}h`;
    if (hours) return `${hours}h ${minutes % 60}m`;
    return minutes ? `${minutes}m ${seconds % 60}s` : `${seconds}s`;
}

export function localTime(iso) {
    if (!iso) return "";
    const date = new Date(iso);
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

// Omit unchanged values so editing tags or folders never rewrites a past date.
export function scheduleChanges(values, original = {}, now = Date.now()) {
    const changes = {};
    for (const field of ["startsAt", "expiresAt"]) {
        const value = values[field];
        if (value === localTime(original[field])) continue;
        if (!value) {
            changes[field] = null;
            continue;
        }
        const date = new Date(value);
        if (!Number.isFinite(date.getTime()) || localTime(date) !== value) {
            throw new Error("Choose a valid local date and time.");
        }
        if (date.getTime() <= now) {
            throw new Error(field === "startsAt" ? "Start time must be in the future." : "Expiration must be in the future.");
        }
        changes[field] = date.toISOString();
    }
    const { startsAt, expiresAt } = { ...original, ...changes };
    if (startsAt && expiresAt && Date.parse(expiresAt) <= Date.parse(startsAt)) {
        throw new Error("Expiration must be after the start time.");
    }
    return changes;
}
