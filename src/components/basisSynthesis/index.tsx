import { StyleCircle, StyleColumnGap10, StyleContentCard, StyleDashboardCard, StyleProcessBar, StyleSumCoundCard, StyleTitleCard } from "@/app/style-mui";
import { Box, Grid, Skeleton } from "@mui/material";
import { useSelector } from "react-redux";

export interface OverviewStats {
    totalUsers: number;
    totalCourses: number;
    totalSessions: number;
    totalReviews?: number;
}

export default function BasisSynthesis(props: { stats: OverviewStats | null }) {
    const stats = props.stats;
    const width = useSelector((state: any) => state.display.width);
    return (
        <Grid container
            sx={{
                gap: width === "xs" ? "10px" : '0',
                justifyContent: 'space-between',
                marginBottom: '10px'
            }}
        >
            <StyleDashboardCard item md={3.9} xs={12}>
                <StyleCircle width={50} height={50}>
                    <StyleProcessBar>
                        <img src="/Images/admin/icon_student.svg" alt="Người dùng" />
                    </StyleProcessBar>
                </StyleCircle>
                <Box>
                    <StyleColumnGap10>
                        <StyleTitleCard>Người dùng</StyleTitleCard>
                        {stats != null ? (
                            <StyleContentCard>Tổng số tài khoản trong hệ thống</StyleContentCard>
                        ) : (
                            <Skeleton width={120} height={20} />
                        )}
                        {stats != null ? (
                            <StyleSumCoundCard>{stats.totalUsers}</StyleSumCoundCard>
                        ) : (
                            <Skeleton width={60} height={35} />
                        )}
                    </StyleColumnGap10>
                </Box>
            </StyleDashboardCard>
            <StyleDashboardCard item md={3.9} xs={12}>
                <StyleCircle width={50} height={50}>
                    <StyleProcessBar>
                        <img src="/Images/admin/icon_staff.svg" alt="Khóa học" />
                    </StyleProcessBar>
                </StyleCircle>
                <Box>
                    <StyleColumnGap10>
                        <StyleTitleCard>Khóa học</StyleTitleCard>
                        {stats != null ? (
                            <StyleContentCard>Số khóa học hiện có</StyleContentCard>
                        ) : (
                            <Skeleton width={120} height={20} />
                        )}
                        {stats != null ? (
                            <StyleSumCoundCard>{stats.totalCourses}</StyleSumCoundCard>
                        ) : (
                            <Skeleton width={60} height={35} />
                        )}
                    </StyleColumnGap10>
                </Box>
            </StyleDashboardCard>
            <StyleDashboardCard item md={3.9} xs={12}>
                <StyleCircle width={50} height={50}>
                    <StyleProcessBar>
                        <img alt="Bài học" src="/Images/admin/icon_subject.svg" />
                    </StyleProcessBar>
                </StyleCircle>
                <Box>
                    <StyleColumnGap10>
                        <StyleTitleCard>Bài học</StyleTitleCard>
                        {stats != null ? (
                            <StyleContentCard>Số buổi học / phiên học</StyleContentCard>
                        ) : (
                            <Skeleton width={120} height={20} />
                        )}
                        {stats != null ? (
                            <StyleSumCoundCard>{stats.totalSessions}</StyleSumCoundCard>
                        ) : (
                            <Skeleton width={60} height={35} />
                        )}
                    </StyleColumnGap10>
                </Box>
            </StyleDashboardCard>
        </Grid>
    );
}