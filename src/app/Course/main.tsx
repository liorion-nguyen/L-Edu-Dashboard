"use client";
import { GetCourses } from "@/api/class";
import { Request } from "@/api/request";
import { ModalActions } from "@/redux/modal";
import { PeopleActions } from "@/redux/people";
import { Button, Drawer, FormControl, Grid, InputLabel, LinearProgress, MenuItem, Select, TextField, Typography } from "@mui/material";
import { Box } from "@mui/system";
import { DataGrid, GridColDef } from "@mui/x-data-grid";
import { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useHeaderAction } from "../_components/HeaderActionContext";
import { ManagementFilter } from "../_components/ManagementFilter";
import { ManagementShell } from "../_components/ManagementShell";
import { ManagementTableCard } from "../_components/ManagementTableCard";
import { StatusTag } from "../_components/StatusTag";
import { CourseRegistrationModal } from "./CourseRegistrationModal";
import CourseExtra from "./extra";
import ModalCourse from "./modal.course";

interface CourseData {
    id: string;
    name: string;
    description: string;
    category: string;
    status: string;
    duration: number;
    instructorName: string;
    sessionCount: number;
    studentCount: number;
    registrationCount: number;
    pendingRegistrationCount: number;
    createdAt: string;
    updatedAt: string;
}

