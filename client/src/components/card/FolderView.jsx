import { useLayoutEffect, useRef, useState } from "react";
import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import { MdChevronRight, MdDeleteOutline, MdExpandMore, MdFolderOpen, MdMoreVert, MdOutlineCreateNewFolder, MdOutlineEdit, MdSearch } from "react-icons/md";

function FolderMenu({ folder, onAction }) {
    return (
        <Menu>
            <MenuButton aria-label={`Actions for ${folder.name}`} className="relative flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-gray-500 hover:bg-zinc-100 focus-visible:outline-sky-500 data-open:bg-zinc-100 dark:text-gray-300 dark:hover:bg-white/10 dark:data-open:bg-white/10">
                <MdMoreVert className="size-5" />
            </MenuButton>
            <MenuItems anchor="bottom end" transition className="z-30 w-36 rounded-xl transition duration-200 ease-out data-closed:scale-95 data-closed:opacity-0 border border-zinc-200 bg-white p-1 text-sm shadow-xl [--anchor-gap:4px] focus:outline-none dark:border-zinc-700 dark:bg-[#181E29]">
                <MenuItem>
                    <button onClick={() => onAction("rename", folder)} className="flex w-full transition duration-300 cursor-pointer items-center gap-2 rounded-lg px-3 py-2 data-focus:bg-zinc-100 dark:data-focus:bg-white/10">
                        <MdOutlineEdit className="size-4" /> Rename
                    </button>
                </MenuItem>
                <MenuItem>
                    <button onClick={() => onAction("delete", folder)} className="flex w-full transition duration-300 cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-red-600 data-focus:bg-red-50 dark:text-red-400 dark:data-focus:bg-red-500/10">
                        <MdDeleteOutline className="size-4" /> Delete
                    </button>
                </MenuItem>
            </MenuItems>
        </Menu>
    );
}

function FolderCard({ folder, count, onSelect, onAction }) {
    return (
        <li className="group relative flex min-w-0 items-end rounded-xl border border-zinc-200 bg-white p-3 transition hover:border-sky-400 hover:shadow-sm focus-within:border-sky-400 dark:border-zinc-700/70 dark:bg-[#101522] dark:hover:border-blue-500 sm:p-4">
            <button id={`folder-${folder._id}`} onClick={() => onSelect(folder._id)} title={folder.name} className="min-w-0 flex-1 cursor-pointer text-left outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-sky-500">
                <svg viewBox="0 0 56 44" aria-hidden="true" className="mb-4 w-12 transition-transform group-hover:-translate-y-0.5 sm:w-14">
                    <path className="fill-sky-600 dark:fill-blue-600" d="M0 6a6 6 0 0 1 6-6h13c3 0 4 1 6 3l4 4h21a6 6 0 0 1 6 6v25a6 6 0 0 1-6 6H6a6 6 0 0 1-6-6Z" />
                    <rect x="5" y="10" width="46" height="24" rx="3" className="fill-sky-100 dark:fill-blue-200" />
                    <path className="fill-sky-500 dark:fill-blue-500" d="M0 17a4 4 0 0 1 4-4h48a4 4 0 0 1 4 4v21a6 6 0 0 1-6 6H6a6 6 0 0 1-6-6Z" />
                </svg>
                <span className="block text-xs text-gray-500 dark:text-gray-400">{count} {count === 1 ? "URL" : "URLs"}</span>
                <span className="mt-1 block truncate text-sm font-semibold text-zinc-800 dark:text-gray-100">{folder.name}</span>
            </button>
            <div className="-mr-1.5 -mb-1.5">
                <FolderMenu folder={folder} onAction={onAction} />
            </div>
        </li>
    );
}

