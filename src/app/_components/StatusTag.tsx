"use client";

import { Chip } from "@mui/material";
import { alpha } from "@mui/material/styles";
import { useMemo } from "react";

type ChipColor = "default" | "primary" | "secondary" | "success" | "error" | "info" | "warning";

function normalize(v: unknown): string {
    if (v === null || v === undefined) return "";
    return String(v).trim();
}

function pickColor(key: string): ChipColor {
    const k = key.toUpperCase();
    if (["ACTIVE", "YES", "TRUE", "OPEN", "PUBLISHED", "DONE", "SUCCESS", "GRADED"].includes(k)) return "success";
    if (["INACTIVE", "NO", "FALSE", "CLOSED", "BLOCKED", "FAILED", "ERROR"].includes(k)) return "error";
    if (["DRAFT", "PENDING", "WAITING", "IN_PROGRESS", "AUTO_SUBMITTED"].includes(k)) return "warning";
    if (["SUBMITTED"].includes(k)) return "info";
    if (["ARCHIVED", "DISABLED"].includes(k)) return "default";
    if (["ADMIN"].includes(k)) return "secondary";
    if (["TEACHER"].includes(k)) return "info";
    if (["STUDENT"].includes(k)) return "primary";
    return "default";
}

const statusLabels: Record<string, string> = {
    IN_PROGRESS: "Đang làm",
    SUBMITTED: "Đã nộp",
    GRADED: "Đã chấm",
    AUTO_SUBMITTED: "Tự động nộp",
};

function pickLabel(value: unknown): string {
    if (typeof value === "boolean") return value ? "ACTIVE" : "INACTIVE";
    const raw = normalize(value);
    if (!raw) return "-";
    const upper = raw.toUpperCase();

    // Exam attempt status labels
    if (statusLabels[upper]) return statusLabels[upper];
    // Common normalizations
    if (upper === "TRUE") return "ACTIVE";
    if (upper === "FALSE") return "INACTIVE";
    if (upper === "YES") return "ACTIVE";
    if (upper === "NO") return "INACTIVE";

    return raw;
}

export function StatusTag(props: { value: unknown }) {
    const { value } = props;
    const label = useMemo(() => pickLabel(value), [value]);
    const color = useMemo(() => pickColor(label), [label]);

    if (label === "-") return <span>-</span>;

    return (
        <Chip
            size="small"
            label={label}
            color={color}
            variant="outlined"
            sx={{
                height: 22,
                fontSize: 12,
                fontWeight: 600,
                "& .MuiChip-label": { px: 1 },
                ...(color !== "default"
                    ? {
                          borderColor: (theme) => alpha(theme.palette[color].main, 0.35),
                          bgcolor: (theme) => alpha(theme.palette[color].main, 0.08),
                          color: (theme) => theme.palette[color].dark,
                      }
                    : {
                          borderColor: (theme) => alpha(theme.palette.text.primary, 0.18),
                          bgcolor: (theme) => alpha(theme.palette.text.primary, 0.04),
                          color: "text.primary",
                      }),
            }}
        />
    );
}

