"use client";
import { Box } from "@mui/system";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Drawer, FormControl, Grid, InputLabel, LinearProgress, MenuItem, Select, TextField } from "@mui/material";
import { StyleButton, StyleInputText, StyleTextP } from "../Class/style-mui";
import { StyleBoxBtnHandle, StyleButtonCreate } from "../People/style-mui";
import { DataGrid, GridColDef } from "@mui/x-data-grid";
import { GetSessions } from "@/api/class";
import { useDispatch, useSelector } from "react-redux";
import { PeopleActions } from "@/redux/people";
import { ModalActions } from "@/redux/modal";
import SessionExtra from "./extra";
import ModalSession from "./modal.session";
import { Request } from "@/api/request";
import { ManagementShell } from "../_components/ManagementShell";
import { ManagementFilter } from "../_components/ManagementFilter";
import { ManagementTableCard } from "../_components/ManagementTableCard";
import { StatusTag } from "../_components/StatusTag";
import { useHeaderAction } from "../_components/HeaderActionContext";

interface SessionData {
    id: string;
    title: string;
    description: string;
    courseId: string;
    type: string;
    status: string;
    duration: number;
    sessionNumber: number;
    studentCount: number;
    createdAt: string;
    updatedAt: string;
    mode?: string;
    views?: number;
    notesMd?: { notesMd?: string; mode?: string } | string;
}

