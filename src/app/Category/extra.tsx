"use client";

import {
    StyleBoxBtn,
    StyleBoxContact,
    StyleBoxContent,
    StyleMainContent,
    StyleTitleContent,
    StyleTitleDetailStu,
    StyleBtnDelete,
    StyleBtnEdit,
} from "../People/style-mui";
import { Box, Typography } from "@mui/material";
import { DetailPanel } from "../_components/DetailPanel";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import { useDispatch, useSelector } from "react-redux";
import { ModalActions } from "@/redux/modal";

export default function CategoryExtra() {
    const dispatch = useDispatch();
    const data = useSelector((state: any) => state.people.data);

    if (!data) {
        return (
            <Box sx={{ p: 2 }}>
                <Typography sx={{ fontWeight: 600, mb: 1 }}>Chi tiết danh mục</Typography>
                <Typography color="text.secondary">Chọn một danh mục để xem chi tiết.</Typography>
            </Box>
        );
    }

    const fields: { label: string; value: unknown }[] = [
        { label: 'ID', value: data.id },
        { label: 'Tên', value: data.name },
        { label: 'Mô tả', value: data.description || "—" },
        { label: 'Số khóa học', value: data.courseCount ?? "—" },
        { label: 'Trạng thái', value: (String(data.isActive) === "true" || data.isActive) ? "ACTIVE" : "INACTIVE" },
        { label: 'Thứ tự', value: data.order ?? "—" },
        { label: 'Cập nhật', value: data.updatedAt || "—" },
    ];

    return (
        <DetailPanel
            title={<StyleTitleDetailStu>Category Detail</StyleTitleDetailStu>}
            actions={
                <StyleBoxBtn>
                    <StyleBtnEdit
                        variant="outlined"
                        onClick={() => dispatch(ModalActions.setModal({ categoryMode: "edit" }))}
                        disabled={!data}
                        startIcon={<EditOutlinedIcon fontSize="small" />}
                    >
                        EDIT
                    </StyleBtnEdit>
                    <StyleBtnDelete
                        variant="outlined"
                        onClick={() => dispatch(ModalActions.setModal({ categoryMode: "delete" }))}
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
                        <StyleMainContent color="rgb(35,50,85,0.9)">{String(f.value)}</StyleMainContent>
                    </StyleBoxContent>
                ))}
            </StyleBoxContact>
        </DetailPanel>
    );
}

