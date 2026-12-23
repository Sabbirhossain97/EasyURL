import { useState, useEffect, useRef } from "react"
import toast from 'react-hot-toast';
import { Spinner } from "../components/svg/SVG"
import TableData from "../components/table/TableData";
import { fetchUrls, createUrls } from "../services/urlService";
import { fetchFolders } from "../services/folderService";
import { RiSendPlaneFill } from "react-icons/ri";
import { MdClose, MdFolderOpen } from "react-icons/md";
import { GoLink } from "react-icons/go";
import {TableSkeleton} from "../layouts/Skeleton"

function Shorten() {

    const [originalUrl, setOriginalUrl] = useState("");
    const [fetchLoading, setFetchLoading] = useState(true);
    const [loading, setLoading] = useState(false);
    const [urls, setUrls] = useState([]);
    const [folders, setFolders] = useState([]);
    const [folderId, setFolderId] = useState("all");
    const [loadError, setLoadError] = useState(false);
    const [revision, setRevision] = useState(0);
    const activeFolder = folders.find(folder => folder._id === folderId);
    const textareaRef = useRef(null);
    const [sortBy, setSortBy] = useState({
        slug: "createdAt_desc",
        field: "Date (newest)"
    });

    useEffect(() => {
        let cancelled = false;
        Promise.all([fetchUrls(sortBy), fetchFolders()])
            .then(([data, folderList]) => {
                if (cancelled) return;
                setUrls(data.map(url => ({ ...url, status: url.status || 'active' })));
                setFolders(folderList);
                setFolderId(id => id === "unfiled" || folderList.some(folder => folder._id === id) ? id : "all");
                setLoadError(false);
            })
            .catch(() => {
                if (!cancelled) setLoadError(true);
            })
            .finally(() => {
                if (!cancelled) setFetchLoading(false);
            });
        return () => { cancelled = true; };
    }, [sortBy, revision]);

    const createUrl = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await createUrls(originalUrl, activeFolder?._id);
            toast.success("URL added!", { position: 'bottom-right' });
            setOriginalUrl("");
            setRevision(value => value + 1);
        } catch (err) {
            toast.error(err?.error, { position: 'top-center' });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
        }
    }, [originalUrl]);

    return (
        <div className="max-w-[1736px] min-h-screen mx-auto pb-20 px-3 md:px-4 xl:px-2">
            <div className='flex justify-center'>
                <div className="mt-16 sm:mt-20 lg:mt-30 xl:mt-44 w-full lg:w-5/6">
                    <h1 className="text-center text-[42px] sm:text-[52px] md:text-[64px] font-bold leading-[52px] custom-header-text">Shorten Your URL here</h1>
                    <form onSubmit={createUrl} className="flex gap-4 mt-4 md:mt-10 relative">
                        <span className="absolute top-6 left-4 text-gray-600 dark:text-gray-400"><GoLink className="text-sky-400 dark:text-blue-500" /></span>
                        <textarea
                            ref={textareaRef}
                            value={originalUrl}
                            onChange={(e) => setOriginalUrl(e.target.value)}
                            placeholder="Paste long URL here..."
                            className="resize-none indent-6 border placeholder:text-gray-400 focus:border-sky-400 pr-[90px] min-h-[50px] dark:focus:border-blue-500 overflow-hidden transition duration-300 outline-none w-full bg-white dark:bg-[#181E29] border-zinc-200 dark:border-zinc-800 rounded-lg p-5"
                            rows={1}
                        />
                        {originalUrl && <MdClose onClick={() => setOriginalUrl("")} className="absolute cursor-pointer bottom-[20px] right-[68px] text-xl text-red-400 hover:text-red-500 transition duration-300" />}
                        <button type="submit" aria-label="Shorten URL" disabled={loading} className={`${loading ? 'bg-sky-500 dark:bg-blue-600' : 'bg-sky-400 dark:bg-blue-600'} text-white cursor-pointer transition duration-300 hover:bg-sky-500 dark:hover:bg-blue-700 absolute right-2 bottom-2 w-[50px] h-[50px] px-4 rounded-lg flex items-center justify-center`}>
                            {loading ? (
                                <div className='flex items-center gap-2'>
                                    <div role="status">
                                        <Spinner />
                                    </div>
                                </div>
                            ) : (
                                <p>
                                    <span className="block"><RiSendPlaneFill className="text-xl" /></span>
                                </p>
                            )}
                        </button>
                        {activeFolder && (
                            <p className="absolute top-full mt-2 flex max-w-full items-center gap-1.5 text-sm text-gray-600 dark:text-gray-400">
                                <MdFolderOpen className="shrink-0 text-sky-600 dark:text-blue-400" />
                                <span className="truncate" title={activeFolder.name}>Saving to {activeFolder.name}</span>
                            </p>
                        )}
                    </form>
                </div>
            </div>
            {fetchLoading ? <TableSkeleton /> : loadError ? (
                <div role="alert" className="mt-20 text-center">
                    Could not load your URLs and folders.{" "}
                    <button className="cursor-pointer text-sky-600 dark:text-blue-400" onClick={() => {
                        setFetchLoading(true);
                        setRevision(value => value + 1);
                    }}>Retry</button>
                </div>
            ) :
                    <TableData
                        urls={urls}
                        setUrls={setUrls}
                        folders={folders}
                        setFolders={setFolders}
                        folderId={folderId}
                        setFolderId={setFolderId}
                        fetchLoading={fetchLoading}
                        sortBy={sortBy}
                        setSortBy={setSortBy}
                    />}
        </div>
    )
}

export default Shorten