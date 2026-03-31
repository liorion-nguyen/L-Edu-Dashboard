"use client";

import { Request } from "@/api/request";
import CancelOutlinedIcon from "@mui/icons-material/CancelOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import CloseIcon from "@mui/icons-material/Close";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import {
    Box,
    Button,
    Chip,
    IconButton,
    Menu,
    MenuItem,
    Modal,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TextField,
    Typography,
} from "@mui/material";
import { useCallback, useEffect, useState } from "react";
import { StyleBoxBtn, StyleModalBox } from "../User/style-mui";

export type CourseRegistrationItem = {
    _id: string;
    userId: string;
    courseId: string;
    status: "PENDING" | "APPROVED" | "REJECTED";
    message?: string;
    adminNote?: string;
    processedAt?: string;
    createdAt: string;
    user?: { _id: string; fullName: string; email: string; avatar?: string };
    course?: { _id: string; title: string; description?: string };
};

type Props = {
    courseId: string | null;
    courseName: string;
    open: boolean;
    onClose: () => void;
    onSuccess?: () => void;
};

const statusLabel: Record<string, string> = {
    PENDING: "Chờ duyệt",
    APPROVED: "Đã duyệt",
    REJECTED: "Đã từ chối",
};

const statusColor: Record<string, "default" | "primary" | "secondary" | "error" | "info" | "success" | "warning"> = {
    PENDING: "warning",
    APPROVED: "success",
    REJECTED: "error",
};

