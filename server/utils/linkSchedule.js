// The saved status is the owner's switch. The time window can restrict it but
// must never override a manual pause, even when the scheduled start arrives.
export function effectiveStatus(url, now = Date.now()) {
    if (url.status === "inactive" || (url.startsAt && url.startsAt > now) ||
        (url.expiresAt && url.expiresAt <= now)) return "inactive";
    return "active";
}

export function applySchedule(url, input, now = Date.now()) {
    for (const field of ["startsAt", "expiresAt"]) {
        const value = input[field];
        if (value === undefined) continue;
        if (value === null) {
            url[field] = null;
            continue;
        }
        if (typeof value !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d{1,3})?)?(?:Z|[+-]\d\d:\d\d)$/.test(value) ||
            !Number.isFinite(Date.parse(value)) ||
            new Date(value.slice(0, 10)).toISOString().slice(0, 10) !== value.slice(0, 10)) {
            return "Enter a valid date and time with a time zone.";
        }
        const date = new Date(value);
        if (date.getTime() === url[field]?.getTime()) continue;
        if (date <= now) {
            return field === "startsAt" ? "Start time must be in the future." : "Expiration must be in the future.";
        }
        url[field] = date;
    }
    if (url.startsAt && url.expiresAt && url.expiresAt <= url.startsAt) {
        return "Expiration must be after the start time.";
    }
}
