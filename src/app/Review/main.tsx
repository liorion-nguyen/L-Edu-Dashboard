"use client";

import { Request } from "@/api/request";
import { GetUsers } from "@/api/user";
import { ModalActions } from "@/redux/modal";
import { PeopleActions } from "@/redux/people";
import AddIcon from "@mui/icons-material/Add";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import VisibilityIcon from "@mui/icons-material/Visibility";
import {
    Box,
    Button,
    Chip,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    FormControl,
    Grid,
    IconButton,
    InputLabel,
    LinearProgress,
    Menu,
    MenuItem,
    Rating,
    Select,
    TextField,
    Typography,
} from "@mui/material";
import { DataGrid, GridColDef } from "@mui/x-data-grid";
import { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useHeaderAction } from "../_components/HeaderActionContext";
import { ManagementFilter } from "../_components/ManagementFilter";
import { ManagementShell } from "../_components/ManagementShell";
import { ManagementTableCard } from "../_components/ManagementTableCard";
import { StyleColumnGap10 } from "../style-mui";

type ReviewStatus = "PENDING" | "APPROVED" | "REJECTED";

interface ReviewRow {
    id: string;
    userName: string;
    userId: string;
    userAvatar?: string;
    courseName: string;
    courseId: string;
    rating: number;
    comment: string;
    status: ReviewStatus;
    createdAt: string;
}

interface ReviewApiResponse {
    success?: boolean;
    message?: string;
    data?: any[];
    pagination?: {
        total: number;
        page: number;
        limit: number;
    };
}

