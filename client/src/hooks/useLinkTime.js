import { useSyncExternalStore } from "react";

// One clock for all visible countdowns; ordinary links don't subscribe.
const listeners = new Set();
let timer;
function subscribe(listener) {
    listeners.add(listener);
    if (listeners.size === 1) {
        timer = setInterval(() => listeners.forEach(update => update()), 1000);
    }
    return () => {
        listeners.delete(listener);
        if (!listeners.size) clearInterval(timer);
    };
}

const idle = () => () => {};
const readTime = () => Math.floor(Date.now() / 1000) * 1000;

export default function useLinkTime(url) {
    const now = readTime();
    const ticking = Date.parse(url.startsAt) > now || Date.parse(url.expiresAt) > now;
    return useSyncExternalStore(ticking ? subscribe : idle, readTime);
}
