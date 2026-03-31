"use client";

import { Request } from "@/api/request";
import { ModalActions } from "@/redux/modal";
import { PeopleActions } from "@/redux/people";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import {
    Box,
    FormControl,
    InputLabel,
    MenuItem,
    Modal,
    Select,
    TextField,
    Typography,
} from "@mui/material";
import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { StyleBtnDelete, StyleBtnEdit, StyleBtnSave } from "../People/style-mui";
import { StyleColumnGap10 } from "../style-mui";
import { StyleBoxBtn, StyleModalBox, StyleTitleInfo } from "../User/style-mui";

export default function ModalCourse(props: { onSuccess?: () => void }) {
    const { onSuccess } = props;
    const dispatch = useDispatch();
    const modalPayload = useSelector((state: any) => state.modal.data);
    const data = useSelector((state: any) => state.people.data);
    const thumbnailInputRef = useRef<HTMLInputElement>(null);
    const iconInputRef = useRef<HTMLInputElement>(null);

    const mode = useMemo(() => {
        if (typeof modalPayload === "object" && modalPayload?.courseMode) {
            return modalPayload.courseMode as "add" | "edit" | "delete";
        }
        return null;
    }, [modalPayload]);

    const open = Boolean(mode);

    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [price, setPrice] = useState<number>(0);
    const [categoryId, setCategoryId] = useState<string>("");
    const [duration, setDuration] = useState<number>(0);
    const [cover, setCover] = useState("");
    const [icon, setIcon] = useState("");
    const [status, setStatus] = useState<string>("ACTIVE");
    const [saving, setSaving] = useState(false);
    const [uploadingThumbnail, setUploadingThumbnail] = useState(false);
    const [uploadingIcon, setUploadingIcon] = useState(false);
    const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);

    useEffect(() => {
        if (!open) return;
        if (mode === "add") {
            setName("");
            setDescription("");
            setPrice(0);
            setCategoryId("");
            setDuration(0);
            setCover("");
            setIcon("");
            setStatus("ACTIVE");
            return;
        }
        if (data) {
            setName(data.name ?? "");
            setDescription(data.description ?? "");
            setPrice(Number(data.price ?? 0));
            setCategoryId(data.categoryId ?? data.category ?? "");
            setDuration(Number(data.duration ?? 0));
            setCover(data.cover ?? "");
            setIcon(data.icon ?? "");
            setStatus(data.status ?? "ACTIVE");
        }
    }, [open, mode, data]);

    useEffect(() => {
        if (!open || mode === "delete") return;
        const load = async () => {
            try {
                const res = await Request.get("/dashboard/categories?page=1&limit=500");
                const list = res?.data ?? [];
                setCategories(
                    (Array.isArray(list) ? list : []).map((c: any) => ({
                        id: c._id || c.id,
                        name: c.name || "",
                    }))
                );
            } catch {
                setCategories([]);
            }
        };
        load();
    }, [open, mode]);

    const handleClose = () => dispatch(ModalActions.setModal(false));

    const uploadFile = async (endpoint: string, file: File): Promise<string | null> => {
        const formData = new FormData();
        formData.append("file", file);
        const res = await Request.post(endpoint, formData) as any;
        const url = res?.data?.url ?? res?.url;
        return typeof url === "string" ? url : null;
    };

    const handleThumbnailChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploadingThumbnail(true);
        try {
            const url = await uploadFile("/dashboard/courses/upload/thumbnail", file);
            if (url) setCover(url);
        } finally {
            setUploadingThumbnail(false);
            e.target.value = "";
        }
    };

    const handleIconChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploadingIcon(true);
        try {
            const url = await uploadFile("/dashboard/courses/upload/icon", file);
            if (url) setIcon(url);
        } finally {
            setUploadingIcon(false);
            e.target.value = "";
        }
    };

    const handleSave = async () => {
        if (!name.trim()) return;
        if (mode === "add" && !cover) return;
        setSaving(true);
        try {
            const payload: any = {
                name: name.trim(),
                description: description?.trim() || undefined,
                price: Number.isFinite(price) && price >= 0 ? price : 0,
                categoryId: categoryId || undefined,
                status: status || undefined,
                duration: Number.isFinite(duration) && duration >= 0 ? duration : undefined,
                cover: cover || undefined,
                icon: icon || undefined,
            };

            if (mode === "add") {
                const res = await Request.post("/dashboard/courses", payload);
                const created = res?.data ?? res;
                if (created) dispatch(PeopleActions.setPeople({ ...created, id: created._id || created.id }));
            } else if (mode === "edit" && data?.id) {
                const res = await Request.put(`/dashboard/courses/${data.id}`, payload);
                const updated = res?.data ?? res;
                if (updated) dispatch(PeopleActions.setPeople({ ...updated, id: updated._id || updated.id }));
            }

            handleClose();
            onSuccess?.();
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!data?.id) return;
        setSaving(true);
        try {
            await Request.delete(`/dashboard/courses/${data.id}`);
            dispatch(PeopleActions.setPeople(null));
            handleClose();
            onSuccess?.();
        } finally {
            setSaving(false);
        }
    };

    const canSave = name.trim() && (mode !== "add" || cover);

    return (
        <Modal open={open} onClose={handleClose}>
            <StyleModalBox sx={{ width: "92%", maxWidth: 720, maxHeight: "90vh", overflow: "auto" }}>
                <StyleTitleInfo>
                    {mode === "add" ? "Thêm khóa học" : mode === "delete" ? "Xóa khóa học" : "Chỉnh sửa khóa học"}
                </StyleTitleInfo>

                {mode === "delete" ? (
                    <Box sx={{ my: 2, color: "text.secondary" }}>
                        Bạn chắc chắn muốn xóa khóa học <b>{data?.name}</b>?
                    </Box>
                ) : (
                    <>
                        <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 2 }}>
                            <StyleColumnGap10>
                                <TextField
                                    size="small"
                                    label="Tên khóa học"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    fullWidth
                                    required
                                />
                            </StyleColumnGap10>
                            <StyleColumnGap10>
                                <TextField
                                    size="small"
                                    label="Giá (VNĐ)"
                                    type="number"
                                    inputProps={{ min: 0 }}
                                    value={price}
                                    onChange={(e) => setPrice(Number(e.target.value) || 0)}
                                    fullWidth
                                    required
                                />
                            </StyleColumnGap10>
                        </Box>

                        <StyleColumnGap10>
                            <TextField
                                size="small"
                                label="Mô tả"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                fullWidth
                                multiline
                                minRows={3}
                                required
                            />
                        </StyleColumnGap10>

                        <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 2 }}>
                            <StyleColumnGap10>
                                <FormControl size="small" fullWidth>
                                    <InputLabel>Danh mục</InputLabel>
                                    <Select
                                        value={categoryId}
                                        label="Danh mục"
                                        onChange={(e) => setCategoryId(String(e.target.value))}
                                    >
                                        <MenuItem value="">
                                            <em>Không chọn</em>
                                        </MenuItem>
                                        {categories.map((c) => (
                                            <MenuItem key={c.id} value={c.id}>
                                                {c.name || c.id}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </StyleColumnGap10>
                            <StyleColumnGap10>
                                <TextField
                                    size="small"
                                    label="Thời lượng (buổi học)"
                                    type="number"
                                    inputProps={{ min: 1 }}
                                    value={duration}
                                    onChange={(e) => setDuration(Number(e.target.value) || 0)}
                                    fullWidth
                                    required
                                />
                            </StyleColumnGap10>
                        </Box>

                        <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 2 }}>
                            <StyleColumnGap10>
                                <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                                    Ảnh bìa {mode === "add" && <Typography component="span" color="error"> *</Typography>}
                                </Typography>
                                <input
                                    ref={thumbnailInputRef}
                                    type="file"
                                    accept="image/*"
                                    style={{ display: "none" }}
                                    onChange={handleThumbnailChange}
                                />
                                <Box
                                    onClick={() => thumbnailInputRef.current?.click()}
                                    sx={{
                                        border: "1px dashed",
                                        borderColor: "divider",
                                        borderRadius: 1,
                                        p: 2,
                                        textAlign: "center",
                                        cursor: "pointer",
                                        bgcolor: "action.hover",
                                        "&:hover": { bgcolor: "action.selected" },
                                    }}
                                >
                                    {cover ? (
                                        <img
                                            src={cover}
                                            alt="Bìa"
                                            style={{ width: 100, height: 100, objectFit: "cover", borderRadius: 4 }}
                                        />
                                    ) : (
                                        <>
                                            <CloudUploadIcon sx={{ fontSize: 40, color: "text.secondary" }} />
                                            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                                                {uploadingThumbnail ? "Đang tải lên..." : "Tải ảnh bìa lên"}
                                            </Typography>
                                        </>
                                    )}
                                </Box>
                            </StyleColumnGap10>
                            <StyleColumnGap10>
                                <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                                    Icon
                                </Typography>
                                <input
                                    ref={iconInputRef}
                                    type="file"
                                    accept="image/*"
                                    style={{ display: "none" }}
                                    onChange={handleIconChange}
                                />
                                <Box
                                    onClick={() => iconInputRef.current?.click()}
                                    sx={{
                                        border: "1px dashed",
                                        borderColor: "divider",
                                        borderRadius: 1,
                                        p: 2,
                                        textAlign: "center",
                                        cursor: "pointer",
                                        bgcolor: "action.hover",
                                        "&:hover": { bgcolor: "action.selected" },
                                    }}
                                >
                                    {icon ? (
                                        <img
                                            src={icon}
                                            alt="Icon"
                                            style={{ width: 100, height: 100, objectFit: "cover", borderRadius: 4 }}
                                        />
                                    ) : (
                                        <>
                                            <CloudUploadIcon sx={{ fontSize: 40, color: "text.secondary" }} />
                                            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                                                {uploadingIcon ? "Đang tải lên..." : "Tải icon lên"}
                                            </Typography>
                                        </>
                                    )}
                                </Box>
                            </StyleColumnGap10>
                        </Box>

                        <StyleColumnGap10>
                            <FormControl size="small" fullWidth>
                                <InputLabel>Trạng thái</InputLabel>
                                <Select value={status} label="Trạng thái" onChange={(e) => setStatus(String(e.target.value))}>
                                    <MenuItem value="ACTIVE">ACTIVE</MenuItem>
                                    <MenuItem value="INACTIVE">INACTIVE</MenuItem>
                                </Select>
                            </FormControl>
                        </StyleColumnGap10>
                    </>
                )}

                <StyleBoxBtn>
                    <StyleBtnEdit variant="outlined" onClick={handleClose} disabled={saving}>
                        Đóng
                    </StyleBtnEdit>
                    {mode === "delete" ? (
                        <StyleBtnDelete variant="outlined" onClick={handleDelete} disabled={saving}>
                            {saving ? "Đang xóa..." : "Xóa"}
                        </StyleBtnDelete>
                    ) : (
                        <StyleBtnSave
                            variant="outlined"
                            onClick={handleSave}
                            disabled={saving || !canSave}
                        >
                            {saving ? "Đang lưu..." : "Lưu"}
                        </StyleBtnSave>
                    )}
                </StyleBoxBtn>
            </StyleModalBox>
        </Modal>
    );
}
