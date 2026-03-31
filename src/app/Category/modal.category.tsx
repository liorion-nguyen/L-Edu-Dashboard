"use client";

import { Request } from "@/api/request";
import { ModalActions } from "@/redux/modal";
import { PeopleActions } from "@/redux/people";
import CloseIcon from "@mui/icons-material/Close";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import {
    Box,
    FormControl,
    IconButton,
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
import { StyleBoxBtn, StyleModalBox } from "../User/style-mui";

export default function ModalCategory(props: { onSuccess?: () => void }) {
    const { onSuccess } = props;
    const dispatch = useDispatch();
    const modalPayload = useSelector((state: any) => state.modal.data);
    const data = useSelector((state: any) => state.people.data);
    const iconInputRef = useRef<HTMLInputElement>(null);

    const mode = useMemo(() => {
        if (typeof modalPayload === "object" && modalPayload?.categoryMode) return modalPayload.categoryMode as "add" | "edit" | "delete";
        return null;
    }, [modalPayload]);

    const open = Boolean(mode);

    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [color, setColor] = useState("");
    const [icon, setIcon] = useState("");
    const [order, setOrder] = useState<number>(0);
    const [isActive, setIsActive] = useState<boolean>(true);
    const [saving, setSaving] = useState(false);
    const [uploadingIcon, setUploadingIcon] = useState(false);
    const [uploadError, setUploadError] = useState<string | null>(null);

    useEffect(() => {
        if (!open) return;
        setUploadError(null);
        if (mode === "add") {
            setName("");
            setDescription("");
            setColor("");
            setIcon("");
            setOrder(0);
            setIsActive(true);
            return;
        }
        if (data) {
            setName(data.name ?? "");
            setDescription(data.description ?? "");
            setColor(data.color ?? "");
            setIcon(data.icon ?? "");
            setOrder(Number(data.order ?? 0));
            setIsActive(Boolean(data.isActive));
        }
    }, [open, mode, data]);

    const handleClose = () => dispatch(ModalActions.setModal(false));

    const handleIconChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploadError(null);
        setUploadingIcon(true);
        try {
            const formData = new FormData();
            formData.append("file", file);
            const res = (await Request.post("/dashboard/categories/upload/icon", formData)) as any;
            const url = res?.data?.url ?? res?.url;
            if (typeof url === "string") {
                setIcon(url);
            } else {
                setUploadError("Không nhận được URL ảnh từ server.");
            }
        } catch (err: any) {
            const msg = err?.response?.data?.message ?? err?.message ?? "Tải icon lên thất bại.";
            setUploadError(typeof msg === "string" ? msg : "Tải icon lên thất bại.");
        } finally {
            setUploadingIcon(false);
            e.target.value = "";
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const payload: any = {
                name: name.trim(),
                description: description?.trim() || undefined,
                color: color?.trim() || undefined,
                icon: icon?.trim() || undefined,
                order: Number.isFinite(order) && order >= 0 ? order : 0,
                isActive,
            };
            if (!payload.name) return;

            if (mode === "add") {
                const res = await Request.post("/dashboard/categories", payload);
                const created = res?.data ?? res;
                if (created) dispatch(PeopleActions.setPeople({ ...created, id: created._id || created.id }));
            } else if (mode === "edit" && data?.id) {
                const res = await Request.patch(`/dashboard/categories/${data.id}`, payload);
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
            await Request.delete(`/dashboard/categories/${data.id}`);
            dispatch(PeopleActions.setPeople(null));
            handleClose();
            onSuccess?.();
        } finally {
            setSaving(false);
        }
    };

    const title =
        mode === "add" ? "Thêm danh mục" : mode === "delete" ? "Xóa danh mục" : "Chỉnh sửa danh mục";

    return (
        <Modal open={open} onClose={handleClose}>
            <StyleModalBox
                sx={{
                    width: "92%",
                    maxWidth: 520,
                    maxHeight: "90vh",
                    overflow: "hidden",
                    display: "flex",
                    flexDirection: "column",
                    padding: 0,
                }}
            >
                <Box
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        px: 3,
                        py: 2,
                        borderBottom: "1px solid",
                        borderColor: "divider",
                        flexShrink: 0,
                    }}
                >
                    <Typography variant="h6" sx={{ fontWeight: 700, fontSize: "1.1rem", color: "#1a1a1a" }}>
                        {title}
                    </Typography>
                    <IconButton size="small" onClick={handleClose} aria-label="Đóng" sx={{ color: "#1a1a1a" }}>
                        <CloseIcon />
                    </IconButton>
                </Box>

                <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", px: 3, py: 2 }}>
                    {mode === "delete" ? (
                        <Typography sx={{ color: "text.secondary", py: 1 }}>
                            Bạn chắc chắn muốn xóa danh mục <strong>{data?.name}</strong>?
                        </Typography>
                    ) : (
                        <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
                            <TextField
                                size="small"
                                label="Tên danh mục"
                                placeholder="Nhập tên danh mục"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                fullWidth
                                required
                            />

                            <TextField
                                size="small"
                                label="Mô tả"
                                placeholder="Mô tả ngắn (tùy chọn)"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                fullWidth
                                multiline
                                minRows={3}
                            />

                            <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 2 }}>
                                <Box>
                                    <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
                                        <input
                                            type="color"
                                            value={color || "#000000"}
                                            onChange={(e) => setColor(e.target.value)}
                                            style={{
                                                width: 40,
                                                height: 40,
                                                padding: 2,
                                                border: "1px solid",
                                                borderColor: "rgba(0,0,0,0.23)",
                                                borderRadius: 8,
                                                cursor: "pointer",
                                            }}
                                        />
                                        <TextField
                                            size="small"
                                            placeholder="#000000"
                                            value={color}
                                            onChange={(e) => setColor(e.target.value)}
                                            fullWidth
                                        />
                                    </Box>
                                </Box>
                                <TextField
                                    size="small"
                                    label="Thứ tự"
                                    type="number"
                                    inputProps={{ min: 0 }}
                                    value={order}
                                    onChange={(e) => setOrder(Number(e.target.value) || 0)}
                                    fullWidth
                                />
                            </Box>

                            <Box>
                                <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5, display: "block", mb: 1 }}>
                                    Icon danh mục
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
                                        width: 112,
                                        height: 112,
                                        borderRadius: 2,
                                        border: "2px dashed",
                                        borderColor: "divider",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        flexDirection: "column",
                                        cursor: "pointer",
                                        bgcolor: "action.hover",
                                        overflow: "hidden",
                                        transition: "border-color 0.2s, background-color 0.2s",
                                        "&:hover": {
                                            borderColor: "primary.main",
                                            bgcolor: "action.selected",
                                        },
                                    }}
                                >
                                    {icon ? (
                                        <img
                                            src={icon}
                                            alt="Icon"
                                            style={{ width: "100%", height: "100%", objectFit: "cover" }}
                                        />
                                    ) : (
                                        <>
                                            <CloudUploadIcon sx={{ fontSize: 36, color: "text.secondary" }} />
                                            <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, textAlign: "center" }}>
                                                {uploadingIcon ? "Đang tải..." : "Chọn ảnh"}
                                            </Typography>
                                        </>
                                    )}
                                </Box>
                                {uploadError && (
                                    <Typography variant="caption" color="error" sx={{ mt: 0.5, display: "block" }}>
                                        {uploadError}
                                    </Typography>
                                )}
                            </Box>

                            <FormControl size="small" fullWidth>
                                <InputLabel id="category-status-label">Trạng thái</InputLabel>
                                <Select
                                    labelId="category-status-label"
                                    label="Trạng thái"
                                    value={isActive ? "active" : "inactive"}
                                    onChange={(e) => setIsActive(e.target.value === "active")}
                                >
                                    <MenuItem value="active">Đang dùng</MenuItem>
                                    <MenuItem value="inactive">Tắt</MenuItem>
                                </Select>
                            </FormControl>
                        </Box>
                    )}
                </Box>

                <Box
                    sx={{
                        px: 3,
                        py: 2,
                        borderTop: "1px solid",
                        borderColor: "divider",
                        flexShrink: 0,
                    }}
                >
                    <StyleBoxBtn>
                        <StyleBtnEdit variant="outlined" onClick={handleClose} disabled={saving}>
                            Đóng
                        </StyleBtnEdit>
                        {mode === "delete" ? (
                            <StyleBtnDelete variant="contained" color="error" onClick={handleDelete} disabled={saving}>
                                {saving ? "Đang xóa..." : "Xóa"}
                            </StyleBtnDelete>
                        ) : (
                            <StyleBtnSave variant="contained" onClick={handleSave} disabled={saving || !name.trim()}>
                                {saving ? "Đang lưu..." : "Lưu"}
                            </StyleBtnSave>
                        )}
                    </StyleBoxBtn>
                </Box>
            </StyleModalBox>
        </Modal>
    );
}
