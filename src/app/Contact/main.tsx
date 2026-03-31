"use client";

import { Request } from "@/api/request";
import { PeopleActions } from "@/redux/people";
import AddIcon from "@mui/icons-material/Add";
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
    Typography
} from "@mui/material";
import { DataGrid, GridColDef } from "@mui/x-data-grid";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useHeaderAction } from "../_components/HeaderActionContext";
import { ManagementFilter } from "../_components/ManagementFilter";
import { ManagementShell } from "../_components/ManagementShell";
import { ManagementTableCard } from "../_components/ManagementTableCard";
import { StyleColumnGap10 } from "../style-mui";

interface IconOption {
    name: string;
    value: string;
    emoji: string;
    description: string;
}

const CONTACT_ICONS: IconOption[] = [
    { name: "Email", value: "mail", emoji: "📧", description: "Email address" },
    { name: "Phone", value: "phone", emoji: "📞", description: "Phone number" },
    { name: "Address", value: "location", emoji: "📍", description: "Physical address" },
    { name: "Website", value: "globe", emoji: "🌐", description: "Website URL" },
    { name: "Fax", value: "fax", emoji: "📠", description: "Fax number" },
    { name: "Mobile", value: "mobile", emoji: "📱", description: "Mobile phone" },
];

const SOCIAL_ICONS: IconOption[] = [
    { name: "Facebook", value: "facebook", emoji: "📘", description: "Facebook profile" },
    { name: "Twitter", value: "twitter", emoji: "🐦", description: "Twitter profile" },
    { name: "Instagram", value: "instagram", emoji: "📷", description: "Instagram profile" },
    { name: "LinkedIn", value: "linkedin", emoji: "💼", description: "LinkedIn profile" },
    { name: "YouTube", value: "youtube", emoji: "📺", description: "YouTube channel" },
    { name: "TikTok", value: "tiktok", emoji: "🎵", description: "TikTok profile" },
    { name: "Zalo", value: "zalo", emoji: "💬", description: "Zalo contact" },
    { name: "Telegram", value: "telegram", emoji: "✈️", description: "Telegram channel" },
    { name: "WhatsApp", value: "whatsapp", emoji: "💚", description: "WhatsApp contact" },
    { name: "Skype", value: "skype", emoji: "💙", description: "Skype contact" },
    { name: "Discord", value: "discord", emoji: "🎮", description: "Discord server" },
    { name: "GitHub", value: "github", emoji: "🐙", description: "GitHub profile" },
];

const ALL_ICONS: IconOption[] = [...CONTACT_ICONS, ...SOCIAL_ICONS];

const getIconByValue = (value: string): IconOption | undefined =>
    ALL_ICONS.find((icon) => icon.value === value);

const getIconByType = (type: string): IconOption[] => {
    switch (type) {
        case "email":
        case "phone":
        case "address":
            return CONTACT_ICONS;
        case "social":
            return SOCIAL_ICONS;
        default:
            return ALL_ICONS;
    }
};

interface ContactRow {
    id: string;
    type: string;
    label: string;
    value: string;
    icon?: string;
    isActive: boolean;
    order: number;
    createdAt?: string;
    updatedAt?: string;
}

interface ContactApiResponse {
    success?: boolean;
    message?: string;
    data?: any[];
}

