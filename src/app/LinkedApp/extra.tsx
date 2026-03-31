"use client";

import { Box, Chip, Typography } from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import { useDispatch, useSelector } from "react-redux";
import { DetailPanel } from "../_components/DetailPanel";
import {
    StyleBoxContact,
    StyleBoxContent,
    StyleMainContent,
    StyleTitleContent,
    StyleTitleDetailStu,
    StyleBoxBtn,
    StyleBtnEdit,
    StyleBtnDelete,
} from "../People/style-mui";
import { ModalActions } from "@/redux/modal";

function formatValue(val: unknown): string {
    if (val === null || val === undefined) return "—";
    const s = String(val);
    return s === "[object Object]" ? "—" : s;
}

export default function LinkedAppExtra() {
    const dispatch = useDispatch();
    const data = useSelector((state: any) => state.people.data);

    if (!data) {
        return (
            <Box sx={{ p: 2 }}>
                <Typography sx={{ fontWeight: 600, mb: 1 }}>Chi tiết ứng dụng liên kết</Typography>
                <Typography color="text.secondary">Chọn một ứng dụng liên kết để xem chi tiết.</Typography>
            </Box>
        );
    }

    const meta = (data.metadata ?? {}) as any;
    const stats = meta.stats ?? {};

    return (
        <DetailPanel
            title={<StyleTitleDetailStu>Chi tiết ứng dụng liên kết</StyleTitleDetailStu>}
            actions={
                <StyleBoxBtn>
                    <StyleBtnEdit
                        variant="outlined"
                        onClick={() => dispatch(ModalActions.setModal({ linkedAppMode: "edit" }))}
                        disabled={!data}
                        startIcon={<EditOutlinedIcon fontSize="small" />}
                    >
                        EDIT
                    </StyleBtnEdit>
                    <StyleBtnDelete
                        variant="outlined"
                        onClick={() => dispatch(ModalActions.setModal({ linkedAppMode: "delete" }))}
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
                    <StyleTitleContent>Tên ứng dụng</StyleTitleContent>
                    <StyleMainContent color="rgb(35,50,85,0.9)">{formatValue(data.name)}</StyleMainContent>
                </StyleBoxContent>

                <StyleBoxContent>
                    <StyleTitleContent>URL</StyleTitleContent>
                    <StyleMainContent color="rgb(35,50,85,0.9)">{formatValue(data.url)}</StyleMainContent>
                </StyleBoxContent>

                <StyleBoxContent>
                    <StyleTitleContent>Danh mục</StyleTitleContent>
                    <StyleMainContent color="rgb(35,50,85,0.9)">{formatValue(data.category)}</StyleMainContent>
                </StyleBoxContent>

                <StyleBoxContent>
                    <StyleTitleContent>Trạng thái</StyleTitleContent>
                    <StyleMainContent color={data.isActive ? "green" : "red"}>
                        {data.isActive ? "Đang dùng" : "Tắt"}
                    </StyleMainContent>
                </StyleBoxContent>

                <StyleBoxContent>
                    <StyleTitleContent>Mô tả</StyleTitleContent>
                    <StyleMainContent color="rgb(35,50,85,0.9)">
                        {formatValue(data.description || "—")}
                    </StyleMainContent>
                </StyleBoxContent>

                <StyleBoxContent>
                    <StyleTitleContent>Story</StyleTitleContent>
                    <StyleMainContent color="rgb(35,50,85,0.9)">
                        {formatValue(meta.story || "—")}
                    </StyleMainContent>
                </StyleBoxContent>

                {(meta.features && meta.features.length > 0) && (
                    <StyleBoxContent>
                        <StyleTitleContent>Features</StyleTitleContent>
                        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
                            {meta.features.map((f: string, idx: number) => (
                                <Chip key={idx} label={f} size="small" sx={{ fontSize: 11 }} />
                            ))}
                        </Box>
                    </StyleBoxContent>
                )}

                {(meta.capabilities && meta.capabilities.length > 0) && (
                    <StyleBoxContent>
                        <StyleTitleContent>Capabilities</StyleTitleContent>
                        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
                            {meta.capabilities.map((c: string, idx: number) => (
                                <Chip key={idx} label={c} size="small" sx={{ fontSize: 11, bgcolor: "rgba(0,184,212,0.08)" }} />
                            ))}
                        </Box>
                    </StyleBoxContent>
                )}

                {(stats.users || stats.photos || stats.rating || stats.satisfaction) && (
                    <StyleBoxContent>
                        <StyleTitleContent>Stats</StyleTitleContent>
                        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75 }}>
                            {stats.users && (
                                <Chip label={`Users: ${stats.users}`} size="small" sx={{ fontSize: 11 }} />
                            )}
                            {stats.photos && (
                                <Chip label={`Photos: ${stats.photos}`} size="small" sx={{ fontSize: 11 }} />
                            )}
                            {stats.rating && (
                                <Chip label={`Rating: ${stats.rating}`} size="small" sx={{ fontSize: 11 }} />
                            )}
                            {stats.satisfaction && (
                                <Chip label={`Satisfaction: ${stats.satisfaction}`} size="small" sx={{ fontSize: 11 }} />
                            )}
                        </Box>
                    </StyleBoxContent>
                )}
            </StyleBoxContact>
        </DetailPanel>
    );
}

