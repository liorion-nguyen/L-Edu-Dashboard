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

export default function FooterExtra() {
    const dispatch = useDispatch();
    const data = useSelector((state: any) => state.people.data);

    if (!data) {
        return (
            <Box sx={{ p: 2 }}>
                <Typography sx={{ fontWeight: 600, mb: 1 }}>Chi tiết footer</Typography>
                <Typography color="text.secondary">Chọn một footer section để xem chi tiết.</Typography>
            </Box>
        );
    }

    const links = (data.links ?? []) as any[];

    return (
        <DetailPanel
            title={<StyleTitleDetailStu>Chi tiết footer</StyleTitleDetailStu>}
            actions={
                <StyleBoxBtn>
                    <StyleBtnEdit
                        variant="outlined"
                        onClick={() => dispatch(ModalActions.setModal({ footerMode: "edit" }))}
                        disabled={!data}
                        startIcon={<EditOutlinedIcon fontSize="small" />}
                    >
                        EDIT
                    </StyleBtnEdit>
                    <StyleBtnDelete
                        variant="outlined"
                        onClick={() => dispatch(ModalActions.setModal({ footerMode: "delete" }))}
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
                    <StyleTitleContent>Section</StyleTitleContent>
                    <StyleMainContent color="rgb(35,50,85,0.9)">{data.section}</StyleMainContent>
                </StyleBoxContent>

                <StyleBoxContent>
                    <StyleTitleContent>Tiêu đề</StyleTitleContent>
                    <StyleMainContent color="rgb(35,50,85,0.9)">{data.title}</StyleMainContent>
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

                <StyleBoxContent>
                    <StyleTitleContent>Số lượng links</StyleTitleContent>
                    <StyleMainContent color="rgb(35,50,85,0.9)">
                        {Array.isArray(links) ? links.length : 0}
                    </StyleMainContent>
                </StyleBoxContent>

                {Array.isArray(links) && links.length > 0 && (
                    <StyleBoxContent>
                        <StyleTitleContent>Một số links</StyleTitleContent>
                        <StyleMainContent color="rgb(35,50,85,0.9)">
                            {links
                                .slice(0, 3)
                                .map((l: any) => l.label)
                                .join(" | ")}
                            {links.length > 3 ? ` +${links.length - 3} link khác` : ""}
                        </StyleMainContent>
                    </StyleBoxContent>
                )}
            </StyleBoxContact>
        </DetailPanel>
    );
}