export default function ReviewMain() {
    const dispatch = useDispatch();
    const modalPayload = useSelector((state: any) => state.modal.data);
    const selected = useSelector((state: any) => state.people.data) as ReviewRow | null;
    const [rows, setRows] = useState<ReviewRow[]>([]);
    const [loading, setLoading] = useState(false);
    const [pageSize, setPageSize] = useState(10);
    const [page, setPage] = useState(0);
    const [total, setTotal] = useState(0);

    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState<string>("");
    const [userFilter, setUserFilter] = useState<string>("");
    const [ratingFilter, setRatingFilter] = useState<string>("");
    const [filterVersion, setFilterVersion] = useState(0);
    const [filterExpanded, setFilterExpanded] = useState(true);

    const [users, setUsers] = useState<Array<{ _id: string; fullName?: string; email?: string }>>([]);

    const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
    const [selectedId, setSelectedId] = useState<string | null>(null);

    const [detailOpen, setDetailOpen] = useState(false);
    const [detailReview, setDetailReview] = useState<ReviewRow | null>(null);
    const [detailComment, setDetailComment] = useState("");
    const [detailStatus, setDetailStatus] = useState<ReviewStatus>("PENDING");
    const [saving, setSaving] = useState(false);

    // create modal state
    const [createOpen, setCreateOpen] = useState(false);
    const [createCourseId, setCreateCourseId] = useState("");
    const [createRating, setCreateRating] = useState<number | null>(5);
    const [createComment, setCreateComment] = useState("");
    const [createSaving, setCreateSaving] = useState(false);
    const [courses, setCourses] = useState<Array<{ _id: string; title?: string; name?: string }>>([]);

    const openMenu = Boolean(anchorEl);

    const handleOpenMenu = (event: React.MouseEvent<HTMLElement>, id: string) => {
        event.stopPropagation();
        setSelectedId(id);
        setAnchorEl(event.currentTarget);
    };

    const handleCloseMenu = () => {
        setAnchorEl(null);
        setSelectedId(null);
    };

    const handleOpenDetail = (row: ReviewRow) => {
        setDetailReview(row);
        setDetailComment(row.comment ?? "");
        setDetailStatus(row.status);
        setDetailOpen(true);
    };

    const handleCloseDetail = () => {
        setDetailOpen(false);
        setDetailReview(null);
        setDetailComment("");
    };

    useEffect(() => {
        const loadUsersAndCourses = async () => {
            const [userList, courseRes] = await Promise.all([
                GetUsers(),
                Request.get("/dashboard/courses?page=1&limit=500").catch(() => ({ data: [] })),
            ]);
            setUsers(Array.isArray(userList) ? userList : []);
            const courseList = (courseRes as any)?.data ?? (courseRes as any)?.courses ?? [];
            setCourses(Array.isArray(courseList) ? courseList : []);
        };
        loadUsersAndCourses();
    }, []);

    const loadReviews = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            params.set("page", String(page + 1));
            params.set("limit", String(pageSize));
            if (statusFilter) params.set("status", statusFilter);
            if (userFilter) params.set("userId", userFilter);
            if (ratingFilter) params.set("rating", ratingFilter);

            const res = (await Request.get(`/reviews?${params.toString()}`)) as ReviewApiResponse | any;
            const listRaw = (res?.data ?? res?.reviews ?? res) as any[];
            const pag = res?.pagination;

            const mapped: ReviewRow[] = (Array.isArray(listRaw) ? listRaw : []).map((r: any) => {
                const user = r.user ?? r.userId ?? {};
                const course = r.course ?? r.courseId ?? {};
                return {
                    id: r._id || r.id,
                    userName: user.fullName || user.name || "Anonymous",
                    userId: user._id || r.userId || "",
                    userAvatar: user.avatar,
                    courseName: course.name || course.title || "",
                    courseId: course._id || r.courseId || "",
                    rating: Number(r.rating ?? 0),
                    comment: r.comment ?? "",
                    status: (r.status as ReviewStatus) || "PENDING",
                    createdAt: r.createdAt || r.updatedAt || "",
                };
            });

            let filtered = mapped;
            if (searchTerm.trim()) {
                const q = searchTerm.trim().toLowerCase();
                filtered = mapped.filter(
                    (r) =>
                        r.userName.toLowerCase().includes(q) ||
                        r.courseName.toLowerCase().includes(q) ||
                        r.comment.toLowerCase().includes(q) ||
                        r.userId.toLowerCase().includes(q)
                );
            }

            setRows(filtered);
            if (filtered.length > 0) {
                dispatch(PeopleActions.setPeople(filtered[0]));
            }
            setTotal(pag?.total ?? filtered.length);
        } catch {
            setRows([]);
            setTotal(0);
        } finally {
            setLoading(false);
        }
    }, [page, pageSize, statusFilter, searchTerm]);

    useEffect(() => {
        loadReviews();
    }, [loadReviews, filterVersion]);

    const handleChangeStatus = async (id: string, status: ReviewStatus) => {
        try {
            await Request.patch(`/reviews/${id}/status`, { status });
            setFilterVersion((v) => v + 1);
        } catch {
            // ignore
        } finally {
            handleCloseMenu();
        }
    };

    const handleSaveDetail = async () => {
        if (!detailReview) return;
        setSaving(true);
        try {
            // Cập nhật comment (nếu thay đổi)
            if ((detailComment ?? "") !== (detailReview.comment ?? "")) {
                await Request.patch(`/reviews/${detailReview.id}`, { comment: detailComment });
            }
            // Cập nhật trạng thái (nếu thay đổi)
            if (detailStatus !== detailReview.status) {
                await Request.patch(`/reviews/${detailReview.id}/status`, { status: detailStatus });
            }
            setFilterVersion((v) => v + 1);
            handleCloseDetail();
        } catch {
            // ignore lỗi, có thể hiển thị snackbar nếu cần
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id: string) => {
        try {
            await Request.delete(`/reviews/${id}`);
            setFilterVersion((v) => v + 1);
        } catch {
            // ignore
        } finally {
            handleCloseMenu();
        }
    };

    useHeaderAction({
        label: "+ Review mới",
        onClick: () => setCreateOpen(true),
    });

    // Nhận action từ extra (reviewMode) để mở dialog edit / xoá
    useEffect(() => {
        if (!modalPayload || typeof modalPayload !== "object" || !modalPayload.reviewMode) return;
        const mode = modalPayload.reviewMode as "edit" | "delete";
        if (!selected) return;
        if (mode === "edit") {
            handleOpenDetail(selected);
        } else if (mode === "delete") {
            handleDelete(selected.id);
        }
        // reset modal flag
        dispatch(ModalActions.setModal(false));
    }, [modalPayload, selected]);

    const columns: GridColDef[] = [
        {
            field: "user",
            headerName: "Học viên",
            flex: 1.2,
            minWidth: 220,
            valueGetter: (p) => p.row.userName,
            renderCell: (params) => (
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    {params.row.userAvatar ? (
                        <img
                            src={params.row.userAvatar}
                            alt={params.row.userName}
                            style={{ width: 32, height: 32, borderRadius: "50%", objectFit: "cover" }}
                        />
                    ) : (
                        <Box
                            sx={{
                                width: 32,
                                height: 32,
                                borderRadius: "50%",
                                bgcolor: "primary.main",
                                color: "#fff",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: 14,
                                fontWeight: 600,
                            }}
                        >
                            {params.row.userName?.[0] ?? "?"}
                        </Box>
                    )}
                    <Box>
                        <Typography sx={{ fontSize: 14, fontWeight: 500 }}>{params.row.userName}</Typography>
                        <Typography sx={{ fontSize: 12, color: "text.secondary" }}>ID: {params.row.userId || "—"}</Typography>
                    </Box>
                </Box>
            ),
        },
        {
            field: "courseName",
            headerName: "Khoá học",
            flex: 1,
            minWidth: 180,
        },
        {
            field: "rating",
            headerName: "Đánh giá",
            width: 160,
            renderCell: (params) => (
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <Rating value={params.value} precision={0.5} readOnly size="small" />
                    <Typography variant="body2" color="text.secondary">
                        ({params.value})
                    </Typography>
                </Box>
            ),
        },
        {
            field: "comment",
            headerName: "Nhận xét",
            flex: 1.5,
            minWidth: 260,
        },
        {
            field: "status",
            headerName: "Trạng thái",
            width: 130,
            renderCell: (params) => {
                const v = params.value as ReviewStatus;
                const map: Record<ReviewStatus, { label: string; color: "success" | "warning" | "error" }> = {
                    APPROVED: { label: "Đã duyệt", color: "success" },
                    PENDING: { label: "Chờ duyệt", color: "warning" },
                    REJECTED: { label: "Từ chối", color: "error" },
                };
                const cfg = map[v] ?? map.PENDING;
                return <Chip label={cfg.label} color={cfg.color} size="small" sx={{ fontSize: 12 }} />;
            },
        },
        {
            field: "createdAt",
            headerName: "Ngày tạo",
            width: 130,
            valueGetter: (p) => (p.row.createdAt ? new Date(p.row.createdAt).toLocaleDateString("vi-VN") : ""),
        },
        {
            field: "actions",
            headerName: "Thao tác",
            width: 80,
            sortable: false,
            filterable: false,
            renderCell: (params) => (
                <Box onClick={(e) => e.stopPropagation()}>
                    <IconButton
                        size="small"
                        aria-label="Xem"
                        sx={{ mr: 0.5 }}
                        onClick={() => handleOpenDetail(params.row as ReviewRow)}
                    >
                        <VisibilityIcon fontSize="small" />
                    </IconButton>
                    <IconButton size="small" aria-label="Thao tác" onClick={(e) => handleOpenMenu(e, params.row.id)}>
                        <MoreVertIcon fontSize="small" />
                    </IconButton>
                </Box>
            ),
        },
    ];

    const handleApplyFilter = () => {
        setPage(0);
        setFilterVersion((v) => v + 1);
    };

    const canCreate =
        createCourseId &&
        createRating !== null &&
        createRating >= 1 &&
        createRating <= 5 &&
        createComment.trim().length > 0;

    const handleCreateReview = async () => {
        if (!canCreate) return;
        setCreateSaving(true);
        try {
            await Request.post("/reviews", {
                courseId: createCourseId,
                rating: createRating,
                comment: createComment.trim(),
            });
            setCreateOpen(false);
            setCreateCourseId("");
            setCreateRating(5);
            setCreateComment("");
            setFilterVersion((v) => v + 1);
        } finally {
            setCreateSaving(false);
        }
    };

    return (
        <ManagementShell
            filter={
                <ManagementFilter
                    expanded={filterExpanded}
                    onToggle={() => setFilterExpanded((e) => !e)}
                    title="Thu gọn bộ lọc"
                    fields={
                        <>
                            <Grid item sm={6} md={4} xs={12}>
                                <TextField
                                    size="small"
                                    fullWidth
                                    label="Tìm kiếm"
                                    placeholder="Học viên, khoá học, nội dung..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </Grid>
                            <Grid item sm={6} md={4} xs={12}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Trạng thái</InputLabel>
                                    <Select
                                        value={statusFilter}
                                        label="Trạng thái"
                                        onChange={(e) => setStatusFilter(String(e.target.value))}
                                    >
                                        <MenuItem value="">Tất cả</MenuItem>
                                        <MenuItem value="PENDING">Chờ duyệt</MenuItem>
                                        <MenuItem value="APPROVED">Đã duyệt</MenuItem>
                                        <MenuItem value="REJECTED">Từ chối</MenuItem>
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item sm={6} md={4} xs={12}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Người review</InputLabel>
                                    <Select
                                        value={userFilter}
                                        label="Người review"
                                        onChange={(e) => setUserFilter(String(e.target.value))}
                                    >
                                        <MenuItem value="">Tất cả</MenuItem>
                                        {users.map((u) => (
                                            <MenuItem key={u._id} value={u._id}>
                                                {u.fullName || u.email || u._id}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item sm={6} md={4} xs={12}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Điểm rating</InputLabel>
                                    <Select
                                        value={ratingFilter}
                                        label="Điểm rating"
                                        onChange={(e) => setRatingFilter(String(e.target.value))}
                                    >
                                        <MenuItem value="">Tất cả</MenuItem>
                                        <MenuItem value="5">5 sao</MenuItem>
                                        <MenuItem value="4">4 sao</MenuItem>
                                        <MenuItem value="3">3 sao</MenuItem>
                                        <MenuItem value="2">2 sao</MenuItem>
                                        <MenuItem value="1">1 sao</MenuItem>
                                    </Select>
                                </FormControl>
                            </Grid>
                        </>
                    }
                    actions={
                        <Button variant="outlined" size="small" onClick={handleApplyFilter}>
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
                        rows={rows}
                        columns={columns}
                        rowCount={total}
                        paginationMode="server"
                        paginationModel={{ page, pageSize }}
                        onPaginationModelChange={(model) => {
                            setPage(model.page);
                            setPageSize(model.pageSize);
                            setFilterVersion((v) => v + 1);
                        }}
                        pageSizeOptions={[5, 10, 25, 50]}
                        disableRowSelectionOnClick
                        onRowClick={(params) => {
                            dispatch(PeopleActions.setPeople(params.row));
                        }}
                    />
                </ManagementTableCard>
            )}

            <Menu anchorEl={anchorEl} open={openMenu} onClose={handleCloseMenu}>
                <MenuItem
                    onClick={() => selectedId && handleChangeStatus(selectedId, "APPROVED")}
                >
                    Duyệt
                </MenuItem>
                <MenuItem
                    onClick={() => selectedId && handleChangeStatus(selectedId, "REJECTED")}
                >
                    Từ chối
                </MenuItem>
                <MenuItem
                    onClick={() => selectedId && handleDelete(selectedId)}
                    sx={{ color: "error.main" }}
                >
                    Xoá
                </MenuItem>
            </Menu>

            <Dialog open={detailOpen} onClose={handleCloseDetail} maxWidth="sm" fullWidth>
                <DialogTitle>Chi tiết review</DialogTitle>
                <DialogContent dividers>
                    {detailReview && (
                        <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                            <StyleColumnGap10>
                                <Typography variant="subtitle2" color="text.secondary">
                                    Học viên
                                </Typography>
                                <Typography variant="body1">{detailReview.userName}</Typography>
                            </StyleColumnGap10>
                            <StyleColumnGap10>
                                <Typography variant="subtitle2" color="text.secondary">
                                    Khoá học
                                </Typography>
                                <Typography variant="body1">{detailReview.courseName}</Typography>
                            </StyleColumnGap10>
                            <StyleColumnGap10>
                                <Typography variant="subtitle2" color="text.secondary">
                                    Đánh giá
                                </Typography>
                                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                    <Rating value={detailReview.rating} precision={0.5} readOnly size="small" />
                                    <Typography variant="body2" color="text.secondary">
                                        ({detailReview.rating})
                                    </Typography>
                                </Box>
                            </StyleColumnGap10>
                            <TextField
                                label="Nhận xét"
                                multiline
                                minRows={3}
                                value={detailComment}
                                onChange={(e) => setDetailComment(e.target.value)}
                                fullWidth
                            />
                            <FormControl fullWidth size="small">
                                <InputLabel>Trạng thái</InputLabel>
                                <Select
                                    value={detailStatus}
                                    label="Trạng thái"
                                    onChange={(e) => setDetailStatus(e.target.value as ReviewStatus)}
                                >
                                    <MenuItem value="PENDING">Chờ duyệt</MenuItem>
                                    <MenuItem value="APPROVED">Đã duyệt</MenuItem>
                                    <MenuItem value="REJECTED">Từ chối</MenuItem>
                                </Select>
                            </FormControl>
                        </Box>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleCloseDetail}>Huỷ</Button>
                    <Button onClick={handleSaveDetail} disabled={saving}>
                        {saving ? "Đang lưu..." : "Lưu"}
                    </Button>
                </DialogActions>
            </Dialog>

            <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
                <DialogTitle>Thêm review mới</DialogTitle>
                <DialogContent dividers>
                    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                        <FormControl fullWidth size="small">
                            <InputLabel>Khoá học</InputLabel>
                            <Select
                                value={createCourseId}
                                label="Khoá học"
                                onChange={(e) => setCreateCourseId(String(e.target.value))}
                            >
                                <MenuItem value="">Chọn khoá học</MenuItem>
                                {courses.map((c) => (
                                    <MenuItem key={c._id} value={c._id}>
                                        {c.title || c.name || c._id}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                            <Typography variant="subtitle2" color="text.secondary">
                                Điểm đánh giá
                            </Typography>
                            <Rating
                                value={createRating}
                                precision={1}
                                onChange={(_, v) => setCreateRating(v ?? 5)}
                            />
                        </Box>
                        <TextField
                            label="Nhận xét"
                            multiline
                            minRows={3}
                            value={createComment}
                            onChange={(e) => setCreateComment(e.target.value)}
                            fullWidth
                        />
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setCreateOpen(false)}>Huỷ</Button>
                    <Button onClick={handleCreateReview} disabled={!canCreate || createSaving} startIcon={<AddIcon />}>
                        {createSaving ? "Đang lưu..." : "Thêm review"}
                    </Button>
                </DialogActions>
            </Dialog>
        </ManagementShell>
    );
}