export default function ContactMain() {
    const dispatch = useDispatch();
    const width = useSelector((state: any) => state.display.width);
    const modalPayload = useSelector((state: any) => state.modal.data);
    const selected = useSelector((state: any) => state.people.data) as ContactRow | null;

    const [rows, setRows] = useState<ContactRow[]>([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(0);
    const [pageSize, setPageSize] = useState(10);

    const [searchTerm, setSearchTerm] = useState("");
    const [typeFilter, setTypeFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [filterExpanded, setFilterExpanded] = useState(true);

    const [openModal, setOpenModal] = useState(false);
    const [editing, setEditing] = useState<ContactRow | null>(null);
    const [saving, setSaving] = useState(false);

    const [type, setType] = useState("");
    const [label, setLabel] = useState("");
    const [value, setValue] = useState("");
    const [icon, setIcon] = useState("");
    const [isActive, setIsActive] = useState(true);
    const [order, setOrder] = useState<number>(0);

    const resetForm = () => {
        setType("");
        setLabel("");
        setValue("");
        setIcon("");
        setIsActive(true);
        setOrder(0);
    };

    const openAdd = () => {
        setEditing(null);
        resetForm();
        setOpenModal(true);
    };

    const openEdit = (row: ContactRow) => {
        setEditing(row);
        setType(row.type || "");
        setLabel(row.label || "");
        setValue(row.value || "");
        setIcon(row.icon || "");
        setIsActive(row.isActive);
        setOrder(row.order ?? 0);
        setOpenModal(true);
    };

    const handleCloseModal = () => {
        setOpenModal(false);
        setEditing(null);
        resetForm();
    };

    const loadContacts = useCallback(async () => {
        setLoading(true);
        try {
            const res = (await Request.get("/contact/admin")) as ContactApiResponse | any;
            const listRaw = (res?.data ?? res) as any[];
            const mapped: ContactRow[] = (Array.isArray(listRaw) ? listRaw : []).map((c: any) => ({
                id: c._id || c.id,
                type: c.type,
                label: c.label,
                value: c.value,
                icon: c.icon,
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
        loadContacts();
    }, [loadContacts]);

    // Lắng nghe tín hiệu từ extra (contactMode) để mở dialog edit/delete
    useEffect(() => {
        if (!modalPayload || typeof modalPayload !== "object" || !modalPayload.contactMode) return;
        const mode = modalPayload.contactMode as "edit" | "delete";
        if (!selected) return;
        if (mode === "edit") {
            openEdit(selected);
        } else if (mode === "delete") {
            handleDelete(selected);
        }
    }, [modalPayload, selected]);

    const handleSave = async () => {
        if (!type.trim() || !label.trim() || !value.trim()) return;
        setSaving(true);
        try {
            const payload: any = {
                type: type.trim(),
                label: label.trim(),
                value: value.trim(),
                icon: icon.trim() || undefined,
                isActive,
                order: Number.isFinite(order) ? order : 0,
            };

            if (editing) {
                await Request.patch(`/contact/${editing.id}`, payload);
            } else {
                await Request.post("/contact", payload);
            }
            handleCloseModal();
            loadContacts();
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (row: ContactRow) => {
        if (!window.confirm(`Bạn chắc chắn muốn xoá liên hệ "${row.label}"?`)) return;
        try {
            await Request.delete(`/contact/${row.id}`);
            loadContacts();
        } catch {
            // ignore
        }
    };

    const typeOptions = useMemo(
        () => Array.from(new Set(rows.map((r) => r.type).filter(Boolean))) as string[],
        [rows]
    );

    const filteredRows = useMemo(() => {
        let data = rows;
        if (searchTerm.trim()) {
            const q = searchTerm.trim().toLowerCase();
            data = data.filter(
                (r) =>
                    r.label.toLowerCase().includes(q) ||
                    r.value.toLowerCase().includes(q) ||
                    (r.type ?? "").toLowerCase().includes(q)
            );
        }
        if (typeFilter) {
            data = data.filter((r) => r.type === typeFilter);
        }
        if (statusFilter === "active") {
            data = data.filter((r) => r.isActive);
        } else if (statusFilter === "inactive") {
            data = data.filter((r) => !r.isActive);
        }
        return data;
    }, [rows, searchTerm, typeFilter, statusFilter]);

    const columns: GridColDef[] = [
        {
            field: "type",
            headerName: "Loại",
            width: 120,
        },
        {
            field: "label",
            headerName: "Nhãn",
            flex: 1,
            minWidth: 160,
        },
        {
            field: "value",
            headerName: "Giá trị",
            flex: 1.5,
            minWidth: 220,
        },
        {
            field: "icon",
            headerName: "Icon",
            width: 180,
            renderCell: (params) => {
                const iconVal = params.value as string | undefined;
                if (!iconVal) return <Typography variant="body2">—</Typography>;
                const iconData = getIconByValue(iconVal);
                if (!iconData) {
                    return (
                        <Typography variant="body2" noWrap>
                            {iconVal}
                        </Typography>
                    );
                }
                return (
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1, overflow: "hidden" }}>
                        <span style={{ fontSize: 18 }}>{iconData.emoji}</span>
                        <Typography
                            variant="body2"
                            noWrap
                            sx={{ color: "text.secondary", maxWidth: 110 }}
                        >
                            {iconData.name}
                        </Typography>
                    </Box>
                );
            },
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
        {
            field: "createdAt",
            headerName: "Ngày tạo",
            width: 130,
            valueGetter: (p) =>
                p.row.createdAt ? new Date(p.row.createdAt).toLocaleDateString("vi-VN") : "",
        },
    ];

    const canSave = type.trim() && label.trim() && value.trim();

    useHeaderAction({
        label: width !== "xs" ? "+ Liên hệ mới" : "CREATE",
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
                                    placeholder="Nhãn, giá trị, loại..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6} md={4}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Loại</InputLabel>
                                    <Select
                                        value={typeFilter}
                                        label="Loại"
                                        onChange={(e) => setTypeFilter(String(e.target.value))}
                                    >
                                        <MenuItem value="">Tất cả</MenuItem>
                                        {typeOptions.map((t) => (
                                            <MenuItem key={t} value={t}>
                                                {t}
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

            <Dialog open={openModal} onClose={handleCloseModal} maxWidth="sm" fullWidth>
                <DialogTitle>{editing ? "Chỉnh sửa liên hệ" : "Thêm liên hệ"}</DialogTitle>
                <DialogContent dividers>
                    <Grid container spacing={2}>
                        <Grid item xs={12} md={6}>
                            <StyleColumnGap10>
                                <FormControl fullWidth size="small" required>
                                    <InputLabel>Loại</InputLabel>
                                    <Select
                                        label="Loại"
                                        value={type}
                                        onChange={(e) => setType(String(e.target.value))}
                                    >
                                        <MenuItem value="email">Email</MenuItem>
                                        <MenuItem value="phone">Phone</MenuItem>
                                        <MenuItem value="address">Address</MenuItem>
                                        <MenuItem value="social">Social Media</MenuItem>
                                        <MenuItem value="other">Other</MenuItem>
                                    </Select>
                                </FormControl>
                            </StyleColumnGap10>
                        </Grid>
                        <Grid item xs={12} md={6}>
                            <StyleColumnGap10>
                                <TextField
                                    size="small"
                                    label="Nhãn"
                                    value={label}
                                    onChange={(e) => setLabel(e.target.value)}
                                    fullWidth
                                    required
                                />
                            </StyleColumnGap10>
                        </Grid>
                        <Grid item xs={12}>
                            <StyleColumnGap10>
                                <TextField
                                    size="small"
                                    label="Giá trị"
                                    value={value}
                                    onChange={(e) => setValue(e.target.value)}
                                    fullWidth
                                    required
                                />
                            </StyleColumnGap10>
                        </Grid>
                        <Grid item xs={12}>
                            <StyleColumnGap10>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Icon</InputLabel>
                                    <Select
                                        label="Icon"
                                        value={icon}
                                        onChange={(e) => setIcon(String(e.target.value))}
                                        displayEmpty
                                    >
                                        <MenuItem value="">
                                            <em>Không chọn</em>
                                        </MenuItem>
                                        {getIconByType(type || "").map((opt) => (
                                            <MenuItem key={opt.value} value={opt.value}>
                                                {opt.emoji} {opt.name}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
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
                    </Grid>
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleCloseModal}>Huỷ</Button>
                    <Button onClick={handleSave} disabled={!canSave || saving} startIcon={<AddIcon />}>
                        {saving ? "Đang lưu..." : editing ? "Cập nhật" : "Tạo mới"}
                    </Button>
                </DialogActions>
            </Dialog>
        </ManagementShell>
    );
}