function FolderView({ folders, active, counts, onSelect, onAction }) {
    const [query, setQuery] = useState("");
    const [expanded, setExpanded] = useState(false);
    const [collapsed, setCollapsed] = useState(false);
    const backButton = useRef(null);
    const previousFolder = useRef(null);

    // Keep keyboard focus and scroll position meaningful when a long grid disappears.
    useLayoutEffect(() => {
        if (active?._id) {
            backButton.current?.focus();
        } else if (previousFolder.current) {
            document.getElementById(`folder-${previousFolder.current}`)?.focus();
        }
        previousFolder.current = active?._id;
    }, [active?._id]);

    const search = folders.length > 6 ? query.trim().toLowerCase() : "";
    const matches = search ? folders.filter(folder => folder.name.toLowerCase().includes(search)) : folders;
    const visible = expanded || search ? matches : matches.slice(0, 6);
    const newFolder = (
        <button aria-label="New folder" title="New folder" onClick={() => onAction("create")}
            className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 text-sm font-medium text-sky-400 transition hover:border-sky-400 focus-visible:outline-sky-500 dark:border-zinc-800 dark:bg-[#181E29] dark:text-blue-600 dark:hover:border-blue-500">
            <MdOutlineCreateNewFolder className="text-lg" />
            <span className={active ? "hidden sm:inline" : ""}>New folder</span>
        </button>
    );

    if (active) {
        return (
            <div className="flex items-center justify-between gap-3">
                <nav aria-label="Folder navigation" className="flex min-w-0 items-center gap-1.5 text-sm">
                    <button ref={backButton} onClick={() => onSelect("all")} className="flex cursor-pointer items-center gap-1.5 text-sky-400 hover:underline dark:text-blue-500">
                        <MdFolderOpen className="text-lg" /> Folders
                    </button>
                    <MdChevronRight className="shrink-0 text-lg text-gray-400" />
                    <span aria-current="page" title={active.name} className="truncate font-semibold">{active.name}</span>
                    <FolderMenu folder={active} onAction={onAction} />
                </nav>
                {newFolder}
            </div>
        );
    }

    return (
        <section aria-label="Folders" className="mb-5">
            <div className="flex flex-wrap items-center gap-3">
                <h2 className="mr-auto">
                    <button disabled={!folders.length} aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}
                        className="flex cursor-pointer items-center gap-2 font-semibold disabled:cursor-default">
                        Folders
                        <span className="text-sm font-normal text-gray-500 dark:text-gray-400">{folders.length}</span>
                        {!!folders.length && <MdExpandMore className={`text-lg text-gray-500 transition ${collapsed ? "-rotate-90" : ""}`} />}
                    </button>
                </h2>
                {!collapsed && folders.length > 6 && (
                    <label className="relative order-last w-full sm:order-none sm:w-56">
                        <MdSearch className="absolute top-2.5 left-2.5 size-5 text-sky-500 dark:text-blue-500" />
                        <input type="search" aria-label="Search folders" placeholder="Search folders..." value={query} onChange={event => setQuery(event.target.value)}
                            className="h-10 w-full rounded-lg border border-zinc-200 bg-white pr-3 pl-9 text-sm outline-none focus:border-sky-400 dark:border-zinc-800 dark:bg-[#181E29] dark:focus:border-blue-500" />
                    </label>
                )}
                {newFolder}
            </div>
            {!collapsed && folders.length > 0 && (
                <>
                    <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-6">
                        {visible.map(folder => (
                            <FolderCard key={folder._id} folder={folder} count={counts.get(folder._id) || 0} onSelect={onSelect} onAction={onAction} />
                        ))}
                    </ul>
                    {!matches.length && <p className="py-6 text-center text-sm text-gray-500 dark:text-gray-400">No matching folders.</p>}
                    {!search && folders.length > 6 && (
                        <button onClick={() => setExpanded(!expanded)} aria-expanded={expanded}
                            className="mx-auto mt-3 flex cursor-pointer items-center gap-1 text-sm font-medium text-sky-600 hover:underline dark:text-blue-400">
                            {expanded ? "Show fewer folders" : `Show all ${folders.length} folders`}
                            <MdExpandMore className={`text-lg transition ${expanded ? "rotate-180" : ""}`} />
                        </button>
                    )}
                </>
            )}
        </section>
    );
}

export default FolderView;
