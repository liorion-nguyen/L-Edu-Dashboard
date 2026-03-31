"use client";

import { Box, Button, Typography } from "@mui/material";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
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

function formatDate(s: string) {
    if (!s) return "—";
    try {
        return new Date(s).toLocaleString("vi-VN");
    } catch {
        return "—";
    }
}

export default function MessageExtra() {
    const dispatch = useDispatch();
    const data = useSelector((state: any) => state.people.data);

    if (!data) {
        return (
            <Box sx={{ p: 2 }}>
                <Typography sx={{ fontWeight: 600, mb: 1 }}>Chi tiết cuộc trò chuyện</Typography>
                <Typography color="text.secondary">Chọn một cuộc trò chuyện để xem chi tiết.</Typography>
            </Box>
        );
    }

    const lastMsg = data.lastMessage;

    return (
        <DetailPanel
            title={<StyleTitleDetailStu>Chi tiết cuộc trò chuyện</StyleTitleDetailStu>}
            actions={
                <StyleBoxBtn>
                    <StyleBtnEdit
                        size="small"
                        variant="outlined"
                        onClick={() => dispatch(ModalActions.setModal({ messageMode: "view" }))}
                        disabled={!data}
                        startIcon={<VisibilityOutlinedIcon fontSize="small" />}
                    >
                        CHI TIẾT
                    </StyleBtnEdit>
                    <StyleBtnDelete
                        size="small"
                        variant="outlined"
                        onClick={() => dispatch(ModalActions.setModal({ messageMode: "delete" }))}
                        disabled={!data}
                        startIcon={<DeleteOutlineIcon fontSize="small" />}
                    >
                        XÓA
                    </StyleBtnDelete>
                </StyleBoxBtn>
            }
        >
            <StyleBoxContact>
                <StyleBoxContent>
                    <StyleTitleContent>Tiêu đề</StyleTitleContent>
                    <StyleMainContent color="rgb(35,50,85,0.9)">{data.title || "—"}</StyleMainContent>
                </StyleBoxContent>
                <StyleBoxContent>
                    <StyleTitleContent>ID cuộc trò chuyện</StyleTitleContent>
                    <StyleMainContent color="rgb(35,50,85,0.9)" sx={{ fontSize: 12, wordBreak: "break-all" }}>
                        {data._id || data.id || "—"}
                    </StyleMainContent>
                </StyleBoxContent>
                <StyleBoxContent>
                    <StyleTitleContent>User ID</StyleTitleContent>
                    <StyleMainContent color="rgb(35,50,85,0.9)" sx={{ fontSize: 12 }}>
                        {data.userId || "—"}
                    </StyleMainContent>
                </StyleBoxContent>
                <StyleBoxContent>
                    <StyleTitleContent>Số tin nhắn</StyleTitleContent>
                    <StyleMainContent color="rgb(35,50,85,0.9)">{data.messageCount ?? 0}</StyleMainContent>
                </StyleBoxContent>
                <StyleBoxContent>
                    <StyleTitleContent>Trạng thái</StyleTitleContent>
                    <StyleMainContent color={data.status === "active" || data.isActive ? "green" : "orange"}>
                        {data.status === "active" || data.isActive ? "Hoạt động" : "Không hoạt động"}
                    </StyleMainContent>
                </StyleBoxContent>
                <StyleBoxContent>
                    <StyleTitleContent>Ngày tạo</StyleTitleContent>
                    <StyleMainContent color="rgb(35,50,85,0.9)">{formatDate(data.createdAt)}</StyleMainContent>
                </StyleBoxContent>
                <StyleBoxContent>
                    <StyleTitleContent>Cập nhật cuối</StyleTitleContent>
                    <StyleMainContent color="rgb(35,50,85,0.9)">{formatDate(data.lastMessageAt)}</StyleMainContent>
                </StyleBoxContent>
                {lastMsg && (
                    <StyleBoxContent>
                        <StyleTitleContent>Tin nhắn cuối</StyleTitleContent>
                        <StyleMainContent color="rgb(35,50,85,0.9)" sx={{ fontSize: 12 }}>
                            [{lastMsg.role === "user" ? "Người dùng" : "AI"}] {String(lastMsg.content || "").slice(0, 100)}
                            {(lastMsg.content?.length ?? 0) > 100 ? "..." : ""}
                        </StyleMainContent>
                    </StyleBoxContent>
                )}
            </StyleBoxContact>
        </DetailPanel>
    );
}
