"use client";

import dynamic from "next/dynamic";
import "react-quill/dist/quill.snow.css";

const ReactQuill = dynamic(() => import("react-quill"), { ssr: false });

import {
  getClass,
  getClassAttendances,
  getClassSessions,
  getSessionNote,
  updateClass,
  updateClassAttendance,
  updateSessionNote,
} from "@/api/class";
import { Request } from "@/api/request";
import { ModalActions } from "@/redux/modal";
import { PeopleActions } from "@/redux/people";
import AddIcon from "@mui/icons-material/Add";
import AddBoxOutlinedIcon from "@mui/icons-material/AddBoxOutlined";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import CancelOutlinedIcon from "@mui/icons-material/CancelOutlined";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import EventBusyIcon from "@mui/icons-material/EventBusy";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import FlashOnIcon from "@mui/icons-material/FlashOn";
import PersonIcon from "@mui/icons-material/Person";
import RefreshIcon from "@mui/icons-material/Refresh";
import SaveIcon from "@mui/icons-material/Save";
import ScheduleIcon from "@mui/icons-material/Schedule";
import ViewListIcon from "@mui/icons-material/ViewList";
import ViewModuleIcon from "@mui/icons-material/ViewModule";
import VisibilityIcon from "@mui/icons-material/Visibility";
import TabContext from "@mui/lab/TabContext";
import TabList from "@mui/lab/TabList";
import TabPanel from "@mui/lab/TabPanel";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Autocomplete,
  Avatar,
  Box,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  FormLabel,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Radio,
  RadioGroup,
  Select,
  Snackbar,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import LinearProgress from "@mui/material/LinearProgress";
import Tab from "@mui/material/Tab";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { TimePicker } from "@mui/x-date-pickers/TimePicker";
import dayjs, { Dayjs } from "dayjs";
import { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  StyleBoxBtn,
  StyleBoxContact,
  StyleBoxContent,
  StyleBtnDelete,
  StyleBtnEdit,
  StyleMainContent,
  StyleTitleContent,
  StyleTitleDetailStu,
} from "../People/style-mui";
import { DetailPanel } from "../_components/DetailPanel";
import { StyleColumnGap10 } from "../style-mui";
import type { ClassRow } from "./main";
import { StyleDrawer, StyleTapClass } from "./style-mui";

const NOTE_EDITOR_MODULES = { toolbar: [["bold", "italic", "underline"]] };
const NOTE_EDITOR_STYLE = { minHeight: 120, marginBottom: 0 };

const CLASS_STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Đang hoạt động",
  FINISHED: "Kết thúc",
  PENDING: "Chờ",
};

const NOTE_CRITERIA = [
  { key: "knowledge", label: "Kiến thức trên lớp" },
  { key: "attitude", label: "Thái độ học tập trên lớp" },
  { key: "communication", label: "Kỹ năng giao tiếp, hợp tác" },
  { key: "problemSolving", label: "Kỹ năng giải quyết vấn đề" },
  { key: "creativity", label: "Kỹ năng sáng tạo" },
] as const;

interface SessionItem {
  _id: string;
  title: string;
  sessionNumber: number;
  order: number;
}

type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE" | "EXCUSED" | "NOT_MARKED";

interface ClassDetail {
  _id: string;
  name: string;
  courseId: string;
  course?: { name: string };
  teacherId: string | null;
  teacher?: { fullName: string };
  studentIds: string[];
  students?: Array<{ _id: string; fullName: string; email?: string }>;
  status: string;
  scheduleFrequency?: string;
  totalSessions?: number;
  scheduleSlots?: Array<{ date: string; timeStart: string; timeEnd: string; teacherId?: string | null; mentorId?: string | null }>;
  enrollments?: Array<{ userId: string; enrolledAt: string }>;
  createdAt?: string;
  updatedAt?: string;
}

export interface ScheduleSlot {
  id: string;
  date: string;
  timeStart: string;
  timeEnd: string;
  teacherId?: string | null;
  mentorId?: string | null;
}

