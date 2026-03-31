"use client";

import { Box, Typography } from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import { useDispatch, useSelector } from "react-redux";
import { DetailPanel } from "../_components/DetailPanel";
import {
    StyleBoxBtn,
    StyleBoxContact,
    StyleBoxContent,
    StyleBtnDelete,
    StyleBtnEdit,
    StyleMainContent,
    StyleTitleContent,
    StyleTitleDetailStu,
} from "../People/style-mui";
import { ModalActions } from "@/redux/modal";

export default function ContactExtra() {
    const dispatch = useDispatch();
    const data = useSelector((state: any) => state.people.data);

    if (!data) {
        return (
            <Box sx={{ p: 2 }}>
                <Typography sx={{ fontWeight: 600, mb: 1 }}>Chi tiết liên hệ</Typography>
                <Typography color="text.secondary">Chọn một liên hệ để xem chi tiết.</Typography>
            </Box>
        );
    }

    return (
        <DetailPanel
            title={<StyleTitleDetailStu>Chi tiết liên hệ</StyleTitleDetailStu>}
            actions={
                <StyleBoxBtn>
                    <StyleBtnEdit
                        variant="outlined"
                        onClick={() => dispatch(ModalActions.setModal({ contactMode: "edit" }))}
                        disabled={!data}
                        startIcon={<EditOutlinedIcon fontSize="small" />}
                    >
                        EDIT
                    </StyleBtnEdit>
                    <StyleBtnDelete
                        variant="outlined"
                        onClick={() => dispatch(ModalActions.setModal({ contactMode: "delete" }))}
                        disabled={!data}
                        startIcon={<DeleteOutlineIcon fontSize="small" />}
                    >
                        DELETE
                    </StyleBtnDelete>
                </StyleBoxBtn>
            }
        >
            <StyleBoxContact>
                <StyleBoxContent>
                    <StyleTitleContent>Loại</StyleTitleContent>
                    <StyleMainContent color="rgb(35,50,85,0.9)">{data.type}</StyleMainContent>
                </StyleBoxContent>
                <StyleBoxContent>
                    <StyleTitleContent>Nhãn</StyleTitleContent>
                    <StyleMainContent color="rgb(35,50,85,0.9)">{data.label}</StyleMainContent>
                </StyleBoxContent>
                <StyleBoxContent>
                    <StyleTitleContent>Giá trị</StyleTitleContent>
                    <StyleMainContent color="rgb(35,50,85,0.9)">{data.value}</StyleMainContent>
                </StyleBoxContent>
                <StyleBoxContent>
                    <StyleTitleContent>Icon</StyleTitleContent>
                    <StyleMainContent color="rgb(35,50,85,0.9)">{data.icon || "—"}</StyleMainContent>
                </StyleBoxContent>
                <StyleBoxContent>
                    <StyleTitleContent>Trạng thái</StyleTitleContent>
                    <StyleMainContent color={data.isActive ? "green" : "red"}>
                        {data.isActive ? "Đang dùng" : "Tắt"}
                    </StyleMainContent>
                </StyleBoxContent>
                <StyleBoxContent>
                    <StyleTitleContent>Thứ tự</StyleTitleContent>
                    <StyleMainContent color="rgb(35,50,85,0.9)">{data.order ?? 0}</StyleMainContent>
                </StyleBoxContent>
            </StyleBoxContact>
        </DetailPanel>
    );
}

