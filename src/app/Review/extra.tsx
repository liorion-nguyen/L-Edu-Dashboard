"use client";

import { Box, Typography, Rating, Chip } from "@mui/material";
import { useDispatch, useSelector } from "react-redux";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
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

export default function ReviewExtra() {
    const dispatch = useDispatch();
    const data = useSelector((state: any) => state.people.data);

    if (!data) {
        return (
            <Box sx={{ p: 2 }}>
                <Typography sx={{ fontWeight: 600, mb: 1 }}>Chi tiết review</Typography>
                <Typography color="text.secondary">Chọn một review để xem chi tiết.</Typography>
            </Box>
        );
    }

    const statusLabel =
        data.status === "APPROVED" ? "Đã duyệt" : data.status === "REJECTED" ? "Từ chối" : "Chờ duyệt";
    const statusColor =
        data.status === "APPROVED" ? "success.main" : data.status === "REJECTED" ? "error.main" : "warning.main";

    return (
        <DetailPanel
            title={<StyleTitleDetailStu>Chi tiết review</StyleTitleDetailStu>}
            actions={
                <StyleBoxBtn>
                    <StyleBtnEdit
                        variant="outlined"
                        onClick={() => dispatch(ModalActions.setModal({ reviewMode: "edit" }))}
                        disabled={!data}
                        startIcon={<EditOutlinedIcon fontSize="small" />}
                    >
                        EDIT
                    </StyleBtnEdit>
                    <StyleBtnDelete
                        variant="outlined"
                        onClick={() => dispatch(ModalActions.setModal({ reviewMode: "delete" }))}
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
                    <StyleTitleContent>Học viên</StyleTitleContent>
                    <StyleMainContent color="rgb(35,50,85,0.9)">{data.userName}</StyleMainContent>
                    <Typography variant="caption" color="text.secondary">
                        ID: {data.userId || "—"}
                    </Typography>
                </StyleBoxContent>

                <StyleBoxContent>
                    <StyleTitleContent>Khoá học</StyleTitleContent>
                    <StyleMainContent color="rgb(35,50,85,0.9)">{data.courseName}</StyleMainContent>
                </StyleBoxContent>

                <StyleBoxContent>
                    <StyleTitleContent>Đánh giá</StyleTitleContent>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <Rating value={data.rating} precision={0.5} readOnly size="small" />
                        <Typography variant="body2" color="text.secondary">
                            ({data.rating})
                        </Typography>
                    </Box>
                </StyleBoxContent>

                <StyleBoxContent>
                    <StyleTitleContent>Trạng thái</StyleTitleContent>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <Chip
                            label={statusLabel}
                            size="small"
                            sx={{ fontSize: 12, bgcolor: statusColor, color: "#fff" }}
                        />
                    </Box>
                </StyleBoxContent>

                <StyleBoxContent>
                    <StyleTitleContent>Nhận xét</StyleTitleContent>
                    <StyleMainContent color="rgb(35,50,85,0.9)">{data.comment || "—"}</StyleMainContent>
                </StyleBoxContent>

                <StyleBoxContent>
                    <StyleTitleContent>Ngày tạo</StyleTitleContent>
                    <StyleMainContent color="rgb(35,50,85,0.9)">
                        {data.createdAt ? new Date(data.createdAt).toLocaleString("vi-VN") : "—"}
                    </StyleMainContent>
                </StyleBoxContent>
            </StyleBoxContact>
        </DetailPanel>
    );
}