export default function ClassExtra() {
  const dispatch = useDispatch();
  const data = useSelector((state: any) => state.people.data) as ClassRow | null;
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [tabValue, setTabValue] = useState("1");
  const [detail, setDetail] = useState<ClassDetail | null>(null);
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [attendanceBySession, setAttendanceBySession] = useState<Record<string, { userId: string; status: AttendanceStatus }[]>>({});
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [savingSessionId, setSavingSessionId] = useState<string | null>(null);
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);
  const [expandedNoteSessionId, setExpandedNoteSessionId] = useState<string | null>(null);
  const [noteBySession, setNoteBySession] = useState<Record<string, { sessionContent: string; homework: string; studentComments: { userId: string; comment: string }[] }>>({});
  const [noteLoadingSessionId, setNoteLoadingSessionId] = useState<string | null>(null);
  const [noteSavingSessionId, setNoteSavingSessionId] = useState<string | null>(null);
  const [selectedNoteSessionId, setSelectedNoteSessionId] = useState<string | null>(null);
  const [noteStudentModalOpen, setNoteStudentModalOpen] = useState(false);
  const [noteStudentModalUserId, setNoteStudentModalUserId] = useState<string | null>(null);
  const [noteStudentModalUserName, setNoteStudentModalUserName] = useState<string>("");
  const [noteStudentModalSessionId, setNoteStudentModalSessionId] = useState<string | null>(null);
  const [studentReviewGeneral, setStudentReviewGeneral] = useState("");
  const [studentReviewAutoApprove, setStudentReviewAutoApprove] = useState(true);
  const [studentReviewCriteria, setStudentReviewCriteria] = useState<Record<string, { rating: number; comment: string }>>({});

  const [formName, setFormName] = useState("");
  const [formTeacherId, setFormTeacherId] = useState("");
  const [formStudentIds, setFormStudentIds] = useState<string[]>([]);
  const [formStatus, setFormStatus] = useState("ACTIVE");
  const [formSaving, setFormSaving] = useState(false);
  const [instructors, setInstructors] = useState<{ _id: string; fullName: string; email?: string }[]>([]);
  const [students, setStudents] = useState<{ _id: string; fullName: string; email?: string }[]>([]);

  const [scheduleFrequency, setScheduleFrequency] = useState<"1" | "2" | "3">("1");
  const [totalSessions, setTotalSessions] = useState<number>(14);
  const [scheduleSlots, setScheduleSlots] = useState<ScheduleSlot[]>([]);
  const [newSlotDate, setNewSlotDate] = useState<Dayjs | null>(dayjs());
  const [newSlotTimeStart, setNewSlotTimeStart] = useState<Dayjs | null>(dayjs().hour(8).minute(0));
  const [newSlotTimeEnd, setNewSlotTimeEnd] = useState<Dayjs | null>(dayjs().hour(10).minute(0));
  const [scheduleSaving, setScheduleSaving] = useState(false);
  const [scheduleSnackbar, setScheduleSnackbar] = useState<{ open: boolean; message: string; severity?: "success" | "error" }>({ open: false, message: "" });
  const [scheduleGeneralOpen, setScheduleGeneralOpen] = useState(true);
  const [scheduleCalendarOpen, setScheduleCalendarOpen] = useState(true);
  const [autoNotifySchedule, setAutoNotifySchedule] = useState(false);
  const [selectedSlotIds, setSelectedSlotIds] = useState<string[]>([]);
  const [scheduleViewMode, setScheduleViewMode] = useState<"list" | "calendar">("list");
  const [calendarMonth, setCalendarMonth] = useState<Dayjs>(() => dayjs().startOf("month"));
  const [instructorSaving, setInstructorSaving] = useState(false);
  const [instructorSnackbar, setInstructorSnackbar] = useState<{ open: boolean; message: string; severity?: "success" | "error" }>({ open: false, message: "" });
  const [instructorDefaultOpen, setInstructorDefaultOpen] = useState(true);
  const [enrollmentDates, setEnrollmentDates] = useState<Record<string, string>>({});
  const [enrollmentSaving, setEnrollmentSaving] = useState(false);
  const [enrollmentSnackbar, setEnrollmentSnackbar] = useState<{ open: boolean; message: string; severity?: "success" | "error" }>({ open: false, message: "" });

  const SCHEDULE_STORAGE_KEY = "class-schedule";

  const loadDetail = useCallback(async (classId: string) => {
    const d = await getClass(classId);
    setDetail(d ?? null);
  }, []);

  const loadSessions = useCallback(async (classId: string) => {
    setSessionsLoading(true);
    try {
      const list = await getClassSessions(classId);
      setSessions(Array.isArray(list) ? list : []);
    } catch {
      setSessions([]);
    } finally {
      setSessionsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (data?.id) {
      loadDetail(data.id);
      loadSessions(data.id);
    } else {
      setDetail(null);
      setSessions([]);
    }
  }, [data?.id, loadDetail, loadSessions]);

  useEffect(() => {
    if (detail || data) {
      setFormName(data?.name ?? detail?.name ?? "");
      setFormTeacherId(data?.teacherId ?? detail?.teacherId ?? "");
      setFormStudentIds(data?.studentIds ?? detail?.studentIds ?? []);
      setFormStatus(data?.status ?? detail?.status ?? "ACTIVE");
    }
  }, [detail, data]);

  useEffect(() => {
    if (detail) {
      setScheduleFrequency((detail.scheduleFrequency as "1" | "2" | "3") || "1");
      // Ưu tiên số buổi của khóa học (sessions); lớp mới sẽ tự nhận đúng totalSessions từ course
      setTotalSessions(sessions.length > 0 ? sessions.length : (detail.totalSessions ?? 14));
      const slots = detail.scheduleSlots ?? [];
      setScheduleSlots(
        slots.map((s, i) => ({
          id: `slot-${i}-${s.date}-${s.timeStart}`,
          date: s.date,
          timeStart: s.timeStart,
          timeEnd: s.timeEnd,
          teacherId: (s as any).teacherId ?? null,
          mentorId: (s as any).mentorId ?? null,
        }))
      );
      const next: Record<string, string> = {};
      (detail.enrollments ?? []).forEach((e) => {
        next[e.userId] = e.enrolledAt || "";
      });
      detail.students?.forEach((s) => {
        if (!next[s._id]) next[s._id] = new Date().toISOString().slice(0, 10);
      });
      setEnrollmentDates(next);
    }
  }, [detail, sessions.length]);

  const loadFormOptions = useCallback(async () => {
    try {
      const [instrRes, studRes] = await Promise.all([
        Request.get("/dashboard/courses/available/instructors") as Promise<{ data?: any[] }>,
        Request.get("/dashboard/courses/available/students") as Promise<{ data?: any[] }>,
      ]);
      setInstructors(Array.isArray(instrRes?.data) ? instrRes.data : []);
      setStudents(Array.isArray(studRes?.data) ? studRes.data : []);
    } catch {
      setInstructors([]);
      setStudents([]);
    }
  }, []);

  useEffect(() => {
    if (drawerOpen) loadFormOptions();
  }, [drawerOpen, loadFormOptions]);

  const handleSaveInfo = async () => {
    if (!data?.id || !formName.trim()) return;
    setFormSaving(true);
    try {
      const updated = await updateClass(data.id, {
        name: formName.trim(),
        teacherId: formTeacherId || null,
        studentIds: formStudentIds,
        status: formStatus,
      });
      await loadDetail(data.id);
      if (updated) {
        const row: ClassRow = {
          id: updated._id,
          _id: updated._id,
          name: updated.name,
          courseId: updated.courseId ?? data.courseId,
          courseName: updated.course?.name ?? data.courseName,
          teacherId: updated.teacherId ?? null,
          teacherName: updated.teacher?.fullName,
          studentIds: updated.studentIds ?? [],
          studentCount: (updated.students ?? updated.studentIds ?? []).length,
          status: updated.status ?? "ACTIVE",
          createdAt: updated.createdAt,
          updatedAt: updated.updatedAt,
        };
        dispatch(PeopleActions.setPeople(row));
      }
    } finally {
      setFormSaving(false);
    }
  };

  useEffect(() => {
    if (tabValue === "8" && sessions.length > 0 && selectedNoteSessionId === null) {
      const firstWithAttendance = sessions.find((s) => (attendanceBySession[s._id] ?? []).some((r) => r.status !== "NOT_MARKED"));
      setSelectedNoteSessionId((firstWithAttendance ?? sessions[0])._id);
    }
  }, [tabValue, sessions, attendanceBySession, selectedNoteSessionId]);

  useEffect(() => {
    if (tabValue === "8" && selectedNoteSessionId && data?.id) loadNoteForSession(selectedNoteSessionId);
  }, [tabValue, selectedNoteSessionId, data?.id]);

  useEffect(() => {
    if ((tabValue !== "7" && tabValue !== "8") || !data?.id || !sessions.length) return;
    const studentIds = detail?.students?.map((s) => s._id) ?? [];
    const teacherId = detail?.teacherId ?? null;
    if (!detail?.students?.length && !teacherId) return;
    setAttendanceLoading(true);
    getClassAttendances(data.id)
      .then((list: { sessionId: string; records: { userId: string; status: string }[] }[]) => {
        const bySession: Record<string, { userId: string; status: AttendanceStatus }[]> = {};
        sessions.forEach((sess) => {
          const att = list.find((a) => a.sessionId === sess._id);
          const existingByUser = (att?.records ?? []).reduce(
            (acc: Record<string, AttendanceStatus>, r: any) => {
              acc[r.userId] = (r.status as AttendanceStatus) || "NOT_MARKED";
              return acc;
            },
            {}
          );
          const records: { userId: string; status: AttendanceStatus }[] = [];
          if (teacherId) {
            records.push({ userId: teacherId, status: existingByUser[teacherId] || "NOT_MARKED" });
          }
          studentIds.forEach((userId) => {
            records.push({ userId, status: existingByUser[userId] || "NOT_MARKED" });
          });
          bySession[sess._id] = records;
        });
        setAttendanceBySession(bySession);
      })
      .finally(() => setAttendanceLoading(false));
  }, [tabValue, data?.id, detail?.students, detail?.teacherId, sessions]);

  const setRecordStatus = (sessionId: string, userId: string, status: AttendanceStatus) => {
    setAttendanceBySession((prev) => {
      const list = prev[sessionId] ?? [];
      return {
        ...prev,
        [sessionId]: list.map((r) => (r.userId === userId ? { ...r, status } : r)),
      };
    });
  };

  const handleSaveAttendance = async (sessionId: string) => {
    if (!data?.id) return;
    const records = attendanceBySession[sessionId] ?? [];
    setSavingSessionId(sessionId);
    try {
      await updateClassAttendance(data.id, sessionId, records as { userId: string; status: "PRESENT" | "ABSENT" | "LATE" | "EXCUSED" | "NOT_MARKED" }[]);
      const list = await getClassAttendances(data.id);
      setAttendanceBySession((prev) => {
        const next = { ...prev };
        const att = list.find((a: any) => a.sessionId === sessionId);
        if (att) next[sessionId] = (att.records || []).map((r: any) => ({ userId: r.userId, status: (r.status as AttendanceStatus) || "NOT_MARKED" }));
        return next;
      });
    } finally {
      setSavingSessionId(null);
    }
  };

  const getStudentName = (userId: string) => {
    if (!userId) return "";
    const students = detail?.students ?? [];
    const s = students.find((x: any) => String(x._id) === String(userId));
    return (s?.fullName ?? (s as any)?.name) || userId;
  };

  /** Buổi tại index đã qua giờ chưa (dựa trên lịch lớp). Chưa có lịch = chưa đến. */
  const isSessionPast = (sessionIndex: number): boolean => {
    const slots = detail?.scheduleSlots ?? [];
    const slot = slots[sessionIndex];
    if (!slot?.date || !slot?.timeEnd) return false;
    const endAt = dayjs(`${slot.date} ${slot.timeEnd}`);
    return dayjs().isAfter(endAt);
  };

  const toggleSessionSổ = (sessionId: string) => {
    setExpandedSessionId((prev) => (prev === sessionId ? null : sessionId));
  };

  const loadNoteForSession = async (sessionId: string) => {
    if (!data?.id || noteBySession[sessionId]) return;
    setNoteLoadingSessionId(sessionId);
    try {
      const note = await getSessionNote(data.id, sessionId);
      const records = attendanceBySession[sessionId] ?? [];
      const presentUserIds = records.filter((r) => r.status === "PRESENT" || r.status === "LATE").map((r) => r.userId);
      const mergedComments = presentUserIds.map((uid) => note.studentComments.find((c: { userId: string; comment: string }) => c.userId === uid) || { userId: uid, comment: "" });
      setNoteBySession((prev) => ({
        ...prev,
        [sessionId]: { ...note, studentComments: mergedComments },
      }));
    } finally {
      setNoteLoadingSessionId(null);
    }
  };

  const toggleNoteSession = async (sessionId: string) => {
    if (expandedNoteSessionId === sessionId) {
      setExpandedNoteSessionId(null);
      return;
    }
    setExpandedNoteSessionId(sessionId);
    await loadNoteForSession(sessionId);
  };

  const setNoteSessionContent = (sessionId: string, value: string) => {
    setNoteBySession((prev) => ({
      ...prev,
      [sessionId]: { ...(prev[sessionId] || { sessionContent: "", homework: "", studentComments: [] }), sessionContent: value },
    }));
  };
  const setNoteHomework = (sessionId: string, value: string) => {
    setNoteBySession((prev) => ({
      ...prev,
      [sessionId]: { ...(prev[sessionId] || { sessionContent: "", homework: "", studentComments: [] }), homework: value },
    }));
  };
  const setNoteStudentComment = (sessionId: string, userId: string, value: string) => {
    setNoteBySession((prev) => {
      const cur = prev[sessionId] || { sessionContent: "", homework: "", studentComments: [] };
      const comments = [...cur.studentComments];
      const idx = comments.findIndex((c) => c.userId === userId);
      if (idx >= 0) comments[idx] = { ...comments[idx], comment: value };
      else comments.push({ userId, comment: value });
      return { ...prev, [sessionId]: { ...cur, studentComments: comments } };
    });
  };

  const getNoteComment = (sessionId: string, userId: string): string => {
    const note = noteBySession[sessionId];
    if (!note) return "";
    return note.studentComments.find((c) => c.userId === userId)?.comment ?? "";
  };

  const openNoteStudentModal = (sessionId: string, userId: string, studentName?: string) => {
    setNoteStudentModalSessionId(sessionId);
    setNoteStudentModalUserId(userId);
    setNoteStudentModalUserName(studentName ?? (getStudentName(userId) || "Học viên"));
    setNoteStudentModalOpen(true);
    const raw = getNoteComment(sessionId, userId);
    let general = "";
    let autoApprove = true;
    let criteria: Record<string, { rating: number; comment: string }> = {};
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        general = typeof parsed.generalReview === "string" ? parsed.generalReview : "";
        autoApprove = parsed.autoApprove !== false;
        if (parsed.criteria && typeof parsed.criteria === "object") criteria = parsed.criteria;
      }
    } catch {
      if (raw) general = raw;
    }
    NOTE_CRITERIA.forEach((c) => {
      if (!(c.key in criteria)) criteria[c.key] = { rating: 0, comment: "" };
    });
    setStudentReviewGeneral(general);
    setStudentReviewAutoApprove(autoApprove);
    setStudentReviewCriteria(criteria);
  };

  const closeNoteStudentModal = () => {
    setNoteStudentModalOpen(false);
    setNoteStudentModalUserId(null);
    setNoteStudentModalUserName("");
    setNoteStudentModalSessionId(null);
    setStudentReviewGeneral("");
    setStudentReviewCriteria({});
  };

  const saveNoteStudentModal = async () => {
    if (!noteStudentModalSessionId || !noteStudentModalUserId) return;
    const payload = {
      generalReview: studentReviewGeneral,
      autoApprove: studentReviewAutoApprove,
      criteria: studentReviewCriteria,
    };
    const sessionId = noteStudentModalSessionId;
    const userId = noteStudentModalUserId;
    const prev = noteBySession[sessionId] || { sessionContent: "", homework: "", studentComments: [] };
    const comments = [...prev.studentComments];
    const idx = comments.findIndex((c) => c.userId === userId);
    const commentValue = JSON.stringify(payload);
    if (idx >= 0) comments[idx] = { ...comments[idx], comment: commentValue };
    else comments.push({ userId, comment: commentValue });
    const nextNote = { ...prev, studentComments: comments };
    setNoteBySession((prevMap) => ({ ...prevMap, [sessionId]: nextNote }));
    closeNoteStudentModal();
    await handleSaveSessionNote(sessionId, nextNote);
  };

  const handleSaveSessionNote = async (
    sessionId: string,
    overrideNote?: { sessionContent: string; homework: string; studentComments: { userId: string; comment: string }[] },
  ) => {
    if (!data?.id) return;
    const note = overrideNote ?? noteBySession[sessionId];
    if (!note) return;
    const records = attendanceBySession[sessionId] ?? [];
    const presentUserIds = records.filter((r) => r.status === "PRESENT" || r.status === "LATE").map((r) => r.userId);
    const studentComments = presentUserIds.map((userId) => ({
      userId,
      comment: note.studentComments.find((c) => c.userId === userId)?.comment ?? "",
    }));
    setNoteSavingSessionId(sessionId);
    try {
      const updated = await updateSessionNote(data.id, sessionId, {
        sessionContent: note.sessionContent,
        homework: note.homework,
        studentComments,
      });
      setNoteBySession((prev) => ({ ...prev, [sessionId]: updated }));
    } finally {
      setNoteSavingSessionId(null);
    }
  };

  const handleTabChange = (_: React.SyntheticEvent, newValue: string) => {
    setTabValue(newValue);
  };

  const handleAddScheduleSlot = () => {
    if (scheduleSlots.length >= totalSessions) {
      setScheduleSnackbar({
        open: true,
        message: `Đã đủ số buổi quy định (tối đa ${totalSessions} buổi). Chỉnh ở Cài đặt chung > No. sessions nếu cần.`,
        severity: "error",
      });
      return;
    }
    const prev = scheduleSlots;
    let date: Dayjs;
    let timeStart: Dayjs;
    let timeEnd: Dayjs;
    if (prev.length > 0) {
      const last = prev[prev.length - 1];
      date = dayjs(last.date).add(7, "day");
      timeStart = dayjs(`2000-01-01 ${last.timeStart}`);
      timeEnd = dayjs(`2000-01-01 ${last.timeEnd}`);
    } else {
      date = newSlotDate ?? dayjs();
      timeStart = newSlotTimeStart ?? dayjs().hour(8).minute(0);
      timeEnd = newSlotTimeEnd ?? dayjs().hour(10).minute(0);
    }
    setScheduleSlots((p) => [
      ...p,
      {
        id: `slot-${Date.now()}`,
        date: date.format("YYYY-MM-DD"),
        timeStart: timeStart.format("HH:mm"),
        timeEnd: timeEnd.format("HH:mm"),
      },
    ]);
  };

  const setSlotTeacher = (slotId: string, teacherId: string | null) => {
    setScheduleSlots((prev) =>
      prev.map((s) => (s.id === slotId ? { ...s, teacherId: teacherId || null } : s))
    );
  };

  const setSlotMentor = (slotId: string, mentorId: string | null) => {
    setScheduleSlots((prev) =>
      prev.map((s) => (s.id === slotId ? { ...s, mentorId: mentorId || null } : s))
    );
  };

  const handleRemoveScheduleSlot = (id: string) => {
    setScheduleSlots((prev) => prev.filter((s) => s.id !== id));
    setSelectedSlotIds((prev) => prev.filter((sid) => sid !== id));
  };

  const setSlotDate = (slotId: string, dateStr: string) => {
    setScheduleSlots((prev) => prev.map((s) => (s.id === slotId ? { ...s, date: dateStr } : s)));
  };
  const setSlotTimeStart = (slotId: string, timeStr: string) => {
    setScheduleSlots((prev) => prev.map((s) => (s.id === slotId ? { ...s, timeStart: timeStr } : s)));
  };
  const setSlotTimeEnd = (slotId: string, timeStr: string) => {
    setScheduleSlots((prev) => prev.map((s) => (s.id === slotId ? { ...s, timeEnd: timeStr } : s)));
  };

  const toggleSlotSelection = (slotId: string) => {
    setSelectedSlotIds((prev) => (prev.includes(slotId) ? prev.filter((id) => id !== slotId) : [...prev, slotId]));
  };
  const selectAllSlots = () => {
    setSelectedSlotIds(scheduleSlots.map((s) => s.id));
  };
  const clearSlotSelection = () => setSelectedSlotIds([]);
  const deleteSelectedSlots = () => {
    setScheduleSlots((prev) => prev.filter((s) => !selectedSlotIds.includes(s.id)));
    setSelectedSlotIds([]);
  };

  const handleRefreshNoSessions = () => {
    setTotalSessions(14);
  };

  const handleSaveSchedule = async () => {
    if (!data?.id) return;
    setScheduleSaving(true);
    try {
      await updateClass(data.id, {
        scheduleFrequency,
        totalSessions,
        scheduleSlots: scheduleSlots.map((s) => ({
          date: s.date,
          timeStart: s.timeStart,
          timeEnd: s.timeEnd,
          teacherId: s.teacherId || null,
          mentorId: s.mentorId || null,
        })),
      });
      await loadDetail(data.id);
      setScheduleSnackbar({ open: true, message: "Đã lưu lịch học." });
    } catch {
      setScheduleSnackbar({ open: true, message: "Lưu lịch thất bại." });
    } finally {
      setScheduleSaving(false);
    }
  };

  const handleSaveInstructors = async () => {
    if (!data?.id) return;
    setInstructorSaving(true);
    try {
      await updateClass(data.id, {
        teacherId: formTeacherId || null,
        scheduleSlots: scheduleSlots.map((s) => ({
          date: s.date,
          timeStart: s.timeStart,
          timeEnd: s.timeEnd,
          teacherId: s.teacherId ?? null,
          mentorId: s.mentorId ?? null,
        })),
      });
      await loadDetail(data.id);
      setInstructorSnackbar({ open: true, message: "Đã lưu phân công giảng viên." });
    } catch {
      setInstructorSnackbar({ open: true, message: "Lưu phân công thất bại.", severity: "error" });
    } finally {
      setInstructorSaving(false);
    }
  };

  const getDefaultInstructorLabel = () => {
    if (!formTeacherId) return "Theo mặc định (chưa chọn)";
    const name = instructors.find((i) => i._id === formTeacherId)?.fullName;
    return name ? `Theo mặc định (${name})` : "Theo mặc định";
  };
  const defaultInstructorOption = { _id: "", fullName: getDefaultInstructorLabel() };
  const instructorOptionsForSlots = [
    defaultInstructorOption,
    ...instructors.map((i) => ({ _id: i._id, fullName: i.fullName })),
  ];
  const getSlotInstructorValue = (slot: ScheduleSlot) => {
    const id = slot.teacherId ?? formTeacherId ?? "";
    if (!id) return defaultInstructorOption;
    return instructorOptionsForSlots.find((o) => o._id === id) ?? defaultInstructorOption;
  };

  const setEnrollmentDate = (userId: string, value: string) => {
    setEnrollmentDates((prev) => ({ ...prev, [userId]: value }));
  };

  const handleSaveEnrollments = async () => {
    if (!data?.id || !detail?.students) return;
    setEnrollmentSaving(true);
    try {
      const enrollments = detail.students.map((s) => ({
        userId: s._id,
        enrolledAt: enrollmentDates[s._id] || new Date().toISOString(),
      }));
      await updateClass(data.id, { enrollments });
      await loadDetail(data.id);
      setEnrollmentSnackbar({ open: true, message: "Đã lưu thời gian nhập học." });
    } catch {
      setEnrollmentSnackbar({ open: true, message: "Lưu thất bại.", severity: "error" });
    } finally {
      setEnrollmentSaving(false);
    }
  };

  const statusLabel = data ? (CLASS_STATUS_LABELS[data.status] ?? data.status) : "";

  if (!data) {
    return (
      <Box sx={{ p: 2 }}>
        <Typography sx={{ fontWeight: 600, mb: 1 }}>Chi tiết lớp</Typography>
        <Typography color="text.secondary">Chọn một lớp để xem chi tiết.</Typography>
      </Box>
    );
  }

  return (
    <>
      <DetailPanel
        title={<StyleTitleDetailStu>Chi tiết lớp</StyleTitleDetailStu>}
        actions={
          <StyleBoxBtn>
            <StyleBtnEdit
              variant="outlined"
              size="small"
              onClick={() => setDrawerOpen(true)}
              startIcon={<VisibilityIcon fontSize="small" />}
            >
              SHOW
            </StyleBtnEdit>
            <StyleBtnDelete
              variant="outlined"
              size="small"
              onClick={() => dispatch(ModalActions.setModal({ classMode: "delete" }))}
              startIcon={<DeleteOutlineIcon fontSize="small" />}
            >
              XÓA
            </StyleBtnDelete>
          </StyleBoxBtn>
        }
      >
        <StyleBoxContact>
          <StyleBoxContent>
            <StyleTitleContent>Tên lớp</StyleTitleContent>
            <StyleMainContent color="rgb(35,50,85,0.9)">{data.name}</StyleMainContent>
          </StyleBoxContent>
          <StyleBoxContent>
            <StyleTitleContent>Khóa học</StyleTitleContent>
            <StyleMainContent color="rgb(35,50,85,0.9)">{data.courseName ?? detail?.course?.name ?? "—"}</StyleMainContent>
          </StyleBoxContent>
          <StyleBoxContent>
            <StyleTitleContent>Giảng viên</StyleTitleContent>
            <StyleMainContent color="rgb(35,50,85,0.9)">{data.teacherName ?? detail?.teacher?.fullName ?? "—"}</StyleMainContent>
          </StyleBoxContent>
          <StyleBoxContent>
            <StyleTitleContent>Số học sinh</StyleTitleContent>
            <StyleMainContent color="rgb(35,50,85,0.9)">{data.studentCount ?? data.studentIds?.length ?? 0}</StyleMainContent>
          </StyleBoxContent>
          <StyleBoxContent>
            <StyleTitleContent>Trạng thái</StyleTitleContent>
            <StyleMainContent color={data.status === "ACTIVE" ? "green" : data.status === "FINISHED" ? "text.secondary" : "info.main"}>
              {statusLabel}
            </StyleMainContent>
          </StyleBoxContent>
          {detail?.scheduleFrequency && (
            <StyleBoxContent>
              <StyleTitleContent>Lịch học</StyleTitleContent>
              <StyleMainContent color="rgb(35,50,85,0.9)">
                {detail.scheduleFrequency === "1" ? "1 tuần 1 buổi" : detail.scheduleFrequency === "2" ? "1 tuần 2 buổi" : detail.scheduleFrequency === "3" ? "1 tuần 3 buổi" : detail.scheduleFrequency}
                {(detail.scheduleSlots?.length ?? 0) > 0 && ` · ${detail.scheduleSlots?.length} buổi đã cấu hình`}
              </StyleMainContent>
            </StyleBoxContent>
          )}
          {data.createdAt && (
            <StyleBoxContent>
              <StyleTitleContent>Ngày tạo</StyleTitleContent>
              <StyleMainContent color="rgb(35,50,85,0.9)">{new Date(data.createdAt).toLocaleDateString("vi-VN")}</StyleMainContent>
            </StyleBoxContent>
          )}
          {data.updatedAt && (
            <StyleBoxContent>
              <StyleTitleContent>Cập nhật</StyleTitleContent>
              <StyleMainContent color="rgb(35,50,85,0.9)">{new Date(data.updatedAt).toLocaleDateString("vi-VN")}</StyleMainContent>
            </StyleBoxContent>
          )}
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Nhấn <strong>SHOW</strong> để mở chi tiết đầy đủ (chỉnh sửa, lịch học, học viên, điểm danh...).
          </Typography>
        </StyleBoxContact>
      </DetailPanel>

      <StyleDrawer
        anchor="right"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      >
        <StyleTapClass role="presentation" sx={{ p: 2, overflow: "auto" }}>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {data.name} {statusLabel.toLowerCase()}
            </Typography>
            <Button variant="outlined" size="small" onClick={() => setDrawerOpen(false)}>
              QUAY LẠI
            </Button>
          </Box>

          <TabContext value={tabValue}>
            <Box sx={{ borderBottom: 1, borderColor: "divider", mb: 1 }}>
              <TabList
                onChange={handleTabChange}
                aria-label="Chi tiết lớp"
                variant="scrollable"
                scrollButtons="auto"
                sx={{ minHeight: 40, "& .MuiTab-root": { minHeight: 40, py: 0.5, fontSize: "0.75rem" } }}
              >
                <Tab label="Thông tin chung" value="1" />
                <Tab label="Lịch học" value="2" />
                <Tab label="Học viên" value="4" />
                <Tab label="Giảng viên" value="5" />
                <Tab label="Điểm danh" value="7" />
                <Tab label="Nhận xét" value="8" />
                <Tab label="Tin nhắn" value="9" />
              </TabList>
            </Box>

            <TabPanel value="1" sx={{ px: 0, py: 1 }}>
              <Box component="form" sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    <StyleColumnGap10>
                      <TextField
                        size="small"
                        fullWidth
                        label="Tên lớp"
                        value={formName}
                        onChange={(e) => setFormName(e.target.value)}
                      />
                    </StyleColumnGap10>
                  </Grid>
                  <Grid item xs={12}>
                    <StyleColumnGap10>
                      <TextField
                        size="small"
                        fullWidth
                        label="Khóa học"
                        value={data.courseName ?? detail?.course?.name ?? ""}
                        disabled
                        helperText="Không thể đổi khóa học"
                      />
                    </StyleColumnGap10>
                  </Grid>
                  <Grid item xs={12}>
                    <StyleColumnGap10>
                      <FormControl fullWidth size="small">
                        <InputLabel>Giảng viên</InputLabel>
                        <Select
                          label="Giảng viên"
                          value={formTeacherId}
                          onChange={(e) => setFormTeacherId(String(e.target.value))}
                          displayEmpty
                        >
                          <MenuItem value=""><em>Không chọn</em></MenuItem>
                          {instructors.map((u) => (
                            <MenuItem key={u._id} value={u._id}>{u.fullName} {u.email ? `(${u.email})` : ""}</MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </StyleColumnGap10>
                  </Grid>
                  <Grid item xs={12}>
                    <StyleColumnGap10>
                      <FormControl fullWidth size="small">
                        <InputLabel>Học viên</InputLabel>
                        <Select
                          label="Học viên"
                          multiple
                          value={formStudentIds}
                          onChange={(e) => setFormStudentIds(Array.isArray(e.target.value) ? e.target.value : [])}
                          renderValue={(selected) => selected.length ? `${selected.length} học viên` : "Chọn học viên"}
                        >
                          {students.map((s) => (
                            <MenuItem key={s._id} value={s._id}>{s.fullName} {s.email ? `(${s.email})` : ""}</MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </StyleColumnGap10>
                  </Grid>
                  <Grid item xs={12}>
                    <StyleColumnGap10>
                      <FormControl fullWidth size="small">
                        <InputLabel>Trạng thái</InputLabel>
                        <Select label="Trạng thái" value={formStatus} onChange={(e) => setFormStatus(String(e.target.value))}>
                          <MenuItem value="ACTIVE">Đang hoạt động</MenuItem>
                          <MenuItem value="FINISHED">Kết thúc</MenuItem>
                          <MenuItem value="PENDING">Chờ</MenuItem>
                        </Select>
                      </FormControl>
                    </StyleColumnGap10>
                  </Grid>
                </Grid>
                {data.createdAt && (
                  <Typography variant="caption" color="text.secondary">
                    Ngày tạo: {new Date(data.createdAt).toLocaleDateString("vi-VN")}
                    {data.updatedAt && ` · Cập nhật: ${new Date(data.updatedAt).toLocaleDateString("vi-VN")}`}
                  </Typography>
                )}
                <Button
                  variant="contained"
                  startIcon={<SaveIcon />}
                  onClick={handleSaveInfo}
                  disabled={formSaving || !formName.trim()}
                >
                  {formSaving ? "Đang lưu..." : "Lưu cập nhật"}
                </Button>
              </Box>
            </TabPanel>

            <TabPanel value="2" sx={{ px: 0, py: 1, overflow: "visible", minWidth: 0 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>Phần quản lý lịch học</Typography>
              <Box sx={{ display: "flex", flexDirection: "column", gap: 0 }}>
                <Accordion
                  expanded={scheduleGeneralOpen}
                  onChange={() => setScheduleGeneralOpen((o) => !o)}
                  disableGutters
                  sx={{ boxShadow: "none", "&:before": { display: "none" }, borderBottom: "1px solid", borderColor: "divider" }}
                >
                  <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ minHeight: 48, "& .MuiAccordionSummary-content": { alignItems: "center" } }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Cài đặt chung</Typography>
                  </AccordionSummary>
                  <AccordionDetails sx={{ pt: 0, pb: 1.5 }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
                      <Typography variant="body2" sx={{ width: 100 }}>No. sessions</Typography>
                      <TextField
                        size="small"
                        type="number"
                        value={totalSessions}
                        onChange={(e) => setTotalSessions(Number(e.target.value) || 0)}
                        inputProps={{ min: 1 }}
                        sx={{ width: 80 }}
                      />
                      <IconButton size="small" onClick={handleRefreshNoSessions} aria-label="Làm mới" title="Đặt lại số buổi">
                        <RefreshIcon fontSize="small" />
                      </IconButton>
                    </Box>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 1 }}>
                      <Switch
                        size="small"
                        checked={autoNotifySchedule}
                        onChange={(e) => setAutoNotifySchedule(e.target.checked)}
                      />
                      <Typography variant="body2" color="text.secondary">Tự động gửi thông báo sau khi lưu</Typography>
                    </Box>
                  </AccordionDetails>
                </Accordion>

                <Accordion
                  expanded={scheduleCalendarOpen}
                  onChange={() => setScheduleCalendarOpen((o) => !o)}
                  disableGutters
                  sx={{ boxShadow: "none", "&:before": { display: "none" } }}
                >
                  <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ minHeight: 48, "& .MuiAccordionSummary-content": { alignItems: "center" } }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Cài đặt lịch</Typography>
                  </AccordionSummary>
                  <AccordionDetails sx={{ pt: 0, pb: 1.5, overflow: "visible" }}>
                    <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1 }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                        Buổi học ({scheduleSlots.length}/{totalSessions})
                      </Typography>
                      <Box sx={{ display: "flex", gap: 0.5 }}>
                        <IconButton
                          type="button"
                          size="small"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setScheduleViewMode((prev) => (prev === "list" ? "calendar" : "list"));
                          }}
                          title={scheduleViewMode === "list" ? "Xem dạng lịch tháng" : "Xem dạng danh sách"}
                          aria-label={scheduleViewMode === "list" ? "Lịch tháng" : "Danh sách"}
                          color="primary"
                        >
                          {scheduleViewMode === "list" ? (
                            <CalendarMonthIcon fontSize="small" />
                          ) : (
                            <ViewListIcon fontSize="small" />
                          )}
                        </IconButton>
                        <IconButton
                          type="button"
                          size="small"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            deleteSelectedSlots();
                          }}
                          disabled={selectedSlotIds.length === 0}
                          title="Xóa đã chọn"
                          aria-label="Xóa đã chọn"
                        >
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                        <IconButton type="button" size="small" title="Tạo nhanh lịch" aria-label="Tạo nhanh">
                          <FlashOnIcon fontSize="small" />
                        </IconButton>
                        <IconButton
                          type="button"
                          size="small"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleAddScheduleSlot();
                          }}
                          disabled={scheduleSlots.length >= totalSessions}
                          title={scheduleSlots.length >= totalSessions ? `Đã đủ ${totalSessions} buổi (chỉnh No. sessions ở Cài đặt chung)` : "Thêm buổi (+7 ngày)"}
                          aria-label="Thêm buổi"
                        >
                          <ViewModuleIcon fontSize="small" />
                        </IconButton>
                      </Box>
                    </Box>

                    {scheduleViewMode === "calendar" ? (
                      <Box sx={{ mb: 1 }}>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1, flexWrap: "wrap" }}>
                          <Button size="small" variant="outlined" onClick={() => setCalendarMonth(dayjs().startOf("month"))}>
                            Today
                          </Button>
                          <IconButton size="small" onClick={() => setCalendarMonth((m) => m.subtract(1, "month"))} aria-label="Tháng trước">
                            ‹
                          </IconButton>
                          <Typography variant="subtitle1" sx={{ minWidth: 140, textAlign: "center" }}>
                            {calendarMonth.format("MMMM YYYY")}
                          </Typography>
                          <IconButton size="small" onClick={() => setCalendarMonth((m) => m.add(1, "month"))} aria-label="Tháng sau">
                            ›
                          </IconButton>
                        </Box>
                        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 0.5, fontSize: "0.75rem" }}>
                          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                            <Typography key={d} variant="caption" sx={{ textAlign: "center", fontWeight: 600, py: 0.5 }}>
                              {d}
                            </Typography>
                          ))}
                          {(() => {
                            const start = calendarMonth.startOf("month");
                            const end = calendarMonth.endOf("month");
                            const startPad = start.day();
                            const daysInMonth = end.date();
                            const totalCells = Math.ceil((startPad + daysInMonth) / 7) * 7;
                            const slotsByDate = scheduleSlots.reduce<Record<string, ScheduleSlot[]>>((acc, s) => {
                              if (!s.date) return acc;
                              acc[s.date] = acc[s.date] || [];
                              acc[s.date].push(s);
                              return acc;
                            }, {});
                            const cells: React.ReactNode[] = [];
                            for (let i = 0; i < totalCells; i++) {
                              const dayOffset = i - startPad;
                              const date = start.add(dayOffset, "day");
                              const dateStr = date.format("YYYY-MM-DD");
                              const isCurrentMonth = date.month() === calendarMonth.month();
                              const isToday = date.isSame(dayjs(), "day");
                              const slots = slotsByDate[dateStr] || [];
                              cells.push(
                                <Box
                                  key={i}
                                  sx={{
                                    minHeight: 56,
                                    p: 0.5,
                                    border: "1px solid",
                                    borderColor: "divider",
                                    borderRadius: 0.5,
                                    bgcolor: !isCurrentMonth ? "action.hover" : isToday ? "primary.light" : "background.paper",
                                    opacity: isCurrentMonth ? 1 : 0.6,
                                  }}
                                >
                                  <Typography variant="caption" sx={{ fontWeight: isToday ? 700 : 400 }}>
                                    {date.date()}
                                  </Typography>
                                  {slots.map((slot) => (
                                    <Box
                                      key={slot.id}
                                      sx={{
                                        mt: 0.25,
                                        py: 0.25,
                                        px: 0.5,
                                        borderRadius: 0.5,
                                        bgcolor: date.isBefore(dayjs(), "day") ? "grey.300" : "primary.main",
                                        color: date.isBefore(dayjs(), "day") ? "grey.700" : "primary.contrastText",
                                        fontSize: "0.7rem",
                                      }}
                                    >
                                      {slot.timeStart} - {slot.timeEnd}
                                    </Box>
                                  ))}
                                </Box>
                              );
                            }
                            return cells;
                          })()}
                        </Box>
                      </Box>
                    ) : (
                      <LocalizationProvider dateAdapter={AdapterDayjs}>
                        {scheduleSlots.length === 0 ? (
                          <Typography variant="body2" color="text.secondary">Chưa có buổi nào. Nhấn icon thêm (ô vuông +) để thêm.</Typography>
                        ) : (
                          <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5, minWidth: 0, overflow: "visible" }}>
                            {scheduleSlots.map((slot, index) => (
                              <Box
                                key={slot.id}
                                sx={{
                                  display: "flex",
                                  flexWrap: "nowrap",
                                  alignItems: "center",
                                  gap: 1,
                                  py: 0.75,
                                  px: 0.75,
                                  minWidth: 0,
                                  overflowX: "auto",
                                }}
                              >
                                <Checkbox
                                  size="small"
                                  checked={selectedSlotIds.includes(slot.id)}
                                  onChange={() => toggleSlotSelection(slot.id)}
                                  sx={{ p: 0.5, flexShrink: 0 }}
                                />
                                <Typography variant="body2" sx={{ minWidth: 28, flexShrink: 0 }}>#{index + 1}</Typography>
                                <DatePicker
                                  label="Ngày"
                                  value={slot.date ? dayjs(slot.date) : null}
                                  onChange={(d) => setSlotDate(slot.id, d ? d.format("YYYY-MM-DD") : "")}
                                  format="DD/MM/YYYY"
                                  slotProps={{
                                    textField: {
                                      size: "small",
                                      sx: { minWidth: 152 },
                                      InputLabelProps: { shrink: true },
                                    },
                                  }}
                                />
                                <TimePicker
                                  label="Bắt đầu"
                                  value={slot.timeStart ? dayjs(`2000-01-01 ${slot.timeStart}`) : null}
                                  onChange={(t) => setSlotTimeStart(slot.id, t ? t.format("HH:mm") : "")}
                                  format="HH:mm"
                                  slotProps={{
                                    textField: {
                                      size: "small",
                                      sx: { minWidth: 108 },
                                      InputLabelProps: { shrink: true },
                                    },
                                  }}
                                />
                                <TimePicker
                                  label="Kết thúc"
                                  value={slot.timeEnd ? dayjs(`2000-01-01 ${slot.timeEnd}`) : null}
                                  onChange={(t) => setSlotTimeEnd(slot.id, t ? t.format("HH:mm") : "")}
                                  format="HH:mm"
                                  slotProps={{
                                    textField: {
                                      size: "small",
                                      sx: { minWidth: 108 },
                                      InputLabelProps: { shrink: true },
                                    },
                                  }}
                                />
                                <Box sx={{ flex: "1 1 auto", minWidth: 8 }} />
                                <IconButton size="small" aria-label="Xóa buổi" onClick={() => handleRemoveScheduleSlot(slot.id)} sx={{ color: "error.main", flexShrink: 0 }}>
                                  <DeleteOutlineIcon fontSize="small" />
                                </IconButton>
                              </Box>
                            ))}
                          </Box>
                        )}
                      </LocalizationProvider>
                    )}
                  </AccordionDetails>
                </Accordion>
              </Box>
              <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 2 }}>
                <Button
                  variant="contained"
                  startIcon={<SaveIcon />}
                  onClick={handleSaveSchedule}
                  disabled={scheduleSaving}
                  sx={{ borderRadius: 2 }}
                >
                  {scheduleSaving ? "Đang lưu..." : "Lưu"}
                </Button>
              </Box>
            </TabPanel>

            <TabPanel value="4" sx={{ px: 0, py: 1 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>Danh sách học viên</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Học viên trong lớp và thời gian nhập học. Có thể chỉnh ngày nhập học rồi nhấn Lưu.
              </Typography>
              {!detail?.students || detail.students.length === 0 ? (
                <Typography variant="body2" color="text.secondary">Chưa có học viên trong lớp. Thêm học viên ở tab Thông tin chung.</Typography>
              ) : (
                <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                  {detail.students.map((s) => (
                    <Box
                      key={s._id}
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        alignItems: "center",
                        gap: 2,
                        py: 1,
                        px: 1.5
                      }}
                    >
                      <Box sx={{ minWidth: 160 }}>
                        <Typography variant="body2" fontWeight={500}>{s.fullName}</Typography>
                        {s.email && <Typography variant="caption" color="text.secondary">{s.email}</Typography>}
                      </Box>
                      <LocalizationProvider dateAdapter={AdapterDayjs}>
                        <DatePicker
                          label="Thời gian nhập học"
                          value={enrollmentDates[s._id] ? dayjs(enrollmentDates[s._id]) : null}
                          onChange={(d) => setEnrollmentDate(s._id, d ? d.format("YYYY-MM-DD") : "")}
                          slotProps={{ textField: { size: "small", sx: { minWidth: 160 } } }}
                        />
                      </LocalizationProvider>
                    </Box>
                  ))}
                  <Button
                    variant="contained"
                    startIcon={<SaveIcon />}
                    onClick={handleSaveEnrollments}
                    disabled={enrollmentSaving}
                    sx={{ alignSelf: "flex-start" }}
                  >
                    {enrollmentSaving ? "Đang lưu..." : "Lưu thời gian nhập học"}
                  </Button>
                </Box>
              )}
            </TabPanel>

            <TabPanel value="5" sx={{ px: 0, py: 1 }}>
              <Accordion
                expanded={instructorDefaultOpen}
                onChange={() => setInstructorDefaultOpen((o) => !o)}
                disableGutters
                sx={{ boxShadow: "none", "&:before": { display: "none" }, borderBottom: "1px solid", borderColor: "divider", mb: 1.5 }}
              >
                <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ minHeight: 48, "& .MuiAccordionSummary-content": { alignItems: "center" }, padding: 0 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Giảng viên mỗi buổi</Typography>
                </AccordionSummary>
                <AccordionDetails sx={{ pt: 0, pb: 1 }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
                    <Autocomplete
                      size="small"
                      sx={{ minWidth: 220 }}
                      options={instructors}
                      getOptionLabel={(o) => o.fullName ?? ""}
                      value={instructors.find((i) => i._id === formTeacherId) ?? null}
                      onChange={(_, v) => setFormTeacherId(v?._id ?? "")}
                      renderInput={(params) => (
                        <TextField {...params} label="Giảng viên mặc định" placeholder="Chọn giảng viên" />
                      )}
                    />
                    <Chip label="LEC" size="small" color="primary" variant="outlined" />
                  </Box>
                </AccordionDetails>
              </Accordion>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>Giảng viên theo lịch</Typography>
              {scheduleSlots.length === 0 ? (
                <Typography variant="body2" color="text.secondary">Chưa có buổi nào. Thêm buổi ở tab &quot;Lịch học&quot; trước.</Typography>
              ) : (
                <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
                  {scheduleSlots.map((slot, index) => (
                    <Box
                      key={slot.id}
                      sx={{
                        p: 1,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <Typography variant="body2" sx={{ fontWeight: 500, mb: 1 }}>
                        #{index + 1} — {slot.date} · {slot.timeStart} – {slot.timeEnd}
                      </Typography>
                      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, alignItems: "center" }}>
                        <Autocomplete
                          size="small"
                          sx={{ minWidth: 220 }}
                          options={instructorOptionsForSlots}
                          getOptionLabel={(o) => o.fullName}
                          value={getSlotInstructorValue(slot)}
                          onChange={(_, v) => setSlotTeacher(slot.id, v?._id || null)}
                          isOptionEqualToValue={(a, b) => a._id === b._id}
                          renderInput={(params) => (
                            <TextField {...params} label="Giảng viên" placeholder="Theo mặc định hoặc chọn" />
                          )}
                        />
                        <Chip label="LEC" size="small" color="primary" variant="outlined" />
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                          <IconButton
                            size="small"
                            color="primary"
                            aria-label="Thêm mentor"
                            sx={{ p: 0.5 }}
                            title="Mentor (tùy chọn)"
                          >
                            <AddIcon fontSize="small" />
                          </IconButton>
                          <FormControl size="small" sx={{ minWidth: 180 }} variant="outlined">
                            <InputLabel id={`mentor-${slot.id}`} shrink>Mentor (tùy chọn)</InputLabel>
                            <Select
                              labelId={`mentor-${slot.id}`}
                              label="Mentor (tùy chọn)"
                              value={slot.mentorId ?? ""}
                              onChange={(e) => setSlotMentor(slot.id, e.target.value || null)}
                              displayEmpty
                            >
                              <MenuItem value=""><em>Không có</em></MenuItem>
                              {instructors.map((u) => (
                                <MenuItem key={u._id} value={u._id}>{u.fullName}</MenuItem>
                              ))}
                            </Select>
                          </FormControl>
                        </Box>
                      </Box>
                    </Box>
                  ))}
                  <Button
                    variant="contained"
                    startIcon={<SaveIcon />}
                    onClick={handleSaveInstructors}
                    disabled={instructorSaving}
                    sx={{ alignSelf: "flex-start", mt: 0.5 }}
                  >
                    {instructorSaving ? "Đang lưu..." : "Lưu phân công"}
                  </Button>
                </Box>
              )}
            </TabPanel>

            <TabPanel value="7" sx={{ px: 0, py: 1 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>Điểm danh theo buổi học</Typography>
              {sessionsLoading || attendanceLoading ? (
                <LinearProgress sx={{ mb: 1 }} />
              ) : sessions.length === 0 ? (
                <Typography variant="body2" color="text.secondary">Không có buổi học nào trong khóa.</Typography>
              ) : !detail?.students?.length && !detail?.teacherId ? (
                <Typography variant="body2" color="text.secondary">Lớp chưa có giảng viên và học viên. Thêm ở tab Thông tin chung.</Typography>
              ) : (
                <>
                  {(() => {
                    const slots = detail?.scheduleSlots ?? [];
                    const teacherId = detail?.teacherId ?? null;
                    const participants: { userId: string; name: string; isTeacher: boolean }[] = [];
                    if (teacherId) {
                      participants.push({
                        userId: teacherId,
                        name: detail?.teacher?.fullName ?? instructors.find((i) => i._id === teacherId)?.fullName ?? "GV",
                        isTeacher: true,
                      });
                    }
                    (detail?.students ?? []).forEach((s) => {
                      participants.push({ userId: s._id, name: s.fullName ?? "", isTeacher: false });
                    });
                    const focusedSessionId = expandedSessionId;
                    const hasSessionNoteComment = (sessionId: string, userId: string) =>
                      (noteBySession[sessionId]?.studentComments ?? []).some((c) => c.userId === userId && (c.comment ?? "").trim() !== "");

                    const SESSION_COL_WIDTH = 80;
                    const FOCUSED_COL_WIDTH = 300;
                    const LEFT_COL_WIDTH = 240;
                    const totalTableWidth = LEFT_COL_WIDTH + sessions.reduce((acc, s) => acc + (s._id === focusedSessionId ? FOCUSED_COL_WIDTH : SESSION_COL_WIDTH), 0);

                    const getColWidth = (sessionId: string) => (sessionId === focusedSessionId ? FOCUSED_COL_WIDTH : SESSION_COL_WIDTH);

                    return (
                      <Box sx={{ display: "flex", flexDirection: "column", gap: 0 }}>
                        <Box sx={{ overflowX: "auto", border: "1px solid", borderColor: "divider", borderRadius: 1 }}>
                          <Box sx={{ minWidth: totalTableWidth }}>
                            {/* Tab buổi — cột focus rộng hơn */}
                            <Box sx={{ display: "flex", borderBottom: "1px solid", borderColor: "divider" }}>
                              <Box sx={{ width: LEFT_COL_WIDTH, flexShrink: 0, position: "sticky", left: 0, zIndex: 2, bgcolor: "background.paper", borderRight: "1px solid", borderColor: "divider" }} />
                              {sessions.map((sess, idx) => {
                                const slot = slots[idx];
                                const timeStr = slot?.timeStart ?? "";
                                const dateStr = slot?.date ? dayjs(slot.date).format("DD/MM/YYYY") : "";
                                const isFocused = focusedSessionId === sess._id;
                                const canAttend = isSessionPast(idx);
                                return (
                                  <Box
                                    key={sess._id}
                                    onClick={() => canAttend && toggleSessionSổ(sess._id)}
                                    sx={{
                                      width: getColWidth(sess._id),
                                      flexShrink: 0,
                                      px: 0.75,
                                      py: 1,
                                      borderRight: "1px solid",
                                      borderColor: "divider",
                                      cursor: canAttend ? "pointer" : "default",
                                      bgcolor: isFocused ? "primary.main" : "action.hover",
                                      color: isFocused ? "primary.contrastText" : "text.primary",
                                      opacity: canAttend ? 1 : 0.7,
                                      textAlign: "center",
                                    }}
                                  >
                                    <Typography variant="subtitle2" display="block">#{idx + 1}</Typography>
                                    <Typography variant="caption" sx={{ opacity: 0.9 }}>{timeStr} {dateStr}</Typography>
                                  </Box>
                                );
                              })}
                            </Box>
                            {/* Bảng: cột trái + từng cột buổi (cột active mở rộng, chọn trạng thái ngay trong cột) */}
                            <Box sx={{ display: "flex" }}>
                              <Box sx={{ width: LEFT_COL_WIDTH, flexShrink: 0, position: "sticky", left: 0, zIndex: 1, bgcolor: "background.paper", borderRight: "1px solid", borderColor: "divider" }}>
                                {participants.filter((p) => p.isTeacher).length > 0 && (
                                  <Box sx={{ px: 1.25, py: 0.5, minHeight: 30, borderBottom: "1px solid", borderColor: "divider", display: "flex", alignItems: "center" }}>
                                    <Typography variant="caption" color="text.secondary" fontWeight={600}>Kiểm tra giáo viên</Typography>
                                  </Box>
                                )}
                                {participants.filter((p) => p.isTeacher).map((p) => (
                                  <Box key={p.userId} sx={{ display: "flex", alignItems: "center", gap: 1.25, px: 1.25, py: 0.75, height: 40, borderBottom: "1px solid", borderColor: "divider" }}>
                                    <Avatar sx={{ width: 28, height: 28, bgcolor: "grey.400" }}><PersonIcon fontSize="small" /></Avatar>
                                    <Typography variant="body2">{p.name}</Typography>
                                  </Box>
                                ))}
                                {participants.filter((p) => !p.isTeacher).length > 0 && (
                                  <Box sx={{ px: 1.25, py: 0.5, minHeight: 30, borderBottom: "1px solid", borderColor: "divider", display: "flex", alignItems: "center" }}>
                                    <Typography variant="caption" color="text.secondary" fontWeight={600}>Kiểm tra học viên</Typography>
                                  </Box>
                                )}
                                {participants.filter((p) => !p.isTeacher).map((p) => (
                                  <Box key={p.userId} sx={{ display: "flex", alignItems: "center", gap: 1.25, px: 1.25, py: 0.75, height: 40, borderBottom: "1px solid", borderColor: "divider" }}>
                                    <Avatar sx={{ width: 28, height: 28, bgcolor: "grey.400" }}><PersonIcon fontSize="small" /></Avatar>
                                    <Typography variant="body2">{p.name}</Typography>
                                  </Box>
                                ))}
                              </Box>
                              {sessions.map((sess, idx) => {
                                const canAttendCol = isSessionPast(idx);
                                const isFocusedCol = focusedSessionId === sess._id;
                                const records = attendanceBySession[sess._id] ?? [];
                                const getStatus = (uid: string) => records.find((r) => r.userId === uid)?.status ?? "NOT_MARKED";
                                const rowHeight = 40;
                                const StatusIconOnly = ({ userId }: { userId: string }) => {
                                  const st = getStatus(userId);
                                  if (st === "PRESENT") return <CheckCircleOutlineIcon sx={{ color: "success.main", fontSize: 20 }} />;
                                  if (st === "LATE") return <ScheduleIcon sx={{ color: "warning.main", fontSize: 20 }} />;
                                  if (st === "ABSENT") return <CancelOutlinedIcon sx={{ color: "error.main", fontSize: 20 }} />;
                                  if (st === "EXCUSED") return <EventBusyIcon sx={{ color: "info.main", fontSize: 20 }} />;
                                  if (st === "NOT_MARKED" && hasSessionNoteComment(sess._id, userId)) return <EventBusyIcon sx={{ color: "warning.main", fontSize: 20 }} />;
                                  return <Typography component="span" variant="body2" color="primary.main">—</Typography>;
                                };
                                return (
                                  <Box
                                    key={sess._id}
                                    onClick={!isFocusedCol && canAttendCol ? () => toggleSessionSổ(sess._id) : undefined}
                                    sx={{
                                      width: getColWidth(sess._id),
                                      flexShrink: 0,
                                      borderRight: "1px solid",
                                      borderColor: "divider",
                                      textAlign: isFocusedCol ? "left" : "center",
                                      cursor: !isFocusedCol && canAttendCol ? "pointer" : "default",
                                      bgcolor: isFocusedCol ? "action.hover" : undefined,
                                    }}
                                  >
                                    {isFocusedCol ? (
                                      <>
                                        {participants.filter((p) => p.isTeacher).length > 0 && (
                                          <Box sx={{ px: 1, py: 0.5, borderBottom: "1px solid", borderColor: "divider", minHeight: 30, display: "flex", alignItems: "center", gap: 0.5 }}>
                                            <Chip size="small" label={`${records.filter((r) => participants.some((p) => p.isTeacher && p.userId === r.userId)).filter((r) => r.status !== "NOT_MARKED").length}/${participants.filter((p) => p.isTeacher).length} Đã ghi nhận`} color="success" sx={{ fontWeight: 600, height: 20 }} />
                                          </Box>
                                        )}
                                        {participants.filter((p) => p.isTeacher).map((p) => {
                                          const r = records.find((rec) => rec.userId === p.userId);
                                          if (!r) return null;
                                          return (
                                            <Box key={p.userId} sx={{ px: 0.5, py: 0.5, minHeight: rowHeight, borderBottom: "1px solid", borderColor: "divider", display: "flex", justifyContent: "center", alignItems: "center", gap: 0.25 }} onClick={(e) => e.stopPropagation()}>
                                              {canAttendCol && (
                                                <>
                                                  <Tooltip title="Có mặt" placement="top" arrow>
                                                    <IconButton size="small" color={r.status === "PRESENT" ? "success" : "default"} onClick={() => setRecordStatus(sess._id, r.userId, "PRESENT")}><CheckCircleOutlineIcon fontSize="small" /></IconButton>
                                                  </Tooltip>
                                                  <Tooltip title="Muộn" placement="top" arrow>
                                                    <IconButton size="small" color={r.status === "LATE" ? "warning" : "default"} onClick={() => setRecordStatus(sess._id, r.userId, "LATE")}><ScheduleIcon fontSize="small" /></IconButton>
                                                  </Tooltip>
                                                  <Tooltip title="Vắng" placement="top" arrow>
                                                    <IconButton size="small" color={r.status === "ABSENT" ? "error" : "default"} onClick={() => setRecordStatus(sess._id, r.userId, "ABSENT")}><CancelOutlinedIcon fontSize="small" /></IconButton>
                                                  </Tooltip>
                                                  <Tooltip title="Nghỉ có phép" placement="top" arrow>
                                                    <IconButton size="small" color={r.status === "EXCUSED" ? "info" : "default"} onClick={() => setRecordStatus(sess._id, r.userId, "EXCUSED")}><EventBusyIcon fontSize="small" /></IconButton>
                                                  </Tooltip>
                                                </>
                                              )}
                                            </Box>
                                          );
                                        })}
                                        {participants.filter((p) => !p.isTeacher).length > 0 && (
                                          <Box sx={{ px: 1, py: 0.5, borderBottom: "1px solid", borderColor: "divider", minHeight: 30, display: "flex", alignItems: "center", gap: 0.5 }}>
                                            <Chip size="small" label={`${records.filter((r) => participants.some((p) => !p.isTeacher && p.userId === r.userId)).filter((r) => r.status !== "NOT_MARKED").length}/${participants.filter((p) => !p.isTeacher).length} Đã ghi nhận`} color="success" sx={{ fontWeight: 600, height: 20 }} />
                                          </Box>
                                        )}
                                        {participants.filter((p) => !p.isTeacher).map((p) => {
                                          const r = records.find((rec) => rec.userId === p.userId);
                                          if (!r) return null;
                                          const hasComment = hasSessionNoteComment(sess._id, p.userId);
                                          return (
                                            <Box key={p.userId} sx={{ px: 0.5, py: 0.5, minHeight: rowHeight, borderBottom: "1px solid", borderColor: "divider", display: "flex", justifyContent: "center", alignItems: "center", gap: 0.25 }} onClick={(e) => e.stopPropagation()}>
                                              {canAttendCol && (
                                                <>
                                                  <Tooltip title="Có mặt" placement="top" arrow>
                                                    <IconButton size="small" color={r.status === "PRESENT" ? "success" : "default"} onClick={() => setRecordStatus(sess._id, r.userId, "PRESENT")}><CheckCircleOutlineIcon fontSize="small" /></IconButton>
                                                  </Tooltip>
                                                  <Tooltip title="Muộn" placement="top" arrow>
                                                    <IconButton size="small" color={r.status === "LATE" ? "warning" : "default"} onClick={() => setRecordStatus(sess._id, r.userId, "LATE")}><ScheduleIcon fontSize="small" /></IconButton>
                                                  </Tooltip>
                                                  <Tooltip title="Vắng" placement="top" arrow>
                                                    <IconButton size="small" color={r.status === "ABSENT" ? "error" : "default"} onClick={() => setRecordStatus(sess._id, r.userId, "ABSENT")}><CancelOutlinedIcon fontSize="small" /></IconButton>
                                                  </Tooltip>
                                                  <Tooltip title="Nghỉ có phép" placement="top" arrow>
                                                    <IconButton size="small" color={r.status === "EXCUSED" ? "info" : "default"} onClick={() => setRecordStatus(sess._id, r.userId, "EXCUSED")}><EventBusyIcon fontSize="small" /></IconButton>
                                                  </Tooltip>
                                                </>
                                              )}
                                            </Box>
                                          );
                                        })}
                                        {canAttendCol && (
                                          <Box sx={{ p: 1, borderTop: "1px solid", borderColor: "divider" }} onClick={(e) => e.stopPropagation()}>
                                            <Tooltip title="Lưu điểm danh buổi này" placement="top" arrow>
                                              <span>
                                                <Button size="small" variant="contained" startIcon={<SaveIcon />} onClick={() => handleSaveAttendance(sess._id)} disabled={savingSessionId === sess._id} fullWidth>
                                                  {savingSessionId === sess._id ? "Đang lưu..." : "Lưu"}
                                                </Button>
                                              </span>
                                            </Tooltip>
                                          </Box>
                                        )}
                                      </>
                                    ) : (
                                      <>
                                        {participants.filter((p) => p.isTeacher).length > 0 && (
                                          <Box sx={{ py: 0, borderBottom: "1px solid", borderColor: "divider", minHeight: 30 }} />
                                        )}
                                        {participants.filter((p) => p.isTeacher).map((p) => (
                                          <Box key={p.userId} sx={{ py: 0, minHeight: rowHeight, borderBottom: "1px solid", borderColor: "divider", display: "flex", justifyContent: "center", alignItems: "center" }}>
                                            <StatusIconOnly userId={p.userId} />
                                          </Box>
                                        ))}
                                        {participants.filter((p) => !p.isTeacher).length > 0 && (
                                          <Box sx={{ py: 0, borderBottom: "1px solid", borderColor: "divider", minHeight: 30 }} />
                                        )}
                                        {participants.filter((p) => !p.isTeacher).map((p) => (
                                          <Box key={p.userId} sx={{ py: 0, minHeight: rowHeight, borderBottom: "1px solid", borderColor: "divider", display: "flex", justifyContent: "center", alignItems: "center" }}>
                                            <StatusIconOnly userId={p.userId} />
                                          </Box>
                                        ))}
                                      </>
                                    )}
                                  </Box>
                                );
                              })}
                            </Box>
                          </Box>
                        </Box>
                      </Box>
                    );
                  })()}
                </>
              )}
            </TabPanel>

            <TabPanel value="8" sx={{ px: 0, py: 1 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>Nhận xét từng buổi học</Typography>
              {sessionsLoading || (tabValue === "8" && attendanceLoading) ? (
                <LinearProgress sx={{ mb: 1 }} />
              ) : sessions.length === 0 ? (
                <Typography variant="body2" color="text.secondary">Không có buổi học nào trong khóa.</Typography>
              ) : !detail?.students?.length ? (
                <Typography variant="body2" color="text.secondary">Lớp chưa có học viên.</Typography>
              ) : (
                <>
                  <Box sx={{ overflowX: "auto", mb: 1.5, pb: 0.5 }}>
                    <Box sx={{ display: "flex", gap: 0.5, minWidth: "max-content" }}>
                      {sessions.map((sess, idx) => {
                        const slot = (detail?.scheduleSlots ?? [])[idx];
                        const dateStr = slot?.date ? dayjs(slot.date).format("DD/MM") : "";
                        const timeStr = slot?.timeStart ?? "";
                        const isSelected = selectedNoteSessionId === sess._id;
                        const records = attendanceBySession[sess._id] ?? [];
                        const hasAttendanceDone = records.some((r) => r.status !== "NOT_MARKED");
                        return (
                          <Box
                            key={sess._id}
                            onClick={() => hasAttendanceDone && setSelectedNoteSessionId(sess._id)}
                            sx={{
                              flexShrink: 0,
                              px: 1.5,
                              py: 1,
                              borderRadius: 1,
                              cursor: hasAttendanceDone ? "pointer" : "default",
                              bgcolor: isSelected ? "primary.main" : "action.hover",
                              color: isSelected ? "primary.contrastText" : "text.primary",
                              opacity: hasAttendanceDone ? 1 : 0.6,
                              textAlign: "center",
                              minWidth: 72,
                            }}
                          >
                            <Typography variant="subtitle2" display="block">#{idx + 1}</Typography>
                            <Typography variant="caption" sx={{ opacity: 0.9 }}>{timeStr} {dateStr}</Typography>
                          </Box>
                        );
                      })}
                    </Box>
                  </Box>
                  {selectedNoteSessionId && (() => {
                    const sess = sessions.find((s) => s._id === selectedNoteSessionId);
                    const note = noteBySession[selectedNoteSessionId];
                    const isLoading = noteLoadingSessionId === selectedNoteSessionId;
                    const records = attendanceBySession[selectedNoteSessionId] ?? [];
                    const presentOrLate = records.filter((r) => r.status === "PRESENT" || r.status === "LATE");
                    const studentIds = new Set((detail?.students ?? []).map((s: { _id: string }) => String(s._id)));
                    const presentStudentsOnly = presentOrLate.filter((r) => studentIds.has(String(r.userId)));
                    const slots = detail?.scheduleSlots ?? [];
                    const slot = slots[sessions.findIndex((s) => s._id === selectedNoteSessionId)];
                    if (!sess) return null;
                    return (
                      <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
                        <Accordion defaultExpanded disableGutters sx={{ boxShadow: "none", border: "1px solid", borderColor: "divider", borderRadius: 1 }}>
                          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Tổng kết</Typography>
                          </AccordionSummary>
                          <AccordionDetails>
                            {isLoading ? <LinearProgress sx={{ mb: 1 }} /> : (
                              <Box sx={{ "& .ql-container": { minHeight: 100 }, "& .ql-editor": { minHeight: 100 } }}>
                                <ReactQuill
                                  theme="snow"
                                  value={note?.sessionContent ?? ""}
                                  onChange={(value) => setNoteSessionContent(selectedNoteSessionId, value)}
                                  placeholder="Nội dung tổng kết buổi học (có thể in đậm, in nghiêng, gạch chân)..."
                                  modules={NOTE_EDITOR_MODULES}
                                  style={NOTE_EDITOR_STYLE}
                                />
                              </Box>
                            )}
                          </AccordionDetails>
                        </Accordion>
                        <Accordion defaultExpanded disableGutters sx={{ boxShadow: "none", border: "1px solid", borderColor: "divider", borderRadius: 1 }}>
                          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Bài về nhà</Typography>
                          </AccordionSummary>
                          <AccordionDetails>
                            {isLoading ? <LinearProgress sx={{ mb: 1 }} /> : (
                              <Box sx={{ "& .ql-container": { minHeight: 100 }, "& .ql-editor": { minHeight: 100 } }}>
                                <ReactQuill
                                  theme="snow"
                                  value={note?.homework ?? ""}
                                  onChange={(value) => setNoteHomework(selectedNoteSessionId, value)}
                                  placeholder="Bài tập về nhà (có thể in đậm, in nghiêng, gạch chân)..."
                                  modules={NOTE_EDITOR_MODULES}
                                  style={NOTE_EDITOR_STYLE}
                                />
                              </Box>
                            )}
                          </AccordionDetails>
                        </Accordion>
                        <Box sx={{ border: "1px solid", borderColor: "divider", borderRadius: 1, overflow: "hidden" }}>
                          <Box sx={{ display: "grid", gridTemplateColumns: "1fr auto auto", gap: 1, p: 1, bgcolor: "action.hover", fontWeight: 600, fontSize: "0.875rem" }}>
                            <Box>Học viên</Box>
                            <Box>Nhận xét</Box>
                            <Box>Sản phẩm học viên</Box>
                          </Box>
                          {presentStudentsOnly.length === 0 ? (
                            <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>Chưa điểm danh hoặc chưa có học sinh có mặt/muộn. Điểm danh ở tab Điểm danh trước.</Typography>
                          ) : (
                            presentStudentsOnly.map((r) => (
                              <Box key={r.userId} sx={{ display: "grid", gridTemplateColumns: "1fr auto auto", gap: 1, alignItems: "center", p: 1, borderTop: "1px solid", borderColor: "divider" }}>
                                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                  <Avatar sx={{ width: 32, height: 32, bgcolor: "grey.400" }}><PersonIcon fontSize="small" /></Avatar>
                                  <Typography variant="body2">{getStudentName(r.userId)}</Typography>
                                  <Chip size="small" label="Có mặt" color="success" sx={{ height: 20 }} />
                                </Box>
                                <Button size="small" variant="outlined" startIcon={<ChatBubbleOutlineIcon />} onClick={() => openNoteStudentModal(selectedNoteSessionId, r.userId, getStudentName(r.userId))} sx={{ borderColor: "success.light", color: "success.dark" }}>
                                  Nhận xét học sinh
                                </Button>
                                <Button size="small" variant="outlined" startIcon={<AddBoxOutlinedIcon />} sx={{ borderColor: "success.light", color: "success.dark" }}>
                                  Sản phẩm của học sinh
                                </Button>
                              </Box>
                            ))
                          )}
                        </Box>
                        <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
                          <Button variant="contained" startIcon={<SaveIcon />} onClick={() => handleSaveSessionNote(selectedNoteSessionId)} disabled={noteSavingSessionId === selectedNoteSessionId}>
                            {noteSavingSessionId === selectedNoteSessionId ? "Đang lưu..." : "Lưu nhận xét"}
                          </Button>
                        </Box>
                      </Box>
                    );
                  })()}
                </>
              )}
            </TabPanel>

            <TabPanel value="9" sx={{ px: 0, py: 1 }}>
              <Typography variant="body2" color="text.secondary">Đang phát triển.</Typography>
            </TabPanel>
          </TabContext>
        </StyleTapClass>
      </StyleDrawer>

      <Dialog open={noteStudentModalOpen} onClose={closeNoteStudentModal} maxWidth="md" fullWidth>
        <DialogTitle sx={{ textAlign: "center", pb: 0 }}>
          <Typography variant="h6">{noteStudentModalUserName || "Học viên"}</Typography>
          <Typography variant="subtitle1" color="text.secondary">Nhận xét học sinh</Typography>
        </DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <FormLabel sx={{ display: "block", fontWeight: 600, mb: 0.5 }}>Đánh giá chung *</FormLabel>
          <Typography variant="caption" color="text.secondary" component="div" sx={{ mb: 0.5 }}>
            Hướng dẫn gợi ý khi viết nhận xét chung: Điểm mạnh của học viên; Điểm cần cải thiện; Lời khuyên.
          </Typography>
          <Box sx={{ "& .ql-container": { minHeight: 120 }, "& .ql-editor": { minHeight: 120 }, mb: 2 }}>
            <ReactQuill
              theme="snow"
              value={studentReviewGeneral}
              onChange={setStudentReviewGeneral}
              placeholder="Viết đánh giá chung (có thể in đậm, in nghiêng, gạch chân)..."
              modules={NOTE_EDITOR_MODULES}
              style={NOTE_EDITOR_STYLE}
            />
          </Box>
          {NOTE_CRITERIA.map((c) => (
            <Box key={c.key} sx={{ mb: 2 }}>
              <Box sx={{ display: "flex", alignItems: "end", justifyContent: "space-between", gap: 1 }}>
                <FormLabel sx={{ display: "block", fontWeight: 600, mb: 0.5 }}>{c.label}</FormLabel>
                <RadioGroup row value={studentReviewCriteria[c.key]?.rating ? String(studentReviewCriteria[c.key].rating) : ""} onChange={(e) => setStudentReviewCriteria((prev) => ({ ...prev, [c.key]: { ...(prev[c.key] || { rating: 0, comment: "" }), rating: Number(e.target.value) } }))}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <FormControlLabel key={n} value={n} control={<Radio size="small" />} label={n} labelPlacement="top" />
                  ))}
                </RadioGroup>
              </Box>
              <TextField fullWidth size="small" placeholder="Nhận xét thêm..." value={studentReviewCriteria[c.key]?.comment ?? ""} onChange={(e) => setStudentReviewCriteria((prev) => ({ ...prev, [c.key]: { ...(prev[c.key] || { rating: 0, comment: "" }), comment: e.target.value } }))} sx={{ mt: 0.5 }} />
            </Box>
          ))}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={closeNoteStudentModal}>Hủy</Button>
          <Button variant="contained" startIcon={<SaveIcon />} onClick={saveNoteStudentModal}>
            Lưu
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={scheduleSnackbar.open}
        autoHideDuration={3000}
        onClose={() => setScheduleSnackbar((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          severity={scheduleSnackbar.severity ?? "success"}
          onClose={() => setScheduleSnackbar((s) => ({ ...s, open: false }))}
        >
          {scheduleSnackbar.message}
        </Alert>
      </Snackbar>
      <Snackbar
        open={instructorSnackbar.open}
        autoHideDuration={3000}
        onClose={() => setInstructorSnackbar((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          severity={instructorSnackbar.severity ?? "success"}
          onClose={() => setInstructorSnackbar((s) => ({ ...s, open: false }))}
        >
          {instructorSnackbar.message}
        </Alert>
      </Snackbar>
      <Snackbar
        open={enrollmentSnackbar.open}
        autoHideDuration={3000}
        onClose={() => setEnrollmentSnackbar((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          severity={enrollmentSnackbar.severity ?? "success"}
          onClose={() => setEnrollmentSnackbar((s) => ({ ...s, open: false }))}
        >
          {enrollmentSnackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
}
