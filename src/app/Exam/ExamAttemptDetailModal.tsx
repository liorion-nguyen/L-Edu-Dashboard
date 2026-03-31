"use client";

import { Request } from "@/api/request";
import CancelOutlinedIcon from "@mui/icons-material/CancelOutlined";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import {
    Box,
    Button,
    Card,
    Checkbox,
    CircularProgress,
    FormControlLabel,
    Modal,
    Radio,
    RadioGroup,
    Typography,
} from "@mui/material";
import { useMemo, useEffect, useState } from "react";
import { StyleModalBox, StyleTitleInfo } from "../User/style-mui";
import { StyleBoxContent, StyleMainContent, StyleTitleContent } from "../People/style-mui";

const QUESTION_TYPES = { SINGLE: "SINGLE", MULTIPLE: "MULTIPLE", FILL_IN: "FILL_IN" } as const;

type AttemptStatus = "IN_PROGRESS" | "SUBMITTED" | "GRADED" | "AUTO_SUBMITTED";

type AttemptAnswer = {
    questionId: string;
    selectedOptionIds?: string[];
    textAnswer?: string;
    isCorrect?: boolean;
    scoreEarned?: number;
};

type AttemptDetail = {
    _id: string;
    examId: string;
    studentId: string;
    startedAt: string;
    submittedAt?: string;
    status: AttemptStatus;
    totalScore?: number;
    maxScore?: number;
    answers?: AttemptAnswer[];
    student?: { _id: string; fullName?: string; email?: string; avatar?: string };
};

type ExamOption = { id: string; text: string };
type ExamQuestion = {
    _id: string;
    id?: string;
    originalId?: string;
    type: string;
    content: string;
    options?: ExamOption[];
    correctAnswers?: string[];
    textAnswers?: string[];
    explanation?: string;
    points: number;
};

type ExamDetail = { _id: string; title?: string; questions?: ExamQuestion[]; totalPoints?: number };

