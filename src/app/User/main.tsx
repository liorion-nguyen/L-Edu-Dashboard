import { Request } from "@/api/request";
import { PeopleActions } from "@/redux/people";
import { Button, Drawer, FormControl, Grid, InputLabel, LinearProgress, MenuItem, Box as MuiBox, Select, TextField } from "@mui/material";
import { Box } from "@mui/system";
import { DataGrid, GridColDef } from "@mui/x-data-grid";
import { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useHeaderAction } from "../_components/HeaderActionContext";
import { ManagementFilter } from "../_components/ManagementFilter";
import { ManagementShell } from "../_components/ManagementShell";
import { ManagementTableCard } from "../_components/ManagementTableCard";
import { StatusTag } from "../_components/StatusTag";
import UserExtra from "./extra";

type ClassData = {
    id: string;
    avatar?: string;
    fullName: string;
    email: string;
    address: string;
    joined: string;
    permissions: string;
    isActive?: boolean;
};

type CourseOption = { _id: string; title?: string; name?: string };
type SessionOption = { _id: string; title?: string };

export default function UserMain() {
    const [rows, setRows] = useState<ClassData[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [pageSize, setPageSize] = useState(10);
    const [page, setPage] = useState(0);
    const [filterExpanded, setFilterExpanded] = useState(true);
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [genderFilter, setGenderFilter] = useState('');
    const [roleFilter, setRoleFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [courseFilter, setCourseFilter] = useState('');
    const [sessionFilter, setSessionFilter] = useState('');
    const [filterVersion, setFilterVersion] = useState(0);
    const [courses, setCourses] = useState<CourseOption[]>([]);
    const [sessions, setSessions] = useState<SessionOption[]>([]);
    const dispatch = useDispatch();
    const [modeDrawer, setModeDrawer] = useState(false);

    const buildQuery = useCallback(() => {
        const params = new URLSearchParams();
        params.set('page', String(page + 1));
        params.set('limit', String(pageSize));
        if (fullName.trim()) params.set('fullName', fullName.trim());
        if (email.trim()) params.set('email', email.trim());
        if (genderFilter) params.set('gender', genderFilter);
        if (roleFilter) params.set('role', roleFilter);
        if (statusFilter) params.set('status', statusFilter);
        if (courseFilter) params.set('courseId', courseFilter);
        if (sessionFilter) params.set('sessionId', sessionFilter);
        return params.toString();
    }, [page, pageSize, fullName, email, genderFilter, roleFilter, statusFilter, courseFilter, sessionFilter]);

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const query = buildQuery();
            const res = await Request.get(`/dashboard/users?${query}`);
            const list = res?.data ?? [];
            const paginationTotal = res?.pagination?.total ?? list.length;

            const tempRows = (Array.isArray(list) ? list : []).map((item: any) => ({
                id: item._id || item.id,
                avatar: item.avatar || item.avatarUrl || item.image || "",
                fullName: item.fullName || '',
                email: item.email || '',
                address: item.address || item.bio || "No Data",
                joined: item.createdAt || '',
                permissions: item.role || '',
                role: item.role || '',
                createdAt: item.createdAt,
                isActive: item.status === 'ACTIVE' || item.isActive
            }));

            setRows(tempRows);
            setTotal(paginationTotal);
            if (tempRows.length > 0) {
                dispatch(PeopleActions.setPeople(tempRows[0]));
            }
        } catch (e) {
            console.log(e);
            setRows([]);
            setTotal(0);
        } finally {
            setLoading(false);
        }
    }, [buildQuery, dispatch]);

    useEffect(() => {
        fetchData();
    }, [page, pageSize, filterVersion]);

    useEffect(() => {
        const loadOptions = async () => {
            try {
                const [coursesRes, sessionsRes] = await Promise.all([
                    Request.get('/dashboard/courses?page=1&limit=500').catch(() => ({ data: [] })),
                    Request.get('/dashboard/sessions?page=1&limit=500').catch(() => ({ sessions: [] })),
                ]);
                const courseList = (coursesRes?.data ?? coursesRes?.courses ?? []) as CourseOption[];
                const sessionList = (sessionsRes?.sessions ?? sessionsRes?.data ?? []) as SessionOption[];
                setCourses(Array.isArray(courseList) ? courseList : []);
                setSessions(Array.isArray(sessionList) ? sessionList : []);
            } catch {
                setCourses([]);
                setSessions([]);
            }
        };
        loadOptions();
    }, []);

    const handleShowStudent = (id: string) => {
        setModeDrawer(true);
        const findStu = rows.find((r) => r.id === id);
        if (findStu) dispatch(PeopleActions.setPeople(findStu));
    };

    const columns: GridColDef[] = [
        {
            field: 'avatar',
            headerName: 'Avatar',
            width: 56,
            sortable: false,
            filterable: false,
            renderCell: (params) => {
                const src = params.row.avatar || "/Images/admin/avatar_preview.png";
                return (
                    <img
                        src={src}
                        alt={params.row.fullName || "avatar"}
                        style={{
                            width: 28,
                            height: 28,
                            borderRadius: "50%",
                            objectFit: "cover",
                        }}
                    />
                );
            },
        },
        { field: 'fullName', headerName: 'Họ tên', flex: 1 },
        { field: 'email', headerName: 'Email', flex: 1 },
        { field: 'address', headerName: 'Địa chỉ', width: 120 },
        { field: 'joined', headerName: 'Tham gia', width: 100 },
        { field: 'permissions', headerName: 'Vai trò', width: 120, renderCell: (p) => <StatusTag value={p.value} /> },
        { field: 'isActive', headerName: 'Trạng thái', width: 130, renderCell: (p) => <StatusTag value={Boolean(p.value)} /> },
    ];

    useEffect(() => {
        const overlayElements = document.getElementsByClassName('MuiDataGrid-overlayWrapperInner');
        if (overlayElements.length > 0) {
            overlayElements[0].innerHTML = "<div class='boxLoader'><div class='loader'></div></div>";
        }
    }, [loading]);
    const width = useSelector((state: any) => state.display.width);
    const totalFromApi = total > 0 ? total : rows.length;

    const toggleDrawer = (newOpen: boolean) => () => {
        setModeDrawer(newOpen);
    };

    useHeaderAction({
        label: width !== "xs" ? "+ New user" : "CREATE",
        onClick: () => {},
        disabled: true,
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
                                    label="Tên"
                                    placeholder="Tìm theo họ tên"
                                    value={fullName}
                                    onChange={(e) => setFullName(e.target.value)}
                                />
                            </Grid>
                            <Grid item sm={6} md={4} xs={12}>
                                <TextField
                                    fullWidth
                                    size="small"
                                    label="Email"
                                    placeholder="Tìm theo email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                            </Grid>
                            <Grid item sm={6} md={4} xs={12}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Giới tính</InputLabel>
                                    <Select value={genderFilter} onChange={(e) => setGenderFilter(e.target.value)} label="Giới tính">
                                        <MenuItem value="">Tất cả</MenuItem>
                                        <MenuItem value="male">Nam</MenuItem>
                                        <MenuItem value="female">Nữ</MenuItem>
                                        <MenuItem value="other">Khác</MenuItem>
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item sm={6} md={4} xs={12}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Vai trò</InputLabel>
                                    <Select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} label="Vai trò">
                                        <MenuItem value="">Tất cả</MenuItem>
                                        <MenuItem value="ADMIN">Admin</MenuItem>
                                        <MenuItem value="TEACHER">Giảng viên</MenuItem>
                                        <MenuItem value="STUDENT">Học viên</MenuItem>
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item sm={6} md={4} xs={12}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Trạng thái</InputLabel>
                                    <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} label="Trạng thái">
                                        <MenuItem value="">Tất cả</MenuItem>
                                        <MenuItem value="ACTIVE">Hoạt động</MenuItem>
                                        <MenuItem value="INACTIVE">Không hoạt động</MenuItem>
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item sm={6} md={4} xs={12}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Tham gia khoá học</InputLabel>
                                    <Select value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)} label="Tham gia khoá học">
                                        <MenuItem value="">Tất cả khoá</MenuItem>
                                        {courses.map((c) => (
                                            <MenuItem key={c._id} value={c._id}>
                                                {c.title || c.name || c._id}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item sm={6} md={4} xs={12}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Tham gia lớp</InputLabel>
                                    <Select value={sessionFilter} onChange={(e) => setSessionFilter(e.target.value)} label="Tham gia lớp">
                                        <MenuItem value="">Tất cả lớp</MenuItem>
                                        {sessions.map((s) => (
                                            <MenuItem key={s._id} value={s._id}>
                                                {s.title || s._id}
                                            </MenuItem>
                                        ))}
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
            {!loading && rows.length > 0 ? (
                <ManagementTableCard>
                    <DataGrid
                        onRowClick={(e: any) => handleShowStudent(e.id)}
                        rows={rows}
                        columns={columns}
                        rowCount={total}
                        paginationMode="server"
                        paginationModel={{ page, pageSize }}
                        onPaginationModelChange={(model) => { setPage(model.page); setPageSize(model.pageSize); }}
                        pageSizeOptions={[5, 10, 25, 50]}
                        disableRowSelectionOnClick
                    />
                </ManagementTableCard>
            ) : loading ? (
                <LinearProgress />
            ) : (
                <MuiBox sx={{ p: 3, textAlign: "center", color: "text.secondary" }}>
                    Chưa có người dùng nào. Thử thay đổi bộ lọc.
                </MuiBox>
            )}
            {width === "xs" && (
                <Drawer open={modeDrawer} onClose={toggleDrawer(false)}>
                    <Box role="presentation">
                        <UserExtra />
                    </Box>
                </Drawer>
            )}
        </ManagementShell>
    );
}