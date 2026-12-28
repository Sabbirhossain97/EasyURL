import { MdOutlineSchedule } from "react-icons/md";
import useLinkTime from "../hooks/useLinkTime";
import { countdown, linkState } from "../utils/linkSchedule";

export default function LinkStatus({ url, showStatus = true, showCountdown = true }) {
    const now = useLinkTime(url);
    const state = linkState(url, now);
    const scheduled = state === "Scheduled";
    const deadline = scheduled ? url.startsAt : url.expiresAt;
    const color = state === "Active" ? "bg-green-500" : scheduled ? "bg-sky-500" : "bg-red-500";

    return (
        <>
            {showStatus && (
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    <span className={`relative size-2 rounded-full ${color}`}>
                        {state === "Active" && <span className="absolute inset-0 animate-ping rounded-full bg-green-500 opacity-75" />}
                    </span>
                    {state}
                </span>
            )}
            {showCountdown && deadline && (
                <span title={new Date(deadline).toLocaleString()}
                    className={`mt-1 flex items-center gap-1 whitespace-nowrap text-xs tabular-nums ${
                        state === "Expired" ? "text-red-600 dark:text-red-400" :
                        scheduled ? "text-sky-700 dark:text-blue-400" : "text-amber-700 dark:text-amber-400"}`}>
                    <MdOutlineSchedule className="shrink-0" />
                    {state === "Expired" ? `Expired ${new Date(deadline).toLocaleDateString()}` :
                        `${scheduled ? "Starts" : "Expires"} in ${countdown(deadline, now)}`}
                </span>
            )}
        </>
    );
}
