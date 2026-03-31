"use client";
import { ModalActions } from "@/redux/modal";
import { Box, FormControl, InputLabel, MenuItem, Modal, Select, TextField, Typography } from "@mui/material";
import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
    StyleBoxBtn,
    StyleBoxInp,
    StyleDesInp,
    StyleGroupInp,
    StyleInp,
    StyleModalBox,
    StyleTitleInfo,
} from "../User/style-mui";
import { StyleBtnEdit, StyleBtnSave } from "../People/style-mui";
import { StyleColumnGap10 } from "../style-mui";
import { Request } from "@/api/request";
import { PeopleActions } from "@/redux/people";
import "./markdown-viewer.css";

export default function ModalSession(props: { onSuccess?: () => void }) {
    const { onSuccess } = props;
    const dispatch = useDispatch();
    const modalPayload = useSelector((state: any) => state.modal.data);
    const data = useSelector((state: any) => state.people.data);

    const isAddMode = typeof modalPayload === "object" && modalPayload?.sessionMode === "add";
    const isDeleteMode = typeof modalPayload === "object" && modalPayload?.sessionMode === "delete";
    const isEditMode = modalPayload === true;
    const open = isAddMode || isEditMode || isDeleteMode;

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [courseId, setCourseId] = useState("");
    const [sessionNumber, setSessionNumber] = useState("");
    const [mode, setMode] = useState("OPEN");
    const [notesMd, setNotesMd] = useState("");
    const [notesMdMode, setNotesMdMode] = useState("CLOSED");
    const [saving, setSaving] = useState(false);
    const [courses, setCourses] = useState<Array<{ _id: string; title?: string; name?: string }>>([]);

    const NOTES_MD_PANEL_HEIGHT = 320;
    const leftScrollRef = useRef<HTMLDivElement>(null);
    const rightScrollRef = useRef<HTMLDivElement>(null);
    const syncingScrollRef = useRef(false);
    const handleLeftScroll = useCallback(() => {
        if (syncingScrollRef.current || !rightScrollRef.current || !leftScrollRef.current) return;
        syncingScrollRef.current = true;
        rightScrollRef.current.scrollTop = leftScrollRef.current.scrollTop;
        requestAnimationFrame(() => { syncingScrollRef.current = false; });
    }, []);
    const handleRightScroll = useCallback(() => {
        if (syncingScrollRef.current || !leftScrollRef.current || !rightScrollRef.current) return;
        syncingScrollRef.current = true;
        leftScrollRef.current.scrollTop = rightScrollRef.current.scrollTop;
        requestAnimationFrame(() => { syncingScrollRef.current = false; });
    }, []);

    useEffect(() => {
        if (!open) return;
        if (isDeleteMode) return;
        if (isAddMode) {
            setTitle("");
            setDescription("");
            setCourseId("");
            setSessionNumber("");
            setMode("OPEN");
            setNotesMd("");
            setNotesMdMode("CLOSED");
        } else if (data) {
            setTitle(data.title ?? "");
            setDescription(data.description ?? "");
            setCourseId(data.courseId ?? "");
            setSessionNumber(String(data.sessionNumber ?? ""));
            setMode(data.mode ?? "OPEN");
            const nm = data.notesMd;
            if (typeof nm === "string") {
                setNotesMd(nm);
                setNotesMdMode("CLOSED");
            } else if (nm && typeof nm === "object") {
                setNotesMd((nm as { notesMd?: string }).notesMd ?? "");
                setNotesMdMode((nm as { mode?: string }).mode ?? "CLOSED");
            } else {
                setNotesMd("");
                setNotesMdMode("CLOSED");
            }
        }
    }, [open, isAddMode, isDeleteMode, data]);

    useEffect(() => {
        if (isDeleteMode) return;
        const fetchCourses = async () => {
            try {
                const res = await Request.get("/dashboard/sessions/courses");
                const list = res?.courses ?? [];
                setCourses(Array.isArray(list) ? list : []);
            } catch {
                setCourses([]);
            }
        };
        if (open) fetchCourses();
    }, [open, isDeleteMode]);

    const handleClose = () => {
        dispatch(ModalActions.setModal(false));
    };

    const handleDelete = async () => {
        if (!data?.id) return;
        setSaving(true);
        try {
            await Request.delete(`/dashboard/sessions/${data.id}`);
            dispatch(PeopleActions.setPeople(null));
            onSuccess?.();
            handleClose();
        } catch (e) {
            console.error("Session delete failed:", e);
        } finally {
            setSaving(false);
        }
    };

    const handleSave = async () => {
        const num = parseInt(sessionNumber, 10);
        if (!title.trim()) return;
        if (isAddMode) {
            if (!courseId.trim()) return;
            if (isNaN(num) || num < 0) return;
        }
        setSaving(true);
        try {
            const payload: Record<string, unknown> = {
                title: title.trim(),
                description: description || "",
                courseId: courseId.trim() || undefined,
                sessionNumber: isNaN(num) ? undefined : num,
                mode: mode || "OPEN",
            };
            if (notesMd.trim() || notesMdMode) {
                payload.notesMd = { notesMd: notesMd.trim() || "", mode: notesMdMode || "CLOSED" };
            }
            if (isAddMode) {
                const res = await Request.post("/dashboard/sessions", payload);
                const created = res?.data ?? res;
                if (created?._id) dispatch(PeopleActions.setPeople({ ...created, id: created._id }));
                onSuccess?.();
                handleClose();
            } else if (data?.id) {
                await Request.put(`/dashboard/sessions/${data.id}`, payload);
                dispatch(PeopleActions.setPeople({ ...data, ...payload }));
                onSuccess?.();
                handleClose();
            }
        } catch (e) {
            console.error("Session save failed:", e);
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal open={open} onClose={handleClose} aria-labelledby="modal-session-title" aria-describedby="modal-session-description">
            <StyleModalBox
                sx={{
                    width: "92%",
                    maxWidth: 1100,
                    maxHeight: "90vh",
                    overflow: "auto",
                }}
            >
                <StyleTitleInfo>
                    {isDeleteMode ? "Xóa bài học" : isAddMode ? "Thêm bài học" : "Cập nhật bài học"}
                </StyleTitleInfo>

                {isDeleteMode ? (
                    <>
                        <Box sx={{ my: 2, color: "text.secondary" }}>
                            Bạn chắc chắn muốn xóa bài học <b>{data?.title}</b>?
                        </Box>
                        <StyleBoxBtn>
                            <StyleBtnEdit variant="outlined" onClick={handleClose} disabled={saving}>
                                Đóng
                            </StyleBtnEdit>
                            <StyleBtnSave variant="outlined" color="error" onClick={handleDelete} disabled={saving}>
                                {saving ? "Đang xóa..." : "Xóa"}
                            </StyleBtnSave>
                        </StyleBoxBtn>
                    </>
                ) : null}

                {!isDeleteMode ? (
                    <>
                {!isAddMode && (
                    <StyleColumnGap10>
                        <StyleGroupInp>
                            <StyleBoxInp>
                                <StyleInp readOnly value={data?.id ?? ""} />
                                <StyleDesInp>Ref ID</StyleDesInp>
                            </StyleBoxInp>
                        </StyleGroupInp>
                    </StyleColumnGap10>
                )}

                <StyleColumnGap10>
                    <StyleGroupInp>
                        <StyleBoxInp>
                            <StyleInp
                                placeholder="Tiêu đề bài học"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                            />
                            <StyleDesInp>Tiêu đề</StyleDesInp>
                        </StyleBoxInp>
                    </StyleGroupInp>
                </StyleColumnGap10>

                <StyleColumnGap10>
                    <StyleGroupInp>
                        <StyleBoxInp>
                            <StyleInp
                                type="number"
                                placeholder="0"
                                value={sessionNumber}
                                onChange={(e) => setSessionNumber(e.target.value)}
                            />
                            <StyleDesInp>Số thứ tự</StyleDesInp>
                        </StyleBoxInp>
                    </StyleGroupInp>
                </StyleColumnGap10>

                <StyleColumnGap10>
                    <StyleGroupInp>
                        <StyleBoxInp>
                            <StyleInp
                                placeholder="Mô tả"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                            />
                            <StyleDesInp>Mô tả</StyleDesInp>
                        </StyleBoxInp>
                    </StyleGroupInp>
                </StyleColumnGap10>

                <StyleColumnGap10>
                    <FormControl fullWidth size="small" sx={{ minWidth: 200 }}>
                        <InputLabel>Chọn khóa học</InputLabel>
                        <Select
                            value={courseId}
                            label="Chọn khóa học"
                            onChange={(e) => setCourseId(e.target.value)}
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
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <Box
                            role="button"
                            tabIndex={0}
                            aria-label="Đổi trạng thái chế độ (OPEN/CLOSED)"
                            onClick={() => setMode((prev) => (prev === "OPEN" ? "CLOSED" : "OPEN"))}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    setMode((prev) => (prev === "OPEN" ? "CLOSED" : "OPEN"));
                                }
                            }}
                            sx={{
                                width: 8,
                                height: 8,
                                borderRadius: "50%",
                                bgcolor: mode === "OPEN" ? "success.main" : "error.main",
                                flexShrink: 0,
                                cursor: "pointer",
                                boxShadow: "0 0 0 2px rgba(0,0,0,0.04)",
                            }}
                        />
                        <Typography variant="caption" sx={{ ml: 0.5, color: "text.secondary" }}>
                            Chế độ: {mode}
                        </Typography>
                    </Box>
                </StyleColumnGap10>

                <StyleColumnGap10>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <Box
                            role="button"
                            tabIndex={0}
                            aria-label="Đổi trạng thái nội dung bài học (OPEN/CLOSED)"
                            onClick={() => setNotesMdMode((prev) => (prev === "OPEN" ? "CLOSED" : "OPEN"))}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    setNotesMdMode((prev) => (prev === "OPEN" ? "CLOSED" : "OPEN"));
                                }
                            }}
                            sx={{
                                width: 8,
                                height: 8,
                                borderRadius: "50%",
                                bgcolor: notesMdMode === "OPEN" ? "success.main" : "error.main",
                                flexShrink: 0,
                                cursor: "pointer",
                                boxShadow: "0 0 0 2px rgba(0,0,0,0.04)",
                            }}
                        />
                        <Typography variant="caption" sx={{ ml: 0.5, color: "text.secondary" }}>
                            Nội dung bài học (notesMd): {notesMdMode}
                        </Typography>
                    </Box>
                    <Box sx={{ display: "flex", gap: 2, width: "100%", flexDirection: { xs: "column", md: "row" } }}>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 0.5 }}>
                                Nhập nội dung (Markdown)
                            </Typography>
                            <Box
                                ref={leftScrollRef}
                                onScroll={handleLeftScroll}
                                sx={{
                                    height: NOTES_MD_PANEL_HEIGHT,
                                    overflowY: "auto",
                                    border: "1px solid",
                                    borderColor: "divider",
                                    borderRadius: 1,
                                }}
                            >
                                <TextField
                                    multiline
                                    minRows={10}
                                    placeholder="Paste hoặc gõ nội dung markdown..."
                                    value={notesMd}
                                    onChange={(e) => setNotesMd(e.target.value)}
                                    size="small"
                                    fullWidth
                                    sx={{
                                        "& .MuiInputBase-root": { alignItems: "flex-start" },
                                        "& textarea": {
                                            fontFamily: "monospace",
                                            fontSize: 13,
                                            minHeight: NOTES_MD_PANEL_HEIGHT,
                                            boxSizing: "border-box",
                                        },
                                    }}
                                />
                            </Box>
                        </Box>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1 }}>
                                Preview
                            </Typography>
                            <Box
                                ref={rightScrollRef}
                                onScroll={handleRightScroll}
                                sx={{
                                    height: NOTES_MD_PANEL_HEIGHT,
                                    overflowY: "auto",
                                    border: "1px solid",
                                    borderColor: "divider",
                                    borderRadius: 1,
                                }}
                            >
                                <Box className="session-markdown-viewer" sx={{ fontSize: 14 }}>
                                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                        {notesMd.trim() || "*Nội dung preview sẽ hiển thị tại đây.*"}
                                    </ReactMarkdown>
                                </Box>
                            </Box>
                        </Box>
                    </Box>
                </StyleColumnGap10>

                <StyleBoxBtn>
                    <StyleBtnEdit variant="outlined" onClick={handleClose}>
                        Đóng
                    </StyleBtnEdit>
                    <StyleBtnSave variant="outlined" onClick={handleSave} disabled={saving}>
                        {saving ? "Đang lưu..." : "Lưu"}
                    </StyleBtnSave>
                </StyleBoxBtn>
                    </>
                ) : null}
            </StyleModalBox>
        </Modal>
    );
}
