"use client";
import HistoryIcon from "@mui/icons-material/History";
import { Box, Button, Drawer, FormControl, Grid, IconButton, InputLabel, LinearProgress, MenuItem, Select, TextField } from "@mui/material";
import { ModalActions } from "@/redux/modal";
import { DataGrid, GridColDef } from "@mui/x-data-grid";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Request } from "@/api/request";
import { PeopleActions } from "@/redux/people";
import { StyleBoxBtnHandle, StyleButtonCreate } from "../People/style-mui";
import { ManagementShell } from "../_components/ManagementShell";
import { ManagementFilter } from "../_components/ManagementFilter";
import { ManagementTableCard } from "../_components/ManagementTableCard";
import ExamExtra from "./extra";
import ExamAttemptHistoryDrawer from "./ExamAttemptHistoryDrawer";
import ModalExam from "./modal.exam";
import { StatusTag } from "../_components/StatusTag";
import { useHeaderAction } from "../_components/HeaderActionContext";

export default function ExamMain() {
    const dispatch = useDispatch();
    const openAddModal = () => dispatch(ModalActions.setModal({ examMode: "add" }));
    const width = useSelector((state: any) => state.display.width);
    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [pageSize, setPageSize] = useState(10);
    const [page, setPage] = useState(0);
    const [filterExpanded, setFilterExpanded] = useState(true);
    const [courseFilter, setCourseFilter] = useState('');
    const [visibilityFilter, setVisibilityFilter] = useState('');
    const [titleSearch, setTitleSearch] = useState('');
    const [studentFilter, setStudentFilter] = useState('');
    const [createdFrom, setCreatedFrom] = useState('');
    const [createdTo, setCreatedTo] = useState('');
    const [courses, setCourses] = useState<Array<{ _id: string; title?: string; name?: string }>>([]);
    const [students, setStudents] = useState<Array<{ _id: string; fullName?: string; email?: string }>>([]);
    const [filterVersion, setFilterVersion] = useState(0);
    const [modeDrawer, setModeDrawer] = useState(false);
    const [historyDrawerExamId, setHistoryDrawerExamId] = useState<string | null>(null);
    const [historyDrawerTitle, setHistoryDrawerTitle] = useState<string>("");

    const visibilityOptions = useMemo(() => ([
        { value: '', label: 'Tất cả' },
        { value: 'DRAFT', label: 'DRAFT' },
        { value: 'PUBLISHED', label: 'PUBLISHED' },
        { value: 'ARCHIVED', label: 'ARCHIVED' },
    ]), []);

    useEffect(() => {
        const loadCourses = async () => {
            try {
                const res = await Request.get('/dashboard/courses?page=1&limit=500');
                const list = (res?.data ?? res?.courses ?? []) as Array<{ _id: string; title?: string; name?: string }>;
                setCourses(Array.isArray(list) ? list : []);
            } catch {
                setCourses([]);
            }
        };
        loadCourses();
    }, []);

    useEffect(() => {
        const loadStudents = async () => {
            try {
                const res = (await Request.get('/dashboard/courses/available/students')) as any;
                const list = res?.data ?? res?.students ?? [];
                setStudents(Array.isArray(list) ? list : []);
            } catch {
                setStudents([]);
            }
        };
        loadStudents();
    }, []);

    const fetchExams = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (courseFilter) params.set('courseId', courseFilter);
            if (visibilityFilter) params.set('visibility', visibilityFilter);
            if (titleSearch.trim()) params.set('search', titleSearch.trim());
            if (studentFilter) params.set('studentId', studentFilter);
            if (createdFrom) params.set('createdFrom', createdFrom);
            if (createdTo) params.set('createdTo', createdTo);
            const res = await Request.get(`/exam?${params.toString()}`);
            const list = Array.isArray(res) ? res : (res?.data ?? []);

            const mapped = (Array.isArray(list) ? list : []).map((e: any) => ({
                id: e._id || e.id,
                title: e.title || '',
                courseId: e.courseId || '',
                durationMinutes: e?.config?.durationMinutes ?? 0,
                totalPoints: e.totalPoints ?? 0,
                visibility: e.visibility || 'DRAFT',
                updatedAt: e.updatedAt,
            }));
            setRows(mapped);
            if (mapped.length > 0) dispatch(PeopleActions.setPeople(mapped[0]));
        } catch {
            setRows([]);
        } finally {
            setLoading(false);
        }
    }, [courseFilter, visibilityFilter, titleSearch, studentFilter, createdFrom, createdTo, dispatch]);

    useEffect(() => {
        fetchExams();
    }, [fetchExams, filterVersion]);

    const pagedRows = useMemo(() => {
        const start = page * pageSize;
        return rows.slice(start, start + pageSize);
    }, [rows, page, pageSize]);

    const courseTitleById = useMemo(() => {
        const m = new Map<string, string>();
        for (const c of courses) {
            if (!c?._id) continue;
            m.set(c._id, c.title || c.name || c._id);
        }
        return m;
    }, [courses]);

    const columns: GridColDef[] = [
        { field: 'title', headerName: 'Bài kiểm tra', flex: 1, minWidth: 180 },
        {
            field: 'courseId',
            headerName: 'Khoá học',
            width: 180,
            renderCell: (p) => courseTitleById.get(String(p.value)) ?? String(p.value ?? '-'),
        },
        { field: 'durationMinutes', headerName: 'Thời lượng (phút)', width: 140 },
        { field: 'totalPoints', headerName: 'Điểm tối đa', width: 110 },
        { field: 'visibility', headerName: 'Trạng thái', width: 130, renderCell: (p) => <StatusTag value={p.value} /> },
        {
            field: 'actions',
            headerName: 'Lịch sử',
            width: 56,
            sortable: false,
            filterable: false,
            renderCell: (params) => (
                <Box onClick={(e) => e.stopPropagation()}>
                    <IconButton
                        size="small"
                        aria-label="Xem lịch sử"
                        onClick={() => {
                            setHistoryDrawerExamId(params.row.id);
                            setHistoryDrawerTitle(params.row.title ?? "");
                        }}
                    >
                        <HistoryIcon fontSize="small" />
                    </IconButton>
                </Box>
            ),
        },
    ];

    const handleShowDetail = async (id: string, row?: any) => {
        setModeDrawer(true);
        const base = row ?? rows.find((r) => r.id === id);
        if (!base) return;
        try {
            const detail = await Request.get(`/exam/${base.id}`);
            const merged = { ...base, ...(detail ?? {}), id: base.id };
            dispatch(PeopleActions.setPeople(merged));
        } catch {
            dispatch(PeopleActions.setPeople(base));
        }
    };

    useHeaderAction({
        label: width !== "xs" ? "+ Bài thi mới" : "CREATE",
        onClick: openAddModal,
        disabled: false,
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
                                    size="small"
                                    fullWidth
                                    label="Tên bài thi"
                                    placeholder="Tìm theo tên..."
                                    value={titleSearch}
                                    onChange={(e) => setTitleSearch(e.target.value)}
                                />
                            </Grid>
                            <Grid item sm={6} md={4} xs={12}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Khoá học</InputLabel>
                                    <Select value={courseFilter} label="Khoá học" onChange={(e) => setCourseFilter(String(e.target.value))}>
                                        <MenuItem value="">Tất cả</MenuItem>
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
                                    <InputLabel>Trạng thái</InputLabel>
                                    <Select value={visibilityFilter} label="Trạng thái" onChange={(e) => setVisibilityFilter(String(e.target.value))}>
                                        {visibilityOptions.map((o) => (
                                            <MenuItem key={o.value || 'all'} value={o.value}>{o.label}</MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item sm={6} md={4} xs={12}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Học sinh</InputLabel>
                                    <Select value={studentFilter} label="Học sinh" onChange={(e) => setStudentFilter(String(e.target.value))}>
                                        <MenuItem value="">Tất cả</MenuItem>
                                        {students.map((s) => (
                                            <MenuItem key={s._id} value={s._id}>
                                                {s.fullName || s.email || s._id}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item sm={6} md={4} xs={12}>
                                <TextField
                                    size="small"
                                    fullWidth
                                    label="Từ ngày"
                                    type="date"
                                    value={createdFrom}
                                    onChange={(e) => setCreatedFrom(e.target.value)}
                                    InputLabelProps={{ shrink: true }}
                                />
                            </Grid>
                            <Grid item sm={6} md={4} xs={12}>
                                <TextField
                                    size="small"
                                    fullWidth
                                    label="Đến ngày"
                                    type="date"
                                    value={createdTo}
                                    onChange={(e) => setCreatedTo(e.target.value)}
                                    InputLabelProps={{ shrink: true }}
                                />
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
                        rows={pagedRows}
                        columns={columns}
                        rowCount={rows.length}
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
                <Box sx={{ p: 3, textAlign: "center", color: "text.secondary" }}>Chưa có bài thi nào.</Box>
            )}

            {width === "xs" && (
                <Drawer open={modeDrawer} onClose={() => setModeDrawer(false)}>
                    <Box role="presentation">
                        <ExamExtra />
                    </Box>
                </Drawer>
            )}

            <ExamAttemptHistoryDrawer
                examId={historyDrawerExamId ?? ""}
                examTitle={historyDrawerTitle}
                open={Boolean(historyDrawerExamId)}
                onClose={() => { setHistoryDrawerExamId(null); setHistoryDrawerTitle(""); }}
            />
            <ModalExam onSuccess={() => setFilterVersion((v) => v + 1)} />
        </ManagementShell>
    );
}
