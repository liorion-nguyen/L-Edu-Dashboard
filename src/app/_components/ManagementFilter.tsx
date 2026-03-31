"use client";

import ExpandLess from "@mui/icons-material/ExpandLess";
import ExpandMore from "@mui/icons-material/ExpandMore";
import { Box, Button, Collapse, Grid, Typography } from "@mui/material";
import { ReactNode } from "react";
import { StyleFilter } from "../People/style-mui";

export function ManagementFilter(props: {
    expanded: boolean;
    onToggle: () => void;
    title?: string;
    fields: ReactNode;
    actions?: ReactNode;
}) {
    const { expanded, onToggle, title = "Thu gọn bộ lọc", fields, actions } = props;

    return (
        <>
            <Box
                sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 1.5,
                }}
            >
                <Button
                    size="small"
                    onClick={onToggle}
                    endIcon={expanded ? <ExpandLess /> : <ExpandMore />}
                    sx={{
                        textTransform: "none",
                        borderRadius: 999,
                        px: 1.75,
                        py: 0.25,
                        fontSize: 13,
                        border: "1px solid",
                        borderColor: "divider",
                        bgcolor: expanded ? "action.selected" : "background.paper",
                        color: "text.secondary",
                        "&:hover": {
                            bgcolor: "action.hover",
                        },
                    }}
                >
                    {expanded ? "Thu gọn bộ lọc" : "Mở rộng bộ lọc"}
                </Button>
            </Box>
            <Collapse in={expanded}>
                <StyleFilter
                    container
                    spacing={2}
                    sx={{
                        mt: 0.5,
                        borderRadius: 2,
                        border: "1px solid",
                        borderColor: "divider",
                        bgcolor: "background.paper",
                    }}
                >
                    {fields}
                    {actions ? (
                        <Grid item xs={12}>
                            <Typography component="div">{actions}</Typography>
                        </Grid>
                    ) : null}
                </StyleFilter>
            </Collapse>
        </>
    );
}

