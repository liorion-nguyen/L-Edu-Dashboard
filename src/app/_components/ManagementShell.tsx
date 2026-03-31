"use client";

import { Box, Typography } from "@mui/material";
import { ReactNode } from "react";
import { StyleContent } from "../style-mui";

export function ManagementShell(props: {
    title?: ReactNode;
    actions?: ReactNode;
    filter?: ReactNode;
    children: ReactNode;
}) {
    const { title, actions, filter, children } = props;

    return (
        <StyleContent sx={{ padding: 1.25 }}>
            {(title != null && title !== "") || actions ? (
                <Box
                    sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "nowrap",
                        gap: 1,
                        mb: 1,
                        minHeight: 40,
                    }}
                >
                    {title != null && title !== "" ? (
                        typeof title === "string" ? (
                            <Typography
                                variant="h6"
                                sx={{
                                    fontWeight: 700,
                                    fontSize: 18,
                                    lineHeight: 1.2,
                                    color: "text.primary",
                                }}
                            >
                                {title}
                            </Typography>
                        ) : (
                            title
                        )
                    ) : null}
                    {actions ? (
                        <Box
                            sx={{
                                display: "flex",
                                gap: 1,
                                flexWrap: "nowrap",
                                alignItems: "center",
                                justifyContent: "flex-end",
                                whiteSpace: "nowrap",
                            }}
                        >
                            {actions}
                        </Box>
                    ) : null}
                </Box>
            ) : null}

            {filter ? <Box sx={{ mb: 1.25 }}>{filter}</Box> : null}

            {children}
        </StyleContent>
    );
}

