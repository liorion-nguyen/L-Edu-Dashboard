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

interface ContentRow {
    id: string;
    page: string;
    section: string;
    title: string;
    subtitle?: string;
    descriptions: string[];
    sections: any[];
    isActive: boolean;
    order: number;
    createdAt?: string;
    updatedAt?: string;
}

interface ContentSectionForm {
    title: string;
    description: string;
    image?: string;
    buttonText?: string;
    buttonLink?: string;
    isActive?: boolean;
}

interface ContentApiResponse {
    statusCode?: number;
    message?: string;
    data?: any[];
}

export default function ContentMain() {
    const dispatch = useDispatch();
    const width = useSelector((state: any) => state.display.width);
    const modalPayload = useSelector((state: any) => state.modal.data);
    const selected = useSelector((state: any) => state.people.data) as ContentRow | null;

    const [rows, setRows] = useState<ContentRow[]>([]);
    const [loading, setLoading] = useState(false);
    const [pageIndex, setPageIndex] = useState(0);
    const [pageSize, setPageSize] = useState(10);

    const [searchTerm, setSearchTerm] = useState("");
    const [pageFilter, setPageFilter] = useState("");
    const [activeFilter, setActiveFilter] = useState("");
    const [filterExpanded, setFilterExpanded] = useState(true);

    const [openModal, setOpenModal] = useState(false);
    const [editing, setEditing] = useState<ContentRow | null>(null);
    const [saving, setSaving] = useState(false);

    const [formPage, setFormPage] = useState("");
    const [formSection, setFormSection] = useState("");
    const [title, setTitle] = useState("");
    const [subtitle, setSubtitle] = useState("");
    const [descriptionsText, setDescriptionsText] = useState("");
    const [isActive, setIsActive] = useState(true);
    const [order, setOrder] = useState<number>(0);
    const [formSections, setFormSections] = useState<ContentSectionForm[]>([]);
    const [sectionUploadingIndex, setSectionUploadingIndex] = useState<number | null>(null);

    const resetForm = () => {
        setFormPage("");
        setFormSection("");
        setTitle("");
        setSubtitle("");
        setDescriptionsText("");
        setIsActive(true);
        setOrder(0);
        setFormSections([]);
        setSectionUploadingIndex(null);
    };

    const openAdd = () => {
        setEditing(null);
        resetForm();
        setOpenModal(true);
    };

    const openEdit = (row: ContentRow) => {
        setEditing(row);
        setFormPage(row.page || "");
        setFormSection(row.section || "");
        setTitle(row.title || "");
        setSubtitle(row.subtitle || "");
        setDescriptionsText((row.descriptions || []).join("\n"));
        setIsActive(row.isActive);
        setOrder(row.order ?? 0);
        setFormSections(
            (row.sections || []).map((s: any) => ({
                title: s.title || "",
                description: s.description || "",
                image: s.image || "",
                buttonText: s.buttonText || "",
                buttonLink: s.buttonLink || "",
                isActive: typeof s.isActive === "boolean" ? s.isActive : true,
            }))
        );
        setOpenModal(true);
    };

    const handleCloseModal = () => {
        setOpenModal(false);
        setEditing(null);
        resetForm();
    };

    const loadContents = useCallback(async () => {
        setLoading(true);
        try {
            const res = (await Request.get("/content")) as ContentApiResponse | any;
            const listRaw = (res?.data ?? res) as any[];
            const mapped: ContentRow[] = (Array.isArray(listRaw) ? listRaw : []).map((c: any) => ({
                id: c._id || c.id,
                page: c.page,
                section: c.section,
                title: c.title,
                subtitle: c.subtitle,
                descriptions: c.descriptions ?? [],
                sections: c.sections ?? [],
                isActive: Boolean(c.isActive),
                order: Number(c.order ?? 0),
                createdAt: c.createdAt,
                updatedAt: c.updatedAt,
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
        loadContents();
    }, [loadContents]);

    // Lắng nghe tín hiệu từ extra (contentMode) để mở dialog edit/delete
    useEffect(() => {
        if (!modalPayload || typeof modalPayload !== "object" || !modalPayload.contentMode) return;
        const mode = modalPayload.contentMode as "edit" | "delete";
        if (!selected) return;
        if (mode === "edit") {
            openEdit(selected);
        } else if (mode === "delete") {
            handleDelete(selected);
        }
    }, [modalPayload, selected]);

    const buildPayload = (forUpdate: boolean) => {
        const descriptions = descriptionsText
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean);

        const sectionsPayload = formSections
            .map((s) => ({
                title: s.title.trim(),
                description: s.description.trim(),
                image: s.image?.trim() || undefined,
                buttonText: s.buttonText?.trim() || undefined,
                buttonLink: s.buttonLink?.trim() || undefined,
                isActive: typeof s.isActive === "boolean" ? s.isActive : true,
            }))
            .filter((s) => s.title || s.description);

        if (forUpdate) {
            // Bám theo UpdateContentData: không đổi page/section
            return {
                title: title.trim(),
                subtitle: subtitle.trim(),
                descriptions,
                sections: sectionsPayload,
                isActive,
                order: Number.isFinite(order) ? order : 0,
            };
        }

        return {
            page: formPage.trim(),
            section: formSection.trim(),
            title: title.trim(),
            subtitle: subtitle.trim(),
            descriptions,
            sections: sectionsPayload,
            isActive,
            order: Number.isFinite(order) ? order : 0,
        };
    };

    const handleSave = async () => {
        const isUpdate = Boolean(editing);
        if (!title.trim()) return;
        if (!isUpdate && (!formPage.trim() || !formSection.trim())) return;

        setSaving(true);
        try {
            const payload = buildPayload(isUpdate);
            if (editing) {
                await Request.patch(`/content/${editing.id}`, payload);
            } else {
                await Request.post("/content", payload);
            }
            handleCloseModal();
            loadContents();
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (row: ContentRow) => {
        if (!window.confirm(`Bạn chắc chắn muốn xoá content "${row.title}"?`)) return;
        try {
            await Request.delete(`/content/${row.id}`);
            loadContents();
        } catch {
            // ignore
        }
    };

    const handleUploadSectionImage = async (index: number, file: File | null | undefined) => {
        if (!file) return;
        const formData = new FormData();
        formData.append("file", file);
        try {
            setSectionUploadingIndex(index);
            const res: any = await Request.post("/upload", formData);
            const url = (res?.secure_url || res?.data?.secure_url) as string | undefined;
            if (!url) return;
            setFormSections((prev) =>
                prev.map((s, i) => (i === index ? { ...s, image: url } : s))
            );
        } finally {
            setSectionUploadingIndex((current) => (current === index ? null : current));
        }
    };

    const pageOptions = useMemo(
        () => Array.from(new Set(rows.map((r) => r.page).filter(Boolean))) as string[],
        [rows]
    );

    const filteredRows = useMemo(() => {
        let data = rows;
        if (searchTerm.trim()) {
            const q = searchTerm.trim().toLowerCase();
            data = data.filter(
                (r) =>
                    r.title.toLowerCase().includes(q) ||
                    (r.subtitle ?? "").toLowerCase().includes(q) ||
                    r.page.toLowerCase().includes(q) ||
                    (r.section ?? "").toLowerCase().includes(q)
            );
        }
        if (pageFilter) {
            data = data.filter((r) => r.page === pageFilter);
        }
        if (activeFilter === "active") {
            data = data.filter((r) => r.isActive);
        } else if (activeFilter === "inactive") {
            data = data.filter((r) => !r.isActive);
        }
        return data;
    }, [rows, searchTerm, pageFilter, activeFilter]);

    const columns: GridColDef[] = [
        {
            field: "page",
            headerName: "Page",
            width: 140,
        },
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
            field: "subtitle",
            headerName: "Mô tả ngắn",
            flex: 1,
            minWidth: 220,
        },
        {
            field: "sections",
            headerName: "Số section con",
            width: 140,
            valueGetter: (p) => (Array.isArray(p.row.sections) ? p.row.sections.length : 0),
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

    const canSave =
        title.trim() &&
        descriptionsText.trim() &&
        (editing ? true : formPage.trim() && formSection.trim());

    useHeaderAction({
        label: width !== "xs" ? "+ Content mới" : "CREATE",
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
                                    placeholder="Tiêu đề, page, section..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6} md={4}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Page</InputLabel>
                                    <Select
                                        value={pageFilter}
                                        label="Page"
                                        onChange={(e) => setPageFilter(String(e.target.value))}
                                    >
                                        <MenuItem value="">Tất cả</MenuItem>
                                        {pageOptions.map((p) => (
                                            <MenuItem key={p} value={p}>
                                                {p}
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
                            Quản lý content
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
                <DialogTitle>{editing ? "Chỉnh sửa content" : "Thêm content"}</DialogTitle>
                <DialogContent dividers>
                    <Grid container spacing={2}>
                        <Grid item xs={12} md={4}>
                            <StyleColumnGap10>
                                <TextField
                                    size="small"
                                    label="Page"
                                    value={formPage}
                                    onChange={(e) => setFormPage(e.target.value)}
                                    fullWidth
                                    required
                                    disabled={!!editing}
                                />
                            </StyleColumnGap10>
                        </Grid>
                        <Grid item xs={12} md={4}>
                            <StyleColumnGap10>
                                <TextField
                                    size="small"
                                    label="Section"
                                    value={formSection}
                                    onChange={(e) => setFormSection(e.target.value)}
                                    fullWidth
                                    required
                                    disabled={!!editing}
                                />
                            </StyleColumnGap10>
                        </Grid>
                        <Grid item xs={12} md={4}>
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

                        <Grid item xs={12}>
                            <StyleColumnGap10>
                                <TextField
                                    size="small"
                                    label="Tiêu đề"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    fullWidth
                                    required
                                />
                            </StyleColumnGap10>
                        </Grid>
                        <Grid item xs={12}>
                            <StyleColumnGap10>
                                <TextField
                                    size="small"
                                    label="Mô tả ngắn"
                                    value={subtitle}
                                    onChange={(e) => setSubtitle(e.target.value)}
                                    fullWidth
                                />
                            </StyleColumnGap10>
                        </Grid>
                        <Grid item xs={12}>
                            <StyleColumnGap10>
                                <TextField
                                    size="small"
                                    label="Descriptions (mỗi dòng là 1 đoạn)"
                                    value={descriptionsText}
                                    onChange={(e) => setDescriptionsText(e.target.value)}
                                    fullWidth
                                    multiline
                                    minRows={4}
                                />
                            </StyleColumnGap10>
                        </Grid>
                        <Grid item xs={12} md={4}>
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

                        {/* Sections (optional) */}
                        <Grid item xs={12}>
                            <Box sx={{ mt: 2, mb: 1 }}>
                                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                                    Content Sections (tuỳ chọn)
                                </Typography>
                                <Typography variant="body2" color="text.secondary">
                                    Bạn có thể tạo content mà không cần sections. Mỗi section có tiêu đề, nội dung, link
                                    và trạng thái riêng.
                                </Typography>
                            </Box>
                        </Grid>
                        <Grid item xs={12}>
                            <Button
                                variant="outlined"
                                size="small"
                                onClick={() =>
                                    setFormSections((prev) => [
                                        ...prev,
                                        {
                                            title: "",
                                            description: "",
                                            image: "",
                                            buttonText: "",
                                            buttonLink: "",
                                            isActive: true,
                                        },
                                    ])
                                }
                            >
                                Thêm section
                            </Button>
                        </Grid>

                        {formSections.map((sec, idx) => (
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
                                            mb: 1,
                                        }}
                                    >
                                        <Typography variant="subtitle2">Section #{idx + 1}</Typography>
                                        <Button
                                            color="error"
                                            size="small"
                                            onClick={() =>
                                                setFormSections((prev) =>
                                                    prev.filter((_, sectionIdx) => sectionIdx !== idx)
                                                )
                                            }
                                        >
                                            Xoá section
                                        </Button>
                                    </Box>

                                    <Grid container spacing={2}>
                                        <Grid item xs={12} md={6}>
                                            <TextField
                                                size="small"
                                                fullWidth
                                                label="Section title"
                                                value={sec.title}
                                                onChange={(e) => {
                                                    const value = e.target.value;
                                                    setFormSections((prev) =>
                                                        prev.map((s, i) =>
                                                            i === idx ? { ...s, title: value } : s
                                                        )
                                                    );
                                                }}
                                            />
                                        </Grid>
                                        <Grid item xs={12} md={6}>
                                            <TextField
                                                size="small"
                                                fullWidth
                                                label="Button text (tuỳ chọn)"
                                                value={sec.buttonText || ""}
                                                onChange={(e) => {
                                                    const value = e.target.value;
                                                    setFormSections((prev) =>
                                                        prev.map((s, i) =>
                                                            i === idx ? { ...s, buttonText: value } : s
                                                        )
                                                    );
                                                }}
                                            />
                                        </Grid>
                                        <Grid item xs={12}>
                                            <TextField
                                                size="small"
                                                fullWidth
                                                multiline
                                                minRows={3}
                                                label="Mô tả section"
                                                value={sec.description}
                                                onChange={(e) => {
                                                    const value = e.target.value;
                                                    setFormSections((prev) =>
                                                        prev.map((s, i) =>
                                                            i === idx ? { ...s, description: value } : s
                                                        )
                                                    );
                                                }}
                                            />
                                        </Grid>
                                        <Grid item xs={12} md={6}>
                                            <TextField
                                                size="small"
                                                fullWidth
                                                label="Button link (tuỳ chọn)"
                                                value={sec.buttonLink || ""}
                                                onChange={(e) => {
                                                    const value = e.target.value;
                                                    setFormSections((prev) =>
                                                        prev.map((s, i) =>
                                                            i === idx ? { ...s, buttonLink: value } : s
                                                        )
                                                    );
                                                }}
                                            />
                                        </Grid>
                                        <Grid item xs={12} md={3}>
                                            <FormControl fullWidth size="small">
                                                <InputLabel>Trạng thái</InputLabel>
                                                <Select
                                                    label="Trạng thái"
                                                    value={sec.isActive ? "active" : "inactive"}
                                                    onChange={(e) => {
                                                        const value = e.target.value === "active";
                                                        setFormSections((prev) =>
                                                            prev.map((s, i) =>
                                                                i === idx ? { ...s, isActive: value } : s
                                                            )
                                                        );
                                                    }}
                                                >
                                                    <MenuItem value="active">Đang dùng</MenuItem>
                                                    <MenuItem value="inactive">Tắt</MenuItem>
                                                </Select>
                                            </FormControl>
                                        </Grid>
                                        <Grid item xs={12} md={3}>
                                            <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                                                <Button
                                                    size="small"
                                                    component="label"
                                                    variant="outlined"
                                                    disabled={sectionUploadingIndex === idx}
                                                >
                                                    {sectionUploadingIndex === idx
                                                        ? "Đang upload..."
                                                        : sec.image
                                                        ? "Đổi ảnh section"
                                                        : "Upload ảnh section"}
                                                    <input
                                                        hidden
                                                        type="file"
                                                        accept="image/*"
                                                        onChange={(e) =>
                                                            handleUploadSectionImage(
                                                                idx,
                                                                e.target.files?.[0]
                                                            )
                                                        }
                                                    />
                                                </Button>
                                                {sec.image && (
                                                    <Box
                                                        sx={{
                                                            mt: 0.5,
                                                            borderRadius: 1,
                                                            overflow: "hidden",
                                                            border: "1px solid rgba(0,0,0,0.12)",
                                                            width: "100%",
                                                            maxWidth: 120,
                                                            height: 80,
                                                        }}
                                                    >
                                                        <img
                                                            src={sec.image}
                                                            alt={`section-${idx}`}
                                                            style={{
                                                                width: "100%",
                                                                height: "100%",
                                                                objectFit: "cover",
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