export default function CourseMain() {
    const [rows, setRows] = useState<CourseData[]>([]);
    const [total, setTotal] = useState(0);
    const [modeDrawer, setModeDrawer] = useState(false);
    const [pageSize, setPageSize] = useState(10);
    const [page, setPage] = useState(0);
    const [filterExpanded, setFilterExpanded] = useState(true);
    const [search, setSearch] = useState("");
    const [filterVersion, setFilterVersion] = useState(0);
    const [registrationModalCourseId, setRegistrationModalCourseId] = useState<string | null>(null);
    const [registrationModalCourseName, setRegistrationModalCourseName] = useState("");
    const [categoryId, setCategoryId] = useState("");
    const [status, setStatus] = useState("");
    const [instructorId, setInstructorId] = useState("");
    const [hasPendingRegistration, setHasPendingRegistration] = useState(false);
    const [studentId, setStudentId] = useState("");
    const [categories, setCategories] = useState<Array<{ _id: string; name: string }>>([]);
    const [instructors, setInstructors] = useState<Array<{ _id: string; fullName: string }>>([]);
    const [students, setStudents] = useState<Array<{ _id: string; fullName: string }>>([]);
    const dispatch = useDispatch();
    const width = useSelector((state: any) => state.display.width);

    useEffect(() => {
        const loadOptions = async () => {
            try {
                const [catRes, instRes, stuRes] = await Promise.all([
                    Request.get("/dashboard/categories?page=1&limit=500"),
                    Request.get("/dashboard/courses/available/instructors"),
                    Request.get("/dashboard/courses/available/students"),
                ]);
                const catList = (catRes as any)?.data ?? (catRes as any)?.categories ?? [];
                const instList = (instRes as any)?.data ?? (instRes as any)?.instructors ?? [];
                const stuList = (stuRes as any)?.data ?? (stuRes as any)?.students ?? [];
                setCategories(Array.isArray(catList) ? catList : []);
                setInstructors(Array.isArray(instList) ? instList : []);
                setStudents(Array.isArray(stuList) ? stuList : []);
            } catch {
                setCategories([]);
                setInstructors([]);
                setStudents([]);
            }
        };
        loadOptions();
    }, []);

    const loadCourses = useCallback(async () => {
        const { list, total: totalCount } = await GetCourses(page + 1, pageSize, search.trim(), {
            categoryId: categoryId || undefined,
            status: status || undefined,
            instructorId: instructorId || undefined,
            hasPendingRegistration: hasPendingRegistration || undefined,
            studentId: studentId || undefined,
        });
        setTotal(totalCount);
        if (list && Array.isArray(list) && list.length > 0) {
            const ids = list.map((item: any) => item._id || item.id).filter(Boolean);
            let countMap: Record<string, number> = {};
            let pendingCountMap: Record<string, number> = {};
            try {
                const [countsRes, pendingCountsRes] = await Promise.all([
                    Request.get(`/dashboard/course-registrations/count-by-courses?courseIds=${ids.join(",")}`),
                    Request.get(`/dashboard/course-registrations/pending-count-by-courses?courseIds=${ids.join(",")}`)
                ]);
                const unwrap = (res: unknown): Record<string, number> | null => {
                    if (res == null) return null;
                    const obj = (res as any)?.data != null && typeof (res as any).data === "object" && !Array.isArray((res as any).data)
                        ? (res as any).data
                        : res;
                    if (typeof obj === "object" && obj !== null && !Array.isArray(obj)) return obj as Record<string, number>;
                    return null;
                };
                const countsMap = unwrap(countsRes);
                const pendingMap = unwrap(pendingCountsRes);
                if (countsMap) countMap = countsMap;
                if (pendingMap) pendingCountMap = pendingMap;
            } catch {
                // ignore
            }
            const getInstructorName = (item: any): string => {
                const inv = item.instructor ?? item.instructorId;
                if (inv == null) return "—";
                if (typeof inv === "string") return inv || "—";
                return (inv.fullName ?? inv.name ?? "—") as string;
            };
            const getCategoryName = (item: any): string => {
                const name = item.categoryName ?? item.category;
                if (name != null && typeof name === "string") return name;
                return "—";
            };
            const getCount = (map: Record<string, number>, item: any): number => {
                const key = item._id ?? item.id;
                if (key == null) return 0;
                const k = typeof key === "string" ? key : String(key);
                return map[k] ?? map[item._id] ?? map[item.id] ?? 0;
            };
            const data: CourseData[] = list.map((item: any) => ({
                id: item._id || item.id,
                name: item.name || "",
                description: (item.description || "").slice(0, 50) + (item.description?.length > 50 ? "..." : ""),
                category: getCategoryName(item),
                status: item.status || "-",
                duration: item.duration ?? 0,
                instructorName: getInstructorName(item),
                sessionCount: Array.isArray(item.sessions) ? item.sessions.length : 0,
                studentCount: Array.isArray(item.students) ? item.students.length : (item.studentCount ?? 0),
                registrationCount: getCount(countMap, item),
                pendingRegistrationCount: getCount(pendingCountMap, item),
                createdAt: item.createdAt || "",
                updatedAt: item.updatedAt || "",
            }));
            setRows(data);
            dispatch(PeopleActions.setPeople(data[0]));
        } else {
            setRows([]);
        }
    }, [page, pageSize, search, categoryId, status, instructorId, hasPendingRegistration, studentId, dispatch]);

    useEffect(() => {
        loadCourses();
    }, [loadCourses, filterVersion]);

    const handleShowDetail = (id: string, row?: CourseData) => {
        setModeDrawer(true);
        const found = row ?? rows.find((r) => r.id === id);
        if (found) dispatch(PeopleActions.setPeople(found));
    };

    const columns: GridColDef[] = [
        { field: "name", headerName: "Tên khóa học", flex: 1, minWidth: 200 },
        { field: "description", headerName: "Mô tả", width: 180 },
        { field: "category", headerName: "Danh mục", width: 120 },
        { field: "status", headerName: "Trạng thái", width: 120, renderCell: (p) => <StatusTag value={p.value} /> },
        { field: "duration", headerName: "Thời lượng (buổi học)", width: 120 },
        { field: "instructorName", headerName: "Giảng viên", width: 140 },
        { field: "sessionCount", headerName: "Số buổi", width: 90 },
        { field: "studentCount", headerName: "Số học viên", width: 110 },
        { field: "createdAt", headerName: "Ngày tạo", width: 110 },
        {
            field: "registrationCount",
            headerName: "Yêu cầu tham gia",
            width: 140,
            type: "number",
            align: "center",
            headerAlign: "center",
            renderCell: (params) => {
                const totalCount = Number(params.value) || 0;
                const pendingCount = Number(params.row.pendingRegistrationCount) || 0;
                const hasPendingRequests = pendingCount > 0;
                return (
                    <Box 
                        sx={{ 
                            width: "100%", 
                            textAlign: "center",
                            cursor: "pointer",
                            p: 0.5,
                            "&:hover": {
                                bgcolor: "action.hover",
                                borderRadius: 1,
                            }
                        }} 
                        onClick={(e) => {
                            e.stopPropagation();
                            setRegistrationModalCourseId(params.row.id);
                            setRegistrationModalCourseName(params.row.name || "");
                        }}
                    >
                        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 0.5 }}>
                            <Box
                                sx={{
                                    width: 8,
                                    height: 8,
                                    borderRadius: "50%",
                                    bgcolor: hasPendingRequests ? "success.main" : "error.main",
                                }}
                            />
                            <Typography
                                variant="body2"
                                sx={{
                                    fontWeight: 600,
                                    color: hasPendingRequests ? "success.main" : "text.secondary",
                                }}
                            >
                                {totalCount}
                            </Typography>
                        </Box>
                    </Box>
                );
            },
        },
    ];

    useHeaderAction({
        label: width !== "xs" ? "+ Khóa học mới" : "CREATE",
        onClick: () => dispatch(ModalActions.setModal({ courseMode: "add" })),
    });

    return (
        <ManagementShell
            filter={
                <ManagementFilter
                    expanded={filterExpanded}
                    onToggle={() => setFilterExpanded((e) => !e)}
                    title="Thu gọn bộ lọc"
                    fields={
                        <>
                            <Grid item sm={6} md={4} xs={12}>
                                <TextField
                                    fullWidth
                                    size="small"
                                    label="Từ khóa"
                                    placeholder="Tìm theo tên khóa học, mô tả..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            </Grid>
                            <Grid item sm={6} md={4} xs={12}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Danh mục</InputLabel>
                                    <Select
                                        value={categoryId}
                                        label="Danh mục"
                                        onChange={(e) => setCategoryId(e.target.value)}
                                    >
                                        <MenuItem value="">Tất cả</MenuItem>
                                        {categories.map((c) => (
                                            <MenuItem key={c._id} value={c._id}>
                                                {c.name}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item sm={6} md={4} xs={12}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Trạng thái</InputLabel>
                                    <Select value={status} label="Trạng thái" onChange={(e) => setStatus(e.target.value)}>
                                        <MenuItem value="">Tất cả</MenuItem>
                                        <MenuItem value="ACTIVE">ACTIVE</MenuItem>
                                        <MenuItem value="INACTIVE">INACTIVE</MenuItem>
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item sm={6} md={4} xs={12}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Giảng viên</InputLabel>
                                    <Select
                                        value={instructorId}
                                        label="Giảng viên"
                                        onChange={(e) => setInstructorId(e.target.value)}
                                    >
                                        <MenuItem value="">Tất cả</MenuItem>
                                        {instructors.map((i) => (
                                            <MenuItem key={i._id} value={i._id}>
                                                {i.fullName}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item sm={6} md={4} xs={12}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Học viên</InputLabel>
                                    <Select
                                        value={studentId}
                                        label="Học viên"
                                        onChange={(e) => setStudentId(e.target.value)}
                                    >
                                        <MenuItem value="">Tất cả</MenuItem>
                                        {students.map((s) => (
                                            <MenuItem key={s._id} value={s._id}>
                                                {s.fullName}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item sm={6} md={4} xs={12}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Yêu cầu mới</InputLabel>
                                    <Select
                                        value={hasPendingRegistration ? "yes" : ""}
                                        label="Yêu cầu mới"
                                        onChange={(e) => setHasPendingRegistration(e.target.value === "yes")}
                                    >
                                        <MenuItem value="">Tất cả</MenuItem>
                                        <MenuItem value="yes">Có yêu cầu chờ duyệt</MenuItem>
                                    </Select>
                                </FormControl>
                            </Grid>
                        </>
                    }
                    actions={
                        <Button
                            variant="outlined"
                            size="small"
                            onClick={() => {
                                setPage(0);
                                setFilterVersion((v) => v + 1);
                            }}
                        >
                            ÁP DỤNG BỘ LỌC
                        </Button>
                    }
                />
            }
        >
            {rows.length > 0 ? (
                <ManagementTableCard>
                    <DataGrid
                        onRowClick={(e: any) => handleShowDetail(e.id, e.row)}
                        rows={rows}
                        columns={columns}
                        rowCount={total}
                        paginationMode="server"
                        paginationModel={{ page, pageSize }}
                        onPaginationModelChange={(model) => {
                            setPage(model.page);
                            setPageSize(model.pageSize);
                        }}
                        pageSizeOptions={[5, 10, 25, 50]}
                        disableRowSelectionOnClick
                    />
                </ManagementTableCard>
            ) : (
                <LinearProgress />
            )}
            {width === "xs" && (
                <Drawer open={modeDrawer} onClose={() => setModeDrawer(false)}>
                    <Box role="presentation">
                        <CourseExtra />
                    </Box>
                </Drawer>
            )}
            <ModalCourse
                onSuccess={() => {
                    setFilterVersion((v) => v + 1);
                }}
            />
            <CourseRegistrationModal
                courseId={registrationModalCourseId}
                courseName={registrationModalCourseName}
                open={Boolean(registrationModalCourseId)}
                onClose={() => {
                    setRegistrationModalCourseId(null);
                    setRegistrationModalCourseName("");
                }}
                onSuccess={() => loadCourses()}
            />
        </ManagementShell>
    );
}
