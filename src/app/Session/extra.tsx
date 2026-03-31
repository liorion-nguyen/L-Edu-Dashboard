"use client";
import {
    StyleTitleContent,
    StyleBoxContent,
    StyleMainContent,
    StyleTitleDetailStu,
    StyleBoxContact,
    StyleBoxBtn,
    StyleBtnEdit,
} from "../People/style-mui";
import { DetailPanel } from "../_components/DetailPanel";
import { useDispatch, useSelector } from "react-redux";
import { Box, Typography } from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import { useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ModalActions } from "@/redux/modal";
import "./markdown-viewer.css";
import { Request } from "@/api/request";

function formatValue(val: unknown): string {
    if (val === null || val === undefined) return '-';
    if (typeof val === 'object' && 'toString' in val) return String(val);
    return String(val);
}

function ModeDot({ mode, onClick }: { mode?: string; onClick?: () => void }) {
    const isOpen = mode === "OPEN";
    return (
        <Box
            role={onClick ? "button" : undefined}
            tabIndex={onClick ? 0 : undefined}
            aria-label={onClick ? "Mở chỉnh sửa để đổi trạng thái" : undefined}
            onClick={onClick}
            onKeyDown={(e) => {
                if (!onClick) return;
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onClick();
                }
            }}
            sx={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                bgcolor: isOpen ? "success.main" : "error.main",
                flexShrink: 0,
                cursor: onClick ? "pointer" : "default",
                boxShadow: onClick ? "0 0 0 2px rgba(0,0,0,0.04)" : undefined,
            }}
        />
    );
}

export default function SessionExtra() {
    const dispatch = useDispatch();
    const data = useSelector((state: any) => state.people.data);
    const [courses, setCourses] = useState<Array<{ _id: string; title?: string; name?: string }>>([]);

    useEffect(() => {
        const loadCourses = async () => {
            try {
                const res = await Request.get("/dashboard/sessions/courses");
                const list = (res?.courses ?? []) as Array<{ _id: string; title?: string; name?: string }>;
                setCourses(Array.isArray(list) ? list : []);
            } catch {
                setCourses([]);
            }
        };
        loadCourses();
    }, []);

    const courseTitleById = useMemo(() => {
        const m = new Map<string, string>();
        for (const c of courses) {
            if (!c?._id) continue;
            m.set(c._id, c.title || c.name || c._id);
        }
        return m;
    }, [courses]);

    const handleEdit = () => {
        dispatch(ModalActions.setModal(true));
    };

    if (!data) {
        return (
            <Box sx={{ p: 2 }}>
                <Typography color="text.secondary">Chọn một bài học để xem chi tiết.</Typography>
            </Box>
        );
    }

    const courseLabel = data.courseId ? (courseTitleById.get(String(data.courseId)) ?? String(data.courseId)) : '-';

    const fields: { label: string; value: unknown }[] = [
        { label: 'ID', value: data.id },
        { label: 'Tiêu đề', value: data.title },
        { label: 'Mô tả', value: data.description },
        {
            label: 'Khóa học',
            value: courseLabel,
        },
        { label: 'Loại', value: data.type },
        { label: 'Trạng thái', value: data.status },
        { label: 'Chế độ', value: data.mode },
        { label: 'Lượt xem', value: data.views },
        { label: 'Thời lượng (phút)', value: data.duration },
        { label: 'Số thứ tự', value: data.sessionNumber },
        { label: 'Số học viên', value: data.studentCount },
        { label: 'Ngày tạo', value: data.createdAt },
        { label: 'Cập nhật', value: data.updatedAt },
    ];

    const notesMdContent =
        data.notesMd == null
            ? ''
            : typeof data.notesMd === 'string'
                ? data.notesMd
                : (data.notesMd as { notesMd?: string })?.notesMd ?? '';

    return (
        <DetailPanel
            title={<StyleTitleDetailStu>Session Detail</StyleTitleDetailStu>}
            actions={
                <StyleBoxBtn>
                    <StyleBtnEdit
                        onClick={handleEdit}
                        variant="outlined"
                        disabled={!data}
                        startIcon={<EditOutlinedIcon fontSize="small" />}
                    >
                        EDIT
                    </StyleBtnEdit>
                    <StyleBtnEdit
                        onClick={() => dispatch(ModalActions.setModal({ sessionMode: "delete" }))}
                        variant="outlined"
                        color="error"
                        disabled={!data}
                        startIcon={<DeleteOutlineIcon fontSize="small" />}
                    >
                        DELETE
                    </StyleBtnEdit>
                </StyleBoxBtn>
            }
        >
            <StyleBoxContact>
                {fields.map((f) => (
                    <StyleBoxContent key={f.label}>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                            {f.label === "Chế độ" && <ModeDot mode={String(f.value)} onClick={handleEdit} />}
                            <StyleTitleContent>{f.label}</StyleTitleContent>
                        </Box>
                        <StyleMainContent color="rgb(35,50,85,0.9)">
                            {formatValue(f.value)}
                        </StyleMainContent>
                    </StyleBoxContent>
                ))}
                <StyleBoxContent>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <ModeDot mode={(data.notesMd as { mode?: string })?.mode} onClick={handleEdit} />
                        <StyleTitleContent>Nội dung bài học (notesMd)</StyleTitleContent>
                    </Box>
                    <Box
                        className="session-markdown-viewer"
                        sx={{
                            maxHeight: 400,
                            overflowY: "auto",
                            display: "block",
                        }}
                    >
                        {notesMdContent ? (
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>{notesMdContent}</ReactMarkdown>
                        ) : (
                            <Typography component="span" color="text.secondary">
                                —
                            </Typography>
                        )}
                    </Box>
                </StyleBoxContent>
            </StyleBoxContact>
        </DetailPanel>
    );
}
