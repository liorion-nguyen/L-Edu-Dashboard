"use client";

import { Box } from "@mui/material";
import { ReactNode } from "react";
import { StyleColumnGap30, StyleDetailStudent } from "../People/style-mui";

export type DetailPanelProps = {
    /** Tiêu đề panel (thường dùng StyleTitleDetailStu) */
    title: ReactNode;
    /** Nội dung form / chi tiết (phần cuộn được) */
    children: ReactNode;
    /** Cụm button (Edit, Delete, ...) – luôn dính dưới */
    actions: ReactNode;
};

export function DetailPanel({ title, children, actions }: DetailPanelProps) {
    return (
        <StyleDetailStudent sx={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
            <Box
                sx={{
                    flex: "1 1 auto",
                    minHeight: 0,
                    maxHeight: "calc(100vh - 200px)",
                    overflowY: "auto",
                    "&::-webkit-scrollbar": { width: 6 },
                    "&::-webkit-scrollbar-thumb": { backgroundColor: "action.hover", borderRadius: 3 },
                    "&::-webkit-scrollbar-track": { backgroundColor: "transparent" },
                }}
            >
                <StyleColumnGap30>
                    {title}
                    {children}
                </StyleColumnGap30>
            </Box>
            <Box
                sx={(theme) => ({
                    flexShrink: 0,
                    position: "sticky",
                    bottom: 0,
                    left: 0,
                    right: 0,
                    zIndex: 1,
                    background: theme.palette.background.paper || "#FAFAFA",
                    pt: 1,
                    pb: 1,
                    borderTop: "1px solid",
                    borderColor: "divider",
                })}
            >
                {actions}
            </Box>
        </StyleDetailStudent>
    );
}
