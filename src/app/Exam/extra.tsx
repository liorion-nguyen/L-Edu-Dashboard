"use client";

import { Request } from "@/api/request";
import { ModalActions } from "@/redux/modal";
import { PeopleActions } from "@/redux/people";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import {
    Box,
    Button,
    LinearProgress,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Typography,
} from "@mui/material";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
    StyleBoxBtn,
    StyleBoxContact,
    StyleBoxContent,
    StyleBtnEdit,
    StyleMainContent,
    StyleTitleContent,
    StyleTitleDetailStu,
} from "../People/style-mui";
import { DetailPanel } from "../_components/DetailPanel";
import { StatusTag } from "../_components/StatusTag";
import ExamAttemptDetailModal from "./ExamAttemptDetailModal";

function formatValue(val: unknown): string {
    if (val === null || val === undefined) return '-';
    return String(val);
}

type AttemptItem = {
    _id: string;
    startedAt: string;
    submittedAt?: string;
    status: string;
    totalScore?: number;
    maxScore?: number;
    student?: { fullName?: string; email?: string };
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

export default function ExamExtra() {
    const dispatch = useDispatch();
    const data = useSelector((state: any) => state.people.data);
    const [courses, setCourses] = useState<Array<{ _id: string; title?: string; name?: string }>>([]);
    const [attempts, setAttempts] = useState<AttemptItem[]>([]);
    const [attemptsLoading, setAttemptsLoading] = useState(false);
    const [detailAttemptId, setDetailAttemptId] = useState<string | null>(null);

    useEffect(() => {
        const loadCourses = async () => {
            try {
                const res = await Request.get("/dashboard/courses?page=1&limit=500");
                const list = (res?.data ?? res?.courses ?? []) as Array<{ _id: string; title?: string; name?: string }>;
                setCourses(Array.isArray(list) ? list : []);
            } catch {
                setCourses([]);
            }
        };
        loadCourses();
    }, []);

    const fetchAttempts = useCallback(async () => {
        if (!data?.id) return;
        setAttemptsLoading(true);
        try {
            const res = await Request.get(`/exam/${data.id}/attempts`);
            const list = Array.isArray(res) ? res : (res?.data ?? []);
            setAttempts(Array.isArray(list) ? list : []);
        } catch {
            setAttempts([]);
        } finally {
            setAttemptsLoading(false);
        }
    }, [data?.id]);

    useEffect(() => {
        if (data?.id) {
            fetchAttempts();
        } else {
            setAttempts([]);
            setDetailAttemptId(null);
        }
    }, [data?.id, fetchAttempts]);

    const courseTitleById = useMemo(() => {
        const m = new Map<string, string>();
        for (const c of courses) {
            if (!c?._id) continue;
            m.set(c._id, c.title || c.name || c._id);
        }
        return m;
    }, [courses]);

    if (!data) {
        return (
            <Box sx={{ p: 2 }}>
                <Typography sx={{ fontWeight: 600, mb: 1 }}>Chi tiết bài thi</Typography>
                <Typography color="text.secondary">Chọn một bài thi để xem chi tiết.</Typography>
            </Box>
        );
    }

    const fields: { label: string; value: unknown }[] = [
        { label: 'ID', value: data.id },
        { label: 'Tiêu đề', value: data.title },
        { label: 'Mô tả', value: data.description },
        { label: 'Khoá học', value: data.courseId ? (courseTitleById.get(String(data.courseId)) ?? String(data.courseId)) : '-' },
        { label: 'Thời lượng (phút)', value: data.durationMinutes ?? data?.config?.durationMinutes },
        { label: 'Điểm tối đa', value: data.totalPoints },
        { label: 'Trạng thái', value: data.visibility },
        { label: 'Ngày tạo', value: data.createdAt },
        { label: 'Cập nhật', value: data.updatedAt },
    ];

    return (
        <>
            <DetailPanel
                title={<StyleTitleDetailStu>Exam Detail</StyleTitleDetailStu>}
                actions={
                    <StyleBoxBtn>
                        <StyleBtnEdit
                            variant="outlined"
                            onClick={() => dispatch(ModalActions.setModal({ examMode: "edit" }))}
                            disabled={!data}
                            startIcon={<EditOutlinedIcon fontSize="small" />}
                        >
                            EDIT
                        </StyleBtnEdit>
                        <StyleBtnEdit
                            variant="outlined"
                            color="error"
                            onClick={() => dispatch(ModalActions.setModal({ examMode: "delete" }))}
                            disabled={!data}
                            startIcon={<DeleteOutlineIcon fontSize="small" />}
                        >
                            DELETE
                        </StyleBtnEdit>
                        {data?.visibility === "DRAFT" && (
                            <StyleBtnEdit
                                variant="outlined"
                                onClick={async () => {
                                    if (!data?.id) return;
                                    await Request.post(`/exam/${data.id}/publish`, {});
                                    try {
                                        const detail = await Request.get(`/exam/${data.id}`);
                                        dispatch(PeopleActions.setPeople({ ...(detail ?? {}), id: data.id }));
                                    } catch {
                                        // ignore
                                    }
                                }}
                            >
                                PUBLISH
                            </StyleBtnEdit>
                        )}
                    </StyleBoxBtn>
                }
            >
                <StyleBoxContact>
                    {fields.map((f) => (
                        <StyleBoxContent key={f.label}>
                            <StyleTitleContent>{f.label}</StyleTitleContent>
                            <StyleMainContent color="rgb(35,50,85,0.9)">
                                {formatValue(f.value)}
                            </StyleMainContent>
                        </StyleBoxContent>
                    ))}
                </StyleBoxContact>
                {data?.id && (
                    <Box sx={{ mt: 2 }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
                            Lịch sử làm bài
                        </Typography>
                        {attemptsLoading && <LinearProgress sx={{ mb: 1 }} />}
                        {!attemptsLoading && attempts.length === 0 && (
                            <Typography color="text.secondary" variant="body2">
                                Chưa có lượt làm bài.
                            </Typography>
                        )}
                        {!attemptsLoading && attempts.length > 0 && (
                            <TableContainer sx={{ maxHeight: 280 }}>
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
                                                    {row.student?.fullName || row.student?.email || "—"}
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
                )}
            </DetailPanel>
            {data?.id && (
                <ExamAttemptDetailModal
                    examId={data.id}
                    attemptId={detailAttemptId ?? ""}
                    open={Boolean(detailAttemptId)}
                    onClose={() => setDetailAttemptId(null)}
                />
            )}
        </>
    );
}

