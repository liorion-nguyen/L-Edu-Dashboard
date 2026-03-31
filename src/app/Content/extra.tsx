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

export default function ContentExtra() {
    const dispatch = useDispatch();
    const data = useSelector((state: any) => state.people.data);

    if (!data) {
        return (
            <Box sx={{ p: 2 }}>
                <Typography sx={{ fontWeight: 600, mb: 1 }}>Chi tiết content</Typography>
                <Typography color="text.secondary">Chọn một content để xem chi tiết.</Typography>
            </Box>
        );
    }

    const descriptions: string[] = data.descriptions || [];
    const sections: any[] = data.sections || [];

    return (
        <DetailPanel
            title={<StyleTitleDetailStu>Chi tiết content</StyleTitleDetailStu>}
            actions={
                <StyleBoxBtn>
                    <StyleBtnEdit
                        variant="outlined"
                        onClick={() => dispatch(ModalActions.setModal({ contentMode: "edit" }))}
                        disabled={!data}
                        startIcon={<EditOutlinedIcon fontSize="small" />}
                    >
                        EDIT
                    </StyleBtnEdit>
                    <StyleBtnDelete
                        variant="outlined"
                        onClick={() => dispatch(ModalActions.setModal({ contentMode: "delete" }))}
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
                    <StyleTitleContent>Page</StyleTitleContent>
                    <StyleMainContent color="rgb(35,50,85,0.9)">{data.page}</StyleMainContent>
                </StyleBoxContent>

                <StyleBoxContent>
                    <StyleTitleContent>Section</StyleTitleContent>
                    <StyleMainContent color="rgb(35,50,85,0.9)">{data.section}</StyleMainContent>
                </StyleBoxContent>

                <StyleBoxContent>
                    <StyleTitleContent>Tiêu đề</StyleTitleContent>
                    <StyleMainContent color="rgb(35,50,85,0.9)">{data.title}</StyleMainContent>
                </StyleBoxContent>

                <StyleBoxContent>
                    <StyleTitleContent>Mô tả ngắn</StyleTitleContent>
                    <StyleMainContent color="rgb(35,50,85,0.9)">{data.subtitle || "—"}</StyleMainContent>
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

                {descriptions.length > 0 && (
                    <StyleBoxContent>
                        <StyleTitleContent>Descriptions</StyleTitleContent>
                        <StyleMainContent color="rgb(35,50,85,0.9)">
                            {descriptions.join(" | ")}
                        </StyleMainContent>
                    </StyleBoxContent>
                )}

                <StyleBoxContent>
                    <StyleTitleContent>Số section con</StyleTitleContent>
                    <StyleMainContent color="rgb(35,50,85,0.9)">
                        {Array.isArray(sections) ? sections.length : 0}
                    </StyleMainContent>
                </StyleBoxContent>
            </StyleBoxContact>
        </DetailPanel>
    );
}

