"use client";

import { ModalActions } from "@/redux/modal";
import { Request } from "@/api/request";
import { PeopleActions } from "@/redux/people";
import {
    Box,
    Button,
    Divider,
    FormControl,
    InputLabel,
    MenuItem,
    Modal,
    Select,
    Switch,
    TextField,
    Typography,
} from "@mui/material";
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { StyleBtnEdit, StyleBtnSave } from "../People/style-mui";
import { StyleBoxBtn, StyleModalBox, StyleTitleInfo } from "../User/style-mui";
import { StyleColumnGap10 } from "../style-mui";

type ExamQuestionType = "SINGLE" | "MULTIPLE" | "FILL_IN";
type ExamVisibility = "DRAFT" | "PUBLISHED" | "ARCHIVED";

type ExamOption = { id: string; text: string; isCorrect?: boolean };
type ExamQuestion = {
    id?: string;
    type: ExamQuestionType;
    content: string;
    explanation?: string;
    options?: ExamOption[];
    correctAnswers?: string[];
    textAnswers?: string[];
    points: number;
    tags?: string[];
    order?: number;
};

const JSON_EXAMPLE = `[
  {
    "type": "SINGLE",
    "content": "Câu hỏi trắc nghiệm 1?",
    "explanation": "Giải thích đáp án đúng",
    "options": [
      { "text": "Đáp án A", "isCorrect": false },
      { "text": "Đáp án B", "isCorrect": true }
    ],
    "points": 1,
    "tags": ["chương-1"]
  }
]`;

