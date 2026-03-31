"use client";

import { Box } from "@mui/material";
import { ReactNode } from "react";

/**
 * Bọc bảng (DataGrid): chỉ định dạng scroll + sticky header.
 * Pagination dùng luôn của DataGrid (Rows per page, 1–10 of N, < >).
 */
export function ManagementTableCard(props: { children: ReactNode }) {
    const { children } = props;

    return (
        <Box
            sx={{
                maxHeight: "65vh",
                overflowY: "auto",
                overflowX: "hidden",
                minHeight: 0,
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 1,
                WebkitOverflowScrolling: "touch",
                contain: "paint",
                "& .MuiDataGrid-columnHeaders": {
                    position: "sticky",
                    top: 0,
                    zIndex: 10,
                    backgroundColor: "background.paper",
                    borderBottom: "1px solid",
                    borderColor: "divider",
                    transform: "translateZ(0)",
                    backfaceVisibility: "hidden",
                },
                "& .MuiDataGrid-columnHeadersInner": {
                    backgroundColor: "background.paper",
                },
            }}
        >
            {children}
        </Box>
    );
}