const normalizeId = (value: unknown): string => {
    if (!value) return "";
    if (typeof value === "string") return value;
    if (typeof value === "number") return value.toString();
    if (typeof value === "object") {
        const o = value as { toString?: () => string; toHexString?: () => string; _id?: unknown };
        if (typeof o.toHexString === "function") return o.toHexString();
        if (typeof o.toString === "function") {
            const s = o.toString();
            if (s && s !== "[object Object]") return s;
        }
        if (o._id) return normalizeId(o._id);
    }
    try {
        return JSON.stringify(value);
    } catch {
        return String(value);
    }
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

const statusLabel: Record<AttemptStatus, string> = {
    IN_PROGRESS: "Đang làm",
    SUBMITTED: "Đã nộp",
    GRADED: "Đã chấm",
    AUTO_SUBMITTED: "Tự động nộp",
};

type Props = { examId: string; attemptId: string; open: boolean; onClose: () => void };

export default function ExamAttemptDetailModal({ examId, attemptId, open, onClose }: Props) {
    const [attempt, setAttempt] = useState<AttemptDetail | null>(null);
    const [exam, setExam] = useState<ExamDetail | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!open || !examId || !attemptId) {
            setAttempt(null);
            setExam(null);
            setError(null);
            return;
        }
        let cancelled = false;
        setLoading(true);
        setError(null);
        Promise.all([
            Request.get(`/exam/${examId}/attempt/${attemptId}`).then((r: any) => r?.data ?? r),
            Request.get(`/exam/${examId}`).then((r: any) => r?.data ?? r),
        ])
            .then(([attemptData, examData]) => {
                if (!cancelled && attemptData) setAttempt(attemptData as AttemptDetail);
                if (!cancelled && examData) setExam(examData as ExamDetail);
            })
            .catch(() => {
                if (!cancelled) setError("Không thể tải chi tiết lượt làm.");
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [open, examId, attemptId]);

    const questionsWithAnswers = useMemo(() => {
        if (!attempt || !exam?.questions?.length) return [];
        const questionLookup = new Map<string, ExamQuestion>();
        exam.questions.forEach((q) => {
            [normalizeId(q._id), normalizeId(q.id), normalizeId((q as any)?.originalId)].forEach((key) => {
                if (key) questionLookup.set(key, q);
            });
        });
        const answerMap = new Map<string, AttemptAnswer>();
        (attempt.answers ?? []).forEach((a) => {
            [normalizeId(a.questionId), a.questionId, normalizeId((a as any)?._id)].forEach((key) => {
                if (key) answerMap.set(key, a);
            });
        });

        return exam.questions.map((question, index) => {
            const qIds = [
                normalizeId(question._id),
                question._id,
                normalizeId(question.id),
                (question as any)?.originalId,
            ].filter(Boolean) as string[];
            let answer: AttemptAnswer | undefined;
            for (const qId of qIds) {
                if (qId && answerMap.has(qId)) {
                    answer = answerMap.get(qId);
                    break;
                }
            }
            const selectedOptionIds = new Set<string>();
            (answer?.selectedOptionIds ?? []).forEach((id) => {
                selectedOptionIds.add(id);
                selectedOptionIds.add(normalizeId(id));
            });
            const correctOptionIds = new Set<string>();
            (question.correctAnswers ?? []).forEach((id) => {
                correctOptionIds.add(id);
                correctOptionIds.add(normalizeId(id));
            });

            let isCorrect = answer?.isCorrect;
            if (isCorrect === undefined || isCorrect === null) {
                if (question.type === QUESTION_TYPES.FILL_IN) {
                    const userAnswer = (answer?.textAnswer ?? "").trim().toLowerCase();
                    const correctAnswers = (question.textAnswers ?? []).map((a) => a.trim().toLowerCase());
                    isCorrect = correctAnswers.includes(userAnswer);
                } else {
                    const sel = Array.from(selectedOptionIds);
                    const cor = Array.from(correctOptionIds);
                    if (sel.length === 0 && cor.length === 0) isCorrect = false;
                    else if (sel.length !== cor.length) isCorrect = false;
                    else
                        isCorrect =
                            sel.every((id) => correctOptionIds.has(id)) &&
                            cor.every((id) => selectedOptionIds.has(id));
                }
            }
            const scoreEarned =
                answer?.scoreEarned ?? (isCorrect ? (question.points ?? 0) : 0);
            const questionPoints = question.points ?? 0;

            return {
                question,
                answer,
                index: index + 1,
                isCorrect: isCorrect ?? false,
                score: `${scoreEarned}/${questionPoints}`,
                selectedOptionIds,
                correctOptionIds,
            };
        });
    }, [attempt, exam]);

    return (
        <Modal open={open} onClose={onClose}>
            <StyleModalBox sx={{ width: "92%", maxWidth: 640, maxHeight: "90vh", overflow: "auto" }}>
                <StyleTitleInfo>Chi tiết lượt làm bài</StyleTitleInfo>
                {loading && (
                    <Box sx={{ display: "flex", justifyContent: "center", py: 3 }}>
                        <CircularProgress size={32} />
                    </Box>
                )}
                {error && (
                    <Typography color="error" sx={{ py: 2 }}>
                        {error}
                    </Typography>
                )}
                {!loading && !error && attempt && (
                    <>
                        <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, mb: 2 }}>
                            <StyleBoxContent>
                                <StyleTitleContent>Học viên</StyleTitleContent>
                                <StyleMainContent color="rgb(35,50,85,0.9)">
                                    {attempt.student?.fullName || attempt.student?.email || attempt.studentId || "—"}
                                </StyleMainContent>
                            </StyleBoxContent>
                            {attempt.student?.email && (
                                <StyleBoxContent>
                                    <StyleTitleContent>Email</StyleTitleContent>
                                    <StyleMainContent color="rgb(35,50,85,0.9)">{attempt.student.email}</StyleMainContent>
                                </StyleBoxContent>
                            )}
                            <StyleBoxContent>
                                <StyleTitleContent>Điểm</StyleTitleContent>
                                <StyleMainContent color="rgb(35,50,85,0.9)">
                                    {attempt.totalScore != null && attempt.maxScore != null
                                        ? `${attempt.totalScore} / ${attempt.maxScore}`
                                        : "—"}
                                </StyleMainContent>
                            </StyleBoxContent>
                            <StyleBoxContent>
                                <StyleTitleContent>Trạng thái</StyleTitleContent>
                                <StyleMainContent color="rgb(35,50,85,0.9)">
                                    {statusLabel[attempt.status] ?? attempt.status}
                                </StyleMainContent>
                            </StyleBoxContent>
                            <StyleBoxContent>
                                <StyleTitleContent>Bắt đầu / Nộp bài / Thời lượng</StyleTitleContent>
                                <StyleMainContent color="rgb(35,50,85,0.9)">
                                    {formatDate(attempt.startedAt)} — {formatDate(attempt.submittedAt)} ({formatDuration(attempt.startedAt, attempt.submittedAt)})
                                </StyleMainContent>
                            </StyleBoxContent>
                        </Box>

                        {questionsWithAnswers.length > 0 && (
                            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
                                Chi tiết câu hỏi
                            </Typography>
                        )}
                        <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                            {questionsWithAnswers.map((item) => {
                                const { question, answer, isCorrect, score, selectedOptionIds, correctOptionIds } = item;
                                const optionLookup = new Map<string, string>();
                                question.options?.forEach((opt) => {
                                    optionLookup.set(normalizeId(opt.id), opt.text);
                                });
                                return (
                                    <Card
                                        key={question._id}
                                        variant="outlined"
                                        sx={{
                                            p: 1.5,
                                            borderLeft: 3,
                                            borderLeftColor: isCorrect ? "success.main" : "error.main",
                                        }}
                                    >
                                        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 1, mb: 1 }}>
                                            <Typography variant="subtitle2" color="text.secondary">
                                                Câu {item.index} / {questionsWithAnswers.length}
                                            </Typography>
                                            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                                {isCorrect ? (
                                                    <Typography component="span" sx={{ color: "success.main", fontSize: "0.875rem", display: "flex", alignItems: "center", gap: 0.5 }}>
                                                        <CheckCircleOutlinedIcon fontSize="small" /> Đúng
                                                    </Typography>
                                                ) : (
                                                    <Typography component="span" sx={{ color: "error.main", fontSize: "0.875rem", display: "flex", alignItems: "center", gap: 0.5 }}>
                                                        <CancelOutlinedIcon fontSize="small" /> Sai
                                                    </Typography>
                                                )}
                                                <Typography component="span" variant="caption" sx={{ color: "info.main" }}>
                                                    {score}
                                                </Typography>
                                            </Box>
                                        </Box>
                                        <Typography variant="body2" sx={{ mb: 1.5, whiteSpace: "pre-wrap" }}>
                                            {question.content}
                                        </Typography>

                                        {question.type === QUESTION_TYPES.SINGLE && question.options && (
                                            <RadioGroup value={answer?.selectedOptionIds?.[0] ?? ""}>
                                                {question.options.map((option, optIdx) => {
                                                    const isSelected =
                                                        selectedOptionIds.has(option.id) || selectedOptionIds.has(normalizeId(option.id));
                                                    const isCorrectOption =
                                                        correctOptionIds.has(option.id) || correctOptionIds.has(normalizeId(option.id));
                                                    let label = "";
                                                    if (isCorrectOption)
                                                        label = isSelected ? "✓ Đáp án đúng (học viên đã chọn)" : "✓ Đáp án đúng";
                                                    else if (isSelected) label = "✗ Đáp án sai (học viên đã chọn)";
                                                    return (
                                                        <Box
                                                            key={option.id}
                                                            sx={{
                                                                display: "flex",
                                                                alignItems: "center",
                                                                flexWrap: "wrap",
                                                                gap: 0.5,
                                                                py: 0.5,
                                                                px: 1,
                                                                borderRadius: 1,
                                                                bgcolor: isCorrectOption
                                                                    ? "success.light"
                                                                    : isSelected && !isCorrect
                                                                      ? "error.light"
                                                                      : "transparent",
                                                                border: isCorrectOption ? "1px solid" : "none",
                                                                borderColor: "success.main",
                                                            }}
                                                        >
                                                            <FormControlLabel
                                                                value={option.id}
                                                                control={<Radio size="small" disabled />}
                                                                label={`${String.fromCharCode(65 + optIdx)}. ${option.text}`}
                                                                sx={{ flex: 1, m: 0 }}
                                                            />
                                                            {label && (
                                                                <Typography variant="caption" color={isCorrectOption ? "success.main" : "error.main"}>
                                                                    {label}
                                                                </Typography>
                                                            )}
                                                            {isCorrectOption && <CheckCircleOutlinedIcon fontSize="small" color="success" />}
                                                            {isSelected && !isCorrectOption && <CancelOutlinedIcon fontSize="small" color="error" />}
                                                        </Box>
                                                    );
                                                })}
                                            </RadioGroup>
                                        )}

                                        {question.type === QUESTION_TYPES.MULTIPLE && question.options && (
                                            <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>
                                                {question.options.map((option, optIdx) => {
                                                    const isSelected =
                                                        selectedOptionIds.has(option.id) || selectedOptionIds.has(normalizeId(option.id));
                                                    const isCorrectOption =
                                                        correctOptionIds.has(option.id) || correctOptionIds.has(normalizeId(option.id));
                                                    let label = "";
                                                    if (isCorrectOption)
                                                        label = isSelected ? "✓ Đáp án đúng (học viên đã chọn)" : "✓ Đáp án đúng";
                                                    else if (isSelected) label = "✗ Đáp án sai (học viên đã chọn)";
                                                    return (
                                                        <Box
                                                            key={option.id}
                                                            sx={{
                                                                display: "flex",
                                                                alignItems: "center",
                                                                flexWrap: "wrap",
                                                                gap: 0.5,
                                                                py: 0.5,
                                                                px: 1,
                                                                borderRadius: 1,
                                                                bgcolor: isCorrectOption
                                                                    ? "success.light"
                                                                    : isSelected && !isCorrect
                                                                      ? "error.light"
                                                                      : "transparent",
                                                                border: isCorrectOption ? "1px solid" : "none",
                                                                borderColor: "success.main",
                                                            }}
                                                        >
                                                            <FormControlLabel
                                                                control={<Checkbox size="small" checked={isSelected} disabled />}
                                                                label={`${String.fromCharCode(65 + optIdx)}. ${option.text}`}
                                                                sx={{ flex: 1, m: 0 }}
                                                            />
                                                            {label && (
                                                                <Typography variant="caption" color={isCorrectOption ? "success.main" : "error.main"}>
                                                                    {label}
                                                                </Typography>
                                                            )}
                                                            {isCorrectOption && <CheckCircleOutlinedIcon fontSize="small" color="success" />}
                                                            {isSelected && !isCorrectOption && <CancelOutlinedIcon fontSize="small" color="error" />}
                                                        </Box>
                                                    );
                                                })}
                                            </Box>
                                        )}

                                        {question.type === QUESTION_TYPES.FILL_IN && (
                                            <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                                                <Box>
                                                    <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                                                        Đáp án của học viên:
                                                    </Typography>
                                                    <Typography variant="body2" sx={{ p: 1, bgcolor: "action.hover", borderRadius: 1 }}>
                                                        {answer?.textAnswer ?? "—"}
                                                    </Typography>
                                                </Box>
                                                {(question.textAnswers?.length ?? 0) > 0 && (
                                                    <Box>
                                                        <Typography variant="caption" color="success.main" sx={{ display: "block" }}>
                                                            Đáp án đúng:
                                                        </Typography>
                                                        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, mt: 0.5 }}>
                                                            {question.textAnswers!.map((text, idx) => (
                                                                <Typography
                                                                    key={idx}
                                                                    variant="body2"
                                                                    sx={{
                                                                        px: 1,
                                                                        py: 0.5,
                                                                        bgcolor: "success.light",
                                                                        color: "success.dark",
                                                                        borderRadius: 1,
                                                                    }}
                                                                >
                                                                    {text}
                                                                </Typography>
                                                            ))}
                                                        </Box>
                                                    </Box>
                                                )}
                                            </Box>
                                        )}

                                        {question.explanation && (
                                            <Box sx={{ mt: 1, p: 1, bgcolor: "action.selected", borderRadius: 1 }}>
                                                <Typography variant="caption" color="text.secondary">
                                                    Ghi chú: {question.explanation}
                                                </Typography>
                                            </Box>
                                        )}
                                    </Card>
                                );
                            })}
                        </Box>
                    </>
                )}
                <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 2 }}>
                    <Button variant="outlined" onClick={onClose}>
                        Đóng
                    </Button>
                </Box>
            </StyleModalBox>
        </Modal>
    );
}
