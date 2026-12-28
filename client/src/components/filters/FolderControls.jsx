import { useState } from "react";
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from "@headlessui/react";
import { MdAdd, MdDelete, MdDriveFileMove, MdFolderOpen } from "react-icons/md";
import toast from "react-hot-toast";
import { deleteFolder, moveUrls, saveFolder } from "../../services/folderService";
import FolderView from "../card/FolderView";

const control = "cursor-pointer transition duration-300 rounded-lg text-sm border border-zinc-200 px-4 py-2 hover:bg-gray-100 dark:border-zinc-700 dark:hover:bg-white/5";
const accent = "text-sky-600 dark:text-blue-400";

function FolderControls({ folders, setFolders, folderId, onSelect, urls, setUrls, selectedIds, onClear, onDeleteUrls }) {
    const [isOpen, setIsOpen] = useState(false);
    const [action, setAction] = useState("");
    const [actionFolder, setActionFolder] = useState(null);
    const [name, setName] = useState("");
    const [destination, setDestination] = useState("");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const active = folders.find(folder => folder._id === folderId);
    const counts = new Map();
    for (const url of urls) {
        const id = url.folder || "unfiled";
        counts.set(id, (counts.get(id) || 0) + 1);
    }
    const destinations = [{ _id: "unfiled", name: "Unfiled" }, ...folders];
    const filters = [
        { _id: "all", name: "All URLs", count: urls.length },
        { _id: "unfiled", name: "Unfiled", count: counts.get("unfiled") || 0 }
    ];
    const needsName = action === "create" || action === "rename" || (action === "move" && destination === "new");
    const titles = { create: "New folder", rename: "Rename folder", delete: "Delete folder", move: "Move to folder" };

    function open(nextAction, folder = null) {
        setIsOpen(true);
        setAction(nextAction);
        setActionFolder(folder);
        setError("");
        setName(nextAction === "rename" ? folder.name : "");
        setDestination(folders.length ? "" : "new");
    }

    async function submit(event) {
        event.preventDefault();
        if (saving) return;
        setSaving(true);
        setError("");
        try {
            let target = destination;
            if (needsName) {
                const folder = await saveFolder(name.trim(), actionFolder?._id);
                setFolders(prev => [...prev.filter(item => item._id !== folder._id), folder]
                    .sort((a, b) => a.name.localeCompare(b.name)));
                target = folder._id;
                // If moving fails, retry with the folder that was just created.
                setDestination(target);
            }
            if (action === "move") {
                const ids = new Set(selectedIds);
                const folder = target === "unfiled" ? null : target;
                await moveUrls(selectedIds, folder);
                setUrls(prev => prev.map(url => ids.has(url._id) ? { ...url, folder } : url));
                onClear();
                toast.success(ids.size === 1 ? "URL moved!" : "URLs moved!");
            } else if (action === "delete") {
                const id = actionFolder._id;
                await deleteFolder(id);
                setFolders(prev => prev.filter(item => item._id !== id));
                setUrls(prev => prev.map(url => url.folder === id ? { ...url, folder: null } : url));
                if (folderId === id) onSelect("all");
                toast.success("Folder deleted. URLs kept in Unfiled.");
            } else {
                if (action === "create") onSelect(target);
                toast.success(action === "create" ? "Folder created!" : "Folder renamed!");
            }
            setIsOpen(false);
        } catch (err) {
            setError(err.response?.data?.error || "Could not save changes. Please try again.");
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="mx-auto mb-3 w-full lg:w-5/6">
            <FolderView folders={folders} active={active} counts={counts} onSelect={onSelect} onAction={open} />
            {!active && (
                <div role="group" aria-label="URL filters" className="flex gap-5 border-b border-zinc-200 dark:border-zinc-800">
                    {filters.map(filter => (
                        <button key={filter._id} aria-pressed={folderId === filter._id} onClick={() => onSelect(filter._id)}
                            className={`flex cursor-pointer items-center gap-2 border-b-2 py-2 text-sm font-medium transition ${folderId === filter._id
                                ? "border-sky-500 text-sky-400 dark:border-blue-500 dark:text-blue-400"
                                : "border-transparent text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white"}`}>
                            {filter.name} <span className="text-xs">{filter.count}</span>
                        </button>
                    ))}
                </div>
            )}
            {selectedIds.length > 0 && (
                <div className="mt-3 flex flex-wrap justify-end gap-2 text-sm font-medium text-white">
                    <button onClick={() => open("move")} className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 hover:bg-sky-700 dark:bg-blue-600 dark:hover:bg-blue-700">
                        <MdDriveFileMove className="text-lg" /> Move ({selectedIds.length})
                    </button>
                    <button onClick={onDeleteUrls} className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-red-500 px-3 py-1.5 hover:bg-red-400">
                        <MdDelete className="text-lg" /> Delete ({selectedIds.length})
                    </button>
                </div>
            )}
            <Dialog open={isOpen} onClose={() => !saving && setIsOpen(false)} transition className="relative z-20">
                <DialogBackdrop className="fixed inset-0 backdrop-blur-sm" />
                <div className="fixed inset-0 flex justify-center overflow-y-auto p-4">
                    <DialogPanel
                        as="form"
                        onSubmit={submit}
                        transition
                        className="my-auto w-full max-w-md space-y-4 rounded-xl bg-white p-6 shadow-xl dark:bg-[#181E29] duration-300 ease-out data-closed:transform-[scale(95%)] data-closed:opacity-0 motion-reduce:transition-none"
                    >
                        <DialogTitle className="flex items-center gap-2 text-base font-medium">
                            <MdFolderOpen className={`text-xl ${accent}`} /> {titles[action]}
                        </DialogTitle>
                        {action === "delete" && (
                            <p className="break-words text-sm text-gray-600 dark:text-gray-300">
                                Delete “{actionFolder?.name}”? Its URLs will move to Unfiled and keep working.
                            </p>
                        )}
                        {action === "move" && (
                            <fieldset aria-label="Destination" disabled={saving} className="max-h-[35vh] overflow-y-auto rounded-lg border border-zinc-200 p-1 dark:border-zinc-700">
                                {[{ _id: "new", name: "New folder" }, ...destinations].filter(item => item._id !== folderId).map(item => (
                                    <label key={item._id} className="flex cursor-pointer items-center gap-2 rounded-md p-2 text-sm hover:bg-zinc-100 has-checked:bg-sky-50 dark:hover:bg-white/5 dark:has-checked:bg-blue-500/10">
                                        {item._id === "new" ? <MdAdd className={accent} /> : <MdFolderOpen className={accent} />}
                                        <span className="min-w-0 flex-1 break-words">{item.name}</span>
                                        <input type="radio" name="destination" checked={destination === item._id} onChange={() => setDestination(item._id)} className="accent-sky-600 dark:accent-blue-500" />
                                    </label>
                                ))}
                            </fieldset>
                        )}
                        {needsName && (
                            <input data-autofocus required maxLength={60} aria-label="Folder name" placeholder="Folder name"
                                value={name} onChange={event => setName(event.target.value)}
                                className="w-full rounded-md border border-zinc-200 bg-white p-2 text-sm outline-none focus:border-sky-400 dark:border-zinc-700 dark:bg-[#181E29] dark:focus:border-blue-500" />
                        )}
                        {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
                        <div className="flex justify-end gap-2">
                            <button type="button" disabled={saving} onClick={() => setIsOpen(false)} className={control}>Cancel</button>
                            <button type="submit" disabled={saving || (needsName && !name.trim()) || (action === "move" && !destination)}
                                className={`cursor-pointer rounded-lg px-4 text-sm font-medium text-white transition duration-300 disabled:cursor-not-allowed disabled:opacity-50 ${action === "delete" ? "bg-red-500 hover:bg-red-600" : "bg-sky-400 hover:bg-sky-500 dark:bg-blue-500 dark:hover:bg-blue-600"}`}>
                                {saving ? "Saving..." : { create: "Create", rename: "Rename", delete: "Delete", move: "Move" }[action]}
                            </button>
                        </div>
                    </DialogPanel>
                </div>
            </Dialog>
        </div>
    );
}

export default FolderControls;