function genId(prefix = "id") {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeQuestions(input: any[]): ExamQuestion[] {
    const list = Array.isArray(input) ? input : [];
    return list.map((q, idx) => {
        const type = (q?.type as ExamQuestionType) || "SINGLE";
        const optionsRaw = Array.isArray(q?.options) ? q.options : [];
        const options: ExamOption[] = optionsRaw.map((o: any) => ({
            id: String(o?.id || genId("opt")),
            text: String(o?.text ?? ""),
            isCorrect: Boolean(o?.isCorrect),
        }));
        const correctAnswers =
            Array.isArray(q?.correctAnswers) && q.correctAnswers.length
                ? q.correctAnswers.map((x: any) => String(x))
                : options.filter((o) => o.isCorrect).map((o) => o.id);

        return {
            id: String(q?.id || genId("q")),
            type,
            content: String(q?.content ?? ""),
            explanation: q?.explanation ? String(q.explanation) : undefined,
            options: type === "FILL_IN" ? undefined : options,
            correctAnswers: type === "FILL_IN" ? undefined : correctAnswers,
            textAnswers: type === "FILL_IN" ? (Array.isArray(q?.textAnswers) ? q.textAnswers.map((x: any) => String(x)) : []) : undefined,
            points: Number(q?.points ?? 0) || 0,
            tags: Array.isArray(q?.tags) ? q.tags.map((x: any) => String(x)) : [],
            order: typeof q?.order === "number" ? q.order : idx,
        };
    });
}

export default function ModalExam(props: { onSuccess?: () => void }) {
    const { onSuccess } = props;
    const dispatch = useDispatch();
    const modalPayload = useSelector((state: any) => state.modal.data);
    const data = useSelector((state: any) => state.people.data);

    const mode = useMemo(() => {
        if (typeof modalPayload === "object" && modalPayload?.examMode) return modalPayload.examMode as "add" | "edit" | "delete";
        return null;
    }, [modalPayload]);

    const open = Boolean(mode);

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [courseId, setCourseId] = useState<string>("");
    const [visibility, setVisibility] = useState<ExamVisibility>("DRAFT");

    const [sessionIds, setSessionIds] = useState<string[]>([]);
    const [sessions, setSessions] = useState<Array<{ _id: string; title?: string }>>([]);
    const [courses, setCourses] = useState<Array<{ _id: string; title?: string; name?: string }>>([]);
    const [instructorId, setInstructorId] = useState<string>("");
    const [instructors, setInstructors] = useState<Array<{ _id: string; fullName?: string }>>([]);

    const [durationMinutes, setDurationMinutes] = useState<number>(45);
    const [startTime, setStartTime] = useState<string>("");
    const [endTime, setEndTime] = useState<string>("");
    const [shuffleQuestions, setShuffleQuestions] = useState<boolean>(false);
    const [shuffleOptions, setShuffleOptions] = useState<boolean>(false);
    const [allowBacktrack, setAllowBacktrack] = useState<boolean>(true);
    const [autoSubmit, setAutoSubmit] = useState<boolean>(true);
    const [passingScore, setPassingScore] = useState<number>(0);

    const [questions, setQuestions] = useState<ExamQuestion[]>([]);
    const [jsonInput, setJsonInput] = useState<string>(JSON_EXAMPLE);
    const [jsonError, setJsonError] = useState<string>("");

    const [saving, setSaving] = useState(false);
    const JSON_PREVIEW_PANEL_HEIGHT = 360;

    useEffect(() => {
        if (!open) return;
        if (mode === "delete") return;
        if (mode === "add") {
            setTitle("");
            setDescription("");
            setCourseId("");
            setInstructorId("");
            setVisibility("DRAFT");
            setSessionIds([]);
            setDurationMinutes(45);
            setStartTime("");
            setEndTime("");
            setShuffleQuestions(false);
            setShuffleOptions(false);
            setAllowBacktrack(true);
            setAutoSubmit(true);
            setPassingScore(0);
            setQuestions([]);
            setJsonInput(JSON_EXAMPLE);
            setJsonError("");
            return;
        }
        setTitle(data?.title ?? "");
        setDescription(data?.description ?? "");
        setCourseId(data?.courseId ?? "");
        setInstructorId(data?.instructorId ?? "");
        setVisibility((data?.visibility as ExamVisibility) ?? "DRAFT");
        setSessionIds(Array.isArray(data?.sessionIds) ? data.sessionIds : []);

        const cfg = data?.config ?? {};
        setDurationMinutes(Number(cfg?.durationMinutes ?? data?.durationMinutes ?? 45) || 45);
        setStartTime(cfg?.startTime ? String(cfg.startTime).slice(0, 16) : "");
        setEndTime(cfg?.endTime ? String(cfg.endTime).slice(0, 16) : "");
        setShuffleQuestions(Boolean(cfg?.shuffleQuestions ?? false));
        setShuffleOptions(Boolean(cfg?.shuffleOptions ?? false));
        setAllowBacktrack(Boolean(cfg?.allowBacktrack ?? true));
        setAutoSubmit(Boolean(cfg?.autoSubmit ?? true));
        setPassingScore(Number(cfg?.passingScore ?? 0) || 0);

        const qs = Array.isArray(data?.questions) ? data.questions : [];
        setQuestions(qs.length ? normalizeQuestions(qs) : []);
        if (qs?.length) {
            try {
                setJsonInput(JSON.stringify(qs, null, 2));
                setJsonError("");
            } catch {
                // ignore stringify errors
            }
        }
    }, [open, mode, data]);

    useEffect(() => {
        if (!open) return;
        if (mode === "delete") return;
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
    }, [open, mode]);

    useEffect(() => {
        if (!open) return;
        if (mode === "delete") return;
        const loadInstructors = async () => {
            try {
                const res = await Request.get("/dashboard/courses/available/instructors") as any;
                const list = res?.data ?? res?.instructors ?? [];
                setInstructors(Array.isArray(list) ? list : []);
            } catch {
                setInstructors([]);
            }
        };
        loadInstructors();
    }, [open, mode]);

    useEffect(() => {
        if (!open) return;
        if (mode === "delete") return;
        if (!courseId) {
            setSessions([]);
            return;
        }
        const loadSessions = async () => {
            try {
                const res = await Request.get(`/dashboard/sessions?page=1&limit=500&courseId=${encodeURIComponent(courseId)}`);
                const list = (res?.sessions ?? res?.data ?? []) as Array<{ _id: string; title?: string }>;
                setSessions(Array.isArray(list) ? list : []);
            } catch {
                setSessions([]);
            }
        };
        loadSessions();
    }, [open, courseId, mode]);

    const handleClose = () => dispatch(ModalActions.setModal(false));

    const handleApplyJson = () => {
        try {
            setJsonError("");
            const parsed = JSON.parse(jsonInput);
            const normalized = normalizeQuestions(parsed);
            if (!normalized.length) {
                setJsonError("JSON rỗng hoặc không đúng định dạng mảng câu hỏi.");
                return;
            }
            setQuestions(normalized);
        } catch (e: any) {
            setJsonError(e?.message ? String(e.message) : "Không parse được JSON.");
        }
    };

    // Auto apply JSON -> questions (debounced)
    useEffect(() => {
        if (!open) return;
        if (mode === "delete") return;
        const t = setTimeout(() => {
            try {
                const parsed = JSON.parse(jsonInput);
                const normalized = normalizeQuestions(parsed);
                if (!normalized.length) {
                    setJsonError("JSON rỗng hoặc không đúng định dạng mảng câu hỏi.");
                    return;
                }
                setJsonError("");
                setQuestions(normalized);
            } catch (e: any) {
                setJsonError(e?.message ? String(e.message) : "Không parse được JSON.");
            }
        }, 500);
        return () => clearTimeout(t);
    }, [open, jsonInput, mode]);

    const handleDelete = async () => {
        if (!data?.id) return;
        setSaving(true);
        try {
            await Request.delete(`/exam/${data.id}`);
            dispatch(PeopleActions.setPeople(null));
            handleClose();
            onSuccess?.();
        } finally {
            setSaving(false);
        }
    };

    const buildPayload = () => ({
        title: title.trim(),
        description: description?.trim() || undefined,
        courseId: courseId || undefined,
        sessionIds: sessionIds?.length ? sessionIds : undefined,
        instructorId: instructorId || undefined,
        config: {
            durationMinutes: Number(durationMinutes) || 45,
            startTime: startTime ? new Date(startTime).toISOString() : undefined,
            endTime: endTime ? new Date(endTime).toISOString() : undefined,
            shuffleQuestions,
            shuffleOptions,
            allowBacktrack,
            autoSubmit,
            passingScore: Number(passingScore) || 0,
        },
        questions: questions.length ? questions : undefined,
    });

    const handleSave = async () => {
        const payload = buildPayload();
        if (mode === "add") {
            if (!title.trim() || !courseId || !instructorId || !questions.length || Number(durationMinutes) <= 0) return;
            setSaving(true);
            try {
                const res = await Request.post("/exam", payload);
                const created = res?.data ?? res;
                const id = created?._id ?? created?.id;
                if (id) dispatch(PeopleActions.setPeople({ ...created, id }));
                handleClose();
                onSuccess?.();
            } finally {
                setSaving(false);
            }
            return;
        }
        if (!data?.id) return;
        setSaving(true);
        try {
            const res = await Request.patch(`/exam/${data.id}`, payload);
            const updated = res?.data ?? res;
            if (updated) dispatch(PeopleActions.setPeople({ ...data, ...updated, id: data.id }));
            handleClose();
            onSuccess?.();
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal open={open} onClose={handleClose}>
            <StyleModalBox sx={{ width: "92%", maxWidth: 1100, maxHeight: "90vh", overflow: "auto" }}>
                <StyleTitleInfo>{mode === "delete" ? "Xóa bài thi" : mode === "add" ? "Thêm bài thi" : "Chỉnh sửa bài thi"}</StyleTitleInfo>

                {mode === "delete" ? (
                    <>
                        <Box sx={{ my: 2, color: "text.secondary" }}>
                            Bạn chắc chắn muốn xóa bài thi <b>{data?.title}</b>?
                        </Box>
                        <StyleBoxBtn>
                            <StyleBtnEdit variant="outlined" onClick={handleClose} disabled={saving}>
                                Đóng
                            </StyleBtnEdit>
                            <Button color="error" variant="contained" onClick={handleDelete} disabled={saving}>
                                {saving ? "Đang xóa..." : "Xóa"}
                            </Button>
                        </StyleBoxBtn>
                    </>
                ) : (
                    <>
                <StyleColumnGap10>
                    <TextField size="small" label="Tiêu đề" value={title} onChange={(e) => setTitle(e.target.value)} fullWidth />
                </StyleColumnGap10>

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

                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 2 }}>
                    <Box sx={{ display: "grid", gap: 1.5 }}>
                        <StyleColumnGap10>
                            <FormControl fullWidth size="small">
                                <InputLabel>Chọn khoá học</InputLabel>
                                <Select
                                    value={courseId}
                                    label="Chọn khoá học"
                                    onChange={(e) => {
                                        setCourseId(String(e.target.value));
                                        setSessionIds([]);
                                    }}
                                >
                                    <MenuItem value="">— Chọn —</MenuItem>
                                    {courses.map((c) => (
                                        <MenuItem key={c._id} value={c._id}>
                                            {c.title || c.name || c._id}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </StyleColumnGap10>

                        <StyleColumnGap10>
                            <FormControl fullWidth size="small">
                                <InputLabel>Chọn session</InputLabel>
                                <Select
                                    multiple
                                    value={sessionIds}
                                    label="Chọn session"
                                    onChange={(e) => setSessionIds(e.target.value as string[])}
                                >
                                    {sessions.map((s) => (
                                        <MenuItem key={s._id} value={s._id}>
                                            {s.title || s._id}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </StyleColumnGap10>

                        {mode === "add" && (
                            <StyleColumnGap10>
                                <FormControl fullWidth size="small" required>
                                    <InputLabel>Giảng viên</InputLabel>
                                    <Select
                                        value={instructorId}
                                        label="Giảng viên"
                                        onChange={(e) => setInstructorId(String(e.target.value))}
                                    >
                                        <MenuItem value="">— Chọn giảng viên —</MenuItem>
                                        {instructors.map((i) => (
                                            <MenuItem key={i._id} value={i._id}>
                                                {i.fullName || i._id}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </StyleColumnGap10>
                        )}

                        <Divider />

                        <Typography sx={{ fontWeight: 700, fontSize: 14 }}>Cấu hình</Typography>
                        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1.5 }}>
                            <TextField
                                size="small"
                                type="number"
                                label="Thời lượng (phút)"
                                value={durationMinutes}
                                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                            />
                            <TextField
                                size="small"
                                type="number"
                                label="Điểm đạt"
                                value={passingScore}
                                onChange={(e) => setPassingScore(Number(e.target.value))}
                            />
                            <TextField
                                size="small"
                                type="datetime-local"
                                label="Thời gian mở"
                                value={startTime}
                                onChange={(e) => setStartTime(e.target.value)}
                                InputLabelProps={{ shrink: true }}
                            />
                            <TextField
                                size="small"
                                type="datetime-local"
                                label="Thời gian đóng"
                                value={endTime}
                                onChange={(e) => setEndTime(e.target.value)}
                                InputLabelProps={{ shrink: true }}
                            />
                        </Box>

                        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1.5, mt: 1 }}>
                            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
                                <Typography variant="body2" sx={{ color: "rgb(35,50,85,0.9)" }}>Xáo trộn câu</Typography>
                                <Switch checked={shuffleQuestions} onChange={(e) => setShuffleQuestions(e.target.checked)} />
                            </Box>
                            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
                                <Typography variant="body2" sx={{ color: "rgb(35,50,85,0.9)" }}>Xáo trộn đáp án</Typography>
                                <Switch checked={shuffleOptions} onChange={(e) => setShuffleOptions(e.target.checked)} />
                            </Box>
                            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
                                <Typography variant="body2" sx={{ color: "rgb(35,50,85,0.9)" }}>Cho phép quay lại</Typography>
                                <Switch checked={allowBacktrack} onChange={(e) => setAllowBacktrack(e.target.checked)} />
                            </Box>
                            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
                                <Typography variant="body2" sx={{ color: "rgb(35,50,85,0.9)" }}>Tự nộp khi hết giờ</Typography>
                                <Switch checked={autoSubmit} onChange={(e) => setAutoSubmit(e.target.checked)} />
                            </Box>
                        </Box>
                    </Box>

                    <Box sx={{ display: "grid", gap: 1.5 }}>
                        <Typography sx={{ fontWeight: 700, fontSize: 14 }}>Câu hỏi (JSON)</Typography>
                        <Box
                            sx={{
                                height: JSON_PREVIEW_PANEL_HEIGHT,
                                border: "1px solid",
                                borderColor: "divider",
                                borderRadius: 1,
                                overflow: "auto",
                                bgcolor: "background.paper",
                            }}
                        >
                            <TextField
                                size="small"
                                multiline
                                placeholder="Dán mảng câu hỏi JSON vào đây..."
                                value={jsonInput}
                                onChange={(e) => setJsonInput(e.target.value)}
                                fullWidth
                                sx={{
                                    "& .MuiInputBase-root": { alignItems: "flex-start" },
                                    "& textarea": {
                                        fontFamily: "monospace",
                                        fontSize: 12,
                                        minHeight: JSON_PREVIEW_PANEL_HEIGHT,
                                        boxSizing: "border-box",
                                    },
                                    "& fieldset": { border: "none" },
                                }}
                            />
                        </Box>
                        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, flexWrap: "wrap" }}>
                            <Button variant="outlined" size="small" onClick={handleApplyJson}>
                                Áp dụng ngay
                            </Button>
                            <Typography variant="body2" color="text.secondary">
                                Tổng câu hỏi: {questions.length} • Tổng điểm:{" "}
                                {questions.reduce((acc, q) => acc + (Number(q.points) || 0), 0)}
                            </Typography>
                        </Box>
                        {jsonError ? (
                            <Typography variant="body2" color="error">
                                {jsonError}
                            </Typography>
                        ) : null}
                        <Box
                            sx={{
                                height: JSON_PREVIEW_PANEL_HEIGHT,
                                overflowY: "auto",
                                p: 1.25,
                                border: "1px solid",
                                borderColor: "divider",
                                borderRadius: 1,
                                bgcolor: "action.hover",
                            }}
                        >
                            <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
                                Preview
                            </Typography>
                            <Box sx={{ display: "grid", gap: 1 }}>
                                {questions.map((q, idx) => (
                                    <Box key={q.id || idx} sx={{ p: 1, borderRadius: 1, bgcolor: "background.paper", border: "1px solid", borderColor: "divider" }}>
                                        <Typography variant="body2" sx={{ fontWeight: 700, color: "rgb(35,50,85,0.9)" }}>
                                            {idx + 1}. [{q.type}] ({q.points} điểm)
                                        </Typography>
                                        <Typography variant="body2" sx={{ color: "rgb(35,50,85,0.85)", mt: 0.5 }}>
                                            {q.content}
                                        </Typography>
                                        {q.type === "FILL_IN" ? (
                                            <Typography variant="caption" sx={{ color: "text.secondary" }}>
                                                Đáp án text: {(q.textAnswers ?? []).join(", ") || "—"}
                                            </Typography>
                                        ) : (
                                            <Box sx={{ mt: 0.5, display: "grid", gap: 0.5 }}>
                                                {(q.options ?? []).slice(0, 6).map((o) => (
                                                    <Typography key={o.id} variant="caption" sx={{ color: o.isCorrect ? "success.main" : "text.secondary" }}>
                                                        {o.isCorrect ? "✓" : "•"} {o.text}
                                                    </Typography>
                                                ))}
                                            </Box>
                                        )}
                                        {q.explanation ? (
                                            <Typography variant="caption" sx={{ color: "text.secondary", display: "block", mt: 0.5 }}>
                                                Giải thích: {q.explanation}
                                            </Typography>
                                        ) : null}
                                    </Box>
                                ))}
                            </Box>
                        </Box>
                    </Box>
                </Box>

                <StyleBoxBtn>
                    <StyleBtnEdit variant="outlined" onClick={handleClose} disabled={saving}>
                        Đóng
                    </StyleBtnEdit>
                    <StyleBtnSave variant="outlined" onClick={handleSave} disabled={saving || !title.trim() || (mode === "add" && (!courseId || !instructorId || questions.length === 0 || Number(durationMinutes) <= 0))}>
                        {saving ? "Đang lưu..." : mode === "add" ? "Tạo bài thi" : "Lưu"}
                    </StyleBtnSave>
                </StyleBoxBtn>
                    </>
                )}
            </StyleModalBox>
        </Modal>
    );
}

