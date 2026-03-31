"use client";

import {
  GetCourses,
  createClass,
  deleteClass,
  getClasses,
  updateClass,
} from "@/api/class";
import { Request } from "@/api/request";
import { ModalActions } from "@/redux/modal";
import { PeopleActions } from "@/redux/people";
import AddIcon from "@mui/icons-material/Add";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  Grid,
  InputLabel,
  LinearProgress,
  MenuItem,
  Select,
  TextField,
  Typography
} from "@mui/material";
import { DataGrid, GridColDef } from "@mui/x-data-grid";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useHeaderAction } from "../_components/HeaderActionContext";
import { ManagementFilter } from "../_components/ManagementFilter";
import { ManagementShell } from "../_components/ManagementShell";
import { ManagementTableCard } from "../_components/ManagementTableCard";
import { StyleColumnGap10 } from "../style-mui";

const CLASS_STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Đang hoạt động",
  FINISHED: "Kết thúc",
  PENDING: "Chờ",
};

export interface ClassRow {
  id: string;
  _id: string;
  name: string;
  courseId: string;
  courseName?: string;
  teacherId: string | null;
  teacherName?: string;
  studentIds: string[];
  studentCount: number;
  status: string;
  createdAt?: string;
  updatedAt?: string;
}

export default function ClassMain() {
  const dispatch = useDispatch();
  const width = useSelector((state: any) => state.display.width);
  const modalPayload = useSelector((state: any) => state.modal.data);
  const selected = useSelector((state: any) => state.people.data) as ClassRow | null;

  const [rows, setRows] = useState<ClassRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);

  const [searchTerm, setSearchTerm] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [filterExpanded, setFilterExpanded] = useState(true);

  const [openModal, setOpenModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ClassRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [name, setName] = useState("");
  const [courseId, setCourseId] = useState("");
  const [teacherId, setTeacherId] = useState<string>("");
  const [studentIds, setStudentIds] = useState<string[]>([]);
  const [status, setStatus] = useState("ACTIVE");

  const [courses, setCourses] = useState<{ _id: string; name: string }[]>([]);
  const [instructors, setInstructors] = useState<{ _id: string; fullName: string; email?: string }[]>([]);
  const [students, setStudents] = useState<{ _id: string; fullName: string; email?: string }[]>([]);

  const resetForm = () => {
    setName("");
    setCourseId("");
    setTeacherId("");
    setStudentIds([]);
    setStatus("ACTIVE");
  };

  const openAdd = () => {
    resetForm();
    setEditingId(null);
    setOpenModal(true);
  };

  const openEdit = (row: ClassRow) => {
    setEditingId(row._id || row.id);
    setName(row.name ?? "");
    setCourseId(row.courseId ?? "");
    setTeacherId((row.teacherId as any) ?? "");
    setStudentIds(Array.isArray(row.studentIds) ? row.studentIds : []);
    setStatus(row.status ?? "ACTIVE");
    setOpenModal(true);
    dispatch(ModalActions.setModal(null));
  };

  const mapToRow = (c: any): ClassRow => ({
    id: c._id || c.id,
    _id: c._id || c.id,
    name: c.name ?? "",
    courseId: c.courseId ?? "",
    courseName: c.course?.name ?? "",
    teacherId: c.teacherId ?? null,
    teacherName: c.teacher?.fullName ?? "",
    studentIds: c.studentIds ?? [],
    studentCount: c.studentCount ?? (c.studentIds?.length ?? 0),
    status: c.status ?? "ACTIVE",
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  });

  const handleCloseModal = () => {
    setOpenModal(false);
    resetForm();
    setEditingId(null);
  };

  const loadClasses = useCallback(async () => {
    setLoading(true);
    try {
      const { list, total: t } = await getClasses({
        page: page + 1,
        limit: pageSize,
        search: searchTerm.trim() || undefined,
        courseId: courseFilter || undefined,
        status: statusFilter || undefined,
      });
      const mapped = (list || []).map(mapToRow);
      setRows(mapped);
      setTotal(t ?? mapped.length);
      if (mapped.length > 0 && !selected) {
        dispatch(PeopleActions.setPeople(mapped[0]));
      }
    } catch {
      setRows([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, searchTerm, courseFilter, statusFilter, dispatch]);

  useEffect(() => {
    loadClasses();
  }, [loadClasses]);

  const loadCoursesForFilter = useCallback(async () => {
    const { list } = await GetCourses(1, 200);
    setCourses(list ?? []);
  }, []);

  useEffect(() => {
    loadCoursesForFilter();
  }, [loadCoursesForFilter]);

  useEffect(() => {
    if (!modalPayload || typeof modalPayload !== "object" || !modalPayload.classMode) return;
    const mode = modalPayload.classMode as "edit" | "delete";
    if (!selected) return;
    if (mode === "edit") {
      openEdit(selected);
    } else if (mode === "delete") {
      setDeleteTarget(selected);
      setDeleteDialogOpen(true);
      dispatch(ModalActions.setModal(null));
    }
  }, [modalPayload, selected, dispatch]);

  const loadOptions = useCallback(async () => {
    try {
      const [coursesRes, instrRes, studRes] = await Promise.all([
        GetCourses(1, 200),
        Request.get("/dashboard/courses/available/instructors") as Promise<{ data?: any[] }>,
        Request.get("/dashboard/courses/available/students") as Promise<{ data?: any[] }>,
      ]);
      setCourses(coursesRes.list ?? []);
      setInstructors(Array.isArray(instrRes?.data) ? instrRes.data : []);
      setStudents(Array.isArray(studRes?.data) ? studRes.data : []);
    } catch {
      setCourses([]);
      setInstructors([]);
      setStudents([]);
    }
  }, []);

  useEffect(() => {
    if (openModal) loadOptions();
  }, [openModal, loadOptions]);

  const handleSave = async () => {
    if (!name.trim() || !courseId) return;
    setSaving(true);
    try {
      if (editingId) {
        await updateClass(editingId, {
          name: name.trim(),
          teacherId: teacherId || null,
          studentIds,
          status: status || "ACTIVE",
        });
      } else {
        await createClass({
          name: name.trim(),
          courseId,
          teacherId: teacherId || null,
          studentIds,
          status: status || "ACTIVE",
        });
      }
      handleCloseModal();
      loadClasses();
    } finally {
      setSaving(false);
    }
  };

  const handleCloseDeleteDialog = () => {
    setDeleteDialogOpen(false);
    setDeleteTarget(null);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteClass(deleteTarget.id);
      dispatch(PeopleActions.setPeople(null));
      loadClasses();
      handleCloseDeleteDialog();
    } catch {
      // ignore
    } finally {
      setDeleting(false);
    }
  };

  const columns: GridColDef[] = [
    { field: "name", headerName: "Tên lớp", flex: 1, minWidth: 160 },
    {
      field: "courseName",
      headerName: "Khóa học",
      width: 180,
      valueGetter: (p) => p.row.courseName ?? "—",
    },
    {
      field: "teacherName",
      headerName: "Giảng viên",
      width: 160,
      valueGetter: (p) => p.row.teacherName ?? "—",
    },
    {
      field: "studentCount",
      headerName: "Số học sinh",
      width: 110,
      type: "number",
    },
    {
      field: "status",
      headerName: "Trạng thái",
      width: 130,
      renderCell: (params) => (
        <Typography
          sx={{
            fontSize: 12,
            fontWeight: 600,
            color:
              params.value === "ACTIVE"
                ? "success.main"
                : params.value === "FINISHED"
                ? "text.secondary"
                : "info.main",
          }}
        >
          {CLASS_STATUS_LABELS[params.value as string] ?? params.value}
        </Typography>
      ),
    },
    {
      field: "createdAt",
      headerName: "Ngày tạo",
      width: 130,
      valueGetter: (p) =>
        p.row.createdAt ? new Date(p.row.createdAt).toLocaleDateString("vi-VN") : "",
    },
  ];

  const canSave = name.trim().length > 0 && courseId.length > 0;

  useHeaderAction({
    label: width !== "xs" ? "+ Lớp mới" : "CREATE",
    onClick: openAdd,
  });

  const courseOptions = useMemo(
    () => Array.from(new Set([...courses.map((c) => c._id), ...rows.map((r) => r.courseId).filter(Boolean)])),
    [courses, rows]
  );

  return (
    <ManagementShell
      filter={
        <ManagementFilter
          expanded={filterExpanded}
          onToggle={() => setFilterExpanded((e) => !e)}
          title="Thu gọn bộ lọc"
          fields={
            <>
              <Grid item xs={12} md={4}>
                <TextField
                  size="small"
                  fullWidth
                  label="Tìm kiếm"
                  placeholder="Tên lớp, tên khóa..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </Grid>
              <Grid item xs={12} sm={6} md={4}>
                <FormControl fullWidth size="small">
                  <InputLabel>Khóa học</InputLabel>
                  <Select
                    value={courseFilter}
                    label="Khóa học"
                    onChange={(e) => setCourseFilter(String(e.target.value))}
                  >
                    <MenuItem value="">Tất cả</MenuItem>
                    {courses.map((c) => (
                      <MenuItem key={c._id} value={c._id}>
                        {c.name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6} md={4}>
                <FormControl fullWidth size="small">
                  <InputLabel>Trạng thái</InputLabel>
                  <Select
                    value={statusFilter}
                    label="Trạng thái"
                    onChange={(e) => setStatusFilter(String(e.target.value))}
                  >
                    <MenuItem value="">Tất cả</MenuItem>
                    <MenuItem value="ACTIVE">Đang hoạt động</MenuItem>
                    <MenuItem value="FINISHED">Kết thúc</MenuItem>
                    <MenuItem value="PENDING">Chờ</MenuItem>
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
                setSearchTerm((s) => s.trim());
              }}
            >
              ÁP DỤNG BỘ LỌC
            </Button>
          }
        />
      }
    >
      {loading && rows.length === 0 ? (
        <LinearProgress />
      ) : (
        <ManagementTableCard>
          <DataGrid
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
            autoHeight
            onRowClick={(params) => {
              dispatch(PeopleActions.setPeople(params.row));
            }}
          />
        </ManagementTableCard>
      )}

      <Dialog open={openModal} onClose={handleCloseModal} maxWidth="sm" fullWidth>
        <DialogTitle>Thêm lớp</DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <StyleColumnGap10>
                <TextField
                  size="small"
                  label="Tên lớp"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  fullWidth
                  required
                />
              </StyleColumnGap10>
            </Grid>
            <Grid item xs={12}>
              <StyleColumnGap10>
                <FormControl fullWidth size="small" required>
                  <InputLabel>Khóa học</InputLabel>
                  <Select
                    label="Khóa học"
                    value={courseId}
                    onChange={(e) => setCourseId(String(e.target.value))}
                  >
                    <MenuItem value="">
                      <em>Chọn khóa học</em>
                    </MenuItem>
                    {courses.map((c) => (
                      <MenuItem key={c._id} value={c._id}>
                        {c.name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </StyleColumnGap10>
            </Grid>
            <Grid item xs={12}>
              <StyleColumnGap10>
                <FormControl fullWidth size="small">
                  <InputLabel>Giảng viên</InputLabel>
                  <Select
                    label="Giảng viên"
                    value={teacherId}
                    onChange={(e) => setTeacherId(String(e.target.value))}
                    displayEmpty
                  >
                    <MenuItem value="">
                      <em>Không chọn</em>
                    </MenuItem>
                    {instructors.map((u) => (
                      <MenuItem key={u._id} value={u._id}>
                        {u.fullName} {u.email ? `(${u.email})` : ""}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </StyleColumnGap10>
            </Grid>
            <Grid item xs={12}>
              <StyleColumnGap10>
                <FormControl fullWidth size="small">
                  <InputLabel>Học sinh</InputLabel>
                  <Select
                    label="Học sinh"
                    multiple
                    value={studentIds}
                    onChange={(e) => setStudentIds(Array.isArray(e.target.value) ? e.target.value : [])}
                    renderValue={(selected) =>
                      selected.length
                        ? `${selected.length} học sinh đã chọn`
                        : "Chọn học sinh"
                    }
                  >
                    {students.map((s) => (
                      <MenuItem key={s._id} value={s._id}>
                        {s.fullName} {s.email ? `(${s.email})` : ""}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </StyleColumnGap10>
            </Grid>
            <Grid item xs={12}>
              <StyleColumnGap10>
                <FormControl fullWidth size="small">
                  <InputLabel>Trạng thái</InputLabel>
                  <Select
                    label="Trạng thái"
                    value={status}
                    onChange={(e) => setStatus(String(e.target.value))}
                  >
                    <MenuItem value="ACTIVE">Đang hoạt động</MenuItem>
                    <MenuItem value="FINISHED">Kết thúc</MenuItem>
                    <MenuItem value="PENDING">Chờ</MenuItem>
                  </Select>
                </FormControl>
              </StyleColumnGap10>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseModal}>Huỷ</Button>
          <Button
            onClick={handleSave}
            disabled={!canSave || saving}
            startIcon={<AddIcon />}
          >
            {saving ? "Đang lưu..." : "Tạo mới"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={deleteDialogOpen} onClose={handleCloseDeleteDialog} maxWidth="xs" fullWidth>
        <DialogTitle>Xóa lớp</DialogTitle>
        <DialogContent>
          <Typography>
            Bạn chắc chắn muốn xóa lớp &quot;{deleteTarget?.name}&quot;? Hành động này không thể hoàn tác.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDeleteDialog}>Hủy</Button>
          <Button variant="contained" color="error" onClick={handleConfirmDelete} disabled={deleting}>
            {deleting ? "Đang xóa..." : "Xóa"}
          </Button>
        </DialogActions>
      </Dialog>
    </ManagementShell>
  );
} 
