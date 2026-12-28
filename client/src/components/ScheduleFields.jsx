import { MdClose } from "react-icons/md";

const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;

export default function ScheduleFields({ values, onChange }) {
    return (
        <fieldset className="min-w-0">
            <legend className="mb-2 text-sm font-medium">Link schedule <span className="text-xs font-normal text-gray-500 dark:text-gray-400">· {zone}</span></legend>
            <div className="grid gap-3 sm:grid-cols-2">
                {[["startsAt", "Starts at"], ["expiresAt", "Expires at"]].map(([field, label]) => (
                    <div key={field} className="min-w-0">
                        <div className="mb-1 flex items-center justify-between text-xs text-gray-600 dark:text-gray-300">
                            <span>{label}</span>
                            {values[field] && (
                                <button type="button" aria-label={`Clear ${label}`} onClick={() => onChange({ ...values, [field]: "" })}
                                    className="flex cursor-pointer items-center gap-0.5 text-sky-700 hover:underline dark:text-blue-400">
                                    <MdClose /> Clear
                                </button>
                            )}
                        </div>
                        <input type="datetime-local" aria-label={label} value={values[field]}
                            onChange={event => onChange({ ...values, [field]: event.target.value })}
                            className="h-10 w-full min-w-0 rounded-lg border border-zinc-200 bg-white px-2 text-sm outline-none focus:border-sky-400 dark:border-zinc-700 dark:bg-[#181E29] dark:focus:border-blue-500 dark:[color-scheme:dark]" />
                    </div>
                ))}
            </div>
        </fieldset>
    );
}
