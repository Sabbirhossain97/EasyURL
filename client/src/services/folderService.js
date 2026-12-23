import axiosInstance from "./axiosConfig";

export const fetchFolders = async () => {
    const { data } = await axiosInstance.get("/folders");
    return data;
};

export const saveFolder = async (name, id) => {
    const { data } = id
        ? await axiosInstance.patch(`/folders/${id}`, { name })
        : await axiosInstance.post("/folders", { name });
    return data;
};

export const deleteFolder = (id) => axiosInstance.delete(`/folders/${id}`);

export const moveUrls = (ids, folderId) =>
    axiosInstance.patch("/urls/folder", { ids, folderId });
