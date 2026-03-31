"use client";

import { Request } from "@/api/request";
import {
    Box,
    Button,
    Drawer,
    LinearProgress,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Typography,
} from "@mui/material";
import { useCallback, useEffect, useState } from "react";
import ExamAttemptDetailModal from "./ExamAttemptDetailModal";
import { StatusTag } from "../_components/StatusTag";

type AttemptStatus = "IN_PROGRESS" | "SUBMITTED" | "GRADED" | "AUTO_SUBMITTED";

type AttemptItem = {
    _id: string;
    examId: string;
    studentId: string;
    startedAt: string;
    submittedAt?: string;
    status: AttemptStatus;
    totalScore?: number;
    maxScore?: number;
    student?: { _id: string; fullName?: string; email?: string; avatar?: string };
};

const formatDate = (val: string | null | undefined) => {
    if (!val) return "—";
    try {
        const d = new Date(val);
        return isNaN(d.getTime()) ? "—" : d.toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });
    } catch {
        return "—";
    }
};

const formatDuration = (started: string | undefined, submitted: string | undefined) => {
    if (!started || !submitted) return "—";
    const a = new Date(started).getTime();
    const b = new Date(submitted).getTime();
    if (Number.isNaN(a) || Number.isNaN(b)) return "—";
    const sec = Math.round((b - a) / 1000);
    if (sec < 60) return `${sec}s`;
    const min = Math.floor(sec / 60);
    const s = sec % 60;
    return s === 0 ? `${min} phút` : `${min} phút ${s}s`;
};

type Props = { examId: string; examTitle?: string; open: boolean; onClose: () => void };

export default function ExamAttemptHistoryDrawer({ examId, examTitle, open, onClose }: Props) {
    const [attempts, setAttempts] = useState<AttemptItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [detailAttemptId, setDetailAttemptId] = useState<string | null>(null);

    const fetchAttempts = useCallback(async () => {
        if (!examId) return;
        setLoading(true);
        try {
            const res = await Request.get(`/exam/${examId}/attempts`);
            const list = Array.isArray(res) ? res : (res?.data ?? []);
            setAttempts(Array.isArray(list) ? list : []);
        } catch {
            setAttempts([]);
        } finally {
            setLoading(false);
        }
    }, [examId]);

    useEffect(() => {
        if (open && examId) {
            fetchAttempts();
        } else {
            setAttempts([]);
            setDetailAttemptId(null);
        }
    }, [open, examId, fetchAttempts]);

    return (
        <>
            <Drawer anchor="right" open={open} onClose={onClose}>
                <Box sx={{ width: { xs: "100vw", sm: 720 }, p: 2, overflow: "auto" }}>
                    <Typography variant="h6" sx={{ mb: 2 }}>
                        Lịch sử làm bài {examTitle ? `: ${examTitle}` : ""}
                    </Typography>
                    {loading && <LinearProgress sx={{ mb: 2 }} />}
                    {!loading && attempts.length === 0 && (
                        <Typography color="text.secondary">Chưa có lượt làm bài.</Typography>
                    )}
                    {!loading && attempts.length > 0 && (
                        <TableContainer sx={{ maxHeight: "calc(100vh - 120px)" }}>
                            <Table size="small" stickyHeader>
                                <TableHead>
                                    <TableRow>
                                        <TableCell>Học viên</TableCell>
                                        <TableCell>Bắt đầu</TableCell>
                                        <TableCell>Nộp bài</TableCell>
                                        <TableCell>Thời lượng</TableCell>
                                        <TableCell>Điểm</TableCell>
                                        <TableCell>Trạng thái</TableCell>
                                        <TableCell align="right">Hành động</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {attempts.map((row) => (
                                        <TableRow key={row._id}>
                                            <TableCell>
                                                {row.student?.fullName || row.student?.email || row.studentId || "—"}
                                            </TableCell>
                                            <TableCell>{formatDate(row.startedAt)}</TableCell>
                                            <TableCell>{formatDate(row.submittedAt)}</TableCell>
                                            <TableCell>{formatDuration(row.startedAt, row.submittedAt)}</TableCell>
                                            <TableCell>
                                                {row.totalScore != null && row.maxScore != null
                                                    ? `${row.totalScore} / ${row.maxScore}`
                                                    : "—"}
                                            </TableCell>
                                            <TableCell>
                                                <StatusTag value={row.status} />
                                            </TableCell>
                                            <TableCell align="right">
                                                <Button
                                                    size="small"
                                                    variant="outlined"
                                                    onClick={() => setDetailAttemptId(row._id)}
                                                >
                                                    Xem
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    )}
                </Box>
            </Drawer>
            <ExamAttemptDetailModal
                examId={examId}
                attemptId={detailAttemptId ?? ""}
                open={Boolean(detailAttemptId)}
                onClose={() => setDetailAttemptId(null)}
            />
        </>
    );
}