export function CourseRegistrationModal({ courseId, courseName, open, onClose, onSuccess }: Props) {
    const [list, setList] = useState<CourseRegistrationItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [detailItem, setDetailItem] = useState<CourseRegistrationItem | null>(null);
    const [approvalItem, setApprovalItem] = useState<CourseRegistrationItem | null>(null);
    const [adminNote, setAdminNote] = useState("");
    const [approvalStatus, setApprovalStatus] = useState<"APPROVED" | "REJECTED" | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [actionAnchor, setActionAnchor] = useState<{ el: HTMLElement; row: CourseRegistrationItem } | null>(null);

    const fetchList = useCallback(async () => {
        if (!courseId || !open) return;
        setLoading(true);
        try {
            const data = await Request.get(`/dashboard/course-registrations/by-course/${courseId}`);
            setList(Array.isArray(data) ? data : []);
        } catch {
            setList([]);
        } finally {
            setLoading(false);
        }
    }, [courseId, open]);

    useEffect(() => {
        fetchList();
    }, [fetchList]);

    const handleApprove = (item: CourseRegistrationItem) => {
        setApprovalItem(item);
        setApprovalStatus("APPROVED");
        setAdminNote("");
    };

    const handleReject = (item: CourseRegistrationItem) => {
        setApprovalItem(item);
        setApprovalStatus("REJECTED");
        setAdminNote("");
    };

    const handleApprovalSubmit = async (status: "APPROVED" | "REJECTED") => {
        if (!approvalItem) return;
        setSubmitting(true);
        try {
            await Request.put(`/dashboard/course-registrations/${approvalItem._id}/status`, {
                status,
                adminNote: adminNote.trim() || undefined,
            });
            setApprovalItem(null);
            setApprovalStatus(null);
            setAdminNote("");
            await fetchList();
            onSuccess?.();
        } catch (e) {
            console.error(e);
        } finally {
            setSubmitting(false);
        }
    };

    const handleCloseApproval = () => {
        setApprovalItem(null);
        setApprovalStatus(null);
        setAdminNote("");
    };

    const formatDate = (val: string | undefined) => {
        if (!val) return "—";
        try {
            return new Date(val).toLocaleString("vi-VN");
        } catch {
            return "—";
        }
    };

    return (
        <>
            <Modal open={open} onClose={onClose}>
                <StyleModalBox sx={{ maxWidth: 800, maxHeight: "90vh", overflow: "hidden", display: "flex", flexDirection: "column", color: "#1a1a1a" }}>
                    {/* Header */}
                    <Box
                        sx={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            pb: 2,
                            mb: 2,
                            borderBottom: "1px solid",
                            borderColor: "divider",
                            flexShrink: 0,
                        }}
                    >
                        <Box>
                            <Typography variant="h6" sx={{ fontWeight: 700, color: "#1a1a1a", fontSize: "1.15rem" }}>
                                Yêu cầu tham gia khóa học
                            </Typography>
                            <Typography variant="body2" sx={{ mt: 0.25, color: "rgba(0,0,0,0.6)" }}>
                                {courseName || "—"}
                            </Typography>
                        </Box>
                        <IconButton size="small" onClick={onClose} aria-label="Đóng" sx={{ color: "#1a1a1a" }}>
                            <CloseIcon />
                        </IconButton>
                    </Box>

                    {loading ? (
                        <Typography sx={{ py: 3, color: "rgba(0,0,0,0.6)" }}>Đang tải...</Typography>
                    ) : list.length === 0 ? (
                        <Typography sx={{ py: 3, color: "rgba(0,0,0,0.6)" }}>Chưa có yêu cầu nào.</Typography>
                    ) : (
                        <TableContainer sx={{ flex: 1, minHeight: 0, overflow: "auto", border: "1px solid", borderColor: "divider", borderRadius: 1 }}>
                            <Table size="small" stickyHeader>
                                <TableHead>
                                    <TableRow sx={{ bgcolor: "rgba(0,0,0,0.06)" }}>
                                        <TableCell sx={{ fontWeight: 600, py: 1.5, color: "#1a1a1a" }}>Người đăng ký</TableCell>
                                        <TableCell sx={{ fontWeight: 600, py: 1.5, color: "#1a1a1a" }}>Trạng thái</TableCell>
                                        <TableCell sx={{ fontWeight: 600, py: 1.5, color: "#1a1a1a" }}>Lời nhắn</TableCell>
                                        <TableCell sx={{ fontWeight: 600, py: 1.5, color: "#1a1a1a" }}>Ngày đăng ký</TableCell>
                                        <TableCell align="right" sx={{ fontWeight: 600, py: 1.5, color: "#1a1a1a" }}>Thao tác</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {list.map((row) => (
                                        <TableRow key={row._id} hover sx={{ "&:last-child td": { borderBottom: 0 } }}>
                                            <TableCell sx={{ py: 1.5, color: "#1a1a1a" }}>
                                                <Box>
                                                    <Typography variant="body2" fontWeight={600} sx={{ color: "#1a1a1a" }}>
                                                        {row.user?.fullName || "—"}
                                                    </Typography>
                                                    <Typography variant="caption" display="block" sx={{ color: "rgba(0,0,0,0.6)" }}>
                                                        {row.user?.email || "—"}
                                                    </Typography>
                                                </Box>
                                            </TableCell>
                                            <TableCell sx={{ py: 1.5 }}>
                                                <Chip
                                                    size="small"
                                                    label={statusLabel[row.status] ?? row.status}
                                                    color={statusColor[row.status] ?? "default"}
                                                    sx={{ fontWeight: 500 }}
                                                />
                                            </TableCell>
                                            <TableCell sx={{ py: 1.5, maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "rgba(0,0,0,0.6)" }}>
                                                <Typography variant="body2" sx={{ color: "rgba(0,0,0,0.6)" }}>{row.message || "—"}</Typography>
                                            </TableCell>
                                            <TableCell sx={{ py: 1.5, color: "#1a1a1a" }}>
                                                <Typography variant="body2" sx={{ color: "#1a1a1a" }}>{formatDate(row.createdAt)}</Typography>
                                            </TableCell>
                                            <TableCell align="right" sx={{ py: 1.5 }}>
                                                <IconButton
                                                    size="small"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setActionAnchor({ el: e.currentTarget, row });
                                                    }}
                                                    aria-label="Thao tác"
                                                    sx={{ color: "#1a1a1a" }}
                                                >
                                                    <MoreVertIcon fontSize="small" />
                                                </IconButton>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    )}
                    <Box sx={{ mt: 2, pt: 2, borderTop: "1px solid", borderColor: "divider", display: "flex", justifyContent: "flex-end", flexShrink: 0 }}>
                        <Button variant="contained" onClick={onClose}>
                            Đóng
                        </Button>
                    </Box>
                </StyleModalBox>
            </Modal>

            {/* Dropdown thao tác từng dòng */}
            <Menu
                anchorEl={actionAnchor?.el ?? null}
                open={Boolean(actionAnchor)}
                onClose={() => setActionAnchor(null)}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                transformOrigin={{ vertical: "top", horizontal: "right" }}
                PaperProps={{ sx: { minWidth: 140 } }}
            >
                <MenuItem
                    onClick={() => {
                        if (actionAnchor?.row) setDetailItem(actionAnchor.row);
                        setActionAnchor(null);
                    }}
                >
                    <VisibilityOutlinedIcon fontSize="small" sx={{ mr: 1, color: "info.main" }} />
                    Xem
                </MenuItem>
                {actionAnchor?.row?.status === "PENDING" && (
                    <>
                        <MenuItem
                            onClick={() => {
                                if (actionAnchor?.row) handleApprove(actionAnchor.row);
                                setActionAnchor(null);
                            }}
                        >
                            <CheckCircleOutlineIcon fontSize="small" sx={{ mr: 1, color: "success.main" }} />
                            Duyệt
                        </MenuItem>
                        <MenuItem
                            onClick={() => {
                                if (actionAnchor?.row) handleReject(actionAnchor.row);
                                setActionAnchor(null);
                            }}
                        >
                            <CancelOutlinedIcon fontSize="small" sx={{ mr: 1, color: "error.main" }} />
                            Từ chối
                        </MenuItem>
                    </>
                )}
            </Menu>

            {/* Detail modal — ép màu chữ tối trên nền trắng */}
            <Modal open={Boolean(detailItem)} onClose={() => setDetailItem(null)}>
                <StyleModalBox sx={{ maxWidth: 500, color: "#1a1a1a" }}>
                    {/* Header */}
                    <Box
                        sx={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            pb: 2,
                            mb: 2,
                            borderBottom: "1px solid",
                            borderColor: "divider",
                        }}
                    >
                        <Typography variant="h6" sx={{ fontWeight: 700, fontSize: "1.1rem", color: "#1a1a1a" }}>
                            Chi tiết đơn đăng ký
                        </Typography>
                        <IconButton size="small" onClick={() => setDetailItem(null)} aria-label="Đóng" sx={{ color: "#1a1a1a" }}>
                            <CloseIcon />
                        </IconButton>
                    </Box>

                    {detailItem && (
                        <>
                            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                                <Box sx={{ p: 1.5, bgcolor: "rgba(0,0,0,0.06)", borderRadius: 1 }}>
                                    <Typography variant="caption" sx={{ color: "rgba(0,0,0,0.6)", textTransform: "uppercase", letterSpacing: 0.5, fontWeight: 600 }}>
                                        Người đăng ký
                                    </Typography>
                                    <Typography variant="body1" fontWeight={600} sx={{ color: "#1a1a1a" }}>{detailItem.user?.fullName || "—"}</Typography>
                                    <Typography variant="body2" sx={{ color: "rgba(0,0,0,0.6)" }}>{detailItem.user?.email || "—"}</Typography>
                                </Box>
                                <Box>
                                    <Typography variant="caption" sx={{ color: "rgba(0,0,0,0.6)", textTransform: "uppercase", letterSpacing: 0.5, fontWeight: 600 }}>
                                        Khóa học
                                    </Typography>
                                    <Typography variant="body1" sx={{ color: "#1a1a1a", mt: 0.25 }}>{detailItem.course?.title || courseName || "—"}</Typography>
                                </Box>
                                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                    <Typography variant="caption" sx={{ color: "rgba(0,0,0,0.6)", textTransform: "uppercase", letterSpacing: 0.5, fontWeight: 600 }}>
                                        Trạng thái
                                    </Typography>
                                    <Chip size="small" label={statusLabel[detailItem.status]} color={statusColor[detailItem.status]} sx={{ fontWeight: 500 }} />
                                </Box>
                                <Box>
                                    <Typography variant="caption" sx={{ color: "rgba(0,0,0,0.6)", textTransform: "uppercase", letterSpacing: 0.5, fontWeight: 600 }}>
                                        Lời nhắn
                                    </Typography>
                                    <Typography variant="body2" sx={{ mt: 0.25, color: "#1a1a1a" }}>{detailItem.message || "—"}</Typography>
                                </Box>
                                <Box>
                                    <Typography variant="caption" sx={{ color: "rgba(0,0,0,0.6)", textTransform: "uppercase", letterSpacing: 0.5, fontWeight: 600 }}>
                                        Ghi chú admin
                                    </Typography>
                                    <Typography variant="body2" sx={{ mt: 0.25, color: "#1a1a1a" }}>{detailItem.adminNote || "—"}</Typography>
                                </Box>
                                <Box>
                                    <Typography variant="caption" sx={{ color: "rgba(0,0,0,0.6)", textTransform: "uppercase", letterSpacing: 0.5, fontWeight: 600 }}>
                                        Ngày đăng ký
                                    </Typography>
                                    <Typography variant="body2" sx={{ mt: 0.25, color: "#1a1a1a" }}>{formatDate(detailItem.createdAt)}</Typography>
                                </Box>
                                {detailItem.processedAt && (
                                    <Box>
                                        <Typography variant="caption" sx={{ color: "rgba(0,0,0,0.6)", textTransform: "uppercase", letterSpacing: 0.5, fontWeight: 600 }}>
                                            Ngày xử lý
                                        </Typography>
                                        <Typography variant="body2" sx={{ mt: 0.25, color: "#1a1a1a" }}>{formatDate(detailItem.processedAt)}</Typography>
                                    </Box>
                                )}
                            </Box>

                            <Box sx={{ mt: 3, pt: 2, borderTop: "1px solid", borderColor: "divider", display: "flex", gap: 1, flexWrap: "wrap" }}>
                                <Button variant="outlined" onClick={() => setDetailItem(null)}>
                                    Đóng
                                </Button>
                                {detailItem.status === "PENDING" && (
                                    <>
                                        <Button variant="contained" color="success" startIcon={<CheckCircleOutlineIcon />} onClick={() => { setDetailItem(null); handleApprove(detailItem); }}>
                                            Duyệt
                                        </Button>
                                        <Button variant="contained" color="error" startIcon={<CancelOutlinedIcon />} onClick={() => { setDetailItem(null); handleReject(detailItem); }}>
                                            Từ chối
                                        </Button>
                                    </>
                                )}
                            </Box>
                        </>
                    )}
                </StyleModalBox>
            </Modal>

            {/* Approval modal */}
            <Modal open={Boolean(approvalItem)} onClose={handleCloseApproval}>
                <StyleModalBox sx={{ maxWidth: 460, color: "#1a1a1a" }}>
                    <Box
                        sx={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            pb: 2,
                            mb: 2,
                            borderBottom: "1px solid",
                            borderColor: "divider",
                        }}
                    >
                        <Typography variant="h6" sx={{ fontWeight: 700, fontSize: "1.1rem", color: "#1a1a1a" }}>
                            {approvalStatus === "APPROVED" ? "Duyệt đơn đăng ký" : "Từ chối đơn đăng ký"}
                        </Typography>
                        <IconButton size="small" onClick={handleCloseApproval} aria-label="Đóng" disabled={submitting} sx={{ color: "#1a1a1a" }}>
                            <CloseIcon />
                        </IconButton>
                    </Box>
                    {approvalItem && (
                        <>
                            <Box sx={{ mb: 2, p: 2, bgcolor: "rgba(0,0,0,0.06)", borderRadius: 1, border: "1px solid", borderColor: "divider" }}>
                                <Typography variant="caption" sx={{ color: "rgba(0,0,0,0.6)", textTransform: "uppercase", letterSpacing: 0.5, fontWeight: 600 }}>Khóa học</Typography>
                                <Typography variant="body1" fontWeight={600} sx={{ mt: 0.25, color: "#1a1a1a" }}>{approvalItem.course?.title || courseName || "—"}</Typography>
                                <Typography variant="caption" sx={{ color: "rgba(0,0,0,0.6)", textTransform: "uppercase", letterSpacing: 0.5, fontWeight: 600, mt: 1, display: "block" }}>Người đăng ký</Typography>
                                <Typography variant="body2" sx={{ mt: 0.25, color: "#1a1a1a" }}>{approvalItem.user?.fullName} — {approvalItem.user?.email}</Typography>
                            </Box>
                            <TextField
                                fullWidth
                                multiline
                                rows={3}
                                label="Ghi chú (tùy chọn)"
                                value={adminNote}
                                onChange={(e) => setAdminNote(e.target.value)}
                                placeholder="Nhập ghi chú cho người dùng..."
                                sx={{ mb: 2 }}
                                size="small"
                            />
                            <StyleBoxBtn>
                                <Button variant="outlined" onClick={handleCloseApproval} disabled={submitting}>Hủy</Button>
                                {approvalStatus === "APPROVED" ? (
                                    <Button variant="contained" color="success" onClick={() => handleApprovalSubmit("APPROVED")} disabled={submitting} startIcon={<CheckCircleOutlineIcon />}>
                                        Duyệt
                                    </Button>
                                ) : (
                                    <Button variant="contained" color="error" onClick={() => handleApprovalSubmit("REJECTED")} disabled={submitting} startIcon={<CancelOutlinedIcon />}>
                                        Từ chối
                                    </Button>
                                )}
                            </StyleBoxBtn>
                        </>
                    )}
                </StyleModalBox>
            </Modal>
        </>
    );
}
