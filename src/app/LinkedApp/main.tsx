"use client";

import { Request } from "@/api/request";
import { PeopleActions } from "@/redux/people";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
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

type LinkedAppStatus = "ACTIVE" | "INACTIVE";

interface LinkedAppRow {
    id: string;
    name: string;
    url: string;
    description?: string;
    icon?: string;
    image?: string;
    category?: string;
    isActive: boolean;
    order: number;
    openInNewTab: boolean;
    metadata?: {
        story?: string;
        features?: string[];
        capabilities?: string[];
        stats?: {
            users?: string;
            photos?: string;
            rating?: string;
            satisfaction?: string;
        };
    };
}

interface LinkedAppApiResponse {
    success?: boolean;
    message?: string;
    data?: any[];
}

export default function LinkedAppMain() {
    const dispatch = useDispatch();
    const width = useSelector((state: any) => state.display.width);
    const modalPayload = useSelector((state: any) => state.modal.data);
    const selected = useSelector((state: any) => state.people.data) as LinkedAppRow | null;

    const [rows, setRows] = useState<LinkedAppRow[]>([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(0);
    const [pageSize, setPageSize] = useState(10);

    const [openModal, setOpenModal] = useState(false);
    const [editing, setEditing] = useState<LinkedAppRow | null>(null);
    const [saving, setSaving] = useState(false);

    const [name, setName] = useState("");
    const [category, setCategory] = useState("");
    const [url, setUrl] = useState("");
    const [description, setDescription] = useState("");
    const [icon, setIcon] = useState("");
    const [image, setImage] = useState("");
    const [isActive, setIsActive] = useState(true);
    const [openInNewTab, setOpenInNewTab] = useState(true);
    const [order, setOrder] = useState<number>(0);

    const [metaStory, setMetaStory] = useState("");
    const [metaFeatures, setMetaFeatures] = useState("");
    const [metaCapabilities, setMetaCapabilities] = useState("");
    const [metaUsers, setMetaUsers] = useState("");
    const [metaPhotos, setMetaPhotos] = useState("");
    const [metaRating, setMetaRating] = useState("");
    const [metaSatisfaction, setMetaSatisfaction] = useState("");

    const [searchTerm, setSearchTerm] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [filterExpanded, setFilterExpanded] = useState(true);

    const resetForm = () => {
        setName("");
        setCategory("");
        setUrl("");
        setDescription("");
        setIcon("");
        setImage("");
        setIsActive(true);
        setOpenInNewTab(true);
        setOrder(0);
        setMetaStory("");
        setMetaFeatures("");
        setMetaCapabilities("");
        setMetaUsers("");
        setMetaPhotos("");
        setMetaRating("");
        setMetaSatisfaction("");
    };

    const openAdd = () => {
        setEditing(null);
        resetForm();
        setOpenModal(true);
    };

    const openEdit = (row: LinkedAppRow) => {
        setEditing(row);
        setName(row.name);
        setCategory(row.category || "");
        setUrl(row.url);
        setDescription(row.description || "");
        setIcon(row.icon || "");
        setImage(row.image || "");
        setIsActive(row.isActive);
        setOpenInNewTab(row.openInNewTab);
        setOrder(row.order ?? 0);

        const meta = row.metadata || {};
        setMetaStory(meta.story || "");
        setMetaFeatures((meta.features || []).join(", "));
        setMetaCapabilities((meta.capabilities || []).join(", "));
        setMetaUsers(meta.stats?.users || "");
        setMetaPhotos(meta.stats?.photos || "");
        setMetaRating(meta.stats?.rating || "");
        setMetaSatisfaction(meta.stats?.satisfaction || "");

        setOpenModal(true);
    };

    const handleCloseModal = () => {
        setOpenModal(false);
        setEditing(null);
        resetForm();
    };

    const loadApps = useCallback(async () => {
        setLoading(true);
        try {
            const res = (await Request.get("/linked-apps/admin")) as LinkedAppApiResponse | any;
            const listRaw = (res?.data ?? res) as any[];
            const mapped: LinkedAppRow[] = (Array.isArray(listRaw) ? listRaw : []).map((a: any) => ({
                id: a._id || a.id,
                name: a.name,
                url: a.url,
                description: a.description,
                icon: a.icon,
                image: a.image,
                category: a.category,
                isActive: Boolean(a.isActive),
                order: Number(a.order ?? 0),
                openInNewTab: Boolean(a.openInNewTab),
                metadata: a.metadata,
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
    }, []);

    useEffect(() => {
        loadApps();
    }, [loadApps]);

    // Lắng nghe tín hiệu từ extra (linkedAppMode) để mở dialog edit/delete
    useEffect(() => {
        if (!modalPayload || typeof modalPayload !== "object" || !modalPayload.linkedAppMode) return;
        const mode = modalPayload.linkedAppMode as "edit" | "delete";
        if (!selected) return;
        if (mode === "edit") {
            openEdit(selected);
        } else if (mode === "delete") {
            handleDelete(selected);
        }
    }, [modalPayload, selected]);

    const buildMetadata = () => {
        const meta: any = {};
        if (metaStory.trim()) meta.story = metaStory.trim();
        const splitComma = (val: string) =>
            val
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean);
        const featuresArr = splitComma(metaFeatures);
        const capsArr = splitComma(metaCapabilities);
        if (featuresArr.length) meta.features = featuresArr;
        if (capsArr.length) meta.capabilities = capsArr;

        const stats: any = {};
        if (metaUsers.trim()) stats.users = metaUsers.trim();
        if (metaPhotos.trim()) stats.photos = metaPhotos.trim();
        if (metaRating.trim()) stats.rating = metaRating.trim();
        if (metaSatisfaction.trim()) stats.satisfaction = metaSatisfaction.trim();
        if (Object.keys(stats).length) meta.stats = stats;

        if (Object.keys(meta).length === 0) return undefined;
        return meta;
    };

    const handleSave = async () => {
        if (!name.trim() || !url.trim()) return;
        setSaving(true);
        try {
            const payload: any = {
                name: name.trim(),
                url: url.trim(),
                description: description.trim() || undefined,
                icon: icon.trim() || undefined,
                image: image.trim() || undefined,
                category: category || undefined,
                isActive,
                order: Number.isFinite(order) ? order : 0,
                openInNewTab,
                metadata: buildMetadata(),
            };
            if (!payload.metadata) delete payload.metadata;

            if (editing) {
                await Request.patch(`/linked-apps/${editing.id}`, payload);
            } else {
                await Request.post("/linked-apps", payload);
            }
            handleCloseModal();
            loadApps();
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (row: LinkedAppRow) => {
        if (!window.confirm(`Bạn chắc chắn muốn xoá ứng dụng "${row.name}"?`)) return;
        try {
            await Request.delete(`/linked-apps/${row.id}`);
            loadApps();
        } catch {
            // ignore
        }
    };

    const columns: GridColDef[] = [
        {
            field: "icon",
            headerName: "Icon",
            width: 80,
            renderCell: (params) => {
                const iconVal = params.value as string | undefined;
                if (!iconVal) {
                    return (
                        <Box
                            sx={{
                                width: 32,
                                height: 32,
                                borderRadius: 1,
                                bgcolor: "primary.main",
                                color: "#fff",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontWeight: 600,
                            }}
                        >
                            {String(params.row.name || "?")[0]}
                        </Box>
                    );
                }
                if (iconVal.startsWith("http")) {
                    return (
                        <img
                            src={iconVal}
                            alt={params.row.name}
                            style={{ width: 32, height: 32, objectFit: "contain", borderRadius: 4 }}
                        />
                    );
                }
                return (
                    <Box sx={{ fontSize: 24 }}>
                        {iconVal}
                    </Box>
                );
            },
        },
        {
            field: "name",
            headerName: "Tên ứng dụng",
            flex: 1.2,
            minWidth: 180,
            renderCell: (params) => (
                <Box sx={{ display: "flex", flexDirection: "column" }}>
                    <Typography sx={{ fontSize: 14, fontWeight: 500 }}>{params.row.name}</Typography>
                    {params.row.category && (
                        <Typography sx={{ fontSize: 12, color: "text.secondary" }}>{params.row.category}</Typography>
                    )}
                </Box>
            ),
        },
        {
            field: "url",
            headerName: "URL",
            flex: 1.5,
            minWidth: 220,
            renderCell: (params) => (
                <Button
                    size="small"
                    variant="text"
                    endIcon={<OpenInNewIcon fontSize="small" />}
                    onClick={(e) => {
                        e.stopPropagation();
                        const row = params.row as LinkedAppRow;
                        if (row.openInNewTab) {
                            window.open(row.url, "_blank", "noopener,noreferrer");
                        } else {
                            window.location.href = row.url;
                        }
                    }}
                    sx={{ textTransform: "none", justifyContent: "flex-start" }}
                >
                    <Typography
                        component="span"
                        sx={{
                            maxWidth: 220,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                        }}
                    >
                        {params.row.url}
                    </Typography>
                </Button>
            ),
        },
        {
            field: "description",
            headerName: "Mô tả",
            flex: 1.5,
            minWidth: 220,
        },
        {
            field: "isActive",
            headerName: "Hoạt động",
            width: 110,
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
    ];

    const canSave = name.trim() && url.trim();

    useHeaderAction({
        label: width !== "xs" ? "+ ỨNG DỤNG LIÊN KẾT" : "CREATE",
        onClick: openAdd,
    });

    const categoryOptions = useMemo(
        () => Array.from(new Set(rows.map((r) => r.category).filter(Boolean))) as string[],
        [rows]
    );

    const filteredRows = useMemo(() => {
        let data = rows;
        if (searchTerm.trim()) {
            const q = searchTerm.trim().toLowerCase();
            data = data.filter(
                (r) =>
                    r.name.toLowerCase().includes(q) ||
                    (r.category ?? "").toLowerCase().includes(q) ||
                    (r.description ?? "").toLowerCase().includes(q) ||
                    r.url.toLowerCase().includes(q)
            );
        }
        if (categoryFilter) {
            data = data.filter((r) => (r.category ?? "") === categoryFilter);
        }
        if (statusFilter === "active") {
            data = data.filter((r) => r.isActive);
        } else if (statusFilter === "inactive") {
            data = data.filter((r) => !r.isActive);
        }
        return data;
    }, [rows, searchTerm, categoryFilter, statusFilter]);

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
                                    placeholder="Tên, URL, mô tả..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6} md={4}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Danh mục</InputLabel>
                                    <Select
                                        value={categoryFilter}
                                        label="Danh mục"
                                        onChange={(e) => setCategoryFilter(String(e.target.value))}
                                    >
                                        <MenuItem value="">Tất cả</MenuItem>
                                        {categoryOptions.map((c) => (
                                            <MenuItem key={c} value={c}>
                                                {c}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item xs={12} sm={6} md={4}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Trạng thái</InputLabel>
                                    <Select
                                        value={statusFilter}
                                        label="Trạng thái"
                                        onChange={(e) => setStatusFilter(String(e.target.value))}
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
                    <DataGrid
                        rows={filteredRows}
                        columns={columns}
                        rowCount={filteredRows.length}
                        paginationMode="client"
                        paginationModel={{ page, pageSize }}
                        onPaginationModelChange={(model) => {
                            setPage(model.page);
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
                <DialogTitle>{editing ? "Chỉnh sửa ứng dụng liên kết" : "Thêm ứng dụng liên kết"}</DialogTitle>
                <DialogContent dividers>
                    <Grid container spacing={2}>
                        <Grid item xs={12} md={6}>
                            <StyleColumnGap10>
                                <TextField
                                    size="small"
                                    label="Tên ứng dụng"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    fullWidth
                                    required
                                />
                            </StyleColumnGap10>
                        </Grid>
                        <Grid item xs={12} md={6}>
                            <FormControl size="small" fullWidth>
                                <InputLabel>Danh mục</InputLabel>
                                <Select
                                    value={category}
                                    label="Danh mục"
                                    onChange={(e) => setCategory(String(e.target.value))}
                                >
                                    <MenuItem value="">Mặc định</MenuItem>
                                    <MenuItem value="photography">Photography</MenuItem>
                                    <MenuItem value="utility">Utility</MenuItem>
                                    <MenuItem value="entertainment">Entertainment</MenuItem>
                                    <MenuItem value="education">Education</MenuItem>
                                    <MenuItem value="productivity">Productivity</MenuItem>
                                    <MenuItem value="other">Other</MenuItem>
                                </Select>
                            </FormControl>
                        </Grid>

                        <Grid item xs={12}>
                            <StyleColumnGap10>
                                <TextField
                                    size="small"
                                    label="URL"
                                    value={url}
                                    onChange={(e) => setUrl(e.target.value)}
                                    fullWidth
                                    required
                                />
                            </StyleColumnGap10>
                        </Grid>

                        <Grid item xs={12}>
                            <StyleColumnGap10>
                                <TextField
                                    size="small"
                                    label="Mô tả"
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    fullWidth
                                    multiline
                                    minRows={3}
                                />
                            </StyleColumnGap10>
                        </Grid>

                        <Grid item xs={12} md={6}>
                            <StyleColumnGap10>
                                <TextField
                                    size="small"
                                    label="Icon (URL hoặc Emoji)"
                                    value={icon}
                                    onChange={(e) => setIcon(e.target.value)}
                                    fullWidth
                                />
                            </StyleColumnGap10>
                        </Grid>
                        <Grid item xs={12} md={6}>
                            <StyleColumnGap10>
                                <TextField
                                    size="small"
                                    label="Ảnh preview (URL)"
                                    value={image}
                                    onChange={(e) => setImage(e.target.value)}
                                    fullWidth
                                />
                            </StyleColumnGap10>
                        </Grid>

                        <Grid item xs={12} md={4}>
                            <StyleColumnGap10>
                                <Typography variant="body2" color="text.secondary">
                                    Đang hoạt động
                                </Typography>
                                <Switch
                                    checked={isActive}
                                    onChange={(e) => setIsActive(e.target.checked)}
                                    color="primary"
                                />
                            </StyleColumnGap10>
                        </Grid>
                        <Grid item xs={12} md={4}>
                            <StyleColumnGap10>
                                <Typography variant="body2" color="text.secondary">
                                    Mở trong tab mới
                                </Typography>
                                <Switch
                                    checked={openInNewTab}
                                    onChange={(e) => setOpenInNewTab(e.target.checked)}
                                    color="primary"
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

                        <Grid item xs={12}>
                            <Typography variant="subtitle2" sx={{ mt: 1, mb: 1 }}>
                                Metadata (tuỳ chọn)
                            </Typography>
                        </Grid>

                        <Grid item xs={12}>
                            <StyleColumnGap10>
                                <TextField
                                    size="small"
                                    label="Story"
                                    value={metaStory}
                                    onChange={(e) => setMetaStory(e.target.value)}
                                    fullWidth
                                    multiline
                                    minRows={2}
                                />
                            </StyleColumnGap10>
                        </Grid>

                        <Grid item xs={12} md={6}>
                            <StyleColumnGap10>
                                <TextField
                                    size="small"
                                    label="Features (cách nhau bởi dấu phẩy)"
                                    value={metaFeatures}
                                    onChange={(e) => setMetaFeatures(e.target.value)}
                                    fullWidth
                                />
                            </StyleColumnGap10>
                        </Grid>
                        <Grid item xs={12} md={6}>
                            <StyleColumnGap10>
                                <TextField
                                    size="small"
                                    label="Capabilities (cách nhau bởi dấu phẩy)"
                                    value={metaCapabilities}
                                    onChange={(e) => setMetaCapabilities(e.target.value)}
                                    fullWidth
                                />
                            </StyleColumnGap10>
                        </Grid>

                        <Grid item xs={12} md={3}>
                            <StyleColumnGap10>
                                <TextField
                                    size="small"
                                    label="Users"
                                    value={metaUsers}
                                    onChange={(e) => setMetaUsers(e.target.value)}
                                    fullWidth
                                />
                            </StyleColumnGap10>
                        </Grid>
                        <Grid item xs={12} md={3}>
                            <StyleColumnGap10>
                                <TextField
                                    size="small"
                                    label="Photos"
                                    value={metaPhotos}
                                    onChange={(e) => setMetaPhotos(e.target.value)}
                                    fullWidth
                                />
                            </StyleColumnGap10>
                        </Grid>
                        <Grid item xs={12} md={3}>
                            <StyleColumnGap10>
                                <TextField
                                    size="small"
                                    label="Rating"
                                    value={metaRating}
                                    onChange={(e) => setMetaRating(e.target.value)}
                                    fullWidth
                                />
                            </StyleColumnGap10>
                        </Grid>
                        <Grid item xs={12} md={3}>
                            <StyleColumnGap10>
                                <TextField
                                    size="small"
                                    label="Satisfaction"
                                    value={metaSatisfaction}
                                    onChange={(e) => setMetaSatisfaction(e.target.value)}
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

