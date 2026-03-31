"use client";

import {
    StyleBoxBtn,
    StyleBoxContact,
    StyleBoxContent,
    StyleMainContent,
    StyleTitleContent,
    StyleTitleDetailStu,
    StyleBtnEdit,
    StyleBtnDelete,
} from "../People/style-mui";
import { Box, Typography } from "@mui/material";
import { DetailPanel } from "../_components/DetailPanel";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import { useDispatch, useSelector } from "react-redux";
import { ModalActions } from "@/redux/modal";

function formatValue(val: unknown): string {
    if (val === null || val === undefined) return "—";
    if (typeof val === "object") {
        const o = val as Record<string, unknown>;
        return (o.fullName ?? o.name ?? "—") as string;
    }
    const s = String(val);
    return s === "[object Object]" ? "—" : s;
}

export default function CourseExtra() {
    const dispatch = useDispatch();
    const data = useSelector((state: any) => state.people.data);

    if (!data) {
        return (
            <Box sx={{ p: 2 }}>
                <Typography sx={{ fontWeight: 600, mb: 1 }}>Chi tiết khóa học</Typography>
                <Typography color="text.secondary">Chọn một khóa học để xem chi tiết.</Typography>
            </Box>
        );
    }

    const fields: { label: string; value: unknown }[] = [
        { label: "ID", value: data.id },
        { label: "Tên khóa học", value: data.name },
        { label: "Mô tả", value: data.description || "—" },
        { label: "Danh mục", value: data.category ?? (data as any).categoryName ?? "—" },
        { label: "Trạng thái", value: data.status },
        { label: "Thời lượng (phút)", value: data.duration },
        { label: "Giảng viên", value: data.instructorName ?? (data as any).instructor?.fullName ?? "—" },
        { label: "Số buổi", value: data.sessionCount },
        { label: "Số học viên", value: data.studentCount },
        { label: "Ngày tạo", value: data.createdAt },
        { label: "Cập nhật", value: data.updatedAt },
    ];

    return (
        <DetailPanel
            title={<StyleTitleDetailStu>Chi tiết khóa học</StyleTitleDetailStu>}
            actions={
                <StyleBoxBtn>
                    <StyleBtnEdit
                        variant="outlined"
                        onClick={() => dispatch(ModalActions.setModal({ courseMode: "edit" }))}
                        disabled={!data}
                        startIcon={<EditOutlinedIcon fontSize="small" />}
                    >
                        EDIT
                    </StyleBtnEdit>
                    <StyleBtnDelete
                        variant="outlined"
                        onClick={() => dispatch(ModalActions.setModal({ courseMode: "delete" }))}
                        disabled={!data}
                        startIcon={<DeleteOutlineIcon fontSize="small" />}
                    >
                        DELETE
                    </StyleBtnDelete>
                </StyleBoxBtn>
            }
        >
            <StyleBoxContact>
                {fields.map((f) => (
                    <StyleBoxContent key={f.label}>
                        <StyleTitleContent>{f.label}</StyleTitleContent>
                        <StyleMainContent color="rgb(35,50,85,0.9)">{formatValue(f.value)}</StyleMainContent>
                    </StyleBoxContent>
                ))}
            </StyleBoxContact>
        </DetailPanel>
    );
}
