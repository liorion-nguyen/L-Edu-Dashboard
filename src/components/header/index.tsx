import { useHeaderActionContext } from "@/app/_components/HeaderActionContext";
import { StyleBoxHeader, StyleHeaderTop, StyleLinkPoint, StyleTypographyPoint } from "@/app/style-mui";
import { Box, Breadcrumbs, Button, Typography } from "@mui/material";
import { usePathname } from "next/navigation";

const PAGE_TITLES: Record<string, string> = {
    "/Overview": "Tổng quan",
    "/Student": "Quản lý học viên",
    "/Teacher": "Quản lý giảng viên",
    "/Class": "Quản lý lớp",
    "/Session": "Quản lý bài học",
    "/User": "Quản lý người dùng",
    "/Category": "Quản lý danh mục",
    "/Exam": "Quản lý bài thi",
    "/Course": "Quản lý khóa học",
    "/ChatAi": "Chat AI",
    "/LinkedApp": "Ứng dụng liên kết",
    "/Review": "Quản lý review",
    "/Contact": "Quản lý liên hệ",
    "/Content": "Quản lý content",
    "/Footer": "Quản lý footer",
    "/Message": "Quản lý Chat",
};

export default function Header({ value }: any) {
    const pathname = usePathname();
    const { actionRef } = useHeaderActionContext();
    const action = actionRef.current;
    const title = PAGE_TITLES[pathname] ?? "Administrator";

    return (
        <StyleBoxHeader width={value}>
            <StyleHeaderTop sx={{ flexDirection: "column", alignItems: "stretch", width: "100%", gap: 1 }}>
                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2 }}>
                    <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                        <Typography
                            component="span"
                            sx={{
                                fontSize: "1.7rem",
                                fontWeight: 800,
                                letterSpacing: "-0.03em",
                                lineHeight: 1.15,
                                flexShrink: 0,
                                backgroundImage: "linear-gradient(90deg, #F6AD2B 0%, #233255 100%)",
                                WebkitBackgroundClip: "text",
                                WebkitTextFillColor: "transparent",
                                backgroundClip: "text",
                            }}
                        >
                            {title}
                        </Typography>
                        <Breadcrumbs
                            aria-label="breadcrumb"
                            sx={{
                                ".MuiBreadcrumbs-separator": { margin: "0 2px" },
                                "& .MuiBreadcrumbs-li": { fontSize: 13 },
                            }}
                        >
                            <StyleLinkPoint underline="hover" color="inherit" href="/">
                                Administrator
                            </StyleLinkPoint>
                            <StyleTypographyPoint color="text.primary">Dashboard</StyleTypographyPoint>
                        </Breadcrumbs>
                    </Box>
                    {action ? (
                        <Button
                            variant="outlined"
                            size="medium"
                            disabled={action.disabled}
                            onClick={action.onClick}
                            sx={{
                                textTransform: "none",
                                whiteSpace: "nowrap",
                                px: 2.5,
                                py: 1.25,
                                minHeight: 42,
                                borderRadius: 2,
                                fontWeight: 600,
                                borderColor: "#F6AD2B",
                                color: "#233255",
                                "&:hover": {
                                    borderColor: "#e39b1f",
                                    bgcolor: "rgba(246,173,43,0.08)",
                                },
                                "&.Mui-disabled": {
                                    borderColor: "action.disabled",
                                    color: "action.disabled",
                                },
                            }}
                        >
                            {action.label}
                        </Button>
                    ) : null}
                </Box>
            </StyleHeaderTop>
        </StyleBoxHeader>
    );
}