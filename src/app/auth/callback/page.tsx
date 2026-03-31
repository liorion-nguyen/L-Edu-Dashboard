"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Box, CircularProgress, Grid, Typography } from "@mui/material";
import { localStorageConfig } from "@/config";
import {
  StyleBoxMain,
  StyleBoxRight,
  StyleLogo,
  StyleMain,
  StyleH3Title,
  StyleImgLeft,
  StyleImgLeftTitle,
  StyleGridLeft,
  StyleGridRight,
} from "@/app/Login/style-mui";

/**
 * Nhận token từ front-end (query ?token=xxx), lưu vào localStorage và chuyển vào /Overview.
 * Dùng khi user đã đăng nhập ở front-end và bấm "Tổng quan" / "Vào Admin" từ Dashboard.
 */
export default function AuthCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<"loading" | "done" | "error">("loading");
  const [message, setMessage] = useState("Đang xác thực phiên đăng nhập...");

  useEffect(() => {
    const token = searchParams.get("token");
    if (!token || typeof window === "undefined") {
      setStatus("error");
      setMessage("Thiếu token. Vui lòng đăng nhập từ trang chủ rồi thử lại.");
      setTimeout(() => router.replace("/Login"), 2500);
      return;
    }
    try {
      localStorage.setItem(localStorageConfig.accessToken, token);
      const refreshToken = searchParams.get("refresh_token");
      if (refreshToken) {
        localStorage.setItem(localStorageConfig.refreshToken, refreshToken);
      }
      setStatus("done");
      setMessage("Đăng nhập thành công. Đang chuyển tới trang quản trị...");
      const url = new URL(window.location.href);
      url.searchParams.delete("token");
      url.searchParams.delete("refresh_token");
      window.history.replaceState({}, "", url.pathname + (url.search || "") || "/Overview");
      router.replace("/Overview");
    } catch {
      setStatus("error");
      setMessage("Không thể lưu phiên đăng nhập. Chuyển về trang đăng nhập...");
      setTimeout(() => router.replace("/Login"), 2500);
    }
  }, [searchParams, router]);

  return (
    <StyleBoxMain>
      <StyleMain>
        <Grid container sx={{ height: "100%", minHeight: "100vh" }}>
          <StyleGridLeft item md={7} sm={5} xs={12} sx={{ display: { xs: "none", md: "block" } }}>
            <StyleImgLeftTitle src="/Images/login/bg_left.png" alt="" />
          </StyleGridLeft>
          <StyleGridRight
            item
            md={5}
            sm={7}
            xs={12}
            sx={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              alignItems: "center",
              p: { xs: 3, sm: 4 },
              background: "linear-gradient(180deg, #fafafa 0%, #f5f5f5 100%)",
            }}
          >
            <StyleBoxRight sx={{ width: "100%", maxWidth: 400 }}>
              <StyleLogo>
                <StyleImgLeft src="/Images/login/Logo.png" alt="Logo" style={{ maxWidth: 180 }} />
              </StyleLogo>
              <Box sx={{ textAlign: "center", mt: 2, mb: 3 }}>
                <StyleH3Title sx={{ mb: 1 }}>Liên kết phiên đăng nhập</StyleH3Title>
                <Typography variant="body2" color="text.secondary" sx={{ fontSize: 14 }}>
                  Đang đồng bộ từ ứng dụng chính...
                </Typography>
              </Box>
              <Box
                sx={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 2,
                  py: 4,
                  px: 2,
                  borderRadius: 3,
                  bgcolor: "background.paper",
                  boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
                  border: "1px solid",
                  borderColor: "divider",
                }}
              >
                <CircularProgress
                  size={48}
                  thickness={4}
                  sx={{
                    color: status === "error" ? "error.main" : "primary.main",
                    visibility: status === "loading" || status === "done" ? "visible" : "hidden",
                  }}
                />
                <Typography
                  variant="body1"
                  align="center"
                  sx={{
                    color: status === "error" ? "error.main" : "text.primary",
                    fontWeight: 500,
                    fontSize: 15,
                  }}
                >
                  {message}
                </Typography>
                {status === "error" && (
                  <Typography variant="caption" color="text.secondary">
                    Tự động chuyển về trang đăng nhập sau vài giây.
                  </Typography>
                )}
              </Box>
            </StyleBoxRight>
          </StyleGridRight>
        </Grid>
      </StyleMain>
    </StyleBoxMain>
  );
}
