import { StyleBoxCardGrap, StyleContent, StyleDashboardCardGrap, StyleHeadTable, StyleTable, StyleTitleGrap, StyleTitleTable, StyleViewAllTable } from "../style-mui";
import BasisSynthesis from "@/components/basisSynthesis";
import { Accordion, AccordionDetails, AccordionSlots, AccordionSummary, Fade, Grid, Paper, Skeleton, Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from "@mui/material";
import { GridExpandMoreIcon } from "@mui/x-data-grid";
import { BarChart, LineChart } from "@mui/x-charts";
import OverviewExtra from "./extra";
import { useSelector } from "react-redux";
import { useEffect, useState } from "react";
import { axisClasses } from '@mui/x-charts';
import { Request } from "@/api/request";
import { usePathname } from "next/navigation";

interface createData {
    name: string,
    id: string,
    role: string,
    gender: string,
    email: string,
}

export default function OverviewMain() {
    const [stats, setStats] = useState<{
        totalUsers: number;
        totalCourses: number;
        totalSessions: number;
        totalReviews: number;
        totalConversations?: number;
        totalMessages?: number;
    } | null>(null);
    const [userGrowthData, setUserGrowthData] = useState<{ date: string; count: number }[]>([]);
    const [courseEnrollmentData, setCourseEnrollmentData] = useState<{ course: string; enrollments: number }[]>([]);
    const [rows, setRows] = useState<createData[] | null>(null);
    const [loading, setLoading] = useState(true);
    const pathname = usePathname();
    const width = useSelector((state: any) => state.display.width);
    const [expanded, setExpanded] = useState(false);
    const user = useSelector((state: any) => state.user.data);
    const handleExpansion = () => {
        setExpanded((prevExpanded) => !prevExpanded);
    };

    useEffect(() => {
        const fetchOverview = async () => {
            if (!user || pathname !== "/Overview") {
                setLoading(false);
                return;
            }
            setLoading(true);
            try {
                const [statsRes, userGrowthRes, courseEnrollmentRes, usersRes] = await Promise.all([
                    Request.get('/dashboard/stats'),
                    Request.get('/dashboard/stats/user-growth').catch(() => null),
                    Request.get('/dashboard/stats/course-enrollment').catch(() => null),
                    Request.get('/dashboard/users?page=1&limit=5&search='),
                ]);
                const rawStats = statsRes?.data ?? statsRes;
                if (rawStats && typeof rawStats === 'object') {
                    setStats({
                        totalUsers: rawStats.totalUsers ?? 0,
                        totalCourses: rawStats.totalCourses ?? 0,
                        totalSessions: rawStats.totalSessions ?? 0,
                        totalReviews: rawStats.totalReviews ?? 0,
                        totalConversations: rawStats.totalConversations,
                        totalMessages: rawStats.totalMessages,
                    });
                }
                const growthRaw = userGrowthRes?.data ?? userGrowthRes;
                setUserGrowthData(Array.isArray(growthRaw) ? growthRaw : []);
                const enrollmentRaw = courseEnrollmentRes?.data ?? courseEnrollmentRes;
                setCourseEnrollmentData(Array.isArray(enrollmentRaw) ? enrollmentRaw : []);
                const userList = usersRes?.data ?? [];
                const rowsFake: createData[] = (Array.isArray(userList) ? userList : []).map((item: any) =>
                    createData(
                        item.fullName || '',
                        item._id || item.id || '',
                        item.role || '',
                        item.gender || '',
                        item.email || ''
                    )
                );
                setRows(rowsFake);
            } catch {
                setRows([]);
            } finally {
                setLoading(false);
            }
        };
        fetchOverview();
    }, [user, pathname]);

    function createData(
        name: string,
        id: string,
        role: string,
        gender: string,
        email: string,
    ) {
        return { name, id, role, gender, email };
    }
    const chartSetting = {
        width: 500,
        height: 300,
        sx: {
            [`.${axisClasses.left} .${axisClasses.label}`]: {
                transform: 'translate(-20px, 0)',
            },
        },
    };
    const lineChartData = userGrowthData.length > 0
        ? userGrowthData.map((d) => ({ date: d.date, count: d.count }))
        : [{ date: '', count: 0 }];
    const barChartData = courseEnrollmentData.length > 0
        ? courseEnrollmentData.map((d) => ({ course: d.course || 'Khóa', enrollments: d.enrollments }))
        : [{ course: 'Chưa có dữ liệu', enrollments: 0 }];
    
    return (
        <StyleContent>
            {
                width !== "xs" ? <BasisSynthesis stats={stats} /> :
                    <Accordion
                        expanded={expanded}
                        onChange={handleExpansion}
                        slots={{ transition: Fade as AccordionSlots['transition'] }}
                        slotProps={{ transition: { timeout: 400 } }}
                        sx={{
                            '& .MuiAccordion-region': { height: expanded ? 'auto' : 0 },
                            '& .MuiAccordionDetails-root': { display: expanded ? 'block' : 'none' },
                            '.MuiButtonBase-root': {
                                padding: '0'
                            },
                            boxShadow: '0'
                        }}
                    >
                        <AccordionSummary
                            expandIcon={<GridExpandMoreIcon />}
                            aria-controls="panel1-content"
                            id="panel1-header"
                        >
                            <StyleTitleGrap>Tổng quan thống kê</StyleTitleGrap>
                        </AccordionSummary>
                        <AccordionDetails
                            sx={{
                                ".MuiGrid-root": {
                                    margin: '0',
                                    width: '100%'
                                }
                            }}
                        >
                            <BasisSynthesis stats={stats} />
                        </AccordionDetails>
                    </Accordion>
            }
            <Grid container spacing={2}
                sx=
                {{
                    gap: '20px',
                    justifyContent: 'space-between',
                    margin: '0',
                    width: '100%',
                    ".MuiGrid-root": {
                        padding: '10px 0 0 0'
                    }
                }}
            >
                <StyleDashboardCardGrap item md={6.5} xs={12}
                    sx={{
                        "text": {
                            fill: "rgb(35,50,85,0.7) !important"
                        }
                    }}
                >
                    <StyleTitleGrap>Tăng trưởng người dùng (30 ngày)</StyleTitleGrap>
                    <LineChart
                        xAxis={[{ data: lineChartData.map((d) => d.date), scaleType: 'point' }]}
                        series={[
                            {
                                data: lineChartData.map((d) => d.count),
                                label: 'Số người dùng',
                                area: true,
                            },
                        ]}
                        {...chartSetting}
                    />
                </StyleDashboardCardGrap>
                <StyleDashboardCardGrap item md={5} xs={12}>
                    <StyleTitleGrap>Đăng ký theo khóa học</StyleTitleGrap>
                    <StyleBoxCardGrap>
                        <BarChart
                            dataset={barChartData}
                            xAxis={[{ scaleType: 'band', dataKey: 'course' }]}
                            series={[{ dataKey: 'enrollments', label: 'Số đăng ký' }]}
                            {...chartSetting}
                        />
                    </StyleBoxCardGrap>
                </StyleDashboardCardGrap>
            </Grid>
            <StyleTable>
                <StyleHeadTable>
                    <StyleTitleTable>Người dùng gần đây</StyleTitleTable>
                    <StyleViewAllTable href="./User">Xem tất cả</StyleViewAllTable>
                </StyleHeadTable>
                <TableContainer component={Paper}>
                    <Table aria-label="simple table"
                        sx={{
                            minWidth: 650,
                        }}
                    >
                        <TableHead>
                            <TableRow>
                                <TableCell>Họ tên</TableCell>
                                <TableCell align="right">ID</TableCell>
                                <TableCell align="right">Vai trò</TableCell>
                                <TableCell align="right">Giới tính</TableCell>
                                <TableCell align="right">Email</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {
                                rows && Array.isArray(rows) && rows.length > 0 ? rows.map((row: any, index: number) => (
                                    <TableRow
                                        key={index}
                                        sx={{ '&:last-child td, &:last-child th': { border: 0 } }}
                                    >
                                        <TableCell component="th" scope="row">
                                            {row.name}
                                        </TableCell>
                                        <TableCell align="right">{row.id}</TableCell>
                                        <TableCell align="right">{row.role}</TableCell>
                                        <TableCell align="right">{row.gender}</TableCell>
                                        <TableCell align="right">{row.email}</TableCell>
                                    </TableRow>
                                )) :
                                    Array.from({ length: 4 }).map((_, index) => (
                                        <TableRow
                                            key={index}
                                            sx={{ '&:last-child td, &:last-child th': { border: 0 } }}
                                        >
                                            <TableCell component="th" scope="row"><Skeleton width={140} height={25} /></TableCell>
                                            <TableCell align="right"><Skeleton width={140} height={25} /></TableCell>
                                            <TableCell align="right"><Skeleton width={140} height={25} /></TableCell>
                                            <TableCell align="right"><Skeleton width={140} height={25} /></TableCell>
                                            <TableCell align="right"><Skeleton width={140} height={25} /></TableCell>
                                        </TableRow>
                                    ))
                            }

                        </TableBody>
                    </Table>
                </TableContainer>
            </StyleTable>
            {width === "xs" && <OverviewExtra />}
        </StyleContent>
    );
}