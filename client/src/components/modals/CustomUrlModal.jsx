import { useState } from 'react'
import { Dialog, DialogPanel, DialogBackdrop, DialogTitle } from '@headlessui/react'
import { Spinner } from '../svg/SVG';
import ScheduleFields from '../ScheduleFields';
import { localTime, scheduleChanges } from '../../utils/linkSchedule';
import { customizeUrl } from '../../services/urlService';
import { IoMdClose } from "react-icons/io";
import toast from 'react-hot-toast';
import { TagsInput } from "react-tag-input-component";

const field = "mt-1.5 h-10 w-full min-w-0 rounded-lg border border-zinc-200 bg-white px-2 text-sm font-normal outline-none transition focus:border-sky-400 dark:border-zinc-700 dark:bg-[#181E29] dark:focus:border-blue-500";

function CustomUrlModal({ url, folders, sort, onClose, onSaved }) {
    const [name, setName] = useState(url.customName || "");
    const [status, setStatus] = useState(url.manualStatus ?? url.status);
    const [folderId, setFolderId] = useState(url.folder || "");
    const [tags, setTags] = useState(url.tags || []);
    const [schedule, setSchedule] = useState({
        startsAt: localTime(url.startsAt),
        expiresAt: localTime(url.expiresAt)
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const save = async (event) => {
        event.preventDefault();
        if (loading) return;
        setLoading(true);
        setError("");
        try {
            const changes = scheduleChanges(schedule, url);
            if (folderId !== (url.folder || "")) changes.folderId = folderId || null;
            if (status !== (url.manualStatus ?? url.status)) changes.activeStatus = status;
            if (name !== (url.customName || "")) changes.customName = name;
            if (tags !== url.tags) changes.tags = tags;
            const data = await customizeUrl(url.shortId, changes, sort);
            onSaved(data.updatedUrl);
            toast.success("URL customized!", { position: 'bottom-right' });
        } catch (err) {
            setError(err.error || err.message);
            setLoading(false);
        }
    };

    return (
        <Dialog open onClose={() => !loading && onClose()} className="relative z-20">
            <DialogBackdrop className="fixed inset-0 backdrop-blur-sm" />
            <div className="fixed inset-0 flex justify-center overflow-y-auto p-4">
                <DialogPanel as="form" onSubmit={save} className="my-auto w-full min-w-0 max-w-xl space-y-4 rounded-xl bg-white p-5 text-sm shadow-xl dark:bg-[#181E29] sm:p-6">
                    <div className="flex items-center justify-between">
                        <DialogTitle className="text-lg font-semibold">Customize your URL</DialogTitle>
                        <button type="button" aria-label="Close" disabled={loading} onClick={onClose} className="cursor-pointer rounded-md p-1 hover:bg-zinc-100 dark:hover:bg-white/10"><IoMdClose className="size-5" /></button>
                    </div>
                    <label className="block font-medium">
                        Custom name
                        <input className={field} placeholder="Enter your custom name here..." value={name} required={!!url.customName}
                            onChange={event => setName(event.target.value.toLowerCase())} />
                        <span className="mt-1 block text-xs font-normal text-gray-500 dark:text-gray-400">4–30 letters, numbers, hyphens or underscores. Include at least one letter.</span>
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                        <label className="min-w-0 font-medium">Status
                            <select className={field} value={status} onChange={event => setStatus(event.target.value)}>
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                            </select>
                        </label>
                        <label className="min-w-0 font-medium">Move to folder
                            <select className={field} value={folderId} onChange={event => setFolderId(event.target.value)}>
                                <option value="">Unfiled</option>
                                {folders.map(folder => <option key={folder._id} value={folder._id}>{folder.name}</option>)}
                            </select>
                        </label>
                    </div>
                    <div>
                        <ScheduleFields values={schedule} onChange={setSchedule} />
                        {(schedule.startsAt || schedule.expiresAt) && (
                            <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                                {status === "inactive" ? "Inactive links stay paused, even during the schedule." : "The link only works within the scheduled dates."}
                            </p>
                        )}
                    </div>
                    <div>
                        <p className="mb-1.5 font-medium">Tags</p>
                        <TagsInput value={tags} onChange={setTags} placeHolder="Add tags..." classNames={{ tag: "custom-tag", input: "custom-tag-input" }} />
                        <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">Type a tag and press Enter to add it</p>
                    </div>
                    {error && <p role="alert" className="text-red-600 dark:text-red-400">{error}</p>}
                    <div className="flex justify-end gap-2">
                        <button type="button" disabled={loading} onClick={onClose} className="cursor-pointer transition duration-300 rounded-lg border border-zinc-200 px-4 py-2 hover:bg-gray-100 dark:border-zinc-700 dark:hover:bg-white/5">Cancel</button>
                        <button type="submit" disabled={loading} className="flex cursor-pointer items-center transition duration-300 gap-2 rounded-lg bg-sky-400 px-4 py-2 font-medium text-white hover:bg-sky-500 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-700">
                            {loading && <Spinner />} Update
                        </button>
                    </div>
                </DialogPanel>
            </div>
        </Dialog>
    )
}

export default CustomUrlModal