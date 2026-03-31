"use client";

import { Request } from "@/api/request";
import { PeopleActions } from "@/redux/people";
import RefreshOutlinedIcon from "@mui/icons-material/RefreshOutlined";
import {
    Avatar,
    Box,
    Button,
    Chip,
    Dialog,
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
import { ManagementFilter } from "../_components/ManagementFilter";
import { ManagementShell } from "../_components/ManagementShell";
import { ManagementTableCard } from "../_components/ManagementTableCard";

interface UserInfo {
    _id: string;
    fullName?: string;
    email?: string;
    avatar?: string;
}

interface ConversationRow {
    id: string;
    _id: string;
    userId: string;
    title: string;
    isActive: boolean;
    lastMessageAt: string;
    createdAt: string;
    updatedAt: string;
    lastMessage: { content: string; role: string; createdAt: string; imageUrls?: string[] } | null;
    messageCount: number;
    status: string;
}

interface ChatMessage {
    _id: string;
    content: string;
    role: string;
    imageUrls?: string[];
    createdAt: string;
}

export default function MessageMain() {
    const dispatch = useDispatch();
    const modalPayload = useSelector((state: any) => state.modal.data);
    const selected = useSelector((state: any) => state.people.data) as ConversationRow | null;

    const [rows, setRows] = useState<ConversationRow[]>([]);
    const [loading, setLoading] = useState(false);
    const [pageIndex, setPageIndex] = useState(0);
    const [pageSize, setPageSize] = useState(10);
    const [usersMap, setUsersMap] = useState<Record<string, UserInfo>>({});
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");
    const [minMessages, setMinMessages] = useState("");
    const [filterExpanded, setFilterExpanded] = useState(true);

    const [detailOpen, setDetailOpen] = useState(false);
    const [detailConversation, setDetailConversation] = useState<ConversationRow | null>(null);
    const [detailMessages, setDetailMessages] = useState<ChatMessage[]>([]);
    const [loadingMessages, setLoadingMessages] = useState(false);

    const loadConversations = useCallback(async () => {
        setLoading(true);
        try {
            const res: any = await Request.get("/chat/conversations-history");
            const listRaw = res?.data ?? res;
            const arr = Array.isArray(listRaw) ? listRaw : [];
            const mapped: ConversationRow[] = arr.map((c: any) => ({
                id: (c._id || c.id)?.toString(),
                _id: (c._id || c.id)?.toString(),
                userId: c.userId ?? "",
                title: c.title ?? "",
                isActive: Boolean(c.isActive),
                lastMessageAt: c.lastMessageAt ?? "",
                createdAt: c.createdAt ?? "",
                updatedAt: c.updatedAt ?? "",
                lastMessage: c.lastMessage ?? null,
                messageCount: Number(c.messageCount ?? 0),
                status: c.status ?? (c.isActive ? "active" : "inactive"),
            }));
            setRows(mapped);
            if (mapped.length > 0) {
                dispatch(PeopleActions.setPeople(mapped[0]));
            }
            const userIds = Array.from(new Set(mapped.map((r) => r.userId).filter(Boolean)));
            for (const uid of userIds) {
                try {
                    const uRes: any = await Request.get(`/dashboard/users/${uid}`);
                    const u = uRes?.data ?? uRes;
                    if (u && u._id) {
                        setUsersMap((prev) => ({ ...prev, [uid]: { _id: u._id, fullName: u.fullName, email: u.email, avatar: u.avatar } }));
                    }
                } catch {
                    // skip
                }
            }
        } catch {
            setRows([]);
        } finally {
            setLoading(false);
        }
    }, [dispatch]);

    useEffect(() => {
        loadConversations();
    }, [loadConversations]);

    const handleDeleteConversation = useCallback(async (row: ConversationRow) => {
        if (!window.confirm(`Xóa cuộc trò chuyện "${row.title}"?`)) return;
        try {
            await Request.delete(`/chat/conversations/${row.id}`);
            setDetailOpen(false);
            setDetailConversation(null);
            setDetailMessages([]);
            loadConversations();
        } catch {
            // ignore
        }
    }, [loadConversations]);

    useEffect(() => {
        if (!modalPayload || typeof modalPayload !== "object" || !modalPayload.messageMode) return;
        const mode = modalPayload.messageMode as "view" | "delete";
        if (!selected) return;
        if (mode === "view") {
            setDetailConversation(selected);
            setDetailOpen(true);
            setDetailMessages([]);
            setLoadingMessages(true);
            Request.get(`/chat/conversations/${selected.id}/messages`)
                .then((res: any) => {
                    const data = res?.data ?? res ?? [];
                    setDetailMessages(Array.isArray(data) ? data : []);
                })
                .catch(() => setDetailMessages([]))
                .finally(() => setLoadingMessages(false));
        } else if (mode === "delete") {
            handleDeleteConversation(selected);
        }
    }, [modalPayload, selected, handleDeleteConversation]);

    const handleDeleteMessage = async (messageId: string) => {
        try {
            await Request.delete(`/chat/messages/${messageId}`);
            if (detailConversation) {
                const next = detailMessages.filter((m) => m._id !== messageId);
                setDetailMessages(next);
            }
        } catch {
            // ignore
        }
    };

    const handleOpenDetail = (row: ConversationRow) => {
        setDetailConversation(row);
        setDetailOpen(true);
        setDetailMessages([]);
        setLoadingMessages(true);
        Request.get(`/chat/conversations/${row.id}/messages`)
            .then((res: any) => {
                const data = res?.data ?? res ?? [];
                setDetailMessages(Array.isArray(data) ? data : []);
            })
            .catch(() => setDetailMessages([]))
            .finally(() => setLoadingMessages(false));
    };

    const stats = useMemo(() => {
        const total = rows.length;
        const active = rows.filter((r) => r.status === "active" || r.isActive).length;
        const totalMessages = rows.reduce((s, r) => s + r.messageCount, 0);
        return {
            totalConversations: total,
            activeConversations: active,
            totalMessages,
            averageMessagesPerConversation: total > 0 ? Math.round((totalMessages / total) * 100) / 100 : 0,
        };
    }, [rows]);

    const filteredRows = useMemo(() => {
        let data = rows;
        if (searchTerm.trim()) {
            const q = searchTerm.trim().toLowerCase();
            data = data.filter(
                (r) =>
                    r.title.toLowerCase().includes(q) ||
                    r.userId.toLowerCase().includes(q) ||
                    (usersMap[r.userId]?.fullName ?? "").toLowerCase().includes(q)
            );
        }
        if (statusFilter === "active") data = data.filter((r) => r.status === "active" || r.isActive);
        if (statusFilter === "inactive") data = data.filter((r) => r.status !== "active" && !r.isActive);
        if (dateFrom) {
            const from = new Date(dateFrom);
            from.setHours(0, 0, 0, 0);
            data = data.filter((r) => {
                const d = r.lastMessageAt || r.createdAt;
                return d ? new Date(d).getTime() >= from.getTime() : false;
            });
        }
        if (dateTo) {
            const to = new Date(dateTo);
            to.setHours(23, 59, 59, 999);
            data = data.filter((r) => {
                const d = r.lastMessageAt || r.createdAt;
                return d ? new Date(d).getTime() <= to.getTime() : false;
            });
        }
        const minMsg = parseInt(minMessages, 10);
        if (!isNaN(minMsg) && minMsg > 0) {
            data = data.filter((r) => (r.messageCount ?? 0) >= minMsg);
        }
        return data;
    }, [rows, searchTerm, statusFilter, dateFrom, dateTo, minMessages, usersMap]);

    const formatLastActivity = (dateString: string) => {
        if (!dateString) return "—";
        try {
            const date = new Date(dateString);
            const now = new Date();
            const diffMs = now.getTime() - date.getTime();
            const diffMin = Math.floor(diffMs / 60000);
            const diffH = Math.floor(diffMs / 3600000);
            const diffD = Math.floor(diffMs / 86400000);
            if (diffMin < 1) return "Vừa xong";
            if (diffMin < 60) return `${diffMin} phút trước`;
            if (diffH < 24) return `${diffH} giờ trước`;
            if (diffD < 7) return `${diffD} ngày trước`;
            return date.toLocaleDateString("vi-VN");
        } catch {
            return "—";
        }
    };

    const truncate = (s: string, max: number) => (s.length <= max ? s : s.slice(0, max) + "...");

    const columns: GridColDef[] = [
        {
            field: "userId",
            headerName: "Người dùng",
            width: 180,
            renderCell: (params) => {
                const user = usersMap[params.value as string];
                return (
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <Avatar src={user?.avatar} sx={{ width: 32, height: 32 }} />
                        <Box>
                            <Typography variant="body2" fontWeight={600}>
                                {user?.fullName || "User"}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                                {(params.value as string)?.slice(0, 8)}...
                            </Typography>
                        </Box>
                    </Box>
                );
            },
        },
        {
            field: "title",
            headerName: "Tiêu đề",
            flex: 1,
            minWidth: 140,
            renderCell: (params) => (
                <Box>
                    <Typography variant="body2" fontWeight={500}>
                        {params.value || "—"}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                        ID: {(params.row._id || "").slice(0, 8)}...
                    </Typography>
                </Box>
            ),
        },
        {
            field: "lastMessage",
            headerName: "Tin nhắn cuối",
            width: 200,
            renderCell: (params) => {
                const lm = params.value as ConversationRow["lastMessage"];
                if (!lm) return <Typography variant="body2" color="text.secondary">Chưa có tin nhắn</Typography>;
                return (
                    <Box>
                        <Typography variant="caption" color="text.secondary">
                            {lm.role === "user" ? "Người dùng" : "AI"}
                        </Typography>
                        <Typography variant="body2" noWrap sx={{ maxWidth: 180 }}>
                            {truncate(lm.content || "", 50)}
                        </Typography>
                        {lm.imageUrls?.length ? (
                            <Chip size="small" label={`${lm.imageUrls.length} ảnh`} sx={{ mt: 0.25 }} />
                        ) : null}
                    </Box>
                );
            },
        },
        {
            field: "messageCount",
            headerName: "Số tin nhắn",
            width: 110,
            renderCell: (params) => (
                <Chip size="small" label={params.value} color={Number(params.value) > 0 ? "primary" : "default"} />
            ),
        },
        {
            field: "status",
            headerName: "Trạng thái",
            width: 120,
            renderCell: (params) => (
                <Chip
                    size="small"
                    label={params.value === "active" ? "Hoạt động" : "Không hoạt động"}
                    color={params.value === "active" ? "success" : "default"}
                />
            ),
        },
        {
            field: "lastMessageAt",
            headerName: "Hoạt động cuối",
            width: 130,
            valueGetter: (params) => (params.row ? formatLastActivity(params.row.lastMessageAt) : "—"),
        },
    ];

    return (
        <ManagementShell
            filter={
                <ManagementFilter
                    expanded={filterExpanded}
                    onToggle={() => setFilterExpanded((e) => !e)}
                    title="Thu gọn bộ lọc"
                    fields={
                        <>
                            <Grid item xs={12} sm={6} md={3}>
                                <TextField
                                    size="small"
                                    fullWidth
                                    label="Tìm kiếm"
                                    placeholder="Tiêu đề, ID người dùng, tên..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6} md={2}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Trạng thái</InputLabel>
                                    <Select
                                        value={statusFilter}
                                        label="Trạng thái"
                                        onChange={(e) => setStatusFilter(String(e.target.value))}
                                    >
                                        <MenuItem value="">Tất cả</MenuItem>
                                        <MenuItem value="active">Hoạt động</MenuItem>
                                        <MenuItem value="inactive">Không hoạt động</MenuItem>
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item xs={12} sm={6} md={2}>
                                <TextField
                                    size="small"
                                    fullWidth
                                    label="Từ ngày"
                                    type="date"
                                    value={dateFrom}
                                    onChange={(e) => setDateFrom(e.target.value)}
                                    InputLabelProps={{ shrink: true }}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6} md={2}>
                                <TextField
                                    size="small"
                                    fullWidth
                                    label="Đến ngày"
                                    type="date"
                                    value={dateTo}
                                    onChange={(e) => setDateTo(e.target.value)}
                                    InputLabelProps={{ shrink: true }}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6} md={2}>
                                <TextField
                                    size="small"
                                    fullWidth
                                    label="Số tin tối thiểu"
                                    placeholder="0"
                                    type="number"
                                    inputProps={{ min: 0 }}
                                    value={minMessages}
                                    onChange={(e) => setMinMessages(e.target.value)}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6} md={1}>
                                <Button
                                    variant="outlined"
                                    size="small"
                                    fullWidth
                                    startIcon={<RefreshOutlinedIcon />}
                                    onClick={loadConversations}
                                    disabled={loading}
                                >
                                    Tải lại
                                </Button>
                            </Grid>
                        </>
                    }
                />
            }
        >
            <Box sx={{ px: 2, pt: 1, mb: 2 }}>
                <Grid container spacing={2}>
                    <Grid item xs={6} sm={3}>
                        <Box sx={{ p: 2, borderRadius: 2, bgcolor: "background.paper", border: "1px solid", borderColor: "divider" }}>
                            <Typography variant="caption" sx={{ color: "rgba(35,50,85,0.8)", display: "block", mb: 0.5 }}>Tổng cuộc trò chuyện</Typography>
                            <Typography variant="h6" sx={{ color: "rgba(35,50,85,0.95)", fontWeight: 600 }}>{stats.totalConversations}</Typography>
                        </Box>
                    </Grid>
                    <Grid item xs={6} sm={3}>
                        <Box sx={{ p: 2, borderRadius: 2, bgcolor: "background.paper", border: "1px solid", borderColor: "divider" }}>
                            <Typography variant="caption" sx={{ color: "rgba(35,50,85,0.8)", display: "block", mb: 0.5 }}>Đang hoạt động</Typography>
                            <Typography variant="h6" sx={{ color: "success.main", fontWeight: 600 }}>{stats.activeConversations}</Typography>
                        </Box>
                    </Grid>
                    <Grid item xs={6} sm={3}>
                        <Box sx={{ p: 2, borderRadius: 2, bgcolor: "background.paper", border: "1px solid", borderColor: "divider" }}>
                            <Typography variant="caption" sx={{ color: "rgba(35,50,85,0.8)", display: "block", mb: 0.5 }}>Tổng tin nhắn</Typography>
                            <Typography variant="h6" sx={{ color: "rgba(35,50,85,0.95)", fontWeight: 600 }}>{stats.totalMessages}</Typography>
                        </Box>
                    </Grid>
                    <Grid item xs={6} sm={3}>
                        <Box sx={{ p: 2, borderRadius: 2, bgcolor: "background.paper", border: "1px solid", borderColor: "divider" }}>
                            <Typography variant="caption" sx={{ color: "rgba(35,50,85,0.8)", display: "block", mb: 0.5 }}>TB tin nhắn / cuộc trò chuyện</Typography>
                            <Typography variant="h6" sx={{ color: "rgba(35,50,85,0.95)", fontWeight: 600 }}>{stats.averageMessagesPerConversation}</Typography>
                        </Box>
                    </Grid>
                </Grid>
            </Box>

            {loading && rows.length === 0 ? (
                <LinearProgress />
            ) : (
                <ManagementTableCard>
                    <DataGrid
                        rows={filteredRows}
                        columns={columns}
                        rowCount={filteredRows.length}
                        paginationMode="client"
                        paginationModel={{ page: pageIndex, pageSize }}
                        onPaginationModelChange={(m) => {
                            setPageIndex(m.page);
                            setPageSize(m.pageSize);
                        }}
                        pageSizeOptions={[5, 10, 25, 50]}
                        disableRowSelectionOnClick
                        autoHeight
                        onRowClick={(params) => dispatch(PeopleActions.setPeople(params.row))}
                    />
                </ManagementTableCard>
            )}

            <Dialog open={detailOpen} onClose={() => { setDetailOpen(false); setDetailConversation(null); setDetailMessages([]); }} maxWidth="md" fullWidth>
                <DialogTitle>
                    Chi tiết: {detailConversation?.title ?? ""}
                    {detailConversation && (
                        <Button
                            color="error"
                            size="small"
                            sx={{ ml: 2 }}
                            onClick={() => detailConversation && handleDeleteConversation(detailConversation)}
                        >
                            Xóa cuộc trò chuyện
                        </Button>
                    )}
                </DialogTitle>
                <DialogContent dividers>
                    {detailConversation && (
                        <Box sx={{ mb: 2 }}>
                            <Typography variant="body2" color="text.secondary">
                                ID: {detailConversation._id} · User: {detailConversation.userId} · Số tin: {detailConversation.messageCount}
                            </Typography>
                        </Box>
                    )}
                    {loadingMessages ? (
                        <LinearProgress />
                    ) : detailMessages.length === 0 ? (
                        <Typography color="text.secondary">Chưa có tin nhắn.</Typography>
                    ) : (
                        <Box sx={{ display: "flex", flexDirection: "column", gap: 2, maxHeight: 480, overflowY: "auto" }}>
                            {detailMessages.map((msg) => (
                                <Box
                                    key={msg._id}
                                    sx={{
                                        p: 1.5,
                                        borderRadius: 2,
                                        bgcolor: msg.role === "user" ? "primary.light" : "grey.200",
                                        color: msg.role === "user" ? "primary.contrastText" : "text.primary",
                                        alignSelf: msg.role === "user" ? "flex-end" : "flex-start",
                                        maxWidth: "85%",
                                    }}
                                >
                                    <Typography variant="caption" sx={{ opacity: 0.9 }}>
                                        {msg.role === "user" ? "Người dùng" : "AI"}
                                    </Typography>
                                    <Typography variant="body2" sx={{ whiteSpace: "pre-wrap" }}>
                                        {msg.content}
                                    </Typography>
                                    {msg.imageUrls?.length ? (
                                        <Box sx={{ display: "flex", gap: 0.5, flexWrap: "wrap", mt: 0.5 }}>
                                            {msg.imageUrls.map((url, i) => (
                                                <Box component="img" key={i} src={url} alt="" sx={{ maxWidth: 80, maxHeight: 80, borderRadius: 1 }} />
                                            ))}
                                        </Box>
                                    ) : null}
                                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mt: 0.5 }}>
                                        <Typography variant="caption" sx={{ opacity: 0.7 }}>
                                            {new Date(msg.createdAt).toLocaleString("vi-VN")}
                                        </Typography>
                                        <Button
                                            size="small"
                                            color="error"
                                            onClick={() => handleDeleteMessage(msg._id)}
                                        >
                                            Xóa tin
                                        </Button>
                                    </Box>
                                </Box>
                            ))}
                        </Box>
                    )}
                </DialogContent>
            </Dialog>
        </ManagementShell>
    );
}
