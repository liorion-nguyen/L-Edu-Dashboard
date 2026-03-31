"use client";

import { Request } from "@/api/request";
import { PeopleActions } from "@/redux/people";
import {
    Box,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    FormControl,
    Grid,
    InputLabel,
    LinearProgress,
    MenuItem,
    Select,
    Switch,
    TextField,
    Typography,
} from "@mui/material";
import { DataGrid, GridColDef } from "@mui/x-data-grid";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useHeaderAction } from "../_components/HeaderActionContext";
import { ManagementFilter } from "../_components/ManagementFilter";
import { ManagementShell } from "../_components/ManagementShell";
import { ManagementTableCard } from "../_components/ManagementTableCard";
import { StyleColumnGap10 } from "../style-mui";

interface FooterLink {
    label: string;
    url: string;
    isExternal: boolean;
    icon?: string;
    description?: string;
}

interface FooterRow {
    id: string;
    section: string;
    title: string;
    links: FooterLink[];
    isActive: boolean;
    order: number;
    createdAt?: string;
    updatedAt?: string;
}

interface FooterApiResponse {
    success?: boolean;
    message?: string;
    data?: any[];
}

export default function FooterMain() {
    const dispatch = useDispatch();
    const width = useSelector((state: any) => state.display.width);
    const modalPayload = useSelector((state: any) => state.modal.data);
    const selected = useSelector((state: any) => state.people.data) as FooterRow | null;

    const [rows, setRows] = useState<FooterRow[]>([]);
    const [loading, setLoading] = useState(false);
    const [pageIndex, setPageIndex] = useState(0);
    const [pageSize, setPageSize] = useState(10);

    const [searchTerm, setSearchTerm] = useState("");
    const [sectionFilter, setSectionFilter] = useState("");
    const [activeFilter, setActiveFilter] = useState("");
    const [filterExpanded, setFilterExpanded] = useState(true);

    const [openModal, setOpenModal] = useState(false);
    const [editing, setEditing] = useState<FooterRow | null>(null);
    const [saving, setSaving] = useState(false);

    const [section, setSection] = useState("");
    const [title, setTitle] = useState("");
    const [links, setLinks] = useState<FooterLink[]>([]);
    const [isActive, setIsActive] = useState(true);
    const [order, setOrder] = useState<number>(0);

    const [uploadingIconIndex, setUploadingIconIndex] = useState<number | null>(null);

    const resetForm = () => {
        setSection("");
        setTitle("");
        setLinks([]);
        setIsActive(true);
        setOrder(0);
        setUploadingIconIndex(null);
    };

    const openAdd = () => {
        setEditing(null);
        resetForm();
        setOpenModal(true);
    };

    const openEdit = (row: FooterRow) => {
        setEditing(row);
        setSection(row.section || "");
        setTitle(row.title || "");
        setLinks(row.links || []);
        setIsActive(row.isActive);
        setOrder(row.order ?? 0);
        setOpenModal(true);
    };

    const handleCloseModal = () => {
        setOpenModal(false);
        setEditing(null);
        resetForm();
    };

    const loadFooters = useCallback(async () => {
        setLoading(true);
        try {
            const res = (await Request.get("/footer/admin")) as FooterApiResponse | any;
            const listRaw = (res?.data ?? res) as any[];
            const mapped: FooterRow[] = (Array.isArray(listRaw) ? listRaw : []).map((f: any) => ({
                id: f._id || f.id,
                section: f.section,
                title: f.title,
                links: f.links ?? [],
                isActive: Boolean(f.isActive),
                order: Number(f.order ?? 0),
                createdAt: f.createdAt,
                updatedAt: f.updatedAt,
            }));
            setRows(mapped);
            if (mapped.length > 0) {
                dispatch(PeopleActions.setPeople(mapped[0]));
            }
        } catch {
            setRows([]);
        } finally {
            setLoading(false);
        }
    }, [dispatch]);

    useEffect(() => {
        loadFooters();
    }, [loadFooters]);

    // Lắng nghe tín hiệu từ extra (footerMode) để mở dialog edit/delete
    useEffect(() => {
        if (!modalPayload || typeof modalPayload !== "object" || !modalPayload.footerMode) return;
        const mode = modalPayload.footerMode as "edit" | "delete";
        if (!selected) return;
        if (mode === "edit") {
            openEdit(selected);
        } else if (mode === "delete") {
            handleDelete(selected);
        }
    }, [modalPayload, selected]);

    const buildPayload = () => {
        return {
            section: section.trim(),
            title: title.trim(),
            links: links.map((l) => ({
                label: l.label.trim(),
                url: l.url.trim(),
                isExternal: Boolean(l.isExternal),
                icon: l.icon || undefined,
                description: l.description || undefined,
            })),
            isActive,
            order: Number.isFinite(order) ? order : 0,
        };
    };

    const handleSave = async () => {
        if (!section.trim() || !title.trim()) return;
        setSaving(true);
        try {
            const payload = buildPayload();
            if (editing) {
                await Request.patch(`/footer/${editing.id}`, payload);
            } else {
                await Request.post("/footer", payload);
            }
            handleCloseModal();
            loadFooters();
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (row: FooterRow) => {
        if (!window.confirm(`Bạn chắc chắn muốn xoá footer section "${row.title}"?`)) return;
        try {
            await Request.delete(`/footer/${row.id}`);
            loadFooters();
        } catch {
            // ignore
        }
    };

    const handleUploadLinkIcon = async (index: number, file: File | null | undefined) => {
        if (!file) return;
        const formData = new FormData();
        formData.append("file", file);
        try {
            setUploadingIconIndex(index);
            const res: any = await Request.post("/upload", formData);
            const url = (res?.secure_url || res?.data?.secure_url) as string | undefined;
            if (!url) return;
            setLinks((prev) =>
                prev.map((l, i) => (i === index ? { ...l, icon: url } : l))
            );
        } finally {
            setUploadingIconIndex((current) => (current === index ? null : current));
        }
    };

    const sectionOptions = useMemo(
        () => Array.from(new Set(rows.map((r) => r.section).filter(Boolean))) as string[],
        [rows]
    );

    const filteredRows = useMemo(() => {
        let data = rows;
        if (searchTerm.trim()) {
            const q = searchTerm.trim().toLowerCase();
            data = data.filter(
                (r) =>
                    r.title.toLowerCase().includes(q) ||
                    r.section.toLowerCase().includes(q)
            );
        }
        if (sectionFilter) {
            data = data.filter((r) => r.section === sectionFilter);
        }
        if (activeFilter === "active") {
            data = data.filter((r) => r.isActive);
        } else if (activeFilter === "inactive") {
            data = data.filter((r) => !r.isActive);
        }
        return data;
    }, [rows, searchTerm, sectionFilter, activeFilter]);

    const columns: GridColDef[] = [
        {
            field: "section",
            headerName: "Section",
            width: 140,
        },
        {
            field: "title",
            headerName: "Tiêu đề",
            flex: 1,
            minWidth: 200,
        },
        {
            field: "links",
            headerName: "Links",
            flex: 1.5,
            minWidth: 260,
            renderCell: (params) => {
                const linksVal = (params.value as FooterLink[]) || [];
                if (!linksVal.length) {
                    return <Typography variant="body2">Không có link</Typography>;
                }
                return (
                    <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>
                        {linksVal.slice(0, 3).map((l, idx) => (
                            <Box key={idx} sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                {l.icon && (
                                    <Box
                                        component="img"
                                        src={l.icon}
                                        alt={l.label}
                                        sx={{
                                            width: 20,
                                            height: 20,
                                            borderRadius: 0.75,
                                            objectFit: "contain",
                                            border: "1px solid rgba(0,0,0,0.08)",
                                        }}
                                    />
                                )}
                                <Typography variant="body2" sx={{ fontSize: 12 }}>
                                    {l.label} {l.isExternal ? "(external)" : ""}
                                </Typography>
                            </Box>
                        ))}
                        {linksVal.length > 3 && (
                            <Typography variant="caption" color="text.secondary">
                                +{linksVal.length - 3} link khác
                            </Typography>
                        )}
                    </Box>
                );
            },
        },
        {
            field: "isActive",
            headerName: "Trạng thái",
            width: 120,
            renderCell: (params) => (
                <Typography
                    sx={{
                        fontSize: 12,
                        fontWeight: 600,
                        color: params.value ? "success.main" : "error.main",
                    }}
                >
                    {params.value ? "Đang dùng" : "Tắt"}
                </Typography>
            ),
        },
        {
            field: "order",
            headerName: "Thứ tự",
            width: 90,
        },
        {
            field: "createdAt",
            headerName: "Ngày tạo",
            width: 130,
            valueGetter: (p) =>
                p.row.createdAt ? new Date(p.row.createdAt).toLocaleDateString("vi-VN") : "",
        },
    ];

    const canSave = section.trim() && title.trim();

    useHeaderAction({
        label: width !== "xs" ? "+ Footer mới" : "CREATE",
        onClick: openAdd,
    });

    return (
        <ManagementShell
            filter={
                <ManagementFilter
                    expanded={filterExpanded}
                    onToggle={() => setFilterExpanded((e) => !e)}
                    title="Thu gọn bộ lọc"
                    fields={
                        <>
                            <Grid item xs={12} md={4}>
                                <TextField
                                    size="small"
                                    fullWidth
                                    label="Tìm kiếm"
                                    placeholder="Tiêu đề, section..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6} md={4}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Section</InputLabel>
                                    <Select
                                        value={sectionFilter}
                                        label="Section"
                                        onChange={(e) => setSectionFilter(String(e.target.value))}
                                    >
                                        <MenuItem value="">Tất cả</MenuItem>
                                        {sectionOptions.map((s) => (
                                            <MenuItem key={s} value={s}>
                                                {s}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item xs={12} sm={6} md={4}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Trạng thái</InputLabel>
                                    <Select
                                        value={activeFilter}
                                        label="Trạng thái"
                                        onChange={(e) => setActiveFilter(String(e.target.value))}
                                    >
                                        <MenuItem value="">Tất cả</MenuItem>
                                        <MenuItem value="active">Đang dùng</MenuItem>
                                        <MenuItem value="inactive">Tắt</MenuItem>
                                    </Select>
                                </FormControl>
                            </Grid>
                        </>
                    }
                    actions={
                        <Button
                            variant="outlined"
                            size="small"
                            onClick={() => {
                                setSearchTerm((s) => s.trim());
                            }}
                        >
                            ÁP DỤNG BỘ LỌC
                        </Button>
                    }
                />
            }
        >
            {loading && rows.length === 0 ? (
                <LinearProgress />
            ) : (
                <ManagementTableCard>
                    <Box sx={{ px: 2, pt: 2, pb: 1 }}>
                        <Typography variant="h6" sx={{ fontWeight: 700 }}>
                            Quản lý footer
                        </Typography>
                    </Box>
                    <DataGrid
                        rows={filteredRows}
                        columns={columns}
                        rowCount={filteredRows.length}
                        paginationMode="client"
                        paginationModel={{ page: pageIndex, pageSize }}
                        onPaginationModelChange={(model) => {
                            setPageIndex(model.page);
                            setPageSize(model.pageSize);
                        }}
                        pageSizeOptions={[5, 10, 25, 50]}
                        disableRowSelectionOnClick
                        autoHeight
                        onRowClick={(params) => {
                            dispatch(PeopleActions.setPeople(params.row));
                        }}
                    />
                </ManagementTableCard>
            )}

            <Dialog open={openModal} onClose={handleCloseModal} maxWidth="md" fullWidth>
                <DialogTitle>{editing ? "Chỉnh sửa footer section" : "Thêm footer section"}</DialogTitle>
                <DialogContent dividers>
                    <Grid container spacing={2}>
                        <Grid item xs={12} md={6}>
                            <StyleColumnGap10>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Section</InputLabel>
                                    <Select
                                        label="Section"
                                        value={section}
                                        onChange={(e) => setSection(String(e.target.value))}
                                    >
                                        <MenuItem value="company">Company</MenuItem>
                                        <MenuItem value="support">Support</MenuItem>
                                        <MenuItem value="legal">Legal</MenuItem>
                                        <MenuItem value="social">Social</MenuItem>
                                        <MenuItem value="other">Other</MenuItem>
                                    </Select>
                                </FormControl>
                            </StyleColumnGap10>
                        </Grid>
                        <Grid item xs={12} md={6}>
                            <StyleColumnGap10>
                                <TextField
                                    size="small"
                                    label="Tiêu đề"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    fullWidth
                                />
                            </StyleColumnGap10>
                        </Grid>

                        {/* Links */}
                        <Grid item xs={12}>
                            <Box
                                sx={{
                                    mt: 1,
                                    mb: 1,
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                }}
                            >
                                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                                    Links
                                </Typography>
                                <Button
                                    variant="outlined"
                                    size="small"
                                    onClick={() =>
                                        setLinks((prev) => [
                                            ...prev,
                                            {
                                                label: "",
                                                url: "",
                                                isExternal: false,
                                                icon: "",
                                                description: "",
                                            },
                                        ])
                                    }
                                >
                                    Thêm link
                                </Button>
                            </Box>
                        </Grid>

                        {links.map((link, idx) => (
                            <Grid item xs={12} key={idx}>
                                <Box
                                    sx={{
                                        border: "1px solid rgba(0,0,0,0.08)",
                                        borderRadius: 2,
                                        p: 2,
                                        mb: 1,
                                        display: "flex",
                                        flexDirection: "column",
                                        gap: 2,
                                    }}
                                >
                                    <Box
                                        sx={{
                                            display: "flex",
                                            justifyContent: "space-between",
                                            alignItems: "center",
                                        }}
                                    >
                                        <Typography variant="subtitle2">Link #{idx + 1}</Typography>
                                        <Button
                                            color="error"
                                            size="small"
                                            onClick={() =>
                                                setLinks((prev) => prev.filter((_, linkIdx) => linkIdx !== idx))
                                            }
                                        >
                                            Xoá link
                                        </Button>
                                    </Box>

                                    <Grid container spacing={2}>
                                        <Grid item xs={12} md={4}>
                                            <TextField
                                                size="small"
                                                fullWidth
                                                label="Label"
                                                value={link.label}
                                                onChange={(e) => {
                                                    const value = e.target.value;
                                                    setLinks((prev) =>
                                                        prev.map((l, i) =>
                                                            i === idx ? { ...l, label: value } : l
                                                        )
                                                    );
                                                }}
                                            />
                                        </Grid>
                                        <Grid item xs={12} md={4}>
                                            <TextField
                                                size="small"
                                                fullWidth
                                                label="URL"
                                                value={link.url}
                                                onChange={(e) => {
                                                    const value = e.target.value;
                                                    setLinks((prev) =>
                                                        prev.map((l, i) =>
                                                            i === idx ? { ...l, url: value } : l
                                                        )
                                                    );
                                                }}
                                            />
                                        </Grid>
                                        <Grid item xs={12} md={2}>
                                            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                                <Typography variant="body2">External</Typography>
                                                <Switch
                                                    checked={link.isExternal}
                                                    onChange={(e) => {
                                                        const checked = e.target.checked;
                                                        setLinks((prev) =>
                                                            prev.map((l, i) =>
                                                                i === idx ? { ...l, isExternal: checked } : l
                                                            )
                                                        );
                                                    }}
                                                    size="small"
                                                />
                                            </Box>
                                        </Grid>
                                        <Grid item xs={12} md={2}>
                                            <TextField
                                                size="small"
                                                fullWidth
                                                label="Mô tả (tuỳ chọn)"
                                                value={link.description || ""}
                                                onChange={(e) => {
                                                    const value = e.target.value;
                                                    setLinks((prev) =>
                                                        prev.map((l, i) =>
                                                            i === idx ? { ...l, description: value } : l
                                                        )
                                                    );
                                                }}
                                            />
                                        </Grid>
                                        <Grid item xs={12} md={4}>
                                            <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                                                <Button
                                                    size="small"
                                                    component="label"
                                                    variant="outlined"
                                                    disabled={uploadingIconIndex === idx}
                                                >
                                                    {uploadingIconIndex === idx
                                                        ? "Đang upload logo..."
                                                        : link.icon
                                                        ? "Đổi logo"
                                                        : "Upload logo"}
                                                    <input
                                                        hidden
                                                        type="file"
                                                        accept="image/*"
                                                        onChange={(e) =>
                                                            handleUploadLinkIcon(idx, e.target.files?.[0] || null)
                                                        }
                                                    />
                                                </Button>
                                                {link.icon && (
                                                    <Box
                                                        sx={{
                                                            mt: 0.5,
                                                            borderRadius: 1,
                                                            overflow: "hidden",
                                                            border: "1px solid rgba(0,0,0,0.12)",
                                                            width: 60,
                                                            height: 60,
                                                        }}
                                                    >
                                                        <img
                                                            src={link.icon}
                                                            alt={link.label}
                                                            style={{
                                                                width: "100%",
                                                                height: "100%",
                                                                objectFit: "contain",
                                                            }}
                                                        />
                                                    </Box>
                                                )}
                                            </Box>
                                        </Grid>
                                    </Grid>
                                </Box>
                            </Grid>
                        ))}

                        <Grid item xs={12} md={6}>
                            <StyleColumnGap10>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Trạng thái</InputLabel>
                                    <Select
                                        label="Trạng thái"
                                        value={isActive ? "active" : "inactive"}
                                        onChange={(e) => setIsActive(e.target.value === "active")}
                                    >
                                        <MenuItem value="active">Đang dùng</MenuItem>
                                        <MenuItem value="inactive">Tắt</MenuItem>
                                    </Select>
                                </FormControl>
                            </StyleColumnGap10>
                        </Grid>
                        <Grid item xs={12} md={6}>
                            <StyleColumnGap10>
                                <TextField
                                    size="small"
                                    label="Thứ tự"
                                    type="number"
                                    value={order}
                                    onChange={(e) => setOrder(Number(e.target.value) || 0)}
                                    fullWidth
                                />
                            </StyleColumnGap10>
                        </Grid>
                    </Grid>
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleCloseModal}>Huỷ</Button>
                    <Button onClick={handleSave} disabled={!canSave || saving}>
                        {saving ? "Đang lưu..." : editing ? "Cập nhật" : "Tạo mới"}
                    </Button>
                </DialogActions>
            </Dialog>
        </ManagementShell>
    );
}