export default function SessionMain() {
    const [rows, setRows] = useState<SessionData[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [pageSize, setPageSize] = useState(10);
    const [page, setPage] = useState(0);
    const [filterExpanded, setFilterExpanded] = useState(true);
    const [keyword, setKeyword] = useState('');
    const [courseFilter, setCourseFilter] = useState('');
    const [typeFilter, setTypeFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [sortBy, setSortBy] = useState<'createdAt' | 'updatedAt' | 'title' | 'order'>('createdAt');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
    const [filterVersion, setFilterVersion] = useState(0);
    const [courses, setCourses] = useState<Array<{ _id: string; title?: string; name?: string }>>([]);
    const [modeDrawer, setModeDrawer] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);
    const dispatch = useDispatch();
    const width = useSelector((state: any) => state.display.width);

    const sessionTypeOptions = useMemo(
        () => [
            { value: '', label: 'Tất cả' },
            { value: 'VIDEO', label: 'VIDEO' },
            { value: 'TEXT', label: 'TEXT' },
            { value: 'QUIZ', label: 'QUIZ' },
            { value: 'ASSIGNMENT', label: 'ASSIGNMENT' },
        ],
        []
    );

    const sessionStatusOptions = useMemo(
        () => [
            { value: '', label: 'Tất cả' },
            { value: 'DRAFT', label: 'DRAFT' },
            { value: 'PUBLISHED', label: 'PUBLISHED' },
            { value: 'ARCHIVED', label: 'ARCHIVED' },
        ],
        []
    );

    const sortByOptions = useMemo(
        () => [
            { value: 'createdAt', label: 'Ngày tạo' },
            { value: 'updatedAt', label: 'Cập nhật' },
            { value: 'title', label: 'Tiêu đề' },
            { value: 'order', label: 'Thứ tự (order)' },
        ],
        []
    );

    useEffect(() => {
        const loadCourses = async () => {
            try {
                const res = await Request.get("/dashboard/sessions/courses");
                const list = (res?.courses ?? []) as Array<{ _id: string; title?: string; name?: string }>;
                setCourses(Array.isArray(list) ? list : []);
            } catch {
                setCourses([]);
            }
        };
        loadCourses();
    }, []);

    const loadSessions = useCallback(async () => {
        setLoading(true);
        try {
            const { list, total: totalCount } = await GetSessions(page + 1, pageSize, {
                search: keyword.trim() || undefined,
                courseId: courseFilter || undefined,
                type: typeFilter || undefined,
                status: statusFilter || undefined,
                sortBy,
                sortOrder,
            });
            setTotal(totalCount);
            if (list && Array.isArray(list) && list.length > 0) {
                const data: SessionData[] = list.map((item: any) => ({
                    id: item._id || item.id,
                    title: item.title || '',
                    description: (item.description || '').slice(0, 50) + (item.description?.length > 50 ? '...' : ''),
                    courseId: item.courseId || '-',
                    type: item.type || '-',
                    status: item.status || '-',
                    duration: item.duration ?? 0,
                    sessionNumber: item.sessionNumber ?? 0,
                    studentCount: Array.isArray(item.students) ? item.students.length : 0,
                    createdAt: item.createdAt || '',
                    updatedAt: item.updatedAt || '',
                    mode: item.mode,
                    views: item.views,
                    notesMd: item.notesMd,
                }));
                setRows(data);
                dispatch(PeopleActions.setPeople(data[0]));
            } else {
                setRows([]);
            }
        } finally {
            setLoading(false);
        }
    }, [page, pageSize, keyword, courseFilter, typeFilter, statusFilter, sortBy, sortOrder, dispatch]);

    useEffect(() => {
        loadSessions();
    }, [loadSessions, refreshKey, filterVersion]);

    const handleAddSession = () => {
        dispatch(ModalActions.setModal({ sessionMode: 'add' }));
    };

    useHeaderAction({ label: "+ Thêm bài học", onClick: handleAddSession });

    const handleShowDetail = (id: string, row?: SessionData) => {
        setModeDrawer(true);
        const found = row ?? rows.find((r) => r.id === id);
        if (found) dispatch(PeopleActions.setPeople(found));
    };

    const courseTitleById = useMemo(() => {
        const m = new Map<string, string>();
        for (const c of courses) {
            if (!c?._id) continue;
            m.set(c._id, c.title || c.name || c._id);
        }
        return m;
    }, [courses]);

    const columns: GridColDef[] = [
        { field: 'title', headerName: 'Tiêu đề', flex: 1, minWidth: 160 },
        { field: 'description', headerName: 'Mô tả', width: 180 },
        {
            field: 'courseId',
            headerName: 'Khóa học',
            width: 160,
            renderCell: (p) => courseTitleById.get(String(p.value)) ?? String(p.value ?? '-'),
        },
        { field: 'type', headerName: 'Loại', width: 110, renderCell: (p) => <StatusTag value={p.value} /> },
        { field: 'status', headerName: 'Trạng thái', width: 120, renderCell: (p) => <StatusTag value={p.value} /> },
        { field: 'duration', headerName: 'Thời lượng (phút)', width: 120 },
        { field: 'sessionNumber', headerName: 'Số thứ tự', width: 100 },
        { field: 'studentCount', headerName: 'Số học viên', width: 110 },
        { field: 'createdAt', headerName: 'Ngày tạo', width: 110 },
    ];

    const toggleDrawer = (open: boolean) => () => setModeDrawer(open);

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
                                    placeholder="Tìm theo tiêu đề, mô tả..."
                                    value={keyword}
                                    onChange={(e) => setKeyword(e.target.value)}
                                />
                            </Grid>
                            <Grid item sm={6} md={4} xs={12}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Khóa học</InputLabel>
                                    <Select
                                        value={courseFilter}
                                        onChange={(e) => setCourseFilter(String(e.target.value))}
                                        label="Khóa học"
                                    >
                                        <MenuItem value="">Tất cả</MenuItem>
                                        {courses.map((c) => (
                                            <MenuItem key={c._id} value={c._id}>
                                                {c.title || c.name || c._id}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item sm={6} md={2} xs={12}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Loại</InputLabel>
                                    <Select value={typeFilter} label="Loại" onChange={(e) => setTypeFilter(String(e.target.value))}>
                                        {sessionTypeOptions.map((o) => (
                                            <MenuItem key={o.value || "all"} value={o.value}>
                                                {o.label}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item sm={6} md={2} xs={12}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Trạng thái</InputLabel>
                                    <Select value={statusFilter} label="Trạng thái" onChange={(e) => setStatusFilter(String(e.target.value))}>
                                        {sessionStatusOptions.map((o) => (
                                            <MenuItem key={o.value || "all"} value={o.value}>
                                                {o.label}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item sm={6} md={3} xs={12}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Sắp xếp theo</InputLabel>
                                    <Select value={sortBy} label="Sắp xếp theo" onChange={(e) => setSortBy(e.target.value as any)}>
                                        {sortByOptions.map((o) => (
                                            <MenuItem key={o.value} value={o.value}>
                                                {o.label}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item sm={6} md={3} xs={12}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Thứ tự</InputLabel>
                                    <Select value={sortOrder} label="Thứ tự" onChange={(e) => setSortOrder(e.target.value as any)}>
                                        <MenuItem value="desc">Mới nhất</MenuItem>
                                        <MenuItem value="asc">Cũ nhất</MenuItem>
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
                        onRowClick={(e: any) => handleShowDetail(e.id, e.row)}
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
                <Box sx={{ p: 3, textAlign: 'center', color: 'text.secondary' }}>
                    Chưa có bài học nào. Thử thay đổi bộ lọc hoặc tạo bài học mới.
                </Box>
            )}
            {width === "xs" && (
                <Drawer open={modeDrawer} onClose={toggleDrawer(false)}>
                    <Box role="presentation">
                        <SessionExtra />
                    </Box>
                </Drawer>
            )}
            <ModalSession onSuccess={() => setRefreshKey((k) => k + 1)} />
        </ManagementShell>
    );
}
